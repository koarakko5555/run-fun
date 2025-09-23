// Firestore Collections の型定義

export interface User {
  id: string;
  displayName: string;
  persona: string;
  streak: number;
  lastRunAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface Run {
  id: string;
  userId: string;
  date: Date;
  distance: number; // km
  duration: number; // minutes
  paceCalc: number; // min/km
  comment?: string; // ユーザーの一言コメント（オプション）
  createdAt: Date;
  updatedAt: Date;
}

export interface Conversation {
  id: string;
  userId: string;
  runId: string;
  userMsg: string;
  aiReply: string;
  summary1line: string;
  createdAt: Date;
  updatedAt: Date;
  cheerleader?: CheerleaderResponse; // 応援団情報（オプション）
}

// 応援団キャラクター定義
export interface Cheerleader {
  id: string;
  name: string;
  personality: string;
  color: string;
  avatar: string;
  traits: string[];
  promptStyle: string;
}

// 応援団応答
export interface CheerleaderResponse {
  id: string;
  name: string;
  personality: string;
  avatar: string;
  color: string;
  imageUrl?: string; // アップロードされた画像のURL（オプション）
  reply: string;
  summary1line: string;
}

// API リクエスト/レスポンス型
export interface RunRequest {
  distance: number;
  duration: number;
  comment?: string; // ユーザーの一言コメント（オプション）
}

export interface RunResponse {
  cheerleaders: CheerleaderResponse[];
  streak: number;
  nextSuggestion: string;
}

export interface Goal {
  id: string;
  userId: string;
  title: string; // 例：「3ヶ月後にハーフマラソン完走」
  description?: string; // 詳細説明（任意）
  deadline?: Date; // 期限（任意）
  isActive: boolean; // アクティブかどうか
  isCompleted: boolean; // ユーザーが達成したかどうか
  createdAt: Date;
  updatedAt: Date;
}

export interface FeedResponse {
  recentRuns: Run[];
  recentConversations: Conversation[];
  streak: number;
}

// 目標関連のAPI型
export interface GoalRequest {
  title: string;
  description?: string;
  deadline?: string; // ISO string
}

export interface GoalResponse {
  goal: Goal | null;
  feedback?: string; // AIからの励ましメッセージ
}

// 応援団管理用の型定義
export interface UserCheerleader {
  id: string;
  userId: string;
  cheerleaderId: string; // デフォルト応援団のID or 'custom'
  name: string;
  personality: string;
  color: string;
  avatar: string;
  imageUrl?: string; // アップロードされた画像のURL（オプション）
  traits: string[];
  promptStyle: string;
  isActive: boolean; // 表示/非表示の切り替え
  isCustom: boolean; // カスタム応援団かどうか
  order: number; // 表示順序
  createdAt: Date;
  updatedAt: Date;
}

// 応援団管理用のAPI型
export interface CheerleaderRequest {
  name: string;
  personality: string;
  color: string;
  avatar: string;
  imageUrl?: string; // アップロードされた画像のURL（オプション）
  traits: string[];
  promptStyle: string;
}

export interface CheerleaderManagementResponse {
  cheerleader: UserCheerleader;
  message?: string;
}

export interface CheerleadersListResponse {
  cheerleaders: UserCheerleader[];
  totalCount: number;
  activeCount: number;
}
