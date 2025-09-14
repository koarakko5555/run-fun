# 🏃‍♂️ イマジナリーフレンズと一緒に走ろう

AIランニング相棒アプリ - あなたのランニングを励まし、共に走る体験を提供します。

## 📋 プロジェクト概要

### 課題
- ランニングを一人で続けるのは孤独でモチベーション維持が困難
- 記録は取れるが、励ましや共感を得られない
- 継続のための適切なアドバイスが得られない

### ソリューション
- **AI相棒**があなたのランニング記録に共感し、一緒に走ったような体験を提供
- **個別化された励まし**と継続のための提案
- **連続記録バッジ**でモチベーション向上

### 特徴
- 🎯 **共走体験**: AIが「一緒に走っていた」ように描写
- 🔥 **連続バッジ**: 継続日数を視覚的に表示
- 📊 **履歴管理**: 過去7日間の記録とサマリ
- 💬 **自然な会話**: フレンドリーで前向きな相棒

## 🏗️ システムアーキテクチャ

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Next.js 15    │    │  Node.js API    │    │   Google Cloud  │
│   (Frontend)    │◄──►│   (Express)     │◄──►│                 │
│                 │    │                 │    │ • Firestore     │
│ • チャットUI     │    │ • /api/run      │    │ • Vertex AI     │
│ • 履歴表示       │    │ • /api/feed     │    │ • Cloud Run     │
│ • 入力フォーム   │    │ • /healthz      │    │ • Cloud Logging │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 🚀 デプロイ手順

### 前提条件
- Node.js 18+
- Google Cloud SDK
- GCPプロジェクト

### 1. 環境変数設定
```bash
export GCP_PROJECT_ID=your-project-id
export FIREBASE_API_KEY=your-api-key
export GEMINI_MODEL=gemini-2.0
export API_BASE_URL=https://runner-api-xxxxx.a.run.app
```

### 2. API デプロイ
```bash
# API ビルド & デプロイ
gcloud builds submit --tag gcr.io/$GCP_PROJECT_ID/runner-api
gcloud run deploy runner-api \
  --image gcr.io/$GCP_PROJECT_ID/runner-api \
  --region=asia-northeast1 \
  --allow-unauthenticated \
  --set-env-vars "PROJECT_ID=$GCP_PROJECT_ID,GEMINI_MODEL=gemini-2.0"
```

### 3. Web デプロイ
```bash
# Next.js ビルド & デプロイ
gcloud builds submit --tag gcr.io/$GCP_PROJECT_ID/runner-web
gcloud run deploy runner-web \
  --image gcr.io/$GCP_PROJECT_ID/runner-web \
  --region=asia-northeast1 \
  --allow-unauthenticated \
  --set-env-vars "API_BASE_URL=https://runner-api-xxxxx.a.run.app"
```

## 🛠️ 開発環境セットアップ

### フロントエンド
```bash
npx create-next-app@latest runner-app --typescript --tailwind --app
cd runner-app
npm install @google-cloud/firestore @google-cloud/vertexai firebase
```

### バックエンド
```bash
mkdir api && cd api
npm init -y
npm install express @google-cloud/firestore @google-cloud/vertexai cors dotenv
npm install -D @types/express @types/cors typescript ts-node nodemon
```

## 📊 データモデル

### Firestore Collections
- `users`: `{ displayName, persona, streak, lastRunAt }`
- `runs`: `{ userId, date, distance, duration, mood, paceCalc }`
- `conversations`: `{ userId, runId, userMsg, aiReply, summary1line, createdAt }`

## 🎯 マイルストーン

- **M1**: 雛形起動（9/15）✅
- **M2**: 会話一往復（9/16）✅
- **M3**: チャットUI + 履歴（9/18）
- **M4**: プロンプト調整・固定（9/19）
- **M5**: 本番デプロイ & フィードバック（9/20）
- **M6**: デモ動画収録（9/22）
- **M7**: Zenn記事最終化 & 提出（9/24）

## ✅ M2実装完了（会話一往復）

### 実装内容
- **データモデル**: Firestore Collections定義（users, runs, conversations）
- **API エンドポイント**: 
  - `POST /api/run` - ランニング記録とAI応答
  - `GET /api/feed` - 最近の記録と会話取得
  - `GET /healthz` - ヘルスチェック
- **AI統合**: Vertex AI Gemini 2.0 を使用した自然な応答生成
- **フロントエンド**: ランニング記録入力フォームとAI応答表示

### テスト方法
```bash
# API起動
cd api
npm run dev

# フロントエンド起動
cd runner-app
npm run dev
```

ブラウザで `http://localhost:3000` にアクセスし、ランニング記録を入力してAI相棒の応答をテストできます。

## 📝 ライセンス

MIT License

## 🤝 コントリビューション

プルリクエストやイシューの報告を歓迎します。

---

**ハッカソン**: Zenn主催「AI Agentが、現実を豊かにする」第3回
