import { revalidatePath } from 'next/cache';
import { type NextRequest, NextResponse } from 'next/server';
import { parseBody } from 'next-sanity/webhook';

type WebhookPayload = { _type?: string; slug?: string };

/**
 * Sanity webhook target: publish a post and the blog updates immediately
 * instead of waiting for the 60-second cache to expire.
 * Configure at sanity.io/manage → API → Webhooks with projection {_type, "slug": slug.current}.
 */
export async function POST(req: NextRequest) {
  const secret = process.env.SANITY_REVALIDATE_SECRET;
  if (!secret) {
    return NextResponse.json({ message: 'Missing SANITY_REVALIDATE_SECRET' }, { status: 500 });
  }

  try {
    const { isValidSignature, body } = await parseBody<WebhookPayload>(req, secret);
    if (!isValidSignature) {
      return NextResponse.json({ message: 'Invalid signature' }, { status: 401 });
    }

    revalidatePath('/blog');
    revalidatePath('/sitemap.xml');
    if (body?.slug) revalidatePath(`/blog/${body.slug}`);

    return NextResponse.json({ revalidated: true, slug: body?.slug ?? null });
  } catch (error) {
    console.error('[revalidate]', error);
    return NextResponse.json({ message: 'Error revalidating' }, { status: 500 });
  }
}
