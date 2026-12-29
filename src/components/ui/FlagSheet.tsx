import { useEffect, useState } from 'react'
import { buildIssueUrl, type FlagIssueItem } from '../../lib/flag'
import { copy } from '../../copy/en'
import { Button } from './Button'
import { Sheet } from './Sheet'

const reasons = copy.flagReasons
type FlagReason = (typeof reasons)[number]

interface FlagSheetProps {
  item: FlagIssueItem
  open: boolean
  onClose: () => void
  onSave: (reason: FlagReason) => void
}

export function FlagSheet({ item, open, onClose, onSave }: FlagSheetProps) {
  const [reason, setReason] = useState<FlagReason>()
  const [online, setOnline] = useState(() => navigator.onLine)
  const url = reason ? buildIssueUrl(item, reason) : ''

  useEffect(() => {
    const updateOnline = () => setOnline(navigator.onLine)
    window.addEventListener('online', updateOnline)
    window.addEventListener('offline', updateOnline)
    return () => {
      window.removeEventListener('online', updateOnline)
      window.removeEventListener('offline', updateOnline)
    }
  }, [])

  const close = () => {
    setReason(undefined)
    onClose()
  }

  return (
    <Sheet
      title={reason ? copy.flagSavedTitle : copy.flagTitle}
      open={open}
      onClose={close}
      cancelLabel={reason ? copy.close : copy.cancel}
    >
      {reason ? (
        <div className="space-y-3">
          {online ? (
            <a
              className="inline-flex min-h-14 items-center rounded-2xl border-2 border-indigo-700 bg-indigo-600 px-4 py-3 font-bold text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-300"
              href={url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {copy.reportGitHub}
            </a>
          ) : (
            <>
              <Button disabled>{copy.reportGitHub}</Button>
              <p>{copy.reportLater}</p>
            </>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {reasons.map((entry) => (
            <Button
              key={entry}
              variant="secondary"
              onClick={() => {
                setReason(entry)
                onSave(entry)
              }}
            >
              {entry}
            </Button>
          ))}
        </div>
      )}
    </Sheet>
  )
}
