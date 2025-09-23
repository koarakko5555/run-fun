import { User, Run, Conversation, Goal } from './types';

// ローカル用メモリストレージ
const localDB = {
  users: new Map<string, User>(),
  runs: new Map<string, Run>(),
  conversations: new Map<string, Conversation>(),
  goals: new Map<string, Goal>(),
};

// ユニークIDの生成
function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// ユーザー関連の操作
export const userService = {
  // ユーザー作成または取得
  async createOrGetUser(userId: string, displayName: string): Promise<User> {
    const existingUser = localDB.users.get(userId);
    if (existingUser) {
      return existingUser;
    }
    
    const newUser: User = {
      id: userId,
      displayName,
      persona: 'ランニング相棒',
      streak: 0,
      lastRunAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    localDB.users.set(userId, newUser);
    return newUser;
  },

  // ユーザー情報更新
  async updateUser(userId: string, updates: Partial<User>): Promise<void> {
    const user = localDB.users.get(userId);
    if (user) {
      const updatedUser = {
        ...user,
        ...updates,
        updatedAt: new Date(),
      };
      localDB.users.set(userId, updatedUser);
    }
  },

  // ユーザー取得
  async getUser(userId: string): Promise<User | null> {
    return localDB.users.get(userId) || null;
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
    const id = generateId('run');
    const paceCalc = runData.duration / runData.distance; // min/km
    
    const newRun: Run = {
      id,
      userId,
      date: new Date(),
      distance: runData.distance,
      duration: runData.duration,
      mood: runData.mood,
      paceCalc,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    localDB.runs.set(id, newRun);
    return newRun;
  },

  // ユーザーの最近のランニング記録取得
  async getRecentRuns(userId: string, limit: number = 7): Promise<Run[]> {
    const userRuns = Array.from(localDB.runs.values())
      .filter(run => run.userId === userId)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, limit);
    
    return userRuns;
  },

  // 連続日数計算
  async calculateStreak(userId: string): Promise<number> {
    const runs = Array.from(localDB.runs.values())
      .filter(run => run.userId === userId)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    if (runs.length === 0) return 0;
    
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
    summary1line: string,
    cheerleader?: any // 応援団情報（オプション）
  ): Promise<Conversation> {
    const id = generateId('conversation');
    
    const newConversation: Conversation = {
      id,
      userId,
      runId,
      userMsg,
      aiReply,
      summary1line,
      createdAt: new Date(),
      updatedAt: new Date(),
      cheerleader, // 応援団情報を追加
    };
    
    localDB.conversations.set(id, newConversation);
    return newConversation;
  },

  // ユーザーの最近の会話取得
  async getRecentConversations(userId: string, limit: number = 7): Promise<Conversation[]> {
    const userConversations = Array.from(localDB.conversations.values())
      .filter(conversation => conversation.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, limit);
    
    return userConversations;
  },
};

// 目標関連の操作
export const goalService = {
  // ユーザーの現在の目標取得
  async getUserGoal(userId: string): Promise<Goal | null> {
    const userGoals = Array.from(localDB.goals.values())
      .filter(goal => goal.userId === userId && goal.isActive)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    
    return userGoals[0] || null;
  },

  // 目標作成
  async createGoal(userId: string, goalData: {
    title: string;
    description?: string;
    deadline?: Date;
  }): Promise<Goal> {
    const id = generateId('goal');
    
    const newGoal: Goal = {
      id,
      userId,
      title: goalData.title,
      description: goalData.description,
      deadline: goalData.deadline,
      isActive: true,
      isCompleted: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    localDB.goals.set(id, newGoal);
    return newGoal;
  },

  // ユーザーの既存目標を無効化（1ユーザー1目標）
  async deactivateUserGoals(userId: string): Promise<void> {
    const userGoals = Array.from(localDB.goals.values())
      .filter(goal => goal.userId === userId && goal.isActive);
    
    for (const goal of userGoals) {
      const updatedGoal = {
        ...goal,
        isActive: false,
        updatedAt: new Date(),
      };
      localDB.goals.set(goal.id, updatedGoal);
    }
  },

  // 目標達成マーク
  async completeUserGoal(userId: string): Promise<Goal | null> {
    const activeGoal = await this.getUserGoal(userId);
    
    if (!activeGoal) {
      return null;
    }
    
    const completedGoal = {
      ...activeGoal,
      isCompleted: true,
      isActive: false,
      updatedAt: new Date(),
    };
    
    localDB.goals.set(activeGoal.id, completedGoal);
    return completedGoal;
  },
};

// デバッグ用: ローカルDBの状態確認
export const debugLocalDB = () => {
  console.log('Local DB Status:', {
    users: localDB.users.size,
    runs: localDB.runs.size,
    conversations: localDB.conversations.size,
    goals: localDB.goals.size
  });
};
