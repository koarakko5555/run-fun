'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../src/contexts/AuthContext';
import { getGoal, setGoal, completeGoal, GoalRequest, GoalResponse } from '../../src/lib/api';

export default function GoalsPage() {
  const { user, loading, signOut } = useAuth();
  const router = useRouter();
  const [goalData, setGoalData] = useState<GoalResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  
  // フォーム用の状態
  const [formData, setFormData] = useState<GoalRequest>({
    title: '',
    description: '',
    deadline: ''
  });

  // 未認証の場合はログインページにリダイレクト
  React.useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [loading, user, router]);

  // 目標データを取得
  useEffect(() => {
    if (user) {
      loadGoal();
    }
  }, [user]);

  const loadGoal = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await getGoal();
      setGoalData(response);
      
      // 既存の目標がある場合はフォームに設定
      if (response.goal) {
        setFormData({
          title: response.goal.title,
          description: response.goal.description || '',
          deadline: response.goal.deadline ? response.goal.deadline.split('T')[0] : ''
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '目標の取得に失敗しました');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim()) {
      setError('目標タイトルを入力してください');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      
      const response = await setGoal({
        title: formData.title.trim(),
        description: formData.description?.trim() || undefined,
        deadline: formData.deadline || undefined
      });
      
      setGoalData(response);
      setIsEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : '目標の設定に失敗しました');
    } finally {
      setIsLoading(false);
    }
  };

  const handleComplete = async () => {
    if (!goalData?.goal) return;

    try {
      setIsLoading(true);
      setError(null);
      
      const response = await completeGoal();
      setGoalData(response);
      
      // フォームをリセット
      setFormData({
        title: '',
        description: '',
        deadline: ''
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : '目標の達成マークに失敗しました');
    } finally {
      setIsLoading(false);
    }
  };

  const startEditing = () => {
    setIsEditing(true);
    if (goalData?.goal) {
      setFormData({
        title: goalData.goal.title,
        description: goalData.goal.description || '',
        deadline: goalData.goal.deadline ? goalData.goal.deadline.split('T')[0] : ''
      });
    }
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setError(null);
    
    // 既存の目標がある場合は元に戻す
    if (goalData?.goal) {
      setFormData({
        title: goalData.goal.title,
        description: goalData.goal.description || '',
        deadline: goalData.goal.deadline ? goalData.goal.deadline.split('T')[0] : ''
      });
    } else {
      // 新規作成の場合はクリア
      setFormData({
        title: '',
        description: '',
        deadline: ''
      });
    }
  };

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

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-4xl mx-auto">
        {/* ヘッダー */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-800 mb-2">
              🎯 目標設定
            </h1>
            <p className="text-xl text-gray-600">
              あなたの目標を設定して、一緒に達成しましょう！
            </p>
          </div>
          <div className="space-x-4">
            <button
              onClick={() => router.push('/')}
              className="bg-gray-500 text-white py-2 px-4 rounded-md hover:bg-gray-600 transition-colors"
            >
              ← ホーム
            </button>
            <button
              onClick={() => signOut()}
              className="bg-red-500 text-white py-2 px-4 rounded-md hover:bg-red-600 transition-colors"
            >
              ログアウト
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* 左側: 目標設定・編集フォーム */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-semibold text-gray-700 mb-6">
              {goalData?.goal && !isEditing ? '現在の目標' : '目標を設定'}
            </h2>

            {goalData?.goal && !isEditing ? (
              // 目標表示モード
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-medium text-gray-800 mb-2">
                    {goalData.goal.title}
                  </h3>
                  {goalData.goal.description && (
                    <p className="text-gray-600 mb-4">
                      {goalData.goal.description}
                    </p>
                  )}
                  {goalData.goal.deadline && (
                    <p className="text-sm text-gray-500">
                      期限: {new Date(goalData.goal.deadline).toLocaleDateString('ja-JP')}
                    </p>
                  )}
                </div>

                <div className="flex space-x-3">
                  <button
                    onClick={startEditing}
                    className="bg-blue-500 text-white py-2 px-4 rounded-md hover:bg-blue-600 transition-colors"
                  >
                    ✏️ 編集
                  </button>
                  <button
                    onClick={handleComplete}
                    disabled={isLoading}
                    className="bg-green-500 text-white py-2 px-4 rounded-md hover:bg-green-600 disabled:bg-gray-400 transition-colors"
                  >
                    {isLoading ? '処理中...' : '🎉 達成！'}
                  </button>
                </div>
              </div>
            ) : (
              // 目標設定・編集フォーム
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    目標タイトル *
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({...formData, title: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-800 placeholder-gray-500"
                    placeholder="例: 3ヶ月後にハーフマラソン完走"
                    maxLength={200}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    詳細説明（任意）
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-800 placeholder-gray-500"
                    rows={3}
                    placeholder="目標の詳細や理由を書いてください"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    期限（任意）
                  </label>
                  <input
                    type="date"
                    value={formData.deadline}
                    onChange={(e) => setFormData({...formData, deadline: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-800"
                  />
                </div>

                <div className="flex space-x-3">
                  <button
                    type="submit"
                    disabled={isLoading || !formData.title.trim()}
                    className="bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                  >
                    {isLoading ? '保存中...' : '目標を設定'}
                  </button>
                  {isEditing && (
                    <button
                      type="button"
                      onClick={cancelEditing}
                      className="bg-gray-500 text-white py-2 px-4 rounded-md hover:bg-gray-600"
                    >
                      キャンセル
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>

          {/* 右側: AIフィードバック */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-semibold text-gray-700 mb-6">
              🤖 AIフレンズからのメッセージ
            </h2>

            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <span className="ml-2 text-gray-600">読み込み中...</span>
              </div>
            ) : goalData?.feedback ? (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-blue-800 leading-relaxed">
                  {goalData.feedback}
                </p>
              </div>
            ) : goalData?.goal ? (
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <p className="text-gray-600">
                  目標が設定されています！頑張りましょう！
                </p>
              </div>
            ) : (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <p className="text-yellow-800">
                  まずは目標を設定してみてください。一緒に達成に向けて頑張りましょう！
                </p>
              </div>
            )}

            {/* エラー表示 */}
            {error && (
              <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-red-800">エラー: {error}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
