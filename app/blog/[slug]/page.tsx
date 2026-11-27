import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { PortableBody } from '@/components/blog/PortableBody';
import PostCard from '@/components/blog/PostCard';
import { client, sanityFetch } from '@/sanity/client';
import { isSanityConfigured } from '@/sanity/env';
import { urlFor } from '@/sanity/image';
import { POST_BY_SLUG_QUERY, POST_SLUGS_QUERY } from '@/sanity/queries';
import type { Post } from '@/sanity/types';
import { categoryTitle, formatDate } from '@/lib/blog';
import { SITE_URL } from '@/lib/site';

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

const getPost = (slug: string) => sanityFetch<Post | null>(POST_BY_SLUG_QUERY, { slug }, null);

export async function generateStaticParams() {
  if (!isSanityConfigured) return [];
  try {
    const posts = await client.withConfig({ useCdn: false }).fetch<{ slug: string }[]>(POST_SLUGS_QUERY);
    return posts.filter((p) => p.slug).map((p) => ({ slug: p.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return {};

  // A custom SEO title is used exactly as written; otherwise the site template adds "| Jortin Limited".
  const title = post.seoTitle || post.title;
  const pageTitle = post.seoTitle ? { absolute: post.seoTitle } : post.title;
  const description = post.seoDescription || post.excerpt || undefined;
  const url = `${SITE_URL}/blog/${post.slug}`;
  const image = post.mainImage?.asset
    ? urlFor(post.mainImage).width(1200).height(630).fit('crop').url()
    : '/images/house-complete.jpg';

  return {
    title: pageTitle,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'article',
      title,
      description,
      url,
      publishedTime: post.publishedAt,
      modifiedTime: post._updatedAt,
      authors: post.author ? [post.author] : undefined,
      images: [{ url: image, width: 1200, height: 630, alt: post.mainImage?.alt || post.title }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  const url = `${SITE_URL}/blog/${post.slug}`;
  const cat = categoryTitle(post.category);
  const cover = post.mainImage?.asset ? urlFor(post.mainImage).width(1600).height(900).fit('crop').url() : null;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        headline: post.title,
        description: post.seoDescription || post.excerpt,
        datePublished: post.publishedAt,
        dateModified: post._updatedAt || post.publishedAt,
        mainEntityOfPage: url,
        url,
        image: cover ?? `${SITE_URL}/images/house-complete.jpg`,
        author: { '@type': 'Organization', name: post.author || 'Jortin Limited', url: SITE_URL },
        publisher: {
          '@type': 'Organization',
          name: 'Jortin Limited',
          logo: { '@type': 'ImageObject', url: `${SITE_URL}/images/logo.png` },
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_URL}/blog` },
          { '@type': 'ListItem', position: 3, name: post.title, item: url },
        ],
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />

      <section className="bg-brand-navy text-white pt-16 pb-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <Link href="/blog" className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-400 hover:text-amber-300">
            <ArrowLeft className="h-4 w-4" /> All articles
          </Link>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">{post.title}</h1>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-slate-300">
            {cat ? <span className="rounded-full bg-slate-800 border border-slate-700 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-400">{cat}</span> : null}
            <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
            {post.author ? <span aria-hidden="true">·</span> : null}
            {post.author ? <span>{post.author}</span> : null}
          </div>
        </div>
      </section>

      <article className="bg-white pb-16">
        {cover ? (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 -mt-2 pt-10">
            <Image
              src={cover}
              alt={post.mainImage?.alt || ''}
              width={1600}
              height={900}
              priority
              className="w-full h-auto rounded-2xl shadow-md"
              sizes="(min-width: 1024px) 896px, 100vw"
            />
          </div>
        ) : null}
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          {post.excerpt ? <p className="mt-6 text-xl leading-relaxed text-slate-600">{post.excerpt}</p> : null}
          {post.body?.length ? <PortableBody value={post.body} /> : null}

          <div className="mt-14 rounded-2xl bg-slate-50 border border-slate-200 p-8 space-y-3">
            <h2 className="text-xl font-bold text-brand-navy">Planning a project like this?</h2>
            <p className="text-slate-600">Share a few details and our engineers will come back to you with clear next steps.</p>
            <Link href="/contact" className="btn-gold inline-flex text-sm">
              <span>Request a Quote</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </article>

      {post.related?.length ? (
        <section className="py-16 bg-slate-50 border-t border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-extrabold text-brand-navy mb-8">More from the blog</h2>
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {post.related.map((p) => (
                <PostCard key={p._id} post={p} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
