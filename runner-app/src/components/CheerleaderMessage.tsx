'use client';

import React from 'react';
import { CheerleaderResponse } from '../lib/api';

interface CheerleaderMessageProps {
  cheerleader: CheerleaderResponse;
  timestamp?: Date | string;
  isAnimated?: boolean;
}

export const CheerleaderMessage: React.FC<CheerleaderMessageProps> = ({ 
  cheerleader, 
  timestamp, 
  isAnimated = false 
}) => {
  const formatTime = (date: Date | string) => {
    const dateObj = date instanceof Date ? date : new Date(date);
    return dateObj.toLocaleTimeString('ja-JP', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className={`flex mb-4 justify-start ${isAnimated ? 'animate-fade-in-up' : ''}`}>
      {/* キャラクターアバター */}
      <div className="flex-shrink-0 mr-3">
        <div 
          className="w-10 h-10 rounded-full flex items-center justify-center text-lg shadow-md"
          style={{ backgroundColor: cheerleader.color }}
        >
          <span>{cheerleader.avatar}</span>
        </div>
      </div>
      
      <div className="max-w-xs lg:max-w-md">
        {/* キャラクター名 */}
        <div className="text-xs font-medium text-gray-600 mb-1 ml-1">
          {cheerleader.name}
        </div>
        
        {/* メッセージ */}
        <div 
          className="px-4 py-3 rounded-lg shadow-sm bg-white text-gray-800 rounded-bl-sm border-l-4"
          style={{ borderLeftColor: cheerleader.color }}
        >
          <div className="text-sm leading-relaxed">
            {cheerleader.reply}
          </div>
          
          {/* サマリー */}
          {cheerleader.summary1line && (
            <div className="text-xs text-gray-600 mt-3 pt-2 border-t border-gray-200 bg-gray-50 -mx-4 -mb-3 px-4 pb-3 rounded-b-lg">
              <div className="font-medium text-gray-700 mb-1">📝 サマリー</div>
              {cheerleader.summary1line}
            </div>
          )}
          
          {/* タイムスタンプ */}
          {timestamp && (
            <div className="text-xs text-gray-500 mt-2">
              {formatTime(timestamp)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
