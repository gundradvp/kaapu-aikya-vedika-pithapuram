const fs = require('fs');
const path = require('path');
const https = require('https');

const REPO = 'gundradvp/kaapu-aikya-vedika-pithapuram';
const BRANCH = 'main';

const filesToSync = [
  'sync.cjs',
  'index.html',
  'package.json',
  'postcss.config.js',
  'tailwind.config.js',
  'tsconfig.json',
  'tsconfig.app.json',
  'tsconfig.node.json',
  'vite.config.ts',
  'src/main.tsx',
  'src/index.css',
  'src/App.tsx',
  'src/components/DonorList.tsx',
  'src/components/KpiCard.tsx',
  'src/data/donationsData.ts',
  'src/utils/format.ts',
  'src/utils/teluguSearch.ts',
];

function fetchWithHttps(url, maxRedirects = 5) {
  return new Promise((resolve, reject) => {
    if (maxRedirects < 0) return reject(new Error('Too many redirects'));
    const req = https.get(
      url,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Bolt-Sync/1.0)',
          Accept: '*/*',
        },
      },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          return fetchWithHttps(res.headers.location, maxRedirects - 1).then(resolve).catch(reject);
        }
        if (res.statusCode !== 200) {
          return reject(new Error(`HTTP ${res.statusCode}`));
        }
        let data = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => resolve(data));
      }
    );
    req.on('error', reject);
    req.setTimeout(15000, () => {
      req.destroy();
      reject(new Error('Timeout'));
    });
  });
}

async function syncFile(file, index, total) {
  const ts = Date.now();
  const rawUrl = `https://raw.githubusercontent.com/${REPO}/${BRANCH}/${file}?t=${ts}`;
  const cdnUrl = `https://cdn.jsdelivr.net/gh/${REPO}@${BRANCH}/${file}`;

  let content = null;
  try {
    content = await fetchWithHttps(rawUrl);
  } catch {
    try {
      content = await fetchWithHttps(cdnUrl);
    } catch {}
  }

  if (content === null) {
    console.error(`❌ [${index}/${total}] Failed to fetch: ${file}`);
    return false;
  }

  const dir = path.dirname(file);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  fs.writeFileSync(file, content, 'utf8');
  console.log(`✅ [${index}/${total}] Updated ${file}`);
  return true;
}

async function run() {
  console.log(`🚀 Starting sync of Kaapu Aikya Vedika (Pithapuram) into Bolt...`);
  let successCount = 0;
  for (let i = 0; i < filesToSync.length; i++) {
    const ok = await syncFile(filesToSync[i], i + 1, filesToSync.length);
    if (ok) successCount++;
  }
  console.log(`\n🎉 DONE! ${successCount}/${filesToSync.length} files successfully updated inside Bolt!`);
  console.log(`👉 Run 'npm install && npm run dev' to start/restart your preview.`);
}

run();
