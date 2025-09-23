import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';
import { RunRequest, RunResponse, FeedResponse, GoalRequest, GoalResponse, CheerleaderManagementResponse } from './types';
import { uploadCheerleaderImage, deleteCheerleaderImage, checkStorageBucket } from './storage';

// 環境変数の読み込み
dotenv.config();

// 環境判定
const isProduction = process.env.NODE_ENV === 'production' && process.env.GCP_PROJECT_ID;
console.log(`🌍 Environment: ${isProduction ? 'Production' : 'Development (Local DB)'}`);

// 条件分岐でデータベースサービスをインポート
let userService: any, runService: any, conversationService: any, goalService: any, cheerleaderService: any;
let generateCheerleaderResponses: any, generateNextSuggestion: any, generateSingleCheerleaderResponse: any, createRecentRunsSummary: any;

if (isProduction) {
  try {
    const dbModule = require('./database');
    const aiModule = require('./ai');
    userService = dbModule.userService;
    runService = dbModule.runService;
    conversationService = dbModule.conversationService;
    goalService = dbModule.goalService;
    cheerleaderService = dbModule.cheerleaderService;
    generateCheerleaderResponses = aiModule.generateCheerleaderResponses;
    generateNextSuggestion = aiModule.generateNextSuggestion;
    generateSingleCheerleaderResponse = aiModule.generateSingleCheerleaderResponse;
    createRecentRunsSummary = aiModule.createRecentRunsSummary;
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
    goalService = localDbModule.goalService;
    cheerleaderService = localDbModule.cheerleaderService;
    console.log('✅ Local database modules loaded');
    
    // ローカル開発用のモック応援団機能
    generateCheerleaderResponses = async (runData: any, recentRuns: any, streak: number) => {
      const mockCheerleaders = [
        {
          id: 'miki',
          name: 'ミキ',
          personality: 'cheerleader',
          avatar: '📣',
          color: '#FF6B9D',
          reply: '素晴らしい走りだったね！今日も一緒に走れて楽しかった ✨',
          summary1line: `[Summary: 継続${streak}日目、いいペースだったよ！]`
        },
        {
          id: 'takeshi',
          name: 'タケシ',
          personality: 'analyst',
          avatar: '🧠',
          color: '#4A90E2',
          reply: `${runData.distance}km、${runData.duration}分の記録を確認。着実に成長している`,
          summary1line: `[Summary: 継続${streak}日目、データ的に良好]`
        },
        {
          id: 'saki',
          name: 'サキ',
          personality: 'coach',
          avatar: '💪',
          color: '#F5A623',
          reply: `お疲れ様！${runData.distance}kmを完走、次回も期待してるよ`,
          summary1line: `[Summary: 継続${streak}日目、実力向上中]`
        },
        {
          id: 'yuu',
          name: 'ユウ',
          personality: 'healer',
          avatar: '😌',
          color: '#7ED321',
          reply: '今日も頑張ったね。一緒に走れて嬉しかったよ 😌',
          summary1line: `[Summary: 継続${streak}日目、無理せずいこう]`
        }
      ];
      
      return mockCheerleaders;
    };
    console.log('✅ Mock cheerleader responses loaded');
    
    generateNextSuggestion = (runData: any, streak: number, userGoal: any = null) => {
      const baseTime = Math.round(runData.duration * 0.8);
      
      if (userGoal && userGoal.isActive) {
        // 目標がある場合は目標を考慮した提案
        const goalTitle = userGoal.title;
        if (goalTitle.includes('ハーフマラソン') || goalTitle.includes('21km')) {
          return `「${goalTitle}」に向けて、明日は${baseTime + 5}分で距離を伸ばそう！`;
        } else if (goalTitle.includes('フルマラソン') || goalTitle.includes('42km')) {
          return `「${goalTitle}」への道のり、明日は${baseTime + 10}分で持久力アップ！`;
        } else if (goalTitle.includes('毎日') || goalTitle.includes('継続')) {
          return `「${goalTitle}」のため、明日も${baseTime}分で継続しよう！`;
        } else {
          return `「${goalTitle}」に向けて、明日は${baseTime}分のペースで頑張ろう！`;
        }
      }
      
      // 目標がない場合は通常の提案
      return `明日は${baseTime}分のゆるジョグで体を整えよう！`;
    };
      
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
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Multer設定（メモリストレージ）
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB制限（圧縮前）
  },
  fileFilter: (req, file, cb) => {
    // 画像ファイルのみ許可
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('画像ファイルのみアップロード可能です') as any, false);
    }
  }
});

// 開発環境用の画像圧縮関数
function compressImageDev(buffer: Buffer, maxWidth: number = 200, quality: number = 0.8): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    // 開発環境ではシンプルなBase64圧縮を実装
    
    // ファイルサイズをチェック
    if (buffer.length > 2 * 1024 * 1024) { // 2MB以上の場合
      // より小さなサイズに圧縮
      const compressedSize = Math.floor(buffer.length * 0.3); // 30%に圧縮
      const compressedBuffer = buffer.slice(0, compressedSize);
      resolve(compressedBuffer);
    } else {
      resolve(buffer);
    }
  });
}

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
    const { distance, duration, comment }: RunRequest = req.body;
    
    // バリデーション
    if (!distance || !duration) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'distance and duration are required'
      });
    }
    
    if (distance <= 0 || duration <= 0) {
      return res.status(400).json({
        error: 'Invalid values',
        message: 'distance and duration must be positive numbers'
      });
    }
    
    // 仮のユーザーID（実際の実装では認証から取得）
    const userId = req.headers['x-user-id'] as string || 'demo-user';
    const displayName = req.headers['x-display-name'] 
      ? decodeURIComponent(req.headers['x-display-name'] as string)
      : 'ランナー';
    
    // ユーザー作成または取得
    const user = await userService.createOrGetUser(userId, displayName);
    
    // ランニング記録保存
    const run = await runService.createRun(userId, { distance, duration, comment });
    
    // 最近のランニング記録取得
    const recentRuns = await runService.getRecentRuns(userId, 7);
    
    // 連続日数計算
    const streak = await runService.calculateStreak(userId);
    
    // ユーザーの目標を取得
    let userGoal = null;
    try {
      userGoal = await goalService.getUserGoal(userId);
    } catch (goalError) {
      console.warn('目標取得でエラーが発生しました:', goalError);
    }

    // 応援団応答生成（エラーハンドリング強化）
    let cheerleaders;
    console.log('🎭 Generating cheerleader responses...');
    try {
      // デフォルト応援団の初期化
      await cheerleaderService.initializeDefaultCheerleaders(userId);
      
      // ユーザーのアクティブな応援団を取得
      const userCheerleaders = await cheerleaderService.getUserActiveCheerleaders(userId);
      
      if (userCheerleaders.length === 0) {
        throw new Error('No active cheerleaders found');
      }
      
      // ユーザーの応援団から応答を生成
      const responsePromises = userCheerleaders.map(async (userCheerleader: any) => {
        try {
          const { reply, summary1line } = await generateSingleCheerleaderResponse(
            userCheerleader.cheerleaderId,
            { distance, duration, comment },
            createRecentRunsSummary(recentRuns),
            streak
          );
          
          return {
            id: userCheerleader.id,
            name: userCheerleader.name,
            personality: userCheerleader.personality,
            avatar: userCheerleader.avatar,
            color: userCheerleader.color,
            imageUrl: userCheerleader.imageUrl,
            reply,
            summary1line
          };
        } catch (error) {
          console.warn(`応援団 ${userCheerleader.name} の応答生成でエラー:`, error);
          // フォールバック応答
          return {
            id: userCheerleader.id,
            name: userCheerleader.name,
            personality: userCheerleader.personality,
            avatar: userCheerleader.avatar,
            color: userCheerleader.color,
            imageUrl: userCheerleader.imageUrl,
            reply: `素晴らしい！${distance}kmを${duration}分で走ったね！今日も一緒に走れて楽しかった${userCheerleader.avatar}`,
            summary1line: `継続${streak + 1}日目、前回比+${(distance - 5).toFixed(1)}km、明日は${Math.round(duration * 0.8)}分ゆるジョグがおすすめ`
          };
        }
      });
      
      cheerleaders = await Promise.all(responsePromises);
      console.log('✅ Cheerleader responses generated:', cheerleaders.length, 'members');
    } catch (aiError) {
      console.warn('❌ 応援団応答生成でエラーが発生しました、フォールバックを使用:', aiError);
      // フォールバック応答
      cheerleaders = [
        {
          id: 'fallback',
          name: '応援団',
          personality: 'supportive',
          avatar: '🏃‍♂️',
          color: '#4A90E2',
          imageUrl: undefined,
          reply: `素晴らしい！${distance}kmを${duration}分で走ったね！今日も一緒に走れて楽しかった🏃‍♂️`,
          summary1line: `継続${streak + 1}日目、前回比+${(distance - 5).toFixed(1)}km、明日は${Math.round(duration * 0.8)}分ゆるジョグがおすすめ`
        }
      ];
      console.log('⚠️ Using fallback cheerleader response');
    }
    
    // 会話保存（ユーザーメッセージを最初に保存して表示順序を正しくする）
    const userMessage = `${distance}km走りました！${duration}分です${comment ? `\n「${comment}」` : ''}`;
    
    // ユーザーメッセージを最初に保存（表示順序で先頭に来るように）
    await conversationService.createConversation(
      userId,
      run.id,
      userMessage,
      '', // ユーザーメッセージなのでAI応答は空
      ''
    );
    
    // 応援団の4人分のメッセージを後に保存（表示順序のため）
    for (const cheerleader of cheerleaders) {
      // undefinedフィールドをクリーンアップ
      const cleanCheerleader = {
        ...cheerleader,
        imageUrl: cheerleader.imageUrl || null // undefinedをnullに変換
      };
      
      await conversationService.createConversation(
        userId,
        run.id,
        '', // 応援団メッセージなのでユーザーメッセージは空
        cheerleader.reply,
        cheerleader.summary1line,
        cleanCheerleader // クリーンアップされた応援団情報を追加
      );
    }
    
    // 次の提案生成（目標を考慮）
    const nextSuggestion = generateNextSuggestion({ distance, duration }, streak, userGoal);
    
    // ユーザーの連続日数更新
    await userService.updateUser(userId, {
      streak,
      lastRunAt: new Date(),
    });
    
    const response: RunResponse = {
      cheerleaders,
      streak,
      nextSuggestion,
    };
    
    console.log('📤 Sending response:', JSON.stringify(response, null, 2));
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

// GET /api/goal - 現在の目標取得
app.get('/api/goal', async (req, res) => {
  try {
    const userId = req.headers['x-user-id'] as string || 'demo-user';
    
    const goal = await goalService.getUserGoal(userId);
    
    // 目標がある場合はAIフィードバックを生成
    let feedback: string | undefined = undefined;
    if (goal && goal.isActive) {
      // 最近のランニング記録を取得してフィードバック生成
      const recentRuns = await runService.getRecentRuns(userId, 7);
      const streak = await runService.calculateStreak(userId);
      
      feedback = await generateGoalFeedback(goal, recentRuns, streak);
    }
    
    const response: GoalResponse = {
      goal,
      feedback
    };
    
    res.json(response);
    
  } catch (error) {
    console.error('GET /api/goal error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch goal data'
    });
  }
});

// POST /api/goal - 目標設定・更新
app.post('/api/goal', async (req, res) => {
  try {
    const { title, description, deadline }: GoalRequest = req.body;
    
    // バリデーション
    if (!title || title.trim().length === 0) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'title is required'
      });
    }
    
    if (title.length > 200) {
      return res.status(400).json({
        error: 'Invalid title',
        message: 'title must be less than 200 characters'
      });
    }
    
    const userId = req.headers['x-user-id'] as string || 'demo-user';
    
    // 既存の目標があれば無効化（1ユーザー1目標）
    await goalService.deactivateUserGoals(userId);
    
    // 新しい目標を作成
    const goalData = {
      title: title.trim(),
      description: description?.trim() || undefined,
      deadline: deadline ? new Date(deadline) : undefined
    };
    
    const goal = await goalService.createGoal(userId, goalData);
    
    // AIフィードバックを生成
    const recentRuns = await runService.getRecentRuns(userId, 7);
    const streak = await runService.calculateStreak(userId);
    const feedback = await generateGoalFeedback(goal, recentRuns, streak);
    
    const response: GoalResponse = {
      goal,
      feedback
    };
    
    res.json(response);
    
  } catch (error) {
    console.error('POST /api/goal error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to create goal'
    });
  }
});

// PUT /api/goal/complete - 目標達成マーク
app.put('/api/goal/complete', async (req, res) => {
  try {
    const userId = req.headers['x-user-id'] as string || 'demo-user';
    
    const goal = await goalService.completeUserGoal(userId);
    
    if (!goal) {
      return res.status(404).json({
        error: 'Goal not found',
        message: 'No active goal found for user'
      });
    }
    
    // 達成おめでとうメッセージを生成
    const feedback = `🎉 おめでとう！「${goal.title}」を達成したね！本当に素晴らしい努力だった。次の目標も一緒に頑張ろう！`;
    
    const response: GoalResponse = {
      goal,
      feedback
    };
    
    res.json(response);
    
  } catch (error) {
    console.error('PUT /api/goal/complete error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to complete goal'
    });
  }
});

// 目標に対するAIフィードバック生成関数
async function generateGoalFeedback(goal: any, recentRuns: any[], streak: number): Promise<string> {
  try {
    // シンプルな励ましメッセージ生成
    const encouragements = [
      `「${goal.title}」に向けて頑張ってるね！`,
      `目標の「${goal.title}」、とても素晴らしい目標だと思う！`,
      `「${goal.title}」への道のり、一歩ずつ進んでいこう！`,
      `目標達成に向けて、今の調子で続けていこう！`
    ];
    
    const baseMessage = encouragements[Math.floor(Math.random() * encouragements.length)];
    
    // 連続日数に応じた追加メッセージ
    let streakMessage = '';
    if (streak > 0) {
      if (streak >= 7) {
        streakMessage = ` ${streak}日連続は本当にすごい！🔥`;
      } else if (streak >= 3) {
        streakMessage = ` ${streak}日連続で順調だね！`;
      } else {
        streakMessage = ` 継続していて偉いよ！`;
      }
    }
    
    // 最近の記録に応じたメッセージ
    let recentMessage = '';
    if (recentRuns.length > 0) {
      const totalDistance = recentRuns.reduce((sum, run) => sum + run.distance, 0);
      if (totalDistance > 20) {
        recentMessage = ' 最近よく走れてるね！';
      } else if (totalDistance > 10) {
        recentMessage = ' いいペースで続けられてるね！';
      }
    }
    
    return baseMessage + streakMessage + recentMessage;
    
  } catch (error) {
    console.warn('Goal feedback generation error:', error);
    return `「${goal.title}」に向けて頑張ってるね！一緒に達成しよう！`;
  }
}

// エラーハンドリング
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Something went wrong!',
    message: err.message
  });
});

// ===== 画像アップロードAPI =====

// POST /api/cheerleaders/upload-image - 応援団アイコン画像アップロード
app.post('/api/cheerleaders/upload-image', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: 'No image file',
        message: '画像ファイルが選択されていません'
      });
    }

    // ファイルサイズチェック（圧縮前）
    if (req.file.size > 10 * 1024 * 1024) {
      return res.status(400).json({
        error: 'File too large',
        message: 'ファイルサイズが10MBを超えています'
      });
    }

    const userId = req.headers['x-user-id'] as string || 'demo-user';
    const cheerleaderId = req.body.cheerleaderId || 'temp';

    console.log(`📸 Original image size: ${(req.file.size / 1024 / 1024).toFixed(2)}MB`);
    console.log(`🌍 Environment: ${isProduction ? 'Production (Firebase Storage)' : 'Development (Base64)'}`);

    let imageUrl: string;
    let originalSize: number;
    let compressedSize: number;

    if (isProduction) {
      // 本番環境: Firebase Storage
      try {
        imageUrl = await uploadCheerleaderImage(req.file, userId, cheerleaderId);
        originalSize = req.file.size;
        compressedSize = req.file.size; // Firebase Storage側で圧縮される
      } catch (storageError) {
        console.error('❌ Firebase Storage upload failed, falling back to Base64:', storageError);
        // Firebase Storageが失敗した場合はBase64にフォールバック
        const compressedBuffer = await compressImageDev(req.file.buffer);
        const base64Image = compressedBuffer.toString('base64');
        const mimeType = req.file.mimetype;
        imageUrl = `data:${mimeType};base64,${base64Image}`;
        originalSize = req.file.size;
        compressedSize = compressedBuffer.length;
      }
    } else {
      // 開発環境: Base64
      const compressedBuffer = await compressImageDev(req.file.buffer);
      console.log(`📸 Compressed image size: ${(compressedBuffer.length / 1024 / 1024).toFixed(2)}MB`);
      
      const base64Image = compressedBuffer.toString('base64');
      const mimeType = req.file.mimetype;
      imageUrl = `data:${mimeType};base64,${base64Image}`;
      originalSize = req.file.size;
      compressedSize = compressedBuffer.length;
    }

    res.json({
      success: true,
      imageUrl: imageUrl,
      message: `画像がアップロードされました（${isProduction ? 'Firebase Storage' : 'Base64'}）`,
      originalSize: originalSize,
      compressedSize: compressedSize
    });

  } catch (error) {
    console.error('画像アップロードエラー:', error);
    res.status(500).json({
      error: 'Upload failed',
      message: error instanceof Error ? error.message : '画像のアップロードに失敗しました'
    });
  }
});

// ===== 応援団管理API =====

// GET /api/cheerleaders - ユーザーの応援団一覧取得
app.get('/api/cheerleaders', async (req, res) => {
  try {
    const userId = req.headers['x-user-id'] as string || 'demo-user';
    
    // デフォルト応援団の初期化
    await cheerleaderService.initializeDefaultCheerleaders(userId);
    
    const cheerleaders = await cheerleaderService.getUserCheerleaders(userId);
    const activeCount = cheerleaders.filter((c: any) => c.isActive).length;
    
    res.json({
      cheerleaders,
      totalCount: cheerleaders.length,
      activeCount
    });
  } catch (error) {
    console.error('応援団一覧取得エラー:', error);
    res.status(500).json({
      error: 'Failed to fetch cheerleaders',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// POST /api/cheerleaders - 新しい応援団追加
app.post('/api/cheerleaders', async (req, res) => {
  try {
    const userId = req.headers['x-user-id'] as string || 'demo-user';
    const { name, personality, color, avatar, traits, promptStyle } = req.body;
    
    // バリデーション
    if (!name || !personality || !color || !avatar || !traits || !promptStyle) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'name, personality, color, avatar, traits, and promptStyle are required'
      });
    }
    
    if (name.length > 20) {
      return res.status(400).json({
        error: 'Invalid name',
        message: 'Name must be 20 characters or less'
      });
    }
    
    if (traits.length > 5) {
      return res.status(400).json({
        error: 'Invalid traits',
        message: 'Maximum 5 traits allowed'
      });
    }
    
    if (promptStyle.length > 200) {
      return res.status(400).json({
        error: 'Invalid prompt style',
        message: 'Prompt style must be 200 characters or less'
      });
    }
    
    const newCheerleader = await cheerleaderService.createCheerleader(userId, {
      name,
      personality,
      color,
      avatar,
      traits,
      promptStyle
    });
    
    res.status(201).json({
      cheerleader: newCheerleader,
      message: '応援団が追加されました'
    });
  } catch (error) {
    console.error('応援団追加エラー:', error);
    res.status(400).json({
      error: 'Failed to create cheerleader',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// PUT /api/cheerleaders/:id - 応援団編集
app.put('/api/cheerleaders/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    // バリデーション
    if (updates.name && updates.name.length > 20) {
      return res.status(400).json({
        error: 'Invalid name',
        message: 'Name must be 20 characters or less'
      });
    }
    
    if (updates.traits && updates.traits.length > 5) {
      return res.status(400).json({
        error: 'Invalid traits',
        message: 'Maximum 5 traits allowed'
      });
    }
    
    if (updates.promptStyle && updates.promptStyle.length > 200) {
      return res.status(400).json({
        error: 'Invalid prompt style',
        message: 'Prompt style must be 200 characters or less'
      });
    }
    
    const updatedCheerleader = await cheerleaderService.updateCheerleader(id, updates);
    
    if (!updatedCheerleader) {
      return res.status(404).json({
        error: 'Cheerleader not found',
        message: '指定された応援団が見つかりません'
      });
    }
    
    res.json({
      cheerleader: updatedCheerleader,
      message: '応援団が更新されました'
    });
  } catch (error) {
    console.error('応援団更新エラー:', error);
    res.status(400).json({
      error: 'Failed to update cheerleader',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// DELETE /api/cheerleaders/:id - 応援団削除
app.delete('/api/cheerleaders/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // 削除前に応援団情報を取得（画像URLを取得するため）
    const cheerleader = await cheerleaderService.getCheerleaderById(id);
    
    const success = await cheerleaderService.deleteCheerleader(id);
    
    if (!success) {
      return res.status(404).json({
        error: 'Cheerleader not found',
        message: '指定された応援団が見つかりません'
      });
    }

    // 本番環境で画像が設定されている場合はFirebase Storageからも削除
    if (isProduction && cheerleader?.imageUrl && cheerleader.imageUrl.startsWith('https://storage.googleapis.com/')) {
      try {
        await deleteCheerleaderImage(cheerleader.imageUrl);
        console.log(`✅ Deleted image from Firebase Storage: ${cheerleader.imageUrl}`);
      } catch (imageError) {
        console.warn('⚠️ Failed to delete image from Firebase Storage:', imageError);
        // 画像削除の失敗は応援団削除を妨げない
      }
    }
    
    res.json({
      message: '応援団が削除されました'
    });
  } catch (error) {
    console.error('応援団削除エラー:', error);
    res.status(400).json({
      error: 'Failed to delete cheerleader',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// PUT /api/cheerleaders/:id/toggle - 表示/非表示切り替え
app.put('/api/cheerleaders/:id/toggle', async (req, res) => {
  try {
    const { id } = req.params;
    
    const updatedCheerleader = await cheerleaderService.toggleCheerleaderActive(id);
    
    if (!updatedCheerleader) {
      return res.status(404).json({
        error: 'Cheerleader not found',
        message: '指定された応援団が見つかりません'
      });
    }
    
    res.json({
      cheerleader: updatedCheerleader,
      message: updatedCheerleader.isActive ? '応援団を表示しました' : '応援団を非表示にしました'
    });
  } catch (error) {
    console.error('応援団切り替えエラー:', error);
    res.status(400).json({
      error: 'Failed to toggle cheerleader',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// PUT /api/cheerleaders/order - 応援団の順序変更
app.put('/api/cheerleaders/order', async (req, res) => {
  try {
    const userId = req.headers['x-user-id'] as string || 'demo-user';
    const { cheerleaderIds } = req.body;
    
    if (!Array.isArray(cheerleaderIds)) {
      return res.status(400).json({
        error: 'Invalid request',
        message: 'cheerleaderIds must be an array'
      });
    }
    
    await cheerleaderService.updateCheerleaderOrder(userId, cheerleaderIds);
    
    res.json({
      message: '応援団の順序が更新されました'
    });
  } catch (error) {
    console.error('応援団順序更新エラー:', error);
    res.status(500).json({
      error: 'Failed to update cheerleader order',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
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
