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
              <Link
                href="/"
                className="text-gray-600 hover:text-gray-800"
              >
                ← TOPページ
              </Link>
              <h1 className="text-2xl font-bold text-gray-900">応援団設定</h1>
            </div>
            <button
              onClick={() => setShowCreateForm(true)}
              disabled={cheerleaders.length >= 5}
              className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed"
            >
              + 新しい応援団を追加
            </button>
          </div>
          {cheerleaders.length >= 5 && (
            <p className="text-sm text-gray-500 mt-2">
              応援団は最大5人までです
            </p>
          )}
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
              現在の応援団 ({cheerleaders.filter(c => c.isActive).length}/{cheerleaders.length}人表示中)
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
          <p className="text-sm text-gray-500">{cheerleader.personality}</p>
        </div>
      </div>

      {/* 特性 */}
      <div className="mb-3">
        <div className="flex flex-wrap gap-1">
          {cheerleader.traits.map((trait, index) => (
            <span
              key={index}
              className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full"
            >
              {trait}
            </span>
          ))}
        </div>
      </div>

      {/* ステータス */}
      <div className="mb-3">
        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
          cheerleader.isActive 
            ? 'bg-green-100 text-green-800' 
            : 'bg-gray-100 text-gray-800'
        }`}>
          {cheerleader.isActive ? '表示中' : '非表示'}
        </span>
        {cheerleader.isCustom ? (
          <span className="ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
            カスタム
          </span>
        ) : (
          <span className="ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
            デフォルト
          </span>
        )}
      </div>

      {/* アクションボタン */}
      <div className="flex space-x-2">
        <button
          onClick={onEdit}
          className="flex-1 bg-gray-100 text-gray-700 px-3 py-2 rounded text-sm hover:bg-gray-200"
        >
          編集
        </button>
        <button
          onClick={onToggleActive}
          className={`flex-1 px-3 py-2 rounded text-sm ${
            cheerleader.isActive
              ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
              : 'bg-green-100 text-green-700 hover:bg-green-200'
          }`}
        >
          {cheerleader.isActive ? '非表示' : '表示'}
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
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {personalityOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* アバター */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                アバター
              </label>
              <input
                type="text"
                value={formData.avatar}
                onChange={(e) => setFormData(prev => ({ ...prev, avatar: e.target.value }))}
                maxLength={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="絵文字を入力"
                required
              />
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

            {/* 色 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                色
              </label>
              <div className="flex items-center space-x-2">
                <input
                  type="color"
                  value={formData.color}
                  onChange={(e) => setFormData(prev => ({ ...prev, color: e.target.value }))}
                  className="w-12 h-10 border border-gray-300 rounded cursor-pointer"
                />
                <input
                  type="text"
                  value={formData.color}
                  onChange={(e) => setFormData(prev => ({ ...prev, color: e.target.value }))}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="#FF6B9D"
                />
              </div>
            </div>

            {/* 特性 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                特性 ({formData.traits.length}/5)
              </label>
              <div className="flex space-x-2 mb-2">
                <input
                  type="text"
                  value={newTrait}
                  onChange={(e) => setNewTrait(e.target.value)}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="新しい特性を追加"
                  maxLength={10}
                />
                <button
                  type="button"
                  onClick={addTrait}
                  disabled={!newTrait.trim() || formData.traits.length >= 5}
                  className="px-3 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed"
                >
                  追加
                </button>
              </div>
              <div className="flex flex-wrap gap-1">
                {formData.traits.map((trait, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center px-2 py-1 bg-blue-100 text-blue-800 text-sm rounded-full"
                  >
                    {trait}
                    <button
                      type="button"
                      onClick={() => removeTrait(index)}
                      className="ml-1 text-blue-600 hover:text-blue-800"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* 応援スタイル */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                応援スタイル ({formData.promptStyle.length}/200)
              </label>
              <textarea
                value={formData.promptStyle}
                onChange={(e) => setFormData(prev => ({ ...prev, promptStyle: e.target.value }))}
                maxLength={200}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="応援のスタイルを説明してください"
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
