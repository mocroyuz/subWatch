import { useState, type FormEvent } from 'react'
import { CalendarClock, CheckCircle2, CreditCard, Sparkles } from 'lucide-react'
import { useSubscriptions } from '../../context/SubscriptionsContext'
import { formatCurrency, parseISODate, toISODate, toMonthly } from '../../lib/format'
import type { BillingFrequency, Category } from '../../types'
import { Button } from '../ui/Button'
import { InputField, SelectField } from '../ui/Field'
import { Modal } from '../ui/Modal'
import { Calendar } from '../ui/Calendar'

const categories: Category[] = [
  'Entertainment',
  'Music',
  'Software',
  'Cloud storage',
  'News & Reading',
  'Health & Fitness',
  'Other',
]

const servicePresets: { name: string; category: Category }[] = [
  { name: 'Netflix', category: 'Entertainment' },
  { name: 'Spotify', category: 'Music' },
  { name: 'YouTube Premium', category: 'Entertainment' },
  { name: 'Disney+', category: 'Entertainment' },
  { name: 'Amazon Prime', category: 'Entertainment' },
  { name: 'iCloud+', category: 'Cloud storage' },
  { name: 'Adobe Creative Cloud', category: 'Software' },
]

const frequencies: { value: BillingFrequency; label: string }[] = [
  { value: 'weekly', label: 'Every week' },
  { value: 'monthly', label: 'Every month' },
  { value: 'quarterly', label: 'Every 3 months' },
  { value: 'yearly', label: 'Every year' },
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

  if (!form.nextRenewal) errors.nextRenewal = 'Choose the next payment date.'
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

  const selectedPreset = servicePresets.find((service) => service.name === form.name)?.name ?? ''
  const parsedPrice = Number(form.price.replace(',', '.'))
  const hasValidPrice = form.price.trim() !== '' && Number.isFinite(parsedPrice) && parsedPrice > 0
  const monthlyEstimate = hasValidPrice ? toMonthly(parsedPrice, form.frequency) : null

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }))
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }))
  }

  function choosePreset(value: string) {
    if (value === '__manual__') {
      update('name', '')
      update('category', 'Other')
      return
    }
    const preset = servicePresets.find((service) => service.name === value)
    if (preset) {
      update('name', preset.name)
      update('category', preset.category)
    }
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
      size="lg"
      title="Add a subscription"
      description="Add a recurring payment once. Banana Sub will use its billing frequency to calculate your monthly and yearly spending."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        <section className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-xl bg-canvas text-ink shadow-xs">
              <Sparkles className="size-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-ink">Quick start</p>
              <p className="text-xs text-ink-3">Choose a popular service to fill in its name and category.</p>
            </div>
          </div>
          <SelectField
            label="Choose a service (optional)"
            value={selectedPreset}
            onChange={(event) => choosePreset(event.target.value)}
            options={[
              { value: '', label: 'Select a service…' },
              ...servicePresets.map((service) => ({ value: service.name, label: service.name })),
              { value: '__manual__', label: 'Enter a different service' },
            ]}
            className="!h-11 !rounded-xl"
          />
        </section>

        <div className="grid gap-6 md:grid-cols-2">
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold tracking-[.14em] text-ink-3">01</span>
              <h3 className="text-sm font-semibold text-ink">Service details</h3>
            </div>
            <InputField
              label="Service name"
              value={form.name}
              onChange={(event) => update('name', event.target.value)}
              error={errors.name}
              placeholder="e.g. Disney+"
              autoFocus
              autoComplete="off"
              maxLength={60}
              className="!h-11 !rounded-xl"
            />
            <SelectField
              label="Category"
              value={form.category}
              onChange={(event) => update('category', event.target.value as Category)}
              options={categories.map((category) => ({ value: category, label: category }))}
              className="!h-11 !rounded-xl"
            />
          </section>

          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold tracking-[.14em] text-ink-3">02</span>
              <h3 className="text-sm font-semibold text-ink">Billing details</h3>
            </div>
            <InputField
              label="Price (€)"
              inputMode="decimal"
              value={form.price}
              onChange={(event) => update('price', event.target.value)}
              error={errors.price}
              placeholder="9.99"
              autoComplete="off"
              className="!h-11 !rounded-xl"
              hint="Enter the amount charged at each payment."
            />
            <SelectField
              label="Billing frequency"
              value={form.frequency}
              onChange={(event) => update('frequency', event.target.value as BillingFrequency)}
              options={frequencies}
              className="!h-11 !rounded-xl"
            />
            <div className="rounded-xl border border-line bg-surface px-3.5 py-3">
              <div className="flex items-center gap-2 text-ink-2">
                <CreditCard className="size-4" />
                <span className="text-xs font-medium">Estimated monthly cost</span>
              </div>
              <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
                {monthlyEstimate === null ? '—' : formatCurrency(monthlyEstimate)}
              </p>
              <p className="mt-0.5 text-[11px] leading-4 text-ink-3">
                {monthlyEstimate === null
                  ? 'Enter a price to preview its monthly equivalent.'
                  : 'Used to calculate your monthly spending, whatever the billing frequency.'}
              </p>
            </div>
          </section>
        </div>

        <section className="rounded-2xl border border-line p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-xl bg-surface text-ink">
              <CalendarClock className="size-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-ink">Next payment</h3>
              <p className="text-xs text-ink-3">When do you expect the next charge?</p>
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-sm font-medium text-ink">Next payment date</p>
            <Calendar
              value={form.nextRenewal}
              onChange={(value) => update('nextRenewal', value)}
              minDate={today}
              maxDate="2099-12-31"
            />
            {errors.nextRenewal && <p role="alert" className="mt-2 text-xs text-danger">{errors.nextRenewal}</p>}
          </div>
        </section>

        <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-xs text-ink-3">
            <CheckCircle2 className="size-4 shrink-0" />
            You can edit these details later.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="lg" onClick={close} className="rounded-xl">
              Cancel
            </Button>
            <Button type="submit" size="lg" className="rounded-xl px-5">
              Add subscription
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  )
}
