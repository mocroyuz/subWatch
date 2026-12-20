import { useState, type FormEvent } from 'react'
import { useSubscriptions } from '../../context/SubscriptionsContext'
import { parseISODate, toISODate } from '../../lib/format'
import type { BillingFrequency, Category } from '../../types'
import { Button } from '../ui/Button'
import { InputField, SelectField } from '../ui/Field'
import { Modal } from '../ui/Modal'

const categories: Category[] = [
  'Entertainment',
  'Music',
  'Software',
  'Cloud storage',
  'News & Reading',
  'Health & Fitness',
  'Other',
]

const frequencies: { value: BillingFrequency; label: string }[] = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'yearly', label: 'Yearly' },
]

interface FormState {
  name: string
  category: Category
  price: string
  frequency: BillingFrequency
  nextRenewal: string
}

type Errors = Partial<Record<keyof FormState, string>>

function emptyForm(): FormState {
  return { name: '', category: 'Entertainment', price: '', frequency: 'monthly', nextRenewal: '' }
}

function validate(form: FormState): Errors {
  const errors: Errors = {}
  if (!form.name.trim()) errors.name = 'Enter the service name.'
  else if (form.name.trim().length > 60) errors.name = 'Keep the name under 60 characters.'

  const price = Number(form.price.replace(',', '.'))
  if (!form.price.trim()) errors.price = 'Enter the price.'
  else if (!Number.isFinite(price) || price <= 0) errors.price = 'Enter a price greater than 0.'
  else if (price > 10_000) errors.price = 'That price looks too high.'

  if (!form.nextRenewal) errors.nextRenewal = 'Choose the next renewal date.'
  else if (Number.isNaN(parseISODate(form.nextRenewal).getTime())) errors.nextRenewal = 'Enter a valid date.'
  return errors
}

interface AddSubscriptionModalProps {
  open: boolean
  onClose: () => void
}

export function AddSubscriptionModal({ open, onClose }: AddSubscriptionModalProps) {
  const { addSubscription } = useSubscriptions()
  const [form, setForm] = useState<FormState>(emptyForm)
  const [errors, setErrors] = useState<Errors>({})
  const [today] = useState(() => toISODate(new Date()))

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }))
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }))
  }

  function close() {
    setForm(emptyForm())
    setErrors({})
    onClose()
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const found = validate(form)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    addSubscription({
      name: form.name.trim(),
      category: form.category,
      price: Number(form.price.replace(',', '.')),
      frequency: form.frequency,
      nextRenewal: form.nextRenewal,
    })
    close()
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title="Add subscription"
      description="Enter the details of a recurring payment you want to track."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <InputField
          label="Service name"
          value={form.name}
          onChange={(e) => update('name', e.target.value)}
          error={errors.name}
          placeholder="e.g. Disney+"
          autoFocus
          autoComplete="off"
        />
        <SelectField
          label="Category"
          value={form.category}
          onChange={(e) => update('category', e.target.value as Category)}
          options={categories.map((c) => ({ value: c, label: c }))}
        />
        <div className="grid grid-cols-2 gap-3">
          <InputField
            label="Price (€)"
            inputMode="decimal"
            value={form.price}
            onChange={(e) => update('price', e.target.value)}
            error={errors.price}
            placeholder="9.99"
            autoComplete="off"
          />
          <SelectField
            label="Billing"
            value={form.frequency}
            onChange={(e) => update('frequency', e.target.value as BillingFrequency)}
            options={frequencies}
          />
        </div>
        <InputField
          label="Next renewal"
          type="date"
          min={today}
          value={form.nextRenewal}
          onChange={(e) => update('nextRenewal', e.target.value)}
          error={errors.nextRenewal}
        />
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit">Add subscription</Button>
        </div>
      </form>
    </Modal>
  )
}
