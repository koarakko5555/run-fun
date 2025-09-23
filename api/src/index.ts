import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { userService, runService, conversationService } from './database';
import { generateAIResponse, generateNextSuggestion } from './ai';
import { RunRequest, RunResponse, FeedResponse } from './types';

// 環境変数の読み込み
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// ミドルウェア
app.use(cors());
app.use(express.json());

// レート制限対策ミドルウェア（テスト用に緩和）
let requestCount = 0;
let lastReset = Date.now();
const RATE_LIMIT_WINDOW = 60000; // 1分
const RATE_LIMIT_MAX = 1000; // 最大1000リクエスト/分（テスト用に増加）

app.use((req, res, next) => {
  const now = Date.now();
  
  // 1分経過したらリセット
  if (now - lastReset > RATE_LIMIT_WINDOW) {
    requestCount = 0;
    lastReset = now;
  }
  
  // ヘルスチェックは制限から除外
  if (req.path === '/healthz' || req.path === '/api/health') {
    return next();
  }
  
  // レート制限チェック
  if (requestCount >= RATE_LIMIT_MAX) {
    return res.status(429).json({
      error: 'Rate limit exceeded',
      message: 'Too many requests. Please try again later.',
      retryAfter: Math.ceil((RATE_LIMIT_WINDOW - (now - lastReset)) / 1000)
    });
  }
  
  requestCount++;
  next();
});

// ヘルスチェックエンドポイント
app.get('/healthz', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'API is running',
    timestamp: new Date().toISOString()
  });
});

// 基本的なAPIエンドポイント
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'runner-api',
    version: '1.0.0'
  });
});

// Firestore接続テストエンドポイント
app.get('/api/test-firestore', async (req, res) => {
  try {
    const { userService } = await import('./database');
    const testUser = await userService.createOrGetUser('test-user', 'テストユーザー');
    res.json({
      status: 'success',
      message: 'Firestore connection successful',
      user: testUser
    });
  } catch (error) {
    console.error('Firestore test error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Firestore connection failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// POST /api/run - ランニング記録とAI応答
app.post('/api/run', async (req, res) => {
  try {
    const { distance, duration, mood }: RunRequest = req.body;
    
    // バリデーション
    if (!distance || !duration || !mood) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'distance, duration, and mood are required'
      });
    }
    
    if (distance <= 0 || duration <= 0) {
      return res.status(400).json({
        error: 'Invalid values',
        message: 'distance and duration must be positive numbers'
      });
    }
    
    const validMoods = ['🙂', '😐', '🙁', '😊', '😔'];
    if (!validMoods.includes(mood)) {
      return res.status(400).json({
        error: 'Invalid mood',
        message: 'mood must be one of: 🙂, 😐, 🙁'
      });
    }
    
    // 仮のユーザーID（実際の実装では認証から取得）
    const userId = req.headers['x-user-id'] as string || 'demo-user';
    const displayName = req.headers['x-display-name'] as string || 'ランナー';
    
    // ユーザー作成または取得
    const user = await userService.createOrGetUser(userId, displayName);
    
    // ランニング記録保存
    const run = await runService.createRun(userId, { distance, duration, mood });
    
    // 最近のランニング記録取得
    const recentRuns = await runService.getRecentRuns(userId, 7);
    
    // 連続日数計算
    const streak = await runService.calculateStreak(userId);
    
    // AI応答生成
    const { reply, summary1line } = await generateAIResponse(
      { distance, duration, mood },
      recentRuns,
      streak
    );
    
    // 会話保存
    await conversationService.createConversation(
      userId,
      run.id,
      `${distance}km走りました！${duration}分で、気分は${mood}です`,
      reply,
      summary1line
    );
    
    // 次の提案生成
    const nextSuggestion = generateNextSuggestion({ distance, duration, mood }, streak);
    
    // ユーザーの連続日数更新
    await userService.updateUser(userId, {
      streak,
      lastRunAt: new Date(),
    });
    
    const response: RunResponse = {
      reply,
      summary1line,
      streak,
      nextSuggestion,
    };
    
    res.json(response);
    
  } catch (error) {
    console.error('POST /api/run error:', error);
    
    // エラーの種類に応じた処理
    if (error instanceof Error) {
      if (error.name === 'DatabaseError') {
        res.status(503).json({
          error: 'Database unavailable',
          message: 'データベースに接続できません。しばらくしてから再試行してください。'
        });
        return;
      } else if (error.message.includes('timeout')) {
        res.status(504).json({
          error: 'Request timeout',
          message: 'リクエストがタイムアウトしました。再試行してください。'
        });
        return;
      }
    }
    
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to process run data'
    });
  }
});

// GET /api/feed - 最近の記録と会話取得
app.get('/api/feed', async (req, res) => {
  try {
    const userId = req.headers['x-user-id'] as string || 'demo-user';
    
    const [recentRuns, recentConversations, streak] = await Promise.all([
      runService.getRecentRuns(userId, 7),
      conversationService.getRecentConversations(userId, 7),
      runService.calculateStreak(userId),
    ]);
    
    const response: FeedResponse = {
      recentRuns,
      recentConversations,
      streak,
    };
    
    res.json(response);
    
  } catch (error) {
    console.error('GET /api/feed error:', error);
    
    // エラーの種類に応じた処理
    if (error instanceof Error) {
      if (error.name === 'DatabaseError') {
        res.status(503).json({
          error: 'Database unavailable',
          message: 'データベースに接続できません。しばらくしてから再試行してください。'
        });
        return;
      } else if (error.message.includes('timeout')) {
        res.status(504).json({
          error: 'Request timeout',
          message: 'リクエストがタイムアウトしました。再試行してください。'
        });
        return;
      }
    }
    
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch feed data'
    });
  }
});

// エラーハンドリング
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Something went wrong!',
    message: err.message
  });
});

// 404ハンドリング
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.originalUrl} not found`
  });
});

app.listen(PORT, () => {
  console.log(`🚀 API server running on port ${PORT}`);
  console.log(`📍 Health check: http://localhost:${PORT}/healthz`);
});

export default app;
