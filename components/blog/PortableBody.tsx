import Image from 'next/image';
import Link from 'next/link';
import { PortableText, type PortableTextBlock, type PortableTextComponents } from 'next-sanity';
import { urlFor } from '@/sanity/image';
import type { PostBody, SanityImage, TableValue } from '@/sanity/types';

const markComponents: NonNullable<PortableTextComponents['marks']> = {
  strong: ({ children }) => <strong className="font-semibold text-brand-navy">{children}</strong>,
  em: ({ children }) => <em>{children}</em>,
  code: ({ children }) => (
    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-sm text-amber-800">{children}</code>
  ),
  link: ({ children, value }) => {
    const href = value?.href as string | undefined;
    if (!href) return <>{children}</>;
    const className = 'font-semibold text-brand-navy underline decoration-brand-gold decoration-2 underline-offset-4 hover:text-amber-800';
    if (href.startsWith('/')) {
      return <Link href={href} className={className}>{children}</Link>;
    }
    const external = /^https?:/.test(href) && !href.includes('jortin.co.ke');
    return (
      <a
        href={href}
        className={className}
        rel={external ? 'noreferrer noopener' : undefined}
        target={external ? '_blank' : undefined}
      >
        {children}
      </a>
    );
  },
};

const blockComponents: NonNullable<PortableTextComponents['block']> = {
  h2: ({ children }) => (
    <h2 className="mt-12 text-2xl sm:text-3xl font-extrabold tracking-tight text-brand-navy">{children}</h2>
  ),
  h3: ({ children }) => <h3 className="mt-8 text-xl font-bold text-brand-navy">{children}</h3>,
  normal: ({ children }) => <p className="mt-5 text-base sm:text-lg leading-relaxed text-slate-700">{children}</p>,
  blockquote: ({ children }) => (
    <blockquote className="mt-8 border-l-4 border-brand-gold bg-amber-50/60 py-3 pl-5 pr-4 text-lg italic text-brand-navy">
      {children}
    </blockquote>
  ),
};

function CellContent({ value }: { value?: PortableTextBlock[] }) {
  if (!value?.length) return null;
  return (
    <PortableText
      value={value}
      components={{
        block: { normal: ({ children }) => <p className="m-0 text-sm leading-relaxed">{children}</p> },
        marks: markComponents,
      }}
    />
  );
}

function SanityTable({ value }: { value: TableValue }) {
  const rows = value.rows ?? [];
  const headerRows = Math.max(0, value.headerRows ?? 0);
  if (!rows.length) return null;

  const head = rows.slice(0, headerRows);
  const body = rows.slice(headerRows);

  return (
    <div className="mt-8 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full min-w-[28rem] border-collapse text-left text-sm">
        {head.length ? (
          <thead className="bg-brand-navy text-white">
            {head.map((row, r) => (
              <tr key={row._key ?? `h-${r}`}>
                {(row.cells ?? []).map((cell, c) => (
                  <th key={cell._key ?? `h-${r}-${c}`} scope="col" className="px-4 py-3 align-top font-semibold">
                    <CellContent value={cell.value} />
                  </th>
                ))}
              </tr>
            ))}
          </thead>
        ) : null}
        <tbody>
          {body.map((row, r) => (
            <tr key={row._key ?? `b-${r}`} className="border-t border-slate-200 even:bg-slate-50">
              {(row.cells ?? []).map((cell, c) => (
                <td key={cell._key ?? `b-${r}-${c}`} className="px-4 py-3 align-top text-slate-700">
                  <CellContent value={cell.value} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BodyImage({ value }: { value: SanityImage }) {
  if (!value?.asset) return null;
  const width = value.dimensions?.width ?? 1600;
  const height = value.dimensions?.height ?? 900;
  const displayWidth = Math.min(width, 1600);
  return (
    <figure className="mt-8">
      <Image
        src={urlFor(value).width(displayWidth).fit('max').url()}
        alt={value.alt || ''}
        width={displayWidth}
        height={Math.round((height / width) * displayWidth)}
        className="w-full h-auto rounded-xl"
        sizes="(min-width: 768px) 768px, 100vw"
      />
      {value.caption ? <figcaption className="mt-2 text-sm text-slate-500">{value.caption}</figcaption> : null}
    </figure>
  );
}

const components: PortableTextComponents = {
  types: {
    table: ({ value }) => <SanityTable value={value as TableValue} />,
    image: ({ value }) => <BodyImage value={value as SanityImage} />,
  },
  block: blockComponents,
  marks: markComponents,
  list: {
    bullet: ({ children }) => <ul className="mt-5 list-disc space-y-2 pl-6 text-base sm:text-lg text-slate-700 marker:text-brand-gold">{children}</ul>,
    number: ({ children }) => <ol className="mt-5 list-decimal space-y-2 pl-6 text-base sm:text-lg text-slate-700 marker:font-bold marker:text-brand-navy">{children}</ol>,
  },
};

export function PortableBody({ value }: { value: PostBody }) {
  return <PortableText value={value as PortableTextBlock[]} components={components} />;
}
