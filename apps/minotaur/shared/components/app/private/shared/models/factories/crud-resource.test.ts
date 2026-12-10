import { createCtx, type Ctx } from "@reatom/framework"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { open } = vi.hoisted(() => ({ open: vi.fn() }))

vi.mock("@/shared/components/config/alert-dialog/alert-dialog.model", () => ({
  alertDialog: { open },
}))

import { createCrudResource } from "./crud-resource"

type Item = { id: number; title: string }

const setup = () => {
  const fetchList = vi.fn<(ctx: Ctx) => Promise<Item[]>>()
  const createRequest = vi.fn<(ctx: Ctx, body: { title: string }) => Promise<Item>>()
  const updateRequest = vi.fn<(ctx: Ctx, id: string | number, body: { title: string }) => Promise<Item>>()
  const removeRequest = vi.fn<(ctx: Ctx, item: Item) => Promise<unknown>>()
  const onCreate = vi.fn()
  const onUpdate = vi.fn()
  const onRemove = vi.fn()

  const resource = createCrudResource<Item, { title: string }, { title: string }>({
    name: "test.crud",
    fetchList,
    key: (item) => item.id,
    create: { request: createRequest, onSuccess: onCreate },
    update: { request: updateRequest, onSuccess: onUpdate },
    remove: {
      request: removeRequest,
      confirmTitle: (item) => `Delete ${item.title}`,
      onSuccess: onRemove,
    },
  })

  return {
    resource, fetchList, createRequest, updateRequest, removeRequest,
    onCreate, onUpdate, onRemove,
  }
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe("createCrudResource", () => {
  it("normalizes an empty list to null", async () => {
    const { resource, fetchList } = setup()
    const ctx = createCtx()
    fetchList.mockResolvedValue([])

    await resource.fetch(ctx)

    expect(ctx.get(resource.dataAtom)).toBeNull()
    expect(ctx.get(resource.itemsAtom)).toEqual([])
  })

  it("appends a created item and calls the success hook", async () => {
    const { resource, fetchList, createRequest, onCreate } = setup()
    const ctx = createCtx()
    fetchList.mockResolvedValue([{ id: 1, title: "first" }])
    createRequest.mockResolvedValue({ id: 2, title: "second" })

    await resource.fetch(ctx)
    await resource.create!(ctx, { title: "second" })

    expect(ctx.get(resource.itemsAtom).map((item) => item.id)).toEqual([1, 2])
    expect(onCreate).toHaveBeenCalledWith(expect.anything(), { id: 2, title: "second" })
  })

  it("replaces an updated item by key", async () => {
    const { resource, fetchList, updateRequest, onUpdate } = setup()
    const ctx = createCtx()
    fetchList.mockResolvedValue([{ id: 1, title: "old" }, { id: 2, title: "keep" }])
    updateRequest.mockResolvedValue({ id: 1, title: "new" })

    await resource.fetch(ctx)
    await resource.update!(ctx, 1, { title: "new" })

    expect(ctx.get(resource.itemsAtom)).toEqual([
      { id: 1, title: "new" },
      { id: 2, title: "keep" },
    ])
    expect(onUpdate).toHaveBeenCalled()
  })

  it("removes an item and calls the success hook", async () => {
    const { resource, fetchList, removeRequest, onRemove } = setup()
    const ctx = createCtx()
    const item = { id: 1, title: "first" }
    fetchList.mockResolvedValue([item, { id: 2, title: "keep" }])
    removeRequest.mockResolvedValue(undefined)

    await resource.fetch(ctx)
    await resource.remove!(ctx, item)

    expect(ctx.get(resource.itemsAtom)).toEqual([{ id: 2, title: "keep" }])
    expect(onRemove).toHaveBeenCalledWith(expect.anything(), item)
  })

  it("confirms deletion through the shared dialog", async () => {
    const { resource, fetchList, removeRequest } = setup()
    const ctx = createCtx()
    const item = { id: 1, title: "first" }
    fetchList.mockResolvedValue([item])
    removeRequest.mockResolvedValue(undefined)

    await resource.fetch(ctx)
    resource.confirmDelete!(ctx, item)

    expect(open).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({
      title: "Delete first",
    }))

    const options = open.mock.calls[0]![1] as { onConfirm: () => void }
    options.onConfirm()

    await vi.waitFor(() => expect(removeRequest).toHaveBeenCalledWith(expect.anything(), item))
  })
})
