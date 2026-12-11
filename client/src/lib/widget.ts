import { api } from "@/lib/api"
import script from "@/widget/scriptable.js?raw"

export type WidgetSpine = {
  id: string
  title: string
  author: string | null
  cover_url: string | null
  color: string
  ink: string
  width: number
  height: number
}

export type WidgetData = {
  count: number
  books: WidgetSpine[]
  up_next: { id: string; title: string; author: string | null }[]
  colors: { wall: string; plank: string; edge: string; ink: string }
  labels: { title: string; up_next: string; empty: string; open: string; count: string }
}

export type ScriptText = { revoked: string; offline: string }

export const getWidget = () => api<WidgetData>("/widget")

// Fills the server, the token and the texts into the Scriptable script that the iPhone widget runs.
export function widgetScript(server: string, token: string, text: ScriptText) {
  return script
    .replace('"__SERVER__"', () => JSON.stringify(server))
    .replace('"__TOKEN__"', () => JSON.stringify(token))
    .replace("__TEXT__", () => JSON.stringify(text))
}

