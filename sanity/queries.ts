import { defineQuery } from 'next-sanity';

const bodyProjection = `body[]{
  ...,
  _type == "image" => { ..., "alt": coalesce(alt, ""), "dimensions": asset->metadata.dimensions },
  markDefs[]{
    ...,
    _type == "link" => { ..., "href": coalesce(href, url) }
  }
}`;

export const POSTS_QUERY = defineQuery(
  `*[_type == "post" && defined(slug.current) && publishedAt <= now()] | order(publishedAt desc){
    _id,
    title,
    "slug": slug.current,
    publishedAt,
    _updatedAt,
    excerpt,
    author,
    category,
    mainImage
  }`,
);

export const POST_SLUGS_QUERY = defineQuery(
  `*[_type == "post" && defined(slug.current) && publishedAt <= now()]{ "slug": slug.current, _updatedAt }`,
);

export const POST_BY_SLUG_QUERY = defineQuery(
  `*[_type == "post" && slug.current == $slug && publishedAt <= now()][0]{
    _id,
    title,
    "slug": slug.current,
    publishedAt,
    _updatedAt,
    excerpt,
    author,
    category,
    mainImage,
    seoTitle,
    seoDescription,
    ${bodyProjection},
    "related": *[_type == "post" && slug.current != $slug && defined(slug.current) && publishedAt <= now()] | order(publishedAt desc)[0...3]{
      _id, title, "slug": slug.current, publishedAt, excerpt, mainImage
    }
  }`,
);
