import { downloadFile } from '@/features/studio/exportPicture';

/** Milliseconds the browser gets to read the file before it is let go. */
const KEEP = 10_000;

export function savePdf(file: Uint8Array<ArrayBuffer>, fileName: string) {
  const url = URL.createObjectURL(new Blob([file], { type: 'application/pdf' }));
  downloadFile(url, fileName);
  setTimeout(URL.revokeObjectURL, KEEP, url);
}
