import { passwordMatches, reviewPassword } from '@/features/review/auth';
import { startSession } from '@/features/review/session';

/*
 * Signing in has its own address so that a firewall rule can limit how often it is tried
 * without also limiting the owner's approving.
 */
export async function POST(request: Request) {
  if (!reviewPassword()) return new Response(null, { status: 404 });
  const form = await request.formData().catch(() => null);
  const page = form?.get('locale') === 'vi' ? '/vi/review' : '/review';
  const password = form?.get('password');
  const right = typeof password === 'string' && passwordMatches(password);

  if (right) await startSession();
  // Slows down guessing a little.
  else await new Promise((resolve) => setTimeout(resolve, 1000));

  return new Response(null, { status: 303, headers: { Location: right ? page : `${page}?wrong=1` } });
}
