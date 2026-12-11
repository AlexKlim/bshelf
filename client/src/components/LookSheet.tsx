import * as Dialog from "@radix-ui/react-dialog"
import { useTranslation } from "react-i18next"
import { LookPicker } from "@/components/LookPicker"
import { Ico } from "@/components/ui"

/** "Look" over the bookcase: a sheet at the bottom, the bookcase stays visible and changes as you pick. */
export function LookSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="bs-scrim bs-scrim--clear" />
        <Dialog.Content className="bs-sheet" aria-describedby={undefined}>
          <div className="bs-sheet__head">
            <Dialog.Title className="bs-sheet__title">{t("look.title")}</Dialog.Title>
            <Dialog.Close className="bs-iconbtn" aria-label={t("common.close")}>
              <Ico name="close" />
            </Dialog.Close>
          </div>
          <LookPicker />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
