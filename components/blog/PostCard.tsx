import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { urlFor } from '@/sanity/image';
import { categoryTitle, formatDate } from '@/lib/blog';
import type { PostSummary } from '@/sanity/types';

export default function PostCard({ post }: { post: PostSummary }) {
  const cat = categoryTitle(post.category);
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      <Link href={`/blog/${post.slug}`} className="block aspect-[16/9] overflow-hidden bg-slate-100" tabIndex={-1} aria-hidden="true">
        {post.mainImage?.asset ? (
          <Image
            src={urlFor(post.mainImage).width(800).height(450).fit('crop').url()}
            alt=""
            width={800}
            height={450}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          />
        ) : (
          <Image src="/images/house-complete.jpg" alt="" width={800} height={450} className="h-full w-full object-cover opacity-80" />
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
          {cat ? <span className="rounded-full bg-amber-50 px-2.5 py-1 text-amber-800">{cat}</span> : null}
          <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
        </div>
        <h2 className="text-lg font-bold leading-snug text-brand-navy">
          <Link href={`/blog/${post.slug}`} className="hover:text-amber-800">
            {post.title}
          </Link>
        </h2>
        {post.excerpt ? <p className="text-sm leading-relaxed text-slate-600">{post.excerpt}</p> : null}
        <Link
          href={`/blog/${post.slug}`}
          className="mt-auto inline-flex items-center gap-1.5 pt-2 text-sm font-bold text-brand-navy hover:text-amber-800"
          aria-label={`Read: ${post.title}`}
        >
          Read article <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}
