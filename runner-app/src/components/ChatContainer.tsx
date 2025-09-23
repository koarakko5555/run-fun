'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ChatMessage } from './ChatMessage';
import { CheerleaderMessage } from './CheerleaderMessage';
import { getFeed, CheerleaderResponse } from '../lib/api';

interface ChatContainerProps {
  newMessage?: {
    userMsg: string;
    cheerleaders: CheerleaderResponse[];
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
  cheerleader?: CheerleaderResponse; // 応援団情報（オプション）
}

export const ChatContainer: React.FC<ChatContainerProps> = ({ 
  newMessage, 
  onNewMessageProcessed 
}) => {
  const [conversations, setConversations] = useState<ConversationData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [displayingCheerleaders, setDisplayingCheerleaders] = useState<CheerleaderResponse[]>([]);
  const [isShowingCheerleaders, setIsShowingCheerleaders] = useState(false);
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

  // 新しいメッセージの処理（応援団対応）
  useEffect(() => {
    if (newMessage && newMessage.cheerleaders && Array.isArray(newMessage.cheerleaders)) {
      // まずユーザーメッセージを表示
      const userConversation: ConversationData = {
        id: `temp-user-${Date.now()}`,
        userId: 'demo-user',
        runId: 'temp-run',
        userMsg: newMessage.userMsg,
        aiReply: '', // 応援団メッセージは別途表示
        summary1line: '',
        createdAt: newMessage.timestamp,
        updatedAt: newMessage.timestamp,
      };

      setConversations(prev => [userConversation, ...prev]);
      
      // 応援団メッセージを1秒間隔で順次表示
      setIsShowingCheerleaders(true);
      setDisplayingCheerleaders([]);
      
      newMessage.cheerleaders.forEach((cheerleader, index) => {
        setTimeout(() => {
          setDisplayingCheerleaders(prev => [...prev, cheerleader]);
          
          // 最後のメッセージの場合
          if (index === newMessage.cheerleaders.length - 1) {
            setTimeout(() => {
              // 応援団メッセージを永続的な会話履歴に追加
              const cheerleaderConversations = newMessage.cheerleaders.map((c, i) => ({
                id: `temp-cheerleader-${Date.now()}-${i}`,
                userId: 'demo-user',
                runId: 'temp-run',
                userMsg: '', // 応援団メッセージなのでユーザーメッセージは空
                aiReply: c.reply,
                summary1line: c.summary1line,
                createdAt: newMessage.timestamp,
                updatedAt: newMessage.timestamp,
                cheerleader: c // 応援団情報を追加
              }));
              
              // 会話履歴に応援団メッセージを追加
              setConversations(prev => [...cheerleaderConversations, ...prev]);
              
              // 一時表示をクリア
              setIsShowingCheerleaders(false);
              setDisplayingCheerleaders([]);
              
              if (onNewMessageProcessed) {
                onNewMessageProcessed();
              }
            }, 500); // 最後のメッセージの後、少し待ってから永続化
          }
        }, index * 1000); // 1秒間隔
      });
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
          🎉 応援団との会話
        </h2>
        <p className="text-sm text-gray-600 mt-1">
          4人の応援団があなたを励ましてくれます
        </p>
      </div>

      {/* チャットエリア */}
      <div className="h-96 overflow-y-auto p-4 space-y-2 bg-gray-50">
        {conversations.length === 0 && !isShowingCheerleaders ? (
          <div className="text-center text-gray-500 py-12">
            <div className="text-6xl mb-6">🎉📣</div>
            <h3 className="text-lg font-medium text-gray-700 mb-2">応援団との会話を始めよう！</h3>
            <p className="text-sm text-gray-600">ランニング記録を送信すると、4人の応援団があなたを励ましてくれます</p>
          </div>
        ) : (
          <>
            {/* 会話を古い順に表示（最新が下） */}
            {[...conversations].reverse().map((conversation) => (
              <React.Fragment key={conversation.id}>
                {/* ユーザーメッセージ */}
                {conversation.userMsg && (
                  <ChatMessage
                    message={conversation.userMsg}
                    isUser={true}
                    timestamp={conversation.createdAt}
                  />
                )}
                
                {/* 応援団メッセージまたは従来のAIメッセージ */}
                {conversation.aiReply && (
                  conversation.cheerleader ? (
                    <CheerleaderMessage
                      cheerleader={conversation.cheerleader}
                      timestamp={conversation.createdAt}
                      isAnimated={false} // 履歴表示時はアニメーションなし
                    />
                  ) : (
                    <ChatMessage
                      message={conversation.aiReply}
                      isUser={false}
                      timestamp={conversation.createdAt}
                      summary={conversation.summary1line}
                    />
                  )
                )}
              </React.Fragment>
            ))}
            
            {/* 応援団メッセージの順次表示 */}
            {isShowingCheerleaders && displayingCheerleaders.map((cheerleader, index) => (
              <CheerleaderMessage
                key={`${cheerleader.id}-${index}`}
                cheerleader={cheerleader}
                timestamp={new Date()}
                isAnimated={true}
              />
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
