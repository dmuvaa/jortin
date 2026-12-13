import { createClient } from 'next-sanity';
import { apiVersion, dataset, isSanityConfigured, projectId } from './env';

export const client = createClient({
  projectId: projectId || 'missing',
  dataset,
  apiVersion,
  // Next.js already caches each query for 60s. Sanity's CDN would add a second cache that
  // can keep serving an old `publishedAt <= now()` result, so scheduled posts appear late.
  useCdn: false,
});

const REVALIDATE_SECONDS = 60;

/** Fetch from Sanity; returns `fallback` when Sanity isn't configured or the request fails. */
export async function sanityFetch<T>(
  query: string,
  params: Record<string, unknown> = {},
  fallback: T,
): Promise<T> {
  if (!isSanityConfigured) return fallback;
  try {
    const result = await client.fetch<T>(query, params, {
      next: { revalidate: REVALIDATE_SECONDS, tags: ['sanity'] },
    });
    return result ?? fallback;
  } catch (error) {
    console.error('[sanity] fetch failed', error);
    return fallback;
  }
}
