import { saveSharedCard } from '@/features/explore/sharedCards';

/** The page sends pictures of about 1 MB. */
const MAX_BYTES = 5_000_000;

const STATUS = { saved: 201, full: 503, dailyLimit: 503, notImage: 400 } as const;

const fail = (error: string, status: number) => Response.json({ error }, { status });

/** Takes in a card that somebody wants to share. It is not shown until it has been looked at. */
export async function POST(request: Request) {
  const length = Number(request.headers.get('content-length'));
  if (!length) return fail('empty', 411);
  if (length > MAX_BYTES) return fail('tooLarge', 413);

  const form = await request.formData().catch(() => null);
  const picture = form?.get('picture');
  if (!form || !(picture instanceof File)) return fail('notImage', 400);

  const text = (field: string) => {
    const value = form.get(field);
    return typeof value === 'string' ? value : '';
  };
  const result = await saveSharedCard(new Uint8Array(await picture.arrayBuffer()), text('name'), text('note'));
  return result === 'saved' ? Response.json({ result }, { status: STATUS.saved }) : fail(result, STATUS[result]);
}
