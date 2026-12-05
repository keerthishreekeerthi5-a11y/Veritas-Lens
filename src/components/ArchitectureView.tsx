interface ArchitectureViewProps {
  onOpenWorkbench: () => void;
}

const PIPELINE_STAGES = [
  {
    num: '01',
    title: 'EXIF Metadata & GPS Geolocation',
    summary:
      'Extracts embedded camera model, capture timestamp, editing software tags, SHA-256 hash, JPEG Error Level Analysis (ELA), and reverse-geocodes EXIF GPS coordinates into verified city and country labels.',
  },
  {
    num: '02',
    title: 'Computer Vision, OCR & Reverse Search',
    summary:
      'Identifies objects, regional landmarks, embedded signage and scripts via OCR, manipulation indicators, and generates reverse image search queries alongside Google Lens, TinEye, and Yandex lookup tools.',
  },
  {
    num: '03',
    title: 'NLP Claim & Entity Extraction',
    summary:
      'Decomposes captions into discrete atomic claims, named entities (people, organizations, locations, dates, events, metrics), claimed timeframe, and neutral search queries before external lookup.',
  },
  {
    num: '04',
    title: 'Real-Time Multi-Source Web Retrieval',
    summary:
      'Searches live internet records in parallel across Google Search Grounding, live Indian & international news/fact-check feeds (PIB India, PIB Fact Check, Gov.in, Alt News, Factly, BOOM, Reuters, AP News, BBC), and DuckDuckGo Reference with automated credibility scoring.',
  },
  {
    num: '05',
    title: 'Evidence-Grounded Verdict Synthesis',
    summary:
      'Compares extracted claims directly against retrieved external articles, visual clues, and metadata across five axes (Temporal, Geographical, Contextual, Manipulation, Source) to generate calibrated verdicts with verbatim citations.',
  },
];

const TRUSTED_SOURCES = [
  {
    tier: 'Primary / Official (95–98/100)',
    color: 'text-[#15803D]',
    outlets: 'PIB India (pib.gov.in), PIB Fact Check, Indian Government Portals (.gov.in / .nic.in), ISRO, RBI, IMD, NASA, WHO',
  },
  {
    tier: 'Certified Fact-Checkers (92–96/100)',
    color: 'text-[#9A3412]',
    outlets: 'Alt News, Factly, BOOM Live, Vishvas News, Newschecker, AFP Fact Check, Snopes, Full Fact',
  },
  {
    tier: 'Established Wire & News (85–92/100)',
    color: 'text-stone-800',
    outlets: 'Reuters, AP News, BBC, The Hindu, The Indian Express, PTI, Livemint, NDTV, Hindustan Times',
  },
  {
    tier: 'Open Reference & Context (62–78/100)',
    color: 'text-stone-600',
    outlets: 'DuckDuckGo Instant Reference, Wikipedia, OpenStreetMap Nominatim Geolocation, General Web Indexing',
  },
];

const VERDICT_RUBRIC = [
  {
    verdict: 'TRUE',
    color: 'text-[#15803D]',
    criteria:
      'Retrieved authoritative external articles, visual cues, and metadata consistently corroborate the core factual claims without distortion.',
  },
  {
    verdict: 'MISLEADING',
    color: 'text-[#C2410C]',
    criteria:
      'Real or plausible imagery paired with an outdated date, wrong location, exaggerated scale, or missing context documented by external sources.',
  },
  {
    verdict: 'FALSE',
    color: 'text-[#B91C1C]',
    criteria:
      'Direct contradiction between caption assertions and official announcements, certified fact-checks (PIB, Alt News, Factly), OCR text, EXIF provenance, or visual integrity.',
  },
  {
    verdict: 'INSUFFICIENT EVIDENCE',
    color: 'text-stone-500',
    criteria:
      'Neither live external retrieval nor visual/EXIF forensics provide decisive proof—prevents guessing purely from AI training memory.',
  },
];

export function ArchitectureView({ onOpenWorkbench }: ArchitectureViewProps) {
  return (
    <div className="space-y-6 sm:space-y-8 max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-xl">
          <h1 className="font-display text-[26px] sm:text-[34px] leading-tight font-semibold tracking-tight text-stone-900">
            How Verification Works
          </h1>
          <p className="mt-1.5 text-sm sm:text-[15px] text-stone-600 leading-relaxed">
            Every submitted image and caption passes through five modular stages backed by real-time external evidence retrieval—never relying on AI training memory alone.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenWorkbench}
          className="px-4 py-2 text-sm font-medium text-white bg-[#C2410C] hover:bg-[#9A3412] rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-xs"
        >
          Open Workbench
        </button>
      </div>

      <section className="bg-[#FFFDF9] border border-[#E6DDD0] rounded-xl p-5 sm:p-7 shadow-[0_1px_3px_rgba(120,72,36,0.05)]">
        <div className="hidden md:block overflow-x-auto pb-2">
          <svg
            viewBox="0 0 1040 124"
            className="w-full min-w-[740px] h-auto"
            role="img"
            aria-label="Five-stage multimodal verification pipeline diagram"
          >
            <defs>
              <marker
                id="flow-arrow-min"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#C2410C" />
              </marker>
            </defs>

            {[
              { x: 6, label: '01. EXIF & GPS', sub: 'Headers · Geocode' },
              { x: 216, label: '02. Vision & OCR', sub: 'Objects · Reverse' },
              { x: 426, label: '03. NLP Claims', sub: 'Entities · Queries' },
              { x: 636, label: '04. Live Web', sub: 'PIB · News · DDG' },
              { x: 846, label: '05. Verdict', sub: 'Cited Audit' },
            ].map((node, idx) => (
              <g key={node.label}>
                <rect
                  x={node.x}
                  y={16}
                  width={186}
                  height={84}
                  rx={10}
                  fill={idx === 4 ? '#FFF3E8' : '#FFFDF9'}
                  stroke={idx === 4 ? '#C2410C' : '#E6DDD0'}
                  strokeWidth={1.35}
                />
                <text
                  x={node.x + 18}
                  y={52}
                  fill={idx === 4 ? '#9A3412' : '#1C1917'}
                  fontSize="14.5"
                  fontWeight="600"
                  fontFamily="Fraunces, Georgia, serif"
                >
                  {node.label}
                </text>
                <text
                  x={node.x + 18}
                  y={76}
                  fill="#78716C"
                  fontSize="11.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {node.sub}
                </text>

                {idx < 4 && (
                  <line
                    x1={node.x + 186}
                    y1={58}
                    x2={node.x + 208}
                    y2={58}
                    stroke="#D6CBB9"
                    strokeWidth="1.5"
                    markerEnd="url(#flow-arrow-min)"
                  />
                )}
              </g>
            ))}
          </svg>
        </div>

        <div className="md:mt-6 md:pt-6 md:border-t md:border-[#EFE7DC] divide-y divide-[#EFE7DC]">
          {PIPELINE_STAGES.map((stage) => (
            <div
              key={stage.num}
              className="py-4 first:pt-0 md:first:pt-4 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-3"
            >
              <div className="md:col-span-4">
                <p className="text-[15px] font-medium text-stone-900">
                  <span className="font-mono text-sm text-[#C2410C] mr-2.5">{stage.num}</span>
                  {stage.title}
                </p>
              </div>
              <p className="md:col-span-8 text-sm text-stone-600 leading-relaxed">
                {stage.summary}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-[#FFFDF9] border border-[#E6DDD0] rounded-xl p-5 sm:p-7 shadow-[0_1px_3px_rgba(120,72,36,0.05)]">
        <h2 className="font-display text-xl font-semibold text-stone-900 mb-4">
          Real-Time Evidence & Credibility Sources
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-5 pt-4 border-t border-[#EFE7DC]">
          {TRUSTED_SOURCES.map((group) => (
            <div key={group.tier} className="space-y-1.5">
              <p className={`font-mono text-sm font-semibold ${group.color}`}>{group.tier}</p>
              <p className="text-sm text-stone-600 leading-relaxed">{group.outlets}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-[#FFFDF9] border border-[#E6DDD0] rounded-xl p-5 sm:p-7 shadow-[0_1px_3px_rgba(120,72,36,0.05)]">
        <h2 className="font-display text-xl font-semibold text-stone-900 mb-4">
          Verdict Standards
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-5 pt-4 border-t border-[#EFE7DC]">
          {VERDICT_RUBRIC.map((item) => (
            <div key={item.verdict} className="space-y-1.5">
              <p className={`font-mono text-sm font-semibold ${item.color}`}>{item.verdict}</p>
              <p className="text-sm text-stone-600 leading-relaxed">{item.criteria}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
