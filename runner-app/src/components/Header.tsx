'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../contexts/AuthContext';

export const Header: React.FC = () => {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // 認証が必要ないページでは表示しない
  if (!user) {
    return null;
  }

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const handleNavigation = (path: string) => {
    router.push(path);
    setIsMenuOpen(false);
  };

  const handleSignOut = () => {
    signOut();
    setIsMenuOpen(false);
  };

  return (
    <header className="bg-white/90 backdrop-blur-sm shadow-lg shadow-pink-100/30 border-b border-pink-100/50 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* ロゴ・タイトル */}
          <div className="flex items-center">
            <button
              onClick={() => router.push('/')}
              className="flex items-center space-x-2 hover:opacity-80 transition-opacity"
            >
              <img src="/images/top-icon.png" alt="ランニングアイコン" className="w-8 h-8" />
              <h1 className="text-lg sm:text-xl font-bold text-gray-800">らんらんるんるん</h1>
            </button>
          </div>

          {/* デスクトップ用ナビゲーションメニュー */}
          <div className="hidden md:flex space-x-3">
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

          {/* モバイル用ハンバーガーメニュー */}
          <div className="md:hidden">
            <button
              onClick={toggleMenu}
              className="bg-white/80 backdrop-blur-sm text-gray-700 p-2 rounded-xl shadow-lg shadow-pink-100/50 hover:shadow-xl hover:shadow-pink-200/50 transition-all duration-200 border border-pink-100/50 hover:border-pink-200/50"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {isMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* モバイル用ドロップダウンメニュー */}
        {isMenuOpen && (
          <div className="md:hidden absolute top-16 left-0 right-0 bg-white/95 backdrop-blur-sm shadow-lg shadow-pink-100/30 border-b border-pink-100/50">
            <div className="px-4 py-4 space-y-3">
              <button
                onClick={() => handleNavigation('/cheerleaders')}
                className="w-full flex items-center justify-center space-x-2 bg-white/80 backdrop-blur-sm text-gray-700 px-4 py-3 rounded-xl shadow-lg shadow-pink-100/50 hover:shadow-xl hover:shadow-pink-200/50 transition-all duration-200 border border-pink-100/50 hover:border-pink-200/50 font-medium"
              >
                <img src="/images/cheer.png" alt="応援団アイコン" className="w-4 h-4" />
                <span>応援団設定</span>
              </button>
              <button
                onClick={() => handleNavigation('/settings')}
                className="w-full flex items-center justify-center space-x-2 bg-white/80 backdrop-blur-sm text-gray-700 px-4 py-3 rounded-xl shadow-lg shadow-pink-100/50 hover:shadow-xl hover:shadow-pink-200/50 transition-all duration-200 border border-pink-100/50 hover:border-pink-200/50 font-medium"
              >
                <span>⚙️</span>
                <span>設定</span>
              </button>
              <button
                onClick={handleSignOut}
                className="w-full bg-gradient-to-r from-red-400 to-pink-500 text-white px-4 py-3 rounded-xl hover:from-red-500 hover:to-pink-600 transition-all duration-200 shadow-lg shadow-red-200/50 hover:shadow-xl hover:shadow-red-300/50 font-medium"
              >
                ログアウト
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
