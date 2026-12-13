export interface CompressImageOptions {
  maxDimension?: number;
  quality?: number;
  outputMime?: 'image/webp' | 'image/jpeg';
  minBytesToCompress?: number;
}

export interface CompressedImageResult {
  file: File;
  originalSize: number;
  finalSize: number;
  compressed: boolean;
}

const SKIP_COMPRESS_MIMES = new Set(['image/svg+xml', 'image/gif']);

function replaceExtension(fileName: string, mimeType: string): string {
  const ext = mimeType === 'image/webp' ? '.webp' : '.jpg';
  const stripped = fileName.replace(/\.[^/.]+$/, '');
  return `${stripped || 'image'}${ext}`;
}

async function decodeImageSource(
  file: File
): Promise<{ width: number; height: number; draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; cleanup: () => void }> {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file);
    return {
      width: bitmap.width,
      height: bitmap.height,
      draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
      cleanup: () => bitmap.close()
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gagal membaca dimensi gambar.'));
      el.src = objectUrl;
    });

    return {
      width: img.naturalWidth,
      height: img.naturalHeight,
      draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
      cleanup: () => URL.revokeObjectURL(objectUrl)
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

function encodeCanvas(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

export async function compressImageFile(
  file: File,
  options: CompressImageOptions = {}
): Promise<CompressedImageResult> {
  const originalSize = file.size;

  if (
    typeof window === 'undefined' ||
    !file.type.startsWith('image/') ||
    SKIP_COMPRESS_MIMES.has(file.type)
  ) {
    return { file, originalSize, finalSize: originalSize, compressed: false };
  }

  const maxDimension = options.maxDimension ?? 1600;
  const quality = options.quality ?? 0.82;
  const targetMime = options.outputMime ?? 'image/webp';
  const minBytes = options.minBytesToCompress ?? 80 * 1024;

  let decoded: Awaited<ReturnType<typeof decodeImageSource>> | null = null;
  try {
    decoded = await decodeImageSource(file);
    const largestSide = Math.max(decoded.width, decoded.height);
    const needsResize = largestSide > maxDimension;

    if (!needsResize && originalSize <= minBytes && file.type === targetMime) {
      return { file, originalSize, finalSize: originalSize, compressed: false };
    }

    const scale = needsResize ? maxDimension / largestSide : 1;
    const targetWidth = Math.max(1, Math.round(decoded.width * scale));
    const targetHeight = Math.max(1, Math.round(decoded.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { file, originalSize, finalSize: originalSize, compressed: false };
    }

    // Fill a white backdrop before JPEG encoding so transparent PNG regions do not render black.
    if (targetMime === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetWidth, targetHeight);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    decoded.draw(ctx, targetWidth, targetHeight);

    let blob = await encodeCanvas(canvas, targetMime, quality);
    let actualMime: string = targetMime;

    // Fallback to JPEG if the browser does not support WebP canvas encoding.
    if ((!blob || blob.type !== targetMime) && targetMime === 'image/webp') {
      blob = await encodeCanvas(canvas, 'image/jpeg', quality);
      actualMime = 'image/jpeg';
    }

    if (!blob) {
      return { file, originalSize, finalSize: originalSize, compressed: false };
    }

    // Keep the original file if re-encoding did not save bytes and dimensions were unchanged.
    const mustConvertForCompat = targetMime === 'image/jpeg' && file.type === 'image/webp';
    if (!needsResize && !mustConvertForCompat && blob.size >= originalSize) {
      return { file, originalSize, finalSize: originalSize, compressed: false };
    }

    const compressedFile = new File([blob], replaceExtension(file.name, actualMime), {
      type: actualMime,
      lastModified: file.lastModified
    });

    return {
      file: compressedFile,
      originalSize,
      finalSize: compressedFile.size,
      compressed: compressedFile.size < originalSize || needsResize
    };
  } catch {
    return { file, originalSize, finalSize: originalSize, compressed: false };
  } finally {
    decoded?.cleanup();
  }
}
