# Editor

There is a single client component - `shared/components/wiki/wiki-page.tsx`. There is no separate editing
page: edits happen in place on the article, and the state lives in the Reatom model
`shared/models/wiki-page.model.ts`.

## State

`shared/models/wiki-page.model.ts`:

- `$draft: PageDraft | null` - `null` means read mode; actions are `start`, `patch`, `cancel`,
  `fail`, `save`. The draft carries the page `version` it started from.
- `$saveState` - `{ status: 'idle' | 'saving' | 'error', error }`.
- `$history` - `{ open, loading, error, items }`; actions `open`, `close`, `load`.
- `uploadImage(file)` - `POST /api/wiki/upload`, returns `/api/images/<id>`.

`$draft.save` is a `reatomAsync`: it takes the HTML from TipTap and an optional `onSaved`
callback, sends `PUT` to `/api/wiki/pages[/<slug>]` with the draft `version`, and on success
closes the draft and calls `onSaved`. The component passes `router.refresh()` there, so the
article, `<title>` and the sidebar update without a full page reload. 403 -> "No permission to
edit", 409 -> "Someone saved this page first", anything else -> "Could not save the page".

## Component

`WikiPage` is a `reatomComponent`; props: `server`, `slug`, `version`, `title`, `description`,
`html`, `translationStale`, `editSource`, `markdownUrl`, `canEdit`, `icon`.

`editSource` is the Russian row from `getPage`, while `title`/`description`/`html` may come from a
translation. The draft is started from `editSource`, so a save from the `en` locale still writes the
original page; edit mode shows a notice that the translation is updated separately. A draft whose
`slug` differs from the current page is ignored, so navigating away never saves into another article.

Read mode: `DocsTitle` with the icon, `DocsDescription`, "History" and "Edit" buttons (only when
`canEdit`), `MarkdownCopyButton` and the article HTML inside `DocsBody` via
`dangerouslySetInnerHTML`. A stale English translation shows a warning above the article and the
Russian original is rendered.

Edit mode: inline title and description fields, a sticky toolbar (`top-16`) and `EditorContent`
in a card, and at the bottom an error, a hint and the "Cancel" / "Save" buttons.

History: "History" opens a dialog with the last 50 editor saves (date, author, version, title).
"Load" puts that revision into the editor as a draft; saving it creates a new revision, so
history is append-only.

Toolbar: undo/redo, bold, italic, strikethrough, code, h2, h3, lists, quote, link, image,
table (3x3 insert and delete). The link is asked for via `window.prompt`; an empty string removes
the link. An image is a hidden `<input type=file>` (png/jpeg/webp/gif), after upload it is
inserted with `setImage({ src, alt: file.name })`.

Extensions: `StarterKit` (h2/h3 headings only, `link.openOnClick: false`),
`Image` (`allowBase64: false`), `TableKit`.

## API

`PUT /api/wiki/pages/[[...slug]]`
- no editor -> 403; no such page -> 404; no `html` -> 400;
- `title` is required, up to 200 characters, `description` is trimmed to 500;
- `version` is optional: when it does not match the stored `wiki_pages.version` the route answers
  409, so concurrent saves do not silently overwrite each other;
- `savePage` sanitizes the HTML, converts it to markdown, updates `content_hash` and the version,
  writes a `wiki_page_revisions` row and trims the history to 50 rows;
- the response is `{ ok, updatedAt, version }`.

`GET /api/wiki/history/[[...slug]]?server=`
- editor-only (403 otherwise);
- without `revision` returns `{ revisions: [{ id, version, title, author, createdAt }] }`, newest first;
- with `revision=<id>` returns `{ revision }` including `html` and `markdown`.

`POST /api/wiki/upload`
- the body is read with a hard cap (`content-length` fast path plus a counting stream) before the
  multipart parser allocates it, so an oversized request is rejected with 413 early;
- images from the MIME allowlist only, up to 8 MB, otherwise 415/413;
- id = `randomUUID()` + extension, the bytes go into `images`, the response is `{ url }`.

## Sanitizing

`lib/content/html.ts`, `sanitizeContent`: a tag allowlist (paragraphs, h2-h4, inline formatting, code/pre,
blockquote, lists, links, img, hr, figure, tables, sup/sub). Attributes are only `href/title/
target/rel` on links and `src/alt/width/height/loading` on images, schemes are `http/https/mailto/tel`.
External links get `target="_blank"` and `rel="noopener noreferrer"`.

`withHeadingIds` adds `id` to headings (TipTap does not set them), disambiguates duplicates with
`-1`, `-2` suffixes and builds the `toc` for `DocsPage`.

## Limitations

- Pages cannot be created or deleted in the editor: the set of slugs is defined by the database
  (seed / sync). Rename a page with `pnpm rename:page --from <old> --to <new>`; the old slug gets
  a 308 redirect.
- Sync and seed imports do not write revisions, and the history keeps the last 50 editor saves.
