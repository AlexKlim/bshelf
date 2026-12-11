import { LookPicker } from "@/components/LookPicker"
import { LookSamplePreview } from "@/components/LookSamplePreview"

/** Account, "Bookcase look": a sample shelf over the picker. */
export function LookSection() {
  return (
    <>
      <LookSamplePreview />
      <LookPicker />
    </>
  )
}
