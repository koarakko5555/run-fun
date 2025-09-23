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
    <header className="bg-white shadow-md border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* ロゴ・タイトル */}
          <div className="flex items-center">
            <button
              onClick={() => router.push('/')}
              className="flex items-center space-x-2 hover:opacity-80 transition-opacity"
            >
              <span className="text-2xl">🏃‍♂️</span>
              <h1 className="text-xl font-bold text-gray-800">Run Fun</h1>
            </button>
          </div>

          {/* ナビゲーションメニュー */}
          <nav className="hidden md:flex items-center space-x-4">
            <button
              onClick={() => router.push('/goals')}
              className="flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:text-blue-600 hover:bg-blue-50 transition-colors"
            >
              <span>🎯</span>
              <span>目標</span>
            </button>
            <button
              onClick={() => router.push('/settings')}
              className="flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50 transition-colors"
            >
              <span>⚙️</span>
              <span>設定</span>
            </button>
          </nav>

          {/* ユーザー情報とログアウト */}
          <div className="flex items-center space-x-4">
            {/* ユーザー名 */}
            <div className="hidden sm:block text-sm text-gray-600">
              こんにちは、<span className="font-medium text-gray-800">{user.displayName || 'ユーザー'}</span>さん
            </div>
            
            {/* ログアウトボタン */}
            <button
              onClick={() => signOut()}
              className="inline-flex items-center px-3 py-2 border border-red-300 rounded-md text-sm font-medium text-red-700 bg-white hover:bg-red-50 hover:border-red-400 transition-colors"
            >
              <span className="mr-1">🚪</span>
              <span>ログアウト</span>
            </button>

            {/* モバイル用メニューボタン */}
            <div className="md:hidden">
              <button
                onClick={() => {
                  const menu = document.getElementById('mobile-menu');
                  menu?.classList.toggle('hidden');
                }}
                className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 transition-colors"
              >
                <span className="sr-only">メニューを開く</span>
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* モバイル用メニュー */}
        <div id="mobile-menu" className="md:hidden hidden border-t border-gray-200">
          <div className="px-2 pt-2 pb-3 space-y-1 bg-gray-50">
            <button
              onClick={() => {
                router.push('/goals');
                document.getElementById('mobile-menu')?.classList.add('hidden');
              }}
              className="flex items-center space-x-2 w-full text-left px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:text-blue-600 hover:bg-blue-50 transition-colors"
            >
              <span>🎯</span>
              <span>目標</span>
            </button>
            <button
              onClick={() => {
                router.push('/settings');
                document.getElementById('mobile-menu')?.classList.add('hidden');
              }}
              className="flex items-center space-x-2 w-full text-left px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50 transition-colors"
            >
              <span>⚙️</span>
              <span>設定</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
