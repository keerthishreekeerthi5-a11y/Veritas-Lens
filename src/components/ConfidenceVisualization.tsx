import type { EvidenceWeight, VerdictType } from '../types/verification';

interface ConfidenceVisualizationProps {
  score: number;
  verdict: VerdictType;
  evidenceWeights: EvidenceWeight[];
}

function getVerdictStrokeColor(verdict: VerdictType): string {
  switch (verdict) {
    case 'TRUE':
      return '#15803D';
    case 'MISLEADING':
      return '#C2410C';
    case 'FALSE':
      return '#B91C1C';
    case 'INSUFFICIENT_EVIDENCE':
      return '#78716C';
  }
}

function getCalibrationLabel(score: number): string {
  if (score >= 85) return 'High certainty';
  if (score >= 65) return 'Moderate certainty';
  if (score >= 45) return 'Cautious certainty';
  return 'Low certainty';
}

function getAlignmentColor(alignment: EvidenceWeight['alignment']): string {
  switch (alignment) {
    case 'Supports Claim':
      return '#15803D';
    case 'Contradicts Claim':
      return '#B91C1C';
    default:
      return '#D97706';
  }
}

function getAlignmentShortLabel(alignment: EvidenceWeight['alignment']): string {
  switch (alignment) {
    case 'Supports Claim':
      return 'Supports';
    case 'Contradicts Claim':
      return 'Contradicts';
    default:
      return 'Neutral';
  }
}

export function ConfidenceVisualization({
  score,
  verdict,
  evidenceWeights,
}: ConfidenceVisualizationProps) {
  const safeScore = Number.isFinite(score) ? score : 0;
  const clamped = Math.max(0, Math.min(100, Math.round(safeScore)));
  const strokeColor = getVerdictStrokeColor(verdict);
  const calibration = getCalibrationLabel(clamped);

  // Precision 210-degree arc gauge geometry
  const cx = 92;
  const cy = 88;
  const radius = 66;
  const startAngle = -195; // degrees
  const sweepAngle = 210; // degrees

  const polarToCartesian = (angleDeg: number, r: number) => {
    const rad = (angleDeg * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad),
    };
  };

  const describeArc = (startDeg: number, endDeg: number, r: number) => {
    const start = polarToCartesian(startDeg, r);
    const end = polarToCartesian(endDeg, r);
    const largeArcFlag = endDeg - startDeg <= 180 ? '0' : '1';
    return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArcFlag} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
  };

  const trackPath = describeArc(startAngle, startAngle + sweepAngle, radius);
  const activeEndAngle = startAngle + (sweepAngle * clamped) / 100;
  const activePath =
    clamped > 0 ? describeArc(startAngle, activeEndAngle, radius) : '';
  const needlePoint = polarToCartesian(activeEndAngle, radius);

  const ticks = [0, 25, 50, 75, 100];

  const totalWeight = evidenceWeights.reduce((acc, w) => acc + Math.max(0, w.weightPercent), 0) || 100;

  return (
    <div className="bg-[#FFFDF9] border border-[#E6DDD0] rounded-xl p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-6 items-center">
      {/* Left: Radial Calibration Gauge */}
      <div className="md:col-span-4 flex flex-col items-center justify-center">
        <div className="relative w-[184px] h-[136px]">
          <svg
            viewBox="0 0 184 136"
            className="w-full h-full overflow-visible"
            role="img"
            aria-label={`Verification confidence ${clamped}% — ${calibration}`}
          >
            {/* Outer subtle calibration ticks */}
            {ticks.map((tick) => {
              const angle = startAngle + (sweepAngle * tick) / 100;
              const inner = polarToCartesian(angle, radius + 7);
              const outer = polarToCartesian(angle, radius + 12);
              return (
                <line
                  key={tick}
                  x1={inner.x}
                  y1={inner.y}
                  x2={outer.x}
                  y2={outer.y}
                  stroke={tick <= clamped ? strokeColor : '#D6CBB9'}
                  strokeWidth={tick === 0 || tick === 50 || tick === 100 ? 1.75 : 1.25}
                  strokeLinecap="round"
                  opacity={tick <= clamped ? 0.85 : 0.7}
                />
              );
            })}

            {/* Background Track */}
            <path
              d={trackPath}
              fill="none"
              stroke="#EFE7DC"
              strokeWidth="11"
              strokeLinecap="round"
            />

            {/* Active Confidence Arc */}
            {activePath && (
              <path
                d={activePath}
                fill="none"
                stroke={strokeColor}
                strokeWidth="11"
                strokeLinecap="round"
                className="transition-all duration-700 ease-out"
              />
            )}

            {/* Terminal Marker Dot */}
            <circle
              cx={needlePoint.x}
              cy={needlePoint.y}
              r="4.5"
              fill="#FFFDF9"
              stroke={strokeColor}
              strokeWidth="2.5"
            />

            {/* 0 and 100 End Labels with clean clearance */}
            <text
              x="22"
              y="129"
              textAnchor="middle"
              fill="#78716C"
              fontSize="11"
              fontFamily="JetBrains Mono, monospace"
            >
              0
            </text>
            <text
              x="162"
              y="129"
              textAnchor="middle"
              fill="#78716C"
              fontSize="11"
              fontFamily="JetBrains Mono, monospace"
            >
              100
            </text>
          </svg>

          {/* Centered Percentage & Band */}
          <div className="absolute inset-0 flex flex-col items-center justify-end pb-6 pointer-events-none">
            <span className="font-mono text-3xl font-semibold tracking-tight text-stone-900 tabular-nums leading-none">
              {clamped}%
            </span>
            <span className="mt-1.5 text-xs font-medium text-stone-600">
              {calibration}
            </span>
          </div>
        </div>
      </div>

      {/* Right: Stacked Signal Contribution Breakdown with Clear Full Legends */}
      <div className="md:col-span-8 space-y-3.5 md:border-l md:border-[#EFE7DC] md:pl-6 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-stone-900">
            Confidence Signal Breakdown
          </p>
          <div className="flex items-center gap-3.5 text-xs text-stone-600">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#15803D]" aria-hidden="true" />
              Supports
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#B91C1C]" aria-hidden="true" />
              Contradicts
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#D97706]" aria-hidden="true" />
              Neutral
            </span>
          </div>
        </div>

        {/* Unified Multi-Segment Contribution Bar */}
        <div
          className="h-3 w-full bg-[#F4EFE6] rounded-full overflow-hidden flex gap-[2px] p-[2px]"
          aria-label="Relative contribution of each forensic modality"
        >
          {evidenceWeights.map((w, idx) => {
            const pct = Math.max(4, (Math.max(0, w.weightPercent) / totalWeight) * 100);
            return (
              <div
                key={`${w.modality}-bar-${idx}`}
                title={`${w.modality}: ${w.weightPercent}% (${w.alignment})`}
                style={{
                  width: `${pct}%`,
                  backgroundColor: getAlignmentColor(w.alignment),
                }}
                className="h-full first:rounded-l-full last:rounded-r-full transition-all duration-500"
              />
            );
          })}
        </div>

        {/* Full-Width Single-Column Legend Rows — Zero Truncation */}
        <ul className="divide-y divide-[#F2EAE0]">
          {evidenceWeights.map((w, idx) => (
            <li
              key={`${w.modality}-legend-${idx}`}
              className="py-2 first:pt-0.5 last:pb-0 flex items-center justify-between gap-2.5 sm:gap-4 text-sm"
            >
              <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                <span
                  aria-hidden="true"
                  className="h-3 w-3 rounded-xs shrink-0"
                  style={{ backgroundColor: getAlignmentColor(w.alignment) }}
                />
                <span className="font-medium text-stone-800 leading-snug sm:whitespace-nowrap">
                  {w.modality}
                </span>
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 font-mono text-xs tabular-nums">
                <span className="font-semibold text-stone-900">{w.weightPercent}%</span>
                <span className="text-stone-300" aria-hidden="true">·</span>
                <span
                  style={{ color: getAlignmentColor(w.alignment) }}
                  className="font-semibold sm:min-w-[78px] text-right"
                >
                  {getAlignmentShortLabel(w.alignment)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
