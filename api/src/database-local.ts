import { User, Run, Conversation, Goal, UserCheerleader, CheerleaderRequest } from './types';

// ローカル用メモリストレージ
const localDB = {
  users: new Map<string, User>(),
  runs: new Map<string, Run>(),
  conversations: new Map<string, Conversation>(),
  goals: new Map<string, Goal>(),
  userCheerleaders: new Map<string, UserCheerleader>(),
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
    comment?: string;
  }): Promise<Run> {
    const id = generateId('run');
    const paceCalc = runData.duration / runData.distance; // min/km
    
    const newRun: Run = {
      id,
      userId,
      date: new Date(),
      distance: runData.distance,
      duration: runData.duration,
      paceCalc,
      comment: runData.comment,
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

// 応援団管理関連の操作
export const cheerleaderService = {
  // ユーザーの応援団一覧取得
  async getUserCheerleaders(userId: string): Promise<UserCheerleader[]> {
    const userCheerleaders = Array.from(localDB.userCheerleaders.values())
      .filter(cheerleader => cheerleader.userId === userId)
      .sort((a, b) => a.order - b.order);
    
    return userCheerleaders;
  },

  // ユーザーのアクティブな応援団取得
  async getUserActiveCheerleaders(userId: string): Promise<UserCheerleader[]> {
    const activeCheerleaders = Array.from(localDB.userCheerleaders.values())
      .filter(cheerleader => cheerleader.userId === userId && cheerleader.isActive)
      .sort((a, b) => a.order - b.order);
    
    return activeCheerleaders;
  },

  // 応援団作成
  async createCheerleader(userId: string, cheerleaderData: CheerleaderRequest): Promise<UserCheerleader> {
    // 最大6人までチェック
    const existingCheerleaders = await this.getUserCheerleaders(userId);
    if (existingCheerleaders.length >= 6) {
      throw new Error('応援団は最大6人までです');
    }

    // 名前の重複チェック
    const nameExists = existingCheerleaders.some(c => c.name === cheerleaderData.name);
    if (nameExists) {
      throw new Error('同じ名前の応援団が既に存在します');
    }

    const id = generateId('cheerleader');
    const order = existingCheerleaders.length;
    
    const newCheerleader: UserCheerleader = {
      id,
      userId,
      cheerleaderId: 'custom',
      name: cheerleaderData.name,
      personality: cheerleaderData.personality,
      color: cheerleaderData.color,
      avatar: cheerleaderData.avatar,
      traits: cheerleaderData.traits,
      promptStyle: cheerleaderData.promptStyle,
      isActive: true,
      isCustom: true,
      order,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    localDB.userCheerleaders.set(id, newCheerleader);
    return newCheerleader;
  },

  // 応援団更新
  async updateCheerleader(cheerleaderId: string, updates: Partial<CheerleaderRequest & { imageUrl?: string }>): Promise<UserCheerleader | null> {
    const cheerleader = localDB.userCheerleaders.get(cheerleaderId);
    if (!cheerleader) {
      console.log(`❌ Cheerleader not found: ${cheerleaderId}`);
      console.log('Available cheerleaders:', Array.from(localDB.userCheerleaders.keys()));
      return null;
    }

    // 名前の重複チェック（自分以外）
    if (updates.name) {
      const existingCheerleaders = await this.getUserCheerleaders(cheerleader.userId);
      const nameExists = existingCheerleaders.some(c => c.id !== cheerleaderId && c.name === updates.name);
      if (nameExists) {
        throw new Error('同じ名前の応援団が既に存在します');
      }
    }

    const updatedCheerleader = {
      ...cheerleader,
      ...updates,
      updatedAt: new Date(),
    };
    
    localDB.userCheerleaders.set(cheerleaderId, updatedCheerleader);
    console.log(`✅ Cheerleader updated: ${cheerleaderId}`);
    return updatedCheerleader;
  },

  // 応援団取得（ID指定）
  async getCheerleaderById(cheerleaderId: string): Promise<UserCheerleader | null> {
    return localDB.userCheerleaders.get(cheerleaderId) || null;
  },

  // 応援団削除
  async deleteCheerleader(cheerleaderId: string): Promise<boolean> {
    const cheerleader = localDB.userCheerleaders.get(cheerleaderId);
    if (!cheerleader) {
      return false;
    }

    // 最低1人は残すチェック
    const activeCheerleaders = await this.getUserActiveCheerleaders(cheerleader.userId);
    if (activeCheerleaders.length <= 1) {
      throw new Error('応援団は最低1人は必要です');
    }

    localDB.userCheerleaders.delete(cheerleaderId);
    return true;
  },

  // 応援団の表示/非表示切り替え
  async toggleCheerleaderActive(cheerleaderId: string): Promise<UserCheerleader | null> {
    const cheerleader = localDB.userCheerleaders.get(cheerleaderId);
    if (!cheerleader) {
      return null;
    }

    // 表示中の応援団が0人になる場合は切り替え不可
    if (cheerleader.isActive) {
      const activeCheerleaders = await this.getUserActiveCheerleaders(cheerleader.userId);
      if (activeCheerleaders.length <= 1) {
        throw new Error('表示中の応援団は最低1人は必要です');
      }
    }

    const updatedCheerleader = {
      ...cheerleader,
      isActive: !cheerleader.isActive,
      updatedAt: new Date(),
    };
    
    localDB.userCheerleaders.set(cheerleaderId, updatedCheerleader);
    return updatedCheerleader;
  },

  // 応援団の順序変更
  async updateCheerleaderOrder(userId: string, cheerleaderIds: string[]): Promise<void> {
    const userCheerleaders = await this.getUserCheerleaders(userId);
    
    // 順序を更新
    cheerleaderIds.forEach((id, index) => {
      const cheerleader = localDB.userCheerleaders.get(id);
      if (cheerleader && cheerleader.userId === userId) {
        const updatedCheerleader = {
          ...cheerleader,
          order: index,
          updatedAt: new Date(),
        };
        localDB.userCheerleaders.set(id, updatedCheerleader);
      }
    });
  },

  // デフォルト応援団の初期化
  async initializeDefaultCheerleaders(userId: string): Promise<void> {
    const existingCheerleaders = await this.getUserCheerleaders(userId);
    if (existingCheerleaders.length > 0) {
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

    defaultCheerleaders.forEach((defaultCheerleader, index) => {
      const id = generateId('cheerleader');
      const newCheerleader: UserCheerleader = {
        id,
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
      
      localDB.userCheerleaders.set(id, newCheerleader);
    });
  }
};

// デバッグ用: ローカルDBの状態確認
export const debugLocalDB = () => {
  console.log('Local DB Status:', {
    users: localDB.users.size,
    runs: localDB.runs.size,
    conversations: localDB.conversations.size,
    goals: localDB.goals.size,
    userCheerleaders: localDB.userCheerleaders.size
  });
};
