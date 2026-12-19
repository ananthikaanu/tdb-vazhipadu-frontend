import * as AlertDialog from '@radix-ui/react-alert-dialog'
import { useState } from 'react'

interface ConfirmDialogProps {
  title: string
  description: string
  confirmLabel: string
  cancelLabel: string
  isConfirming: boolean
  onConfirm: () => void
  onCancel: () => void
  onCloseAutoFocus?: (event: Event) => void
}

export default function ConfirmDialog({
  title,
  description,
  confirmLabel,
  cancelLabel,
  isConfirming,
  onConfirm,
  onCancel,
  onCloseAutoFocus,
}: ConfirmDialogProps) {
  const [openerElement] = useState(() => document.activeElement)

  function restoreFocus(event: Event) {
    onCloseAutoFocus?.(event)
    if (event.defaultPrevented) {
      return
    }
    event.preventDefault()
    if (openerElement instanceof HTMLElement && openerElement.isConnected) {
      openerElement.focus()
    }
  }

  return (
    <AlertDialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !isConfirming) {
          onCancel()
        }
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-10 bg-black/50" />
        <AlertDialog.Content
          onCloseAutoFocus={restoreFocus}
          className="fixed top-1/2 left-1/2 z-10 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-lg bg-white p-5 shadow-xl"
        >
          <AlertDialog.Title className="text-lg font-semibold">{title}</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-stone-700">{description}</AlertDialog.Description>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <AlertDialog.Cancel
              disabled={isConfirming}
              className="rounded border border-stone-300 px-4 py-2 font-medium hover:bg-stone-100 disabled:opacity-50"
            >
              {cancelLabel}
            </AlertDialog.Cancel>
            <button
              type="button"
              onClick={onConfirm}
              disabled={isConfirming}
              className="rounded bg-red-700 px-4 py-2 font-medium text-white hover:bg-red-800 disabled:opacity-50"
            >
              {isConfirming ? 'Cancelling…' : confirmLabel}
            </button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
