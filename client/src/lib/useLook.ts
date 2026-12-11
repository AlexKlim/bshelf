import { useEffect, useRef, useState } from "react"
import { saveShelfLook } from "@/api"
import { ApiError } from "./api"
import { fullLook, type ShelfLook } from "./look"
import { useSession } from "./session"

/**
 * Shows each pick at once and saves picks one after another, in order. Only the answer to
 * the last pick is applied; if it fails, the last look the account took comes back.
 */
export function useLook() {
  const { user, setUser } = useSession()
  const [failed, setFailed] = useState(false)
  const current = useRef(user)
  useEffect(() => {
    current.current = user
  }, [user])
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  const pending = useRef(0)
  const confirmed = useRef<ShelfLook | undefined>(undefined)

  const save = (next: ShelfLook) => {
    if (!user) return
    if (pending.current === 0) confirmed.current = user.shelf_look
    pending.current += 1
    setFailed(false)
    setUser({ ...user, shelf_look: next })
    queue.current = queue.current.then(() =>
      saveShelfLook(next).then(
        ({ user: saved }) => {
          confirmed.current = saved.shelf_look
          pending.current -= 1
          if (pending.current === 0 && current.current) setUser({ ...current.current, shelf_look: saved.shelf_look })
        },
        (err) => {
          pending.current -= 1
          // A lost session signs out on its own; nothing to put back.
          if (err instanceof ApiError && err.status === 401) return
          if (pending.current > 0 || !current.current) return
          setUser({ ...current.current, shelf_look: confirmed.current })
          setFailed(true)
        },
      ),
    )
  }

  return { look: fullLook(user?.shelf_look), save, failed }
}
