import { PERMISSION } from "@repo/shared/types/gen/api/permissions"
import { reatomComponent, useUpdate } from "@reatom/npm-react"
import { Dialog } from "@ark-ui/react/dialog"
import { Portal } from "@ark-ui/react/portal"
import { cn } from "cnfast"
import { Button } from "@/shared/ui/button"
import { Icon } from "@/shared/ui/icon"
import { Input } from "@/shared/ui/input"
import { ErrorBlock } from "@/shared/ui/error-block"
import { EmptyState } from "@/shared/ui/empty-state"
import { PageLoader } from "@/shared/ui/page-loader"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table"
import { Typography } from "@/shared/ui/typography"
import { DialogClose, dialogVariant } from "@/shared/ui/dialog"
import { alertDialog } from "@/shared/components/config/alert-dialog/alert-dialog.model"
import { currentUserState } from "@/shared/models/current-user/index.model"
import {
  clientVersions, createOf, patchOf, publishedResourcePacks,
  serverEditor, serverFormFieldAtom, servers, type ServerForm, type ServerPayload,
} from "./models/servers.model"
import { translate } from "@/shared/locales/helpers"
import { DeleteButton } from "../shared/components/ui"
import { env } from "@/shared/env"

const LOADERS = ["fabric", "quilt", "neoforge", "forge", "vanilla"]

const Field = ({ label, val, onChange }: { label: string, val: string, onChange: (val: string) => void }) => (
  <label className="flex flex-col gap-1 w-full">
    <span className="text-xs font-medium text-neutral-400">
      {label}
    </span>
    <Input value={val} onChange={(e) => onChange(e.target.value)} />
  </label>
)

const SelectField = ({ label, val, options, labels, onChange }: {
  label: string, val: string, options: string[], labels?: Record<string, string>, onChange: (val: string) => void
}) => (
  <label className="flex flex-col gap-1 w-full">
    <span className="text-xs font-medium text-neutral-400">
      {label}
    </span>
    <select
      className="h-10 rounded-xl bg-neutral-800 px-4 text-sm text-neutral-100 outline-none focus:ring-2 focus:ring-green-500"
      value={val}
      onChange={(e) => onChange(e.target.value)}
    >
      {options.map((o) => (
        <option key={o} value={o}>{labels?.[o] ?? o}</option>
      ))}
    </select>
  </label>
)

const ServerTextField = reatomComponent<{ field: keyof ServerForm; label: string }>(({ ctx, field, label }) => {
  const value = ctx.spy(serverFormFieldAtom(field))

  return <Field label={label} val={value} onChange={(val) => serverEditor.set(ctx, field, val)} />
}, "ServerTextField")

const ServerSelectField = reatomComponent<{
  field: keyof ServerForm
  label: string
  options: string[]
  labels?: Record<string, string>
}>(({ ctx, field, label, options, labels }) => {
  const value = ctx.spy(serverFormFieldAtom(field))

  return (
    <SelectField
      label={label}
      val={value}
      options={options}
      labels={labels}
      onChange={(val) => serverEditor.set(ctx, field, val)}
    />
  )
}, "ServerSelectField")

const ServerOriginField = reatomComponent(({ ctx }) => {
  const mode = ctx.spy(serverEditor.mode)
  const server = ctx.spy(serverEditor.target)
  const origin = ctx.spy(serverFormFieldAtom("origin"))
  const value = mode === "create" ? origin : (server?.origin ?? "")

  return (
    <Field
      label="Origin"
      val={value}
      onChange={(val) => {
        if (mode === "create") serverEditor.set(ctx, "origin", val)
      }}
    />
  )
}, "ServerOriginField")

const ServerEditorForm = reatomComponent(({ ctx }) => {
  const clientVersion = ctx.spy(serverFormFieldAtom("client_version"))
  const javaMajor = ctx.spy(serverFormFieldAtom("java_major"))
  const resourcePack = ctx.spy(serverFormFieldAtom("resource_pack"))
  const versions = ctx.spy(clientVersions.fetch.dataAtom) ?? []
  const publishedPacks = ctx.spy(publishedResourcePacks.fetch.dataAtom) ?? []

  const versionOptions = clientVersion && !versions.includes(clientVersion)
    ? [clientVersion, ...versions]
    : versions
  const javaOptions = javaMajor && !["17", "21", "25"].includes(javaMajor)
    ? [javaMajor, "17", "21", "25"]
    : ["17", "21", "25"]
  const resourcePackOptions = ["", ...new Set([
    ...(resourcePack ? [resourcePack] : []),
    ...publishedPacks
      .filter((pack) => pack.versions.includes(clientVersion))
      .map((pack) => pack.name),
  ])]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
      <ServerTextField field="fullname" label={translate["panel.title-ru"]()} />
      <ServerTextField field="fullname_en" label={translate["panel.title-en"]()} />
      <ServerOriginField />
      <ServerTextField field="description" label={translate["panel.description"]()} />
      <ServerTextField field="thumbnail" label={translate["panel.preview-url"]()} />
      <ServerSelectField
        field="client_version"
        label={translate["panel.minecraft-version"]()}
        options={versionOptions.length > 0 ? versionOptions : [clientVersion]}
      />
      <ServerSelectField field="loader" label={translate["panel.loader"]()} options={LOADERS} />
      <ServerTextField field="loader_version" label={translate["panel.loader-version"]()} />
      <ServerSelectField field="java_major" label="Java major" options={javaOptions} />
      <ServerSelectField
        field="resource_pack"
        label={translate["panel.resource-pack"]()}
        options={resourcePackOptions}
        labels={{ "": translate["panel.empty"]() }}
      />
      <ServerSelectField
        field="client_mod"
        label={translate["panel.client-mod"]()}
        options={["required", "optional"]}
      />
    </div>
  )
}, "ServerEditorForm")

const ServerEditorFooter = reatomComponent(({ ctx }) => {
  const mode = ctx.spy(serverEditor.mode)
  const server = ctx.spy(serverEditor.target)
  const isSaving = ctx.spy(servers.save.statusesAtom).isPending
    || ctx.spy(servers.create.statusesAtom).isPending
  const error = ctx.spy(servers.create.errorAtom) ?? ctx.spy(servers.save.errorAtom)

  const save = async () => {
    const form = ctx.get(serverEditor.form)

    if (mode === "create") {
      const created = await servers.create(ctx, createOf(form))
      if (created) serverEditor.isOpen(ctx, false)
      return
    }

    if (!server) return

    const updated = await servers.save(ctx, { id: server.id, patch: patchOf(form) })
    if (updated) serverEditor.isOpen(ctx, false)
  }

  return (
    <>
      {error && (
        <span className="text-xs text-red-400">
          {error.message}
        </span>
      )}
      <div className="flex justify-end gap-2 w-full">
        <Button background="default" className="h-9" onClick={() => serverEditor.isOpen(ctx, false)}>
          {translate["panel.cancel"]()}</Button>
        <Button background="positive" className="h-9" disabled={isSaving} onClick={save}>
          {translate["panel.save"]()}</Button>
      </div>
    </>
  )
}, "ServerEditorFooter")

const ServerEditorFields = reatomComponent(({ ctx }) => {
  const mode = ctx.spy(serverEditor.mode)
  const server = ctx.spy(serverEditor.target)
  if (mode === "edit" && !server) return null

  return (
    <>
      <ServerEditorForm />
      <ServerEditorFooter />
    </>
  )
}, "ServerEditorFields")

export const ServersDialog = reatomComponent(({ ctx }) => {
  const mode = ctx.spy(serverEditor.mode)

  return (
    <Dialog.Root
      open={ctx.spy(serverEditor.isOpen)}
      onOpenChange={({ open }) => serverEditor.isOpen(ctx, open)}
    >
      <Portal>
        <Dialog.Backdrop className={dialogVariant.backdrop()} />
        <Dialog.Positioner className={dialogVariant.positioner()}>
          <Dialog.Content className={dialogVariant.content()}>
            <DialogClose />
            <Dialog.Title className={dialogVariant.title()}>
              {mode === "create" ? translate["panel.new-server"]() : translate["panel.edit-the-server"]()}
            </Dialog.Title>
            <ServerEditorFields />
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}, "ServersDialog")

const Flag = ({ active, label }: { active: boolean, label: string }) => (
  <span
    className={cn(
      "rounded-lg px-2 py-0.5 text-[11px] font-semibold",
      active ? "bg-green-500/15 text-green-400" : "bg-neutral-800 text-neutral-500",
    )}
  >
    {label}
  </span>
)

const ServerRow = reatomComponent<{ server: ServerPayload }>(({ ctx, server }) => {
  const isSaving = ctx.spy(servers.save.statusesAtom).isPending
  const canEdit = ctx.spy(currentUserState.perms).includes(PERMISSION.serversUpdate)

  const patch = (change: Parameters<typeof servers.save>[1]["patch"]) => {
    servers.save(ctx, { id: server.id, patch: change })
  }

  const remove = () => {
    alertDialog.open(ctx, {
      title: translate["panel.delete-server"](),
      description: server.fullname,
      onConfirm: () => servers.remove(ctx, server.id),
      onClose: () => servers.fetch(ctx),
      errorAtom: servers.remove.errorAtom,
    })
  }

  return (
    <TableRow>
      <TableCell>
        <div className="flex flex-col">
          <span className="font-semibold">{server.fullname}</span>
          <span className="text-xs text-neutral-500">
            {server.origin}{server.fullname_en ? ` · ${server.fullname_en}` : ""}
          </span>
        </div>
      </TableCell>
      <TableCell>
        <div className="flex flex-col text-sm">
          <span>
            {server.client_version} · {server.loader} {server.loader_version ?? ""}
          </span>
          <span className="text-xs text-neutral-500">
            Java {server.java_major} · {server.client_mod}
          </span>
        </div>
      </TableCell>
      <TableCell>
        <div className="flex flex-wrap gap-1">
          <Flag
            active={server.available}
            label={server.available ? translate["panel.available"]() : translate["panel.closed"]()}
          />
          {server.is_default && <Flag active label="default" />}
          <Flag
            active={!server.excluded}
            label={server.excluded
              ? translate["panel.hidden-from-lists"]()
              : translate["panel.visible-in-lists"]()}
          />
        </div>
      </TableCell>
      <TableCell>
        <div className="flex flex-wrap gap-2">
          <Button
            background={server.available ? "default" : "positive"}
            className="h-8 text-xs"
            disabled={!canEdit || isSaving}
            onClick={() => patch({ available: !server.available })}
          >
            {server.available ? translate["panel.close-for-play"]() : translate["panel.open-for-play"]()}
          </Button>
          <Button
            background="default"
            className="h-8 text-xs"
            disabled={!canEdit || isSaving}
            onClick={() => patch({ excluded: !server.excluded })}
          >
            {server.excluded
              ? translate["panel.show-in-lists"]()
              : translate["panel.hide-from-lists"]()}</Button>
          <Button
            background="default"
            className="h-8 text-xs"
            disabled={!canEdit || isSaving}
            onClick={() => serverEditor.open(ctx, server)}
          >
            {translate["panel.edit"]()}</Button>
          <DeleteButton
            className="h-8"
            disabled={!canEdit || isSaving}
            onClick={remove}
          />
        </div>
      </TableCell>
    </TableRow>
  )
}, "ServerRow")

const ServersHeader = reatomComponent(({ ctx }) => {
  const status = ctx.spy(servers.fetch.statusesAtom)
  const canEdit = ctx.spy(currentUserState.perms).includes(PERMISSION.serversUpdate)

  return (
    <div className="flex items-center justify-between gap-3">
      <Typography color="gray" className="text-sm">
        {translate["panel.servers-flags-hint"]()}</Typography>
      <div className="flex items-center gap-2">
        <a
          href={`${env.VITE_LANDING_URL}/servers`}
          target="_blank"
          rel="noreferrer"
          className="flex h-8 items-center rounded-xl bg-neutral-800 px-3 text-sm
            text-neutral-50 duration-150 hover:bg-neutral-700"
        >
          {translate["panel.servers-content"]()}</a>
        <Button
          background="positive"
          className="h-8 text-sm"
          disabled={!canEdit || status.isPending}
          onClick={() => serverEditor.openCreate(ctx)}
        >
          {translate["panel.add-server"]()}</Button>
        <Button
          background="default"
          className="h-8 w-8 p-0"
          aria-label={translate["panel.refresh"]()}
          title={translate["panel.refresh"]()}
          disabled={status.isPending}
          onClick={() => servers.fetch(ctx)}
        >
          <Icon name="sprite:refresh" className={status.isPending ? "size-4 animate-spin" : "size-4"} />
        </Button>
      </div>
    </div>
  )
}, "ServersHeader")

const ServersList = reatomComponent(({ ctx }) => {
  const status = ctx.spy(servers.fetch.statusesAtom)
  const data = ctx.spy(servers.fetch.dataAtom)
  const error = ctx.spy(servers.fetch.errorAtom)

  if (status.isFirstPending) return <PageLoader />
  if (error) return <ErrorBlock title={error.message} />

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{translate["panel.server"]()}</TableHead>
          <TableHead>{translate["panel.client"]()}</TableHead>
          <TableHead>{translate["panel.flags"]()}</TableHead>
          <TableHead>{translate["panel.actions"]()}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data ? data.map((server) => <ServerRow key={server.id} server={server} />) : (
          <TableRow>
            <TableCell colSpan={4} className="py-6 text-center">
              <EmptyState variant="inline" title={translate["panel.nothing-found"]()} className="justify-center" />
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  )
}, "ServersList")

export const Servers = reatomComponent(() => {
  useUpdate(servers.fetch, [])
  useUpdate(clientVersions.fetch, [])
  useUpdate(publishedResourcePacks.fetch, [])

  return (
    <div className="flex flex-col gap-3">
      <ServersHeader />
      <ServersDialog />
      <ServersList />
    </div>
  )
}, "Servers")
