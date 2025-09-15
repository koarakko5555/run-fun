import { VertexAI } from '@google-cloud/vertexai';
import { Run } from './types';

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
function createRecentRunsSummary(runs: Run[]): string {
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

// Gemini 2.0 を使用してAI応答を生成
export async function generateAIResponse(
  runData: {
    distance: number;
    duration: number;
    mood: '🙂' | '😐' | '🙁';
  },
  recentRuns: Run[],
  streak: number
): Promise<{ reply: string; summary1line: string }> {
  try {
    const recentRunsSummary = createRecentRunsSummary(recentRuns);
    
    const prompt = PROMPT_TEMPLATE
      .replace('{distance}', runData.distance.toString())
      .replace('{duration}', runData.duration.toString())
      .replace('{mood}', runData.mood)
      .replace('{recent_runs_summary}', recentRunsSummary)
      .replace('{streak}', streak.toString());

    const generativeModel = vertexAI.getGenerativeModel({ model });
    
    const result = await generativeModel.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        maxOutputTokens: 200,
        temperature: 0.7,
      },
    });

    const response = result.response;
    const text = response.candidates?.[0]?.content?.parts?.[0]?.text || '';
    
    // 応答を2行に分割
    const lines = text.trim().split('\n');
    const reply = lines[0] || '今日もお疲れ様でした！一緒に走れて楽しかったです 🏃‍♂️';
    const summary1line = lines[1] || `[Summary: 継続${streak}日目、お疲れ様でした！]`;
    
    return { reply, summary1line };
    
  } catch (error) {
    console.error('Gemini API Error:', error);
    
    // フォールバック応答
    const fallbackReply = '今日もお疲れ様でした！一緒に走れて楽しかったです 🏃‍♂️';
    const fallbackSummary = `[Summary: 継続${streak}日目、お疲れ様でした！]`;
    
    return {
      reply: fallbackReply,
      summary1line: fallbackSummary,
    };
  }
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
