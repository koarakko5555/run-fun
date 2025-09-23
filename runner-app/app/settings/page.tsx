'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../../src/contexts/AuthContext';
import { deleteAccount } from '../../src/lib/auth';

export default function SettingsPage() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [error, setError] = useState<string | null>(null);

  // 未認証の場合はログインページにリダイレクト
  if (!user) {
    router.push('/login');
    return null;
  }

  const handleDeleteAccount = async () => {
    if (confirmText !== '退会する') {
      setError('確認テキストが正しくありません');
      return;
    }

    setIsDeleting(true);
    setError(null);

    try {
      await deleteAccount();
      router.push('/signup');
    } catch (err: any) {
      console.error('Account deletion error:', err);
      setError(err.message || 'アカウント削除に失敗しました');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-100 pt-4 px-4">
      <div className="max-w-2xl mx-auto">
        {/* ページタイトル */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800">
            ⚙️ アカウント設定
          </h1>
        </div>

        {/* ユーザー情報 */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-700 mb-4">
            プロフィール情報
          </h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                ニックネーム
              </label>
              <div className="text-gray-900 bg-gray-50 px-3 py-2 rounded-md">
                {user.displayName || '未設定'}
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                ユーザー名
              </label>
              <div className="text-gray-900 bg-gray-50 px-3 py-2 rounded-md">
                {user.username}
              </div>
            </div>
          </div>
        </div>

        {/* アプリ設定 */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-700 mb-4">
            アプリ設定
          </h2>

          <div className="space-y-4">
            {/* 応援団設定 */}
            <div className="border-b border-gray-200 pb-4">
              <h3 className="font-medium text-gray-800 mb-2">応援団設定</h3>
              <p className="text-sm text-gray-600 mb-3">
                応援団の追加、編集、削除ができます
              </p>
              <Link
                href="/cheerleaders"
                className="inline-block bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors"
              >
                応援団を管理
              </Link>
            </div>
          </div>
        </div>

        {/* アカウント操作 */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-semibold text-gray-700 mb-4">
            アカウント操作
          </h2>

          <div className="space-y-4">
            {/* ログアウト */}
            <div className="border-b border-gray-200 pb-4">
              <h3 className="font-medium text-gray-800 mb-2">ログアウト</h3>
              <p className="text-sm text-gray-600 mb-3">
                現在のセッションを終了します
              </p>
              <button
                onClick={() => signOut()}
                className="bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors"
              >
                ログアウト
              </button>
            </div>

            {/* アカウント削除 */}
            <div>
              <h3 className="font-medium text-red-700 mb-2">⚠️ アカウント削除</h3>
              <p className="text-sm text-gray-600 mb-3">
                アカウントとすべてのデータが完全に削除されます。この操作は取り消せません。
              </p>

              {!showDeleteConfirm ? (
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="bg-red-600 text-white py-2 px-4 rounded-md hover:bg-red-700 transition-colors"
                >
                  アカウントを削除
                </button>
              ) : (
                <div className="bg-red-50 border border-red-200 rounded-md p-4">
                  <p className="text-red-800 font-medium mb-3">
                    本当にアカウントを削除しますか？
                  </p>
                  <p className="text-sm text-red-700 mb-4">
                    削除を確認するため、下のボックスに「退会する」と入力してください。
                  </p>
                  
                  <input
                    type="text"
                    value={confirmText}
                    onChange={(e) => setConfirmText(e.target.value)}
                    placeholder="退会する"
                    className="w-full px-3 py-2 border border-red-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 mb-4"
                  />

                  {error && (
                    <div className="bg-red-100 border border-red-300 rounded-md p-3 mb-4">
                      <p className="text-red-800 text-sm">{error}</p>
                    </div>
                  )}

                  <div className="flex space-x-3">
                    <button
                      onClick={handleDeleteAccount}
                      disabled={isDeleting || confirmText !== '退会する'}
                      className="bg-red-600 text-white py-2 px-4 rounded-md hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                    >
                      {isDeleting ? '削除中...' : 'アカウントを削除'}
                    </button>
                    <button
                      onClick={() => {
                        setShowDeleteConfirm(false);
                        setConfirmText('');
                        setError(null);
                      }}
                      className="bg-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-400 transition-colors"
                    >
                      キャンセル
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
