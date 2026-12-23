import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, Check, ChevronRight, Copy, Search, TriangleAlert } from 'lucide-react'
import { SubscriptionLogo } from '../../components/dashboard/subscriptionLogos'
import { useAccess } from '../../context/AccessContext'
import { useAuth } from '../../context/AuthContext'
import { useLanguage } from '../../context/LanguageContext'
import { GUIDES_CHECKED_ON, billerGuides, cancellationGuides, findCancellationGuide, generalGuide, type Biller, type CancellationGuide, type GuideText } from '../../data/cancellationGuides'
import { formatMoney } from '../../lib/pro'
import { addDays, daysBetween, inDays, isBilled, iso, nextCharge, parseISO, startOfToday } from '../../lib/schedule'
import { supabase } from '../../lib/supabase'
import { addCheck } from '../../services/proService'
import { listTrackedSubscriptions, updateTrackedSubscriptionPeriod, updateTrackedSubscriptionStatus } from '../../services/subscriptionService'
import type { TrackedSubscription } from '../../types'

type Say = (text: GuideText) => string
type Language = 'en' | 'fr'

const field = 'h-12 w-full rounded-[12px] border border-[var(--help-line)] bg-[var(--help-field)] px-3.5 text-[16px] text-[var(--help-ink)] outline-none focus-visible:border-[var(--help-ink)]'
const solid = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-[12px] bg-[var(--help-ink)] px-5 py-3 text-[15px] font-semibold text-[var(--help-paper)] transition-opacity hover:opacity-85 disabled:opacity-50'
const plainLink = 'inline-flex min-h-11 items-center gap-1.5 text-[15px] font-medium underline decoration-[var(--help-line)] underline-offset-4 hover:decoration-current'

const longDate = (date: Date, language: Language) =>
  new Intl.DateTimeFormat(language === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(date)
const isGym = (guide?: CancellationGuide) => (guide?.noticeDays ?? 0) >= 28

export function CancellationAssistantPage() {
  const { language } = useLanguage()
  const say: Say = (text) => language === 'fr' ? text[1].replace(/« /g, '«\u00a0').replace(/ ([»?!:;€])/g, '\u00a0$1') : text[0]
  const [params, setParams] = useSearchParams()
  const [subscriptions, setSubscriptions] = useState<TrackedSubscription[]>()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    setFailed(false)
    listTrackedSubscriptions()
      .then((items) => { if (active) setSubscriptions(items.filter((item) => item.frequency !== 'one_time')) })
      .catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [attempt])

  const subscription = subscriptions?.find((item) => item.id === params.get('subscription'))
  const guide = subscription ? findCancellationGuide(subscription.name) : cancellationGuides.find((item) => item.id === params.get('service'))
  const opened = subscription?.id ?? guide?.id
  useEffect(() => { window.scrollTo(0, 0) }, [opened])

  if (!subscriptions && !guide) {
    return (
      <div className="help mx-auto w-full max-w-[860px] text-[var(--help-ink)]">
        {failed
          ? <div role="alert"><p className="text-[17px]">{say(['Your subscriptions could not be loaded.', 'Vos abonnements n’ont pas pu être chargés.'])}</p><button type="button" onClick={() => setAttempt(attempt + 1)} className={`${solid} mt-4`}>{say(['Try again', 'Réessayer'])}</button></div>
          : <p role="status" className="text-[16px] text-[var(--help-muted)]">{say(['Loading your subscriptions…', 'Chargement de vos abonnements…'])}</p>}
      </div>
    )
  }

  return (
    <div className="help mx-auto w-full max-w-[860px] text-[var(--help-ink)]">
      {opened
        ? <Cancel key={opened} subscription={subscription} guide={guide} say={say} language={language} onBack={() => setParams({})}
            onChange={(next) => setSubscriptions((items) => items?.map((item) => item.id === next.id ? next : item))} />
        : <Choose subscriptions={subscriptions ?? []} say={say} language={language} />}
    </div>
  )
}

function Choose({ subscriptions, say, language }: { subscriptions: TrackedSubscription[]; say: Say; language: Language }) {
  const [query, setQuery] = useState('')
  const today = startOfToday()
  const plain = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const found = (name: string) => plain(name).includes(plain(query.trim()))
  const rows = subscriptions
    .map((item) => ({ item, next: isBilled(item, today) ? nextCharge(item, today) : null }))
    .filter(({ item }) => found(item.name))
    .sort((a, b) => (a.next?.getTime() ?? Infinity) - (b.next?.getTime() ?? Infinity))
  const running = rows.filter(({ item }) => item.status !== 'cancelled')
  const stopped = rows.filter(({ item }) => item.status === 'cancelled')
  const followed = new Set(subscriptions.map((item) => findCancellationGuide(item.name)?.id))
  const others = cancellationGuides.filter((guide) => !followed.has(guide.id) && found(guide.name))

  return (
    <>
      <h1 className="text-[30px] font-semibold tracking-[-.04em] sm:text-[38px]">{say(['What do you want to cancel?', 'Que voulez-vous résilier ?'])}</h1>
      <p className="mt-2 max-w-[60ch] text-[16px] leading-7 text-[var(--help-muted)]">{say(['Choose a service: you get the steps, the right page to open and the date to respect.', 'Choisissez un service : vous aurez les étapes, la bonne page à ouvrir et la date à respecter.'])}</p>

      <div role="search" className="relative mt-6">
        <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--help-muted)]" />
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} aria-label={say(['Search for a service', 'Rechercher un service'])} placeholder={say(['Netflix, Basic-Fit, Adobe…', 'Netflix, Basic-Fit, Adobe…'])}
          className={`${field} h-14 pl-11 placeholder:text-[var(--help-muted)]`} />
      </div>

      {running.length > 0 && (
        <section className="mt-9">
          <h2 className="text-[19px] font-semibold tracking-[-.02em]">{say(['Your subscriptions', 'Vos abonnements'])}</h2>
          <ul className="mt-3 border-t border-[var(--help-line)]">
            {running.map(({ item, next }) => (
              <li key={item.id} className="border-b border-[var(--help-line)]">
                <Link to={`?subscription=${item.id}`} className="group flex min-h-[76px] items-center gap-4 py-3">
                  <SubscriptionLogo name={item.name} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[17px] font-medium group-hover:underline group-hover:underline-offset-4">{item.name}</span>
                    <span className="mt-0.5 block text-[14px] text-[var(--help-muted)]">
                      {next
                        ? say([`${formatMoney(item.amount, item.currency, language)} charged ${inDays(daysBetween(today, next), language)}`, `${formatMoney(item.amount, item.currency, language)} prélevés ${inDays(daysBetween(today, next), language)}`])
                        : item.status === 'paused' ? say(['Paused', 'En pause']) : say(['Next payment not set', 'Prochain paiement non renseigné'])}
                    </span>
                  </span>
                  <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-[var(--help-muted)]" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {others.length > 0 && (
        <section className="mt-9">
          <h2 className="text-[19px] font-semibold tracking-[-.02em]">{subscriptions.length ? say(['Other services', 'Autres services']) : say(['Services with a guide', 'Services avec un guide'])}</h2>
          <ul className="mt-3 grid grid-cols-2 gap-x-6 sm:grid-cols-3">
            {others.map((guide) => <li key={guide.id}><Link to={`?service=${guide.id}`} className={plainLink}>{guide.name}</Link></li>)}
          </ul>
        </section>
      )}

      {!running.length && !others.length && !stopped.length && (
        <div role="status" className="mt-9">
          <h2 className="text-[19px] font-semibold">{say(['No service with this name', 'Aucun service à ce nom'])}</h2>
          <p className="mt-2 max-w-[60ch] text-[16px] leading-7 text-[var(--help-muted)]">{say(['Add it to your subscriptions: you will get the general steps and a message ready to send.', 'Ajoutez-le à vos abonnements : vous aurez la marche à suivre générale et un message prêt à envoyer.'])}</p>
          <Link to="/app/subscriptions" className={`${solid} mt-4`}>{say(['Go to my subscriptions', 'Aller à mes abonnements'])}</Link>
        </div>
      )}

      {stopped.length > 0 && (
        <section className="mt-9">
          <h2 className="text-[19px] font-semibold tracking-[-.02em]">{say(['Already cancelled', 'Déjà résiliés'])}</h2>
          <ul className="mt-2 flex flex-wrap gap-x-6">{stopped.map(({ item }) => <li key={item.id}><Link to={`?subscription=${item.id}`} className={plainLink}>{item.name}</Link></li>)}</ul>
        </section>
      )}
    </>
  )
}

const BILLERS: { id: Biller; label: (name: string) => GuideText; hint: GuideText }[] = [
  { id: 'provider', label: (name) => [name === '' ? 'The company itself' : name, name === '' ? 'L’entreprise elle-même' : name], hint: ['You paid on its website or app', 'Vous avez payé sur son site ou son app'] },
  { id: 'apple', label: () => ['Apple', 'Apple'], hint: ['“Apple” is on your statement', '« Apple » est sur votre relevé'] },
  { id: 'google', label: () => ['Google Play', 'Google Play'], hint: ['“Google Play” is on your statement', '« Google Play » est sur votre relevé'] },
  { id: 'partner', label: () => ['Someone else', 'Quelqu’un d’autre'], hint: ['Phone or internet operator, Amazon…', 'Opérateur mobile ou Internet, Amazon…'] },
]

function Cancel({ subscription, guide, say, language, onBack, onChange }: {
  subscription?: TrackedSubscription; guide?: CancellationGuide; say: Say; language: Language; onBack: () => void; onChange: (next: TrackedSubscription) => void
}) {
  const [biller, setBiller] = useState<Biller>('provider')
  const name = subscription?.name ?? guide?.name ?? ''
  const today = startOfToday()
  const next = subscription && isBilled(subscription, today) ? nextCharge(subscription, today) : null
  const store = biller === 'provider' ? null : billerGuides[biller]
  const plan = store ?? guide ?? generalGuide
  const open = store ? store.open : guide?.open
  const source = store ? store.source : (guide ?? generalGuide).source
  const cancelled = subscription?.status === 'cancelled'
  const needsMessage = biller === 'partner' || (!store && (!guide || isGym(guide)))

  return (
    <>
      <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-2 text-[15px] font-medium text-[var(--help-muted)] hover:text-[var(--help-ink)]">
        <ArrowLeft size={17} aria-hidden="true" />{say(['All services', 'Tous les services'])}
      </button>
      <header className="mt-3 flex items-center gap-4">
        <SubscriptionLogo name={name} className="h-14 w-14 rounded-[14px]" />
        <div className="min-w-0">
          <h1 className="text-[28px] font-semibold leading-tight tracking-[-.04em] sm:text-[36px]">{cancelled ? say([`${name} is cancelled`, `${name} est résilié`]) : say([`Cancel ${name}`, `Résilier ${name}`])}</h1>
        </div>
      </header>

      {cancelled && subscription
        ? <Cancelled subscription={subscription} say={say} language={language} onChange={onChange} />
        : (
          <>
            {next && subscription && <Deadline next={next} price={formatMoney(subscription.amount, subscription.currency, language)} noticeDays={store ? undefined : guide?.noticeDays} noticeKnown={biller !== 'partner' && Boolean(store || guide)} say={say} language={language} />}

            {!guide?.soldBy && (
              <fieldset className="mt-9">
                <legend className="text-[21px] font-semibold tracking-[-.025em]">{say(['Who charges you?', 'Qui vous prélève ?'])}</legend>
                <p className="mt-1.5 text-[15px] leading-6 text-[var(--help-muted)]">{say(['You cancel with whoever takes the money. In doubt, look at your last bank statement.', 'La résiliation se fait chez celui qui prend l’argent. En cas de doute, regardez votre dernier relevé bancaire.'])}</p>
                <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  {BILLERS.map((item) => (
                    <label key={item.id} className="flex cursor-pointer items-center gap-3.5 rounded-[14px] border border-[var(--help-line)] bg-[var(--help-field)] px-4 py-3.5 has-[:checked]:border-[var(--help-ink)] has-[:checked]:shadow-[inset_0_0_0_1px_var(--help-ink)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--help-ink)]">
                      <input type="radio" name="biller" value={item.id} checked={biller === item.id} onChange={() => setBiller(item.id)} className="size-5 shrink-0 accent-[var(--help-ink)]" />
                      <span className="min-w-0"><span className="block text-[16px] font-medium">{say(item.label(name))}</span><span className="block text-[14px] leading-5 text-[var(--help-muted)]">{say(item.hint)}</span></span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            <section className="mt-10" aria-live="polite">
              <h2 className="text-[21px] font-semibold tracking-[-.025em]">{say(['What to do', 'La marche à suivre'])}</h2>
              {!guide && !store && <p className="mt-1.5 max-w-[62ch] text-[15px] leading-6 text-[var(--help-muted)]">{say([`We have no guide for ${name} yet. These steps work for most companies in France.`, `Nous n’avons pas encore de guide pour ${name}. Ces étapes conviennent à la plupart des entreprises en France.`])}</p>}
              <ol className="mt-5 space-y-5">
                {plan.steps.map((step, index) => (
                  <li key={step[0]} className="flex gap-4">
                    <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-[#f7d11e] text-[15px] font-semibold" style={{ color: '#171717' }}>{index + 1}</span>
                    <p className="max-w-[62ch] pt-0.5 text-[17px] leading-7">{say(step)}</p>
                  </li>
                ))}
              </ol>
              {open && (
                <a href={open} target="_blank" rel="noopener noreferrer" className={`${solid} mt-7 w-full sm:w-auto`}>
                  {store ? say(['Open my subscriptions', 'Ouvrir mes abonnements']) : open === source ? say(['Open the official help page', 'Ouvrir la page d’aide officielle']) : say([`Open the ${guide?.name} website`, `Ouvrir le site ${guide?.name}`])}<ArrowUpRight size={18} aria-hidden="true" />
                </a>
              )}
              <div className="mt-7 space-y-3">{plan.warnings?.map((warning) => (
                <p key={warning[0]} className="flex gap-3 rounded-[14px] bg-[var(--help-note)] px-4 py-3.5 text-[15px] leading-6">
                  <TriangleAlert size={18} aria-hidden="true" className="mt-[3px] shrink-0" /><span>{say(warning)}</span>
                </p>
              ))}</div>
            </section>

            {needsMessage && <Message name={name} say={say} language={language} />}
            {subscription && <Done subscription={subscription} biller={biller} endsWithPeriod={Boolean(guide) && !isGym(guide) && biller !== 'partner'} next={next} say={say} onChange={onChange} />}
          </>
        )}

      <footer className="mt-12 border-t border-[var(--help-line)] pt-5 text-[14px] leading-6 text-[var(--help-muted)]">
        <p>
          {say([`Written for France from official pages, on ${longDate(parseISO(GUIDES_CHECKED_ON), language)}. A site can change its screens.`, `Rédigé pour la France à partir de pages officielles, le ${longDate(parseISO(GUIDES_CHECKED_ON), language)}. Un site peut changer ses écrans.`])}{' '}
          {source && <a href={source} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-[var(--help-ink)]">{say(['See the official page', 'Voir la page officielle'])}</a>}
        </p>
        {guide && <Report key={biller} guide={guide} biller={biller} say={say} />}
      </footer>
    </>
  )
}

/** The one date that decides whether the next payment can still be avoided. */
function Deadline({ next, price, noticeDays = 0, noticeKnown, say, language }: { next: Date; price: string; noticeDays?: number; noticeKnown: boolean; say: Say; language: Language }) {
  const today = startOfToday()
  const last = addDays(next, -Math.max(1, noticeDays))
  const tooLate = last < today
  const charge = longDate(next, language)
  if (!noticeKnown) {
    return <p className="mt-6 max-w-[62ch] text-[18px] leading-8">{say([`Next payment: ${price} on ${charge}. Your contract may ask for notice, so check it before that date.`, `Prochain paiement : ${price} le ${charge}. Votre contrat peut prévoir un préavis : vérifiez-le avant cette date.`])}</p>
  }
  return (
    <p className="mt-6 max-w-[62ch] text-[18px] leading-8">
      {tooLate
        ? noticeDays >= 28
          ? say([`The payment of ${price} on ${charge} will probably still be taken, because you must ask four weeks ahead. The sooner you ask, the sooner it stops.`, `Le paiement de ${price} du ${charge} sera sans doute encore prélevé, car il faut demander quatre semaines avant. Plus tôt vous demandez, plus tôt cela s’arrête.`])
          : say([`The payment of ${price} on ${charge} is very close and may still be taken. Cancel now to avoid the following ones.`, `Le paiement de ${price} du ${charge} est tout proche et peut encore être prélevé. Résiliez maintenant pour éviter les suivants.`])
        : <>{say(['Cancel by', 'Résiliez au plus tard le'])} <strong className="rounded-[6px] bg-[var(--help-note)] px-1.5 py-0.5 font-semibold">{longDate(last, language)}</strong> {say([`to avoid the payment of ${price} on ${charge}.`, `pour éviter le paiement de ${price} du ${charge}.`])}</>}
    </p>
  )
}

function Message({ name, say, language }: { name: string; say: Say; language: Language }) {
  const { user } = useAuth()
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const message = say([
    `Subject: Cancellation of my ${name} subscription\n\nHello,\n\nPlease cancel my ${name} subscription at the earliest date my contract allows.\n\nCustomer number: [to fill in]\nEmail of the account: ${user?.email ?? '[to fill in]'}\n\nPlease confirm in writing the date it ends and that no payment will be taken afterwards.\n\nRegards,\n${user?.name || '[your name]'}`,
    `Objet : Résiliation de mon abonnement ${name}\n\nBonjour,\n\nJe vous demande de résilier mon abonnement ${name} à la première date permise par mon contrat.\n\nNuméro de client : [à compléter]\nE-mail du compte : ${user?.email ?? '[à compléter]'}\n\nMerci de me confirmer par écrit la date de fin et l’arrêt des prélèvements après cette date.\n\nCordialement,\n${user?.name || '[votre nom]'}`,
  ])
  async function copy() {
    try { await navigator.clipboard.writeText(message); setState('copied') } catch { setState('failed') }
  }
  return (
    <section className="mt-10" lang={language}>
      <h2 className="text-[21px] font-semibold tracking-[-.025em]">{say(['If you have to write', 'S’il faut écrire'])}</h2>
      <p className="mt-1.5 text-[15px] leading-6 text-[var(--help-muted)]">{say(['Copy this message, fill in the brackets and send it to customer service.', 'Copiez ce message, complétez les crochets et envoyez-le au service client.'])}</p>
      <pre className="mt-4 whitespace-pre-wrap rounded-[14px] border border-[var(--help-line)] bg-[var(--help-field)] p-5 font-[inherit] text-[15px] leading-7 [overflow-wrap:anywhere]">{message}</pre>
      <button type="button" onClick={() => void copy()} className={`${plainLink} mt-2`}>{state === 'copied' ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}{state === 'copied' ? say(['Message copied', 'Message copié']) : say(['Copy the message', 'Copier le message'])}</button>
      <p role="status" className="text-[14px] text-[var(--help-muted)]">{state === 'failed' && say(['Copying is blocked by your browser. Select the text above.', 'Votre navigateur bloque la copie. Sélectionnez le texte ci-dessus.'])}</p>
    </section>
  )
}

const CHANNEL: Record<Biller, GuideText> = { provider: ['Provider', 'Fournisseur'], apple: ['Apple', 'Apple'], google: ['Google Play', 'Google Play'], partner: ['Partner', 'Partenaire'] }

function Done({ subscription, biller, endsWithPeriod, next, say, onChange }: {
  subscription: TrackedSubscription; biller: Biller; endsWithPeriod: boolean; next: Date | null; say: Say; onChange: (next: TrackedSubscription) => void
}) {
  const { can } = useAccess()
  const checks = can('verified_cancellation') && subscription.amount > 0
  const [end, setEnd] = useState(endsWithPeriod && next && subscription.status !== 'trial' ? iso(next) : subscription.endDate ?? '')
  const [reference, setReference] = useState('')
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const recorded = useRef(false)

  async function save(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setFailed(false)
    try {
      // The status comes last: until everything is saved, the form stays here and can be sent again.
      if (end) await updateTrackedSubscriptionPeriod(subscription.id, { endDate: end })
      if (checks && !recorded.current && subscription.frequency !== 'one_time') {
        await addCheck({
          service_name: subscription.name, amount: subscription.amount, currency: subscription.currency, billing_cycle: subscription.frequency,
          requested_on: iso(startOfToday()), channel: say(CHANNEL[biller]), reference: reference.trim(), notes: '',
        })
        recorded.current = true
      }
      onChange(await updateTrackedSubscriptionStatus(subscription.id, 'cancelled'))
      window.scrollTo(0, 0)
    } catch {
      setFailed(true)
      setSaving(false)
    }
  }

  return (
    <section className="mt-12 rounded-[18px] border border-[var(--help-line)] bg-[var(--help-field)] p-5 sm:p-7">
      <h2 className="text-[21px] font-semibold tracking-[-.025em]">{say(['Is it done?', 'C’est fait ?'])}</h2>
      <p className="mt-1.5 max-w-[60ch] text-[15px] leading-6 text-[var(--help-muted)]">{say([`Wait for the confirmation, then record it here. Banana Sub does not cancel for you.`, `Attendez la confirmation de la résiliation, puis notez-la ici. Banana Sub ne résilie pas à votre place.`])}</p>
      <form onSubmit={(event) => void save(event)} className="mt-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Labelled label={say(['End date confirmed', 'Date de fin confirmée'])} hint={end ? say(['Correct it if your confirmation says otherwise.', 'Corrigez-la si votre confirmation en indique une autre.']) : say(['It is in the confirmation you receive.', 'Elle est dans la confirmation que vous recevez.'])}>
            <input type="date" value={end} min={subscription.startDate ?? undefined} onChange={(event) => setEnd(event.target.value)} className={field} />
          </Labelled>
          {checks && (
            <Labelled label={say(['Confirmation number, if any', 'Numéro de confirmation, s’il y en a un'])} hint={say(['Useful if you are charged again.', 'Utile si vous êtes encore prélevé.'])}>
              <input maxLength={200} value={reference} onChange={(event) => setReference(event.target.value)} className={field} />
            </Labelled>
          )}
        </div>
        <button type="submit" disabled={saving} className={`${solid} mt-5 w-full sm:w-auto`}>{saving ? say(['Saving…', 'Enregistrement…']) : say(['I have cancelled', 'J’ai résilié'])}</button>
        {failed && <p role="alert" className="mt-3 text-[15px] text-[#c0362c]">{say(['This could not be saved. Check your connection and try again.', 'L’enregistrement a échoué. Vérifiez votre connexion et réessayez.'])}</p>}
      </form>
    </section>
  )
}

function Cancelled({ subscription, say, language, onChange }: { subscription: TrackedSubscription; say: Say; language: Language; onChange: (next: TrackedSubscription) => void }) {
  const { can } = useAccess()
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const end = subscription.endDate ? parseISO(subscription.endDate) : null
  const price = formatMoney(subscription.amount, subscription.currency, language)

  async function undo() {
    setSaving(true)
    setFailed(false)
    try {
      await updateTrackedSubscriptionPeriod(subscription.id, { endDate: null })
      onChange(await updateTrackedSubscriptionStatus(subscription.id, 'active'))
    } catch {
      setFailed(true)
      setSaving(false)
    }
  }

  return (
    <section role="status" className="mt-7 max-w-[62ch] text-[17px] leading-8">
      <p>{end && end >= startOfToday()
        ? say([`It runs until ${longDate(end, language)}, then the payments of ${price} stop.`, `Il court jusqu’au ${longDate(end, language)}, puis les paiements de ${price} s’arrêtent.`])
        : end ? say([`It ended on ${longDate(end, language)}.`, `Il a pris fin le ${longDate(end, language)}.`])
          : say([`Payments of ${price} are no longer counted in your budget.`, `Les paiements de ${price} ne comptent plus dans votre budget.`])}</p>
      <p className="mt-3">{can('verified_cancellation')
        ? say(['After the next bank statement, check that the payment has really stopped. If not, you get a claim letter ready to send.', 'Après le prochain relevé bancaire, vérifiez que le paiement a vraiment cessé. Sinon, vous aurez une réclamation prête à envoyer.'])
        : say(['Keep the confirmation, and look at your next bank statement to be sure the payment has stopped.', 'Gardez la confirmation, et regardez votre prochain relevé bancaire pour être sûr que le paiement a cessé.'])}</p>
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
        {can('verified_cancellation') && <Link to="/app/cancellation-check" className={solid}>{say(['Check my statements', 'Vérifier mes relevés'])}</Link>}
        <button type="button" disabled={saving} onClick={() => void undo()} className={plainLink}>{say(['It is not cancelled after all', 'Finalement, il n’est pas résilié'])}</button>
      </div>
      {failed && <p role="alert" className="mt-3 text-[15px] text-[#c0362c]">{say(['This could not be saved. Check your connection and try again.', 'L’enregistrement a échoué. Vérifiez votre connexion et réessayez.'])}</p>}
    </section>
  )
}

const REASONS: { id: string; label: GuideText }[] = [
  { id: 'outdated_steps', label: ['The steps have changed', 'Les étapes ont changé'] },
  { id: 'broken_link', label: ['The link does not work', 'Le lien ne marche pas'] },
  { id: 'other', label: ['Something else', 'Autre chose'] },
]

function Report({ guide, biller, say }: { guide: CancellationGuide; biller: Biller; say: Say }) {
  const [reason, setReason] = useState(REASONS[0].id)
  const [details, setDetails] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle')

  async function send(event: FormEvent) {
    event.preventDefault()
    setState('sending')
    const { error } = await supabase.from('cancellation_guide_reports').insert({
      provider_id: guide.id, channel: biller === 'provider' ? 'direct' : biller === 'google' ? 'google-play' : biller, country: 'FR', reason,
      details: details.trim() || null, guide_verified_at: GUIDES_CHECKED_ON,
    })
    setState(error ? 'failed' : 'sent')
  }

  if (state === 'sent') return <p role="status" className="mt-3">{say(['Thank you, your report has been sent.', 'Merci, votre signalement est envoyé.'])}</p>
  return (
    <details className="mt-1">
      <summary className="inline-flex min-h-11 cursor-pointer items-center underline underline-offset-4 hover:text-[var(--help-ink)]">{say(['Something is wrong in this guide', 'Quelque chose ne va pas dans ce guide'])}</summary>
      <form onSubmit={(event) => void send(event)} className="mt-3 max-w-[520px] space-y-4 text-[var(--help-ink)]">
        <Labelled label={say(['What is wrong?', 'Qu’est-ce qui ne va pas ?'])}>
          <select value={reason} onChange={(event) => setReason(event.target.value)} className={field}>{REASONS.map((item) => <option key={item.id} value={item.id}>{say(item.label)}</option>)}</select>
        </Labelled>
        <Labelled label={say(['Details, if you like', 'Précisions, si vous voulez'])}>
          <textarea value={details} onChange={(event) => setDetails(event.target.value)} maxLength={1000} rows={3} className={`${field} h-auto py-3`} />
        </Labelled>
        <button type="submit" disabled={state === 'sending'} className={solid}>{say(['Send the report', 'Envoyer le signalement'])}</button>
        {state === 'failed' && <p role="alert" className="text-[#c0362c]">{say(['Your report was not sent. Try again.', 'Votre signalement n’est pas parti. Réessayez.'])}</p>}
      </form>
    </details>
  )
}

function Labelled({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="block"><span className="mb-1.5 block text-[15px] font-medium">{label}</span>{children}{hint && <span className="mt-1.5 block text-[14px] leading-5 text-[var(--help-muted)]">{hint}</span>}</label>
}
