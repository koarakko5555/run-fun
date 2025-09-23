// API クライアント
import { getIdToken, getCurrentUser } from './auth';

const API_BASE_URL = "https://runner-api-hbqqpv7lwq-an.a.run.app";

export interface RunRequest {
  distance: number;
  duration: number;
  comment?: string; // ユーザーの一言コメント（オプション）
}

// 応援団キャラクター応答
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

// 応援団管理用の型
export interface UserCheerleader {
  id: string;
  userId: string;
  cheerleaderId: string;
  name: string;
  personality: string;
  color: string;
  avatar: string;
  imageUrl?: string; // アップロードされた画像のURL（オプション）
  traits: string[];
  promptStyle: string;
  isActive: boolean;
  isCustom: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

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

// ===== 応援団管理API =====

// 応援団一覧取得
export async function getCheerleaders(): Promise<CheerleadersListResponse> {
  const idToken = await getIdToken();
  const currentUser = getCurrentUser();
  
  if (!currentUser) {
    throw new Error('ログインが必要です');
  }
  
  const response = await fetch(`${API_BASE_URL}/api/cheerleaders`, {
    headers: {
      'Authorization': idToken ? `Bearer ${idToken}` : '',
      'x-user-id': currentUser.id,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to fetch cheerleaders');
  }

  return response.json();
}

// 応援団作成
export async function createCheerleader(data: CheerleaderRequest): Promise<CheerleaderManagementResponse> {
  const idToken = await getIdToken();
  const currentUser = getCurrentUser();
  
  if (!currentUser) {
    throw new Error('ログインが必要です');
  }
  
  const response = await fetch(`${API_BASE_URL}/api/cheerleaders`, {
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
    throw new Error(error.message || 'Failed to create cheerleader');
  }

  return response.json();
}

// 応援団更新
export async function updateCheerleader(id: string, data: Partial<CheerleaderRequest>): Promise<CheerleaderManagementResponse> {
  const idToken = await getIdToken();
  const currentUser = getCurrentUser();
  
  if (!currentUser) {
    throw new Error('ログインが必要です');
  }
  
  const response = await fetch(`${API_BASE_URL}/api/cheerleaders/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': idToken ? `Bearer ${idToken}` : '',
      'x-user-id': currentUser.id,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to update cheerleader');
  }

  return response.json();
}

// 応援団削除
export async function deleteCheerleader(id: string): Promise<{ message: string }> {
  const idToken = await getIdToken();
  const currentUser = getCurrentUser();
  
  if (!currentUser) {
    throw new Error('ログインが必要です');
  }
  
  const response = await fetch(`${API_BASE_URL}/api/cheerleaders/${id}`, {
    method: 'DELETE',
    headers: {
      'Authorization': idToken ? `Bearer ${idToken}` : '',
      'x-user-id': currentUser.id,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to delete cheerleader');
  }

  return response.json();
}

// 応援団の表示/非表示切り替え
export async function toggleCheerleaderActive(id: string): Promise<CheerleaderManagementResponse> {
  const idToken = await getIdToken();
  const currentUser = getCurrentUser();
  
  if (!currentUser) {
    throw new Error('ログインが必要です');
  }
  
  const response = await fetch(`${API_BASE_URL}/api/cheerleaders/${id}/toggle`, {
    method: 'PUT',
    headers: {
      'Authorization': idToken ? `Bearer ${idToken}` : '',
      'x-user-id': currentUser.id,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to toggle cheerleader');
  }

  return response.json();
}

// 応援団の順序変更
export async function updateCheerleaderOrder(cheerleaderIds: string[]): Promise<{ message: string }> {
  const idToken = await getIdToken();
  const currentUser = getCurrentUser();
  
  if (!currentUser) {
    throw new Error('ログインが必要です');
  }
  
  const response = await fetch(`${API_BASE_URL}/api/cheerleaders/order`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': idToken ? `Bearer ${idToken}` : '',
      'x-user-id': currentUser.id,
    },
    body: JSON.stringify({ cheerleaderIds }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to update cheerleader order');
  }

  return response.json();
}

// 画像アップロード
export async function uploadCheerleaderImage(file: File): Promise<{ 
  imageUrl: string; 
  originalSize?: number; 
  compressedSize?: number; 
}> {
  const idToken = await getIdToken();
  const currentUser = getCurrentUser();
  
  if (!currentUser) {
    throw new Error('ログインが必要です');
  }

  // FormDataを作成
  const formData = new FormData();
  formData.append('image', file);

  const response = await fetch(`${API_BASE_URL}/api/cheerleaders/upload-image`, {
    method: 'POST',
    headers: {
      'Authorization': idToken ? `Bearer ${idToken}` : '',
      'x-user-id': currentUser.id,
    },
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to upload image');
  }

  return response.json();
}
