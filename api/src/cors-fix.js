const fs = require('fs');
const content = fs.readFileSync('index.ts', 'utf8');
const fixed = content.replace(
  /app\.use\(cors\(\{[\s\S]*?\}\)\);/,
  `app.use(cors({
  origin: true, // 開発環境では全許可
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-user-id', 'x-display-name']
}));`
);
fs.writeFileSync('index.ts', fixed);
console.log('CORS設定を修正しました');
