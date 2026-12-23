import { exploreCards } from '@/features/explore/cachedCards';
import { readPicture } from '@/features/explore/sharedCards';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // The list is cached, so made-up addresses do not use up the Blob store's reads.
  if (!(await exploreCards()).some((card) => card.id === id)) return new Response(null, { status: 404 });
  const picture = await readPicture('shown', id);
  if (!picture) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(picture), {
    // Short, so a card that is taken off the page is gone soon after.
    headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=3600, s-maxage=3600', 'X-Content-Type-Options': 'nosniff' },
  });
}
