import { AlertCircle, CheckCircle2, Circle, Loader2 } from 'lucide-react';
import type { PipelineStageStatus } from '../types/verification';

interface PipelineProgressProps {
  stages: PipelineStageStatus[];
  errorMessage: string | null;
}

export function PipelineProgress({ stages, errorMessage }: PipelineProgressProps) {
  return (
    <div className="bg-[#FFFDF9] border border-[#E6DDD0] rounded-xl p-7 shadow-[0_1px_3px_rgba(120,72,36,0.05)]">
      <div className="pb-5 border-b border-[#EFE7DC]">
        <h2 className="font-display text-2xl font-semibold text-stone-900">
          Verifying Evidence
        </h2>
        <p className="mt-1.5 text-[15px] text-stone-600">
          Checking photo metadata, visual text, claim structure, and external sources.
        </p>
      </div>

      <ol className="mt-4 divide-y divide-[#EFE7DC]">
        {stages.map((stage, idx) => (
          <li key={stage.id} className="py-4 flex items-start gap-3.5">
            <div className="mt-0.5 shrink-0">
              {stage.status === 'completed' ? (
                <CheckCircle2 className="h-5 w-5 text-[#15803D]" />
              ) : stage.status === 'running' ? (
                <Loader2 className="h-5 w-5 text-[#C2410C] animate-spin" />
              ) : stage.status === 'error' ? (
                <AlertCircle className="h-5 w-5 text-[#B91C1C]" />
              ) : (
                <Circle className="h-5 w-5 text-[#D6CBB9]" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[15px] font-medium text-stone-900">
                  <span className="font-mono text-sm text-stone-400 mr-2 tabular-nums">
                    0{idx + 1}
                  </span>
                  {stage.label}
                </p>
                <span
                  className={`text-sm font-mono ${
                    stage.status === 'completed'
                      ? 'text-[#15803D]'
                      : stage.status === 'running'
                      ? 'text-[#C2410C]'
                      : stage.status === 'error'
                      ? 'text-[#B91C1C]'
                      : 'text-stone-400'
                  }`}
                >
                  {stage.status === 'completed'
                    ? 'Done'
                    : stage.status === 'running'
                    ? 'Running'
                    : stage.status === 'error'
                    ? 'Error'
                    : 'Waiting'}
                </span>
              </div>
              {stage.detail && (
                <p className="mt-1.5 text-sm text-stone-600 leading-relaxed">{stage.detail}</p>
              )}
            </div>
          </li>
        ))}
      </ol>

      {errorMessage && (
        <div className="mt-5 p-4 rounded-lg bg-[#FDF2F2] border border-[#F5C6C6] text-[15px] text-[#B91C1C]">
          <p className="font-medium">Verification paused</p>
          <p className="mt-1 text-sm leading-relaxed text-red-900">{errorMessage}</p>
        </div>
      )}
    </div>
  );
}
