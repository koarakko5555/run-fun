import { VertexAI } from '@google-cloud/vertexai';
import { Run, CheerleaderResponse } from './types';
import { getActiveCheerleaders, generateCheerleaderPrompt } from './cheerleaders';

// Vertex AI インスタンス
const vertexAI = new VertexAI({
  project: process.env.GCP_PROJECT_ID || 'run-fun-hackathon-2025',
  location: 'asia-northeast1',
});

const model = 'gemini-2.0-flash-exp';

// プロンプトテンプレート
const PROMPT_TEMPLATE = `
あなたはランニング相棒のAIフレンズ。口調はフレンドリーで前向き。

必ず「自分も一緒に走っていたように」一人称で描写する。

出力は以下2行のみ：
1. 50〜120字の会話文（絵文字は1つまで）
2. [Summary: 継続n日目、前回比、明日の軽い提案]

考慮材料：
- 今日の記録: {distance}km / {duration}分 / 気分:{mood}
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
  
  const moodCounts = runs.reduce((counts, run) => {
    counts[run.mood] = (counts[run.mood] || 0) + 1;
    return counts;
  }, {} as Record<string, number>);
  
  const dominantMood = Object.entries(moodCounts).reduce((a, b) => 
    moodCounts[a[0]] > moodCounts[b[0]] ? a : b
  )[0];
  
  return `直近${runs.length}日間: 合計${totalDistance.toFixed(1)}km、平均ペース${avgPace.toFixed(1)}分/km、気分は${dominantMood}が多め`;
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
  runData: { distance: number; duration: number; mood: string },
  streak: number
): { reply: string; summary1line: string } {
  const { distance, duration, mood } = runData;
  
  // キャラクター別のフォールバック応答
  const fallbacks: Record<string, { good: string; neutral: string; bad: string }> = {
    miki: {
      good: '今日も一緒に走れて楽しかった！いいペースで走れたね ✨',
      neutral: '今日も一緒に走れて良かった！少しずつでも続けることが大切だよ 🎉',
      bad: '今日は調子が悪かったみたいだけど、一緒に走れて嬉しかったよ！明日はもっと楽しく走れるよ 💪'
    },
    takeshi: {
      good: `${distance}km、${duration}分の記録確認。前回と比較して分析中だ`,
      neutral: `データを見る限り、着実に継続できている。${distance}kmは適切な距離だ`,
      bad: `今日は${distance}kmだったが、継続することが最も重要な指標だ`
    },
    saki: {
      good: `お疲れ様！${distance}kmを${duration}分、いいペースで走れたね`,
      neutral: `お疲れ様！今日も${distance}km完走。継続が一番大切だよ`,
      bad: `お疲れ様！調子が悪い日もあるけど、${distance}km走れたのは立派だ`
    },
    yuu: {
      good: '今日も頑張ったね。一緒に走れて嬉しかったよ 😌',
      neutral: '今日も頑張ったね。無理しないで、自分のペースで大丈夫だよ',
      bad: '今日は大変だったね。でも最後まで走れたのは素晴らしいよ 💚'
    }
  };
  
  const cheerleaderFallbacks = fallbacks[cheerleaderId] || fallbacks.miki;
  let reply: string;
  
  if (mood === '🙁') {
    reply = cheerleaderFallbacks.bad;
  } else if (mood === '😐') {
    reply = cheerleaderFallbacks.neutral;
  } else {
    reply = cheerleaderFallbacks.good;
  }
  
  const summary1line = `[Summary: 継続${streak}日目、お疲れ様でした！]`;
  
  return { reply, summary1line };
}

// 単一キャラクターのAI応答を生成
export async function generateSingleCheerleaderResponse(
  cheerleaderId: string,
  runData: {
    distance: number;
    duration: number;
    mood: '🙂' | '😐' | '🙁';
  },
  recentRunsSummary: string,
  streak: number
): Promise<{ reply: string; summary1line: string }> {
  try {
    const prompt = generateCheerleaderPrompt(cheerleaderId, runData, recentRunsSummary, streak);
    const generativeModel = vertexAI.getGenerativeModel({ model });
    
    // 8秒のタイムアウトを設定
    const result = await withTimeout(
      generativeModel.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          maxOutputTokens: 200,
          temperature: 0.7,
        },
      }),
      8000 // 8秒
    );

    const response = result.response;
    const text = response.candidates?.[0]?.content?.parts?.[0]?.text || '';
    
    // 応答を2行に分割
    const lines = text.trim().split('\n');
    const reply = lines[0] || '今日もお疲れ様でした！';
    const summary1line = lines[1] || `[Summary: 継続${streak}日目、お疲れ様でした！]`;
    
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
    mood: '🙂' | '😐' | '🙁';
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
    mood: '🙂' | '😐' | '🙁';
  },
  streak: number
): string {
  const { distance, duration, mood } = runData;
  
  if (mood === '🙁' || distance < 2) {
    return '明日は20分のゆるジョグはいかがですか？';
  } else if (mood === '😐' || distance < 5) {
    return '明日は30分のランニングを提案します！';
  } else {
    return '明日は少し長めの45分ランニングに挑戦してみませんか？';
  }
}
