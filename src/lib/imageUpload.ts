import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from './firebase';

export interface UploadedImageResult {
  url: string;
  mode: 'storage' | 'inline';
  sizeKb: number;
}

const MAX_RAW_FILE_BYTES = 12 * 1024 * 1024; // 12 MB raw input cap
const MAX_INLINE_DATA_URL_LENGTH = 320_000; // Fits safely inside Firestore rules & doc budget

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Impossible de lire ce fichier image."));
    };
    img.src = objectUrl;
  });
}

function drawResizedCanvas(
  img: HTMLImageElement,
  maxWidth: number,
): HTMLCanvasElement {
  const ratio = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
  const width = Math.max(1, Math.round(img.naturalWidth * ratio));
  const height = Math.max(1, Math.round(img.naturalHeight * ratio));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error("Traitement d'image indisponible sur ce navigateur.");
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  return canvas;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Échec de la compression de l'image."));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality,
    );
  });
}

async function compressToInlineDataUrl(
  img: HTMLImageElement,
): Promise<{ dataUrl: string; sizeKb: number }> {
  const attempts: { maxWidth: number; quality: number }[] = [
    { maxWidth: 1024, quality: 0.78 },
    { maxWidth: 900, quality: 0.7 },
    { maxWidth: 760, quality: 0.62 },
    { maxWidth: 640, quality: 0.55 },
  ];

  for (const attempt of attempts) {
    const canvas = drawResizedCanvas(img, attempt.maxWidth);
    const dataUrl = canvas.toDataURL('image/jpeg', attempt.quality);
    if (dataUrl.length <= MAX_INLINE_DATA_URL_LENGTH) {
      return {
        dataUrl,
        sizeKb: Math.max(1, Math.round((dataUrl.length * 0.75) / 1024)),
      };
    }
  }

  throw new Error(
    "L'image reste trop volumineuse après compression. Essayez une photo plus légère.",
  );
}

/**
 * Compresses a local image from PC or mobile and uploads it to Firebase Storage.
 * If Storage rules/bucket are not yet enabled, falls back cleanly to a compact JPEG data URL.
 */
export async function uploadBlogCoverImage(
  file: File,
  authorUid: string,
): Promise<UploadedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Veuillez sélectionner un fichier image (JPG, PNG ou WebP).');
  }
  if (file.type === 'image/svg+xml') {
    throw new Error('Les fichiers SVG ne sont pas acceptés pour la couverture.');
  }
  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error("Fichier trop volumineux (12 Mo maximum avant compression).");
  }

  const img = await loadImageFromFile(file);

  // Prepare compressed JPEG for Storage upload (fast on mobile connections)
  const storageCanvas = drawResizedCanvas(img, 1280);
  const blob = await canvasToBlob(storageCanvas, 'image/jpeg', 0.82);

  try {
    const safeName = file.name
      .toLowerCase()
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-z0-9_-]/g, '-')
      .slice(0, 40);
    const path = `blogCovers/${authorUid}/${Date.now()}_${safeName || 'cover'}.jpg`;
    const storageRef = ref(storage, path);
    await uploadBytes(storageRef, blob, {
      contentType: 'image/jpeg',
      cacheControl: 'public,max-age=31536000',
    });
    const url = await getDownloadURL(storageRef);
    return {
      url,
      mode: 'storage',
      sizeKb: Math.max(1, Math.round(blob.size / 1024)),
    };
  } catch (storageErr) {
    console.warn(
      'Firebase Storage indisponible, utilisation du mode compressé intégré:',
      storageErr,
    );
    const inline = await compressToInlineDataUrl(img);
    return {
      url: inline.dataUrl,
      mode: 'inline',
      sizeKb: inline.sizeKb,
    };
  }
}
