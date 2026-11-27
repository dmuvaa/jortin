'use client';

import { usePathname } from 'next/navigation';

/** Renders the site header/footer everywhere except inside Sanity Studio. */
export default function SiteChrome({
  header,
  footer,
  children,
}: {
  header: React.ReactNode;
  footer: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  if (pathname?.startsWith('/studio')) return <>{children}</>;

  return (
    <>
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>
      {header}
      <main id="main-content" className="flex-grow">
        {children}
      </main>
      {footer}
    </>
  );
}
