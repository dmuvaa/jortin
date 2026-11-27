/**
 * Publish the Markdown posts in content/blog/ to Sanity, including cover images.
 *
 *   npm run blog:publish              # create new posts only (uses your `sanity login`)
 *   npm run blog:publish -- --force   # also overwrite posts that already exist
 *   npm run blog:publish -- --dry-run # check the files, publish nothing
 *
 * Without --force, posts already in Sanity (same id or slug) are left alone,
 * so edits made in the Studio are never overwritten.
 *
 * Auth: runs through `sanity exec --with-user-token`, so whoever is logged in
 * with `npx sanity login` publishes. Alternatively set SANITY_API_WRITE_TOKEN
 * (an Editor token from sanity.io/manage > API > Tokens).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { createClient, type SanityClient } from 'next-sanity';
import { getCliClient } from 'sanity/cli';
import { markdownToPost } from '../lib/blog-markdown';

const root = process.cwd();
const dir = join(root, 'content/blog');
const force = process.argv.includes('--force');
const dryRun = process.argv.includes('--dry-run');
const apiVersion = '2026-11-16';

const files = readdirSync(dir).filter((f) => f.endsWith('.md')).sort();
const posts = files.map((file) => {
  try {
    return markdownToPost(readFileSync(join(dir, file), 'utf8'));
  } catch (err) {
    throw new Error(`${file}: ${(err as Error).message}`);
  }
});

const slugs = new Set<string>();
for (const p of posts) {
  if (slugs.has(p.slug)) throw new Error(`Duplicate slug ${p.slug}`);
  slugs.add(p.slug);
  if (p.mainImage) readFileSync(join(dir, p.mainImage)); // fail early if the image is missing
}

console.log(`${posts.length} posts in content/blog`);
if (dryRun) {
  for (const p of posts) {
    const tables = p.body.filter((b) => b._type === 'table').length;
    console.log(`  ${p.slug}  (${p.body.length} blocks, ${tables} tables${p.mainImage ? `, cover ${p.mainImage}` : ''})`);
  }
  process.exit(0);
}

function getClient(): SanityClient {
  const token = process.env.SANITY_API_WRITE_TOKEN;
  if (token) {
    const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
    if (!projectId) throw new Error('Set NEXT_PUBLIC_SANITY_PROJECT_ID');
    return createClient({
      projectId,
      dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || 'production',
      apiVersion,
      token,
      useCdn: false,
    });
  }
  // Provided by `sanity exec --with-user-token`.
  return getCliClient({ apiVersion }) as unknown as SanityClient;
}

async function main() {
  const client = getClient();
  let created = 0;
  let replaced = 0;
  let skipped = 0;

  for (const post of posts) {
    const exists = await client.fetch<number>(
      "count(*[_id in [$id, 'drafts.' + $id] || (_type == 'post' && slug.current == $slug)])",
      { id: post._id, slug: post.slug },
    );
    if (exists && !force) {
      skipped++;
      console.log(`  skip     ${post.slug} (already in Sanity)`);
      continue;
    }

    const { mainImage, mainImageAlt, ...fields } = post;
    let cover: Record<string, unknown> | undefined;
    if (mainImage) {
      const asset = await client.assets.upload('image', readFileSync(join(dir, mainImage)), {
        filename: basename(mainImage),
      });
      cover = { _type: 'image', asset: { _type: 'reference', _ref: asset._id }, alt: mainImageAlt };
    }

    await client.createOrReplace({
      ...fields,
      slug: { _type: 'slug', current: post.slug },
      ...(cover ? { mainImage: cover } : {}),
    });

    if (exists) {
      replaced++;
      console.log(`  replaced ${post.slug}`);
    } else {
      created++;
      console.log(`  created  ${post.slug}`);
    }
  }

  console.log(`Done: ${created} created, ${replaced} replaced, ${skipped} skipped.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
