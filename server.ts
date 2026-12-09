import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_MOTION_PROMPT = `Create a crisp, clean 2D/2.5D architectural motion-graphics explainer video (15 seconds, silent with NO music and NO background soundtrack, and STRICTLY NO human faces or full human characters — only top-down and low-angle shoe/footstep silhouettes).
Visual palette: deep Madinah emerald (#0E3B33), warm sandstone (#F6F5F1), glowing mint green (#22C55E), and warm bronze (#C78A5B).
Scene flow across 15 seconds:
0-3s: Minimalist stone walkway at night with 3.77M visitor footsteps passing silently without lighting, showing wasted kinetic energy.
3-6s: Clean architectural cross-section of a smart piezoelectric floor tile (3 layers: top stone tile, internal spring & piezoelectric discs, bottom energy collection & protection unit). A shoe sole silhouette steps down gently, compressing the tile and sending bright mint-green energy pulses to illuminate nearby LED path bollards.
6-9s: Perspective view of a smart illuminated walkway flanked by sleek green planter units absorbing CO2 particles and emitting clean cool air waves.
9-12s: Minimalist smartphone UI graphic showing rising green bars, 8,420 steps, 36 Wh clean energy, and +240 Green Points.
12-15s: Wide stylized architectural silhouette of Quba Boulevard connecting Al-Masjid An-Nabawi and Quba Mosque with Mount Uhud on the horizon, linked by a glowing emerald smart walkway, ending cleanly on the GreenSteps geometric logo.`;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.use('/videos', express.static(path.resolve(__dirname, 'public/videos')));
  app.use('/figma', express.static(path.resolve(__dirname, 'public/figma')));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/download-video/:ratio', (req, res) => {
    const isPortrait = req.params.ratio === '9x16' || req.params.ratio === '9:16';
    const filename = isPortrait ? 'greensteps-15s-9x16.mp4' : 'greensteps-15s-16x9.mp4';
    const filePath = path.resolve(__dirname, 'public/videos', filename);
    res.download(filePath, filename, (err) => {
      if (err && !res.headersSent) {
        res.status(404).json({ error: 'ملف الفيديو غير موجود حالياً.' });
      }
    });
  });

  app.post('/api/generate-video', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(400).json({
        error: 'مفتاح GEMINI_API_KEY غير مضبوط على الخادم. يرجى إعداده في لوحة الأسرار (Settings > Secrets).',
      });
      return;
    }

    const body = req.body as { aspectRatio?: string; customPrompt?: string };
    const aspectRatio = body?.aspectRatio === '9:16' ? '9:16' : '16:9';
    const userInstructions =
      typeof body?.customPrompt === 'string' && body.customPrompt.trim().length > 0
        ? `${DEFAULT_MOTION_PROMPT}\n\nAdditional visual focus requested: ${body.customPrompt.trim()}`
        : DEFAULT_MOTION_PROMPT;

    try {
      const ai = new GoogleGenAI({ apiKey });

      const interaction = await ai.interactions.create(
        {
          model: 'gemini-omni-1.2-flash',
          input: userInstructions,
          background: false,
          store: false,
          stream: false,
          response_format: {
            type: 'video',
            aspect_ratio: aspectRatio,
            duration: '15s',
            resolution: '720p',
          },
        },
        { timeout: 300000 }
      );

      const videoPart = interaction.output_video;
      if (!videoPart) {
        res.status(502).json({
          error: 'لم يُرجع النموذج مخرج فيديو مكتمل. حاول مرة أخرى بعد التحقق من إعدادات الفوترة للمفتاح.',
        });
        return;
      }

      const mimeType = videoPart.mime_type || 'video/mp4';
      if (videoPart.data) {
        res.json({
          mimeType,
          dataUrl: `data:${mimeType};base64,${videoPart.data}`,
          aspectRatio,
        });
        return;
      }

      if (videoPart.uri) {
        res.json({
          mimeType,
          uri: videoPart.uri,
          aspectRatio,
        });
        return;
      }

      res.status(502).json({
        error: 'تم استلام استجابة بدون بيانات فيديو صالحة.',
      });
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string; code?: string };
      const status = typeof errObj?.status === 'number' && errObj.status >= 400 ? errObj.status : 500;
      const rawMessage = errObj?.message || 'حدث خطأ غير متوقع أثناء الاتصال بخدمة توليد الفيديو.';

      let friendlyArabic = rawMessage;
      if (status === 403 || status === 401 || rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('API_KEY')) {
        friendlyArabic =
          'يتطلب نموذج توليد الفيديو (gemini-omni-1.2-flash) مفتاح API مدفوعاً ومفعّلاً للفوترة في Settings > Secrets. يمكنك استخدام مشغّل الموشن جرافيك التفاعلي أعلاه وتصدير الفيديو مباشرة دون الحاجة لمفتاح مدفوع.';
      } else if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
        friendlyArabic =
          'تم تجاوز حصة الطلبات أو يتطلب النموذج حساباً مدفوعاً لتوليد الفيديو عبر Omni Flash.';
      }

      res.status(status).json({
        error: friendlyArabic,
        details: rawMessage,
      });
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    process.env.DISABLE_HMR = 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });

    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) { return url; }
export class ErrorOverlay extends HTMLElement {}
`);
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`GreenSteps Studio running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
