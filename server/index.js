import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import apiRouter from './routes.js';
import { startEscalationWatcher } from './escalation.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// API routes
app.use('/api', apiRouter);

// Serve static frontend in production or if dist exists
const clientDist = path.join(__dirname, '..', 'dist');
app.use(express.static(clientDist));

// SPA fallback for non-API routes
app.use((req, res, next) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ error: 'API endpoint not found' });
  }
  const indexHtml = path.join(clientDist, 'index.html');
  res.sendFile(indexHtml, (err) => {
    if (err) {
      res.status(200).send(`
        <!DOCTYPE html>
        <html>
          <head><title>SafeGuard API Running</title></head>
          <body style="font-family: sans-serif; background: #0f172a; color: #f8fafc; padding: 40px; text-align: center;">
            <h1 style="color: #10b981;">🛡️ Rakshak Backend API is Live</h1>
            <p>Port: ${PORT}</p>
          </body>
        </html>
      `);
    }
  });
});

app.listen(PORT, () => {
  console.log(`🛡️ Rakshak Server running on http://localhost:${PORT}`);
  // Start background watcher for check-in expiration auto-escalation
  startEscalationWatcher(`http://localhost:${PORT}`);
});
