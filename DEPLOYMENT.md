# 🚀 デプロイメントガイド

## 前提条件

- Google Cloud Platform アカウント
- `gcloud` CLI がインストール済み
- Docker がインストール済み
- Node.js 18+ がインストール済み

## 1. 環境設定

### GCP プロジェクト設定

```bash
# GCP プロジェクトIDを設定
export GCP_PROJECT_ID=your-project-id

# 認証
gcloud auth login
gcloud config set project $GCP_PROJECT_ID

# 必要なAPIを有効化
gcloud services enable run.googleapis.com
gcloud services enable cloudbuild.googleapis.com
gcloud services enable firestore.googleapis.com
gcloud services enable aiplatform.googleapis.com
```

### 環境変数設定

#### API環境変数設定

```bash
cd api
cp env.example .env
# .env ファイルを編集してGCP_PROJECT_IDを設定
```

#### フロントエンド環境変数設定

```bash
cd runner-app
cp env.example .env.local
# .env.local ファイルを編集してAPI_BASE_URLを設定
```

## 2. デプロイ実行

### 自動デプロイ（推奨）

```bash
# すべてのサービスをデプロイ
./deploy.sh all

# 個別デプロイ
./deploy.sh api    # APIのみ
./deploy.sh web    # フロントエンドのみ
```

### 手動デプロイ

#### API デプロイ

```bash
cd api

# Docker イメージビルド
gcloud builds submit --tag gcr.io/$GCP_PROJECT_ID/runner-api .

# Cloud Run デプロイ
gcloud run deploy runner-api \
  --image gcr.io/$GCP_PROJECT_ID/runner-api \
  --region=asia-northeast1 \
  --allow-unauthenticated \
  --port=3001 \
  --memory=512Mi \
  --cpu=1 \
  --max-instances=10 \
  --set-env-vars="NODE_ENV=production"
```

#### フロントエンド デプロイ

```bash
cd runner-app

# Docker イメージビルド
gcloud builds submit --tag gcr.io/$GCP_PROJECT_ID/runner-web .

# Cloud Run デプロイ
gcloud run deploy runner-web \
  --image gcr.io/$GCP_PROJECT_ID/runner-web \
  --region=asia-northeast1 \
  --allow-unauthenticated \
  --port=3000 \
  --memory=512Mi \
  --cpu=1 \
  --max-instances=10 \
  --set-env-vars="NODE_ENV=production"
```

## 3. テスト実行

### ローカルテスト

```bash
# API テスト（ローカル）
node test-api.js http://localhost:3001

# 本番環境テスト
node test-api.js https://runner-api-xxxxx.a.run.app
```

### テストケース

1. **短距離テスト**: 1km/10分/🙁
2. **通常テスト**: 5km/30分/🙂  
3. **不調テスト**: 2km/20分/😐

## 4. 監視・ログ

### Cloud Run ログ確認

```bash
# API ログ
gcloud logs read --service=runner-api --limit=50

# フロントエンド ログ
gcloud logs read --service=runner-web --limit=50
```

### ヘルスチェック

```bash
# API ヘルスチェック
curl https://runner-api-xxxxx.a.run.app/healthz

# フロントエンド ヘルスチェック
curl https://runner-web-xxxxx.a.run.app
```

## 5. トラブルシューティング

### よくある問題

#### 1. 認証エラー

```bash
# サービスアカウントキーを設定
export GOOGLE_APPLICATION_CREDENTIALS=path/to/service-account-key.json
```

#### 2. クォータ制限

- Vertex AI API のクォータを確認
- Firestore の読み書き制限を確認

#### 3. タイムアウトエラー

- Gemini API のタイムアウトは8秒に設定済み
- フォールバック応答が自動的に返されます

### ログレベル

- `INFO`: 正常な動作ログ
- `WARN`: 警告（フォールバック応答使用など）
- `ERROR`: エラー（API接続失敗など）

## 6. 本番環境チェックリスト

- [ ] GCP プロジェクト設定完了
- [ ] 環境変数設定完了
- [ ] API デプロイ完了
- [ ] フロントエンド デプロイ完了
- [ ] ヘルスチェック成功
- [ ] 3ケーステスト成功
- [ ] ログ監視設定完了

## 7. コスト最適化

### リソース設定

- **メモリ**: 512Mi（最小設定）
- **CPU**: 1 vCPU（最小設定）
- **最大インスタンス数**: 10（必要に応じて調整）

### 自動スケーリング

- リクエスト数に応じて自動スケール
- アイドル時は0インスタンスにスケールダウン

## 8. セキュリティ

### 認証

- サービスアカウントキーを使用
- 本番環境では適切な権限設定

### ネットワーク

- Cloud Run は HTTPS で提供
- 必要に応じて VPC 設定

---

## 📞 サポート

問題が発生した場合は、以下を確認してください：

1. ログファイルの確認
2. 環境変数の設定確認
3. GCP サービスの状態確認
4. クォータ制限の確認

