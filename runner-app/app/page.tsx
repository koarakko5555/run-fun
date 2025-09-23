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
    comment: ''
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
      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-4 border-pink-400 mx-auto mb-6"></div>
          <p className="text-gray-600 font-medium text-lg">読み込み中...</p>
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
      const userMessage = `${runData.distance}km走りました！${runData.duration}分です${runData.comment ? `\n「${runData.comment}」` : ''}`;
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
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-indigo-50 pt-6 px-4">
      <div className="max-w-4xl mx-auto">

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* 左側: 入力フォーム */}
          <div className="space-y-6">
            {/* 入力フォーム */}
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl shadow-pink-100/50 p-8 border border-pink-100/50">
              <h2 className="text-2xl font-semibold text-gray-800 mb-8 font-medium flex items-center gap-2">
                <img src="/images/top-icon.png" alt="ランニングアイコン" className="w-6 h-6" />
                ランニング記録
              </h2>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    距離 (km)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={runData.distance || ''}
                    onChange={(e) => setRunData({...runData, distance: parseFloat(e.target.value) || 0})}
                    className="w-full px-4 py-3 border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-300 focus:border-pink-300 text-gray-800 placeholder-gray-400 bg-white/50 transition-all duration-200"
                    placeholder="例: 5.2"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    時間 (分)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={runData.duration || ''}
                    onChange={(e) => setRunData({...runData, duration: parseInt(e.target.value) || 0})}
                    className="w-full px-4 py-3 border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-300 focus:border-pink-300 text-gray-800 placeholder-gray-400 bg-white/50 transition-all duration-200"
                    placeholder="例: 30"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    一言コメント (任意)
                  </label>
                  <textarea
                    value={runData.comment || ''}
                    onChange={(e) => setRunData({...runData, comment: e.target.value})}
                    className="w-full px-4 py-3 border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-300 focus:border-pink-300 text-gray-800 placeholder-gray-400 bg-white/50 transition-all duration-200 resize-none"
                    placeholder="例: 今日は調子が良かった！明日も頑張る！"
                    rows={3}
                    maxLength={100}
                  />
                  <div className="text-right text-xs text-gray-500 mt-1">
                    {runData.comment?.length || 0}/100文字
                  </div>
                </div>


                <button
                  type="submit"
                  disabled={isLoading || runData.distance <= 0 || runData.duration <= 0}
                  className="w-full bg-gradient-to-r from-pink-400 to-purple-500 text-white py-3 px-6 rounded-xl hover:from-pink-500 hover:to-purple-600 disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed font-medium shadow-lg shadow-pink-200/50 transition-all duration-200 transform hover:scale-105 disabled:scale-100"
                >
                  {isLoading ? '送信中...' : 'みんなに伝える！'}
                </button>
              </form>
            </div>


            {/* エラー表示 */}
            {error && (
              <div className="bg-gradient-to-r from-red-50 to-pink-50 border border-red-200/50 rounded-xl p-4 shadow-sm">
                <p className="text-red-800 font-medium">エラー: {error}</p>
              </div>
            )}

            {/* 応援団情報 */}
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl shadow-pink-100/50 p-8 border border-pink-100/50">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-800 font-medium flex items-center gap-2">
                  <img src="/images/cheer.png" alt="応援団アイコン" className="w-5 h-5" />
{user?.displayName || 'ランナー'}応援団
                </h3>
                <Link
                  href="/cheerleaders"
                  className="text-pink-600 hover:text-pink-800 text-sm font-medium transition-colors duration-200"
                >
                  管理 →
                </Link>
              </div>
              
              {cheerleadersLoading ? (
                <div className="text-center py-6">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-400 mx-auto mb-3"></div>
                  <p className="text-gray-500 text-sm font-medium">読み込み中...</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    {userCheerleaders.slice(0, 4).map((cheerleader) => (
                      <div
                        key={cheerleader.id}
                        className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm transition-all duration-200 ${
                          cheerleader.isActive 
                            ? 'bg-gradient-to-r from-pink-50 to-purple-50 border border-pink-200/50 shadow-sm' 
                            : 'bg-gradient-to-r from-gray-50 to-gray-100 border border-gray-200/50'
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
                          cheerleader.isActive ? 'text-pink-800' : 'text-gray-600'
                        }`}>
                          {cheerleader.name}
                        </span>
                      </div>
                    ))}
                    {userCheerleaders.length > 4 && (
                      <div className="flex items-center px-4 py-3 rounded-xl bg-gradient-to-r from-gray-100 to-gray-200 text-gray-600 text-sm font-medium">
                        +{userCheerleaders.length - 4}人
                      </div>
                    )}
                  </div>
                  
                  {userCheerleaders.length === 0 && (
                    <div className="text-center py-6">
                      <p className="text-gray-500 text-sm mb-3 font-medium">応援団が登録されていません</p>
                      <Link
                        href="/cheerleaders"
                        className="text-pink-600 hover:text-pink-800 text-sm font-medium transition-colors duration-200"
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
              userDisplayName={user?.displayName}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
