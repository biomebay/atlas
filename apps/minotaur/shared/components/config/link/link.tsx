import type { ComponentPropsWithRef } from "react";
import { tv } from "tailwind-variants";
import { usePageContext } from "vike-react/usePageContext";

type LinkProps = ComponentPropsWithRef<"a"> & {
  href: string,
  locale?: string,
  active?: boolean;
}

const normalize = (p: string) => (p || "/").replace(/\/+$/, "") || "/";

const withLocale = (href: string, locale?: string) => {
  if (!locale) return href.startsWith("/") ? href : `/${href}`;
  return href.startsWith("/") ? `/${locale}${href}` : `/${locale}/${href}`;
};

export const Link = ({ href, locale, className, active, ...props }: LinkProps) => {
  const pageCtx = usePageContext();
  const pathname = pageCtx.urlPathname ?? "/";
  const isExternal = /^(https?:)?\/\//i.test(href);

  const finalHref = isExternal ? href : withLocale(href, locale);

  const normalizedPathname = normalize(pathname);
  const normalizedHref = normalize(finalHref);

  const isActive =
    !isExternal && (active ?? normalizedPathname === normalizedHref);

  const isIdentity = normalizedPathname === normalizedHref;

  return (
    <a
      href={finalHref}
      data-state={isActive ? "active" : "inactive"}
      aria-current={isActive ? "page" : undefined}
      onClick={(e) => {
        if (isIdentity) {
          e.preventDefault();
        }
      }}
      className={tv({
        base: "data-[state=active]:is-active flex items-center gap-2"
      })({ className })}
      {...props}
    />
  );
}
