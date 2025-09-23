// API クライアント
import { getIdToken, getCurrentUser } from './auth';

const API_BASE_URL = "http://localhost:3002";

export interface RunRequest {
  distance: number;
  duration: number;
  mood: '🙂' | '😐' | '🙁';
}

// 応援団キャラクター応答
export interface CheerleaderResponse {
  id: string;
  name: string;
  personality: string;
  avatar: string;
  color: string;
  reply: string;
  summary1line: string;
}

export interface RunResponse {
  cheerleaders: CheerleaderResponse[];
  streak: number;
  nextSuggestion: string;
}

export interface FeedResponse {
  recentRuns: Array<{
    id: string;
    userId: string;
    date: string;
    distance: number;
    duration: number;
    mood: '🙂' | '😐' | '🙁';
    paceCalc: number;
    createdAt: string;
    updatedAt: string;
  }>;
  recentConversations: Array<{
    id: string;
    userId: string;
    runId: string;
    userMsg: string;
    aiReply: string;
    summary1line: string;
    createdAt: string;
    updatedAt: string;
    cheerleader?: CheerleaderResponse; // 応援団情報（オプション）
  }>;
  streak: number;
}

// 目標関連の型
export interface Goal {
  id: string;
  userId: string;
  title: string;
  description?: string;
  deadline?: string;
  isActive: boolean;
  isCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GoalRequest {
  title: string;
  description?: string;
  deadline?: string;
}

export interface GoalResponse {
  goal: Goal | null;
  feedback?: string;
}

// ランニング記録を送信してAI応答を取得
export async function submitRun(data: RunRequest): Promise<RunResponse> {
  const idToken = await getIdToken();
  const currentUser = getCurrentUser();
  
  if (!currentUser) {
    throw new Error('ログインが必要です');
  }
  
  const response = await fetch(`${API_BASE_URL}/api/run`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': idToken ? `Bearer ${idToken}` : '',
      'x-user-id': currentUser.id,
      'x-display-name': encodeURIComponent(currentUser.displayName),
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to submit run');
  }

  return response.json();
}

// フィードデータを取得
export async function getFeed(): Promise<FeedResponse> {
  const idToken = await getIdToken();
  const currentUser = getCurrentUser();
  
  if (!currentUser) {
    throw new Error('ログインが必要です');
  }
  
  const response = await fetch(`${API_BASE_URL}/api/feed`, {
    headers: {
      'Authorization': idToken ? `Bearer ${idToken}` : '',
      'x-user-id': currentUser.id,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to fetch feed');
  }

  return response.json();
}

// ヘルスチェック
export async function checkHealth(): Promise<{ status: string }> {
  const response = await fetch(`${API_BASE_URL}/api/health`);
  
  if (!response.ok) {
    throw new Error('API is not healthy');
  }

  return response.json();
}

// 目標取得
export async function getGoal(): Promise<GoalResponse> {
  const idToken = await getIdToken();
  const currentUser = getCurrentUser();
  
  if (!currentUser) {
    throw new Error('ログインが必要です');
  }
  
  const response = await fetch(`${API_BASE_URL}/api/goal`, {
    headers: {
      'Authorization': idToken ? `Bearer ${idToken}` : '',
      'x-user-id': currentUser.id,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to fetch goal');
  }

  return response.json();
}

// 目標設定・更新
export async function setGoal(data: GoalRequest): Promise<GoalResponse> {
  const idToken = await getIdToken();
  const currentUser = getCurrentUser();
  
  if (!currentUser) {
    throw new Error('ログインが必要です');
  }
  
  const response = await fetch(`${API_BASE_URL}/api/goal`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': idToken ? `Bearer ${idToken}` : '',
      'x-user-id': currentUser.id,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to set goal');
  }

  return response.json();
}

// 目標達成マーク
export async function completeGoal(): Promise<GoalResponse> {
  const idToken = await getIdToken();
  
  const response = await fetch(`${API_BASE_URL}/api/goal/complete`, {
    method: 'PUT',
    headers: {
      'Authorization': idToken ? `Bearer ${idToken}` : '',
      'x-user-id': 'demo-user',
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to complete goal');
  }

  return response.json();
}
