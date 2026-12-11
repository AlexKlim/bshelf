import { readFileSync } from "node:fs"
import { resolve } from "node:path"

type Listener = (event: Record<string, unknown>) => void

function loadWorker(assets: string[] = [], extra: Record<string, unknown> = {}) {
  const listeners: Record<string, Listener> = {}
  const store = new Map<string, Response>()
  const deleted: string[] = []
  const cache = {
    add: vi.fn(async (_url: string) => {}),
    put: vi.fn(async (key: Request | string, response: Response) => {
      store.set(typeof key === "string" ? key : new URL(key.url).pathname, response)
    }),
  }
  const caches = {
    open: vi.fn(async () => cache),
    keys: vi.fn(async () => ["bshelf-shell-old", "bshelf-shell-__BUILD__"]),
    delete: vi.fn(async (key: string) => deleted.push(key)),
    match: vi.fn(async () => undefined),
  }
  const self = {
    location: { origin: "https://shelf.test" },
    addEventListener: (type: string, fn: Listener) => (listeners[type] = fn),
    skipWaiting: () => {},
    clients: { claim: () => {} },
    ...extra,
  }
  const network = vi.fn<(request: Request) => Promise<Response>>()
  const source = readFileSync(resolve(__dirname, "../public/sw.js"), "utf8").replace("/* __ASSETS__ */ []", JSON.stringify(assets))
  new Function("self", "caches", "fetch", source)(self, caches, network)

  async function request(path: string, response: Response, mode: RequestMode = "navigate") {
    network.mockResolvedValueOnce(response)
    let responded: Promise<Response> | undefined
    const req = { url: `https://shelf.test${path}`, method: "GET", mode } as Request
    listeners.fetch({ request: req, respondWith: (p: Promise<Response>) => (responded = p) })
    if (responded) await responded
    await new Promise((r) => setTimeout(r))
    return { intercepted: !!responded }
  }

  return { listeners, store, deleted, cache, request, network }
}

const html = (headers: Record<string, string> = {}) =>
  new Response("<!doctype html>", { status: 200, headers: { "Content-Type": "text/html; charset=utf-8", ...headers } })

describe("service worker", () => {
  it("stores an SPA navigation as the shell", async () => {
    const sw = loadWorker()
    await sw.request("/stats", html())
    expect(sw.store.has("/")).toBe(true)
  })

  it("never intercepts OAuth, discovery, MCP, health and API paths", async () => {
    const sw = loadWorker()
    for (const path of ["/oauth/authorize?x=1", "/.well-known/oauth-authorization-server", "/mcp", "/up", "/api/v1/shelf"]) {
      const { intercepted } = await sw.request(path, html())
      expect(intercepted, path).toBe(false)
    }
    expect(sw.store.size).toBe(0)
  })

  it("does not take a non-HTML navigation as the shell", async () => {
    const sw = loadWorker()
    await sw.request("/share", new Response("{}", { status: 200, headers: { "Content-Type": "application/json" } }))
    expect(sw.store.size).toBe(0)
  })

  it("respects Cache-Control no-store", async () => {
    const sw = loadWorker()
    await sw.request("/", html({ "Cache-Control": "no-store" }))
    await sw.request("/assets/app.js", new Response("x", { headers: { "Cache-Control": "private, no-store" } }), "no-cors")
    expect(sw.store.size).toBe(0)
  })

  it("precaches the shell and every built chunk on install, so lazy screens open offline", async () => {
    const sw = loadWorker(["/assets/index-a.js", "/assets/StatsScreen-b.js", "/assets/index-c.css"])
    let done: Promise<unknown> = Promise.resolve()
    sw.listeners.install({ waitUntil: (p: Promise<unknown>) => (done = p) })
    await done
    expect(sw.cache.add.mock.calls.map(([url]) => url)).toEqual(["/", "/assets/index-a.js", "/assets/StatsScreen-b.js", "/assets/index-c.css"])
  })

  it("names the cache per build and deletes the old ones on activate", async () => {
    const sw = loadWorker()
    let done: Promise<unknown> = Promise.resolve()
    sw.listeners.activate({ waitUntil: (p: Promise<unknown>) => (done = p) })
    await done
    expect(sw.deleted).toEqual(["bshelf-shell-old"])
  })

  describe("Windows widgets", () => {
    const definition = { tag: "now-shelf", msAcTemplate: "/widgets/now-shelf.json", data: "/api/v1/widget", update: 21600 }

    function widgetHost() {
      const updateByTag = vi.fn(async () => {})
      const register = vi.fn(async () => {})
      const openWindow = vi.fn(async () => {})
      const sw = loadWorker([], {
        widgets: { updateByTag, matchAll: vi.fn(async () => [{ definition }, { definition }]) },
        registration: { periodicSync: { register, unregister: vi.fn(async () => {}) } },
        clients: { claim: () => {}, openWindow },
      })
      return { sw, updateByTag, register, openWindow }
    }

    function fire(sw: ReturnType<typeof loadWorker>, type: string, event: Record<string, unknown>) {
      let done: Promise<unknown> = Promise.resolve()
      sw.listeners[type]({ ...event, waitUntil: (p: Promise<unknown>) => (done = p) })
      return done
    }

    function answer(sw: ReturnType<typeof loadWorker>, data: Response) {
      sw.network.mockImplementation(async (request: Request | string) =>
        request === definition.msAcTemplate ? new Response('{"type":"AdaptiveCard"}') : data,
      )
    }

    it("renders the card with the shelf and schedules a refresh on install", async () => {
      const { sw, updateByTag, register } = widgetHost()
      answer(sw, new Response('{"count":2}'))
      await fire(sw, "widgetinstall", { widget: { definition } })
      expect(updateByTag).toHaveBeenCalledWith("now-shelf", { template: '{"type":"AdaptiveCard"}', data: '{"count":2}' })
      expect(register).toHaveBeenCalledWith("now-shelf", { minInterval: 21600000 })
    })

    it("asks to sign in when the shelf does not answer", async () => {
      const { sw, updateByTag } = widgetHost()
      answer(sw, new Response("{}", { status: 401 }))
      await fire(sw, "widgetresume", { widget: { definition } })
      const { data } = (updateByTag.mock.calls[0] as unknown[])[1] as { data: string }
      expect(JSON.parse(data)).toMatchObject({ count: 0, books: [] })
    })

    it("redraws each installed widget once when the app changes the shelf", async () => {
      const { sw, updateByTag } = widgetHost()
      answer(sw, new Response('{"count":1}'))
      await fire(sw, "message", { data: { type: "widgets:refresh" } })
      expect(updateByTag).toHaveBeenCalledTimes(1)
    })

    it("opens the bookcase from the card", async () => {
      const { sw, openWindow } = widgetHost()
      await fire(sw, "widgetclick", { action: "open" })
      expect(openWindow).toHaveBeenCalledWith("/")
    })
  })
})
