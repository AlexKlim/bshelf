import { useState } from "react"
import { saveShelfLook } from "@/api"
import { fullLook, type ShelfLook } from "./look"
import { useSession } from "./session"

/** Saves at once and puts the look back if the account does not take it. */
export function useLook() {
  const { user, setUser } = useSession()
  const [failed, setFailed] = useState(false)
  const look = fullLook(user?.shelf_look)
  const save = (next: ShelfLook) => {
    if (!user) return
    const before = user
    setFailed(false)
    setUser({ ...user, shelf_look: next })
    saveShelfLook(next).then(
      ({ user: saved }) => setUser(saved),
      () => {
        setUser(before)
        setFailed(true)
      },
    )
  }
  return { look, save, failed }
}
