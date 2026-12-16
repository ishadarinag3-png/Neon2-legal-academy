import 'dotenv/config';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createCheckoutRouter } from './src/server/razorpayCheckout.ts';
import { createStagingRouter, getStagingConfig } from './src/server/stagingAccess.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT ?? 3000);
const isDevelopment = process.env.NODE_ENV === 'development';

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  // Prevent search engine indexing while in private staging / pre-launch preview
  app.use((_req, res, next) => {
    const staging = getStagingConfig();
    if (!staging.allowSearchIndexing) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    }
    next();
  });

  app.get('/robots.txt', (_req, res) => {
    const staging = getStagingConfig();
    res.type('text/plain');
    if (staging.allowSearchIndexing) {
      res.send('User-agent: *\nAllow: /\n');
      return;
    }
    res.send('User-agent: *\nDisallow: /\n');
  });

  // Private staging reviewer access verification routes
  app.use(createStagingRouter());

  // Server-side Razorpay Test Mode checkout & course access routes
  app.use(createCheckoutRouter());

  // Return JSON 404 for unknown API paths
  app.use('/api', (_req, res) => {
    res.status(404).json({ ok: false, message: 'API route not found.' });
  });

  const hmrDisabled =
    process.env.DISABLE_HMR === 'true' || Boolean(process.env.APP_URL);

  if (isDevelopment) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const distIndex = path.join(distDir, 'index.html');

    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(distIndex);
      });
    } else {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: {
          middlewareMode: true,
          hmr: hmrDisabled ? false : true,
          ws: { server: httpServer },
        },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    }
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Legal Academy server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start Legal Academy server:', error);
  process.exit(1);
});
