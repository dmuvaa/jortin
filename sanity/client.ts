import { createClient } from 'next-sanity';
import { apiVersion, dataset, isSanityConfigured, projectId } from './env';

export const client = createClient({
  projectId: projectId || 'missing',
  dataset,
  apiVersion,
  useCdn: true,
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
