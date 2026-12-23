import { splitProps, type JSX } from "solid-js";
import { tv } from "tailwind-variants";
import { usePageContext } from "vike-solid/usePageContext";
import { resolveVersionHref } from "@/shared/lib/site-version";

type LinkProps = JSX.AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  locale?: string;
  className?: string;
  versionAware?: boolean;
};

export const Link = (props: LinkProps) => {
  const pageCtx = usePageContext();
  const [local, rest] = splitProps(props, [
    "href",
    "locale",
    "class",
    "className",
    "versionAware",
  ]);

  const initWithLocale = !!local.locale;

  const pathname = () => pageCtx.urlPathname;
  const href = () =>
    local.versionAware === false
      ? local.href
      : resolveVersionHref(pathname(), local.href);

  const isActive = () => {
    const hrefVal = href();
    if (!hrefVal) return false;
    if (hrefVal === "/" || hrefVal === "/v2") return pathname() === hrefVal;
    return pathname().startsWith(hrefVal);
  };

  const isIdentity = () => href() === pathname();
  const linkStyle = (): JSX.CSSProperties => isIdentity() && !initWithLocale ? { "pointer-events": 'none' } : {};

  return (
    <a
      href={href()}
      data-state={isActive() ? "active" : "inactive"}
      style={linkStyle()}
      onClick={(e) => {
        if (isIdentity() && !initWithLocale) {
          e.preventDefault();
        }
      }}
      class={tv({ base: `data-[state=active]:is-active` })({
        className: local.class || local.className
      })}
      {...rest}
    />
  );
}
