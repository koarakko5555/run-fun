'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  getCheerleaders, 
  deleteCheerleader, 
  toggleCheerleaderActive,
  updateCheerleaderOrder,
  createCheerleader,
  updateCheerleader,
  uploadCheerleaderImage,
  UserCheerleader,
  CheerleadersListResponse,
  CheerleaderRequest
} from '../../src/lib/api';

export default function CheerleadersPage() {
  const router = useRouter();
  const [cheerleaders, setCheerleaders] = useState<UserCheerleader[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingCheerleader, setEditingCheerleader] = useState<UserCheerleader | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  // 応援団一覧を取得
  const fetchCheerleaders = async () => {
    try {
      setLoading(true);
      const response: CheerleadersListResponse = await getCheerleaders();
      setCheerleaders(response.cheerleaders);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : '応援団の取得に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCheerleaders();
  }, []);

  // 応援団削除
  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`「${name}」を削除してもよろしいですか？\n\n注意: 応援団は最低1人は必要です。`)) {
      return;
    }

    try {
      await deleteCheerleader(id);
      await fetchCheerleaders();
    } catch (err) {
      alert(err instanceof Error ? err.message : '削除に失敗しました');
    }
  };

  // 表示/非表示切り替え
  const handleToggleActive = async (id: string) => {
    try {
      await toggleCheerleaderActive(id);
      await fetchCheerleaders();
    } catch (err) {
      alert(err instanceof Error ? err.message : '切り替えに失敗しました');
    }
  };

  // 順序変更
  const handleOrderChange = async (newOrder: string[]) => {
    try {
      await updateCheerleaderOrder(newOrder);
      await fetchCheerleaders();
    } catch (err) {
      alert(err instanceof Error ? err.message : '順序の変更に失敗しました');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">応援団を読み込み中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ヘッダー */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
            </div>
          </div>
        </div>
      </div>

      {/* メインコンテンツ */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {/* 応援団一覧 */}
        <div className="bg-white rounded-lg shadow-sm border">
          <div className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              現在の応援団
            </h2>
            
            {cheerleaders.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-500 mb-4">応援団が登録されていません</p>
                <button
                  onClick={() => setShowCreateForm(true)}
                  className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600"
                >
                  最初の応援団を作成
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {cheerleaders.map((cheerleader) => (
                  <CheerleaderCard
                    key={cheerleader.id}
                    cheerleader={cheerleader}
                    cheerleaders={cheerleaders}
                    onEdit={() => setEditingCheerleader(cheerleader)}
                    onDelete={() => handleDelete(cheerleader.id, cheerleader.name)}
                    onToggleActive={() => handleToggleActive(cheerleader.id)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 応援団員追加ボタン */}
        <div className="mt-8 text-center">
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={() => setShowCreateForm(true)}
              disabled={cheerleaders.length >= 6}
              className="bg-blue-500 text-white px-6 py-3 rounded-lg hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed font-medium text-lg"
            >
              応援団員追加
            </button>
            <span className="text-sm text-gray-400">
              最大6人まで
            </span>
          </div>
          {cheerleaders.length >= 6 && (
            <p className="text-sm text-gray-500 mt-2">
              応援団は最大6人までです
            </p>
          )}
        </div>

        {/* 応援団作成・編集フォーム */}
        {(showCreateForm || editingCheerleader) && (
          <CheerleaderForm
            cheerleader={editingCheerleader}
            onClose={() => {
              setShowCreateForm(false);
              setEditingCheerleader(null);
            }}
            onSuccess={() => {
              setShowCreateForm(false);
              setEditingCheerleader(null);
              fetchCheerleaders();
            }}
          />
        )}
      </div>
    </div>
  );
}

// 応援団カードコンポーネント
interface CheerleaderCardProps {
  cheerleader: UserCheerleader;
  cheerleaders: UserCheerleader[];
  onEdit: () => void;
  onDelete: () => void;
  onToggleActive: () => void;
}

function CheerleaderCard({ cheerleader, cheerleaders, onEdit, onDelete, onToggleActive }: CheerleaderCardProps) {
  return (
    <div className={`border rounded-lg p-4 ${cheerleader.isActive ? 'bg-white' : 'bg-gray-50'}`}>
      {/* アバターと名前 */}
      <div className="flex items-center space-x-3 mb-3">
        <div className="relative">
          {cheerleader.imageUrl ? (
            <img
              src={cheerleader.imageUrl}
              alt={cheerleader.name}
              className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-sm"
            />
          ) : (
            <div 
              className="w-12 h-12 rounded-full flex items-center justify-center text-xl shadow-sm"
              style={{ backgroundColor: cheerleader.color }}
            >
              <span>{cheerleader.avatar}</span>
            </div>
          )}
        </div>
        <div>
          <h3 className="font-semibold text-gray-900">{cheerleader.name}</h3>
          <p className="text-sm text-gray-600 font-medium">
            {cheerleader.personality === 'cheerleader' ? '応援団' :
             cheerleader.personality === 'analyst' ? 'アナリスト' :
             cheerleader.personality === 'coach' ? 'コーチ' :
             cheerleader.personality === 'healer' ? 'ヒーラー' :
             cheerleader.personality === 'custom' ? 'カスタム' :
             cheerleader.personality}
          </p>
        </div>
      </div>

      {/* 人柄 */}
      {cheerleader.promptStyle && (
        <div className="mb-3">
          <p className="text-sm text-gray-700 leading-relaxed">
            {cheerleader.promptStyle}
          </p>
        </div>
      )}



      {/* アクションボタン */}
      <div className="flex space-x-2">
        <button
          onClick={onEdit}
          className="flex-1 bg-gray-100 text-gray-700 px-3 py-2 rounded text-sm hover:bg-gray-200"
        >
          編集
        </button>
        <button
          onClick={onDelete}
          disabled={cheerleaders.filter(c => c.isActive).length <= 1}
          className="bg-red-100 text-red-700 px-3 py-2 rounded text-sm hover:bg-red-200 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
        >
          削除
        </button>
      </div>
    </div>
  );
}

// 応援団フォームコンポーネント（簡易版）
interface CheerleaderFormProps {
  cheerleader?: UserCheerleader | null;
  onClose: () => void;
  onSuccess: () => void;
}

function CheerleaderForm({ cheerleader, onClose, onSuccess }: CheerleaderFormProps) {
  const [formData, setFormData] = useState({
    name: cheerleader?.name || '',
    personality: cheerleader?.personality || 'cheerleader',
    color: cheerleader?.color || '#FF6B9D',
    avatar: cheerleader?.avatar || '📣',
    imageUrl: cheerleader?.imageUrl || '',
    traits: cheerleader?.traits || [],
    promptStyle: cheerleader?.promptStyle || ''
  });

  const [newTrait, setNewTrait] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(cheerleader?.imageUrl || null);
  const [uploading, setUploading] = useState(false);

  const personalityOptions = [
    { value: 'cheerleader', label: '応援団' },
    { value: 'analyst', label: 'アナリスト' },
    { value: 'coach', label: 'コーチ' },
    { value: 'healer', label: 'ヒーラー' },
    { value: 'custom', label: 'カスタム' }
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      console.log('📝 Submitting form data:', formData);
      console.log('📝 Cheerleader ID:', cheerleader?.id);
      
      if (cheerleader) {
        // 更新
        await updateCheerleader(cheerleader.id, formData);
      } else {
        // 作成
        await createCheerleader(formData);
      }
      onSuccess();
    } catch (error) {
      console.error('❌ Submit error:', error);
      alert(error instanceof Error ? error.message : '保存に失敗しました');
    }
  };

  const addTrait = () => {
    if (newTrait.trim() && formData.traits.length < 5) {
      setFormData(prev => ({
        ...prev,
        traits: [...prev.traits, newTrait.trim()]
      }));
      setNewTrait('');
    }
  };

  const removeTrait = (index: number) => {
    setFormData(prev => ({
      ...prev,
      traits: prev.traits.filter((_, i) => i !== index)
    }));
  };

  // 画像アップロード処理
  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // ファイルサイズチェック（10MB）
    if (file.size > 10 * 1024 * 1024) {
      alert('ファイルサイズが10MBを超えています');
      return;
    }

    // ファイル形式チェック
    if (!file.type.startsWith('image/')) {
      alert('画像ファイルのみアップロード可能です');
      return;
    }

    try {
      setUploading(true);
      const result = await uploadCheerleaderImage(file);
      setFormData(prev => ({ ...prev, imageUrl: result.imageUrl }));
      setImagePreview(result.imageUrl);
      
      // 圧縮情報を表示
      if (result.originalSize && result.compressedSize) {
        const originalMB = (result.originalSize / 1024 / 1024).toFixed(2);
        const compressedMB = (result.compressedSize / 1024 / 1024).toFixed(2);
        console.log(`画像を圧縮しました: ${originalMB}MB → ${compressedMB}MB`);
      }
    } catch (error) {
      alert(error instanceof Error ? error.message : '画像のアップロードに失敗しました');
    } finally {
      setUploading(false);
    }
  };

  // 画像削除
  const handleImageRemove = () => {
    setFormData(prev => ({ ...prev, imageUrl: '' }));
    setImagePreview(null);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-900">
              {cheerleader ? '応援団を編集' : '新しい応援団を作成'}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              ✕
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* 名前 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                名前
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                maxLength={20}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                placeholder="応援団の名前"
                required
              />
            </div>

            {/* 個性タイプ */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                個性タイプ
              </label>
              <select
                value={formData.personality}
                onChange={(e) => setFormData(prev => ({ ...prev, personality: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
              >
                {personalityOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>


            {/* アイコン画像 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                アイコン画像（オプション）
              </label>
              
              {/* 画像プレビュー */}
              {imagePreview && (
                <div className="mb-3 relative">
                  <img
                    src={imagePreview}
                    alt="プレビュー"
                    className="w-20 h-20 object-cover rounded-lg border border-gray-300"
                  />
                  <button
                    type="button"
                    onClick={handleImageRemove}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm hover:bg-red-600"
                  >
                    ×
                  </button>
                </div>
              )}

              {/* アップロードボタン */}
              <div className="flex items-center space-x-2">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                  id="image-upload"
                  disabled={uploading}
                />
                <label
                  htmlFor="image-upload"
                  className={`px-4 py-2 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 ${
                    uploading ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                >
                  {uploading ? 'アップロード中...' : '画像を選択'}
                </label>
                {imagePreview && (
                  <span className="text-sm text-gray-500">画像が設定されています</span>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                対応形式: JPG, PNG, GIF（最大10MB、自動圧縮されます）
              </p>
            </div>



            {/* 人柄 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                人柄 ({formData.promptStyle.length}/200)
              </label>
              <textarea
                value={formData.promptStyle}
                onChange={(e) => setFormData(prev => ({ ...prev, promptStyle: e.target.value }))}
                maxLength={200}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                placeholder="応援団の人柄を説明してください"
                required
              />
            </div>

            {/* ボタン */}
            <div className="flex space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                キャンセル
              </button>
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
              >
                {cheerleader ? '更新' : '作成'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
