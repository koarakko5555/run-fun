import { Firestore } from '@google-cloud/firestore';
import { User, Run, Conversation } from './types';

// Firestore インスタンス
const db = new Firestore({
  projectId: process.env.PROJECT_ID || 'run-fun-hackathon-2025',
  // Cloud Run環境では自動的にApplication Default Credentialsを使用
});

// データベース接続エラーハンドリング
class DatabaseError extends Error {
  constructor(message: string, public originalError?: Error) {
    super(message);
    this.name = 'DatabaseError';
  }
}

// Firestore操作のラッパー関数（エラーハンドリング付き）
async function withFirestoreErrorHandling<T>(
  operation: () => Promise<T>,
  operationName: string
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    console.error(`Firestore ${operationName} error:`, error);
    
    if (error instanceof Error) {
      if (error.message.includes('permission') || error.message.includes('auth')) {
        throw new DatabaseError(`Firestore認証エラー: ${operationName}`, error);
      } else if (error.message.includes('quota') || error.message.includes('limit')) {
        throw new DatabaseError(`Firestoreクォータ制限: ${operationName}`, error);
      } else if (error.message.includes('network') || error.message.includes('timeout')) {
        throw new DatabaseError(`Firestore接続エラー: ${operationName}`, error);
      }
    }
    
    throw new DatabaseError(`Firestore操作失敗: ${operationName}`, error as Error);
  }
}

// Collections
const USERS_COLLECTION = 'users';
const RUNS_COLLECTION = 'runs';
const CONVERSATIONS_COLLECTION = 'conversations';

// ユーザー関連の操作
export const userService = {
  // ユーザー作成または取得
  async createOrGetUser(userId: string, displayName: string): Promise<User> {
    return withFirestoreErrorHandling(async () => {
      const userRef = db.collection(USERS_COLLECTION).doc(userId);
      const userDoc = await userRef.get();
      
      if (userDoc.exists) {
        return { id: userId, ...userDoc.data() } as User;
      }
      
      const newUser: Omit<User, 'id'> = {
        displayName,
        persona: 'ランニング相棒',
        streak: 0,
        lastRunAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      
      await userRef.set(newUser);
      return { id: userId, ...newUser };
    }, 'createOrGetUser');
  },

  // ユーザー情報更新
  async updateUser(userId: string, updates: Partial<User>): Promise<void> {
    return withFirestoreErrorHandling(async () => {
      const userRef = db.collection(USERS_COLLECTION).doc(userId);
      await userRef.update({
        ...updates,
        updatedAt: new Date(),
      });
    }, 'updateUser');
  },

  // ユーザー取得
  async getUser(userId: string): Promise<User | null> {
    return withFirestoreErrorHandling(async () => {
      const userDoc = await db.collection(USERS_COLLECTION).doc(userId).get();
      if (!userDoc.exists) return null;
      return { id: userId, ...userDoc.data() } as User;
    }, 'getUser');
  },
};

// ランニング記録関連の操作
export const runService = {
  // ランニング記録保存
  async createRun(userId: string, runData: {
    distance: number;
    duration: number;
    comment?: string;
  }): Promise<Run> {
    return withFirestoreErrorHandling(async () => {
      const paceCalc = runData.duration / runData.distance; // min/km
      
      const newRun: Omit<Run, 'id'> = {
        userId,
        date: new Date(),
        distance: runData.distance,
        duration: runData.duration,
        paceCalc,
        comment: runData.comment,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      
      const runRef = await db.collection(RUNS_COLLECTION).add(newRun);
      return { id: runRef.id, ...newRun };
    }, 'createRun');
  },

  // ユーザーの最近のランニング記録取得
  async getRecentRuns(userId: string, limit: number = 7): Promise<Run[]> {
    return withFirestoreErrorHandling(async () => {
      const runsSnapshot = await db
        .collection(RUNS_COLLECTION)
        .where('userId', '==', userId)
        .orderBy('date', 'desc')
        .limit(limit)
        .get();
      
      return runsSnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          date: data.date?.toDate ? data.date.toDate() : new Date(data.date),
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt),
          updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date(data.updatedAt)
        };
      }) as Run[];
    }, 'getRecentRuns');
  },

  // 連続日数計算
  async calculateStreak(userId: string): Promise<number> {
    return withFirestoreErrorHandling(async () => {
      const runsSnapshot = await db
        .collection(RUNS_COLLECTION)
        .where('userId', '==', userId)
        .orderBy('date', 'desc')
        .get();
      
      if (runsSnapshot.empty) return 0;
      
      const runs = runsSnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          date: data.date?.toDate ? data.date.toDate() : new Date(data.date),
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt),
          updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date(data.updatedAt)
        };
      }) as Run[];
      
      let streak = 0;
      let currentDate = new Date();
      currentDate.setHours(0, 0, 0, 0);
      
      for (const run of runs) {
        const runDate = new Date(run.date);
        runDate.setHours(0, 0, 0, 0);
        
        const diffDays = Math.floor((currentDate.getTime() - runDate.getTime()) / (1000 * 60 * 60 * 24));
        
        if (diffDays === streak) {
          streak++;
          currentDate.setDate(currentDate.getDate() - 1);
        } else if (diffDays > streak) {
          break;
        }
      }
      
      return streak;
    }, 'calculateStreak');
  },
};

// 会話関連の操作
export const conversationService = {
  // 会話保存
  async createConversation(
    userId: string,
    runId: string,
    userMsg: string,
    aiReply: string,
    summary1line: string,
    cheerleader?: any // 応援団情報（オプション）
  ): Promise<Conversation> {
    return withFirestoreErrorHandling(async () => {
      // undefinedフィールドをクリーンアップする関数
      const cleanObject = (obj: any): any => {
        if (obj === null || obj === undefined) return obj;
        if (typeof obj !== 'object') return obj;
        if (Array.isArray(obj)) return obj.map(cleanObject);
        
        const cleaned: any = {};
        for (const [key, value] of Object.entries(obj)) {
          if (value !== undefined) {
            cleaned[key] = cleanObject(value);
          }
        }
        return cleaned;
      };

      const newConversation: Omit<Conversation, 'id'> = {
        userId,
        runId,
        userMsg,
        aiReply,
        summary1line,
        createdAt: new Date(),
        updatedAt: new Date(),
        ...(cheerleader && { cheerleader: cleanObject(cheerleader) }), // 応援団情報を追加（undefinedフィールドをクリーンアップ）
      };
      
      const conversationRef = await db.collection(CONVERSATIONS_COLLECTION).add(newConversation);
      return { id: conversationRef.id, ...newConversation };
    }, 'createConversation');
  },

  // ユーザーの最近の会話取得
  async getRecentConversations(userId: string, limit: number = 7): Promise<Conversation[]> {
    return withFirestoreErrorHandling(async () => {
      const conversationsSnapshot = await db
        .collection(CONVERSATIONS_COLLECTION)
        .where('userId', '==', userId)
        .orderBy('createdAt', 'desc')
        .limit(limit)
        .get();
      
      return conversationsSnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt),
          updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date(data.updatedAt)
        };
      }) as Conversation[];
    }, 'getRecentConversations');
  },
};

// 応援団サービス（本番環境用）
export const cheerleaderService = {
  // デフォルト応援団の初期化
  async initializeDefaultCheerleaders(userId: string): Promise<void> {
    return withFirestoreErrorHandling(async () => {
      // 既存の応援団をチェック
      const existingSnapshot = await db
        .collection('userCheerleaders')
        .where('userId', '==', userId)
        .get();
      
      if (!existingSnapshot.empty) {
        return; // 既に初期化済み
      }

      const defaultCheerleaders = [
        {
          cheerleaderId: 'yuu',
          name: 'ユウ',
          personality: 'healer',
          color: '#7ED321',
          avatar: '😌',
          traits: ['優しい', '共感的', '癒し', 'メンタルケア'],
          promptStyle: '優しく寄り添い、メンタル面をケア。頑張りを認めて安心感を与える'
        },
        {
          cheerleaderId: 'saki',
          name: 'サキ',
          personality: 'coach',
          color: '#F5A623',
          avatar: '💪',
          traits: ['実践的', '経験豊富', '的確', '厳しく優しい'],
          promptStyle: '実践的なアドバイスと次回への提案。厳しくも愛のあるコーチング'
        },
        {
          cheerleaderId: 'takeshi',
          name: 'タケシ',
          personality: 'analyst',
          color: '#4A90E2',
          avatar: '🧠',
          traits: ['論理的', '分析好き', '冷静', 'データ重視'],
          promptStyle: 'データや数値を交えて冷静に分析。成長や改善点を具体的に指摘'
        },
        {
          cheerleaderId: 'miki',
          name: 'ミキ',
          personality: 'cheerleader',
          color: '#FF6B9D',
          avatar: '📣',
          traits: ['明るい', '元気', '褒め上手', '前向き'],
          promptStyle: '明るく元気に、とにかく褒めて応援する。絵文字は✨🎉💪などを使用'
        }
      ];

      const batch = db.batch();
      
      defaultCheerleaders.forEach((defaultCheerleader, index) => {
        const newCheerleaderRef = db.collection('userCheerleaders').doc();
        const newCheerleader = {
          userId,
          cheerleaderId: defaultCheerleader.cheerleaderId,
          name: defaultCheerleader.name,
          personality: defaultCheerleader.personality,
          color: defaultCheerleader.color,
          avatar: defaultCheerleader.avatar,
          traits: defaultCheerleader.traits,
          promptStyle: defaultCheerleader.promptStyle,
          isActive: true,
          isCustom: false,
          order: index,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        
        batch.set(newCheerleaderRef, newCheerleader);
      });

      await batch.commit();
    }, 'initializeDefaultCheerleaders');
  },

  // ユーザーの応援団一覧取得
  async getUserCheerleaders(userId: string): Promise<any[]> {
    return withFirestoreErrorHandling(async () => {
      const snapshot = await db
        .collection('userCheerleaders')
        .where('userId', '==', userId)
        .get();
      
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
    }, 'getUserCheerleaders');
  },

  // ユーザーのアクティブな応援団取得
  async getUserActiveCheerleaders(userId: string): Promise<any[]> {
    return withFirestoreErrorHandling(async () => {
      const snapshot = await db
        .collection('userCheerleaders')
        .where('userId', '==', userId)
        .where('isActive', '==', true)
        .get();
      
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
    }, 'getUserActiveCheerleaders');
  },

  // 応援団作成
  async createCheerleader(userId: string, cheerleaderData: any): Promise<any> {
    return withFirestoreErrorHandling(async () => {
      const newCheerleader = {
        userId,
        ...cheerleaderData,
        isActive: true,
        isCustom: true,
        order: 999, // カスタム応援団は最後に配置
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      
      const docRef = await db.collection('userCheerleaders').add(newCheerleader);
      return { id: docRef.id, ...newCheerleader };
    }, 'createCheerleader');
  },

  // 応援団更新
  async updateCheerleader(id: string, updates: any): Promise<any> {
    return withFirestoreErrorHandling(async () => {
      const docRef = db.collection('userCheerleaders').doc(id);
      const updateData = {
        ...updates,
        updatedAt: new Date(),
      };
      
      await docRef.update(updateData);
      const updatedDoc = await docRef.get();
      return { id: updatedDoc.id, ...updatedDoc.data() };
    }, 'updateCheerleader');
  },

  // 応援団削除
  async deleteCheerleader(id: string): Promise<boolean> {
    return withFirestoreErrorHandling(async () => {
      await db.collection('userCheerleaders').doc(id).delete();
      return true;
    }, 'deleteCheerleader');
  },

  // 応援団取得（ID指定）
  async getCheerleaderById(id: string): Promise<any> {
    return withFirestoreErrorHandling(async () => {
      const doc = await db.collection('userCheerleaders').doc(id).get();
      if (!doc.exists) {
        return null;
      }
      return { id: doc.id, ...doc.data() };
    }, 'getCheerleaderById');
  },

  // 応援団の表示/非表示切り替え
  async toggleCheerleaderActive(id: string): Promise<any> {
    return withFirestoreErrorHandling(async () => {
      const docRef = db.collection('userCheerleaders').doc(id);
      const doc = await docRef.get();
      
      if (!doc.exists) {
        return null;
      }
      
      const currentData = doc.data();
      const newActiveState = !currentData?.isActive;
      
      await docRef.update({
        isActive: newActiveState,
        updatedAt: new Date(),
      });
      
      return { id: doc.id, ...currentData, isActive: newActiveState };
    }, 'toggleCheerleaderActive');
  },

  // 応援団の順序更新
  async updateCheerleaderOrder(userId: string, cheerleaderIds: string[]): Promise<void> {
    return withFirestoreErrorHandling(async () => {
      const batch = db.batch();
      
      cheerleaderIds.forEach((id, index) => {
        const docRef = db.collection('userCheerleaders').doc(id);
        batch.update(docRef, {
          order: index,
          updatedAt: new Date(),
        });
      });
      
      await batch.commit();
    }, 'updateCheerleaderOrder');
  },
};
