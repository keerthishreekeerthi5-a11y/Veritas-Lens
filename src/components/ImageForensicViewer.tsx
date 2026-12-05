import { useRef, useState } from 'react';
import { Eye, Image as ImageIcon, Layers, ScanSearch, Upload } from 'lucide-react';
import type { ElaMetrics, VisualRegion } from '../types/verification';

export type ViewerMode = 'original' | 'ela' | 'clues';

interface ImageForensicViewerProps {
  imageUrl: string | null;
  imageName: string;
  elaMetrics: ElaMetrics | null;
  elaLoading: boolean;
  visualRegions: VisualRegion[];
  onFileSelected: (file: File) => void;
}

export function ImageForensicViewer({
  imageUrl,
  imageName,
  elaMetrics,
  elaLoading,
  visualRegions,
  onFileSelected,
}: ImageForensicViewerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [viewerMode, setViewerMode] = useState<ViewerMode>('original');
  const [isDragging, setIsDragging] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [selectedRegionIdx, setSelectedRegionIdx] = useState<number | null>(null);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      setImgError(false);
      setSelectedRegionIdx(null);
      onFileSelected(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImgError(false);
      setSelectedRegionIdx(null);
      onFileSelected(file);
    }
    e.target.value = '';
  };

  const activeRegion =
    selectedRegionIdx !== null && visualRegions[selectedRegionIdx]
      ? visualRegions[selectedRegionIdx]
      : null;

  return (
    <div className="bg-[#FFFDF9] border border-[#E6DDD0] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(120,72,36,0.05)]">
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 px-3.5 sm:px-4 py-2.5 sm:py-3 border-b border-[#EFE7DC]">
        {imageUrl ? (
          <div
            className="inline-flex items-center gap-1"
            role="tablist"
            aria-label="Image inspection mode"
          >
            {(
              [
                { id: 'original', label: 'Photo', icon: Eye, disabled: false },
                { id: 'ela', label: 'Edit Map', icon: Layers, disabled: false },
                {
                  id: 'clues',
                  label: `Clues (${visualRegions.length})`,
                  icon: ScanSearch,
                  disabled: visualRegions.length === 0,
                },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = viewerMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  disabled={tab.disabled}
                  onClick={() => setViewerMode(tab.id)}
                  className={`px-2.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 disabled:opacity-35 disabled:cursor-not-allowed ${
                    isActive
                      ? 'bg-[#FFF3E8] text-[#9A3412]'
                      : 'text-stone-500 hover:text-stone-900'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <span className="text-sm font-medium text-stone-600">Visual Evidence</span>
        )}

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="px-2.5 py-1.5 text-sm font-medium text-stone-600 hover:text-[#9A3412] rounded-md hover:bg-[#F4EFE6] transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C]"
        >
          <Upload className="h-4 w-4" />
          <span>{imageUrl ? 'Replace' : 'Upload'}</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`relative aspect-[4/3] w-full bg-[#1C1917] flex items-center justify-center overflow-hidden transition-colors ${
          isDragging ? 'ring-2 ring-inset ring-[#C2410C]' : ''
        }`}
      >
        {!imageUrl ? (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-[#FAF6EF] hover:bg-[#F4EDE1] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C2410C]"
          >
            <div className="h-11 w-11 rounded-xl border border-[#E6DDD0] bg-[#FFFDF9] flex items-center justify-center text-[#C2410C] mb-3">
              <ImageIcon className="h-5 w-5" />
            </div>
            <p className="text-base font-medium text-stone-900">
              Tap to upload, drop, or paste an image
            </p>
            <p className="mt-1.5 text-sm text-stone-500">
              Photo library, JPEG, PNG, or WebP · Keeps EXIF metadata
            </p>
          </button>
        ) : imgError ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#F4EFE6] text-stone-600">
            <ImageIcon className="h-8 w-8 text-stone-400 mb-2" />
            <p className="text-base font-medium text-stone-800">{imageName}</p>
            <p className="text-sm text-stone-500 mt-1">
              Preview unavailable — upload another image to continue.
            </p>
          </div>
        ) : viewerMode === 'ela' ? (
          elaLoading ? (
            <div className="flex flex-col items-center justify-center text-stone-300 text-sm gap-2">
              <div className="h-5 w-5 border-2 border-stone-600 border-t-[#FB923C] rounded-full animate-spin" />
              <span>Computing Edit Map…</span>
            </div>
          ) : elaMetrics ? (
            <img
              src={elaMetrics.elaDataUrl}
              alt={`Error Level Analysis residual map of ${imageName}`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
          ) : (
            <p className="text-sm text-stone-400">Edit map unavailable for this file.</p>
          )
        ) : (
          <div className="relative w-full h-full flex items-center justify-center">
            <img
              src={imageUrl}
              alt={`Submitted visual evidence: ${imageName}`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-contain"
            />

            {viewerMode === 'clues' && visualRegions.length > 0 && (
              <div className="absolute inset-0 pointer-events-none">
                {visualRegions.map((region, idx) => {
                  const isSelected = selectedRegionIdx === idx;
                  const borderColor =
                    region.category === 'OCR'
                      ? 'border-amber-400 bg-amber-400/15'
                      : region.category === 'Anomaly'
                      ? 'border-red-400 bg-red-400/15'
                      : 'border-orange-400 bg-orange-400/15';
                  return (
                    <button
                      key={`${region.label}-${idx}`}
                      type="button"
                      onClick={() => setSelectedRegionIdx(isSelected ? null : idx)}
                      style={{
                        left: `${Math.max(0, Math.min(92, region.x))}%`,
                        top: `${Math.max(0, Math.min(92, region.y))}%`,
                        width: `${Math.max(8, Math.min(100 - region.x, region.width))}%`,
                        height: `${Math.max(8, Math.min(100 - region.y, region.height))}%`,
                      }}
                      className={`pointer-events-auto absolute border-2 rounded-xs transition-opacity ${borderColor} ${
                        isSelected ? 'ring-2 ring-white' : 'hover:opacity-100'
                      }`}
                      title={region.label}
                    >
                      <span className="absolute -top-6 left-0 px-2 py-0.5 text-xs font-mono font-medium text-white bg-stone-950/90 rounded-xs whitespace-nowrap max-w-[220px] truncate">
                        {region.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {viewerMode === 'ela' && elaMetrics && (
        <div className="px-4 py-3.5 bg-[#FAF6EF] border-t border-[#EFE7DC] text-sm">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-stone-700 font-mono text-[13px] tabular-nums">
            <span>Mean {elaMetrics.meanError}</span>
            <span aria-hidden="true" className="text-stone-300">·</span>
            <span>Peak {elaMetrics.peakError}</span>
            <span aria-hidden="true" className="text-stone-300">·</span>
            <span>Uniformity {elaMetrics.uniformityScore}%</span>
          </div>
          <p className="mt-1.5 text-stone-600 leading-relaxed">{elaMetrics.assessment}</p>
        </div>
      )}

      {viewerMode === 'clues' && visualRegions.length > 0 && (
        <div className="px-4 py-3.5 bg-[#FAF6EF] border-t border-[#EFE7DC] text-sm space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {visualRegions.map((region, idx) => (
              <button
                key={`${region.label}-${idx}`}
                type="button"
                onClick={() => setSelectedRegionIdx(selectedRegionIdx === idx ? null : idx)}
                className={`px-3 py-1 text-sm rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedRegionIdx === idx
                    ? 'bg-[#C2410C] text-white'
                    : 'bg-[#FFFDF9] text-stone-700 border border-[#E6DDD0] hover:border-[#C2410C]/40 hover:text-stone-950'
                }`}
              >
                {region.label}
              </button>
            ))}
          </div>
          {activeRegion ? (
            <p className="text-stone-600 leading-relaxed">
              <span className="font-medium text-stone-900">{activeRegion.category}: </span>
              {activeRegion.detail}
            </p>
          ) : (
            <p className="text-stone-500">
              Click any clue above or on the photo to view its forensic note.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
