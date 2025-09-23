import { VertexAI } from '@google-cloud/vertexai';
import { Run, CheerleaderResponse } from './types';
import { getActiveCheerleaders, generateCheerleaderPrompt } from './cheerleaders';

// Vertex AI インスタンス
const vertexAI = new VertexAI({
  project: process.env.GCP_PROJECT_ID || 'run-fun-hackathon-2025',
  location: 'asia-northeast1',
});

const model = 'gemini-1.5-flash';

// プロンプトテンプレート
const PROMPT_TEMPLATE = `
あなたはランニング相棒のAIフレンズ。口調はフレンドリーで前向き。

必ず「自分も一緒に走っていたように」一人称で描写する。

出力は以下2行のみ：
1. 50〜120字の会話文（絵文字は1つまで）
2. [Summary: 継続n日目、前回比、明日の軽い提案]

考慮材料：
- 今日の記録: {distance}km / {duration}分
- 直近7日要約: {recent_runs_summary}
- 連続日数: {streak}日

禁止：
- 説教/専門用語過多/数字羅列だけの評価
- ネガティブ比較。記録が短い日は努力と継続を肯定する
`;

// 最近のランニング記録の要約を作成
export function createRecentRunsSummary(runs: Run[]): string {
  if (runs.length === 0) return '初回のランニングです！';
  
  const totalDistance = runs.reduce((sum, run) => sum + run.distance, 0);
  const totalDuration = runs.reduce((sum, run) => sum + run.duration, 0);
  const avgPace = totalDuration / totalDistance;
  
  
  return `直近${runs.length}日間: 合計${totalDistance.toFixed(1)}km、平均ペース${avgPace.toFixed(1)}分/km`;
}

// タイムアウト処理用のPromiseラッパー
function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => 
      setTimeout(() => reject(new Error('API_TIMEOUT')), timeoutMs)
    )
  ]);
}

// 単一キャラクターのフォールバック応答を生成
function generateCheerleaderFallbackResponse(
  cheerleaderId: string,
  runData: { distance: number; duration: number },
  streak: number
): { reply: string; summary1line: string } {
  const { distance, duration } = runData;
  
  // キャラクター別のフォールバック応答（多様化）
  const fallbacks: Record<string, { good: string[]; neutral: string[]; bad: string[] }> = {
    miki: {
      good: [
        '今日も一緒に走れて楽しかった！いいペースで走れたね ✨',
        'すごいじゃん！今日も一緒に走れて最高だったよ 🎉',
        'やったね！今日のランニング、一緒に走れて嬉しかった 💪',
        '今日も一緒に走れて楽しかった！いい感じで走れたね ✨'
      ],
      neutral: [
        '今日も一緒に走れて良かった！少しずつでも続けることが大切だよ 🎉',
        '今日も一緒に走れて嬉しかった！継続は力なりだね 💪',
        '今日も一緒に走れて楽しかった！無理しないで続けようね ✨',
        '今日も一緒に走れて良かった！自分のペースで大丈夫だよ 🎉'
      ],
      bad: [
        '今日は調子が悪かったみたいだけど、一緒に走れて嬉しかったよ！明日はもっと楽しく走れるよ 💪',
        '今日は大変だったみたいだけど、一緒に走れて良かった！明日はきっと調子がいいよ ✨',
        '今日は少し疲れていたみたいだけど、一緒に走れて嬉しかった！無理しないでね 🎉',
        '今日は調子が悪かったみたいだけど、最後まで一緒に走れて良かった！明日はもっと楽しく走ろう 💪'
      ]
    },
    takeshi: {
      good: [
        `${distance}km、${duration}分の記録確認。前回と比較して分析中だ`,
        `${distance}kmを${duration}分で完走。データを見る限り順調な成長だ`,
        `記録: ${distance}km/${duration}分。継続的な改善が見られる`,
        `${distance}kmの記録を確認。ペース配分も良好だ`
      ],
      neutral: [
        `データを見る限り、着実に継続できている。${distance}kmは適切な距離だ`,
        `${distance}kmの記録。継続性が最も重要な指標だ`,
        `記録分析: ${distance}km。安定したペースで継続できている`,
        `${distance}kmを記録。データ上、着実な進歩が見られる`
      ],
      bad: [
        `今日は${distance}kmだったが、継続することが最も重要な指標だ`,
        `${distance}kmの記録。短い距離でも継続に意味がある`,
        `記録: ${distance}km。データ上、継続性が重要だ`,
        `${distance}kmだったが、継続こそが成長の鍵だ`
      ]
    },
    saki: {
      good: [
        `お疲れ様！${distance}kmを${duration}分、いいペースで走れたね`,
        `お疲れ様！今日も${distance}km完走。いい感じだよ`,
        `お疲れ様！${distance}kmを${duration}分、順調に走れたね`,
        `お疲れ様！今日の${distance}km、いいペースだったよ`
      ],
      neutral: [
        `お疲れ様！今日も${distance}km完走。継続が一番大切だよ`,
        `お疲れ様！${distance}km走れたね。無理しないで続けよう`,
        `お疲れ様！今日も${distance}km。自分のペースで大丈夫だよ`,
        `お疲れ様！${distance}km完走。継続は力なりだね`
      ],
      bad: [
        `お疲れ様！調子が悪い日もあるけど、${distance}km走れたのは立派だ`,
        `お疲れ様！今日は大変だったけど、${distance}km走れたのは素晴らしい`,
        `お疲れ様！調子が悪い日もあるけど、最後まで走れたのは立派だよ`,
        `お疲れ様！今日は少し疲れていたけど、${distance}km走れたのは偉いよ`
      ]
    },
    yuu: {
      good: [
        '今日も頑張ったね。一緒に走れて嬉しかったよ 😌',
        '今日も頑張ったね。一緒に走れて楽しかったよ 💚',
        '今日も頑張ったね。一緒に走れて幸せだったよ 😌',
        '今日も頑張ったね。一緒に走れて心が温まったよ 💚'
      ],
      neutral: [
        '今日も頑張ったね。無理しないで、自分のペースで大丈夫だよ',
        '今日も頑張ったね。無理しないで、続けることが大切だよ',
        '今日も頑張ったね。無理しないで、自分のペースで続けようね',
        '今日も頑張ったね。無理しないで、継続は力なりだよ'
      ],
      bad: [
        '今日は大変だったね。でも最後まで走れたのは素晴らしいよ 💚',
        '今日は少し疲れていたね。でも一緒に走れて嬉しかったよ 😌',
        '今日は大変だったね。でも最後まで頑張ったのは立派だよ 💚',
        '今日は少し疲れていたね。でも一緒に走れて心が温まったよ 😌'
      ]
    }
  };
  
  const cheerleaderFallbacks = fallbacks[cheerleaderId] || fallbacks.miki;
  let replyArray: string[];
  
  // 距離と時間に基づいて応答を決定
  if (distance < 2) {
    replyArray = cheerleaderFallbacks.bad;
  } else if (distance < 5) {
    replyArray = cheerleaderFallbacks.neutral;
  } else {
    replyArray = cheerleaderFallbacks.good;
  }
  
  // ランダムに応答を選択
  const reply = replyArray[Math.floor(Math.random() * replyArray.length)];
  
  const summary1line = `[Summary: 継続${streak}日目、お疲れ様でした！]`;
  
  return { reply, summary1line };
}

// 単一キャラクターのAI応答を生成
export async function generateSingleCheerleaderResponse(
  cheerleaderId: string,
  runData: {
    distance: number;
    duration: number;
    comment?: string;
  },
  recentRunsSummary: string,
  streak: number
): Promise<{ reply: string; summary1line: string }> {
  try {
    const prompt = generateCheerleaderPrompt(cheerleaderId, runData, recentRunsSummary, streak);
    console.log(`🎭 Generated prompt for ${cheerleaderId}:`, prompt); // デバッグログ追加
    const generativeModel = vertexAI.getGenerativeModel({ model });
    
    // 8秒のタイムアウトを設定
    const result = await withTimeout(
      generativeModel.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          maxOutputTokens: 400, // より長い文章を生成するため400に増加
          temperature: 0.9, // 多様性を向上させるため0.9に設定
        },
      }),
      8000 // 8秒
    );

    const response = result.response;
    const text = response.candidates?.[0]?.content?.parts?.[0]?.text || '';
    console.log(`🤖 Raw AI response for ${cheerleaderId}:`, text); // デバッグログ追加
    
    // 応答を2行に分割
    const lines = text.trim().split('\n');
    let reply = lines[0] || '今日もお疲れ様でした！';
    const summary1line = lines[1] || `[Summary: 継続${streak}日目、お疲れ様でした！]`;
    console.log(`📝 Processed reply for ${cheerleaderId}: "${reply}" (${reply.length}字)`); // デバッグログ追加
    
    // 応答が短すぎる場合（100字未満）は再生成を試行
    if (reply.length < 100) {
      console.warn(`応答が短すぎます (${reply.length}字): ${reply}`);
      try {
        // より長い文章を促すプロンプトで再生成
        const retryPrompt = prompt + '\n\n【重要】上記の応答は短すぎます。必ず100字以上の詳細で豊かな文章で応答してください。';
        const retryResult = await withTimeout(
          generativeModel.generateContent({
            contents: [{ role: 'user', parts: [{ text: retryPrompt }] }],
            generationConfig: {
              maxOutputTokens: 400,
              temperature: 0.9,
            },
          }),
          8000
        );
        
        const retryText = retryResult.response.candidates?.[0]?.content?.parts?.[0]?.text || '';
        console.log(`🔄 Retry AI response for ${cheerleaderId}:`, retryText); // デバッグログ追加
        const retryLines = retryText.trim().split('\n');
        if (retryLines[0] && retryLines[0].length >= 100) {
          reply = retryLines[0];
          console.log(`✅ 再生成成功: ${reply.length}字`);
        } else {
          console.log(`❌ 再生成も短い: ${retryLines[0]?.length || 0}字`);
        }
      } catch (retryError) {
        console.warn('再生成に失敗:', retryError);
      }
    }
    
    return { reply, summary1line };
    
  } catch (error) {
    console.error(`Gemini API Error for ${cheerleaderId}:`, error);
    
    // エラーの種類に応じた処理
    if (error instanceof Error) {
      if (error.message === 'API_TIMEOUT') {
        console.warn(`Gemini API タイムアウト (${cheerleaderId}) - フォールバック応答を使用`);
      } else if (error.message.includes('quota') || error.message.includes('limit')) {
        console.warn(`Gemini API クォータ制限 (${cheerleaderId}) - フォールバック応答を使用`);
      } else if (error.message.includes('permission') || error.message.includes('auth')) {
        console.error(`Gemini API 認証エラー (${cheerleaderId}) - 設定を確認してください`);
      }
    }
    
    // フォールバック応答を返す
    return generateCheerleaderFallbackResponse(cheerleaderId, runData, streak);
  }
}

// 応援団全員からの応答を生成（並列処理）
export async function generateCheerleaderResponses(
  runData: {
    distance: number;
    duration: number;
    comment?: string;
  },
  recentRuns: Run[],
  streak: number
): Promise<CheerleaderResponse[]> {
  const recentRunsSummary = createRecentRunsSummary(recentRuns);
  const activeCheerleaders = getActiveCheerleaders();
  
  // 全キャラクターの応答を並列で生成
  const responsePromises = activeCheerleaders.map(async (cheerleader) => {
    const { reply, summary1line } = await generateSingleCheerleaderResponse(
      cheerleader.id,
      runData,
      recentRunsSummary,
      streak
    );
    
    return {
      id: cheerleader.id,
      name: cheerleader.name,
      personality: cheerleader.personality,
      avatar: cheerleader.avatar,
      color: cheerleader.color,
      reply,
      summary1line
    };
  });
  
  const responses = await Promise.all(responsePromises);
  return responses;
}

// 次の提案を生成
export function generateNextSuggestion(
  runData: {
    distance: number;
    duration: number;
  },
  streak: number
): string {
  const { distance, duration } = runData;
  
  if (distance < 2) {
    return '明日は20分のゆるジョグはいかがですか？';
  } else if (distance < 5) {
    return '明日は30分のランニングを提案します！';
  } else {
    return '明日は少し長めの45分ランニングに挑戦してみませんか？';
  }
}
