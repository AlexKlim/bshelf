import { widgetScript, type WidgetData } from "./widget"

const data: WidgetData = {
  count: 2,
  books: [
    { id: "b1", title: "Solaris", author: "Stanislaw Lem", cover_url: null, color: "#23395b", ink: "#f4efe3", width: 44, height: 184 },
    { id: "b2", title: "Dune", author: null, cover_url: null, color: "#b8862b", ink: "#1e231f", width: 30, height: 152 },
  ],
  up_next: [{ id: "b3", title: "Hyperion", author: "Dan Simmons" }],
  colors: { wall: "#5b3d27", plank: "#b88757", edge: "#e0b582", ink: "#f4efe3" },
  labels: { title: "Reading now", up_next: "Up next", empty: "Nothing on the Now shelf", open: "Open the bookcase", count: "2 books" },
}

const TEXT = { revoked: "Token revoked $&", offline: "No connection" }

// Just enough of the Scriptable API (https://docs.scriptable.app) to run the widget script and read what it draws.
function scriptable({ family = "medium", status = 200, body = data as unknown, cached = null as string | null, parameter = null as string | null } = {}) {
  const texts: string[] = []
  const rects: { color: string }[] = []
  const requests: { url: string; headers?: Record<string, string> }[] = []
  const files = new Map<string, string>(cached ? [["/cache/bshelf-widget.json", cached]] : [])
  const shown: { widget?: unknown } = {}
  let fill = ""

  class Color {
    constructor(
      readonly hex: string,
      readonly alpha = 1,
    ) {}
  }
  class Request {
    headers?: Record<string, string>
    response = { statusCode: status }
    constructor(readonly url: string) {
      requests.push(this)
    }
    async loadJSON() {
      if (status === 0) throw new Error("offline")
      return body
    }
  }
  class DrawContext {
    size = null
    opaque = true
    respectScreenScale = false
    setFillColor(color: Color) {
      fill = color.hex
    }
    fillRect() {
      rects.push({ color: fill })
    }
    getImage() {
      return "image"
    }
  }
  const element = () => ({ centerAlignImage() {}, font: null, textColor: null, lineLimit: 0 })
  class ListWidget {
    url = ""
    refreshAfterDate = null
    backgroundColor: Color | null = null
    setPadding() {}
    addSpacer() {}
    addImage() {
      return element()
    }
    addText(text: string) {
      texts.push(text)
      return element()
    }
    async presentMedium() {
      shown.widget = this
    }
  }

  const globals = {
    args: { widgetParameter: parameter },
    config: { widgetFamily: family, runsInWidget: true },
    FileManager: {
      local: () => ({
        cacheDirectory: () => "/cache",
        joinPath: (a: string, b: string) => `${a}/${b}`,
        fileExists: (p: string) => files.has(p),
        readString: (p: string) => files.get(p),
        writeString: (p: string, s: string) => files.set(p, s),
      }),
    },
    Request,
    Device: { language: () => "ru" },
    DrawContext,
    Size: class {},
    Color,
    Rect: class {},
    ListWidget,
    Font: { systemFont: () => "f", mediumSystemFont: () => "f", semiboldSystemFont: () => "f" },
    Script: { setWidget: (w: ListWidget) => (shown.widget = w), complete: () => {} },
  }

  async function run() {
    const source = widgetScript("https://shelf.test", "bsh_secret", TEXT)
    const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor
    await new AsyncFunction(...Object.keys(globals), source)(...Object.values(globals))
    return shown.widget as ListWidget
  }

  return { run, texts, rects, requests, files }
}

describe("widgetScript", () => {
  it("fills in the server, the token and the texts as literals", () => {
    const source = widgetScript("https://shelf.test", 'bsh_"x', TEXT)
    expect(source).toContain('const SERVER = "https://shelf.test"')
    expect(source).toContain('args.widgetParameter || "bsh_\\"x"')
    expect(source).toContain('"revoked":"Token revoked $&"')
    expect(source).not.toMatch(/__(SERVER|TOKEN|TEXT)__/)
  })

  it("draws the Now shelf in a medium widget and keeps a copy for offline", async () => {
    const env = scriptable()
    const widget = await env.run()

    expect(env.requests[0].url).toBe("https://shelf.test/api/v1/widget?locale=ru")
    expect(env.requests[0].headers).toMatchObject({ Authorization: "Bearer bsh_secret" })
    expect(env.texts).toEqual(["Reading now · 2 books", "Solaris · Dune"])
    expect(env.rects.map((r) => r.color)).toEqual(expect.arrayContaining(["#23395b", "#b8862b", "#b88757"]))
    expect(widget).toMatchObject({ url: "https://shelf.test" })
    expect(env.files.get("/cache/bshelf-widget.json")).toBe(JSON.stringify(data))
  })

  it("adds what is up next in a large widget", async () => {
    const env = scriptable({ family: "large" })
    await env.run()
    expect(env.texts).toEqual(["Reading now · 2 books", "Solaris · Dune", "Up next", "Hyperion — Dan Simmons"])
  })

  it("keeps a small widget to the title and the spines", async () => {
    const env = scriptable({ family: "small" })
    await env.run()
    expect(env.texts).toEqual(["Reading now"])
  })

  it("says the shelf is empty", async () => {
    const env = scriptable({ body: { ...data, count: 0, books: [] } })
    await env.run()
    expect(env.texts).toEqual(["Reading now · 2 books", "Nothing on the Now shelf"])
  })

  it("uses the token from the widget parameter when one is set", async () => {
    const env = scriptable({ parameter: "bsh_other" })
    await env.run()
    expect(env.requests[0].headers).toMatchObject({ Authorization: "Bearer bsh_other" })
  })

  it("tells a revoked token apart from a lost connection", async () => {
    const revoked = scriptable({ status: 401, body: { errors: [{ code: "unauthorized" }] } })
    await revoked.run()
    expect(revoked.texts).toEqual(["Token revoked $&"])

    const offline = scriptable({ status: 0 })
    await offline.run()
    expect(offline.texts).toEqual(["No connection"])
  })

  it("shows the last shelf it saw when offline", async () => {
    const env = scriptable({ status: 0, cached: JSON.stringify(data) })
    await env.run()
    expect(env.texts[0]).toBe("Reading now · 2 books")
  })
})
