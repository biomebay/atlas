import { DrawerContent, DrawerRoot } from '@repo/ui';
import { reatomComponent } from '@reatom/npm-react';
import { useRouterState } from '@tanstack/react-router';
import type { Folder, Item, Node, Root } from 'fumadocs-core/page-tree';
import type { WikiServer } from '@/functions/wiki';
import { cn } from '@/lib/utils/cn';
import { m } from '@/paraglide/messages';
import { $locale } from '@/shared/models/locale.model';
import { $openSections, $openServers, $sidebarOpen } from '@/shared/models/sidebar.model';
import { InlineHeaderControls } from '@/shared/ui/header-controls';
import { Icon } from '@/shared/ui/icon';
import { serverForPath, WikiLink } from '@/shared/ui/wiki-link';

type WikiFolder = Folder & { sectionName?: string; serverId?: string };

type TreeProps = {
  nodes: Node[];
  depth: number;
  pathname: string;
  currentServerId: string;
  openSections: Record<string, boolean>;
  openServers: Record<string, boolean>;
  onToggleSection: (key: string, fallback: boolean) => void;
  onToggleServer: (key: string, fallback: boolean) => void;
};

function isUrlActive(url: string, pathname: string) {
  if (url === '/') return pathname === '/';
  const base = url.replace(/\/$/, '');
  return pathname === base || pathname.startsWith(`${base}/`);
}

function containsActive(node: Node, pathname: string): boolean {
  if (node.type === 'page') return isUrlActive(node.url, pathname);
  if (node.type === 'folder') {
    if (node.index && isUrlActive(node.index.url, pathname)) return true;
    return node.children.some((child) => containsActive(child, pathname));
  }
  return false;
}

function TreePage({
  item,
  depth,
  pathname,
}: {
  item: Item;
  depth: number;
  pathname: string;
}) {
  const active = isUrlActive(item.url, pathname);
  return (
    <WikiLink
      href={item.url}
      className={cn('wiki-tree-item', depth === 0 && 'wiki-tree-root', active && 'active')}
      aria-current={active ? 'page' : undefined}
    >
      {item.name}
    </WikiLink>
  );
}

function TreeFolder({
  node,
  depth,
  ...props
}: TreeProps & { node: WikiFolder }) {
  const { pathname, currentServerId, openSections, openServers, onToggleSection, onToggleServer } =
    props;
  const serverId = node.serverId;
  const isServer = Boolean(serverId);
  const name = typeof node.name === 'string' ? node.name : '';
  const key = serverId ?? node.sectionName ?? (name || `folder-${depth}`);
  const contains = containsActive(node, pathname);
  const fallback = isServer ? serverId === currentServerId || contains : true;
  const open = isServer ? (openServers[key] ?? fallback) : (openSections[key] ?? fallback);
  const toggle = () => {
    if (isServer) onToggleServer(key, fallback);
    else onToggleSection(key, fallback);
  };

  return (
    <div className={cn('wiki-tree-group', isServer && 'wiki-tree-server')}>
      <button
        type="button"
        className={cn(
          'wiki-tree-row wiki-tree-folder',
          isServer && 'wiki-server-row',
          contains && 'wiki-branch-active',
        )}
        aria-expanded={open}
        onClick={toggle}
      >
        {isServer ? <span className="wiki-server-icon">{node.icon}</span> : null}
        <span className="wiki-tree-label">{node.name}</span>
        <Icon name="sprite:chevron-right" className={cn('wiki-chevron', open && 'is-open')} />
      </button>
      {open ? (
        <div className={cn('wiki-tree-children', isServer ? 'wiki-server-pages' : 'wiki-section-pages')}>
          <TreeNodes {...props} nodes={node.children} depth={depth + 1} />
        </div>
      ) : null}
    </div>
  );
}

function TreeNodes(props: TreeProps) {
  return (
    <>
      {props.nodes.map((node, index) => {
        if (node.type === 'page') {
          return (
            <TreePage
              key={`${node.url}-${index}`}
              item={node as Item}
              depth={props.depth}
              pathname={props.pathname}
            />
          );
        }
        if (node.type === 'folder') {
          return (
            <TreeFolder
              key={`${node.name}-${index}`}
              {...props}
              node={node as WikiFolder}
            />
          );
        }
        return null;
      })}
    </>
  );
}

function SidebarTree({
  tree,
  pathname,
  currentServerId,
  openSections,
  openServers,
  onToggleSection,
  onToggleServer,
}: {
  tree: Root;
  pathname: string;
  currentServerId: string;
  openSections: Record<string, boolean>;
  openServers: Record<string, boolean>;
  onToggleSection: (key: string, fallback: boolean) => void;
  onToggleServer: (key: string, fallback: boolean) => void;
}) {
  return (
    <div className="wiki-tree">
      <TreeNodes
        nodes={tree.children}
        depth={0}
        pathname={pathname}
        currentServerId={currentServerId}
        openSections={openSections}
        openServers={openServers}
        onToggleSection={onToggleSection}
        onToggleServer={onToggleServer}
      />
    </div>
  );
}

export const WikiSidebar = reatomComponent<{ tree: Root; servers: WikiServer[] }>(
  ({ ctx, tree, servers }) => {
    const locale = ctx.spy($locale);
    const open = ctx.spy($sidebarOpen);
    const openSections = ctx.spy($openSections);
    const openServers = ctx.spy($openServers);
    const pathname = useRouterState({ select: (state) => state.location.pathname });
    const activeServerId = serverForPath(servers, pathname)?.id ?? '';
    const treeProps = {
      tree,
      pathname,
      currentServerId: activeServerId,
      openSections,
      openServers,
      onToggleSection: (key: string, fallback: boolean) =>
        $openSections.toggle(ctx, key, fallback),
      onToggleServer: (key: string, fallback: boolean) => $openServers.toggle(ctx, key, fallback),
    };

    return (
      <>
        <aside id="nd-sidebar" className="wiki-sidebar-desktop">
          <nav className="wiki-sidebar-card" aria-label={m['sidebar.nav']({}, { locale })}>
            <SidebarTree {...treeProps} />
          </nav>
        </aside>

        <DrawerRoot
          open={open}
          onOpenChange={(next) => {
            if (next) $sidebarOpen.open(ctx);
            else $sidebarOpen.close(ctx);
          }}
        >
          <DrawerContent
            side="bottom"
            grabber={false}
            className="wiki-mobile-sheet border-fd-border bg-fd-card text-sm"
          >
            <div className="wiki-sheet-grabber">
              <span />
            </div>
            <div className="wiki-sheet-head">
              <h2>{m['sidebar.title']({}, { locale })}</h2>
              <button
                type="button"
                className="wiki-control-btn"
                aria-label={m['sidebar.close']({}, { locale })}
                onClick={() => $sidebarOpen.close(ctx)}
              >
                <Icon name="sprite:x" className="size-4" />
              </button>
            </div>
            <div
              className="wiki-sheet-body"
              onClickCapture={(event) => {
                if (event.target instanceof Element && event.target.closest('a[href]')) {
                  $sidebarOpen.close(ctx);
                }
              }}
            >
              <SidebarTree {...treeProps} />
            </div>
            <div className="wiki-sheet-foot">
              <InlineHeaderControls />
            </div>
          </DrawerContent>
        </DrawerRoot>
      </>
    );
  },
  'WikiSidebar',
);
