import { useState } from 'react';
import { PanelLeftClose, Trash2 } from 'lucide-react';
import type { VerificationReport, VerdictType } from '../types/verification';

export type ActiveView = 'workbench' | 'archive' | 'architecture';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  activeView: ActiveView;
  reports: VerificationReport[];
  activeReportId: string | null;
  onSelectReport: (report: VerificationReport) => void;
  onDeleteReport: (id: string) => void;
  onClearHistory: () => void;
}

function getVerdictTextColor(verdict: VerdictType): string {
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

function formatShortVerdict(verdict: VerdictType): string {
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

export function Sidebar({
  isOpen,
  onClose,
  activeView,
  reports,
  activeReportId,
  onSelectReport,
  onDeleteReport,
  onClearHistory,
}: SidebarProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  if (!isOpen) {
    return null;
  }

  const handleConfirmClear = () => {
    onClearHistory();
    setConfirmClear(false);
  };

  const historyPanel = (
    <div className="flex h-full flex-col bg-[#FFFDF9] border-r border-[#E6DDD0]">
      <div className="flex items-center justify-between gap-2 px-4 py-3.5 border-b border-[#EFE7DC] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-sm font-semibold text-stone-800 truncate">
            Recent History
          </h2>
          <span className="font-mono text-xs text-stone-400 tabular-nums">
            {reports.length}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {reports.length > 0 && !confirmClear && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="text-xs font-medium text-stone-500 hover:text-[#B91C1C] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C] rounded"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            title="Close history sidebar"
            aria-label="Close history sidebar"
            className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-[#F4EFE6] rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C]"
          >
            <PanelLeftClose className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {confirmClear && reports.length > 0 && (
          <div className="mb-3 p-3.5 rounded-lg bg-[#FAF5EC] border border-[#E6DDD0] space-y-2.5">
            <p className="text-xs text-stone-700 leading-relaxed">
              Delete all {reports.length} verification record{reports.length === 1 ? '' : 's'} from history?
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleConfirmClear}
                className="flex-1 px-2.5 py-1.5 text-xs font-medium text-white bg-[#B91C1C] hover:bg-red-800 rounded-md transition-colors whitespace-nowrap"
              >
                Delete all
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="flex-1 px-2.5 py-1.5 text-xs font-medium text-stone-700 bg-[#FFFDF9] border border-[#E6DDD0] hover:bg-[#F4EFE6] rounded-md transition-colors whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {reports.length === 0 ? (
          <p className="px-2 py-4 text-sm text-stone-400 leading-relaxed">
            No recent checks. Verified reports appear here.
          </p>
        ) : (
          <ul className="space-y-1">
            {reports.slice(0, 15).map((report) => {
              const isSelected = activeView === 'workbench' && activeReportId === report.id;
              return (
                <li
                  key={report.id}
                  className={`group flex items-start gap-1 rounded-lg transition-colors ${
                    isSelected
                      ? 'bg-[#FFF3E8] ring-1 ring-inset ring-[#F3D2B8]'
                      : 'hover:bg-[#F6F1E8]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectReport(report)}
                    className="flex-1 min-w-0 text-left px-2.5 py-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C]"
                  >
                    <p
                      className={`text-sm font-medium truncate ${
                        isSelected ? 'text-[#7C2D12]' : 'text-stone-900'
                      }`}
                    >
                      {report.caption}
                    </p>
                    <div className="mt-1 flex items-center gap-1.5 text-xs text-stone-500">
                      <span className={`font-medium ${getVerdictTextColor(report.verdict)}`}>
                        {formatShortVerdict(report.verdict)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{report.confidenceScore}%</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteReport(report.id);
                    }}
                    title="Delete from history"
                    aria-label={`Delete ${report.id} from verification history`}
                    className="mt-2.5 mr-1.5 p-1.5 text-stone-400 hover:text-[#B91C1C] hover:bg-[#FFFDF9] rounded-md opacity-70 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Collapsible History Sidebar */}
      <aside
        aria-label="Verification history"
        className="hidden lg:block w-72 shrink-0 h-[calc(100vh-3.75rem)] sticky top-15"
      >
        {historyPanel}
      </aside>

      {/* Mobile Slide-Over History Drawer */}
      <div className="fixed inset-0 top-15 z-40 lg:hidden flex">
        <div
          className="fixed inset-0 top-15 bg-stone-950/30 backdrop-blur-[1px]"
          onClick={onClose}
          aria-hidden="true"
        />
        <aside
          aria-label="Verification history"
          className="relative z-10 w-72 max-w-[85vw] h-full shadow-xl"
        >
          {historyPanel}
        </aside>
      </div>
    </>
  );
}
