'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../contexts/AuthContext';

export const Header: React.FC = () => {
  const { user, signOut } = useAuth();
  const router = useRouter();

  // 認証が必要ないページでは表示しない
  if (!user) {
    return null;
  }

  return (
    <header className="bg-white/90 backdrop-blur-sm shadow-lg shadow-pink-100/30 border-b border-pink-100/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* ロゴ・タイトル */}
          <div className="flex items-center">
            <button
              onClick={() => router.push('/')}
              className="flex items-center space-x-2 hover:opacity-80 transition-opacity"
            >
              <img src="/images/top-icon.png" alt="ランニングアイコン" className="w-8 h-8" />
              <h1 className="text-xl font-bold text-gray-800">らんらんるんるん</h1>
            </button>
          </div>

          {/* ナビゲーションメニュー */}
          <div className="flex space-x-3">
            <button
              onClick={() => router.push('/cheerleaders')}
              className="bg-white/80 backdrop-blur-sm text-gray-700 px-4 py-2 rounded-xl shadow-lg shadow-pink-100/50 hover:shadow-xl hover:shadow-pink-200/50 transition-all duration-200 border border-pink-100/50 hover:border-pink-200/50 font-medium"
            >
              <img src="/images/cheer.png" alt="応援団アイコン" className="w-4 h-4 mr-1 inline" />応援団設定
            </button>
            <button
              onClick={() => router.push('/settings')}
              className="bg-white/80 backdrop-blur-sm text-gray-700 px-4 py-2 rounded-xl shadow-lg shadow-pink-100/50 hover:shadow-xl hover:shadow-pink-200/50 transition-all duration-200 border border-pink-100/50 hover:border-pink-200/50 font-medium"
            >
              ⚙️ 設定
            </button>
            <button
              onClick={() => signOut()}
              className="bg-gradient-to-r from-red-400 to-pink-500 text-white px-4 py-2 rounded-xl hover:from-red-500 hover:to-pink-600 transition-all duration-200 shadow-lg shadow-red-200/50 hover:shadow-xl hover:shadow-red-300/50 font-medium"
            >
              ログアウト
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
