import type { PortableTextBlock } from 'next-sanity';

export type SanityImage = {
  _type: 'image';
  asset?: { _ref: string; _type: 'reference' };
  hotspot?: { x: number; y: number; height: number; width: number };
  crop?: { top: number; bottom: number; left: number; right: number };
  alt?: string;
  caption?: string;
  dimensions?: { width: number; height: number; aspectRatio: number };
};

export type TableCell = { _key?: string; value?: PortableTextBlock[] };
export type TableRow = { _key?: string; cells?: TableCell[] };
export type TableValue = { _type: 'table'; _key?: string; headerRows?: number; rows?: TableRow[] };

export type PostBody = Array<PortableTextBlock | TableValue | (SanityImage & { _key: string })>;

export type PostSummary = {
  _id: string;
  title: string;
  slug: string;
  publishedAt: string;
  _updatedAt?: string;
  excerpt?: string;
  author?: string;
  category?: string;
  mainImage?: SanityImage;
};

export type Post = PostSummary & {
  seoTitle?: string;
  seoDescription?: string;
  body?: PostBody;
  related?: PostSummary[];
};
