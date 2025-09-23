'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ChatMessage } from './ChatMessage';
import { getFeed } from '../lib/api';

interface ChatContainerProps {
  newMessage?: {
    userMsg: string;
    aiReply: string;
    summary1line: string;
    timestamp: Date;
  } | null;
  onNewMessageProcessed?: () => void;
}

interface ConversationData {
  id: string;
  userId: string;
  runId: string;
  userMsg: string;
  aiReply: string;
  summary1line: string;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export const ChatContainer: React.FC<ChatContainerProps> = ({ 
  newMessage, 
  onNewMessageProcessed 
}) => {
  const [conversations, setConversations] = useState<ConversationData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [conversations]);

  // 初回読み込み
  useEffect(() => {
    const loadConversations = async () => {
      try {
        setLoading(true);
        const feed = await getFeed();
        setConversations(feed.recentConversations || []);
        setError(null); // 成功時はエラーをクリア
      } catch (err) {
        console.warn('会話履歴の取得に失敗:', err);
        // APIエラーの場合は空の配列を設定してUIを表示
        setConversations([]);
        setError('APIサーバーに接続できません。ローカルサーバーが起動していることを確認してください。');
      } finally {
        setLoading(false);
      }
    };

    loadConversations();
  }, []);

  // 新しいメッセージの処理
  useEffect(() => {
    if (newMessage) {
      const newConversation: ConversationData = {
        id: `temp-${Date.now()}`,
        userId: 'demo-user',
        runId: 'temp-run',
        userMsg: newMessage.userMsg,
        aiReply: newMessage.aiReply,
        summary1line: newMessage.summary1line,
        createdAt: newMessage.timestamp,
        updatedAt: newMessage.timestamp,
      };

      setConversations(prev => [newConversation, ...prev]);
      
      if (onNewMessageProcessed) {
        onNewMessageProcessed();
      }
    }
  }, [newMessage, onNewMessageProcessed]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        <span className="ml-2 text-gray-600">会話履歴を読み込み中...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-md p-4">
        <p className="text-red-800">エラー: {error}</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-lg">
      {/* ヘッダー */}
      <div className="bg-gray-50 px-6 py-4 border-b border-gray-200 rounded-t-lg">
        <h2 className="text-xl font-semibold text-gray-800 flex items-center">
          💬 AI相棒との会話
        </h2>
      </div>

      {/* チャットエリア */}
      <div className="h-96 overflow-y-auto p-4 space-y-2 bg-gray-50">
        {conversations.length === 0 ? (
          <div className="text-center text-gray-500 py-12">
            <div className="text-6xl mb-6">🏃‍♂️💭</div>
            <h3 className="text-lg font-medium text-gray-700 mb-2">AI相棒との会話を始めよう！</h3>
            <p className="text-sm text-gray-600">ランニング記録を送信すると、AI相棒があなたを励ましてくれます</p>
          </div>
        ) : (
          <>
            {/* 会話を古い順に表示（最新が下） */}
            {[...conversations].reverse().map((conversation) => (
              <React.Fragment key={conversation.id}>
                {/* ユーザーメッセージ */}
                <ChatMessage
                  message={conversation.userMsg}
                  isUser={true}
                  timestamp={conversation.createdAt}
                />
                
                {/* AIメッセージ */}
                <ChatMessage
                  message={conversation.aiReply}
                  isUser={false}
                  timestamp={conversation.createdAt}
                  summary={conversation.summary1line}
                />
              </React.Fragment>
            ))}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* フッター */}
      <div className="bg-gray-50 px-6 py-3 border-t border-gray-200 rounded-b-lg">
        <div className="text-xs text-gray-500 text-center">
          過去7日間の会話履歴を表示中
        </div>
      </div>
    </div>
  );
};
