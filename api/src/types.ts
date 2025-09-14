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
  mood: '🙂' | '😐' | '🙁';
  paceCalc: number; // min/km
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
}

// API リクエスト/レスポンス型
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
  recentRuns: Run[];
  recentConversations: Conversation[];
  streak: number;
}
