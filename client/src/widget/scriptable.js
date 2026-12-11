/* global args, config, FileManager, Request, Device, DrawContext, Size, Color, Rect, ListWidget, Font, Script */
// Book Shelf home-screen widget for Scriptable (https://scriptable.app) on iPhone and iPad.
// The account page fills in the server, the token and the texts when it copies this script.
const SERVER = "__SERVER__"
const TOKEN = args.widgetParameter || "__TOKEN__"
const TEXT = __TEXT__

const SIZES = { small: [158, 158], medium: [338, 158], large: [338, 354], extraLarge: [715, 354] }
const family = config.widgetFamily || "medium"
const [width, height] = SIZES[family] || SIZES.medium
const files = FileManager.local()
const cachePath = files.joinPath(files.cacheDirectory(), "bshelf-widget.json")

async function load() {
  const request = new Request(`${SERVER}/api/v1/widget?locale=${Device.language()}`)
  request.headers = { Authorization: `Bearer ${TOKEN}`, Accept: "application/json" }
  try {
    const data = await request.loadJSON()
    if (request.response.statusCode === 401) return { error: TEXT.revoked }
    if (request.response.statusCode !== 200) throw new Error(String(request.response.statusCode))
    files.writeString(cachePath, JSON.stringify(data))
    return data
  } catch (e) {
    return files.fileExists(cachePath) ? JSON.parse(files.readString(cachePath)) : { error: TEXT.offline }
  }
}

function shelfImage(data, w, h) {
  const plank = 10
  const gap = 2
  const books = data.books.slice(0, family === "small" ? 4 : 8)
  const natural = books.reduce((sum, b) => sum + b.width + gap, 0)
  const scale = Math.min((h - plank) / 184, (w - 8) / Math.max(natural, 1))
  const ctx = new DrawContext()
  ctx.size = new Size(w, h)
  ctx.opaque = false
  ctx.respectScreenScale = true
  let x = (w - natural * scale) / 2
  for (const book of books) {
    const bw = book.width * scale
    const bh = book.height * scale
    const top = h - plank - bh
    ctx.setFillColor(new Color(book.color))
    ctx.fillRect(new Rect(x, top, bw, bh))
    ctx.setFillColor(new Color(book.ink, 0.35))
    ctx.fillRect(new Rect(x, top + bh * 0.12, bw, Math.max(1, 2 * scale)))
    ctx.fillRect(new Rect(x, top + bh * 0.84, bw, Math.max(1, 2 * scale)))
    x += bw + gap * scale
  }
  ctx.setFillColor(new Color(data.colors.plank))
  ctx.fillRect(new Rect(0, h - plank, w, plank))
  ctx.setFillColor(new Color(data.colors.edge))
  ctx.fillRect(new Rect(0, h - plank, w, 2))
  return ctx.getImage()
}

function addLine(widget, text, font, color, opacity = 1) {
  const line = widget.addText(text)
  line.font = font
  line.textColor = new Color(color, opacity)
  line.lineLimit = 1
  return line
}

function build(data) {
  const widget = new ListWidget()
  widget.url = SERVER
  widget.refreshAfterDate = new Date(Date.now() + 30 * 60 * 1000)
  widget.setPadding(12, 12, 12, 12)
  widget.backgroundColor = new Color((data.colors && data.colors.wall) || "#5b3d27")
  if (data.error) {
    addLine(widget, data.error, Font.mediumSystemFont(13), "#f4efe3").lineLimit = 4
    return widget
  }
  const ink = data.colors.ink
  const title = family === "small" ? data.labels.title : `${data.labels.title} · ${data.labels.count}`
  addLine(widget, title, Font.semiboldSystemFont(13), ink)
  widget.addSpacer(6)
  if (data.books.length === 0) {
    addLine(widget, data.labels.empty, Font.systemFont(12), ink, 0.75).lineLimit = 2
    widget.addSpacer()
    return widget
  }
  const shelfHeight = family === "large" || family === "extraLarge" ? 150 : height - 54
  const shelf = widget.addImage(shelfImage(data, width - 24, shelfHeight))
  shelf.centerAlignImage()
  if (family !== "small") {
    widget.addSpacer(6)
    addLine(widget, data.books.map((b) => b.title).join(" · "), Font.systemFont(11), ink, 0.8)
  }
  if ((family === "large" || family === "extraLarge") && data.up_next.length > 0) {
    widget.addSpacer(12)
    addLine(widget, data.labels.up_next, Font.semiboldSystemFont(12), ink, 0.7)
    for (const book of data.up_next) {
      widget.addSpacer(4)
      addLine(widget, book.author ? `${book.title} — ${book.author}` : book.title, Font.systemFont(13), ink)
    }
  }
  widget.addSpacer()
  return widget
}

const widget = build(await load())
if (config.runsInWidget) Script.setWidget(widget)
else await widget.presentMedium()
Script.complete()
