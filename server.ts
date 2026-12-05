import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import {
  parseServerExif,
  type ServerExifMetadata,
} from './server/modules/exifForensics.ts';
import {
  extractClaimsFromCaptionOnly,
  extractVisionAndClaims,
} from './server/modules/nlpClaimExtractor.ts';
import {
  isSafeHttpUrl,
  retrieveRealTimeEvidence,
  retrieveTargetedNewsAndFactChecks,
} from './server/modules/webEvidenceRetriever.ts';
import { synthesizeGroundedVerdict } from './server/modules/verdictEngine.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';
const FALLBACK_MODEL_NAME = 'gemini-3.1-flash-lite';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add a valid Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isRetryableError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return (
    raw.includes('503') ||
    raw.includes('UNAVAILABLE') ||
    raw.includes('429') ||
    raw.includes('RESOURCE_EXHAUSTED') ||
    raw.includes('overloaded') ||
    raw.includes('high demand')
  );
}

function shouldFallbackModel(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return (
    isRetryableError(err) ||
    raw.includes('404') ||
    raw.includes('NOT_FOUND') ||
    raw.includes('not found')
  );
}

async function callWithRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts && isRetryableError(err)) {
        const delayMs = 1200 * Math.pow(2, attempt - 1);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

async function callWithModelFallback<T>(
  fn: (modelName: string) => Promise<T>
): Promise<T> {
  try {
    return await callWithRetry(() => fn(MODEL_NAME), 2);
  } catch (primaryErr) {
    if (shouldFallbackModel(primaryErr)) {
      return await callWithRetry(() => fn(FALLBACK_MODEL_NAME), 2);
    }
    throw primaryErr;
  }
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message:
        'Gemini API key was rejected (403/invalid). Please check your API key in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'API rate limit reached temporarily. Please wait a few seconds and try again, or select a billing-enabled key in Settings > Secrets.',
    };
  }
  if (raw.includes('503') || raw.includes('UNAVAILABLE') || raw.includes('high demand')) {
    return {
      status: 503,
      message:
        'The AI verification model is experiencing temporary high demand. Please click Verify Now again in a few seconds.',
    };
  }
  if (raw.includes('GEMINI_API_KEY is not configured')) {
    return { status: 500, message: raw };
  }
  return {
    status: 500,
    message: `Verification could not be completed: ${raw}`,
  };
}

interface VerifyRequestBody {
  imageBase64?: string;
  mimeType?: string;
  imageName?: string;
  caption?: string;
  sourceUrl?: string;
  exif?: Partial<ServerExifMetadata>;
  elaSummary?: {
    meanError: number;
    peakError: number;
    uniformityScore: number;
    assessment: string;
  };
}

function validateVerifyInput(body: VerifyRequestBody): { error?: string } {
  if (!body || typeof body !== 'object') {
    return { error: 'Invalid request payload.' };
  }
  if (typeof body.imageBase64 !== 'string' || !body.imageBase64.trim()) {
    return { error: 'An uploaded or selected image is required.' };
  }
  if (typeof body.caption !== 'string' || !body.caption.trim()) {
    return { error: 'A caption or claim is required for verification.' };
  }
  if (body.caption.trim().length > 3000) {
    return { error: 'Caption must be 3,000 characters or fewer.' };
  }
  if (body.sourceUrl && body.sourceUrl.trim() && !isSafeHttpUrl(body.sourceUrl.trim())) {
    return { error: 'Source URL must begin with http:// or https://.' };
  }
  return {};
}

async function runFullVerificationPipeline(
  body: VerifyRequestBody,
  onStage?: (id: 'exif' | 'vision' | 'nlp' | 'web' | 'synthesis', status: 'running' | 'completed' | 'error', detail?: string) => void
) {
  const startTime = Date.now();
  const ai = getAiClient();
  const safeMime =
    typeof body.mimeType === 'string' && body.mimeType.startsWith('image/')
      ? body.mimeType
      : 'image/jpeg';
  const cleanedBase64 = (body.imageBase64 ?? '').includes(',')
    ? (body.imageBase64 ?? '').split(',')[1]
    : (body.imageBase64 ?? '');
  const cleanCaption = (body.caption ?? '').trim();
  const cleanSourceUrl = body.sourceUrl?.trim() || undefined;
  const cleanImageName = (body.imageName ?? 'submitted-image.jpg').slice(0, 160);

  // Stage 1: EXIF Metadata & GPS Reverse Geolocation
  onStage?.(
    'exif',
    'running',
    'Extracting EXIF camera headers, capture dates, editing tags, and reverse-geocoding GPS coordinates'
  );
  const mergedExif = await parseServerExif(
    cleanedBase64,
    safeMime,
    cleanImageName,
    body.exif
  );
  const exifDetail = mergedExif.hasExif
    ? `Extracted EXIF (${mergedExif.make || 'Camera'} ${mergedExif.model || ''}${
        mergedExif.gpsLocationLabel ? ` · GPS: ${mergedExif.gpsLocationLabel}` : ''
      })`.trim()
    : 'No embedded EXIF tags found; flagged metadata absence for cross-modal check';
  onStage?.('exif', 'completed', exifDetail);

  // Stage 2 & 3: Dedicated Vision/OCR + NLP Claim & Entity Extraction (before searching the web)
  onStage?.(
    'vision',
    'running',
    'Identifying objects, landmarks, OCR signage, manipulation indicators, and reverse-search cues'
  );
  onStage?.(
    'nlp',
    'running',
    'Extracting atomic claims, named entities, claimed location/timeframe, and neutral web queries'
  );

  const extraction = await callWithModelFallback((activeModel) =>
    extractVisionAndClaims({
      ai,
      modelName: activeModel,
      imageBase64: cleanedBase64,
      mimeType: safeMime,
      caption: cleanCaption,
      exifSummary: mergedExif as unknown as Record<string, unknown>,
      elaSummary: body.elaSummary,
    })
  );

  onStage?.(
    'vision',
    'completed',
    `Extracted ${extraction.vision.ocrText.length} OCR snippet${
      extraction.vision.ocrText.length === 1 ? '' : 's'
    }, ${extraction.vision.detectedLandmarks.length} landmark clue${
      extraction.vision.detectedLandmarks.length === 1 ? '' : 's'
    }, and ${extraction.vision.detectedObjects.length} objects`
  );
  onStage?.(
    'nlp',
    'completed',
    `Extracted ${extraction.nlp.extractedClaims.length} atomic claim${
      extraction.nlp.extractedClaims.length === 1 ? '' : 's'
    } and ${extraction.nlp.namedEntities.length} named entities`
  );

  // Stage 4: Real-Time External Evidence Retrieval (PIB India, Gov.in, Factly, Alt News, Reuters, AP, BBC, DuckDuckGo)
  onStage?.(
    'web',
    'running',
    'Searching live web, PIB India, government portals, Factly, Alt News, Reuters, AP News & BBC'
  );

  const visualCluesSummary = [
    `Scene: ${extraction.vision.sceneSummary}`,
    extraction.vision.ocrText.length > 0
      ? `OCR text: ${extraction.vision.ocrText.join(' | ')}`
      : 'OCR text: None',
    extraction.vision.detectedLandmarks.length > 0
      ? `Landmarks: ${extraction.vision.detectedLandmarks.join(', ')}`
      : '',
    extraction.vision.geographicClues.length > 0
      ? `Geographic clues: ${extraction.vision.geographicClues.join(', ')}`
      : '',
    mergedExif.gpsLocationLabel ? `EXIF GPS Location: ${mergedExif.gpsLocationLabel}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const retrieval = await retrieveRealTimeEvidence({
    ai,
    modelName: MODEL_NAME,
    fallbackModelName: FALLBACK_MODEL_NAME,
    caption: cleanCaption,
    extractedClaims: extraction.nlp.extractedClaims,
    factCheckQueries: extraction.nlp.factCheckQueries,
    officialSourceQueries: extraction.nlp.officialSourceQueries,
    visualCluesSummary,
    sourceUrl: cleanSourceUrl,
    retryFn: callWithRetry,
  });

  onStage?.(
    'web',
    'completed',
    retrieval.evidenceItems.length > 0
      ? `Retrieved ${retrieval.evidenceItems.length} live source${
          retrieval.evidenceItems.length === 1 ? '' : 's'
        } (${retrieval.retrievalMeta.credibleSourceCount} official/fact-check/wire)`
      : 'Live search completed with no matching external articles — applying strict uncertainty rubric'
  );

  // Stage 5: Evidence-Grounded Multimodal Reasoning & Verdict Classification
  onStage?.(
    'synthesis',
    'running',
    'Comparing claims against retrieved external citations, metadata, and visual clues across 5 discrepancy axes'
  );

  const report = await callWithModelFallback((activeModel) =>
    synthesizeGroundedVerdict({
      ai,
      modelName: activeModel,
      imageBase64: cleanedBase64,
      mimeType: safeMime,
      imageName: cleanImageName,
      caption: cleanCaption,
      sourceUrl: cleanSourceUrl,
      exif: mergedExif,
      elaSummary: body.elaSummary,
      extraction,
      retrieval,
      processingStartMs: startTime,
      retryFn: (fn) => fn(),
    })
  );

  onStage?.(
    'synthesis',
    'completed',
    `Verdict finalized: ${report.verdict} (${report.confidenceScore}% confidence · ${report.webSources.length} citations)`
  );

  return report;
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  // Module Health & Architecture Metadata
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'Veritas Lens Multimodal Fact-Verification API',
      model: MODEL_NAME,
      modules: [
        'exif-geolocation-forensics',
        'vision-ocr-reverse-search',
        'nlp-claim-entity-extraction',
        'realtime-web-evidence-retrieval',
        'multimodal-verdict-reasoning',
      ],
      trustedSourceFeeds: [
        'PIB India (pib.gov.in)',
        'PIB Fact Check',
        'Government of India (.gov.in / .nic.in)',
        'Alt News',
        'Factly',
        'BOOM Live',
        'Reuters',
        'AP News',
        'BBC',
        'DuckDuckGo Reference',
      ],
      endpoints: [
        'GET /api/health',
        'POST /api/verify (SSE streaming pipeline)',
        'POST /api/verify/json (synchronous JSON report)',
        'POST /api/analyze/exif (EXIF + GPS reverse geocoding)',
        'POST /api/analyze/nlp (NLP claim & entity extraction)',
        'POST /api/search/evidence (real-time credible article search)',
      ],
    });
  });

  // Standalone Module API 1: EXIF & GPS Reverse Geolocation
  app.post('/api/analyze/exif', async (req, res) => {
    try {
      const { imageBase64, mimeType, imageName, exif } = (req.body ?? {}) as VerifyRequestBody;
      if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
        res.status(400).json({ error: 'imageBase64 is required.' });
        return;
      }
      const cleanedBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
      const result = await parseServerExif(
        cleanedBase64,
        typeof mimeType === 'string' ? mimeType : 'image/jpeg',
        typeof imageName === 'string' ? imageName : 'image.jpg',
        exif
      );
      res.json({ exif: result });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to parse EXIF metadata.',
      });
    }
  });

  // Standalone Module API 2: NLP Claim & Entity Extraction
  app.post('/api/analyze/nlp', async (req, res) => {
    try {
      const { caption } = (req.body ?? {}) as { caption?: string };
      if (typeof caption !== 'string' || !caption.trim()) {
        res.status(400).json({ error: 'caption is required.' });
        return;
      }
      if (caption.trim().length > 3000) {
        res.status(400).json({ error: 'caption must be 3,000 characters or fewer.' });
        return;
      }
      const ai = getAiClient();
      const nlp = await callWithModelFallback((activeModel) =>
        extractClaimsFromCaptionOnly({ ai, modelName: activeModel, caption: caption.trim() })
      );
      res.json({ nlp });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Standalone Module API 3: Real-Time External Evidence & Fact-Check Retrieval
  app.post('/api/search/evidence', async (req, res) => {
    try {
      const { query, queries } = (req.body ?? {}) as { query?: string; queries?: string[] };
      const seedQueries = Array.isArray(queries)
        ? queries.filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
        : typeof query === 'string' && query.trim()
        ? [query.trim()]
        : [];

      if (seedQueries.length === 0) {
        res.status(400).json({ error: 'Provide a non-empty query or queries array.' });
        return;
      }

      const result = await retrieveTargetedNewsAndFactChecks(seedQueries);
      res.json({
        retrievedAt: new Date().toISOString(),
        channelsUsed: result.channelsUsed,
        queriesExecuted: result.queriesExecuted,
        count: result.items.length,
        sources: result.items,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Evidence retrieval failed.',
      });
    }
  });

  // Full Orchestration API (Synchronous JSON response)
  app.post('/api/verify/json', async (req, res) => {
    const body = (req.body ?? {}) as VerifyRequestBody;
    const validation = validateVerifyInput(body);
    if (validation.error) {
      res.status(400).json({ error: validation.error });
      return;
    }

    try {
      const report = await runFullVerificationPipeline(body);
      res.json(report);
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Full Orchestration API (Live SSE streaming pipeline used by web/PWA workbench)
  app.post('/api/verify', async (req, res) => {
    const body = (req.body ?? {}) as VerifyRequestBody;
    const validation = validateVerifyInput(body);
    if (validation.error) {
      res.status(400).json({ error: validation.error });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sendEvent = (event: string, payload: unknown) => {
      if (!res.writableEnded) {
        res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
      }
    };

    const heartbeat = setInterval(() => {
      if (!res.writableEnded) {
        res.write(': keep-alive\n\n');
      }
    }, 10000);

    req.on('close', () => {
      clearInterval(heartbeat);
    });

    try {
      const report = await runFullVerificationPipeline(body, (id, status, detail) => {
        sendEvent('stage', { id, status, detail });
      });
      sendEvent('result', report);
    } catch (err) {
      const formatted = formatGeminiError(err);
      sendEvent('error', { status: formatted.status, message: formatted.message });
    } finally {
      clearInterval(heartbeat);
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    // Replace Vite 8's dead WebSocket transport in middleware mode with a connected no-op transport
    // so dev plugins (such as vite-plugin-pwa) never throw WebSocket or SendBeforeConnect errors.
    app.use((req, res, next) => {
      if (req.url?.split('?')[0] === '/@vite/client') {
        req.headers['accept-encoding'] = 'identity';
        const chunks: Buffer[] = [];
        const origWrite = res.write.bind(res);
        const origEnd = res.end.bind(res);

        res.write = ((chunk: unknown, encoding?: unknown, cb?: unknown) => {
          if (chunk) {
            chunks.push(
              Buffer.isBuffer(chunk)
                ? chunk
                : Buffer.from(
                    String(chunk),
                    typeof encoding === 'string' ? (encoding as BufferEncoding) : 'utf8'
                  )
            );
          }
          if (typeof encoding === 'function') encoding();
          else if (typeof cb === 'function') cb();
          return true;
        }) as typeof res.write;

        res.end = ((chunk?: unknown, encoding?: unknown, cb?: unknown) => {
          if (chunk && typeof chunk !== 'function') {
            chunks.push(
              Buffer.isBuffer(chunk)
                ? chunk
                : Buffer.from(
                    String(chunk),
                    typeof encoding === 'string' ? (encoding as BufferEncoding) : 'utf8'
                  )
            );
          }
          const body = Buffer.concat(chunks).toString('utf8');
          const patched = body.replace(
            /const transport = normalizeModuleRunnerTransport\(\(\(\) => \{[\s\S]*?\}\)\(\)\);/,
            'const transport = normalizeModuleRunnerTransport({ connect() {}, disconnect() {}, send() {} });'
          );
          res.removeHeader('Content-Encoding');
          res.setHeader('Content-Length', Buffer.byteLength(patched, 'utf8'));
          res.write = origWrite;
          res.end = origEnd;
          if (typeof chunk === 'function') {
            return origEnd(patched, 'utf8', chunk as () => void);
          }
          if (typeof encoding === 'function') {
            return origEnd(patched, 'utf8', encoding as () => void);
          }
          return origEnd(patched, 'utf8', typeof cb === 'function' ? (cb as () => void) : undefined);
        }) as typeof res.end;
      }
      next();
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Veritas Lens server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
