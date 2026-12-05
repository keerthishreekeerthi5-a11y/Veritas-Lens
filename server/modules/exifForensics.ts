import exifr from 'exifr';

export interface ServerExifMetadata {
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

/**
 * Reverse-geocodes verified EXIF GPS coordinates into a human-readable place label
 * using OpenStreetMap Nominatim (strictly validated numeric coordinates, hardcoded host).
 */
export async function reverseGeocodeCoordinates(
  latitude: number,
  longitude: number
): Promise<string | undefined> {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return undefined;
  }

  try {
    const params = new URLSearchParams({
      format: 'jsonv2',
      lat: latitude.toFixed(6),
      lon: longitude.toFixed(6),
      zoom: '10',
      'accept-language': 'en',
    });

    const resp = await fetch(`https://nominatim.openstreetmap.org/reverse?${params.toString()}`, {
      headers: {
        'User-Agent': 'VeritasLens-FactCheck/1.0 (multimodal-verification)',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(4500),
    });

    if (!resp.ok) return undefined;
    const data = (await resp.json()) as {
      display_name?: string;
      address?: {
        city?: string;
        town?: string;
        village?: string;
        state_district?: string;
        state?: string;
        country?: string;
      };
    };

    const addr = data.address;
    if (addr) {
      const locality = addr.city || addr.town || addr.village || addr.state_district;
      const parts = [locality, addr.state, addr.country].filter(Boolean);
      if (parts.length > 0) {
        return parts.join(', ');
      }
    }
    if (typeof data.display_name === 'string' && data.display_name.trim()) {
      return data.display_name.split(',').slice(0, 3).join(',').trim();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

function safeIsoDate(val: unknown): string | undefined {
  if (!val) return undefined;
  if (val instanceof Date) {
    return Number.isNaN(val.getTime()) ? undefined : val.toISOString();
  }
  if (typeof val === 'string') {
    const normalized = val.trim().replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3');
    const parsed = new Date(normalized);
    return Number.isNaN(parsed.getTime()) ? val.trim() : parsed.toISOString();
  }
  return undefined;
}

/**
 * Extracts EXIF camera, timestamp, editing software, and GPS tags from an image buffer,
 * merges any client-extracted metrics, runs GPS reverse geolocation, and compiles forensic flags.
 */
export async function parseServerExif(
  base64Data: string,
  mimeType: string,
  imageName: string,
  clientExif?: Partial<ServerExifMetadata>
): Promise<ServerExifMetadata> {
  const merged: ServerExifMetadata = {
    hasExif: Boolean(clientExif?.hasExif),
    fileName: clientExif?.fileName || imageName || 'submitted-image.jpg',
    fileSizeBytes: Number(clientExif?.fileSizeBytes) || 0,
    mimeType: clientExif?.mimeType || mimeType || 'image/jpeg',
    sha256: clientExif?.sha256,
    width: clientExif?.width,
    height: clientExif?.height,
    make: clientExif?.make,
    model: clientExif?.model,
    software: clientExif?.software,
    dateTimeOriginal: safeIsoDate(clientExif?.dateTimeOriginal),
    modifyDate: safeIsoDate(clientExif?.modifyDate),
    gpsLatitude: clientExif?.gpsLatitude,
    gpsLongitude: clientExif?.gpsLongitude,
    gpsAltitude: clientExif?.gpsAltitude,
    gpsLocationLabel: clientExif?.gpsLocationLabel,
    exposureTime: clientExif?.exposureTime,
    fNumber: clientExif?.fNumber,
    iso: clientExif?.iso,
    focalLength: clientExif?.focalLength,
    colorSpace: clientExif?.colorSpace,
    orientation: clientExif?.orientation,
    forensicFlags: Array.isArray(clientExif?.forensicFlags)
      ? [...clientExif.forensicFlags]
      : [],
  };

  try {
    const buffer = Buffer.from(base64Data, 'base64');
    if (!merged.fileSizeBytes) {
      merged.fileSizeBytes = buffer.length;
    }

    if (!merged.hasExif) {
      const parsed = await exifr.parse(buffer, {
        gps: true,
        tiff: true,
        exif: true,
        xmp: false,
      });

      if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
        merged.hasExif = true;
        if (parsed.Make && !merged.make) merged.make = String(parsed.Make);
        if (parsed.Model && !merged.model) merged.model = String(parsed.Model);
        if (parsed.Software && !merged.software) merged.software = String(parsed.Software);
        if (parsed.DateTimeOriginal && !merged.dateTimeOriginal) {
          merged.dateTimeOriginal = safeIsoDate(parsed.DateTimeOriginal);
        }
        if (parsed.ModifyDate && !merged.modifyDate) {
          merged.modifyDate = safeIsoDate(parsed.ModifyDate);
        }
        if (typeof parsed.latitude === 'number' && merged.gpsLatitude == null) {
          merged.gpsLatitude = Number(parsed.latitude.toFixed(6));
        }
        if (typeof parsed.longitude === 'number' && merged.gpsLongitude == null) {
          merged.gpsLongitude = Number(parsed.longitude.toFixed(6));
        }
        if (typeof parsed.GPSAltitude === 'number' && merged.gpsAltitude == null) {
          merged.gpsAltitude = Math.round(parsed.GPSAltitude);
        }
        if (parsed.ISO && !merged.iso) merged.iso = Number(parsed.ISO);
        if (parsed.FNumber && !merged.fNumber) merged.fNumber = `f/${parsed.FNumber}`;
        if (parsed.FocalLength && !merged.focalLength) {
          merged.focalLength = `${parsed.FocalLength}mm`;
        }
      }
    }
  } catch {
    // Non-EXIF images handled gracefully
  }

  // Reverse-geocode GPS coordinates into a verified location label when present
  if (
    merged.gpsLatitude != null &&
    merged.gpsLongitude != null &&
    !merged.gpsLocationLabel
  ) {
    const label = await reverseGeocodeCoordinates(merged.gpsLatitude, merged.gpsLongitude);
    if (label) {
      merged.gpsLocationLabel = label;
    }
  }

  const flags = merged.forensicFlags;
  if (
    !merged.hasExif &&
    !flags.some(
      (f) => f.toLowerCase().includes('stripped') || f.toLowerCase().includes('absent')
    )
  ) {
    flags.push(
      'EXIF metadata absent or stripped (common on social media forwards or re-exported graphics)'
    );
  }

  const softwareStr = typeof merged.software === 'string' ? merged.software.toLowerCase() : '';
  if (
    softwareStr &&
    (softwareStr.includes('photoshop') ||
      softwareStr.includes('gimp') ||
      softwareStr.includes('lightroom') ||
      softwareStr.includes('canva') ||
      softwareStr.includes('snapseed'))
  ) {
    if (!flags.some((f) => f.toLowerCase().includes('software'))) {
      flags.push(`Post-processing software tag detected: ${merged.software}`);
    }
  }

  if (
    merged.dateTimeOriginal &&
    merged.modifyDate &&
    merged.dateTimeOriginal !== merged.modifyDate
  ) {
    if (
      !flags.some(
        (f) => f.toLowerCase().includes('modified') || f.toLowerCase().includes('modification')
      )
    ) {
      flags.push('File modification timestamp differs from original camera capture timestamp');
    }
  }

  merged.forensicFlags = flags;
  return merged;
}
