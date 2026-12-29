import { action, atom, type AtomState, type Ctx, type CtxSpy } from "@reatom/framework"
import { reatomComponent, useUpdate } from "@reatom/npm-react"
import { cn } from "cnfast"
import { type PropsWithChildren, type ReactNode } from "react"
import { EditorContent, useEditor, type Editor } from "@tiptap/react"
import { Portal } from "@ark-ui/react/portal"
import { Select, createListCollection } from "@ark-ui/react/select"
import { Button } from "@/shared/ui/button"
import { Skeleton } from "@/shared/ui/skeleton"
import { Typography } from "@/shared/ui/typography"
import { EmptyState } from "@/shared/ui/empty-state"
import { Icon } from "@/shared/ui/icon"
import { ErrorBlock } from "@/shared/ui/error-block"
import { Input } from "@/shared/ui/input"
import { Switch } from "@/shared/ui/switch"
import { Toolbar, ToolbarActions, ToolbarGroup, ToolbarSelect } from "@/shared/ui/toolbar"
import { selectContentBaseStyle, selectVariant } from "@/shared/ui/select"
import { editorExtensions } from "@/shared/components/config/editor/editor.model"
import { EditorMenuBar } from "@/shared/components/config/editor/editor"
import { normalizeTiptapContent } from "@/shared/lib/tiptap-content"
import { getFromDictionary } from "@/shared/models/app/utils"
import { getStaticImage } from "@/shared/lib/helpers"
import { createLink } from "@/shared/components/config/link/link.model"
import { currentUserState } from "@/shared/models/current-user/index.model"
import { GAME_CURRENCIES } from "@/shared/schemas/payment"
import { translate } from "@/shared/locales/helpers"
import { DeleteButton, EditButton, LinkButton, SectionCreateButton, SectionWrapper } from "../shared/components/ui"
import {
  createStoreItem, createStoreItemState, createStoreItemValidationAtom,
  deleteStoreItem, duplicateStoreItem, editStoreItem, editStoreItemAttemptedAtom,
  editStoreItemState, editStoreItemValidationAtom, itemToEditAtom,
  storeItems, storeState, type AdminStoreItem, type AdminStoreItemsParams,
} from "./models/store.model"

export const currencyValues = [...GAME_CURRENCIES];
export const getCurrencyTitle = (ctx: Ctx, val: string) => getFromDictionary(ctx, val)

export const CURRENCY_ITEMS = (ctx: Ctx) => currencyValues.map((value) => ({
  value,
  title: getCurrencyTitle(ctx, value),
}));

export const TYPE_ITEMS = [
  { title: translate["panel.event"](), value: "event" },
  { title: translate["panel.donation"](), value: "donate" },
  { title: translate["panel.cosmetic"](), value: "cosmetic" },
  { title: translate["panel.kit"](), value: "kit" },
]

const IMPACT_ITEMS = [
  { title: translate["panel.gameplay-impact-none"](), value: "none" },
  { title: translate["panel.gameplay-impact-cosmetic"](), value: "cosmetic" },
  { title: translate["panel.gameplay-impact-advantage"](), value: "advantage" },
]

const impactTitle = (value: string) =>
  IMPACT_ITEMS.find((item) => item.value === value)?.title ?? value

export const createTouchedAtom = atom<Set<string>>(new Set<string>(), "createStoreItemTouched")
export const createAttemptedAtom = atom(false, "createStoreItemAttempted")

export const markCreateTouched = action((ctx, field: string) => {
  const next = new Set(ctx.get(createTouchedAtom))
  next.add(field)
  createTouchedAtom(ctx, next)
}, "createStoreItemTouched.mark")

export const Field = ({ label, required, hint, error, children }: PropsWithChildren<{
  label: string
  required?: boolean
  hint?: string
  error?: string
}>) => (
  <div className="flex flex-col gap-1 w-full">
    <span className="text-xs font-medium text-neutral-400">
      {label}
      {required && <span className="text-red"> *</span>}
    </span>
    {children}
    {error && <span className="text-[11px] text-red">{error}</span>}
    {!error && hint && <span className="text-[11px] text-neutral-500">{hint}</span>}
  </div>
)

type SelectOption = { title: string; value: string }

const FormSelect = ({ label, items, value, onValueChange, required, hint, error }: {
  label: string
  items: SelectOption[]
  value: string
  onValueChange: (value: string) => void
  required?: boolean
  hint?: string
  error?: string
}) => {
  const collection = createListCollection({ items })
  const title = items.find((item) => item.value === value)?.title ?? value

  return (
    <Field label={label} required={required} hint={hint} error={error}>
      <Select.Root
        collection={collection}
        value={[value]}
        onValueChange={({ value: next }) => { if (next[0]) onValueChange(next[0]) }}
      >
        <Select.Control className={selectVariant.control()}>
          <Select.Trigger className={selectVariant.trigger()}>
            <Select.ValueText>{title}</Select.ValueText>
          </Select.Trigger>
          <div className={selectVariant.indicators()}>
            <Select.Indicator className={selectVariant.indicator()}>
              <Icon name="sprite:selector" className="size-5" />
            </Select.Indicator>
          </div>
        </Select.Control>
        <Portal>
          <Select.Positioner>
            <Select.Content className={selectVariant.content()} style={selectContentBaseStyle}>
              <Select.ItemGroup className={selectVariant.itemGroup()}>
                {items.map((item) => (
                  <Select.Item key={item.value} item={item} className={selectVariant.item()}>
                    <Select.ItemText className={selectVariant.itemText()}>{item.title}</Select.ItemText>
                    <Select.ItemIndicator className={selectVariant.itemIndicator()}>
                      <Icon name="sprite:check" className="size-4" />
                    </Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.ItemGroup>
            </Select.Content>
          </Select.Positioner>
        </Portal>
        <Select.HiddenSelect />
      </Select.Root>
    </Field>
  )
}

const EditorField = ({ editor }: { editor: Editor }) => (
  <div className="flex min-w-0 flex-col gap-2">
    <span className="text-xs font-medium text-neutral-400">{translate["panel.content-3"]()}</span>
    <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-neutral-800">
      <EditorMenuBar editor={editor} />
      <EditorContent
        editor={editor}
        className="tiptap min-h-40 w-full bg-neutral-800/40 px-3 py-2 text-base"
      />
    </div>
  </div>
)

const ItemPreviewCard = ({
  imgUrl, title, description, price, currencyTitle, typeTitle, impact, sellable, itemId,
  actionLabel, actionDisabled, onAction, errorText,
}: {
  imgUrl?: string | null
  title?: string
  description?: string | null
  price?: string
  currencyTitle: string
  typeTitle: string
  impact: "none" | "cosmetic" | "advantage"
  sellable: boolean
  itemId?: number
  actionLabel: string
  actionDisabled?: boolean
  onAction: () => void
  errorText?: string
}) => (
  <aside className="flex flex-col gap-3 rounded-xl border border-neutral-800 bg-neutral-900/60 p-3 lg:sticky lg:top-3">
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs font-medium uppercase tracking-wide text-neutral-500">
        {translate["panel.preview"]()}
      </span>
      {itemId != null && <span className="text-[11px] text-neutral-500">#{itemId}</span>}
    </div>
    <img
      src={imgUrl ? storeImageSrc(imgUrl) : getStaticImage("icons/adventure_icon.png")}
      alt=""
      className="aspect-square w-full rounded-lg bg-neutral-800 object-contain"
    />
    <div className="flex min-h-14 flex-col gap-1">
      <Typography className="font-semibold leading-tight line-clamp-2">
        {title || translate["panel.item-name"]()}
      </Typography>
      <Typography color="gray" className="text-xs line-clamp-3">
        {description || translate["panel.item-description"]()}
      </Typography>
    </div>
    <div className="flex flex-wrap items-center gap-1">
      <span className="rounded-md bg-neutral-800 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-neutral-300">
        {typeTitle}
      </span>
      <span className="rounded-md bg-neutral-800 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-neutral-300">
        {impactTitle(impact)}
      </span>
      <span className={cn(
        "rounded-md px-1.5 py-0.5 text-[10px] uppercase tracking-wide",
        sellable ? "bg-green-950 text-green-300" : "bg-neutral-800 text-neutral-500",
      )}>
        {sellable ? translate["panel.on-sale"]() : translate["panel.hidden-in-store"]()}
      </span>
    </div>
    <div className="flex items-center justify-between gap-2 border-t border-neutral-800 pt-3 text-sm">
      <span className="font-semibold tabular-nums">
        {price || "0"} {currencyTitle}
      </span>
    </div>
    <Button
      className="h-10 w-full items-center justify-center gap-2 bg-neutral-50 px-4 text-neutral-950 hover:bg-neutral-200"
      disabled={actionDisabled}
      onClick={onAction}
    >
      <Typography className="text-base font-semibold text-neutral-950">
        {actionLabel}
      </Typography>
      <Icon name="sprite:check" className="size-4.5" />
    </Button>
    {errorText && <span className="text-[11px] text-red">{errorText}</span>}
  </aside>
)

const fieldLabels: Record<string, () => string> = {
  title: translate["panel.title-2"],
  description: translate["panel.description"],
  value: translate["panel.value"],
  price: translate["panel.price"],
  command: translate["panel.grant-command"],
  refund_cmd: translate["panel.refund-command"],
  gameplay_impact: translate["panel.gameplay-impact"],
  sellable_for_fiat: translate["panel.sellable-for-fiat"],
  type: translate["panel.type"],
  currency: translate["panel.currency"],
}

const validationSummary = (errors: Record<string, string>) => {
  const labels = Object.keys(errors).map((key) => fieldLabels[key]?.() ?? key)
  return `${translate["panel.fill-in-the-required-fields"]()} ${labels.join(", ")}`
}

export const uploadLabel = ({ imageUploading, imgUrl }: { imageUploading: boolean, imgUrl?: string | null }) => {
  if (imageUploading) return translate["panel.loading-2"]()
  if (imgUrl) return translate["panel.replace"]()
  return translate["panel.select-a-file"]()
}

/** Legacy rows may already store a full URL; new uploads store a `static` key. */
export const storeImageSrc = (value: string) =>
  value.includes("https://") ? value : getStaticImage(value)

export const StoreImageField = ({ value, uploading, error, onFile, onClear }: {
  value?: string | null
  uploading: boolean
  error?: string
  onFile: (file: File) => void
  onClear: () => void
}) => (
  <Field
    label={translate["panel.picture"]()}
    hint={translate["panel.png-jpeg-or-webp-up-to-2-mb"]()}
    error={error}
  >
    <div className="flex flex-wrap items-center gap-2">
      <label className="inline-flex h-10 items-center rounded-xl bg-neutral-800 px-4 text-sm cursor-pointer hover:bg-neutral-700">
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          disabled={uploading}
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) onFile(file)
            event.currentTarget.value = ""
          }}
        />
        {uploadLabel({ imageUploading: uploading, imgUrl: value })}
      </label>
      {value && (
        <>
          <img
            src={storeImageSrc(value)}
            alt=""
            className="size-10 rounded-lg object-cover"
          />
          <Button
            background="default"
            className="h-10 px-3 text-xs"
            onClick={onClear}
          >
            {translate["panel.remove"]()}</Button>
        </>
      )}
    </div>
  </Field>
)

export const fieldError = (ctx: CtxSpy, field: string, errors: Record<string, string>) => {
  if (!ctx.spy(createAttemptedAtom) && !ctx.spy(createTouchedAtom).has(field)) return undefined
  return errors[field]
}

export const textareaClass = `
  px-4 py-2 min-h-20 text-sm rounded-xl placeholder:text-neutral-400
  bg-neutral-800 border outline-none border-transparent resize-y
  focus-within:ring-2 focus-within:ring-inset focus-within:ring-green-500
`


export const CreateItem = reatomComponent(({ ctx }) => {
  const editor = useEditor({
    extensions: editorExtensions,
    onUpdate: ({ editor }) => {
      createStoreItemState.content(ctx, editor.getJSON())
    }
  })

  const validation = ctx.spy(createStoreItemValidationAtom)
  const imageUploading = ctx.spy(createStoreItemState.imageUploading)
  const imageError = ctx.spy(createStoreItemState.imageError)
  const imgUrl = ctx.spy(createStoreItemState.imgUrl)
  const pending = ctx.spy(createStoreItem.submit.statusesAtom).isPending
  const type = ctx.spy(createStoreItemState.type)
  const typeTitle = TYPE_ITEMS.find((item) => item.value === type)?.title ?? type
  const impact = ctx.spy(createStoreItemState.gameplayImpact)
  const currency = ctx.spy(createStoreItemState.currency)
  const currencyTitle = getCurrencyTitle(ctx, currency)
  const sellable = ctx.spy(createStoreItemState.sellableForFiat)
  const canSell = impact !== "advantage" && currency === "BELKOIN"
  const attempted = ctx.spy(createAttemptedAtom)

  const onFile = (file: File | undefined) => {
    if (!file) return
    createStoreItemState.imageError(ctx, null)
    createStoreItem.uploadImage(ctx, file)
  }

  return (
    <div className="grid w-full items-start gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
      <div className="flex min-w-0 flex-col gap-4">
        <Field label={translate["panel.title-2"]()} required error={fieldError(ctx, "title", validation.errors)}>
          <Input
            value={ctx.spy(createStoreItemState.title)}
            onChange={e => createStoreItemState.title(ctx, e.target.value)}
            onBlur={() => markCreateTouched(ctx, "title")}
            placeholder={translate["panel.for-example-archon"]()}
          />
        </Field>
        <Field
          label={translate["panel.description"]()}
          hint={translate["panel.short-text-under-the-name-in-the-store"]()}
        >
          <textarea
            value={ctx.spy(createStoreItemState.description) ?? ""}
            onChange={e => createStoreItemState.description(ctx, e.target.value || null)}
            placeholder={translate["panel.what-the-player-gets"]()}
            className={textareaClass}
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormSelect
            label={translate["panel.type"]()}
            required
            items={TYPE_ITEMS}
            value={type}
            onValueChange={(value) => createStoreItemState.type(
              ctx,
              value as AtomState<typeof createStoreItemState.type>,
            )}
          />
          <FormSelect
            label={translate["panel.currency"]()}
            required
            items={CURRENCY_ITEMS(ctx)}
            value={currency}
            onValueChange={(value) => {
              const nextCurrency = value as AtomState<typeof createStoreItemState.currency>
              createStoreItemState.currency(ctx, nextCurrency)
              if (nextCurrency === "CHARISM") {
                createStoreItemState.sellableForFiat(ctx, false)
              }
            }}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormSelect
            label={translate["panel.gameplay-impact"]()}
            required
            items={IMPACT_ITEMS}
            value={impact}
            hint={impact === "advantage" || type === "kit"
              ? translate["panel.kit-policy-hint"]()
              : undefined}
            error={fieldError(ctx, "gameplay_impact", validation.errors)}
            onValueChange={(value) => {
              const nextImpact = value as AtomState<typeof createStoreItemState.gameplayImpact>
              createStoreItemState.gameplayImpact(ctx, nextImpact)
              if (nextImpact === "advantage") {
                createStoreItemState.sellableForFiat(ctx, false)
              }
            }}
          />
          <Field
            label={translate["panel.sellable-for-fiat"]()}
            hint={translate["panel.sellable-compliance-hint"]()}
            error={fieldError(ctx, "sellable_for_fiat", validation.errors)}
          >
            <div className="flex min-h-10 items-center">
              <Switch
                checked={sellable && canSell}
                disabled={!canSell}
                label={translate["panel.on-sale"]()}
                onCheckedChange={({ checked }) => {
                  if (typeof checked === "boolean") {
                    createStoreItemState.sellableForFiat(ctx, checked)
                  }
                }}
              />
            </div>
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={translate["panel.price"]()} required error={fieldError(ctx, "price", validation.errors)}>
            <Input
              value={ctx.spy(createStoreItemState.price) ?? ""}
              onChange={e => createStoreItemState.price(ctx, e.target.value)}
              onBlur={() => markCreateTouched(ctx, "price")}
              placeholder="0"
              type="number"
              min={0}
            />
          </Field>
          <Field
            label={translate["panel.value"]()}
            required
            hint={translate["panel.what-is-substituted-into-the-command-as-value"]({ value: "{value}" })}
            error={fieldError(ctx, "value", validation.errors)}
          >
            <Input
              value={ctx.spy(createStoreItemState.value) ?? ""}
              onChange={e => createStoreItemState.value(ctx, e.target.value)}
              onBlur={() => markCreateTouched(ctx, "value")}
              placeholder={translate["panel.for-example-1"]()}
            />
          </Field>
        </div>
        <Field
          label={translate["panel.grant-command"]()}
          hint={translate["panel.tokens-player-and-value-the-command-runs-from-th"]({ player: "{player}", value: "{value}" })}
          error={fieldError(ctx, "command", validation.errors)}
        >
          <Input
            value={ctx.spy(createStoreItemState.command) ?? ""}
            onChange={e => createStoreItemState.command(ctx, e.target.value)}
            onBlur={() => markCreateTouched(ctx, "command")}
            placeholder="give {player} diamond 1"
          />
        </Field>
        <Field label={translate["panel.refund-command"]()} hint={translate["panel.optional-what-to-run-on-refund"]()}>
          <Input
            value={ctx.spy(createStoreItemState.refundCmd) ?? ""}
            onChange={e => createStoreItemState.refundCmd(ctx, e.target.value || null)}
            placeholder="take {player} diamond 1"
          />
        </Field>
        <StoreImageField
          value={imgUrl}
          uploading={imageUploading}
          error={imageError ?? undefined}
          onFile={(file) => onFile(file)}
          onClear={() => createStoreItemState.imgUrl(ctx, null)}
        />
        <EditorField editor={editor} />
      </div>
      <ItemPreviewCard
        imgUrl={imgUrl}
        title={ctx.spy(createStoreItemState.title)}
        description={ctx.spy(createStoreItemState.description)}
        price={ctx.spy(createStoreItemState.price)}
        currencyTitle={currencyTitle}
        typeTitle={typeTitle}
        impact={impact}
        sellable={sellable && canSell}
        actionLabel={translate["panel.create"]()}
        actionDisabled={pending || imageUploading}
        onAction={() => {
          createAttemptedAtom(ctx, true)
          if (validation.valid) createStoreItem.submit(ctx)
        }}
        errorText={attempted && !validation.valid ? validationSummary(validation.errors) : undefined}
      />
    </div>
  )
}, "CreateItem")


export const EditItem = reatomComponent(({ ctx }) => {
  const data = ctx.spy(itemToEditAtom);

  const editor = useEditor({
    extensions: editorExtensions,
    onUpdate: ({ editor }) => {
      editStoreItemState.content(ctx, editor.getJSON())
    }
  })

  useUpdate((ctx) => {
    if (!data) return;

    editStoreItem.load(ctx, data);
    editor.commands.setContent(normalizeTiptapContent(data.content))
  }, [data?.id, editor])

  if (ctx.spy(storeItems.fetch.statusesAtom).isPending) {
    return <Skeleton className="h-24 w-full" />
  }

  if (!data) {
    return <Typography>{translate["panel.item-not-found"]()}</Typography>;
  }

  const type = ctx.spy(editStoreItemState.type)
  const typeTitle = TYPE_ITEMS.find((item) => item.value === type)?.title ?? type
  const validation = ctx.spy(editStoreItemValidationAtom)
  const attempted = ctx.spy(editStoreItemAttemptedAtom)
  const imageUploading = ctx.spy(editStoreItemState.imageUploading)
  const imageError = ctx.spy(editStoreItemState.imageError)
  const fieldError = (field: string) => attempted ? validation.errors[field] : undefined
  const impact = ctx.spy(editStoreItemState.gameplayImpact)
  const currency = ctx.spy(editStoreItemState.currency)
  const currencyTitle = getCurrencyTitle(ctx, currency)
  const sellable = ctx.spy(editStoreItemState.sellableForFiat)
  const canSell = impact !== "advantage" && currency === "BELKOIN"
  const imageUrl = ctx.spy(editStoreItemState.imageUrl)
  const pending = ctx.spy(editStoreItem.submit.statusesAtom).isPending
  const errorText = attempted && !validation.valid ? validationSummary(validation.errors) : undefined
  const submit = () => {
    editStoreItemAttemptedAtom(ctx, true)
    if (validation.valid) editStoreItem.submit(ctx, data.id)
  }

  return (
    <div className="grid w-full items-start gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
      <div className="flex min-w-0 flex-col gap-4">
        <Field label={translate["panel.title-2"]()} required error={fieldError("title")}>
          <Input
            value={ctx.spy(editStoreItemState.title)}
            onChange={e => editStoreItemState.title(ctx, e.target.value)}
            placeholder={translate["panel.for-example-archon"]()}
          />
        </Field>
        <Field
          label={translate["panel.description"]()}
          hint={translate["panel.short-text-under-the-name-in-the-store"]()}
        >
          <textarea
            value={ctx.spy(editStoreItemState.description) ?? ""}
            onChange={e => editStoreItemState.description(ctx, e.target.value || null)}
            placeholder={translate["panel.what-the-player-gets"]()}
            className={textareaClass}
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormSelect
            label={translate["panel.type"]()}
            required
            items={TYPE_ITEMS}
            value={type}
            onValueChange={(value) => editStoreItemState.type(ctx, value)}
          />
          <FormSelect
            label={translate["panel.currency"]()}
            required
            items={CURRENCY_ITEMS(ctx)}
            value={currency}
            onValueChange={(value) => {
              editStoreItemState.currency(ctx, value)
              if (value === "CHARISM") {
                editStoreItemState.sellableForFiat(ctx, false)
              }
            }}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormSelect
            label={translate["panel.gameplay-impact"]()}
            required
            items={IMPACT_ITEMS}
            value={impact}
            hint={impact === "advantage" || type === "kit"
              ? translate["panel.kit-policy-hint"]()
              : undefined}
            error={fieldError("gameplay_impact")}
            onValueChange={(value) => {
              const nextImpact = value as "none" | "cosmetic" | "advantage"
              editStoreItemState.gameplayImpact(ctx, nextImpact)
              if (nextImpact === "advantage") {
                editStoreItemState.sellableForFiat(ctx, false)
              }
            }}
          />
          <Field
            label={translate["panel.sellable-for-fiat"]()}
            hint={translate["panel.sellable-compliance-hint"]()}
            error={fieldError("sellable_for_fiat")}
          >
            <div className="flex min-h-10 items-center">
              <Switch
                checked={sellable && canSell}
                disabled={!canSell}
                label={translate["panel.on-sale"]()}
                onCheckedChange={({ checked }) => {
                  if (typeof checked === "boolean") {
                    editStoreItemState.sellableForFiat(ctx, checked)
                  }
                }}
              />
            </div>
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={translate["panel.price"]()} required error={fieldError("price")}>
            <Input
              value={ctx.spy(editStoreItemState.price)}
              onChange={e => editStoreItemState.price(ctx, e.target.value)}
              placeholder="0"
              type="number"
              min={0}
            />
          </Field>
          <Field
            label={translate["panel.value"]()}
            required
            hint={translate["panel.what-is-substituted-into-the-command-as-value"]({ value: "{value}" })}
            error={fieldError("value")}
          >
            <Input
              value={ctx.spy(editStoreItemState.value)}
              onChange={e => editStoreItemState.value(ctx, e.target.value)}
              placeholder={translate["panel.for-example-1"]()}
            />
          </Field>
        </div>
        <Field
          label={translate["panel.grant-command"]()}
          hint={translate["panel.tokens-player-and-value-the-command-runs-from-th"]({ player: "{player}", value: "{value}" })}
          error={fieldError("command")}
        >
          <Input
            value={ctx.spy(editStoreItemState.command)}
            onChange={e => editStoreItemState.command(ctx, e.target.value)}
            placeholder={translate["panel.grant-command-2"]()}
          />
        </Field>
        <Field label={translate["panel.refund-command"]()} hint={translate["panel.optional-what-to-run-on-refund"]()}>
          <Input
            value={ctx.spy(editStoreItemState.refundCmd) ?? ""}
            onChange={e => editStoreItemState.refundCmd(ctx, e.target.value || null)}
            placeholder={translate["panel.refund-command-optional"]()}
          />
        </Field>
        <StoreImageField
          value={imageUrl}
          uploading={imageUploading}
          error={imageError ?? undefined}
          onFile={(file) => editStoreItem.uploadImage(ctx, file)}
          onClear={() => editStoreItemState.imageUrl(ctx, "")}
        />
        <EditorField editor={editor} />
      </div>
      <ItemPreviewCard
        imgUrl={imageUrl}
        title={ctx.spy(editStoreItemState.title)}
        description={ctx.spy(editStoreItemState.description)}
        price={ctx.spy(editStoreItemState.price)}
        currencyTitle={currencyTitle}
        typeTitle={typeTitle}
        impact={impact}
        sellable={sellable && canSell}
        itemId={data.id}
        actionLabel={translate["panel.apply"]()}
        actionDisabled={pending || imageUploading}
        onAction={submit}
        errorText={errorText}
      />
    </div>
  )
}, "EditItem")


const StoreItem = reatomComponent<AdminStoreItem>(({ ctx, imageUrl, description, title, id, gameplay_impact, sellable_for_fiat, ...base }) => {
  const item = {
    imageUrl, description, title, id, gameplay_impact, sellable_for_fiat, ...base
  }
  const visibilityLabel = sellable_for_fiat
    ? translate["panel.on-sale"]()
    : translate["panel.hidden-in-store"]()
  const typeLabel = TYPE_ITEMS.find((item) => item.value === base.type)?.title ?? base.type
  const impactLabel = impactTitle(gameplay_impact)
  const badges = (
    <div className="flex flex-wrap items-center gap-1">
      <span className="rounded-md bg-neutral-800 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-neutral-300">
        {typeLabel}
      </span>
      <span className="rounded-md bg-neutral-800 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-neutral-400">
        {impactLabel}
      </span>
      <span className={cn(
        "rounded-md px-1.5 py-0.5 text-[10px] uppercase tracking-wide",
        sellable_for_fiat ? "bg-green-950 text-green-300" : "bg-neutral-800 text-neutral-500",
      )}>
        {visibilityLabel}
      </span>
    </div>
  )

  const permissions = ctx.spy(currentUserState.perms)
  const canCreate = permissions.includes("store.item.create")
  const canUpdate = permissions.includes("store.item.update")
  const canDelete = permissions.includes("store.item.delete")

  return (
    <div className="flex w-full flex-col gap-2 rounded-lg border border-neutral-800 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-4">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <img
          src={imageUrl}
          alt=""
          className="hidden size-10 min-h-10 min-w-10 rounded-lg bg-neutral-800 object-contain sm:block"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <Typography className="truncate">
            {title}
          </Typography>
          <Typography color="gray" className="truncate text-sm">
            {description}
          </Typography>
          <div className="mt-1 flex flex-wrap items-center gap-2 sm:hidden">
            <span className="text-xs font-semibold tabular-nums">
              {base.price} {getCurrencyTitle(ctx, base.currency)}
            </span>
            {badges}
          </div>
        </div>
      </div>
      <div className="hidden shrink-0 flex-col items-end gap-1 sm:flex">
        <span className="text-sm font-semibold tabular-nums">
          {base.price} {getCurrencyTitle(ctx, base.currency)}
        </span>
        {badges}
      </div>
      <div className="flex shrink-0 items-center justify-end gap-2">
        <div className="flex items-center gap-1 rounded-lg border border-neutral-800 p-1">
          <LinkButton
            link={createLink("store", id)}
            label={translate["panel.open-the-preview"]()}
          />
          {canUpdate && (
            <EditButton
              aria-label={translate["panel.edit"]()}
              title={translate["panel.edit"]()}
              onClick={() => storeState.openEdit(ctx, id)}
            />
          )}
          {canCreate && canUpdate && (
            <Button
              aria-label={translate["panel.duplicate"]()}
              className="p-0! h-6! w-6! aspect-square bg-neutral-800 hover:bg-neutral-700"
              title={translate["panel.duplicate"]()}
              onClick={() => duplicateStoreItem(ctx, id)}
            >
              <Icon name="sprite:copy" className="size-4" />
            </Button>
          )}
          {canDelete && (
            <DeleteButton
              aria-label={translate["panel.delete"]()}
              title={translate["panel.delete"]()}
              onClick={() => deleteStoreItem.before(ctx, item)}
            />
          )}
        </div>
      </div>
    </div>
  )
}, "StoreItem")

const StoreItemsSkeleton = () => Array.from({ length: 12 }).map((_, idx) =>
  <Skeleton key={idx} className="h-18 w-full" />)

export const StoreItems = reatomComponent(({ ctx }) => {
  useUpdate(storeItems.fetch, []);

  if (ctx.spy(storeItems.fetch.statusesAtom).isFirstPending) {
    return <StoreItemsSkeleton />
  }

  const error = ctx.spy(storeItems.fetch.errorAtom)
  if (error) {
    return (
      <div className="flex flex-col items-start gap-2">
        <ErrorBlock title={error.message} />
        <Button
          background="default"
          className="h-8 py-0 text-sm"
          onClick={() => storeItems.fetch(ctx)}
        >
          {translate["panel.retry"]()}
        </Button>
      </div>
    )
  }

  const data = ctx.spy(storeItems.fetch.dataAtom)?.data;
  if (!data) return null;

  const meta = ctx.spy(storeItems.fetch.dataAtom)?.meta;
  const loadingMore = ctx.spy(storeItems.loadMore.statusesAtom).isPending;
  const fetching = ctx.spy(storeItems.fetch.statusesAtom).isPending;
  const canCreate = ctx.spy(currentUserState.perms).includes("store.item.create")

  return (
    <div className="flex flex-col gap-2 w-full h-full">
      {!data.length ? (
        <EmptyState
          icon="sprite:basket"
          title={translate["panel.nothing-found"]()}
          action={canCreate && (
            <Button
              background="white"
              className="h-9 px-4 py-0 text-sm"
              onClick={() => storeState.openCreate(ctx)}
            >
              {translate["panel.create"]()}
            </Button>
          )}
        />
      ) : (
        <>
          <span className="text-[11px] text-neutral-500">
            {translate["panel.store-loaded"]({ count: data.length })}
          </span>
          {data.map((item) => <StoreItem key={item.id} {...item} />)}
        </>
      )}
      {meta?.hasNextPage && (
        <Button
          background="default"
          className="h-9 w-fit self-center py-0 text-sm"
          disabled={loadingMore || fetching}
          onClick={() => storeItems.loadMore(ctx)}
        >
          {translate["panel.show-more"]()}
        </Button>
      )}
    </div>
  )
}, "StoreItems")

export const Wrapper = reatomComponent<PropsWithChildren>(({ ctx, children }) => {
  const isLoading =
    ctx.spy(deleteStoreItem.submit.statusesAtom).isPending ||
    ctx.spy(editStoreItem.submit.statusesAtom).isPending ||
    ctx.spy(createStoreItem.submit.statusesAtom).isPending;
  const canCreate = ctx.spy(currentUserState.perms).includes("store.item.create")
  const target = ctx.spy(storeState.searchParamTarget)

  return (
    <SectionWrapper
      data-state={isLoading ? "loading" : "idle"}
      className="relative flex flex-col gap-2 w-full h-full
        data-[state=loading]:pointer-events-none data-[state=loading]:opacity-60 data-[state=idle]:pointer-events-auto"
    >
      {target === "view" && canCreate && (
        <SectionCreateButton
          label={translate["panel.create"]()}
          onClick={() => storeState.openCreate(ctx)}
        />
      )}
      {children}
    </SectionWrapper>
  )
}, "Wrapper")


const STORE_CATEGORIES: { value: AdminStoreItemsParams["category"], title: () => string }[] = [
  { value: "all", title: translate["panel.all-categories"] },
  { value: "donate", title: translate["panel.donation"] },
  { value: "event", title: translate["panel.event"] },
  { value: "cosmetic", title: translate["panel.cosmetic"] },
  { value: "kit", title: translate["panel.kit"] },
]

export const StoreFilters = reatomComponent(({ ctx }) => {
  const category = ctx.spy(storeState.category)
  const wallet = ctx.spy(storeState.wallet)
  const searchQuery = ctx.spy(storeState.searchQuery)

  const wallets: { value: AdminStoreItemsParams["wallet"], title: string }[] = [
    { value: "ALL", title: translate["panel.all-wallets"]() },
    ...CURRENCY_ITEMS(ctx).map((item) => ({
      value: item.value as AdminStoreItemsParams["wallet"],
      title: item.title,
    })),
  ]

  const hasFilters = category !== "all" || wallet !== "ALL" || searchQuery.length > 0

  return (
    <Toolbar>
      <ToolbarGroup>
        <div className="relative col-span-2 flex min-w-0 items-center sm:col-span-1 sm:flex-1">
          <Input
            value={searchQuery}
            className="h-10 pr-9"
            placeholder={translate["panel.search-by-title"]()}
            onChange={(event) => storeItems.search(ctx, event.target.value)}
          />
          {searchQuery.length > 0 && (
            <button
              type="button"
              aria-label={translate["panel.clear"]()}
              className="absolute right-2 flex size-7 items-center justify-center rounded-lg
                text-neutral-400 duration-150 hover:bg-neutral-700 hover:text-neutral-100"
              onClick={() => storeItems.search(ctx, "")}
            >
              <Icon name="sprite:x" className="size-4" />
            </button>
          )}
        </div>
        <ToolbarSelect
          label={translate["panel.category"]()}
          surface="card"
          items={STORE_CATEGORIES.map((item) => ({
            label: item.title(),
            value: item.value,
          }))}
          value={[category]}
          onValueChange={(value) => storeItems.setCategory(
            ctx,
            value as AdminStoreItemsParams["category"],
          )}
        />
        <ToolbarSelect
          label={translate["panel.wallet"]()}
          surface="card"
          items={wallets.map((item) => ({
            label: item.title,
            value: item.value,
          }))}
          value={[wallet]}
          onValueChange={(value) => storeItems.setWallet(
            ctx,
            value as AdminStoreItemsParams["wallet"],
          )}
        />
      </ToolbarGroup>
      {hasFilters && (
        <ToolbarActions>
          <Button
            background="default"
            className="h-10 px-3 text-xs"
            onClick={() => storeItems.resetFilters(ctx)}
          >
            {translate["panel.reset-the-filters"]()}
          </Button>
        </ToolbarActions>
      )}
    </Toolbar>
  )
}, "StoreFilters")


const titles: Record<AtomState<typeof storeState.searchParamTarget>, string> = {
  "create": translate["panel.item-creation"](),
  "edit": translate["panel.item-editing"](),
  "view": translate["panel.view-items"]()
}

const headerTitleAtom = atom((ctx) =>
  titles[ctx.spy(storeState.searchParamTarget)], "headerTitle"
)


export const StoreHeader = reatomComponent(({ ctx }) => {
  const title = ctx.spy(headerTitleAtom);
  const target = ctx.spy(storeState.searchParamTarget)

  return (
    <div className="flex items-center justify-between gap-1 w-full">
      <div className="flex min-w-0 flex-col gap-0.5">
        <Typography className='text-base font-semibold'>
          {title}
        </Typography>
        {target === "view" && (
          <Typography color="gray" className="text-xs">
            {translate["panel.subtitles.store"]()}
          </Typography>
        )}
      </div>
      {target !== "view" && (
        <Button
          background="default"
          className="h-9 px-3 py-0 text-sm"
          onClick={() => storeState.close(ctx)}
        >
          {translate["panel.back-to-store"]()}
        </Button>
      )}
    </div>
  )
}, "Header")

const COMPONENTS: Record<string, ReactNode> = {
  create: <CreateItem />,
  view: <StoreItems />,
  edit: <EditItem />,
}

export const Components = reatomComponent(({ ctx }) => COMPONENTS[ctx.spy(storeState.searchParamTarget)], "Components")
