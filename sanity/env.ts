export const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ?? '';
export const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production';
export const apiVersion = '2026-11-16';

/** False until the Sanity project ID is set, so the site still builds without it. */
export const isSanityConfigured = Boolean(projectId);
