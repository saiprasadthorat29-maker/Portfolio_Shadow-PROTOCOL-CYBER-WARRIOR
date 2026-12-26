import * as pdfjsLib from 'pdfjs-dist';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

const urlPreviewCache = new Map();

async function renderPdfDataToCanvas(dataBuffer, maxWidth = 960) {
  const loadingTask = pdfjsLib.getDocument({ data: dataBuffer });
  const pdf = await loadingTask.promise;
  const page = await pdf.getPage(1);

  const baseViewport = page.getViewport({ scale: 1 });
  const scale = Math.min(2.0, maxWidth / (baseViewport.width || 600));
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));

  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({ canvasContext: ctx, viewport }).promise;
  try {
    pdf.destroy?.();
  } catch {
    // ignore cleanup error
  }
  return canvas;
}

/**
 * Renders page 1 of a user-selected PDF File to a crisp JPEG File & data URL
 * so Admin certificate uploads store and display a real certificate preview photo.
 */
export async function renderPdfFileToPreview(file) {
  const buf = await file.arrayBuffer();
  const canvas = await renderPdfDataToCanvas(buf, 1024);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.9);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
  const safeBase = (file.name || 'certificate').replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '-');
  const previewFile = new File([blob || dataUrl], `${safeBase}-preview.jpg`, { type: 'image/jpeg' });

  return { dataUrl, previewFile };
}

/**
 * Renders page 1 of a PDF URL to a cached JPEG data URL (fallback for PDFs without raster thumbnails).
 */
export async function renderPdfUrlToDataUrl(url) {
  if (!url) return null;
  if (urlPreviewCache.has(url)) return urlPreviewCache.get(url);

  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = await res.arrayBuffer();
  const canvas = await renderPdfDataToCanvas(buf, 960);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
  urlPreviewCache.set(url, dataUrl);
  return dataUrl;
}
