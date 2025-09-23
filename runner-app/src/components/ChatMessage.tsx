'use client';

import React from 'react';

interface ChatMessageProps {
  message: string;
  isUser: boolean;
  timestamp?: Date | string;
  summary?: string;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({ 
  message, 
  isUser, 
  timestamp, 
  summary 
}) => {
  const formatTime = (date: Date | string) => {
    const dateObj = date instanceof Date ? date : new Date(date);
    return dateObj.toLocaleTimeString('ja-JP', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className={`flex mb-4 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {/* アバター（AIのみ） */}
      {!isUser && (
        <div className="flex-shrink-0 mr-3">
          <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
            <span className="text-white text-sm">🤖</span>
          </div>
        </div>
      )}
      
      <div className={`max-w-xs lg:max-w-md px-4 py-3 rounded-lg shadow-sm ${
        isUser 
          ? 'bg-blue-500 text-white rounded-br-sm' 
          : 'bg-white text-gray-800 rounded-bl-sm border border-gray-200'
      }`}>
        <div className={`text-sm leading-relaxed ${isUser ? 'text-white' : 'text-gray-800'}`}>
          {message}
        </div>
        
        {summary && !isUser && (
          <div className="text-xs text-gray-600 mt-3 pt-2 border-t border-gray-200 bg-gray-50 -mx-4 -mb-3 px-4 pb-3 rounded-b-lg">
            <div className="font-medium text-gray-700 mb-1">📝 サマリー</div>
            {summary}
          </div>
        )}
        
        {timestamp && (
          <div className={`text-xs mt-2 ${
            isUser ? 'text-blue-100' : 'text-gray-500'
          }`}>
            {formatTime(timestamp)}
          </div>
        )}
      </div>
      
      {/* アバター（ユーザーのみ） */}
      {isUser && (
        <div className="flex-shrink-0 ml-3">
          <div className="w-8 h-8 bg-gradient-to-r from-green-400 to-blue-500 rounded-full flex items-center justify-center">
            <span className="text-white text-sm">🏃</span>
          </div>
        </div>
      )}
    </div>
  );
};
