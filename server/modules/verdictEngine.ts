import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

function parseJsonSafe<T>(raw: string | undefined): T {
  const cleaned = (raw ?? '{}')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned || '{}') as T;
}
import type { ServerExifMetadata } from './exifForensics.ts';
import type { PreliminaryExtractionResult } from './nlpClaimExtractor.ts';
import {
  classifySourceCredibility,
  isSafeHttpUrl,
  type EvidenceRetrievalResult,
} from './webEvidenceRetriever.ts';

const verdictSynthesisSchema = {
  type: Type.OBJECT,
  properties: {
    verdict: {
      type: Type.STRING,
      description: 'Strictly one of: TRUE, MISLEADING, FALSE, INSUFFICIENT_EVIDENCE',
    },
    confidenceScore: {
      type: Type.INTEGER,
      description: 'Calibrated confidence score from 0 to 100.',
    },
    executiveSummary: {
      type: Type.STRING,
      description:
        'Clear 2-3 sentence plain-language verdict summary citing the decisive external articles or visual/metadata evidence.',
    },
    detailedRationale: {
      type: Type.STRING,
      description:
        'Comprehensive explainable reasoning comparing the extracted claims against retrieved live external evidence, visual/OCR clues, and EXIF geolocation/timestamp forensics.',
    },
    evaluatedClaims: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          statement: { type: Type.STRING },
          status: {
            type: Type.STRING,
            description: 'SUPPORTED, CONTRADICTED, UNVERIFIED, or PARTIALLY_TRUE',
          },
          evidenceNote: { type: Type.STRING },
          citedUrls: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description:
              'Exact URLs from RETRIEVED REAL-TIME EXTERNAL EVIDENCE supporting this claim evaluation.',
          },
        },
        required: ['id', 'statement', 'status', 'evidenceNote', 'citedUrls'],
      },
    },
    discrepancies: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          category: {
            type: Type.STRING,
            description:
              'Strictly one of: Temporal, Geographical, Contextual, Manipulation, Source',
          },
          severity: {
            type: Type.STRING,
            description: 'Strictly one of: NONE, LOW, MEDIUM, HIGH, CRITICAL',
          },
          summary: { type: Type.STRING },
          captionAssertion: { type: Type.STRING },
          observedEvidence: { type: Type.STRING },
        },
        required: ['category', 'severity', 'summary', 'captionAssertion', 'observedEvidence'],
      },
    },
    sourceAssessments: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          uri: { type: Type.STRING },
          stance: { type: Type.STRING, description: 'SUPPORTS, CONTRADICTS, or CONTEXTUAL' },
          relevanceNote: { type: Type.STRING },
        },
        required: ['title', 'uri', 'stance', 'relevanceNote'],
      },
    },
    evidenceWeights: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          modality: {
            type: Type.STRING,
            description: 'Visual & OCR, EXIF Metadata, NLP & Context, or Web Grounding',
          },
          weightPercent: { type: Type.INTEGER },
          alignment: {
            type: Type.STRING,
            description: 'Supports Claim, Contradicts Claim, or Neutral / Absent',
          },
          summary: { type: Type.STRING },
        },
        required: ['modality', 'weightPercent', 'alignment', 'summary'],
      },
    },
  },
  required: [
    'verdict',
    'confidenceScore',
    'executiveSummary',
    'detailedRationale',
    'evaluatedClaims',
    'discrepancies',
    'sourceAssessments',
    'evidenceWeights',
  ],
};

export interface SynthesizeVerdictInput {
  ai: GoogleGenAI;
  modelName: string;
  imageBase64: string;
  mimeType: string;
  imageName: string;
  caption: string;
  sourceUrl?: string;
  exif: ServerExifMetadata;
  elaSummary?: { meanError: number; peakError: number; uniformityScore: number; assessment: string };
  extraction: PreliminaryExtractionResult;
  retrieval: EvidenceRetrievalResult;
  processingStartMs: number;
  retryFn: <T>(fn: () => Promise<T>, maxAttempts?: number) => Promise<T>;
}

export async function synthesizeGroundedVerdict(input: SynthesizeVerdictInput) {
  const {
    ai,
    modelName,
    imageBase64,
    mimeType,
    imageName,
    caption,
    sourceUrl,
    exif,
    elaSummary,
    extraction,
    retrieval,
    processingStartMs,
    retryFn,
  } = input;

  const currentDateIso = new Date().toISOString().split('T')[0];

  const externalEvidenceBlock = retrieval.evidenceItems.map((item, idx) => ({
    index: idx + 1,
    title: item.title,
    publisher: item.publisher,
    domain: item.domain,
    credibilityTier: item.credibilityTier,
    credibilityScore: item.credibilityScore,
    publishedAt: item.publishedAt ?? 'Recent / Unspecified',
    channel: item.retrievalChannel,
    snippet: item.snippet ?? '',
    uri: item.uri,
  }));

  const synthesisPrompt = [
    `Today's date is ${currentDateIso}.`,
    'You are Stage 3 (Evidence-Grounded Multimodal Reasoning & Verdict Classification Engine) for Veritas Lens.',
    '',
    'CRITICAL ANTI-HALLUCINATION & GROUNDING RULES:',
    '1. NEVER decide whether a claim is TRUE or FALSE based only on internal training data.',
    '2. Compare every extracted atomic claim directly against (a) the RETRIEVED REAL-TIME EXTERNAL EVIDENCE below, (b) observable Vision/OCR/Landmark cues from the image, and (c) EXIF timestamp/GPS geolocation metadata.',
    '3. ONLY cite URLs that appear verbatim in RETRIEVED REAL-TIME EXTERNAL EVIDENCE. Never invent, alter, or guess URLs.',
    '4. If external retrieval returned NO relevant corroborating/refuting evidence AND there is NO decisive visual/OCR/EXIF contradiction, you MUST output INSUFFICIENT_EVIDENCE with a calibrated confidence score (typically 35–65).',
    '5. Prioritize authoritative Indian and international sources (PIB India, PIB Fact Check, .gov.in official announcements, Factly, Alt News, BOOM Live, Reuters, AP News, BBC) over general web blogs when weighing conflicting statements.',
    '',
    `ORIGINAL CAPTION: "${caption.trim()}"`,
    sourceUrl ? `SUBMITTED SOURCE URL: ${sourceUrl}` : 'SUBMITTED SOURCE URL: None provided',
    `EXIF & GEOLOCATION FORENSICS: ${JSON.stringify(exif)}`,
    elaSummary
      ? `ELA PIXEL RESIDUALS: Mean=${elaSummary.meanError.toFixed(1)}, Peak=${elaSummary.peakError.toFixed(1)}, Uniformity=${elaSummary.uniformityScore.toFixed(0)}% (${elaSummary.assessment})`
      : '',
    `EXTRACTED VISION & OCR FINDINGS: ${JSON.stringify(extraction.vision)}`,
    `EXTRACTED NLP CLAIMS & ENTITIES: ${JSON.stringify(extraction.nlp)}`,
    retrieval.groundedResearchNotes
      ? `LIVE SEARCH INVESTIGATION SUMMARY:\n${retrieval.groundedResearchNotes}`
      : 'LIVE SEARCH INVESTIGATION SUMMARY: Direct live news/fact-check RSS & reference feeds provided below.',
    `RETRIEVED REAL-TIME EXTERNAL EVIDENCE (${externalEvidenceBlock.length} items):\n${JSON.stringify(externalEvidenceBlock)}`,
    '',
    'Verdict Classification Rubric (strictly ONE):',
    '- TRUE: Retrieved authoritative web evidence, visual cues, and metadata corroborate the core factual claims without material distortion.',
    '- MISLEADING: Real or plausible image paired with wrong date/year, wrong city/location, exaggerated scale, or missing essential context shown by external evidence or metadata.',
    '- FALSE: Direct contradiction between caption claims and retrieved official announcements/fact-checks (e.g. PIB Fact Check, Alt News, Factly, Reuters, NASA/ISRO) OR decisive visual/OCR/EXIF contradictions.',
    '- INSUFFICIENT_EVIDENCE: Neither live retrieved external articles nor visual/EXIF forensics provide sufficient proof to confirm or refute.',
    '',
    'Strict Formatting Requirements:',
    '- Evaluate every atomic claim from EXTRACTED NLP CLAIMS in evaluatedClaims, attaching matching verbatim URLs in citedUrls.',
    '- Provide exactly 5 discrepancies with categories: Temporal, Geographical, Contextual, Manipulation, Source.',
    '- Provide exactly 4 evidenceWeights with modalities: Visual & OCR, EXIF Metadata, NLP & Context, Web Grounding, whose weightPercent values sum to 100.',
    '- In sourceAssessments, assess the most relevant items from RETRIEVED REAL-TIME EXTERNAL EVIDENCE using their exact verbatim uri.',
  ]
    .filter(Boolean)
    .join('\n');

  const synthesisResp = await retryFn(() =>
    ai.models.generateContent({
      model: modelName,
      contents: {
        parts: [
          { inlineData: { mimeType, data: imageBase64 } },
          { text: synthesisPrompt },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: verdictSynthesisSchema,
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
      },
    })
  );

  const parsed = parseJsonSafe<{
    verdict: string;
    confidenceScore: number;
    executiveSummary: string;
    detailedRationale: string;
    evaluatedClaims: Array<{
      id: string;
      statement: string;
      status: 'SUPPORTED' | 'CONTRADICTED' | 'UNVERIFIED' | 'PARTIALLY_TRUE';
      evidenceNote: string;
      citedUrls?: string[];
    }>;
    discrepancies: Array<{
      category: 'Temporal' | 'Geographical' | 'Contextual' | 'Manipulation' | 'Source';
      severity: 'NONE' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
      summary: string;
      captionAssertion: string;
      observedEvidence: string;
    }>;
    sourceAssessments: Array<{
      title: string;
      uri: string;
      stance: 'SUPPORTS' | 'CONTRADICTS' | 'CONTEXTUAL';
      relevanceNote: string;
    }>;
    evidenceWeights: Array<{
      modality: 'Visual & OCR' | 'EXIF Metadata' | 'NLP & Context' | 'Web Grounding';
      weightPercent: number;
      alignment: 'Supports Claim' | 'Contradicts Claim' | 'Neutral / Absent';
      summary: string;
    }>;
  }>(synthesisResp.text);

  // Strictly whitelist URLs against actually retrieved live evidence items
  const evidenceByUri = new Map(retrieval.evidenceItems.map((item) => [item.uri, item]));
  const verifiedSources: Array<{
    title: string;
    uri: string;
    domain: string;
    publisher: string;
    publishedAt?: string;
    snippet?: string;
    stance: 'SUPPORTS' | 'CONTRADICTS' | 'CONTEXTUAL';
    credibilityTier:
      | 'Primary / Official'
      | 'Established News'
      | 'Fact-Check / Research'
      | 'General Web';
    credibilityScore: number;
    retrievalChannel: string;
    relevanceNote: string;
  }> = [];

  for (const assessment of parsed.sourceAssessments ?? []) {
    const matched = evidenceByUri.get(assessment.uri);
    if (!matched || !isSafeHttpUrl(matched.uri)) continue;
    if (verifiedSources.some((s) => s.uri === matched.uri)) continue;

    const cred = classifySourceCredibility(matched.uri, matched.publisher);
    verifiedSources.push({
      title: matched.title || assessment.title,
      uri: matched.uri,
      domain: matched.domain || cred.domain,
      publisher: matched.publisher || cred.publisher,
      publishedAt: matched.publishedAt,
      snippet: matched.snippet,
      stance:
        assessment.stance === 'SUPPORTS' ||
        assessment.stance === 'CONTRADICTS' ||
        assessment.stance === 'CONTEXTUAL'
          ? assessment.stance
          : 'CONTEXTUAL',
      credibilityTier: matched.credibilityTier,
      credibilityScore: matched.credibilityScore,
      retrievalChannel: matched.retrievalChannel,
      relevanceNote:
        assessment.relevanceNote ||
        matched.snippet ||
        'Retrieved during live external fact-check search.',
    });
  }

  // Ensure any remaining high-credibility retrieved articles are also transparently listed
  for (const item of retrieval.evidenceItems) {
    if (!verifiedSources.some((s) => s.uri === item.uri)) {
      verifiedSources.push({
        title: item.title,
        uri: item.uri,
        domain: item.domain,
        publisher: item.publisher,
        publishedAt: item.publishedAt,
        snippet: item.snippet,
        stance: 'CONTEXTUAL',
        credibilityTier: item.credibilityTier,
        credibilityScore: item.credibilityScore,
        retrievalChannel: item.retrievalChannel,
        relevanceNote:
          item.snippet || `Retrieved via ${item.retrievalChannel} for real-time cross-checking.`,
      });
    }
  }

  // Filter per-claim citations strictly to retrieved URLs
  const atomicClaims = (parsed.evaluatedClaims ?? []).map((claim) => ({
    id: claim.id,
    statement: claim.statement,
    status: claim.status,
    evidenceNote: claim.evidenceNote,
    citedUrls: (claim.citedUrls ?? []).filter((u) => evidenceByUri.has(u) && isSafeHttpUrl(u)),
  }));

  const validVerdicts = new Set(['TRUE', 'MISLEADING', 'FALSE', 'INSUFFICIENT_EVIDENCE']);
  const normalizedVerdict = validVerdicts.has(parsed.verdict)
    ? parsed.verdict
    : 'INSUFFICIENT_EVIDENCE';

  return {
    id: `IN-${Math.floor(3000 + Math.random() * 6900)}`,
    createdAt: new Date().toISOString(),
    caption: caption.trim(),
    sourceUrl: sourceUrl?.trim() || undefined,
    imageName: imageName || 'submitted-image.jpg',
    verdict: normalizedVerdict,
    confidenceScore: Math.max(0, Math.min(100, Math.round(parsed.confidenceScore ?? 65))),
    executiveSummary: parsed.executiveSummary,
    detailedRationale: parsed.detailedRationale,
    exif,
    vision: extraction.vision,
    nlp: {
      claimedLocation: extraction.nlp.claimedLocation,
      claimedTimeframe: extraction.nlp.claimedTimeframe,
      rhetoricalTone: extraction.nlp.rhetoricalTone,
      sensationalismFlags: extraction.nlp.sensationalismFlags,
      namedEntities: extraction.nlp.namedEntities,
      atomicClaims,
    },
    discrepancies: parsed.discrepancies ?? [],
    webSources: verifiedSources.slice(0, 10),
    searchQueriesUsed: retrieval.executedQueries,
    retrievalMeta: retrieval.retrievalMeta,
    evidenceWeights: parsed.evidenceWeights ?? [],
    processingTimeMs: Date.now() - processingStartMs,
    isBuiltinCase: false,
  };
}
