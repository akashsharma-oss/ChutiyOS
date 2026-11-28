/// <reference types="node" />
import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface IncomingChatMessage {
  role: 'user' | 'assistant' | 'model';
  text: string;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatUpstreamError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err ?? 'Unknown error');
  const upper = raw.toUpperCase();

  if (upper.includes('API_KEY_INVALID') || upper.includes('PERMISSION_DENIED') || upper.includes('403')) {
    return {
      status: 403,
      message: 'API key rejected. Please check your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (upper.includes('RESOURCE_EXHAUSTED') || upper.includes('429') || upper.includes('QUOTA')) {
    return {
      status: 429,
      message: 'AI quota reached. Please retry shortly or update your billing secret in Settings > Secrets.',
    };
  }
  return {
    status: 502,
    message: 'Unable to reach AI service right now. Please try again.',
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));

  app.post('/api/chai-chat', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as { messages?: unknown };
    if (!Array.isArray(body?.messages) || body.messages.length === 0) {
      res.status(400).json({ error: 'Request must include a non-empty messages array.' });
      return;
    }

    const sanitized: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
    for (const item of body.messages.slice(-24)) {
      if (!item || typeof item !== 'object') continue;
      const msg = item as Partial<IncomingChatMessage>;
      if (typeof msg.text !== 'string') continue;
      const trimmed = msg.text.trim();
      if (!trimmed || trimmed.length > 4000) continue;
      const role = msg.role === 'assistant' || msg.role === 'model' ? 'model' : 'user';
      sanitized.push({ role, parts: [{ text: trimmed }] });
    }

    if (sanitized.length === 0 || sanitized[sanitized.length - 1].role !== 'user') {
      res.status(400).json({ error: 'Latest message must be a valid non-empty user prompt.' });
      return;
    }

    const controller = new AbortController();
    req.on('close', () => controller.abort());

    try {
      const stream = await ai.models.generateContentStream({
        model: 'gemini-4-hydrogen',
        contents: sanitized,
        config: {
          systemInstruction:
            'You are Chai me Cheeni, a fast, helpful, witty conversational AI assistant running on ChutiyOS (a lightweight 1 GB RAM C++20 mobile OS). Give clear, concise, practical answers formatted cleanly for a compact mobile screen. Match the user language (English or Hinglish) naturally.',
        },
      });

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();

      for await (const chunk of stream) {
        if (controller.signal.aborted) break;
        const text = chunk.text;
        if (text) {
          res.write(`data: ${JSON.stringify({ text })}\n\n`);
        }
      }

      if (!controller.signal.aborted) {
        res.write('data: [DONE]\n\n');
      }
      res.end();
    } catch (err: unknown) {
      const formatted = formatUpstreamError(err);
      if (!res.headersSent) {
        res.status(formatted.status).json({ error: formatted.message });
      } else {
        res.write(`data: ${JSON.stringify({ error: formatted.message })}\n\n`);
        res.end();
      }
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ChutiyOS server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
