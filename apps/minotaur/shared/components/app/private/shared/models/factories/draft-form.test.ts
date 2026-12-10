import { createCtx } from "@reatom/framework"
import { describe, expect, it } from "vitest"
import { createDraftForm } from "./draft-form"

type Item = { id: number; title: string; done: boolean }
type Draft = { title: string; done: boolean }

const setup = () => createDraftForm<Draft, Item>({
  name: "test.form",
  empty: { title: "", done: false },
  toDraft: (item) => ({ title: item.title, done: item.done }),
  validate: (draft) => draft.title.trim().length > 0,
})

describe("createDraftForm", () => {
  it("starts empty, clean and invalid", () => {
    const form = setup()
    const ctx = createCtx()

    expect(ctx.get(form.draftAtom)).toEqual({ title: "", done: false })
    expect(ctx.get(form.isDirtyAtom)).toBe(false)
    expect(ctx.get(form.isValidAtom)).toBe(false)
  })

  it("opens an item without marking it dirty", () => {
    const form = setup()
    const ctx = createCtx()

    form.open(ctx, { id: 1, title: "hello", done: true })

    expect(ctx.get(form.draftAtom)).toEqual({ title: "hello", done: true })
    expect(ctx.get(form.originalAtom)).toEqual({ id: 1, title: "hello", done: true })
    expect(ctx.get(form.isDirtyAtom)).toBe(false)
    expect(ctx.get(form.isValidAtom)).toBe(true)
  })

  it("marks the form dirty after a field change", () => {
    const form = setup()
    const ctx = createCtx()
    form.open(ctx, { id: 1, title: "hello", done: false })

    form.set(ctx, { title: "changed" })

    expect(ctx.get(form.isDirtyAtom)).toBe(true)
    expect(ctx.get(form.isValidAtom)).toBe(true)
  })

  it("resets the draft and the original item", () => {
    const form = setup()
    const ctx = createCtx()
    form.open(ctx, { id: 1, title: "hello", done: true })
    form.set(ctx, { title: "changed" })

    form.reset(ctx)

    expect(ctx.get(form.draftAtom)).toEqual({ title: "", done: false })
    expect(ctx.get(form.originalAtom)).toBeNull()
    expect(ctx.get(form.isDirtyAtom)).toBe(false)
  })

  it("uses a custom equality for nested drafts", () => {
    type Nested = { title: string; meta: { tags: string[] } }
    const form = createDraftForm<Nested, { id: number; title: string; meta: { tags: string[] } }>({
      name: "test.nested",
      empty: { title: "", meta: { tags: [] } },
      toDraft: (item) => ({ title: item.title, meta: item.meta }),
      isEqual: (a, b) => a.title === b.title && a.meta.tags.join() === b.meta.tags.join(),
    })
    const ctx = createCtx()
    form.open(ctx, { id: 1, title: "hello", meta: { tags: ["a"] } })

    form.set(ctx, { meta: { tags: ["a"] } })
    expect(ctx.get(form.isDirtyAtom)).toBe(false)

    form.set(ctx, { meta: { tags: ["b"] } })
    expect(ctx.get(form.isDirtyAtom)).toBe(true)
  })
})
