import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Basic security headers for SPA hosting
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Lightweight health endpoint; all application data is stored in Firebase Firestore
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, database: 'firebase-firestore' });
  });

  // Return explicit 410 for any legacy local SQLite API paths
  app.all('/api/*', (_req, res) => {
    res.status(410).json({
      error:
        'Endpoint lokal lama sudah dinonaktifkan. Seluruh data kini tersinkronisasi melalui Firebase Firestore.',
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SIPETA SMANSA server berjalan di http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Gagal menjalankan server SIPETA SMANSA:', err);
  process.exit(1);
});
