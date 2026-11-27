import { POST_CATEGORIES } from '@/sanity/categories';

export function formatDate(value?: string | null) {
  if (!value) return '';
  return new Date(value).toLocaleDateString('en-KE', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Africa/Nairobi',
  });
}

export function categoryTitle(value?: string | null) {
  if (!value) return null;
  return POST_CATEGORIES.find((c) => c.value === value)?.title ?? null;
}
