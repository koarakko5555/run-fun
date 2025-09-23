import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { RunRequest, RunResponse, FeedResponse } from './types';

// 環境変数の読み込み
dotenv.config();

// 環境判定
const isProduction = process.env.NODE_ENV === 'production' && process.env.GCP_PROJECT_ID;
console.log(`🌍 Environment: ${isProduction ? 'Production' : 'Development (Local DB)'}`);

// 条件分岐でデータベースサービスをインポート
let userService: any, runService: any, conversationService: any;
let generateAIResponse: any, generateNextSuggestion: any;

if (isProduction) {
  try {
    const dbModule = require('./database');
    const aiModule = require('./ai');
    userService = dbModule.userService;
    runService = dbModule.runService;
    conversationService = dbModule.conversationService;
    generateAIResponse = aiModule.generateAIResponse;
    generateNextSuggestion = aiModule.generateNextSuggestion;
    console.log('✅ Production database modules loaded');
  } catch (error) {
    console.error('❌ Failed to load production modules:', error);
    process.exit(1);
  }
} else {
  try {
    const localDbModule = require('./database-local');
    userService = localDbModule.userService;
    runService = localDbModule.runService;
    conversationService = localDbModule.conversationService;
    console.log('✅ Local database modules loaded');
    
    // AI機能のフォールバック（ローカル開発用）
    generateAIResponse = async (runData: any, recentRuns: any, streak: number) => {
      const encouragements = [
        '素晴らしい走りだったね！今日も一緒に走れて楽しかった',
        'いいペースで走れたね！とても安定していたよ',
        '今日の調子はどうだった？一緒に走れて嬉しいよ',
        'お疲れ様！今日もよく頑張ったね'
      ];
      
      const randomEncouragement = encouragements[Math.floor(Math.random() * encouragements.length)];
      
      return {
        reply: `${randomEncouragement}🏃‍♂️ ${runData.distance}kmを${runData.duration}分で走ったね！`,
        summary1line: `継続${streak + 1}日目、前回比+${(runData.distance - 5).toFixed(1)}km、明日は${Math.round(runData.duration * 0.8)}分ゆるジョグがおすすめ`
      };
    };
    
    generateNextSuggestion = (runData: any, streak: number) => 
      `明日は${Math.round(runData.duration * 0.8)}分のゆるジョグで体を整えよう！`;
      
  } catch (error) {
    console.error('❌ Failed to load local modules:', error);
    process.exit(1);
  }
}

const app = express();
const PORT = process.env.PORT || 3002;

// ミドルウェア（CORS設定を修正）
app.use(cors({
  origin: true, // 開発環境では全許可
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-user-id', 'x-display-name']
}));
app.use(express.json());

// レート制限対策ミドルウェア（開発環境では緩和）
let requestCount = 0;
let lastReset = Date.now();
const RATE_LIMIT_WINDOW = 60000; // 1分
const RATE_LIMIT_MAX = isProduction ? 100 : 1000; // 開発環境では制限を緩和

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
    message: `API is running (${isProduction ? 'Production' : 'Development'})`,
    timestamp: new Date().toISOString()
  });
});

// 基本的なAPIエンドポイント
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'runner-api',
    version: '1.0.0',
    environment: isProduction ? 'production' : 'development'
  });
});

// Firestore接続テストエンドポイント（本番環境のみ）
app.get('/api/test-firestore', async (req, res) => {
  if (!isProduction) {
    return res.json({
      status: 'skipped',
      message: 'Firestore test is only available in production environment',
      environment: 'development'
    });
  }

  try {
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
    
    // AI応答生成（エラーハンドリング強化）
    let reply, summary1line;
    try {
      const aiResponse = await generateAIResponse(
        { distance, duration, mood },
        recentRuns,
        streak
      );
      reply = aiResponse.reply;
      summary1line = aiResponse.summary1line;
    } catch (aiError) {
      console.warn('AI応答生成でエラーが発生しました、フォールバックを使用:', aiError);
      // フォールバック応答
      reply = `素晴らしい！${distance}kmを${duration}分で走ったね！今日も一緒に走れて楽しかった🏃‍♂️`;
      summary1line = `継続${streak + 1}日目、前回比+${(distance - 5).toFixed(1)}km、明日は${Math.round(duration * 0.8)}分ゆるジョグがおすすめ`;
    }
    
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
  console.log(`🌍 Environment: ${isProduction ? 'Production' : 'Development'}`);
});

export default app;
