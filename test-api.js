#!/usr/bin/env node

// API テストスクリプト - 3ケーステスト実行
// 使用方法: node test-api.js [API_BASE_URL]

const https = require('https');
const http = require('http');

// 色付きログ関数
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

function log(color, message) {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

// HTTP リクエスト関数
function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const isHttps = url.startsWith('https://');
    const client = isHttps ? https : http;
    
    const requestOptions = {
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': 'test-user',
        'x-display-name': 'Test User',
        ...options.headers
      },
      timeout: 10000 // 10秒タイムアウト
    };

    const req = client.request(url, requestOptions, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            data: jsonData
          });
        } catch (error) {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            data: data
          });
        }
      });
    });

    req.on('error', reject);
    req.on('timeout', () => reject(new Error('Request timeout')));
    
    if (options.body) {
      req.write(JSON.stringify(options.body));
    }
    
    req.end();
  });
}

// テストケース定義
const testCases = [
  {
    name: '短距離テスト（1km/10分/🙁）',
    data: { distance: 1, duration: 10, mood: '🙁' },
    expected: {
      hasReply: true,
      hasSummary: true,
      hasStreak: true,
      hasNextSuggestion: true
    }
  },
  {
    name: '通常テスト（5km/30分/🙂）',
    data: { distance: 5, duration: 30, mood: '🙂' },
    expected: {
      hasReply: true,
      hasSummary: true,
      hasStreak: true,
      hasNextSuggestion: true
    }
  },
  {
    name: '不調テスト（2km/20分/😐）',
    data: { distance: 2, duration: 20, mood: '😐' },
    expected: {
      hasReply: true,
      hasSummary: true,
      hasStreak: true,
      hasNextSuggestion: true
    }
  }
];

// テスト実行関数
async function runTest(testCase, apiBaseUrl) {
  log('cyan', `\n🧪 ${testCase.name} 実行中...`);
  
  try {
    const response = await makeRequest(`${apiBaseUrl}/api/run`, {
      method: 'POST',
      body: testCase.data
    });

    log('blue', `📊 レスポンス: ${response.statusCode}`);
    
    if (response.statusCode === 200) {
      const { reply, summary1line, streak, nextSuggestion } = response.data;
      
      // 期待値チェック
      const checks = {
        hasReply: !!reply && reply.length > 0,
        hasSummary: !!summary1line && summary1line.length > 0,
        hasStreak: typeof streak === 'number' && streak >= 0,
        hasNextSuggestion: !!nextSuggestion && nextSuggestion.length > 0
      };
      
      const allPassed = Object.entries(checks).every(([key, passed]) => {
        const expected = testCase.expected[key];
        return expected ? passed : true;
      });
      
      if (allPassed) {
        log('green', '✅ テスト成功');
        log('blue', `   AI応答: ${reply}`);
        log('blue', `   サマリ: ${summary1line}`);
        log('blue', `   連続日数: ${streak}日`);
        log('blue', `   次回提案: ${nextSuggestion}`);
        return true;
      } else {
        log('red', '❌ テスト失敗 - 期待値と一致しません');
        Object.entries(checks).forEach(([key, passed]) => {
          const status = passed ? '✅' : '❌';
          log('yellow', `   ${status} ${key}: ${passed}`);
        });
        return false;
      }
    } else {
      log('red', `❌ HTTP エラー: ${response.statusCode}`);
      log('red', `   エラーメッセージ: ${response.data.message || 'Unknown error'}`);
      return false;
    }
  } catch (error) {
    log('red', `❌ リクエストエラー: ${error.message}`);
    return false;
  }
}

// ヘルスチェック関数
async function healthCheck(apiBaseUrl) {
  log('cyan', '\n🏥 ヘルスチェック実行中...');
  
  try {
    const response = await makeRequest(`${apiBaseUrl}/healthz`);
    
    if (response.statusCode === 200) {
      log('green', '✅ ヘルスチェック成功');
      log('blue', `   ステータス: ${response.data.status}`);
      log('blue', `   メッセージ: ${response.data.message}`);
      return true;
    } else {
      log('red', `❌ ヘルスチェック失敗: ${response.statusCode}`);
      return false;
    }
  } catch (error) {
    log('red', `❌ ヘルスチェックエラー: ${error.message}`);
    return false;
  }
}

// フィードテスト関数
async function feedTest(apiBaseUrl) {
  log('cyan', '\n📰 フィードテスト実行中...');
  
  try {
    const response = await makeRequest(`${apiBaseUrl}/api/feed`);
    
    if (response.statusCode === 200) {
      const { recentRuns, recentConversations, streak } = response.data;
      
      log('green', '✅ フィードテスト成功');
      log('blue', `   最近のランニング記録: ${recentRuns.length}件`);
      log('blue', `   最近の会話: ${recentConversations.length}件`);
      log('blue', `   連続日数: ${streak}日`);
      return true;
    } else {
      log('red', `❌ フィードテスト失敗: ${response.statusCode}`);
      return false;
    }
  } catch (error) {
    log('red', `❌ フィードテストエラー: ${error.message}`);
    return false;
  }
}

// メイン実行関数
async function main() {
  const apiBaseUrl = process.argv[2] || 'http://localhost:3001';
  
  log('magenta', '🚀 API テスト開始');
  log('blue', `📍 API URL: ${apiBaseUrl}`);
  
  // ヘルスチェック
  const healthOk = await healthCheck(apiBaseUrl);
  if (!healthOk) {
    log('red', '❌ ヘルスチェックに失敗したため、テストを中止します');
    process.exit(1);
  }
  
  // フィードテスト
  await feedTest(apiBaseUrl);
  
  // 3ケーステスト実行
  let passedTests = 0;
  let totalTests = testCases.length;
  
  for (const testCase of testCases) {
    const passed = await runTest(testCase, apiBaseUrl);
    if (passed) passedTests++;
    
    // テスト間隔（1秒）
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  // 結果サマリ
  log('magenta', '\n📊 テスト結果サマリ');
  log('blue', `   実行テスト数: ${totalTests}`);
  log('green', `   成功: ${passedTests}`);
  log('red', `   失敗: ${totalTests - passedTests}`);
  
  if (passedTests === totalTests) {
    log('green', '🎉 すべてのテストが成功しました！');
    process.exit(0);
  } else {
    log('red', '❌ 一部のテストが失敗しました');
    process.exit(1);
  }
}

// エラーハンドリング
process.on('unhandledRejection', (error) => {
  log('red', `❌ 未処理のエラー: ${error.message}`);
  process.exit(1);
});

// 実行
main().catch(error => {
  log('red', `❌ 実行エラー: ${error.message}`);
  process.exit(1);
});
