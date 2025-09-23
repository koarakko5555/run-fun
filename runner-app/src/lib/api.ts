// API クライアント
import { getIdToken } from './auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://runner-api-v2-804900870445.asia-northeast1.run.app';

export interface RunRequest {
  distance: number;
  duration: number;
  mood: '🙂' | '😐' | '🙁';
}

export interface RunResponse {
  reply: string;
  summary1line: string;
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
  }>;
  streak: number;
}

// ランニング記録を送信してAI応答を取得
export async function submitRun(data: RunRequest): Promise<RunResponse> {
  const idToken = await getIdToken();
  
  const response = await fetch(`${API_BASE_URL}/api/run`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': idToken ? `Bearer ${idToken}` : '',
      'x-user-id': 'demo-user', // 後でFirebase UIDに置き換え
      'x-display-name': 'Runner',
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
  
  const response = await fetch(`${API_BASE_URL}/api/feed`, {
    headers: {
      'Authorization': idToken ? `Bearer ${idToken}` : '',
      'x-user-id': 'demo-user', // 後でFirebase UIDに置き換え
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
