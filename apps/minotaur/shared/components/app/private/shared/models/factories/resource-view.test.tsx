import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { ResourceView } from "./resource-view"

const status = (isFirstPending = false) => ({ isFirstPending, isPending: isFirstPending })

describe("ResourceView", () => {
  it("renders the skeleton on the first request", () => {
    const html = renderToStaticMarkup(
      <ResourceView status={status(true)} skeleton={<span>skeleton</span>} empty>
        <span>content</span>
      </ResourceView>,
    )

    expect(html).toContain("skeleton")
    expect(html).not.toContain("content")
  })

  it("renders the error before the empty state", () => {
    const html = renderToStaticMarkup(
      <ResourceView
        status={status()}
        error={{ message: "boom" }}
        empty
        emptyState={<span>empty</span>}
      >
        <span>content</span>
      </ResourceView>,
    )

    expect(html).toContain('role="alert"')
    expect(html).not.toContain("empty")
  })

  it("renders the empty state when the list is empty", () => {
    const html = renderToStaticMarkup(
      <ResourceView status={status()} empty emptyState={<span>empty</span>}>
        <span>content</span>
      </ResourceView>,
    )

    expect(html).toContain("empty")
    expect(html).not.toContain("content")
  })

  it("renders the children when data is present", () => {
    const html = renderToStaticMarkup(
      <ResourceView status={status()} empty={false}>
        <span>content</span>
      </ResourceView>,
    )

    expect(html).toContain("content")
  })
})
