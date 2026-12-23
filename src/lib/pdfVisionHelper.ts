import * as pdfjsLib from 'pdfjs-dist';

// Configure pdfjs worker
if (typeof window !== 'undefined') {
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version || '4.10.38'}/pdf.worker.min.mjs`;
  } catch (e) {
    console.warn('Could not set external workerSrc, will fallback to inline worker if available');
  }
}

export interface ConvertedPageImage {
  pageNumber: number;
  mimeType: string;
  data: string; // Base64 without data:image/png;base64, prefix
  dataUrl: string; // Full Data URL
}

export async function convertFileToVisionParts(file: File): Promise<{
  pages: ConvertedPageImage[];
  extractedText?: string;
}> {
  // If it's an image file (PNG/JPG/WEBP)
  if (file.type.startsWith('image/')) {
    const dataUrl = await readFileAsDataUrl(file);
    const base64 = dataUrl.split(',')[1];
    return {
      pages: [
        {
          pageNumber: 1,
          mimeType: file.type || 'image/png',
          data: base64,
          dataUrl
        }
      ]
    };
  }

  // If it's a PDF file
  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      const pdf = await loadingTask.promise;
      const numPages = Math.min(pdf.numPages, 10); // Cap at 10 pages for multimodal payload size
      const pages: ConvertedPageImage[] = [];
      let fullText = '';

      for (let i = 1; i <= numPages; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 1.5 }); // 1.5x scale for optimal text vision with low payload size

        // Render to canvas
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        if (context) {
          // Fill canvas with white background before rendering PDF to prevent transparent background turning black in JPEG
          context.fillStyle = '#FFFFFF';
          context.fillRect(0, 0, canvas.width, canvas.height);

          await (page.render as any)({
            canvasContext: context,
            viewport: viewport,
            canvas: canvas
          }).promise;

          const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
          const base64 = dataUrl.split(',')[1];

          pages.push({
            pageNumber: i,
            mimeType: 'image/jpeg',
            data: base64,
            dataUrl
          });
        }

        // Also extract text layer if present
        try {
          const textContent = await page.getTextContent();
          const pageStrings = textContent.items.map((item: any) => item.str || '').join(' ');
          fullText += `\n--- PAGE ${i} ---\n` + pageStrings;
        } catch {
          // ignore text extraction errors if scanned image
        }
      }

      return { pages, extractedText: fullText.trim() };
    } catch (err) {
      console.warn('PDF.js rendering error, falling back to direct arrayBuffer base64:', err);
      const dataUrl = await readFileAsDataUrl(file);
      const base64 = dataUrl.split(',')[1];
      return {
        pages: [
          {
            pageNumber: 1,
            mimeType: 'application/pdf',
            data: base64,
            dataUrl
          }
        ]
      };
    }
  }

  // Fallback for text files
  const text = await file.text();
  return {
    pages: [],
    extractedText: text
  };
}

// Vercel refuses a request body over 4.5 MB; base64 adds a third, and the JSON around it needs room too.
const MAX_UPLOAD_BASE64 = 3_400_000;
const DIRECT_PDF_BYTES = 2_400_000;

/**
 * What to send to an /api/extract-* route for one file, kept under the upload limit.
 * A PDF that is small enough is sent as it is (the AI reads PDFs directly, and no page has to be drawn in the
 * browser first). A larger one is drawn page by page and the pictures are made smaller until they fit: a scanned
 * amendment of several pages at full size used to take minutes to upload and was then refused.
 */
export async function filePartsForUpload(file: File): Promise<{ imageParts: { mimeType: string; data: string }[]; textContent: string }> {
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  if (isPdf && file.size <= DIRECT_PDF_BYTES) {
    const data = (await readFileAsDataUrl(file)).split(',')[1];
    return { imageParts: [{ mimeType: 'application/pdf', data }], textContent: '' };
  }
  const { pages, extractedText } = await convertFileToVisionParts(file);
  let parts = pages.map(p => ({ mimeType: p.mimeType, data: p.data }));
  const size = () => parts.reduce((n, p) => n + p.data.length, 0);
  for (const [scale, quality] of [[0.8, 0.7], [0.65, 0.6], [0.5, 0.55], [0.4, 0.5]] as const) {
    if (size() <= MAX_UPLOAD_BASE64) break;
    parts = await Promise.all(pages.map(async p => (p.mimeType.startsWith('image/')
      ? { mimeType: 'image/jpeg', data: await shrinkImage(p.dataUrl, scale, quality) }
      : { mimeType: p.mimeType, data: p.data })));
  }
  if (size() > MAX_UPLOAD_BASE64) {
    throw new Error(`This file is too large to upload (${(file.size / 1048576).toFixed(1)} MB). Please upload a smaller scan or only the pages needed.`);
  }
  return { imageParts: parts, textContent: extractedText || '' };
}

function shrinkImage(dataUrl: string, scale: number, quality: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Could not resize the page image'));
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', quality).split(',')[1]);
    };
    img.onerror = () => reject(new Error('Could not resize the page image'));
    img.src = dataUrl;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
