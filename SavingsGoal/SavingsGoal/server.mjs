import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', true);

const port = Number(process.env.PORT) || 3000;
const distDir = path.join(__dirname, 'dist');
const indexHtmlPath = path.join(distDir, 'index.html');

app.use(express.static(distDir, { index: false }));

app.use((req, res) => {
  const configuredOrigin = (
    process.env.APP_URL ||
    process.env.RENDER_EXTERNAL_URL ||
    ''
  ).replace(/\/+$/, '');
  const host = req.get('host');
  const proto = req.protocol === 'https' || req.get('x-forwarded-proto') === 'https' ? 'https' : req.protocol;
  const origin = configuredOrigin || (host ? `${proto}://${host}` : '');

  if (!fs.existsSync(indexHtmlPath)) {
    res.status(404).send('Build output not found.');
    return;
  }

  let html = fs.readFileSync(indexHtmlPath, 'utf8');
  if (origin) {
    html = html.replaceAll(
      'content="/src/assets/images/',
      `content="${origin}/src/assets/images/`
    );
    html = html.replace(
      '</head>',
      `  <meta property="og:url" content="${origin}/" />\n  </head>`
    );
  }
  res.type('html').send(html);
});

app.listen(port, '0.0.0.0', () => {
  console.log(`SaveBit listening on port ${port}`);
});
