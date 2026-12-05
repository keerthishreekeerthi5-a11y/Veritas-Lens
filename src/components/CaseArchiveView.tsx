import { useMemo, useState } from 'react';
import { ArrowUpRight, Search, Trash2 } from 'lucide-react';
import type { VerificationReport, VerdictType } from '../types/verification';

interface CaseArchiveViewProps {
  reports: VerificationReport[];
  onOpenReport: (report: VerificationReport) => void;
  onDeleteReport: (id: string) => void;
  onClearHistory: () => void;
  onStartNew: () => void;
}

type VerdictFilter = 'ALL' | VerdictType;

function verdictColor(verdict: VerdictType): string {
  switch (verdict) {
    case 'TRUE':
      return 'text-[#15803D]';
    case 'MISLEADING':
      return 'text-[#C2410C]';
    case 'FALSE':
      return 'text-[#B91C1C]';
    case 'INSUFFICIENT_EVIDENCE':
      return 'text-stone-500';
  }
}

function verdictBarColor(verdict: VerdictType): string {
  switch (verdict) {
    case 'TRUE':
      return 'bg-[#15803D]';
    case 'MISLEADING':
      return 'bg-[#C2410C]';
    case 'FALSE':
      return 'bg-[#B91C1C]';
    case 'INSUFFICIENT_EVIDENCE':
      return 'bg-stone-400';
  }
}

function verdictLabel(verdict: VerdictType): string {
  switch (verdict) {
    case 'TRUE':
      return 'True';
    case 'MISLEADING':
      return 'Misleading';
    case 'FALSE':
      return 'False';
    case 'INSUFFICIENT_EVIDENCE':
      return 'Insufficient';
  }
}

export function CaseArchiveView({
  reports,
  onOpenReport,
  onDeleteReport,
  onClearHistory,
  onStartNew,
}: CaseArchiveViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<VerdictFilter>('ALL');
  const [confirmClear, setConfirmClear] = useState(false);

  const counts = useMemo(() => {
    return {
      total: reports.length,
      TRUE: reports.filter((r) => r.verdict === 'TRUE').length,
      MISLEADING: reports.filter((r) => r.verdict === 'MISLEADING').length,
      FALSE: reports.filter((r) => r.verdict === 'FALSE').length,
      INSUFFICIENT_EVIDENCE: reports.filter((r) => r.verdict === 'INSUFFICIENT_EVIDENCE').length,
    };
  }, [reports]);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reports.filter((r) => {
      if (filter !== 'ALL' && r.verdict !== filter) return false;
      if (!q) return true;
      return (
        r.id.toLowerCase().includes(q) ||
        r.caption.toLowerCase().includes(q) ||
        r.executiveSummary.toLowerCase().includes(q) ||
        r.imageName.toLowerCase().includes(q)
      );
    });
  }, [reports, searchQuery, filter]);

  const filterButtons: Array<{ id: VerdictFilter; label: string }> = [
    { id: 'ALL', label: `All (${counts.total})` },
    { id: 'TRUE', label: `True (${counts.TRUE})` },
    { id: 'MISLEADING', label: `Misleading (${counts.MISLEADING})` },
    { id: 'FALSE', label: `False (${counts.FALSE})` },
    { id: 'INSUFFICIENT_EVIDENCE', label: `Insufficient (${counts.INSUFFICIENT_EVIDENCE})` },
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] sm:text-[34px] leading-tight font-semibold tracking-tight text-stone-900">
            Case Archive
          </h1>
          <p className="mt-1.5 text-sm sm:text-[15px] text-stone-600">
            {counts.total} audited · {counts.FALSE + counts.MISLEADING} flagged false or misleading · {counts.TRUE} verified true
          </p>
        </div>

        {reports.length > 0 &&
          (confirmClear ? (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onClearHistory();
                  setConfirmClear(false);
                }}
                className="px-4 py-2 text-sm font-medium text-white bg-[#B91C1C] hover:bg-red-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Confirm Delete All
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-4 py-2 text-sm font-medium text-stone-700 bg-[#FFFDF9] border border-[#E6DDD0] hover:bg-[#F4EFE6] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="text-sm font-medium text-stone-500 hover:text-[#B91C1C] transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
            >
              <Trash2 className="h-4 w-4" />
              <span>Delete history</span>
            </button>
          ))}
      </div>

      <div className="bg-[#FFFDF9] border border-[#E6DDD0] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(120,72,36,0.05)]">
        <div className="px-4 sm:px-6 border-b border-[#EFE7DC] flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-5 sm:gap-6 overflow-x-auto overflow-y-hidden no-scrollbar w-full sm:w-auto">
            {filterButtons.map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setFilter(btn.id)}
                className={`py-3.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  filter === btn.id
                    ? 'border-[#C2410C] text-[#9A3412]'
                    : 'border-transparent text-stone-500 hover:text-stone-900'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-68 pb-3 sm:py-2.5">
            <Search className="h-4 w-4 text-stone-400 absolute left-3 top-2.5 sm:top-1/2 sm:-translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search claim or ID…"
              aria-label="Search verification archive"
              className="w-full pl-9 pr-3.5 py-2 text-sm bg-[#FAF6EF] border border-[#E6DDD0] rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:bg-[#FFFDF9] focus:ring-2 focus:ring-[#C2410C]/15 focus:border-[#C2410C]"
            />
          </div>
        </div>

        {filteredReports.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <p className="text-base font-medium text-stone-900">
              {reports.length === 0
                ? 'Verification history is empty'
                : 'No matching verification cases'}
            </p>
            <p className="mt-1.5 text-sm text-stone-500">
              {reports.length === 0
                ? 'Run a new check to start building your archive.'
                : 'Try clearing your filter or search query.'}
            </p>
            <button
              type="button"
              onClick={onStartNew}
              className="mt-4 px-4 py-2 text-sm font-medium text-white bg-[#C2410C] hover:bg-[#9A3412] rounded-lg transition-colors"
            >
              New Check
            </button>
          </div>
        ) : (
          <>
            {/* Mobile Card List (Phones) */}
            <ul className="md:hidden divide-y divide-[#EFE7DC]">
              {filteredReports.map((report) => (
                <li key={report.id} className="p-4 space-y-3">
                  <button
                    type="button"
                    onClick={() => onOpenReport(report)}
                    className="flex items-start gap-3 text-left w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C] rounded-lg"
                  >
                    <img
                      src={report.imageUrl}
                      alt={report.imageName}
                      referrerPolicy="no-referrer"
                      className="h-14 w-16 object-cover rounded-lg border border-[#E6DDD0] shrink-0 bg-[#F4EFE6]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-xs text-stone-500">
                        <span className="font-mono tabular-nums">{report.id}</span>
                        <span className="font-mono tabular-nums">
                          {new Date(report.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="mt-1 text-[15px] font-medium text-stone-900 line-clamp-2 leading-snug">
                        {report.caption}
                      </p>
                      <p className="mt-0.5 text-xs text-stone-500 truncate">
                        {report.nlp.claimedLocation}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`text-sm font-semibold ${verdictColor(report.verdict)}`}>
                        {verdictLabel(report.verdict)}
                      </span>
                      <div className="w-16 h-1.5 bg-[#EFE7DC] rounded-full overflow-hidden shrink-0">
                        <div
                          className={`h-full rounded-full ${verdictBarColor(report.verdict)}`}
                          style={{ width: `${Math.min(100, report.confidenceScore)}%` }}
                        />
                      </div>
                      <span className="font-mono text-xs text-stone-700 tabular-nums">
                        {report.confidenceScore}%
                      </span>
                    </div>

                    <div className="inline-flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenReport(report)}
                        className="px-2.5 py-1.5 text-sm font-medium text-[#C2410C] hover:bg-[#FFF3E8] rounded-md inline-flex items-center gap-1"
                      >
                        <span>Open</span>
                        <ArrowUpRight className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteReport(report.id)}
                        title="Delete from history"
                        aria-label={`Delete case ${report.id}`}
                        className="p-2 text-stone-400 hover:text-[#B91C1C] transition-colors rounded-md"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            {/* Desktop & Tablet Data Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EFE7DC] text-xs text-stone-500">
                    <th className="py-3.5 pl-6 pr-4 font-medium">ID</th>
                    <th className="py-3.5 px-4 font-medium">Evidence & Claim</th>
                    <th className="py-3.5 px-4 font-medium">Verdict</th>
                    <th className="py-3.5 px-4 font-medium text-right">Confidence</th>
                    <th className="py-3.5 px-4 font-medium text-right">Date</th>
                    <th className="py-3.5 pl-4 pr-6 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE7DC] text-sm">
                  {filteredReports.map((report) => (
                    <tr key={report.id} className="hover:bg-[#FAF5EC] transition-colors group">
                      <td className="py-4 pl-6 pr-4 font-mono text-[13px] text-stone-500 whitespace-nowrap tabular-nums">
                        {report.id}
                      </td>
                      <td className="py-4 px-4 max-w-md">
                        <button
                          type="button"
                          onClick={() => onOpenReport(report)}
                          className="flex items-center gap-3.5 text-left w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C] rounded"
                        >
                          <img
                            src={report.imageUrl}
                            alt={report.imageName}
                            referrerPolicy="no-referrer"
                            className="h-10 w-14 object-cover rounded-md border border-[#E6DDD0] shrink-0 bg-[#F4EFE6]"
                          />
                          <div className="min-w-0">
                            <p className="text-[15px] font-medium text-stone-900 truncate group-hover:text-[#9A3412]">
                              {report.caption}
                            </p>
                            <p className="mt-0.5 text-xs text-stone-500 truncate">
                              {report.nlp.claimedLocation}
                            </p>
                          </div>
                        </button>
                      </td>
                      <td
                        className={`py-4 px-4 text-sm font-semibold whitespace-nowrap ${verdictColor(
                          report.verdict
                        )}`}
                      >
                        {verdictLabel(report.verdict)}
                      </td>
                      <td className="py-4 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2.5 justify-end">
                          <div className="w-16 h-1.5 bg-[#EFE7DC] rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${verdictBarColor(report.verdict)}`}
                              style={{ width: `${Math.min(100, report.confidenceScore)}%` }}
                            />
                          </div>
                          <span className="font-mono text-sm text-stone-800 tabular-nums w-9 text-right">
                            {report.confidenceScore}%
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-4 font-mono text-[13px] text-stone-500 text-right whitespace-nowrap tabular-nums">
                        {new Date(report.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-4 pl-4 pr-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenReport(report)}
                            className="px-2.5 py-1 text-sm font-medium text-stone-600 hover:text-[#C2410C] inline-flex items-center gap-1"
                          >
                            <span>Open</span>
                            <ArrowUpRight className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteReport(report.id)}
                            title="Delete from history"
                            aria-label={`Delete case ${report.id}`}
                            className="p-1.5 text-stone-400 hover:text-[#B91C1C] transition-colors rounded-md"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
