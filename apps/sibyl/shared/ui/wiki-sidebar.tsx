'use client';

import { DrawerContent, DrawerPrimitives, DrawerRoot } from '@repo/ui';
import { reatomComponent } from '@reatom/npm-react';
import { IconX } from '@tabler/icons-react';
import type { Folder as FolderNode, Item as ItemNode } from 'fumadocs-core/page-tree';
import {
  SidebarFolder,
  SidebarFolderContent,
  SidebarFolderLink,
  SidebarFolderTrigger,
  SidebarItem,
  SidebarSeparator,
  useFolderDepth,
  useSidebar,
} from 'fumadocs-ui/components/sidebar/base';
import { createPageTreeRenderer } from 'fumadocs-ui/components/sidebar/page-tree';
import { Sidebar as FumadocsSidebar } from 'fumadocs-ui/layouts/notebook/slots/sidebar';
import { usePathname } from 'next/navigation';
import { createElement, type CSSProperties, type ComponentProps, type ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';
import { m } from '@/paraglide/messages';
import { $locale } from '@/shared/models/locale.model';
import { InlineHeaderControls } from '@/shared/ui/header-controls';

const ITEM = `relative flex flex-row items-center gap-2 rounded-lg p-2
  text-start text-fd-muted-foreground wrap-anywhere [&_svg]:size-4 [&_svg]:shrink-0
  transition-colors hover:bg-fd-accent/50 hover:text-fd-accent-foreground/80
  data-[active=true]:bg-fd-primary/10 data-[active=true]:text-fd-primary
`;

const offset = (depth: number) => `calc(${2 + 3 * depth} * var(--spacing))`;

type TreeStyle = CSSProperties & { '--tree-depth': number };

function treeStyle(depth: number): TreeStyle {
  return { paddingInlineStart: offset(depth), '--tree-depth': depth };
}

/** Exact match for `/`, prefix match for `/muffin` and `/muffin/armor`. */
function isUrlActive(url: string, pathname: string) {
  if (url === '/') return pathname === '/';
  const base = url.replace(/\/$/, '');
  return pathname === base || pathname.startsWith(`${base}/`);
}

function isNodeActive(node: FolderNode | ItemNode, pathname: string): boolean {
  if (node.type === 'page') return isUrlActive(node.url, pathname);
  if (node.index && isUrlActive(node.index.url, pathname)) return true;
  return node.children.some((child) =>
    child.type === 'separator' ? false : isNodeActive(child, pathname),
  );
}

function TreePage({ item }: { item: ItemNode }) {
  const depth = useFolderDepth();
  const pathname = usePathname();

  return (
    <SidebarItem
      href={item.url}
      external={item.external}
      icon={item.icon}
      active={isUrlActive(item.url, pathname)}
      className={cn(ITEM, depth > 0 && 'wiki-tree-item')}
      style={treeStyle(depth)}
    >
      {item.name}
    </SidebarItem>
  );
}

function TreeFolderTrigger({ className, style, ...props }: ComponentProps<typeof SidebarFolderTrigger>) {
  // useFolderDepth() inside a folder already counts this folder: the row itself
  // sits one level above its children.
  const depth = useFolderDepth() - 1;

  return (
    <SidebarFolderTrigger
      className={cn(ITEM, 'w-full', depth > 0 && 'wiki-tree-item', className)}
      style={{ ...treeStyle(depth), ...style }}
      {...props}
    />
  );
}

function TreeFolderLink({ className, style, ...props }: ComponentProps<typeof SidebarFolderLink>) {
  const depth = useFolderDepth() - 1;

  return (
    <SidebarFolderLink
      className={cn(ITEM, 'w-full', depth > 0 && 'wiki-tree-item', className)}
      style={{ ...treeStyle(depth), ...style }}
      {...props}
    />
  );
}

function TreeFolderContent({ className, style, children, ...props }: ComponentProps<typeof SidebarFolderContent>) {
  const depth = useFolderDepth();

  return (
    <SidebarFolderContent
      className={cn('wiki-tree-content relative flex flex-col gap-0.5 pt-0.5', className)}
      style={{ '--tree-depth': depth, ...style } as TreeStyle}
      {...props}
    >
      {children}
    </SidebarFolderContent>
  );
}

/** A server or section folder: header row plus the nested rows with tree guides. */
function TreeFolder({ item, children }: { item: FolderNode; children: ReactNode }) {
  const pathname = usePathname();

  return (
    <SidebarFolder
      collapsible={item.collapsible}
      active={isNodeActive(item, pathname)}
      defaultOpen={item.defaultOpen}
    >
      {item.index ? (
        <TreeFolderLink
          href={item.index.url}
          active={isUrlActive(item.index.url, pathname)}
          external={item.index.external}
        >
          {item.icon}
          {item.name}
        </TreeFolderLink>
      ) : (
        <TreeFolderTrigger>
          {item.icon}
          {item.name}
        </TreeFolderTrigger>
      )}
      <TreeFolderContent>{children}</TreeFolderContent>
    </SidebarFolder>
  );
}

const PageTree = createPageTreeRenderer({
  SidebarFolder,
  SidebarFolderContent: TreeFolderContent,
  SidebarFolderLink: TreeFolderLink,
  SidebarFolderTrigger: TreeFolderTrigger,
  SidebarSeparator,
  SidebarItem,
});

type Props = ComponentProps<typeof FumadocsSidebar>;

export const WikiSidebar = reatomComponent<Props>(({ ctx, banner, footer, components, ...rest }) => {
  const locale = ctx.spy($locale);
  const { open, setOpen } = useSidebar();
  const bannerNode = typeof banner === 'function' ? createElement(banner, {}) : banner;
  const treeComponents = { ...components, Folder: TreeFolder, Item: TreePage };

  return (
    <>
      <FumadocsSidebar banner={banner} footer={footer} components={treeComponents} {...rest} />
      <DrawerRoot open={open} onOpenChange={setOpen}>
        <DrawerContent side="bottom" className="bg-fd-background border-fd-border text-sm">
          <DrawerPrimitives.CloseTrigger
            aria-label={m['sidebar.close']({}, { locale })}
            className="absolute end-2 top-3 inline-flex size-8 items-center
            justify-center rounded-md text-fd-muted-foreground transition-colors hover:bg-fd-accent hover:text-fd-accent-foreground"
          >
            <IconX size={16} stroke={2} aria-hidden />
          </DrawerPrimitives.CloseTrigger>
          <div
            className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto"
            onClickCapture={(e) => {
              // a link means a route change: close the sheet before the page swaps
              if (e.target instanceof Element && e.target.closest('a[href]')) {
                setOpen(false);
              }
            }}
          >
            {bannerNode}
            <div className="flex flex-col gap-0.5">
              <PageTree {...treeComponents} />
            </div>
          </div>
          <div className="shrink-0 border-t border-fd-border pt-3">
            <InlineHeaderControls />
          </div>
        </DrawerContent>
      </DrawerRoot>
    </>
  );
}, 'WikiSidebar');
