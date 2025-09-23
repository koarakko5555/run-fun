# 🏃‍♂️ らんらんるんるん 一緒に走ろう


## 📋 プロジェクト概要

### 課題
- ランニングを一人で続けるのは孤独でモチベーション維持が困難
- 記録は取れるが、励ましや共感を得られない
- 継続のための適切なアドバイスが得られない

### ソリューション
- **AI応援団**があなたのランニング記録に共感し、一緒に走ったような体験を提供
- **個別化された励まし**と継続のための提案
- **連続記録バッジ**でモチベーション向上

### 🎭 主要機能
- **4人の応援団**: ミキ（応援団）、タケシ（アナリスト）、サキ（コーチ）、ユウ（ヒーラー）
- **カスタム応援団**: 最大6人まで応援団を追加・編集・削除
- **画像アップロード**: 応援団のアイコン画像設定（Firebase Storage対応）
- **リアルタイムチャット**: 応援団との自然な会話体験
- **目標設定**: 個人目標の設定・管理・達成マーク
- **連続記録**: 継続日数の計算と表示
- **履歴管理**: 過去7日間の記録とサマリ

## 🏗️ システムアーキテクチャ

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Next.js 15    │    │  Node.js API    │    │   Google Cloud  │
│   (Frontend)    │◄──►│   (Express)     │◄──►│                 │
│                 │    │                 │    │ • Firestore     │
│ • チャットUI     │    │ • /api/run      │    │ • Vertex AI     │
│ • 応援団管理     │    │ • /api/feed     │    │ • Firebase Auth │
│ • 目標設定       │    │ • /api/goal     │    │ • Firebase Storage│
│ • 画像アップロード│    │ • /api/cheerleaders│ │ • Cloud Run     │
│ • 認証システム   │    │ • /healthz      │    │ • Cloud Logging │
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
export GEMINI_MODEL=gemini-1.5-flash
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
  --set-env-vars "PROJECT_ID=$GCP_PROJECT_ID,GEMINI_MODEL=gemini-1.5-flash"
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
npm install express @google-cloud/firestore @google-cloud/vertexai @google-cloud/storage cors dotenv multer sharp
npm install -D @types/express @types/cors @types/multer @types/sharp typescript ts-node nodemon
```

## 📊 データモデル

### Firestore Collections
- `users`: `{ displayName, persona, streak, lastRunAt }`
- `runs`: `{ userId, date, distance, duration, comment, paceCalc }`
- `conversations`: `{ userId, runId, userMsg, aiReply, summary1line, cheerleader, createdAt }`
- `goals`: `{ userId, title, description, deadline, isActive, isCompleted }`
- `userCheerleaders`: `{ userId, cheerleaderId, name, personality, color, avatar, imageUrl, traits, promptStyle, isActive, isCustom, order }`

## 🎯 マイルストーン

- **M1**: 雛形起動（9/15）✅
- **M2**: 会話一往復（9/16）✅
- **M3**: チャットUI + 履歴（9/18）
- **M4**: プロンプト調整・固定（9/19）
- **M5**: 本番デプロイ & フィードバック（9/20）
- **M6**: デモ動画収録（9/22）
- **M7**: Zenn記事最終化 & 提出（9/24）

## ✅ 実装完了機能

### 🎭 応援団システム
- **4人のデフォルト応援団**: ミキ（応援団）、タケシ（アナリスト）、サキ（コーチ）、ユウ（ヒーラー）
- **カスタム応援団**: 最大6人まで追加・編集・削除可能
- **画像アップロード**: Firebase Storage対応のアイコン画像設定
- **表示制御**: 応援団の表示/非表示切り替えと順序変更

### 🎯 目標管理システム
- **目標設定**: タイトル、詳細説明、期限の設定
- **目標達成**: 達成マーク機能
- **AIフィードバック**: 目標に基づいた励ましメッセージ

### 🔧 技術実装
- **認証システム**: Firebase Auth（メール/パスワード）
- **データベース**: Firestore（本番）/ ローカル（開発）
- **AI統合**: Vertex AI Gemini 1.5 Flash
- **画像処理**: Sharp による自動圧縮
- **API エンドポイント**: 
  - `POST /api/run` - ランニング記録と応援団応答
  - `GET /api/feed` - 最近の記録と会話取得
  - `GET/POST /api/goal` - 目標の取得・設定
  - `GET/POST/PUT/DELETE /api/cheerleaders` - 応援団管理
  - `POST /api/cheerleaders/upload-image` - 画像アップロード
  - `GET /healthz` - ヘルスチェック

### 🚀 テスト方法
```bash
# API起動
cd api
npm run dev

# フロントエンド起動
cd runner-app
npm run dev
```

ブラウザで `http://localhost:3000` にアクセスし、以下の機能をテストできます：
- ランニング記録の入力と応援団からの励ましメッセージ
- 応援団の管理（追加・編集・削除・画像アップロード）
- 目標の設定と達成マーク
- 認証システム（ログイン・サインアップ）

## 📝 ライセンス

MIT License

## 🤝 コントリビューション

プルリクエストやイシューの報告を歓迎します。

---

**ハッカソン**: Zenn主催「AI Agentが、現実を豊かにする」第3回
