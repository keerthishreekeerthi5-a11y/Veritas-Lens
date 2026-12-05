import { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  ChevronDown,
  History,
  Layers,
  Link2,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  SearchCheck,
  ShieldCheck,
} from 'lucide-react';
import { Sidebar, type ActiveView } from './components/Sidebar';
import { ImageForensicViewer } from './components/ImageForensicViewer';
import { PipelineProgress } from './components/PipelineProgress';
import { VerdictReport } from './components/VerdictReport';
import { CaseArchiveView } from './components/CaseArchiveView';
import { ArchitectureView } from './components/ArchitectureView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { FEATURED_CASES } from './data/featuredCases';
import type {
  ElaMetrics,
  ExifMetadata,
  FeaturedCase,
  PipelineStageId,
  PipelineStageStatus,
  VerificationReport,
} from './types/verification';
import {
  computeErrorLevelAnalysis,
  extractExifFromBlob,
  formatBytes,
} from './utils/forensics';

const STORAGE_KEY = 'veritas_lens_reports_v2';
const DISMISSED_KEY = 'veritas_lens_dismissed_ids_v2';

function createInitialStages(): PipelineStageStatus[] {
  return [
    { id: 'exif', label: 'EXIF Metadata & File Forensics', status: 'pending' },
    { id: 'vision', label: 'Computer Vision, OCR & Landmark Analysis', status: 'pending' },
    { id: 'nlp', label: 'NLP Claim & Entity Extraction', status: 'pending' },
    { id: 'web', label: 'Web-Based Evidence Retrieval', status: 'pending' },
    { id: 'synthesis', label: 'Multimodal Discrepancy & Verdict Synthesis', status: 'pending' },
  ];
}

function loadDismissedIds(): Set<string> {
  try {
    const raw = localStorage.getItem(DISMISSED_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as string[];
    return Array.isArray(arr) ? new Set(arr) : new Set();
  } catch {
    return new Set();
  }
}

function loadStoredReports(): VerificationReport[] {
  const dismissed = loadDismissedIds();
  const builtinReports = FEATURED_CASES.map((c) => c.report).filter(
    (r) => !dismissed.has(r.id)
  );
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return builtinReports;
    const saved = JSON.parse(raw) as VerificationReport[];
    if (!Array.isArray(saved)) return builtinReports;
    const activeSaved = saved.filter((r) => !dismissed.has(r.id));
    const savedIds = new Set(activeSaved.map((r) => r.id));
    const missingBuiltins = builtinReports.filter((s) => !savedIds.has(s.id));
    return [...activeSaved, ...missingBuiltins];
  } catch {
    return builtinReports;
  }
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to encode image as base64.'));
    reader.readAsDataURL(blob);
  });
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('workbench');
  const [historyOpen, setHistoryOpen] = useState<boolean>(() =>
    typeof window === 'undefined' ? true : window.innerWidth >= 1024
  );

  const [reports, setReports] = useState<VerificationReport[]>(() => loadStoredReports());
  const [activeReport, setActiveReport] = useState<VerificationReport | null>(
    FEATURED_CASES[0].report
  );

  // Workbench intake state
  const [imageUrl, setImageUrl] = useState<string | null>(FEATURED_CASES[0].imagePath);
  const [imageName, setImageName] = useState<string>(FEATURED_CASES[0].report.imageName);
  const [imageMimeType, setImageMimeType] = useState<string>('image/jpeg');
  const [caption, setCaption] = useState<string>(FEATURED_CASES[0].caption);
  const [sourceUrl, setSourceUrl] = useState<string>(FEATURED_CASES[0].sourceUrl ?? '');
  const [showSourceInput, setShowSourceInput] = useState<boolean>(false);
  const [exifExpanded, setExifExpanded] = useState<boolean>(false);
  const [exifData, setExifData] = useState<ExifMetadata | null>(
    FEATURED_CASES[0].report.exif
  );
  const [elaMetrics, setElaMetrics] = useState<ElaMetrics | null>(null);
  const [elaLoading, setElaLoading] = useState<boolean>(false);

  // Live pipeline state
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [pipelineStages, setPipelineStages] = useState<PipelineStageStatus[]>(createInitialStages);
  const [pipelineError, setPipelineError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const userReports = reports.filter((r) => !r.isBuiltinCase).slice(0, 12);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(userReports));
    } catch {
      // Ignore storage quota errors
    }
  }, [reports]);

  useEffect(() => {
    if (!imageUrl) {
      setElaMetrics(null);
      return;
    }
    let cancelled = false;
    setElaLoading(true);
    computeErrorLevelAnalysis(imageUrl)
      .then((metrics) => {
        if (!cancelled) {
          setElaMetrics(metrics);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setElaMetrics(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setElaLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [imageUrl]);

  const handleFileSelected = useCallback(async (file: File) => {
    setPipelineError(null);
    setActiveReport(null);
    const dataUrl = await blobToDataUrl(file);
    setImageUrl(dataUrl);
    setImageName(file.name || 'pasted-image.png');
    setImageMimeType(file.type || 'image/jpeg');

    const extracted = await extractExifFromBlob(file, file.name || 'pasted-image.png', dataUrl);
    setExifData(extracted);
  }, []);

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (activeView !== 'workbench') return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            void handleFileSelected(file);
          }
          break;
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [activeView, handleFileSelected]);

  const handleLoadCase = useCallback((item: FeaturedCase) => {
    setPipelineError(null);
    setIsVerifying(false);
    setActiveView('workbench');
    setImageUrl(item.imagePath);
    setImageName(item.report.imageName);
    setImageMimeType('image/jpeg');
    setCaption(item.caption);
    setSourceUrl(item.sourceUrl ?? '');
    setShowSourceInput(false);
    setExifData(item.report.exif);
    setActiveReport(item.report);
  }, []);

  const handleOpenReport = useCallback((report: VerificationReport) => {
    setPipelineError(null);
    setIsVerifying(false);
    setActiveView('workbench');
    setImageUrl(report.imageUrl);
    setImageName(report.imageName);
    setImageMimeType(report.exif.mimeType || 'image/jpeg');
    setCaption(report.caption);
    setSourceUrl(report.sourceUrl ?? '');
    setShowSourceInput(false);
    setExifData(report.exif);
    setActiveReport(report);
  }, []);

  const handleNewVerification = useCallback(() => {
    setPipelineError(null);
    setIsVerifying(false);
    setActiveView('workbench');
    setImageUrl(null);
    setImageName('');
    setCaption('');
    setSourceUrl('');
    setShowSourceInput(false);
    setExifExpanded(false);
    setExifData(null);
    setElaMetrics(null);
    setActiveReport(null);
    setPipelineStages(createInitialStages());
  }, []);

  const handleDeleteReport = useCallback(
    (id: string) => {
      setReports((prev) => prev.filter((r) => r.id !== id));
      try {
        const dismissed = loadDismissedIds();
        dismissed.add(id);
        localStorage.setItem(DISMISSED_KEY, JSON.stringify(Array.from(dismissed)));
      } catch {
        // Ignore storage errors
      }
      if (activeReport?.id === id) {
        setActiveReport(null);
      }
    },
    [activeReport]
  );

  const handleClearHistory = useCallback(() => {
    setReports((prev) => {
      try {
        const dismissed = loadDismissedIds();
        for (const r of prev) {
          dismissed.add(r.id);
        }
        for (const item of FEATURED_CASES) {
          dismissed.add(item.id);
        }
        localStorage.setItem(DISMISSED_KEY, JSON.stringify(Array.from(dismissed)));
        localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
      } catch {
        // Ignore storage errors
      }
      return [];
    });
    setActiveReport(null);
  }, []);

  const handleRunVerification = useCallback(async () => {
    if (!imageUrl || !caption.trim() || isVerifying) return;

    setIsVerifying(true);
    setPipelineError(null);
    setActiveReport(null);
    setPipelineStages(createInitialStages());

    try {
      let base64Payload = imageUrl;
      let resolvedMime = imageMimeType;

      if (!imageUrl.startsWith('data:')) {
        const imgResp = await fetch(imageUrl);
        if (!imgResp.ok) {
          throw new Error('Could not read the selected image asset for verification.');
        }
        const blob = await imgResp.blob();
        resolvedMime = blob.type || 'image/jpeg';
        base64Payload = await blobToDataUrl(blob);
      }

      const response = await fetch('/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64Payload,
          mimeType: resolvedMime,
          imageName: imageName || 'submitted-image.jpg',
          caption: caption.trim(),
          sourceUrl: sourceUrl.trim() || undefined,
          exif: exifData ?? undefined,
          elaSummary: elaMetrics
            ? {
                meanError: elaMetrics.meanError,
                peakError: elaMetrics.peakError,
                uniformityScore: elaMetrics.uniformityScore,
                assessment: elaMetrics.assessment,
              }
            : undefined,
        }),
      });

      if (!response.ok) {
        let errText = `Server returned status ${response.status}`;
        try {
          const errJson = (await response.json()) as { error?: string };
          if (errJson.error) errText = errJson.error;
        } catch {
          // fallback
        }
        throw new Error(errText);
      }

      if (!response.body) {
        throw new Error('Streaming response body was empty.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      const processEventBlock = (block: string) => {
        const lines = block.split('\n');
        let eventType = 'message';
        let dataStr = '';
        for (const line of lines) {
          if (line.startsWith('event:')) {
            eventType = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            dataStr += line.slice(5).trim();
          }
        }
        if (!dataStr) return;

        let payload: unknown;
        try {
          payload = JSON.parse(dataStr);
        } catch {
          return;
        }
        if (eventType === 'stage') {
          const { id, status, detail } = payload as {
            id: PipelineStageId;
            status: 'running' | 'completed' | 'error';
            detail?: string;
          };
          setPipelineStages((prev) =>
            prev.map((s) => (s.id === id ? { ...s, status, detail } : s))
          );
        } else if (eventType === 'result') {
          const fullReport: VerificationReport = {
            ...(payload as VerificationReport),
            imageUrl,
          };
          setActiveReport(fullReport);
          setExifData(fullReport.exif);
          setReports((prev) => [fullReport, ...prev.filter((r) => r.id !== fullReport.id)]);
        } else if (eventType === 'error') {
          const msg = (payload as { message?: string }).message || 'Verification failed.';
          setPipelineError(msg);
          setPipelineStages((prev) =>
            prev.map((s) => (s.status === 'running' ? { ...s, status: 'error' } : s))
          );
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split('\n\n');
        buffer = parts.pop() ?? '';
        for (const block of parts) {
          if (block.trim()) {
            processEventBlock(block);
          }
        }
      }
      if (buffer.trim()) {
        processEventBlock(buffer);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unexpected network error during verification.';
      setPipelineError(message);
      setPipelineStages((prev) =>
        prev.map((s) => (s.status === 'running' ? { ...s, status: 'error' } : s))
      );
    } finally {
      setIsVerifying(false);
    }
  }, [imageUrl, caption, isVerifying, imageMimeType, imageName, sourceUrl, exifData, elaMetrics]);

  const navItems: Array<{ id: ActiveView; label: string }> = [
    { id: 'workbench', label: 'Verify' },
    { id: 'archive', label: 'Archive' },
    { id: 'architecture', label: 'How It Works' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1C1917] overflow-x-clip">
      <header className="h-15 bg-[#FFFDF9]/95 backdrop-blur-sm border-b border-[#E6DDD0] px-2.5 sm:px-6 flex items-center justify-between gap-1.5 sm:gap-8 sticky top-0 z-30">
        {/* Zone 1: History Sidebar Toggle + Always-Visible Brand Lockup */}
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 shrink">
          <button
            type="button"
            onClick={() => setHistoryOpen((prev) => !prev)}
            title={historyOpen ? 'Close history sidebar' : 'Open history sidebar'}
            aria-label={historyOpen ? 'Close history sidebar' : 'Open history sidebar'}
            aria-expanded={historyOpen}
            className="p-1.5 sm:p-2 -ml-0.5 sm:-ml-1 text-stone-500 hover:text-[#9A3412] hover:bg-[#F4EFE6] rounded-lg transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C]"
          >
            {historyOpen ? (
              <PanelLeftClose className="h-5 w-5" />
            ) : (
              <PanelLeftOpen className="h-5 w-5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveView('workbench')}
            className="flex items-center gap-1.5 sm:gap-2.5 text-left group min-w-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C]"
          >
            <img
              src="/assets/aistudio/image_1fd03660.png"
              alt="Veritas Lens icon"
              referrerPolicy="no-referrer"
              className="h-7 w-7 sm:h-8.5 sm:w-8.5 rounded-lg object-cover shrink-0 shadow-xs ring-1 ring-[#E6DDD0]"
            />
            <span className="font-display text-[15px] sm:text-[21px] font-semibold tracking-tight text-stone-900 truncate">
              Veritas Lens
            </span>
          </button>
        </div>

        {/* Zone 2: Clean Single-Line Navigation (Desktop & Tablet — mobile uses bottom app tab bar) */}
        <nav
          className="hidden md:flex items-center gap-5 lg:gap-8 h-full overflow-x-auto overflow-y-hidden no-scrollbar"
          aria-label="Primary navigation"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`relative h-full inline-flex items-center text-[15px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C] ${
                  isActive
                    ? 'text-[#9A3412]'
                    : 'text-stone-600 hover:text-stone-950'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2.5px] bg-[#C2410C] rounded-t-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Install App (when available) + Primary Action */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <PWAInstallButton />
          <button
            type="button"
            onClick={handleNewVerification}
            className="px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold sm:font-medium text-white bg-[#C2410C] hover:bg-[#9A3412] rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFFDF9]"
          >
            New Check
          </button>
        </div>
      </header>

      <div className="flex-1 flex min-w-0">
        <Sidebar
          isOpen={historyOpen}
          onClose={() => setHistoryOpen(false)}
          activeView={activeView}
          reports={reports}
          activeReportId={activeReport?.id ?? null}
          onSelectReport={(report) => {
            handleOpenReport(report);
            if (window.innerWidth < 1024) {
              setHistoryOpen(false);
            }
          }}
          onDeleteReport={handleDeleteReport}
          onClearHistory={handleClearHistory}
        />

        <main className="flex-1 min-w-0 px-4 sm:px-8 pt-6 pb-24 md:py-8 max-w-[1420px] w-full mx-auto">
          {activeView === 'workbench' && (
            <div className="space-y-6 sm:space-y-7">
              {/* Minimal Editorial Header + Clean Text Case Switcher */}
              <div className="space-y-3.5 sm:space-y-4">
                <div>
                  <h1 className="font-display text-[26px] sm:text-[34px] leading-tight font-semibold tracking-tight text-stone-900">
                    Verify Visual Claims
                  </h1>
                  <p className="mt-1.5 text-sm sm:text-[15px] text-stone-600">
                    Upload or paste an image with its caption to check authenticity, location, and web evidence.
                  </p>
                </div>

                <div className="flex items-center gap-5 sm:gap-6 border-b border-[#E6DDD0] overflow-x-auto overflow-y-hidden no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
                  {FEATURED_CASES.map((item) => {
                    const isCurrent =
                      imageUrl === item.imagePath && caption === item.caption;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleLoadCase(item)}
                        className={`pb-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                          isCurrent
                            ? 'border-[#C2410C] text-[#9A3412]'
                            : 'border-transparent text-stone-500 hover:text-stone-900'
                        }`}
                      >
                        {item.shortTitle}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2-Column Minimalist Workbench */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
                {/* Left Column: Image + Caption + Quiet Collapsible EXIF */}
                <div className="lg:col-span-5 space-y-5">
                  <ImageForensicViewer
                    imageUrl={imageUrl}
                    imageName={imageName}
                    elaMetrics={elaMetrics}
                    elaLoading={elaLoading}
                    visualRegions={activeReport?.vision.visualRegions ?? []}
                    onFileSelected={handleFileSelected}
                  />

                  <div className="bg-[#FFFDF9] border border-[#E6DDD0] rounded-xl p-4 sm:p-5 space-y-4 shadow-[0_1px_3px_rgba(120,72,36,0.05)]">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <label
                          htmlFor="claim-caption"
                          className="text-sm font-medium text-stone-800"
                        >
                          Caption or Claim
                        </label>
                        <span className="hidden sm:inline font-mono text-xs text-stone-400">
                          Ctrl+Enter
                        </span>
                      </div>
                      <textarea
                        id="claim-caption"
                        rows={3}
                        value={caption}
                        onChange={(e) => setCaption(e.target.value)}
                        onKeyDown={(e) => {
                          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                            e.preventDefault();
                            void handleRunVerification();
                          }
                        }}
                        placeholder="Paste the caption, forward, or headline shared with this image…"
                        className="w-full px-3.5 py-3 text-[15px] text-stone-900 bg-[#FAF6EF] border border-[#E6DDD0] rounded-lg placeholder:text-stone-400 focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#C2410C]/15 focus:border-[#C2410C] leading-relaxed resize-y"
                      />
                    </div>

                    {showSourceInput || sourceUrl ? (
                      <div>
                        <label
                          htmlFor="source-url"
                          className="block text-sm font-medium text-stone-800 mb-1.5"
                        >
                          Source URL
                        </label>
                        <input
                          id="source-url"
                          type="url"
                          value={sourceUrl}
                          onChange={(e) => setSourceUrl(e.target.value)}
                          placeholder="https://example.com/post-or-article"
                          className="w-full px-3.5 py-2.5 text-sm text-stone-900 bg-[#FAF6EF] border border-[#E6DDD0] rounded-lg placeholder:text-stone-400 focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#C2410C]/15 focus:border-[#C2410C]"
                        />
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowSourceInput(true)}
                        className="text-sm text-stone-500 hover:text-[#9A3412] inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Link2 className="h-4 w-4" />
                        <span>Add optional source link</span>
                      </button>
                    )}

                    <div className="flex items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={handleNewVerification}
                        disabled={isVerifying}
                        className="px-4 py-2.5 text-sm font-medium text-stone-700 hover:text-stone-950 bg-[#F4EFE6] hover:bg-[#EAE1D3] rounded-lg transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 disabled:opacity-45"
                      >
                        <RotateCcw className="h-4 w-4" />
                        <span>Reset</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleRunVerification}
                        disabled={!imageUrl || !caption.trim() || isVerifying}
                        className="flex-1 px-4 py-2.5 text-[15px] font-medium text-white bg-[#C2410C] hover:bg-[#9A3412] rounded-lg transition-colors whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-2 shadow-xs disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFFDF9]"
                      >
                        <SearchCheck className="h-4.5 w-4.5" />
                        <span>{isVerifying ? 'Verifying…' : 'Verify Now'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Quiet Collapsible EXIF Bar */}
                  {exifData && (
                    <div className="bg-[#FFFDF9] border border-[#E6DDD0] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(120,72,36,0.05)]">
                      <button
                        type="button"
                        onClick={() => setExifExpanded((prev) => !prev)}
                        className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#FAF5EC] transition-colors"
                      >
                        <div className="flex items-center gap-2 text-sm min-w-0">
                          <span className="font-medium text-stone-900">Photo Metadata</span>
                          <span aria-hidden="true" className="text-stone-300">·</span>
                          <span
                            className={`font-mono text-xs ${
                              exifData.hasExif ? 'text-[#15803D]' : 'text-[#C2410C]'
                            }`}
                          >
                            {exifData.hasExif ? 'Recorded' : 'Stripped'}
                          </span>
                        </div>
                        <ChevronDown
                          className={`h-4.5 w-4.5 text-stone-400 transition-transform ${
                            exifExpanded ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {exifExpanded && (
                        <dl className="px-5 pb-4 pt-2.5 border-t border-[#EFE7DC] space-y-2.5 text-sm">
                          <div className="flex justify-between gap-4">
                            <dt className="text-stone-500">Camera</dt>
                            <dd className="font-mono text-[13px] text-stone-900 text-right">
                              {exifData.make || exifData.model
                                ? `${exifData.make ?? ''} ${exifData.model ?? ''}`.trim()
                                : 'None'}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-4">
                            <dt className="text-stone-500">Date</dt>
                            <dd className="font-mono text-[13px] text-stone-900 tabular-nums text-right">
                              {exifData.dateTimeOriginal
                                ? exifData.dateTimeOriginal.slice(0, 10)
                                : 'Not recorded'}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-4">
                            <dt className="text-stone-500">GPS</dt>
                            <dd className="font-mono text-[13px] text-stone-900 tabular-nums text-right">
                              {exifData.gpsLatitude != null && exifData.gpsLongitude != null
                                ? `${exifData.gpsLatitude.toFixed(4)}, ${exifData.gpsLongitude.toFixed(4)}`
                                : 'Not embedded'}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-4">
                            <dt className="text-stone-500">Size</dt>
                            <dd className="font-mono text-[13px] text-stone-900 tabular-nums text-right">
                              {formatBytes(exifData.fileSizeBytes)}
                              {exifData.width && exifData.height
                                ? ` · ${exifData.width}×${exifData.height}`
                                : ''}
                            </dd>
                          </div>
                        </dl>
                      )}
                    </div>
                  )}
                </div>

                {/* Right Column: Live Progress / Minimal Editorial Verdict Report */}
                <div className="lg:col-span-7">
                  {isVerifying || pipelineError ? (
                    <PipelineProgress stages={pipelineStages} errorMessage={pipelineError} />
                  ) : activeReport ? (
                    <VerdictReport
                      report={activeReport}
                      elaMetrics={elaMetrics}
                      onRunLiveVerification={handleRunVerification}
                      isVerifying={isVerifying}
                    />
                  ) : (
                    <div className="bg-[#FFFDF9] border border-[#E6DDD0] rounded-xl p-6 sm:p-10 shadow-[0_1px_3px_rgba(120,72,36,0.05)]">
                      <h2 className="font-display text-2xl font-semibold text-stone-900">
                        Ready to verify.
                      </h2>
                      <p className="mt-2 text-[15px] text-stone-600 leading-relaxed max-w-lg">
                        Add an image on the left (or press <span className="font-mono text-sm text-[#9A3412]">Ctrl+V</span> to paste), enter the claim shared with it, and select <span className="font-medium text-stone-900">Verify Now</span>.
                      </p>

                      <div className="mt-8 pt-6 border-t border-[#EFE7DC] grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm">
                        <div>
                          <p className="font-medium text-stone-900">01. Visual & OCR</p>
                          <p className="mt-1.5 text-stone-600 leading-relaxed">
                            Reads signs, banners, landmarks, and compression edit maps.
                          </p>
                        </div>
                        <div>
                          <p className="font-medium text-stone-900">02. Metadata</p>
                          <p className="mt-1.5 text-stone-600 leading-relaxed">
                            Checks capture timestamps, GPS coordinates, and editing tags.
                          </p>
                        </div>
                        <div>
                          <p className="font-medium text-stone-900">03. Verdict</p>
                          <p className="mt-1.5 text-stone-600 leading-relaxed">
                            Synthesizes web evidence into a calibrated, transparent audit.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeView === 'archive' && (
            <CaseArchiveView
              reports={reports}
              onOpenReport={handleOpenReport}
              onDeleteReport={handleDeleteReport}
              onClearHistory={handleClearHistory}
              onStartNew={handleNewVerification}
            />
          )}

          {activeView === 'architecture' && (
            <ArchitectureView onOpenWorkbench={() => setActiveView('workbench')} />
          )}
        </main>
      </div>

      {/* Native Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FFFDF9]/95 backdrop-blur-md border-t border-[#E6DDD0] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 h-16">
          <button
            type="button"
            onClick={() => {
              setActiveView('workbench');
              setHistoryOpen(false);
            }}
            className={`flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors ${
              activeView === 'workbench' && !historyOpen
                ? 'text-[#C2410C]'
                : 'text-stone-500'
            }`}
          >
            <ShieldCheck className="h-5 w-5" />
            <span>Verify</span>
          </button>

          <button
            type="button"
            onClick={() => setHistoryOpen((prev) => !prev)}
            className={`flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors ${
              historyOpen ? 'text-[#C2410C]' : 'text-stone-500'
            }`}
          >
            <History className="h-5 w-5" />
            <span>History</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveView('archive');
              setHistoryOpen(false);
            }}
            className={`flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors ${
              activeView === 'archive' && !historyOpen
                ? 'text-[#C2410C]'
                : 'text-stone-500'
            }`}
          >
            <Archive className="h-5 w-5" />
            <span>Archive</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveView('architecture');
              setHistoryOpen(false);
            }}
            className={`flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors ${
              activeView === 'architecture' && !historyOpen
                ? 'text-[#C2410C]'
                : 'text-stone-500'
            }`}
          >
            <Layers className="h-5 w-5" />
            <span>Guide</span>
          </button>
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
}
