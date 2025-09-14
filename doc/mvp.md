# ROADMAP — イマジナリーフレンズと一緒に走ろう（MVP）

最終目標：**2025-09-24(水) 23:59 JST までに提出完了**

審査期間：**2025-09-25〜10-08**（この期間はデプロイ稼働を維持）


## マイルストーン（日付入り）

- **M1: 雛形起動（9/15）**
    - Cloud Run 最小API（/healthz）起動
    - Next.js フロントの雛形表示（/ に “Hello Friend”）
- **M2: 会話一往復（9/16）**
    - `POST /api/run` に距離・時間・気分 → Gemini 返答（テキスト）
    - Firestore に runs / conversations を保存
- **M3: チャットUI + 直近7日履歴（9/18）**
    - タイムライン表示、🔥連続バッジ、1行サマリ表示
- **M4: プロンプト調整・固定（9/19）**
    - “一緒に走った風”が安定するまで調整し、プロンプトを固定化
- **M5: 本番デプロイ & フィードバック（9/20）**
    - 本番 Cloud Run 環境を分離デプロイ
    - 3ケースのテストデータで動作確認
- **M6: デモ動画収録（9/22）**
    - 台本どおりに 3分動画作成・YouTube 公開（限定公開でも可）
- **M7: Zenn 記事最終化 & 提出（9/24）**
    - GitHub 公開、記事公開、フォーム提出
    - 稼働監視とログ確認を有効化

---

## 実装タスク一覧（優先順）

### 0. プロジェクト初期化

- [ ]  GitHub リポジトリ作成（公開）
- [ ]  フロント：Next.js 15（/app 構成）
- [ ]  API：Node(Express) か Python(FastAPI) のどちらか
- [ ]  **決定**：言語（推奨：TypeScript + Express → 学習コスト低）

### 1. GCP 基盤

- [ ]  Firestore（Native / デフォルトリージョン選択）
- [ ]  Cloud Run（最小構成、CPUはリクエスト時のみ）
- [ ]  Vertex AI（Gemini 2.0 Text）
- [ ]  Firebase Auth（Email/Password）
- [ ]  Cloud Logging / Error Reporting 有効化

### 2. データモデル（Firestore）

- `users { displayName, persona, streak, lastRunAt }`
- `runs { userId, date, distance, duration, mood, paceCalc }`
- `conversations { userId, runId, userMsg, aiReply, summary1line, createdAt }`
- [ ]  paceCalc サーバー側で自動計算（min/km）

### 3. API

- [ ]  `POST /api/run`
    - 入: `{distance, duration, mood}`
    - 処理: save → recent 7days 集計 → Gemini 呼び出し → 会話保存
    - 出: `{reply, summary1line, streak, nextSuggestion}`
- [ ]  `GET /api/feed`（最近の会話とバッジ）
- [ ]  `GET /healthz`

### 4. フロント（Next.js）

- [ ]  **チャット画面**：ユーザー気泡/AI気泡、上部に当日ミニカード
- [ ]  **入力フォーム**：距離/時間/気分（🙂😐🙁）のワンタップ送信
- [ ]  **履歴バッジ**：過去7日＋🔥連続
- [ ]  **次回提案ボタン**：押下で次回プロンプトに反映（サーバ保存）

### 5. プロンプト設計（固定化）

- [ ]  相棒口調・共走描写・出力長（50–120字）・絵文字1つ
- [ ]  一行サマリ `[Summary: ...]` 強制
- [ ]  「悪天候/短距離/中断」などの**逆境シナリオでも肯定**ルール

### 6. 品質・運用

- [ ]  型安全（TS）/ E2E（Playwright 最低1本）/ APIユニットテスト 3本
- [ ]  例外処理（Gemini エラー/タイムアウト → 定型フォールバック）
- [ ]  コスト制御（出力トークン上限/履歴要約で短縮）
- [ ]  環境変数：`GCP_PROJECT_ID`, `FIREBASE_API_KEY`, `GEMINI_MODEL`

---

## 先に「決めるべき」チェックリスト（推奨デフォルト付き）

1. **言語/フレームワーク（API）**
    - 〆：**Node + Express（TS）**（フロントと相性・開発速度）
2. **DB**
    - 〆：**Firestore**（スキーマレスでMVP最速）
3. **認証方式**
    - 〆：**Firebase Auth（Email/Password）**（匿名スタート→メール）
4. **ペルソナ（相棒の性格）**
    - 〆：**励まし系 1種**（「君と一緒に走る」「等身大」「偉そう禁止」）
5. **口調・文体**
    - 〆：常体＋フレンドリー、絵文字最大1つ、専門用語は避ける
6. **プロンプト履歴の範囲**
    - 〆：**直近7日**＋要約テキスト（毎回フル履歴を送らない）
7. **出力制約**
    - 〆：本文 50–120字、`[Summary: ...]` 必須
8. **料金/レート制御**
    - 〆：1ユーザー/日 5回目安、出力トークン 256 以内
9. **エラー時のフォールバック**
    - 〆：定型文「今日は保存できたよ。明日は20分のゆるジョグで整えよう！」
10. **ログ/監視**
    - 〆：Cloud Logging と Error Reporting、500系の通知
11. **プライバシー**
    - 〆：メール＋走行ログのみ。位置情報は**未取得**（MVP）
12. **デプロイ戦略**
    - 〆：`stg` と `prod` の 2 環境、同一リージョン
13. **UI最小テーマ**
    - 〆：ライト/ダーク自動、シンプルなチャット2カラム
    

---

## プロンプト（最終案・MVP固定）

あなたはランニング相棒のAIフレンズ。口調はフレンドリーで前向き。

必ず「自分も一緒に走っていたように」一人称で描写する（例: 僕も中盤で息が上がった）。

出力は以下2行のみ：

1. 50〜120字の会話文（絵文字は1つまで）
2. [Summary: 継続n日目、前回比（距離/ペース）、明日の軽い提案（〜分ゆるジョグ等）]

考慮材料：

- 今日の記録: {distance}km / {duration}分 / 気分:{mood}
- 直近7日要約: {recent_runs_summary}
- ユーザー目標: {user_goals}

禁止：

- 説教/専門用語過多/数字羅列だけの評価
- ネガティブ比較。記録が短い日は努力と継続を肯定する

---

## Definition of Done（提出基準）

- [ ]  `POST /api/run` が**安定**して返信を返す（3ケース：短距離/通常/不調）
- [ ]  チャットUIで**入力→返信→サマリ**が 3 回連続で動く
- [ ]  Firestore に `runs` / `conversations` が保存される
- [ ]  本番 Cloud Run で公開URLが動く（非ログインでもLP/ログイン画面表示）
- [ ]  デモ動画（3分）を Zenn 記事に埋め込み
- [ ]  GitHub 公開（README にデプロイ手順記載）
- [ ]  障害時のフォールバック文章が動作

---

## リスクと対策

- **返答がテンプレ化** → 出力長制限＋“共走描写”の具体例をプロンプトに埋め込む
- **Gemini エラー/遅延** → タイムアウト 8s→定型フォールバック返却
- **コスト超過** → トークン上限/一日回数制限、履歴は要約で短縮
- **デプロイ遅延** → M1〜M3を最優先、UI演出は後回し

---

## コマンド・デプロイ（例：Node/Express）

```bash
# 1) API サービスビルド & デプロイ
gcloud builds submit --tag [gcr.io/$GCP_PROJECT_ID/runner-api](http://gcr.io/$GCP_PROJECT_ID/runner-api)
gcloud run deploy runner-api \
  --image [gcr.io/$GCP_PROJECT_ID/runner-api](http://gcr.io/$GCP_PROJECT_ID/runner-api) \
  --region=asia-northeast1 \
  --allow-unauthenticated \
  --set-env-vars "PROJECT_ID=$GCP_PROJECT_ID,GEMINI_MODEL=gemini-2.0"

# 2) Next.js（静的 or SSR）デプロイ（SSRなら Cloud Run）
gcloud builds submit --tag [gcr.io/$GCP_PROJECT_ID/runner-web](http://gcr.io/$GCP_PROJECT_ID/runner-web)
gcloud run deploy runner-web \
  --image [gcr.io/$GCP_PROJECT_ID/runner-web](http://gcr.io/$GCP_PROJECT_ID/runner-web) \
  --region=asia-northeast1 \
  --allow-unauthenticated \
  --set-env-vars "API_BASE_URL=https://runner-api-xxxxx.a.run.app"
```

**デモ動画台本（最終）**

1. ログイン → 相棒「今日はどうする？」
2. 入力（5.2km/32分/🙂）→ 即時で相棒返信（共走描写＋🔥）
3. 履歴（7日）と連続バッジの表示
4. 「明日は20分ゆるジョグ！」ボタンを押す → 次回提案が保存
5. Zenn 記事リンクを表示して締め