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
  userDisplayName?: string;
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
  onNewMessageProcessed,
  userDisplayName = 'ランナー'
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
      // 応援団メッセージを800ms間隔で順次表示（より自然なペース）
      setIsShowingCheerleaders(true);
      setDisplayingCheerleaders([]);
      
      newMessage.cheerleaders.forEach((cheerleader, index) => {
        setTimeout(() => {
          setDisplayingCheerleaders(prev => [...prev, cheerleader]);
          
          // 最後のメッセージの場合
          if (index === newMessage.cheerleaders.length - 1) {
            setTimeout(async () => {
              // 会話履歴を再取得して永続化されたデータを反映
              try {
                const feed = await getFeed();
                setConversations(feed.recentConversations || []);
                
                // 永続化されたデータが取得できたら一時表示をクリア
                setIsShowingCheerleaders(false);
                setDisplayingCheerleaders([]);
              } catch (err) {
                console.warn('会話履歴の再取得に失敗:', err);
                // エラーの場合も一時表示をクリア
                setIsShowingCheerleaders(false);
                setDisplayingCheerleaders([]);
              }
              
              if (onNewMessageProcessed) {
                onNewMessageProcessed();
              }
            }, 800); // 最後のメッセージの後、少し待ってから永続化
          }
        }, index * 800); // 800ms間隔でより自然なペース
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
        <h2 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
          <img src="/images/chat.png" alt="チャットアイコン" className="w-5 h-5" />
{userDisplayName}応援団との会話
        </h2>
        <p className="text-sm text-gray-600 mt-1">
          4人の応援団があなたを励ましてくれます
        </p>
      </div>

      {/* チャットエリア */}
      <div className="h-96 overflow-y-auto p-4 bg-gray-50">
        {conversations.length === 0 && !isShowingCheerleaders ? (
          <div className="text-center text-gray-500 py-12">
            <div className="flex justify-center items-center gap-4 mb-6">
              <img src="/images/chat.png" alt="チャットアイコン" className="w-16 h-16" />
            </div>
            <h3 className="text-lg font-medium text-gray-700 mb-2">応援団との会話を始めよう！</h3>
            <p className="text-sm text-gray-600">ランニング記録を送信すると、4人の応援団があなたを励ましてくれます</p>
          </div>
        ) : (
          <>
            {/* 会話を時系列順に表示（古い順） */}
            {conversations
              .sort((a, b) => {
                const dateA = new Date(a.createdAt).getTime();
                const dateB = new Date(b.createdAt).getTime();
                return dateA - dateB; // 古い順（昇順）
              })
              .map((conversation) => (
                <React.Fragment key={conversation.id}>
                  {/* ユーザーメッセージを最初に表示 */}
                  {conversation.userMsg && (
                    <ChatMessage
                      message={conversation.userMsg}
                      isUser={true}
                      timestamp={conversation.createdAt}
                    />
                  )}
                  
                  {/* 応援団メッセージを順序付きで表示（ミキ、タケシ、サキ、ユウの順） */}
                  {conversation.aiReply && conversation.cheerleader && (
                    <CheerleaderMessage
                      cheerleader={conversation.cheerleader}
                      timestamp={conversation.createdAt}
                      isAnimated={false} // 履歴表示時はアニメーションなし
                    />
                  )}
                  
                  {/* 従来のAIメッセージ */}
                  {conversation.aiReply && !conversation.cheerleader && (
                    <ChatMessage
                      message={conversation.aiReply}
                      isUser={false}
                      timestamp={conversation.createdAt}
                    />
                  )}
                </React.Fragment>
              ))}
            
            {/* 新しいメッセージの表示（ユーザーメッセージを最初に） */}
            {newMessage && newMessage.userMsg && (
              <ChatMessage
                message={newMessage.userMsg}
                isUser={true}
                timestamp={newMessage.timestamp}
              />
            )}
            
            {/* 応援団メッセージの順次表示（ミキ、タケシ、サキ、ユウの順） */}
            {isShowingCheerleaders && displayingCheerleaders
              .sort((a, b) => {
                // 応援団の表示順序を定義（ミキ、タケシ、サキ、ユウの順）
                const order = ['miki', 'takeshi', 'saki', 'yuu'];
                const aIndex = order.indexOf(a.id);
                const bIndex = order.indexOf(b.id);
                return aIndex - bIndex;
              })
              .map((cheerleader, index) => (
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
