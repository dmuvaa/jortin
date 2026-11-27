import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import PostCard from '@/components/blog/PostCard';
import { sanityFetch } from '@/sanity/client';
import { POSTS_QUERY } from '@/sanity/queries';
import type { PostSummary } from '@/sanity/types';
import { SITE_URL } from '@/lib/site';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Blog: Construction Insights from Ongata Rongai',
  description:
    'Practical articles from Jortin Limited on building, road works, boreholes, water works, tenders and project management in Kenya.',
  alternates: { canonical: `${SITE_URL}/blog` },
  openGraph: {
    title: 'Jortin Limited Blog',
    description: 'Construction, roads and water works insights from our engineering team in Kenya.',
    url: `${SITE_URL}/blog`,
    images: ['/images/house-complete.jpg'],
  },
};

export default async function BlogIndexPage() {
  const posts = await sanityFetch<PostSummary[]>(POSTS_QUERY, {}, []);

  return (
    <>
      <section className="relative bg-brand-navy text-white pt-20 pb-20 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-3xl space-y-4">
            <div className="inline-block text-xs font-bold uppercase tracking-wider text-amber-400 bg-slate-800 px-3 py-1 rounded-full border border-slate-700">
              Insights &amp; News
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
              The Jortin <span className="text-brand-gold">blog</span>
            </h1>
            <p className="text-slate-300 text-base sm:text-lg leading-relaxed">
              Practical notes from our engineers on building, roads, boreholes and water works, plus what to expect when you tender or plan a project in Kenya.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {posts.length ? (
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((post) => (
                <PostCard key={post._id} post={post} />
              ))}
            </div>
          ) : (
            <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
              <h2 className="text-xl font-bold text-brand-navy">Articles are on the way</h2>
              <p className="mt-2 text-slate-600">
                Our first articles are being written. In the meantime, tell us about your project and we will answer your questions directly.
              </p>
              <Link href="/contact" className="btn-gold mt-6 inline-flex text-sm">
                <span>Request a Quote</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
