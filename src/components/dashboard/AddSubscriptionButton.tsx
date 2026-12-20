import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '../ui/Button'
import { AddSubscriptionModal } from './AddSubscriptionModal'

/** Button + modal pair, so any page can offer "Add subscription" without extra wiring. */
export function AddSubscriptionButton({ variant = 'primary' }: { variant?: 'primary' | 'secondary' }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)}>
        <Plus className="size-4" />
        Add subscription
      </Button>
      <AddSubscriptionModal open={open} onClose={() => setOpen(false)} />
    </>
  )
}
