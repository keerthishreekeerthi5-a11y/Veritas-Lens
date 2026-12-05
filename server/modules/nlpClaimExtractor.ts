import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

function parseJsonSafe<T>(raw: string | undefined): T {
  const cleaned = (raw ?? '{}')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned || '{}') as T;
}

export interface ExtractedClaimItem {
  id: string;
  statement: string;
  searchQuery: string;
}

export interface PreliminaryExtractionResult {
  vision: {
    sceneSummary: string;
    ocrText: string[];
    detectedObjects: string[];
    detectedLandmarks: string[];
    geographicClues: string[];
    temporalClues: string[];
    manipulationAssessment: {
      riskLevel: 'NONE' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
      indicators: string[];
      summary: string;
    };
    reverseSearchQueries: string[];
    visualRegions: Array<{
      label: string;
      category: 'OCR' | 'Landmark' | 'Object' | 'Anomaly';
      detail: string;
      x: number;
      y: number;
      width: number;
      height: number;
    }>;
  };
  nlp: {
    claimedLocation: string;
    claimedTimeframe: string;
    rhetoricalTone: string;
    sensationalismFlags: string[];
    namedEntities: Array<{
      text: string;
      type: 'Person' | 'Organization' | 'Location' | 'Date' | 'Event' | 'Metric';
    }>;
    extractedClaims: ExtractedClaimItem[];
    factCheckQueries: string[];
    officialSourceQueries: string[];
  };
}

const extractionSchema = {
  type: Type.OBJECT,
  properties: {
    vision: {
      type: Type.OBJECT,
      properties: {
        sceneSummary: { type: Type.STRING },
        ocrText: { type: Type.ARRAY, items: { type: Type.STRING } },
        detectedObjects: { type: Type.ARRAY, items: { type: Type.STRING } },
        detectedLandmarks: { type: Type.ARRAY, items: { type: Type.STRING } },
        geographicClues: { type: Type.ARRAY, items: { type: Type.STRING } },
        temporalClues: { type: Type.ARRAY, items: { type: Type.STRING } },
        manipulationAssessment: {
          type: Type.OBJECT,
          properties: {
            riskLevel: { type: Type.STRING, description: 'NONE, LOW, MEDIUM, HIGH, or CRITICAL' },
            indicators: { type: Type.ARRAY, items: { type: Type.STRING } },
            summary: { type: Type.STRING },
          },
          required: ['riskLevel', 'indicators', 'summary'],
        },
        reverseSearchQueries: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '2-3 concise descriptive queries to locate the historical origin of this exact photo.',
        },
        visualRegions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              label: { type: Type.STRING },
              category: { type: Type.STRING, description: 'OCR, Landmark, Object, or Anomaly' },
              detail: { type: Type.STRING },
              x: { type: Type.NUMBER },
              y: { type: Type.NUMBER },
              width: { type: Type.NUMBER },
              height: { type: Type.NUMBER },
            },
            required: ['label', 'category', 'detail', 'x', 'y', 'width', 'height'],
          },
        },
      },
      required: [
        'sceneSummary',
        'ocrText',
        'detectedObjects',
        'detectedLandmarks',
        'geographicClues',
        'temporalClues',
        'manipulationAssessment',
        'reverseSearchQueries',
        'visualRegions',
      ],
    },
    nlp: {
      type: Type.OBJECT,
      properties: {
        claimedLocation: { type: Type.STRING },
        claimedTimeframe: { type: Type.STRING },
        rhetoricalTone: { type: Type.STRING },
        sensationalismFlags: { type: Type.ARRAY, items: { type: Type.STRING } },
        namedEntities: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              text: { type: Type.STRING },
              type: {
                type: Type.STRING,
                description: 'Person, Organization, Location, Date, Event, or Metric',
              },
            },
            required: ['text', 'type'],
          },
        },
        extractedClaims: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              statement: { type: Type.STRING },
              searchQuery: {
                type: Type.STRING,
                description: 'Short, neutral web search query (4-9 words) to independently check this claim.',
              },
            },
            required: ['id', 'statement', 'searchQuery'],
          },
        },
        factCheckQueries: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '2-3 targeted queries to check PIB Fact Check, Alt News, Factly, BOOM, Reuters, AP, BBC.',
        },
        officialSourceQueries: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '1-2 targeted queries for official government or institutional announcements (e.g. PIB, RBI, ISRO, NASA, IMD).',
        },
      },
      required: [
        'claimedLocation',
        'claimedTimeframe',
        'rhetoricalTone',
        'sensationalismFlags',
        'namedEntities',
        'extractedClaims',
        'factCheckQueries',
        'officialSourceQueries',
      ],
    },
  },
  required: ['vision', 'nlp'],
};

const nlpOnlySchema = {
  type: Type.OBJECT,
  properties: extractionSchema.properties.nlp.properties,
  required: extractionSchema.properties.nlp.required,
};

/**
 * Step 1 of the AI pipeline: Dedicated Vision/OCR + NLP Claim & Entity Extraction.
 * Deliberately does NOT render a final truth verdict yet — its sole job is extracting
 * observable visual clues, atomic factual claims, named entities, and crisp web queries
 * so downstream real-time evidence retrieval can verify every claim against live external sources.
 */
export async function extractVisionAndClaims(params: {
  ai: GoogleGenAI;
  modelName: string;
  imageBase64: string;
  mimeType: string;
  caption: string;
  exifSummary: Record<string, unknown>;
  elaSummary?: { meanError: number; peakError: number; uniformityScore: number; assessment: string };
}): Promise<PreliminaryExtractionResult> {
  const { ai, modelName, imageBase64, mimeType, caption, exifSummary, elaSummary } = params;
  const currentDateIso = new Date().toISOString().split('T')[0];

  const prompt = [
    `Today's date is ${currentDateIso}.`,
    'You are Stage 1 (Computer Vision + NLP Claim Extraction) of a multimodal fact-checking system.',
    'Do NOT guess whether the claim is true from memory yet. Your job is strictly to:',
    '1. Inspect the image objectively: transcribe ALL visible OCR text (signs, banners, plates, stamps, watermarks, scripts), list key objects, landmarks, geographic clues, temporal clues, visual anomalies, and 2-4 bounding boxes (x, y, width, height in 0-100 percentages). Generate 2-3 reverse-image descriptive search queries to help trace the historical origin of this image.',
    '2. Perform NLP claim & entity extraction on the caption: extract discrete atomic factual claims (C1, C2, ...), named entities (Person, Organization, Location, Date, Event, Metric), claimed location, claimed timeframe, rhetorical tone, and sensationalism flags.',
    '3. For each extracted claim, produce clean, neutral web search queries (4-9 keywords, no quotes unless needed) optimized for searching PIB India, PIB Fact Check, government sites, Reuters, AP News, BBC, Factly, Alt News, and BOOM Live.',
    '',
    `CAPTION: "${caption.trim()}"`,
    `EXIF METADATA: ${JSON.stringify(exifSummary)}`,
    elaSummary
      ? `ELA PIXEL RESIDUALS: Mean=${elaSummary.meanError.toFixed(1)}, Peak=${elaSummary.peakError.toFixed(1)}, Uniformity=${elaSummary.uniformityScore.toFixed(0)}% (${elaSummary.assessment})`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  const response = await ai.models.generateContent({
    model: modelName,
    contents: {
      parts: [
        { inlineData: { mimeType, data: imageBase64 } },
        { text: prompt },
      ],
    },
    config: {
      responseMimeType: 'application/json',
      responseSchema: extractionSchema,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  const parsed = parseJsonSafe<PreliminaryExtractionResult>(response.text);
  return {
    vision: {
      sceneSummary: parsed.vision?.sceneSummary ?? 'Visual scene analyzed.',
      ocrText: Array.isArray(parsed.vision?.ocrText) ? parsed.vision.ocrText : [],
      detectedObjects: Array.isArray(parsed.vision?.detectedObjects)
        ? parsed.vision.detectedObjects
        : [],
      detectedLandmarks: Array.isArray(parsed.vision?.detectedLandmarks)
        ? parsed.vision.detectedLandmarks
        : [],
      geographicClues: Array.isArray(parsed.vision?.geographicClues)
        ? parsed.vision.geographicClues
        : [],
      temporalClues: Array.isArray(parsed.vision?.temporalClues)
        ? parsed.vision.temporalClues
        : [],
      manipulationAssessment: parsed.vision?.manipulationAssessment ?? {
        riskLevel: 'LOW',
        indicators: [],
        summary: 'No obvious manipulation indicators detected.',
      },
      reverseSearchQueries: Array.isArray(parsed.vision?.reverseSearchQueries)
        ? parsed.vision.reverseSearchQueries
        : [],
      visualRegions: Array.isArray(parsed.vision?.visualRegions)
        ? parsed.vision.visualRegions
        : [],
    },
    nlp: {
      claimedLocation: parsed.nlp?.claimedLocation ?? 'Not specified',
      claimedTimeframe: parsed.nlp?.claimedTimeframe ?? 'Not specified',
      rhetoricalTone: parsed.nlp?.rhetoricalTone ?? 'Informative',
      sensationalismFlags: Array.isArray(parsed.nlp?.sensationalismFlags)
        ? parsed.nlp.sensationalismFlags
        : [],
      namedEntities: Array.isArray(parsed.nlp?.namedEntities) ? parsed.nlp.namedEntities : [],
      extractedClaims: Array.isArray(parsed.nlp?.extractedClaims)
        ? parsed.nlp.extractedClaims
        : [],
      factCheckQueries: Array.isArray(parsed.nlp?.factCheckQueries)
        ? parsed.nlp.factCheckQueries
        : [],
      officialSourceQueries: Array.isArray(parsed.nlp?.officialSourceQueries)
        ? parsed.nlp.officialSourceQueries
        : [],
    },
  };
}

/**
 * Standalone NLP-only claim & entity extraction helper for /api/analyze/nlp.
 */
export async function extractClaimsFromCaptionOnly(params: {
  ai: GoogleGenAI;
  modelName: string;
  caption: string;
}): Promise<PreliminaryExtractionResult['nlp']> {
  const { ai, modelName, caption } = params;
  const currentDateIso = new Date().toISOString().split('T')[0];

  const response = await ai.models.generateContent({
    model: modelName,
    contents: [
      `Today's date is ${currentDateIso}.`,
      'Extract atomic factual claims, named entities (Person, Organization, Location, Date, Event, Metric), claimed location, claimed timeframe, rhetorical tone, sensationalism flags, and neutral search queries for real-time fact-checking (PIB India, Factly, Alt News, Reuters, AP News, BBC).',
      `CAPTION: "${caption.trim()}"`,
    ].join('\n'),
    config: {
      responseMimeType: 'application/json',
      responseSchema: nlpOnlySchema,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  return parseJsonSafe<PreliminaryExtractionResult['nlp']>(response.text);
}
