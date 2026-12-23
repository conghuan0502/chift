import { readPicture } from '@/features/explore/sharedCards';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const picture = await readPicture('shown', (await params).id);
  if (!picture) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(picture), {
    // Short, so a card that is taken off the page is gone soon after.
    headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=3600, s-maxage=3600', 'X-Content-Type-Options': 'nosniff' },
  });
}
