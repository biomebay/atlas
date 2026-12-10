import { atom, type Atom, type AtomMut } from "@reatom/framework";
import { reatomComponent, useUpdate } from "@reatom/npm-react";
import { EditorContent, generateJSON, useEditor, useEditorState, type JSONContent } from "@tiptap/react";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import type { ReactNode } from "react";
import { env } from "@/shared/env";
import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import { Icon } from "@/shared/ui/icon";
import { Typography } from "@/shared/ui/typography";
import { Skeleton } from "@/shared/ui/skeleton";
import { Avatar } from "@/shared/ui/avatar";
import { Link } from "@/shared/components/config/link/link";
import { EmptyState } from "@/shared/ui/empty-state";
import { createLink } from "@/shared/components/config/link/link.model";
import { editorExtensions } from "@/shared/components/config/editor/editor.model";
import { EditorMenuBar } from "@/shared/components/config/editor/editor";
import { normalizeTiptapContent } from "@/shared/lib/tiptap-content";
import { translate } from "@/shared/locales/helpers";
import { createPrivatedSectionModel } from "../shared/models/factories/section-model";
import { actions } from "../shared/models/actions.model";
import {
  createNews, createNewsState, deleteNews, editNews, editNewsState,
  newsList, type NewsSingle,
} from "./models/news.model";
import { ButtonXSubmit, DeleteButton, EditButton, LinkButton } from "../shared/components/ui";
import { storageModel } from "./storage";

const CONTENT_LIMIT = 1024;

type NewsFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
};

const NewsField = ({ label, value, onChange, placeholder, required }: NewsFieldProps) => (
  <label className="flex w-full flex-col gap-1">
    <span className="text-[11px] font-medium uppercase tracking-wide text-neutral-500">
      {label}
      {required && <span className="text-red-400"> *</span>}
    </span>
    <Input
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder ?? label}
      className="h-9"
    />
  </label>
);

type NewsEditorProps = {
  initValue?: unknown;
  tempContentAtom: AtomMut<string>;
  isValidAtom: Atom<boolean>;
  saveAction: (json: JSONContent) => void;
};

/**
 * Inline editor for the news body. It writes HTML into `tempContentAtom` while
 * typing and only turns it into JSON when the author applies it, so a partially
 * typed document never reaches the model.
 */
const NewsEditor = reatomComponent<NewsEditorProps>(({
  ctx, tempContentAtom, isValidAtom, saveAction, initValue
}) => {
  const editor = useEditor({
    extensions: [
      ...editorExtensions,
      CharacterCount,
      Placeholder.configure({ placeholder: translate["panel.type-something"]() }),
    ],
    content: initValue as JSONContent | undefined,
    onUpdate: ({ editor }) => {
      tempContentAtom(ctx, editor.getHTML());
    },
  });

  const { charactersCount, wordsCount } = useEditorState({
    editor,
    selector: (state) => {
      if (state.editor.isDestroyed) return { charactersCount: 0, wordsCount: 0 };

      return {
        charactersCount: state.editor.storage.characterCount.characters(),
        wordsCount: state.editor.storage.characterCount.words(),
      };
    },
  });

  const overLimit = charactersCount > CONTENT_LIMIT;
  const isDisabled = !ctx.spy(isValidAtom) || overLimit;

  return (
    <div className="flex w-full flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wide text-neutral-500">
          {translate["panel.content-2"]()}<span className="text-red-400"> *</span>
        </span>
        <span className={`text-[11px] ${overLimit ? "text-red-400" : "text-neutral-500"}`}>
          {charactersCount}/{CONTENT_LIMIT}&nbsp;
          {translate["panel.characters"]()}{wordsCount}&nbsp;
          {translate["panel.words"]()}
        </span>
      </div>
      <div className="flex flex-col overflow-hidden rounded-lg border border-neutral-800">
        <EditorMenuBar editor={editor} />
        <EditorContent
          editor={editor}
          className="tiptap min-h-40 w-full bg-neutral-800/40 px-3 py-2 text-base"
        />
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-neutral-500">
          {overLimit
            ? translate["panel.the-text-is-too-long-shorten-it"]()
            : translate["panel.links-lists-and-tables-are-supported"]()
          }
        </span>
        <Button
          type="button"
          background="white"
          className="h-8 gap-1 text-sm font-semibold"
          disabled={isDisabled}
          onClick={() => {
            const html = ctx.get(tempContentAtom);
            if (!html) return;

            saveAction(generateJSON(html, editorExtensions));
          }}
        >
          <Icon name="sprite:check" className="size-4" />
          {translate["panel.apply"]()}</Button>
      </div>
    </div>
  );
}, "NewsEditor");

const linkErrorAtom = atom(false, "news.imageLinkError");

const isAbsoluteUrl = (value: string) => /^https?:\/\//i.test(value);

/** Bucket keys are stored as `news/art.webp`; pasted links stay absolute. */
const resolveVolumeUrl = (value: string) =>
  isAbsoluteUrl(value) ? value : `${env.VITE_VOLUME_URL}/${value}`;

type NewsImagePanelProps = {
  url: string;
  onUrlChange: (value: string) => void;
  onClear: () => void;
  storage: ReactNode;
  loading?: boolean;
};

const NewsImagePanel = reatomComponent<NewsImagePanelProps>(({
  ctx, url, onUrlChange, onClear, storage, loading
}) => {
  const linkError = ctx.spy(linkErrorAtom);
  const fullUrl = url ? resolveVolumeUrl(url) : "";

  return (
    <div className="flex w-full flex-col gap-2 rounded-xl border border-neutral-800 bg-neutral-900/40 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wide text-neutral-500">
          {translate["panel.image"]()}
        </span>
        {url && (
          <button
            type="button"
            onClick={onClear}
            className="text-[11px] text-neutral-400 underline hover:text-red-300"
          >
            {translate["panel.delete"]()}</button>
        )}
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex h-28 w-full shrink-0
          items-center justify-center overflow-hidden rounded-lg bg-neutral-800 sm:w-44">
          {url ? (
            <img
              src={fullUrl}
              alt=""
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : (
            <Typography className="px-2 text-center text-[11px] text-neutral-500">
              {loading ? translate["panel.loading"]() : translate["panel.no-image-selected"]()}
            </Typography>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <form
            className="flex items-center gap-1"
            onSubmit={(e) => {
              e.preventDefault();
              const value = String(new FormData(e.currentTarget).get("url") ?? "").trim();

              if (!isAbsoluteUrl(value)) {
                linkErrorAtom(ctx, true);
                return;
              }

              linkErrorAtom(ctx, false);
              onUrlChange(value);
            }}
          >
            <Input
              name="url"
              defaultValue={isAbsoluteUrl(url) ? url : ""}
              placeholder="https://..."
              aria-label={translate["panel.image-link"]()}
              className="h-8 text-sm"
            />
            <Button type="submit" background="default" className="h-8 shrink-0 text-sm font-semibold">
              {translate["panel.apply"]()}</Button>
          </form>
          {linkError && (
            <span className="text-[11px] text-red-400">
              {translate["panel.the-link-must-start-with-http-or-https"]()}
            </span>
          )}
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-neutral-500">{translate["panel.or"]()}</span>
            {storage}
          </div>
        </div>
      </div>
    </div>
  );
}, "NewsImagePanel");

const UserBadge = ({ nickname, avatar }: { nickname: string; avatar: string }) => {
  return (
    <Link href={createLink("player", nickname)} className="flex items-center gap-1">
      <Avatar nickname={nickname} url={avatar} className="size-5" />
      <Typography className="text-xs text-neutral-400">{nickname}</Typography>
    </Link>
  );
};

const NewsListItem = reatomComponent<NewsSingle>(({ ctx, id, title, imageUrl, creator }) => {
  return (
    <div
      className="flex w-full items-center justify-between gap-2 overflow-hidden rounded-lg
        border border-neutral-800 p-2 transition-colors hover:border-neutral-700"
    >
      <div className="flex min-w-0 items-center gap-2">
        <img
          src={imageUrl}
          alt={title}
          className="h-16 w-24 shrink-0 select-none rounded-lg object-cover"
        />
        <div className="flex min-w-0 flex-col items-start gap-1">
          <Typography className="truncate font-semibold">{title}</Typography>
          <UserBadge avatar={creator.avatar} nickname={creator.nickname} />
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <LinkButton link={createLink("news", id)} />
        <EditButton
          onClick={() => actions.open(ctx, { parent: "news", type: "edit", target: id })}
        />
        <DeleteButton
          onClick={() => deleteNews.deleteBefore(ctx, { id, title })}
          disabled={ctx.spy(deleteNews.submit.statusesAtom).isPending}
        />
      </div>
    </div>
  );
}, "NewsListItem");

const NewsList = reatomComponent(({ ctx }) => {
  useUpdate(newsList.fetch, []);

  if (ctx.spy(newsList.fetch.statusesAtom).isFirstPending) {
    return (
      <div className="flex h-full w-full flex-col gap-2">
        {Array.from({ length: 6 }).map((_, idx) => <Skeleton key={idx} className="h-16 w-full" />)}
      </div>
    );
  }

  const error = ctx.spy(newsList.fetch.errorAtom);
  if (error) return <span className="text-sm text-red">{error.message}</span>;

  const data = ctx.spy(newsList.fetch.dataAtom)?.data;
  if (!data) return <EmptyState icon="sprite:book" title={translate["panel.nothing-found"]()} />;

  return (
    <div className="flex h-full w-full flex-col gap-2">
      {data.map((news) => <NewsListItem key={news.id} {...news} />)}
    </div>
  );
}, "NewsList");

const { Storage: CreateNewsStorage } = storageModel({
  name: "create-news",
  as: "drawer",
  Slot: (
    <Button background="default" className="h-8 shrink-0 text-sm font-semibold">
      {translate["panel.from-storage"]()}
    </Button>
  ),
  onSelectFile(ctx, fileName) {
    createNewsState.imageUrl.data(ctx, fileName);
    createNewsState.imageUrl.isError.reset(ctx);
    createNewsState.imageUrl.isLoading.reset(ctx);
    createNewsState.imageUrl.isOpen.reset(ctx);
  },
});

const CreateNewsSubmit = reatomComponent(({ ctx }) => {
  const isDisabled = !ctx.spy(createNews.isValid)
    || ctx.spy(createNews.submit.statusesAtom).isPending;

  return <ButtonXSubmit onClick={() => createNews.submit(ctx)} disabled={isDisabled} />;
}, "CreateNewsSubmit");

const CreateNewsForm = reatomComponent(({ ctx }) => {
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="grid w-full gap-3 sm:grid-cols-2">
        <NewsField
          label={translate["panel.title"]()}
          required
          value={ctx.spy(createNewsState.title)}
          onChange={(v) => createNewsState.title(ctx, v)}
        />
        <NewsField
          label={translate["panel.description"]()}
          required
          value={ctx.spy(createNewsState.desc)}
          onChange={(v) => createNewsState.desc(ctx, v)}
        />
      </div>
      <NewsImagePanel
        url={ctx.spy(createNewsState.imageUrl.data)}
        loading={ctx.spy(createNewsState.imageUrl.isLoading)}
        onUrlChange={(v) => {
          createNewsState.imageUrl.isError(ctx, false);
          createNewsState.imageUrl.isLoading(ctx, false);
          createNewsState.imageUrl.data(ctx, v);
        }}
        onClear={() => {
          createNewsState.imageUrl.data(ctx, "");
          createNewsState.imageUrl.isError(ctx, false);
          createNewsState.imageUrl.isLoading(ctx, false);
        }}
        storage={<CreateNewsStorage />}
      />
      <NewsEditor
        isValidAtom={createNews.contentIsValid}
        tempContentAtom={createNewsState.tempContent}
        saveAction={(json) => createNews.saveContent(ctx, json)}
      />
    </div>
  );
}, "CreateNewsForm");

const { Storage: EditNewsStorage } = storageModel({
  name: "edit-news",
  as: "drawer",
  Slot: (
    <Button background="default" className="h-8 shrink-0 text-sm font-semibold">
      {translate["panel.from-storage"]()}
    </Button>
  ),
  onSelectFile(ctx, fileName) {
    editNews.updateField(ctx, "imageUrl", fileName);
  },
});

const EditNewsSubmit = reatomComponent(({ ctx }) => {
  const isDisabled = !ctx.spy(editNews.isValid)
    || ctx.spy(editNews.submit.statusesAtom).isPending;

  return <ButtonXSubmit onClick={() => editNews.submit(ctx)} disabled={isDisabled} />;
}, "EditNewsSubmit");

const EditNewsForm = reatomComponent(({ ctx }) => {
  // The form is the owner of the edit state: fill it when it opens, clear it when it closes.
  useUpdate((ctx) => { editNews.reset(ctx) }, []);
  useUpdate((ctx, item) => { if (item) editNews.fill(ctx, item) }, [editNews.item]);

  const item = ctx.spy(editNews.item);

  if (!item) {
    const isLoading = ctx.spy(newsList.fetch.statusesAtom).isPending;

    if (isLoading) {
      return <Skeleton className="h-40 w-full" />;
    }

    return <Typography>{translate["panel.the-selected-object-was-not-found"]()}</Typography>;
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="grid w-full gap-3 sm:grid-cols-2">
        <NewsField
          label={translate["panel.title"]()}
          required
          value={ctx.spy(editNewsState.title)}
          onChange={(v) => editNews.updateField(ctx, "title", v)}
        />
        <NewsField
          label={translate["panel.description"]()}
          required
          value={ctx.spy(editNewsState.description)}
          onChange={(v) => editNews.updateField(ctx, "description", v)}
        />
      </div>
      <NewsImagePanel
        url={ctx.spy(editNewsState.imageUrl)}
        onUrlChange={(v) => editNews.updateField(ctx, "imageUrl", v)}
        onClear={() => editNews.updateField(ctx, "imageUrl", "")}
        storage={<EditNewsStorage />}
      />
      <NewsEditor
        key={item.id}
        initValue={normalizeTiptapContent(item.content)}
        isValidAtom={editNews.contentIsValid}
        tempContentAtom={editNewsState.tempContent}
        saveAction={(json) => editNews.saveContent(ctx, json)}
      />
    </div>
  );
}, "EditNewsForm");

export const newsSection = createPrivatedSectionModel({
  event: "news",
  components: {
    header: {
      create: <CreateNewsSubmit />,
      edit: <EditNewsSubmit />,
    },
    content: {
      create: <CreateNewsForm />,
      edit: <EditNewsForm />,
      view: <NewsList />,
    },
  },
});
