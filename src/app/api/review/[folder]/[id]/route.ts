import { readPicture } from '@/features/explore/sharedCards';
import { isSignedIn } from '@/features/review/session';

/** Pictures for the review page, including ones nobody else may see. */
export async function GET(_request: Request, { params }: { params: Promise<{ folder: string; id: string }> }) {
  const { folder, id } = await params;
  if (!(await isSignedIn()) || (folder !== 'waiting' && folder !== 'shown')) return new Response(null, { status: 404 });
  const picture = await readPicture(folder, id);
  if (!picture) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(picture), {
    headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' },
  });
}
