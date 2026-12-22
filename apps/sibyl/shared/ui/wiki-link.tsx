import { Link } from '@tanstack/react-router';
import type { ComponentPropsWithoutRef } from 'react';
import { DEFAULT_SERVER } from '@/lib/content/default-server';
import type { WikiServer } from '@/functions/wiki';

type WikiLinkProps = Omit<ComponentPropsWithoutRef<'a'>, 'href'> & {
  href: string;
};

/** Internal wiki link backed by TanStack Router client navigation. */
export function WikiLink({ href, ...props }: WikiLinkProps) {
  if (href.startsWith('#') || /^(?:[a-z]+:)?\/\//i.test(href)) {
    return <a href={href} {...props} />;
  }

  if (href === '/') {
    return <Link to="/" preload="intent" {...props} />;
  }

  return (
    <Link
      to="/$"
      params={{ _splat: href.replace(/^\/+/, '') }}
      preload="intent"
      {...props}
    />
  );
}

/** Server owning the unprefixed path, based on the current router pathname. */
export function serverForPath(servers: readonly WikiServer[], pathname: string): WikiServer | undefined {
  const prefixed = servers.find(
    (server) =>
      server.id !== DEFAULT_SERVER &&
      (pathname === `/${server.id}` || pathname.startsWith(`/${server.id}/`)),
  );

  return prefixed ?? servers.find((server) => server.id === DEFAULT_SERVER) ?? servers[0];
}
