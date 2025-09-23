'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { submitRun, RunRequest, CheerleaderResponse, getCheerleaders, UserCheerleader } from '../src/lib/api';
import { useAuth } from '../src/contexts/AuthContext';
import { ChatContainer } from '../src/components/ChatContainer';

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
  const [newChatMessage, setNewChatMessage] = useState<{
    userMsg: string;
    cheerleaders: CheerleaderResponse[];
    timestamp: Date;
  } | null>(null);
  const [userCheerleaders, setUserCheerleaders] = useState<UserCheerleader[]>([]);
  const [cheerleadersLoading, setCheerleadersLoading] = useState(false);

  // 未認証の場合はログインページにリダイレクト（Hooksは条件分岐の前に配置）
  React.useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [loading, user, router]);

  // 応援団情報を取得
  useEffect(() => {
    const fetchCheerleaders = async () => {
      if (!user) return;
      
      try {
        setCheerleadersLoading(true);
        const response = await getCheerleaders();
        setUserCheerleaders(response.cheerleaders);
      } catch (error) {
        console.error('応援団情報の取得に失敗:', error);
      } finally {
        setCheerleadersLoading(false);
      }
    };

    fetchCheerleaders();
  }, [user]);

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
      
      // チャット用のメッセージを作成
      const userMessage = `${runData.distance}km走りました！${runData.duration}分で、気分は${runData.mood}です`;
      setNewChatMessage({
        userMsg: userMessage,
        cheerleaders: result.cheerleaders,
        timestamp: new Date()
      });
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'エラーが発生しました');
    } finally {
      setIsLoading(false);
    }
  };


  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 pt-4 px-4">
      <div className="max-w-4xl mx-auto">
        {/* ヘッダーナビゲーション */}
        <div className="flex justify-between items-center mb-8">
          <div className="text-center flex-1">
            <h1 className="text-5xl font-bold text-gray-800 mb-2">
              Hello {user.displayName || 'Friend'}! 👋
            </h1>
            <p className="text-xl text-gray-600">
              イマジナリーフレンズと一緒に走ろう
            </p>
          </div>
          
          {/* ナビゲーションメニュー */}
          <div className="flex space-x-4">
            <Link
              href="/cheerleaders"
              className="bg-white text-gray-700 px-4 py-2 rounded-lg shadow-sm hover:shadow-md transition-shadow border border-gray-200 hover:border-gray-300"
            >
              🎭 応援団設定
            </Link>
            <Link
              href="/settings"
              className="bg-white text-gray-700 px-4 py-2 rounded-lg shadow-sm hover:shadow-md transition-shadow border border-gray-200 hover:border-gray-300"
            >
              ⚙️ 設定
            </Link>
            <button
              onClick={() => signOut()}
              className="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition-colors"
            >
              ログアウト
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* 左側: 入力フォーム */}
          <div className="space-y-6">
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
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-800 placeholder-gray-500"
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
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-800 placeholder-gray-500"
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

            {/* ステータス表示 */}
            {response && (
              <div className="bg-white rounded-lg shadow-lg p-6">
                <h3 className="text-lg font-semibold text-gray-700 mb-4">📊 記録サマリー</h3>
                
                <div className="space-y-3">
                  <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3">
                    <div className="text-sm text-yellow-800 font-medium">連続日数</div>
                    <div className="text-yellow-700">🔥 {response.streak}日連続！</div>
                  </div>

                  <div className="bg-green-50 border border-green-200 rounded-md p-3">
                    <div className="text-sm text-green-800 font-medium">次の提案</div>
                    <div className="text-green-700 text-sm">{response.nextSuggestion}</div>
                  </div>
                </div>
              </div>
            )}

            {/* エラー表示 */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-md p-4">
                <p className="text-red-800">エラー: {error}</p>
              </div>
            )}

            {/* 応援団情報 */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-700">🎭 応援団</h3>
                <Link
                  href="/cheerleaders"
                  className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                >
                  管理 →
                </Link>
              </div>
              
              {cheerleadersLoading ? (
                <div className="text-center py-4">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500 mx-auto mb-2"></div>
                  <p className="text-gray-500 text-sm">読み込み中...</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="text-sm text-gray-600 mb-3">
                    表示中: {userCheerleaders.filter(c => c.isActive).length}人 / 合計: {userCheerleaders.length}人
                  </div>
                  
                  <div className="flex flex-wrap gap-2">
                    {userCheerleaders.slice(0, 4).map((cheerleader) => (
                      <div
                        key={cheerleader.id}
                        className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm ${
                          cheerleader.isActive 
                            ? 'bg-blue-50 border border-blue-200' 
                            : 'bg-gray-50 border border-gray-200'
                        }`}
                      >
                        <div className="relative">
                          {cheerleader.imageUrl ? (
                            <img
                              src={cheerleader.imageUrl}
                              alt={cheerleader.name}
                              className="w-6 h-6 rounded-full object-cover border border-white shadow-sm"
                            />
                          ) : (
                            <div 
                              className="w-6 h-6 rounded-full flex items-center justify-center text-xs"
                              style={{ backgroundColor: cheerleader.color }}
                            >
                              <span>{cheerleader.avatar}</span>
                            </div>
                          )}
                        </div>
                        <span className={`font-medium ${
                          cheerleader.isActive ? 'text-blue-800' : 'text-gray-600'
                        }`}>
                          {cheerleader.name}
                        </span>
                      </div>
                    ))}
                    {userCheerleaders.length > 4 && (
                      <div className="flex items-center px-3 py-2 rounded-lg bg-gray-100 text-gray-600 text-sm">
                        +{userCheerleaders.length - 4}人
                      </div>
                    )}
                  </div>
                  
                  {userCheerleaders.length === 0 && (
                    <div className="text-center py-4">
                      <p className="text-gray-500 text-sm mb-2">応援団が登録されていません</p>
                      <Link
                        href="/cheerleaders"
                        className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                      >
                        最初の応援団を作成 →
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>

          </div>

          {/* 右側: チャットUI */}
          <div>
            <ChatContainer 
              newMessage={newChatMessage}
              onNewMessageProcessed={() => setNewChatMessage(null)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
