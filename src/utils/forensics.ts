import exifr from 'exifr';
import type { ElaMetrics, ExifMetadata, VerificationReport } from '../types/verification';

async function computeSha256(buffer: ArrayBuffer): Promise<string> {
  try {
    const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return '';
  }
}

function getImageDimensions(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve({ width: 0, height: 0 });
    img.src = url;
  });
}

export async function extractExifFromBlob(
  blob: Blob,
  fileName: string,
  dataUrl: string,
  presetExif?: Partial<ExifMetadata>
): Promise<ExifMetadata> {
  const arrayBuffer = await blob.arrayBuffer();
  const [sha256, dims] = await Promise.all([
    computeSha256(arrayBuffer),
    getImageDimensions(dataUrl),
  ]);

  let parsed: Record<string, unknown> | null = null;
  try {
    parsed = (await exifr.parse(arrayBuffer, {
      gps: true,
      tiff: true,
      exif: true,
    })) as Record<string, unknown> | null;
  } catch {
    parsed = null;
  }

  const hasNativeExif = Boolean(parsed && Object.keys(parsed).length > 0);
  const forensicFlags: string[] = [];

  const formatExposure = (val: unknown): string | undefined => {
    if (typeof val !== 'number' || val <= 0) return undefined;
    if (val >= 1) return `${val.toFixed(1)}s`;
    return `1/${Math.round(1 / val)}s`;
  };

  const baseMetadata: ExifMetadata = {
    hasExif: hasNativeExif,
    fileName,
    fileSizeBytes: blob.size,
    mimeType: blob.type || 'image/jpeg',
    sha256: sha256 ? sha256.slice(0, 24) : undefined,
    width: dims.width || undefined,
    height: dims.height || undefined,
    make: parsed?.Make ? String(parsed.Make) : undefined,
    model: parsed?.Model ? String(parsed.Model) : undefined,
    software: parsed?.Software ? String(parsed.Software) : undefined,
    dateTimeOriginal:
      parsed?.DateTimeOriginal instanceof Date
        ? parsed.DateTimeOriginal.toISOString()
        : typeof parsed?.DateTimeOriginal === 'string'
        ? parsed.DateTimeOriginal
        : undefined,
    modifyDate:
      parsed?.ModifyDate instanceof Date
        ? parsed.ModifyDate.toISOString()
        : typeof parsed?.ModifyDate === 'string'
        ? parsed.ModifyDate
        : undefined,
    gpsLatitude: typeof parsed?.latitude === 'number' ? Number(parsed.latitude.toFixed(6)) : undefined,
    gpsLongitude:
      typeof parsed?.longitude === 'number' ? Number(parsed.longitude.toFixed(6)) : undefined,
    gpsAltitude: typeof parsed?.GPSAltitude === 'number' ? Math.round(parsed.GPSAltitude) : undefined,
    exposureTime: formatExposure(parsed?.ExposureTime),
    fNumber: typeof parsed?.FNumber === 'number' ? `f/${parsed.FNumber}` : undefined,
    iso: typeof parsed?.ISO === 'number' ? parsed.ISO : undefined,
    focalLength: typeof parsed?.FocalLength === 'number' ? `${parsed.FocalLength}mm` : undefined,
    colorSpace: parsed?.ColorSpace ? String(parsed.ColorSpace) : undefined,
    forensicFlags,
  };

  if (presetExif) {
    return {
      ...baseMetadata,
      ...presetExif,
      fileName,
      fileSizeBytes: blob.size,
      mimeType: blob.type || 'image/jpeg',
      sha256: baseMetadata.sha256,
      width: dims.width || presetExif.width,
      height: dims.height || presetExif.height,
      forensicFlags: [...(presetExif.forensicFlags ?? [])],
    };
  }

  if (!baseMetadata.hasExif) {
    baseMetadata.forensicFlags.push(
      'No EXIF metadata embedded — headers may have been stripped by messaging apps, social platforms, or image re-uploads.'
    );
  }
  if (baseMetadata.software) {
    const sw = baseMetadata.software.toLowerCase();
    if (
      sw.includes('photoshop') ||
      sw.includes('gimp') ||
      sw.includes('lightroom') ||
      sw.includes('canva') ||
      sw.includes('snapseed')
    ) {
      baseMetadata.forensicFlags.push(
        `Image software tag indicates post-processing (${baseMetadata.software}).`
      );
    }
  }
  if (
    baseMetadata.dateTimeOriginal &&
    baseMetadata.modifyDate &&
    baseMetadata.dateTimeOriginal !== baseMetadata.modifyDate
  ) {
    baseMetadata.forensicFlags.push(
      'Modification timestamp differs from original camera capture timestamp.'
    );
  }

  return baseMetadata;
}

export async function computeErrorLevelAnalysis(
  imageUrl: string,
  jpegQuality = 0.9,
  scaleFactor = 14
): Promise<ElaMetrics> {
  const loadImg = (src: string): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
      img.src = src;
    });

  const originalImg = await loadImg(imageUrl);
  const maxDim = 760;
  const ratio = Math.min(
    1,
    maxDim / Math.max(originalImg.naturalWidth, originalImg.naturalHeight, 1)
  );
  const width = Math.max(1, Math.round(originalImg.naturalWidth * ratio));
  const height = Math.max(1, Math.round(originalImg.naturalHeight * ratio));

  const origCanvas = document.createElement('canvas');
  origCanvas.width = width;
  origCanvas.height = height;
  const origCtx = origCanvas.getContext('2d', { willReadFrequently: true });
  if (!origCtx) {
    throw new Error('Canvas 2D context unavailable for ELA computation.');
  }
  origCtx.drawImage(originalImg, 0, 0, width, height);
  const origData = origCtx.getImageData(0, 0, width, height);

  const recompressedDataUrl = origCanvas.toDataURL('image/jpeg', jpegQuality);
  const recompressedImg = await loadImg(recompressedDataUrl);

  const recompCanvas = document.createElement('canvas');
  recompCanvas.width = width;
  recompCanvas.height = height;
  const recompCtx = recompCanvas.getContext('2d', { willReadFrequently: true });
  if (!recompCtx) {
    throw new Error('Canvas 2D context unavailable for ELA recomputation.');
  }
  recompCtx.drawImage(recompressedImg, 0, 0, width, height);
  const recompData = recompCtx.getImageData(0, 0, width, height);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = width;
  outCanvas.height = height;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) {
    throw new Error('Canvas 2D context unavailable for ELA output.');
  }
  const outImgData = outCtx.createImageData(width, height);

  let sumDiff = 0;
  let maxDiff = 0;
  let highResidualCount = 0;
  const totalPixels = width * height;

  for (let i = 0; i < origData.data.length; i += 4) {
    const dr = Math.abs(origData.data[i] - recompData.data[i]);
    const dg = Math.abs(origData.data[i + 1] - recompData.data[i + 1]);
    const db = Math.abs(origData.data[i + 2] - recompData.data[i + 2]);
    const avg = (dr + dg + db) / 3;

    sumDiff += avg;
    if (avg > maxDiff) maxDiff = avg;
    if (avg > 14) highResidualCount++;

    outImgData.data[i] = Math.min(255, Math.round(dr * scaleFactor));
    outImgData.data[i + 1] = Math.min(255, Math.round(dg * scaleFactor));
    outImgData.data[i + 2] = Math.min(255, Math.round(db * scaleFactor));
    outImgData.data[i + 3] = 255;
  }

  outCtx.putImageData(outImgData, 0, 0);
  const meanError = sumDiff / Math.max(1, totalPixels);
  const anomalyRatio = highResidualCount / Math.max(1, totalPixels);
  const uniformityScore = Math.max(0, Math.min(100, Math.round((1 - anomalyRatio * 2.5) * 100)));

  let assessment = 'Compression error residuals are largely uniform across natural edges.';
  if (anomalyRatio > 0.08 || meanError > 8.5) {
    assessment =
      'Elevated localized JPEG residuals detected — inspect bright regions for potential compositing, text overlays, or double compression.';
  } else if (meanError < 1.8) {
    assessment =
      'Very low residual variance — consistent with prior social-media re-encoding or smooth synthetic graphics.';
  }

  return {
    elaDataUrl: outCanvas.toDataURL('image/png'),
    meanError: Number(meanError.toFixed(2)),
    peakError: Number(maxDiff.toFixed(1)),
    uniformityScore,
    assessment,
  };
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / Math.pow(1024, idx)).toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

export function downloadTextFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function buildShareableSummary(report: VerificationReport): string {
  const verdictDisplay =
    report.verdict === 'INSUFFICIENT_EVIDENCE' ? 'INSUFFICIENT EVIDENCE' : report.verdict;
  const topSource = report.webSources[0] ? `\nSource: ${report.webSources[0].uri}` : '';
  return [
    `Fact-Check Verdict: ${verdictDisplay} (${report.confidenceScore}% confidence)`,
    `Claim: "${report.caption}"`,
    `Summary: ${report.executiveSummary}${topSource}`,
    `Checked via Veritas Lens (${report.id})`,
  ].join('\n');
}

export function exportReportMarkdown(report: VerificationReport): string {
  const lines: string[] = [
    `# Veritas Lens Fact Verification Report — ${report.id}`,
    '',
    `- **Verdict:** ${report.verdict}`,
    `- **Confidence Score:** ${report.confidenceScore}%`,
    `- **Verified At:** ${new Date(report.createdAt).toLocaleString()}`,
    `- **Image File:** ${report.imageName}`,
    report.sourceUrl ? `- **Submitted Source URL:** ${report.sourceUrl}` : '',
    '',
    '## Caption Under Investigation',
    `> ${report.caption}`,
    '',
    '## Executive Summary',
    report.executiveSummary,
    '',
    '## Discrepancy Matrix',
    '| Category | Severity | Caption Assertion | Observed Evidence |',
    '| --- | --- | --- | --- |',
    ...report.discrepancies.map(
      (d) =>
        `| ${d.category} | ${d.severity} | ${d.captionAssertion.replace(/\|/g, '\\|')} | ${d.observedEvidence.replace(/\|/g, '\\|')} |`
    ),
    '',
    '## Extracted Claims',
    ...report.nlp.atomicClaims.map(
      (c) => `- **[${c.status}]** ${c.statement} — ${c.evidenceNote}`
    ),
    '',
    '## Vision & OCR Forensics',
    report.vision.sceneSummary,
    '',
    report.vision.ocrText.length > 0
      ? `**OCR Extracted Text:** ${report.vision.ocrText.join(' · ')}`
      : '**OCR Extracted Text:** None detected',
    '',
    '## Web Grounding Sources',
    report.retrievalMeta
      ? `_Retrieved live (${new Date(report.retrievalMeta.retrievedAt).toLocaleString()}) via ${report.retrievalMeta.channelsUsed.join(', ') || 'external web search'}_`
      : '',
    ...(report.webSources.length > 0
      ? report.webSources.map(
          (s) =>
            `- [${s.title}](${s.uri}) (${s.stance} · ${s.credibilityTier}${
              typeof s.credibilityScore === 'number' ? ` ${s.credibilityScore}/100` : ''
            }) — ${s.relevanceNote}`
        )
      : ['- No external web sources returned.']),
    '',
    '## Detailed Forensic Rationale',
    report.detailedRationale,
  ];
  return lines.filter((line) => line !== undefined).join('\n');
}
