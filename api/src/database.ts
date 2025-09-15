import { Firestore } from '@google-cloud/firestore';
import { User, Run, Conversation } from './types';

// Firestore インスタンス
const db = new Firestore({
  projectId: process.env.GCP_PROJECT_ID || 'run-fun-hackathon-2025',
  // 本番環境ではサービスアカウントキーを使用
  // 開発環境では Application Default Credentials を使用
});

// Collections
const USERS_COLLECTION = 'users';
const RUNS_COLLECTION = 'runs';
const CONVERSATIONS_COLLECTION = 'conversations';

// ユーザー関連の操作
export const userService = {
  // ユーザー作成または取得
  async createOrGetUser(userId: string, displayName: string): Promise<User> {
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
  },

  // ユーザー情報更新
  async updateUser(userId: string, updates: Partial<User>): Promise<void> {
    const userRef = db.collection(USERS_COLLECTION).doc(userId);
    await userRef.update({
      ...updates,
      updatedAt: new Date(),
    });
  },

  // ユーザー取得
  async getUser(userId: string): Promise<User | null> {
    const userDoc = await db.collection(USERS_COLLECTION).doc(userId).get();
    if (!userDoc.exists) return null;
    return { id: userId, ...userDoc.data() } as User;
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
  },

  // ユーザーの最近のランニング記録取得
  async getRecentRuns(userId: string, limit: number = 7): Promise<Run[]> {
    const runsSnapshot = await db
      .collection(RUNS_COLLECTION)
      .where('userId', '==', userId)
      .orderBy('date', 'desc')
      .limit(limit)
      .get();
    
    return runsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Run[];
  },

  // 連続日数計算
  async calculateStreak(userId: string): Promise<number> {
    const runsSnapshot = await db
      .collection(RUNS_COLLECTION)
      .where('userId', '==', userId)
      .orderBy('date', 'desc')
      .get();
    
    if (runsSnapshot.empty) return 0;
    
    const runs = runsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Run[];
    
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
  },

  // ユーザーの最近の会話取得
  async getRecentConversations(userId: string, limit: number = 7): Promise<Conversation[]> {
    const conversationsSnapshot = await db
      .collection(CONVERSATIONS_COLLECTION)
      .where('userId', '==', userId)
      .orderBy('createdAt', 'desc')
      .limit(limit)
      .get();
    
    return conversationsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Conversation[];
  },
};
