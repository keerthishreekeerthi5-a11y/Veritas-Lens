import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Globe,
  HelpCircle,
  MapPin,
  RefreshCw,
  Search,
  XCircle,
} from 'lucide-react';
import type {
  ElaMetrics,
  SeverityLevel,
  VerificationReport,
  VerdictType,
} from '../types/verification';
import {
  buildShareableSummary,
  downloadTextFile,
  exportReportMarkdown,
  formatBytes,
} from '../utils/forensics';
import { ConfidenceVisualization } from './ConfidenceVisualization';

type ReportTab = 'claims' | 'vision' | 'web' | 'exif';

interface VerdictReportProps {
  report: VerificationReport;
  elaMetrics: ElaMetrics | null;
  onRunLiveVerification?: () => void;
  isVerifying: boolean;
}

const VERDICT_META: Record<
  VerdictType,
  {
    label: string;
    shortDesc: string;
    textColor: string;
    tintBg: string;
    icon: typeof CheckCircle2;
  }
> = {
  TRUE: {
    label: 'True',
    shortDesc: 'Corroborated across visual cues, metadata, and external records.',
    textColor: 'text-[#15803D]',
    tintBg: 'bg-[#F4FAF5]',
    icon: CheckCircle2,
  },
  MISLEADING: {
    label: 'Misleading',
    shortDesc: 'Real or plausible image paired with wrong date, place, or context.',
    textColor: 'text-[#C2410C]',
    tintBg: 'bg-[#FFF6EE]',
    icon: AlertTriangle,
  },
  FALSE: {
    label: 'False',
    shortDesc: 'Direct contradiction between the caption and verified evidence.',
    textColor: 'text-[#B91C1C]',
    tintBg: 'bg-[#FDF3F2]',
    icon: XCircle,
  },
  INSUFFICIENT_EVIDENCE: {
    label: 'Insufficient Evidence',
    shortDesc: 'Not enough verifiable clues or public records to confirm or refute.',
    textColor: 'text-stone-600',
    tintBg: 'bg-[#F7F2EA]',
    icon: HelpCircle,
  },
};

function severityStyle(severity: SeverityLevel): string {
  switch (severity) {
    case 'CRITICAL':
    case 'HIGH':
      return 'text-[#B91C1C] font-semibold';
    case 'MEDIUM':
      return 'text-[#C2410C] font-semibold';
    case 'LOW':
      return 'text-stone-500 font-medium';
    case 'NONE':
      return 'text-[#15803D] font-medium';
  }
}

function claimStatusLabel(status: string): { text: string; className: string } {
  switch (status) {
    case 'SUPPORTED':
      return { text: 'Supported', className: 'text-[#15803D]' };
    case 'CONTRADICTED':
      return { text: 'Contradicted', className: 'text-[#B91C1C]' };
    case 'PARTIALLY_TRUE':
      return { text: 'Partially True', className: 'text-[#C2410C]' };
    default:
      return { text: 'Unverified', className: 'text-stone-500' };
  }
}

function stanceStyle(stance: string): { text: string; className: string } {
  switch (stance) {
    case 'SUPPORTS':
      return { text: 'Supports', className: 'text-[#15803D]' };
    case 'CONTRADICTS':
      return { text: 'Contradicts', className: 'text-[#B91C1C]' };
    default:
      return { text: 'Contextual', className: 'text-stone-500' };
  }
}

function isSafeExternalHref(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function safeFormatUtcDate(raw?: string): string {
  if (!raw) return 'Not recorded';
  const normalized = raw.trim().replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3');
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    return raw;
  }
  return parsed.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
}

export function VerdictReport({
  report,
  elaMetrics,
  onRunLiveVerification,
  isVerifying,
}: VerdictReportProps) {
  const [activeTab, setActiveTab] = useState<ReportTab>('claims');
  const [copied, setCopied] = useState(false);

  const verdictMeta = VERDICT_META[report.verdict] ?? VERDICT_META.INSUFFICIENT_EVIDENCE;
  const VerdictIcon = verdictMeta.icon;

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildShareableSummary(report));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard restricted
    }
  };

  const handleExportMd = () => {
    const md = exportReportMarkdown(report);
    downloadTextFile(md, `${report.id.toLowerCase()}-verification-report.md`, 'text/markdown');
  };

  const handleExportJson = () => {
    downloadTextFile(
      JSON.stringify(report, null, 2),
      `${report.id.toLowerCase()}-verification-report.json`,
      'application/json'
    );
  };

  return (
    <div className="bg-[#FFFDF9] border border-[#E6DDD0] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(120,72,36,0.05)]">
      {/* Editorial Verdict Header */}
      <div className={`px-4 sm:px-7 py-5 sm:py-6 border-b border-[#EFE7DC] ${verdictMeta.tintBg}`}>
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-stone-500">
            <span className="font-mono tabular-nums">{report.id}</span>
            <span aria-hidden="true">·</span>
            <span>{new Date(report.createdAt).toLocaleDateString()}</span>
            {report.processingTimeMs ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {(report.processingTimeMs / 1000).toFixed(1)}s
                </span>
              </>
            ) : null}
          </div>

          <div className="flex items-center gap-2.5 pt-0.5">
            <VerdictIcon className={`h-6 w-6 sm:h-7 sm:w-7 shrink-0 ${verdictMeta.textColor}`} />
            <h2
              className={`font-display text-3xl sm:text-4xl font-semibold tracking-tight ${verdictMeta.textColor}`}
            >
              {verdictMeta.label}
            </h2>
          </div>
          <p className="text-sm sm:text-[15px] text-stone-600">{verdictMeta.shortDesc}</p>
        </div>

        {/* Executive Summary */}
        <p className="mt-4 text-base text-stone-900 leading-[1.7] max-w-[68ch]">
          {report.executiveSummary}
        </p>

        {/* Precision Confidence Visualization */}
        <div className="mt-5">
          <ConfidenceVisualization
            score={report.confidenceScore}
            verdict={report.verdict}
            evidenceWeights={report.evidenceWeights}
          />
        </div>

        {/* Quiet Utility Actions */}
        <div className="mt-5 pt-4 border-t border-[#E6DDD0]/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-5 text-sm">
            <button
              type="button"
              onClick={handleCopySummary}
              className="text-stone-700 hover:text-stone-950 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {copied ? (
                <Check className="h-4 w-4 text-[#15803D]" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              <span>{copied ? 'Copied' : 'Copy summary'}</span>
            </button>
            <button
              type="button"
              onClick={handleExportMd}
              className="text-stone-700 hover:text-stone-950 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4" />
              <span>Markdown</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="text-stone-700 hover:text-stone-950 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4" />
              <span>JSON</span>
            </button>
          </div>

          {onRunLiveVerification && (
            <button
              type="button"
              onClick={onRunLiveVerification}
              disabled={isVerifying}
              className="text-sm font-medium text-[#C2410C] hover:text-[#9A3412] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-45"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Re-verify live</span>
            </button>
          )}
        </div>
      </div>

      {/* Multi-Axis Discrepancy Strip (Temporal, Geographical, Contextual, Manipulation, Source) */}
      <div
        className={`px-4 sm:px-7 py-5 border-b border-[#EFE7DC] grid grid-cols-1 sm:grid-cols-2 ${
          report.discrepancies.length >= 5 ? 'xl:grid-cols-5' : 'xl:grid-cols-4'
        } gap-5 sm:gap-6`}
      >
        {report.discrepancies.map((item, idx) => (
          <div key={`${item.category}-${idx}`} className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="font-medium text-stone-900">{item.category}</span>
              <span className={`font-mono text-xs ${severityStyle(item.severity)}`}>
                {item.severity}
              </span>
            </div>
            <p className="text-[13.5px] text-stone-600 leading-relaxed">{item.summary}</p>
          </div>
        ))}
      </div>

      {/* Minimal Underline Tab Bar */}
      <div className="px-4 sm:px-7 border-b border-[#EFE7DC] overflow-x-auto overflow-y-hidden no-scrollbar">
        <div
          className="flex items-center gap-5 sm:gap-6"
          role="tablist"
          aria-label="Evidence sections"
        >
          {(
            [
              { id: 'claims', label: 'Claims & Audit' },
              { id: 'vision', label: 'Visual & OCR' },
              { id: 'web', label: `Web Sources (${report.webSources.length})` },
              { id: 'exif', label: 'Metadata' },
            ] as Array<{ id: ReportTab; label: string }>
          ).map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`py-3.5 text-sm sm:text-[15px] font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none ${
                  isActive
                    ? 'border-[#C2410C] text-[#9A3412]'
                    : 'border-transparent text-stone-500 hover:text-stone-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content Body */}
      <div className="p-4 sm:p-7">
        {activeTab === 'claims' && (
          <div className="space-y-8">
            <div>
              <h3 className="font-display text-lg font-semibold text-stone-900 mb-3">
                Claim-by-Claim Breakdown
              </h3>
              <div className="divide-y divide-[#EFE7DC]">
                {report.nlp.atomicClaims.map((claim) => {
                  const badge = claimStatusLabel(claim.status);
                  const safeCitations = (claim.citedUrls ?? []).filter(isSafeExternalHref);
                  return (
                    <div key={claim.id} className="py-4 grid grid-cols-1 md:grid-cols-12 gap-3">
                      <div className="md:col-span-3 flex items-center gap-2 text-sm">
                        <span className="font-mono text-stone-400">{claim.id}</span>
                        <span aria-hidden="true" className="text-stone-300">·</span>
                        <span className={`font-semibold ${badge.className}`}>{badge.text}</span>
                      </div>
                      <div className="md:col-span-9 space-y-1.5">
                        <p className="text-[15px] font-medium text-stone-900">{claim.statement}</p>
                        <p className="text-sm text-stone-600 leading-relaxed">
                          {claim.evidenceNote}
                        </p>
                        {safeCitations.length > 0 && (
                          <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                            <span className="font-mono text-stone-400">Citations:</span>
                            {safeCitations.map((url, idx) => {
                              const matched = report.webSources.find((s) => s.uri === url);
                              const label = matched?.publisher || matched?.domain || `Source ${idx + 1}`;
                              return (
                                <a
                                  key={`${claim.id}-cite-${idx}`}
                                  href={url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-medium text-[#C2410C] hover:text-[#9A3412] hover:underline"
                                >
                                  <span>{label}</span>
                                  <ExternalLink className="h-3 w-3 shrink-0" />
                                </a>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-6 border-t border-[#EFE7DC] grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-3">
                <h3 className="font-display text-lg font-semibold text-stone-900">
                  Caption Context
                </h3>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between gap-4 py-2 border-b border-[#EFE7DC]">
                    <dt className="text-stone-500">Claimed Location</dt>
                    <dd className="text-stone-900 font-medium text-right">
                      {report.nlp.claimedLocation}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2 border-b border-[#EFE7DC]">
                    <dt className="text-stone-500">Claimed Timeframe</dt>
                    <dd className="text-stone-900 font-medium text-right">
                      {report.nlp.claimedTimeframe}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2 border-b border-[#EFE7DC]">
                    <dt className="text-stone-500">Tone</dt>
                    <dd className="text-stone-900 font-medium text-right">
                      {report.nlp.rhetoricalTone}
                    </dd>
                  </div>
                </dl>

                {report.nlp.namedEntities.length > 0 && (
                  <p className="pt-1 text-sm text-stone-600 leading-relaxed">
                    <span className="text-stone-400 mr-2">Entities:</span>
                    {report.nlp.namedEntities.map((ent, idx) => (
                      <span key={`${ent.text}-${idx}`}>
                        <span className="font-medium text-stone-900">{ent.text}</span>{' '}
                        <span className="text-stone-400 font-mono text-xs">({ent.type})</span>
                        {idx < report.nlp.namedEntities.length - 1 && (
                          <span className="mx-1.5 text-stone-300" aria-hidden="true">·</span>
                        )}
                      </span>
                    ))}
                  </p>
                )}
              </div>

              <div className="space-y-3">
                <h3 className="font-display text-lg font-semibold text-stone-900">
                  Evidence Weights
                </h3>
                <div className="space-y-3.5">
                  {report.evidenceWeights.map((w, idx) => (
                    <div key={`${w.modality}-${idx}`} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-stone-900">{w.modality}</span>
                        <span className="font-mono text-xs text-stone-500 tabular-nums">
                          {w.weightPercent}% · {w.alignment}
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-[#F4EFE6] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            w.alignment === 'Supports Claim'
                              ? 'bg-[#15803D]'
                              : w.alignment === 'Contradicts Claim'
                              ? 'bg-[#B91C1C]'
                              : 'bg-[#D97706]'
                          }`}
                          style={{ width: `${Math.min(100, w.weightPercent)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-[#EFE7DC]">
              <h3 className="font-display text-lg font-semibold text-stone-900 mb-2">
                Full Reasoning
              </h3>
              <p className="text-[15px] text-stone-600 leading-[1.72] max-w-[70ch]">
                {report.detailedRationale}
              </p>
            </div>
          </div>
        )}

        {activeTab === 'vision' && (
          <div className="space-y-7">
            <div>
              <h3 className="font-display text-lg font-semibold text-stone-900 mb-2">
                Scene Summary
              </h3>
              <p className="text-[15px] text-stone-600 leading-[1.72] max-w-[70ch]">
                {report.vision.sceneSummary}
              </p>
            </div>

            <div className="pt-6 border-t border-[#EFE7DC] grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h3 className="font-display text-lg font-semibold text-stone-900 mb-3">
                  Text Found in Image (OCR)
                </h3>
                {report.vision.ocrText.length === 0 ? (
                  <p className="text-sm text-stone-500">
                    No legible signs, banners, license plates, or watermarks detected.
                  </p>
                ) : (
                  <ul className="space-y-2 font-mono text-[13.5px] text-stone-800">
                    {report.vision.ocrText.map((txt, idx) => (
                      <li key={idx} className="py-2 px-3 bg-[#FAF6EF] border border-[#EFE7DC] rounded-md">
                        “{txt}”
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h3 className="font-display text-lg font-semibold text-stone-900 mb-3">
                  Landmarks & Location Clues
                </h3>
                {report.vision.detectedLandmarks.length === 0 &&
                report.vision.geographicClues.length === 0 ? (
                  <p className="text-sm text-stone-500">
                    No distinctive geographic landmarks identified.
                  </p>
                ) : (
                  <ul className="space-y-2 text-sm text-stone-600 list-disc pl-5 leading-relaxed">
                    {report.vision.detectedLandmarks.map((item, idx) => (
                      <li key={`lm-${idx}`} className="font-medium text-stone-900">
                        {item}
                      </li>
                    ))}
                    {report.vision.geographicClues.map((clue, idx) => (
                      <li key={`geo-${idx}`}>{clue}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="pt-6 border-t border-[#EFE7DC]">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <h3 className="font-display text-lg font-semibold text-stone-900">
                  Visual Integrity Check
                </h3>
                <span
                  className={`text-sm font-mono ${severityStyle(
                    report.vision.manipulationAssessment.riskLevel
                  )}`}
                >
                  Risk: {report.vision.manipulationAssessment.riskLevel}
                </span>
              </div>
              <p className="text-sm text-stone-600 leading-relaxed mb-3">
                {report.vision.manipulationAssessment.summary}
              </p>
              <ul className="space-y-2 text-sm text-stone-600 list-disc pl-5">
                {report.vision.manipulationAssessment.indicators.map((ind, idx) => (
                  <li key={idx}>{ind}</li>
                ))}
              </ul>
            </div>

            {report.vision.detectedObjects && report.vision.detectedObjects.length > 0 && (
              <div className="pt-6 border-t border-[#EFE7DC]">
                <h3 className="font-display text-lg font-semibold text-stone-900 mb-2">
                  Detected Objects & Scene Elements
                </h3>
                <p className="text-sm text-stone-600 leading-relaxed">
                  {report.vision.detectedObjects.join('  ·  ')}
                </p>
              </div>
            )}

            {/* Reverse Image Search & Historical Visual Context */}
            <div className="pt-6 border-t border-[#EFE7DC] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg font-semibold text-stone-900">
                  Reverse Image & Historical Context
                </h3>
                <span className="font-mono text-xs text-stone-400">External Lookup Tools</span>
              </div>
              <p className="text-sm text-stone-600 leading-relaxed">
                Cross-check earliest historical appearances of this image across visual indexes or search using extracted visual descriptors.
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <a
                  href="https://lens.google.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 text-sm font-medium text-[#9A3412] bg-[#FFF3E8] hover:bg-[#FDE6D2] border border-[#F3D2B8] rounded-lg transition-colors inline-flex items-center gap-1.5"
                >
                  <Search className="h-3.5 w-3.5" />
                  <span>Google Lens</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <a
                  href="https://tineye.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 text-sm font-medium text-stone-700 bg-[#FAF6EF] hover:bg-[#F4EFE6] border border-[#E6DDD0] rounded-lg transition-colors inline-flex items-center gap-1.5"
                >
                  <span>TinEye</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <a
                  href="https://yandex.com/images/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 text-sm font-medium text-stone-700 bg-[#FAF6EF] hover:bg-[#F4EFE6] border border-[#E6DDD0] rounded-lg transition-colors inline-flex items-center gap-1.5"
                >
                  <span>Yandex Images</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              {(report.vision.reverseSearchQueries && report.vision.reverseSearchQueries.length > 0
                ? report.vision.reverseSearchQueries
                : report.searchQueriesUsed.slice(0, 2)
              ).length > 0 && (
                <div className="pt-2 space-y-1.5">
                  <p className="text-xs font-mono text-stone-400 uppercase tracking-wider">
                    Visual Origin Search Queries
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(report.vision.reverseSearchQueries &&
                    report.vision.reverseSearchQueries.length > 0
                      ? report.vision.reverseSearchQueries
                      : report.searchQueriesUsed.slice(0, 2)
                    ).map((q, idx) => (
                      <a
                        key={`rev-q-${idx}`}
                        href={`https://www.google.com/search?q=${encodeURIComponent(q)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-mono text-stone-700 hover:text-[#9A3412] bg-[#FAF6EF] border border-[#E6DDD0] rounded-md px-2.5 py-1.5 inline-flex items-center gap-1.5 transition-colors"
                      >
                        <span>{q}</span>
                        <ExternalLink className="h-3 w-3 shrink-0 text-stone-400" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'web' && (
          <div className="space-y-6">
            {/* Real-Time External Retrieval Status Summary */}
            <div className="rounded-xl bg-[#FAF6EF] border border-[#E6DDD0] p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-medium text-stone-900">
                  <Globe className="h-4 w-4 text-[#C2410C] shrink-0" />
                  <span>
                    {report.retrievalMeta
                      ? 'Real-Time External Evidence Retrieval'
                      : 'Verified External Reference Record'}
                  </span>
                </div>
                <span className="font-mono text-xs text-stone-500 tabular-nums">
                  {report.retrievalMeta
                    ? `${report.retrievalMeta.credibleSourceCount} credible · ${new Date(
                        report.retrievalMeta.retrievedAt
                      ).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                    : `${report.webSources.length} cited source${
                        report.webSources.length === 1 ? '' : 's'
                      }`}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                {report.retrievalMeta && report.retrievalMeta.channelsUsed.length > 0
                  ? `Sources checked live via ${report.retrievalMeta.channelsUsed.join(' + ')} across PIB India, government portals, Alt News, Factly, Reuters, AP News, and BBC.`
                  : 'Click Re-verify live above to run a fresh real-time search across PIB India, PIB Fact Check, government sites, Alt News, Factly, Reuters, AP News, and BBC.'}
              </p>
            </div>

            {report.searchQueriesUsed.length > 0 && (
              <p className="text-sm text-stone-500 leading-relaxed">
                <span className="font-medium text-stone-700 mr-2">Queries executed:</span>
                <span className="font-mono text-[13px] break-words">
                  {report.searchQueriesUsed.join('  /  ')}
                </span>
              </p>
            )}

            {report.webSources.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-base font-medium text-stone-900">
                  No external web links attached yet
                </p>
                <p className="mt-1.5 text-sm text-stone-500 max-w-md mx-auto leading-relaxed">
                  Click Re-verify live above to search PIB India, PIB Fact Check, Alt News, Factly, Reuters, AP News, and BBC in real time.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#EFE7DC]">
                {report.webSources.map((source, idx) => {
                  const stance = stanceStyle(source.stance);
                  const safeHref = isSafeExternalHref(source.uri) ? source.uri : '#';
                  return (
                    <li key={`${source.uri}-${idx}`} className="py-4 first:pt-0">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <a
                          href={safeHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[15px] font-medium text-[#C2410C] hover:text-[#9A3412] hover:underline inline-flex items-center gap-1.5"
                        >
                          <span>{source.title}</span>
                          <ExternalLink className="h-4 w-4 shrink-0" />
                        </a>
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          <span className={`font-semibold ${stance.className}`}>
                            {stance.text}
                          </span>
                          <span aria-hidden="true" className="text-stone-300">·</span>
                          <span className="text-stone-600">{source.credibilityTier}</span>
                          {typeof source.credibilityScore === 'number' && (
                            <>
                              <span aria-hidden="true" className="text-stone-300">·</span>
                              <span className="font-mono text-xs text-stone-500 tabular-nums">
                                {source.credibilityScore}/100
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono text-stone-400">
                        <span>{source.publisher || source.domain}</span>
                        {source.publishedAt && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{source.publishedAt}</span>
                          </>
                        )}
                        {source.retrievalChannel && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{source.retrievalChannel}</span>
                          </>
                        )}
                      </div>
                      <p className="mt-1.5 text-sm text-stone-600 leading-relaxed">
                        {source.relevanceNote}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {activeTab === 'exif' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-semibold text-stone-900">
                Camera & File Metadata (EXIF)
              </h3>
              <span
                className={`text-sm font-mono ${
                  report.exif.hasExif ? 'text-[#15803D]' : 'text-[#C2410C]'
                }`}
              >
                {report.exif.hasExif ? 'Recorded' : 'Stripped / Absent'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-2 text-sm">
              <div className="flex justify-between py-2.5 border-b border-[#EFE7DC]">
                <span className="text-stone-500">File</span>
                <span className="font-mono text-[13px] text-stone-900 truncate max-w-[190px]">
                  {report.exif.fileName}
                </span>
              </div>
              <div className="flex justify-between py-2.5 border-b border-[#EFE7DC]">
                <span className="text-stone-500">Size & Format</span>
                <span className="font-mono text-[13px] text-stone-900 tabular-nums">
                  {formatBytes(report.exif.fileSizeBytes)} · {report.exif.mimeType}
                </span>
              </div>
              <div className="flex justify-between py-2.5 border-b border-[#EFE7DC]">
                <span className="text-stone-500">Camera</span>
                <span className="font-mono text-[13px] text-stone-900">
                  {report.exif.make || report.exif.model
                    ? `${report.exif.make ?? ''} ${report.exif.model ?? ''}`.trim()
                    : 'Not recorded'}
                </span>
              </div>
              <div className="flex justify-between py-2.5 border-b border-[#EFE7DC]">
                <span className="text-stone-500">Capture Date</span>
                <span className="font-mono text-[13px] text-stone-900 tabular-nums">
                  {safeFormatUtcDate(report.exif.dateTimeOriginal)}
                </span>
              </div>
              <div className="flex justify-between py-2.5 border-b border-[#EFE7DC]">
                <span className="text-stone-500">Software</span>
                <span className="font-mono text-[13px] text-stone-900">
                  {report.exif.software || 'None detected'}
                </span>
              </div>
              <div className="flex justify-between py-2.5 border-b border-[#EFE7DC]">
                <span className="text-stone-500">GPS</span>
                <span className="font-mono text-[13px] text-stone-900 tabular-nums inline-flex items-center gap-1">
                  {report.exif.gpsLatitude != null && report.exif.gpsLongitude != null ? (
                    <>
                      <MapPin className="h-3.5 w-3.5 text-[#C2410C]" />
                      {report.exif.gpsLatitude.toFixed(4)}, {report.exif.gpsLongitude.toFixed(4)}
                    </>
                  ) : (
                    'Not embedded'
                  )}
                </span>
              </div>
            </div>

            {report.exif.gpsLocationLabel && (
              <p className="text-sm text-stone-600">
                <span className="font-medium text-stone-900">Location: </span>
                {report.exif.gpsLocationLabel}
              </p>
            )}

            {report.exif.forensicFlags.length > 0 && (
              <div className="pt-4 border-t border-[#EFE7DC]">
                <h4 className="text-sm font-medium text-stone-900 mb-2">Integrity Notes</h4>
                <ul className="space-y-1.5 text-sm text-stone-600 list-disc pl-5">
                  {report.exif.forensicFlags.map((flag, idx) => (
                    <li key={idx}>{flag}</li>
                  ))}
                </ul>
              </div>
            )}

            {elaMetrics && (
              <div className="pt-4 border-t border-[#EFE7DC] text-sm">
                <div className="flex flex-wrap items-center gap-3 font-mono text-[13px] text-stone-700 tabular-nums mb-1.5">
                  <span>ELA Mean: {elaMetrics.meanError}</span>
                  <span aria-hidden="true" className="text-stone-300">·</span>
                  <span>Peak: {elaMetrics.peakError}</span>
                  <span aria-hidden="true" className="text-stone-300">·</span>
                  <span>Uniformity: {elaMetrics.uniformityScore}%</span>
                </div>
                <p className="text-stone-600 leading-relaxed">{elaMetrics.assessment}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
