import { reatomComponent } from '@reatom/npm-react';
import Image from '@tiptap/extension-image';
import { TableKit } from '@tiptap/extension-table';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useRouter } from '@tanstack/react-router';
import { type ReactNode, useRef } from 'react';
import { cn } from '@/lib/utils/cn';
import { m } from '@/paraglide/messages';
import type { Locale } from '@/paraglide/runtime';
import { ArticleHtml } from '@/shared/components/wiki/article-html';
import {
  WikiBreadcrumbs,
  WikiMobileToc,
  type TocItem,
} from '@/shared/components/wiki/wiki-parts';
import { $locale } from '@/shared/models/locale.model';
import { $draft, $history, $saveState, uploadImage } from '@/shared/models/wiki-page.model';
import { Icon } from '@/shared/ui/icon';
import { serverIcon } from '@/shared/ui/page-icons';
import { WikiLink } from '@/shared/ui/wiki-link';

type PageLink = { title: string; url: string };

type Props = {
  server: string;
  serverName: string;
  serverImage: string | null;
  slug: string;
  version: number;
  title: string;
  description: string;
  html: string;
  toc: TocItem[];
  translationStale?: boolean;
  editSource: { title: string; description: string; html: string };
  markdownUrl: string;
  canEdit: boolean;
  sectionName: string | null;
  updatedAt: string;
  readingMinutes: number;
  prev: PageLink | null;
  next: PageLink | null;
};

const extensions = [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    link: { openOnClick: false },
  }),
  Image.configure({ allowBase64: false }),
  TableKit,
];

function formatDate(iso: string, locale: Locale) {
  return new Date(iso).toLocaleDateString(locale === 'en' ? 'en-GB' : 'ru-RU');
}

export const WikiPage = reatomComponent<Props>(({ ctx, ...props }) => {
  const locale = ctx.spy($locale);
  const router = useRouter();
  const t = (
    translate: (inputs: Record<string, never>, options: { locale: typeof locale }) => string,
  ) => translate({}, { locale });

  const errorText = {
    'no-permission': t(m['editor.no-permission']),
    'save-error': t(m['editor.save-error']),
    'upload-error': t(m['editor.upload-error']),
    conflict: t(m['editor.conflict']),
  } as const;
  const {
    server,
    serverName,
    serverImage,
    slug,
    version,
    title,
    description,
    html,
    toc,
    translationStale,
    markdownUrl,
    canEdit,
    sectionName,
    updatedAt,
    readingMinutes,
    prev,
    next,
    editSource,
  } = props;

  const stored = ctx.spy($draft);
  const draft = stored?.server === server && stored.slug === slug ? stored : null;
  const saveState = ctx.spy($saveState);
  const history = ctx.spy($history);
  const editing = draft !== null;
  const fileInput = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    extensions,
    content: html,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: 'wiki-editor-content',
      },
    },
  });

  function startEdit() {
    editor?.commands.setContent(editSource.html);
    $draft.start(ctx, { server, slug, version, ...editSource });
  }

  function cancelEdit() {
    editor?.commands.setContent(html);
    $draft.cancel(ctx);
  }

  function openHistory() {
    void $history.open(ctx, { server, slug });
  }

  async function restoreRevision(id: number) {
    const revision = await $history.load(ctx, { server, slug, id });
    if (!revision) return;

    editor?.commands.setContent(revision.html);
    $draft.start(ctx, {
      server,
      slug,
      version,
      title: revision.title,
      description: revision.description,
      html: revision.html,
    });
    $history.close(ctx);
  }

  async function insertImage(file: File) {
    try {
      const url = await uploadImage(file);
      editor?.chain().focus().setImage({ src: url, alt: file.name }).run();
    } catch {
      $draft.fail(ctx, 'upload-error');
    }
  }

  function setLink() {
    if (!editor) return;

    const previous = editor.getAttributes('link').href || 'https://';
    const href = window.prompt(t(m['editor.link-prompt']), previous);
    if (href === null) return;

    if (href.trim() === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }

    editor.chain().focus().extendMarkRange('link').setLink({ href: href.trim() }).run();
  }

  async function copyMarkdown() {
    try {
      const response = await fetch(markdownUrl);
      await navigator.clipboard.writeText(await response.text());
    } catch {
      // clipboard may be unavailable
    }
  }

  return (
    <>
      {history.open ? (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-24"
          role="dialog"
          aria-modal="true"
          aria-label={t(m['history.title'])}
        >
          <div className="w-full max-w-lg rounded-xl border bg-fd-card p-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold">{t(m['history.title'])}</h2>
              <button
                type="button"
                onClick={() => $history.close(ctx)}
                aria-label={t(m['history.close'])}
                className="inline-flex size-7 items-center justify-center rounded-md text-fd-muted-foreground transition-colors hover:bg-fd-accent hover:text-fd-accent-foreground"
              >
                <Icon name="sprite:x" className="size-4" />
              </button>
            </div>
            {history.loading ? (
              <p className="text-sm text-fd-muted-foreground">{t(m['history.loading'])}</p>
            ) : null}
            {history.error ? (
              <p className="text-sm text-red-500">{t(m['history.error'])}</p>
            ) : null}
            {!history.loading && !history.error && history.items.length === 0 ? (
              <p className="text-sm text-fd-muted-foreground">{t(m['history.empty'])}</p>
            ) : null}
            <ul className="flex max-h-[55vh] flex-col gap-2 overflow-auto">
              {history.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{item.title}</p>
                    <p className="text-xs text-fd-muted-foreground">
                      {new Date(item.createdAt).toLocaleString(locale)} · {item.author ?? '—'} ·
                      v{item.version}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid={`history-load-${item.id}`}
                    onClick={() => void restoreRevision(item.id)}
                    className="shrink-0 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors hover:bg-fd-accent"
                  >
                    {t(m['history.load'])}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      <article id="nd-page" className="wiki-article">
        <WikiBreadcrumbs
          title={title}
          server={server}
          serverName={serverName}
          sectionName={sectionName}
          locale={locale}
        />

        {editing ? (
          <>
            <input
              data-testid="page-title"
              value={draft.title}
              onChange={(event) => $draft.patch(ctx, { title: event.target.value })}
              aria-label={t(m['editor.title-label'])}
              className="wiki-edit-title"
            />
            <input
              data-testid="page-description"
              value={draft.description}
              onChange={(event) => $draft.patch(ctx, { description: event.target.value })}
              aria-label={t(m['editor.description-label'])}
              placeholder={t(m['editor.description-placeholder'])}
              className="wiki-edit-description"
            />
            {translationStale && locale !== 'ru' ? (
              <p data-testid="translation-stale" className="wiki-notice wiki-notice-warning">
                {t(m['translation.stale'])}
              </p>
            ) : null}
            <div className="mt-4 flex flex-col gap-3">
              {locale !== 'ru' && (
                <p className="wiki-notice wiki-notice-warning">{t(m['editor.source-locale'])}</p>
              )}
              <div className="wiki-editor-toolbar">
                <ToolButton
                  label={t(m['editor.undo'])}
                  disabled={!editor?.can().chain().focus().undo().run()}
                  onClick={() => editor?.chain().focus().undo().run()}
                >
                  <Icon name="sprite:arrow-back-up" />
                </ToolButton>
                <ToolButton
                  label={t(m['editor.redo'])}
                  disabled={!editor?.can().chain().focus().redo().run()}
                  onClick={() => editor?.chain().focus().redo().run()}
                >
                  <Icon name="sprite:arrow-forward-up" />
                </ToolButton>
                <Divider />
                <ToolButton
                  label={t(m['editor.bold'])}
                  active={editor?.isActive('bold') ?? false}
                  onClick={() => editor?.chain().focus().toggleBold().run()}
                >
                  <Icon name="sprite:bold" />
                </ToolButton>
                <ToolButton
                  label={t(m['editor.italic'])}
                  active={editor?.isActive('italic') ?? false}
                  onClick={() => editor?.chain().focus().toggleItalic().run()}
                >
                  <Icon name="sprite:italic" />
                </ToolButton>
                <ToolButton
                  label={t(m['editor.strike'])}
                  active={editor?.isActive('strike') ?? false}
                  onClick={() => editor?.chain().focus().toggleStrike().run()}
                >
                  <Icon name="sprite:strikethrough" />
                </ToolButton>
                <ToolButton
                  label={t(m['editor.code'])}
                  active={editor?.isActive('code') ?? false}
                  onClick={() => editor?.chain().focus().toggleCode().run()}
                >
                  <Icon name="sprite:code" />
                </ToolButton>
                <Divider />
                <ToolButton
                  label={t(m['editor.h2'])}
                  active={editor?.isActive('heading', { level: 2 }) ?? false}
                  onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
                >
                  <Icon name="sprite:h-2" />
                </ToolButton>
                <ToolButton
                  label={t(m['editor.h3'])}
                  active={editor?.isActive('heading', { level: 3 }) ?? false}
                  onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
                >
                  <Icon name="sprite:h-3" />
                </ToolButton>
                <ToolButton
                  label={t(m['editor.bullet-list'])}
                  active={editor?.isActive('bulletList') ?? false}
                  onClick={() => editor?.chain().focus().toggleBulletList().run()}
                >
                  <Icon name="sprite:list" />
                </ToolButton>
                <ToolButton
                  label={t(m['editor.ordered-list'])}
                  active={editor?.isActive('orderedList') ?? false}
                  onClick={() => editor?.chain().focus().toggleOrderedList().run()}
                >
                  <Icon name="sprite:list-numbers" />
                </ToolButton>
                <ToolButton
                  label={t(m['editor.quote'])}
                  active={editor?.isActive('blockquote') ?? false}
                  onClick={() => editor?.chain().focus().toggleBlockquote().run()}
                >
                  <Icon name="sprite:blockquote" />
                </ToolButton>
                <Divider />
                <ToolButton
                  label={t(m['editor.link'])}
                  active={editor?.isActive('link') ?? false}
                  onClick={setLink}
                >
                  <Icon name="sprite:link" />
                </ToolButton>
                <ToolButton
                  label={t(m['editor.image'])}
                  onClick={() => fileInput.current?.click()}
                >
                  <Icon name="sprite:photo-plus" />
                </ToolButton>
                <ToolButton
                  label={t(m['editor.table'])}
                  active={editor?.isActive('table') ?? false}
                  onClick={() =>
                    editor
                      ?.chain()
                      .focus()
                      .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                      .run()
                  }
                >
                  <Icon name="sprite:table" />
                </ToolButton>
                <ToolButton
                  label={t(m['editor.table-remove'])}
                  disabled={!(editor?.isActive('table') ?? false)}
                  onClick={() => editor?.chain().focus().deleteTable().run()}
                >
                  <Icon name="sprite:trash" />
                </ToolButton>
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = '';
                    if (file) void insertImage(file);
                  }}
                />
              </div>
              <div data-testid="editor-content" className="wiki-editor-surface">
                <EditorContent editor={editor} />
              </div>
              <div className="wiki-editor-actions">
                {saveState.error && (
                  <span className="wiki-editor-error">{errorText[saveState.error]}</span>
                )}
                <span className="wiki-editor-hint">{t(m['editor.hint'])}</span>
                <button
                  type="button"
                  data-testid="cancel-edit"
                  onClick={cancelEdit}
                  className="wiki-btn wiki-btn-secondary"
                >
                  {t(m['editor.cancel'])}
                </button>
                <button
                  type="button"
                  data-testid="save-page"
                  onClick={() =>
                    $draft.save(ctx, {
                      html: editor?.getHTML() ?? editSource.html,
                      onSaved: () => {
                        void router.invalidate();
                      },
                    })
                  }
                  disabled={saveState.status === 'saving'}
                  className="wiki-btn wiki-btn-primary"
                >
                  {saveState.status === 'saving' ? t(m['editor.saving']) : t(m['editor.save'])}
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            <h1 className="wiki-title">{title}</h1>
            {description ? <p className="wiki-lead">{description}</p> : null}
            <div className="wiki-article-bar">
              <div className="wiki-meta">
                <span className="wiki-meta-server">
                  {serverIcon(serverImage)}
                  <span>{serverName}</span>
                </span>
                <span className="wiki-dot">·</span>
                <span>
                  {t(m['article.updated'])} {formatDate(updatedAt, locale)}
                </span>
                <span className="wiki-dot">·</span>
                <span>
                  {readingMinutes} {t(m['article.reading-time'])}
                </span>
              </div>
              <div className="wiki-actions">
                {canEdit ? (
                  <>
                    <button
                      type="button"
                      data-testid="edit-page"
                      onClick={startEdit}
                      className="wiki-btn wiki-btn-primary"
                    >
                      {t(m['editor.edit'])}
                    </button>
                    <button
                      type="button"
                      data-testid="history-page"
                      onClick={openHistory}
                      className="wiki-btn wiki-btn-subtle"
                    >
                      {t(m['editor.history'])}
                    </button>
                  </>
                ) : null}
                <button
                  type="button"
                  className="wiki-btn wiki-btn-subtle"
                  onClick={() => void copyMarkdown()}
                >
                  {t(m['article.markdown'])}
                </button>
              </div>
            </div>
            {translationStale && locale !== 'ru' ? (
              <p data-testid="translation-stale" className="wiki-notice wiki-notice-warning">
                {t(m['translation.stale'])}
              </p>
            ) : null}
            <WikiMobileToc toc={toc} locale={locale} />
            <div
              className="wiki-article-body"
              onClick={(event) => {
                if (
                  event.defaultPrevented ||
                  event.button !== 0 ||
                  event.metaKey ||
                  event.ctrlKey ||
                  event.shiftKey ||
                  event.altKey
                ) {
                  return;
                }

                const anchor =
                  event.target instanceof Element ? event.target.closest('a[href]') : null;
                if (
                  !(anchor instanceof HTMLAnchorElement) ||
                  anchor.target ||
                  anchor.hasAttribute('download')
                ) {
                  return;
                }

                const url = new URL(anchor.href, window.location.href);
                if (url.origin !== window.location.origin) return;
                if (
                  url.pathname === window.location.pathname &&
                  url.search === window.location.search &&
                  url.hash
                ) {
                  return;
                }

                event.preventDefault();
                const hash = url.hash ? url.hash.slice(1) : undefined;
                if (url.pathname === '/') void router.navigate({ to: '/', hash });
                else {
                  void router.navigate({
                    to: '/$',
                    params: { _splat: url.pathname.replace(/^\//, '') },
                    hash,
                  });
                }
              }}
            >
              <ArticleHtml html={html} />
            </div>
            {prev || next ? (
              <div className="wiki-pager">
                {prev ? (
                  <WikiLink className="wiki-pager-card" href={prev.url}>
                    <span className="wiki-pager-label">{t(m['article.previous'])}</span>
                    <span className="wiki-pager-title">{prev.title}</span>
                  </WikiLink>
                ) : (
                  <span />
                )}
                {next ? (
                  <WikiLink className="wiki-pager-card next" href={next.url}>
                    <span className="wiki-pager-label">{t(m['article.next'])}</span>
                    <span className="wiki-pager-title">{next.title}</span>
                  </WikiLink>
                ) : null}
              </div>
            ) : null}
          </>
        )}
      </article>
    </>
  );
}, 'WikiPage');

function Divider() {
  return <span className="wiki-editor-divider" />;
}

function ToolButton({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={cn('wiki-tool-btn', active && 'is-active')}
    >
      {children}
    </button>
  );
}
