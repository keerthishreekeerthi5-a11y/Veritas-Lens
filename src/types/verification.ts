export type VerdictType =
  | 'TRUE'
  | 'MISLEADING'
  | 'FALSE'
  | 'INSUFFICIENT_EVIDENCE';

export type SeverityLevel = 'NONE' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type DiscrepancyCategory =
  | 'Temporal'
  | 'Geographical'
  | 'Contextual'
  | 'Manipulation'
  | 'Source';

export interface ExifMetadata {
  hasExif: boolean;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  sha256?: string;
  width?: number;
  height?: number;
  make?: string;
  model?: string;
  software?: string;
  dateTimeOriginal?: string;
  modifyDate?: string;
  gpsLatitude?: number;
  gpsLongitude?: number;
  gpsAltitude?: number;
  gpsLocationLabel?: string;
  exposureTime?: string;
  fNumber?: string;
  iso?: number;
  focalLength?: string;
  colorSpace?: string;
  orientation?: string;
  forensicFlags: string[];
}

export interface ElaMetrics {
  elaDataUrl: string;
  meanError: number;
  peakError: number;
  uniformityScore: number;
  assessment: string;
}

export interface VisualRegion {
  label: string;
  category: 'OCR' | 'Landmark' | 'Object' | 'Anomaly';
  detail: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface VisionAnalysis {
  sceneSummary: string;
  ocrText: string[];
  detectedObjects?: string[];
  detectedLandmarks: string[];
  geographicClues: string[];
  temporalClues: string[];
  manipulationAssessment: {
    riskLevel: SeverityLevel;
    indicators: string[];
    summary: string;
  };
  reverseSearchQueries?: string[];
  visualRegions: VisualRegion[];
}

export interface AtomicClaim {
  id: string;
  statement: string;
  status: 'SUPPORTED' | 'CONTRADICTED' | 'UNVERIFIED' | 'PARTIALLY_TRUE';
  evidenceNote: string;
  citedUrls?: string[];
}

export interface NamedEntity {
  text: string;
  type: 'Person' | 'Organization' | 'Location' | 'Date' | 'Event' | 'Metric';
}

export interface NlpAnalysis {
  claimedLocation: string;
  claimedTimeframe: string;
  rhetoricalTone: string;
  sensationalismFlags: string[];
  namedEntities: NamedEntity[];
  atomicClaims: AtomicClaim[];
}

export interface WebSource {
  title: string;
  uri: string;
  domain: string;
  publisher?: string;
  publishedAt?: string;
  snippet?: string;
  stance: 'SUPPORTS' | 'CONTRADICTS' | 'CONTEXTUAL';
  credibilityTier:
    | 'Primary / Official'
    | 'Established News'
    | 'Fact-Check / Research'
    | 'General Web';
  credibilityScore?: number;
  retrievalChannel?: string;
  relevanceNote: string;
}

export interface RetrievalMetadata {
  mode: 'LIVE_SEARCH_AND_FACTCHECK_FEEDS' | 'LIVE_CREDIBLE_NEWS_FEEDS' | 'NO_EXTERNAL_MATCHES';
  retrievedAt: string;
  channelsUsed: string[];
  credibleSourceCount: number;
  queriesExecuted?: string[];
}

export interface DiscrepancyItem {
  category: DiscrepancyCategory;
  severity: SeverityLevel;
  summary: string;
  captionAssertion: string;
  observedEvidence: string;
}

export interface EvidenceWeight {
  modality: 'Visual & OCR' | 'EXIF Metadata' | 'NLP & Context' | 'Web Grounding';
  weightPercent: number;
  alignment: 'Supports Claim' | 'Contradicts Claim' | 'Neutral / Absent';
  summary: string;
}

export interface VerificationReport {
  id: string;
  createdAt: string;
  caption: string;
  sourceUrl?: string;
  imageName: string;
  imageUrl: string;
  verdict: VerdictType;
  confidenceScore: number;
  executiveSummary: string;
  detailedRationale: string;
  exif: ExifMetadata;
  vision: VisionAnalysis;
  nlp: NlpAnalysis;
  discrepancies: DiscrepancyItem[];
  webSources: WebSource[];
  searchQueriesUsed: string[];
  retrievalMeta?: RetrievalMetadata;
  evidenceWeights: EvidenceWeight[];
  processingTimeMs?: number;
  isBuiltinCase?: boolean;
}

export type PipelineStageId = 'exif' | 'vision' | 'nlp' | 'web' | 'synthesis';

export interface PipelineStageStatus {
  id: PipelineStageId;
  label: string;
  status: 'pending' | 'running' | 'completed' | 'error';
  detail?: string;
}

export interface FeaturedCase {
  id: string;
  shortTitle: string;
  regionLabel: string;
  imagePath: string;
  caption: string;
  sourceUrl?: string;
  report: VerificationReport;
}
