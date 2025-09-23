import { Storage } from '@google-cloud/storage';
import sharp from 'sharp';

// Firebase Storage インスタンス
const storage = new Storage({
  projectId: process.env.PROJECT_ID || 'run-fun-hackathon-2025',
  // Cloud Run環境では自動的にApplication Default Credentialsを使用
});

// バケット名
const BUCKET_NAME = process.env.STORAGE_BUCKET || 'run-fun-hackathon-2025.appspot.com';

// 画像圧縮設定
const COMPRESSION_SETTINGS = {
  maxWidth: 400,
  maxHeight: 400,
  quality: 80,
  format: 'jpeg' as const
};

// 画像アップロード関数
export async function uploadCheerleaderImage(
  file: Express.Multer.File,
  userId: string,
  cheerleaderId: string
): Promise<string> {
  try {
    console.log(`📸 Uploading image for user ${userId}, cheerleader ${cheerleaderId}`);
    
    // 画像を圧縮
    const compressedBuffer = await sharp(file.buffer)
      .resize(COMPRESSION_SETTINGS.maxWidth, COMPRESSION_SETTINGS.maxHeight, {
        fit: 'inside',
        withoutEnlargement: true
      })
      .jpeg({ quality: COMPRESSION_SETTINGS.quality })
      .toBuffer();

    console.log(`📸 Original size: ${(file.size / 1024 / 1024).toFixed(2)}MB`);
    console.log(`📸 Compressed size: ${(compressedBuffer.length / 1024 / 1024).toFixed(2)}MB`);

    // ファイル名を生成
    const timestamp = Date.now();
    const fileName = `cheerleaders/${userId}/${cheerleaderId}_${timestamp}.jpg`;

    // Firebase Storageにアップロード
    const bucket = storage.bucket(BUCKET_NAME);
    const fileUpload = bucket.file(fileName);

    await fileUpload.save(compressedBuffer, {
      metadata: {
        contentType: 'image/jpeg',
        cacheControl: 'public, max-age=31536000', // 1年キャッシュ
      },
    });

    // 公開URLを生成
    const publicUrl = `https://storage.googleapis.com/${BUCKET_NAME}/${fileName}`;
    
    console.log(`✅ Image uploaded successfully: ${publicUrl}`);
    return publicUrl;

  } catch (error) {
    console.error('❌ Image upload error:', error);
    throw new Error('画像のアップロードに失敗しました');
  }
}

// 画像削除関数
export async function deleteCheerleaderImage(imageUrl: string): Promise<void> {
  try {
    // URLからファイル名を抽出
    const fileName = imageUrl.replace(`https://storage.googleapis.com/${BUCKET_NAME}/`, '');
    
    const bucket = storage.bucket(BUCKET_NAME);
    const file = bucket.file(fileName);
    
    await file.delete();
    console.log(`✅ Image deleted successfully: ${fileName}`);
    
  } catch (error) {
    console.error('❌ Image deletion error:', error);
    // 削除エラーは警告として扱う（ファイルが存在しない場合など）
    console.warn('⚠️ Failed to delete image, but continuing...');
  }
}

// バケットの存在確認
export async function checkStorageBucket(): Promise<boolean> {
  try {
    const bucket = storage.bucket(BUCKET_NAME);
    const [exists] = await bucket.exists();
    return exists;
  } catch (error) {
    console.error('❌ Storage bucket check error:', error);
    return false;
  }
}
