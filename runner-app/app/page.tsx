'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { submitRun, getFeed, checkHealth, RunRequest } from '../src/lib/api';
import { useAuth } from '../src/contexts/AuthContext';

export default function Home() {
  const { user, loading, signOut } = useAuth();
  const router = useRouter();
  const [runData, setRunData] = useState<RunRequest>({
    distance: 0,
    duration: 0,
    mood: '🙂'
  });
  const [isLoading, setIsLoading] = useState(false);
  const [response, setResponse] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  // ローディング中
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">読み込み中...</p>
        </div>
      </div>
    );
  }

  // 未認証の場合はログインページにリダイレクト
  React.useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [loading, user, router]);

  if (!user) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setResponse(null);

    try {
      const result = await submitRun(runData);
      setResponse(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'エラーが発生しました');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTestFeed = async () => {
    try {
      const feed = await getFeed();
      console.log('Feed data:', feed);
      alert(`フィードデータ取得成功！連続日数: ${feed.streak}日`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'フィード取得エラー');
    }
  };

  const handleHealthCheck = async () => {
    try {
      const health = await checkHealth();
      alert(`API正常稼働中: ${health.status}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ヘルスチェックエラー');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-4xl mx-auto">
        {/* ヘッダー */}
        <div className="flex justify-between items-center mb-8">
          <div className="text-center flex-1">
            <h1 className="text-5xl font-bold text-gray-800 mb-2">
              Hello {user.displayName || 'Friend'}! 👋
            </h1>
            <p className="text-xl text-gray-600">
              イマジナリーフレンズと一緒に走ろう
            </p>
          </div>
          <div className="ml-4">
            <div className="bg-white rounded-lg shadow p-4 min-w-[200px]">
              <div className="text-sm text-gray-600 mb-2">ログイン中</div>
              <div className="font-medium text-gray-800 mb-3">{user.displayName || 'ユーザー'}</div>
              <div className="space-y-2">
                <button
                  onClick={() => router.push('/settings')}
                  className="w-full bg-gray-500 text-white py-2 px-4 rounded-md hover:bg-gray-600 transition-colors text-sm"
                >
                  設定
                </button>
                <button
                  onClick={() => signOut()}
                  className="w-full bg-red-500 text-white py-2 px-4 rounded-md hover:bg-red-600 transition-colors text-sm"
                >
                  ログアウト
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-8">
          {/* 入力フォーム */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-semibold text-gray-700 mb-6">
              🏃‍♂️ ランニング記録
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  距離 (km)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={runData.distance || ''}
                  onChange={(e) => setRunData({...runData, distance: parseFloat(e.target.value) || 0})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="例: 5.2"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  時間 (分)
                </label>
                <input
                  type="number"
                  min="0"
                  value={runData.duration || ''}
                  onChange={(e) => setRunData({...runData, duration: parseInt(e.target.value) || 0})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="例: 30"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  気分
                </label>
                <div className="flex space-x-4">
                  {['🙂', '😐', '🙁'].map((mood) => (
                    <button
                      key={mood}
                      type="button"
                      onClick={() => setRunData({...runData, mood: mood as '🙂' | '😐' | '🙁'})}
                      className={`text-3xl p-2 rounded-lg border-2 ${
                        runData.mood === mood 
                          ? 'border-blue-500 bg-blue-50' 
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                    >
                      {mood}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading || runData.distance <= 0 || runData.duration <= 0}
                className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                {isLoading ? '送信中...' : '記録を送信'}
              </button>
            </form>

          </div>

          {/* レスポンス表示 */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-semibold text-gray-700 mb-6">
              🤖 AI相棒の応答
            </h2>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-4">
                <p className="text-red-800">エラー: {error}</p>
              </div>
            )}

            {response && (
              <div className="space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                  <h3 className="font-semibold text-blue-800 mb-2">AI相棒の返事</h3>
                  <p className="text-blue-700">{response.reply}</p>
                </div>

                <div className="bg-gray-50 border border-gray-200 rounded-md p-4">
                  <h3 className="font-semibold text-gray-800 mb-2">サマリー</h3>
                  <p className="text-gray-700">{response.summary1line}</p>
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
                  <h3 className="font-semibold text-yellow-800 mb-2">連続日数</h3>
                  <p className="text-yellow-700">🔥 {response.streak}日連続！</p>
                </div>

                <div className="bg-green-50 border border-green-200 rounded-md p-4">
                  <h3 className="font-semibold text-green-800 mb-2">次の提案</h3>
                  <p className="text-green-700">{response.nextSuggestion}</p>
                </div>
              </div>
            )}

            {!response && !error && (
              <div className="text-gray-500 text-center py-8">
                ランニング記録を送信すると、AI相棒の応答がここに表示されます
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
