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
    mood: '🙂' | '😐' | '🙁';
  }): Promise<Run> {
    return withFirestoreErrorHandling(async () => {
      const paceCalc = runData.duration / runData.distance; // min/km
      
      const newRun: Omit<Run, 'id'> = {
        userId,
        date: new Date(),
        distance: runData.distance,
        duration: runData.duration,
        mood: runData.mood,
        paceCalc,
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
    summary1line: string
  ): Promise<Conversation> {
    return withFirestoreErrorHandling(async () => {
      const newConversation: Omit<Conversation, 'id'> = {
        userId,
        runId,
        userMsg,
        aiReply,
        summary1line,
        createdAt: new Date(),
        updatedAt: new Date(),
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
