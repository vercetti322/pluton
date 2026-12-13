import { expect, test } from "bun:test"
import { testRender } from "@opentui/react/test-utils"
import { act } from "react"
import { App } from "../src/app/App"

test("shows the pluton logo", async () => {
  const ui = await testRender(<App />, { width: 80, height: 24 })
  await ui.renderOnce()
  expect(ui.captureCharFrame()).toContain("██████")
  await act(async () => ui.renderer.destroy())
})
