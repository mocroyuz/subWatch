import { ArrowUpRight, Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { FeatureArtwork, type FeatureArtworkVariant } from '../components/landing/FeatureArtwork'
import { useText } from '../components/tools/kit'
import { buttonStyles } from '../components/ui/buttonStyles'
import { productFeatures } from '../data/product'
import { definition, featuresSeo } from '../seo/pages'
import { useSeo } from '../seo/seo'

type Text = readonly [en: string, fr: string]
type UpcomingFeature = { eyebrow: Text; title: Text; description: Text; points: Text[]; variant: FeatureArtworkVariant; reverse?: boolean }

/** Announced, not available yet. */
const upcomingFeatures: UpcomingFeature[] = [
  {
    eyebrow: ['AI integration', 'Intégration à l’IA'],
    title: ['MCP server for AI', 'Serveur MCP pour l’IA'],
    description: [
      'Connect an AI assistant to your subscriptions, explore recurring costs and get answers with your data in context.',
      'Reliez un assistant d’IA à vos abonnements, explorez vos dépenses récurrentes et obtenez des réponses qui tiennent compte de vos données.',
    ],
    points: [
      ['Connect compatible AI assistants', 'Connexion aux assistants d’IA compatibles'],
      ['Ask questions about your subscriptions in plain language', 'Des questions sur vos abonnements en langage courant'],
      ['Keep access and sensitive actions under your control', 'Vous gardez la main sur les accès et les actions sensibles'],
    ],
    variant: 'ai',
  },
  {
    eyebrow: ['Work together', 'Travailler à plusieurs'],
    title: ['Team collaboration', 'Collaboration en équipe'],
    description: [
      'Manage shared subscriptions with the people who rely on them, with a clear view of who owns and uses what.',
      'Gérez les abonnements partagés avec les personnes qui s’en servent, en voyant clairement qui possède et utilise quoi.',
    ],
    points: [
      ['Shared subscription overview', 'Une vue commune des abonnements'],
      ['Teammate roles and permissions', 'Des rôles et des droits par personne'],
      ['A clearer picture of team-wide recurring costs', 'Une vision plus claire des coûts récurrents de l’équipe'],
    ],
    variant: 'team',
    reverse: true,
  },
  {
    eyebrow: ['One step ahead', 'Un temps d’avance'],
    title: ['Smarter renewal alerts', 'Des alertes plus fines'],
    description: [
      'Today, alerts show three days before a payment. They will take more context into account, such as the end of a free trial.',
      'Aujourd’hui, les alertes s’affichent trois jours avant un prélèvement. Elles tiendront compte de plus de contexte, comme la fin d’un essai gratuit.',
    ],
    points: [
      ['More contextual renewal reminders', 'Des rappels adaptés à chaque abonnement'],
      ['Alerts before a trial ends', 'Des alertes avant la fin d’un essai'],
      ['A single place to review what needs attention', 'Un seul endroit pour voir ce qui demande votre attention'],
    ],
    variant: 'renewals',
  },
]

export function FeaturesPage() {
  const { language, text } = useText()
  const say = (pair: Text) => text(pair[0], pair[1])
  useSeo(featuresSeo(language))
  return (
    <div className="bg-canvas">
      {/* It climbs under the floating navbar. */}
      <section className="-mt-[68px] border-b border-line bg-surface sm:-mt-[72px]">
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-[132px] sm:px-6 sm:pb-20 sm:pt-[168px]">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="text-balance text-4xl font-semibold tracking-[-.045em] text-ink sm:text-5xl sm:leading-[1.08]">
              {text('What Banana Sub does for your subscriptions', 'Ce que Banana Sub fait pour vos abonnements')}
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-pretty text-[15px] leading-7 text-ink-2 sm:text-base">{definition(language)}</p>
          </div>
        </div>
      </section>

      <section className="border-b border-line" aria-labelledby="available">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <h2 id="available" className="text-3xl font-semibold tracking-[-.04em] text-ink sm:text-[38px] sm:leading-[1.12]">{text('Available today', 'Disponible aujourd’hui')}</h2>
          <div className="mt-8 grid gap-x-14 md:grid-cols-2">
            {productFeatures.map((feature) => (
              <div key={feature.id} className="border-t border-line py-6">
                <h3 className="text-[17px] font-semibold tracking-[-.02em] text-ink">{say(feature.title)}</h3>
                <p className="mt-2 max-w-[56ch] text-[15px] leading-7 text-ink-2">{say(feature.text)}</p>
                <Link to={`/help/${feature.help}`} className="mt-1 inline-flex min-h-9 items-center text-[14px] font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">{text('How it works', 'Comment ça marche')}<span className="sr-only"> : {say(feature.title)}</span></Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-surface" aria-labelledby="upcoming">
        <div className="mx-auto max-w-6xl px-4 pt-14 sm:px-6 sm:pt-20">
          <h2 id="upcoming" className="text-3xl font-semibold tracking-[-.04em] text-ink sm:text-[38px] sm:leading-[1.12]">{text('In development', 'En cours de développement')}</h2>
          <p className="mt-4 max-w-2xl text-[15px] leading-7 text-ink-2">{text('These three features are not available yet.', 'Ces trois fonctionnalités ne sont pas encore disponibles.')}</p>
        </div>
        {upcomingFeatures.map((feature) => (
          <div key={feature.title[0]} className="mx-auto grid max-w-6xl items-center gap-9 px-4 py-14 sm:px-6 sm:py-16 md:grid-cols-2 md:gap-14 lg:gap-20">
            <div className={feature.reverse ? 'md:order-2' : 'md:order-1'}>
              <p className="text-[14px] text-ink-3">{say(feature.eyebrow)}</p>
              <h3 className="mt-2 text-balance text-2xl font-semibold tracking-[-.03em] text-ink sm:text-[30px] sm:leading-[1.15]">{say(feature.title)}</h3>
              <p className="mt-4 max-w-lg text-[15px] leading-7 text-ink-2">{say(feature.description)}</p>
              <ul className="mt-6 space-y-3">
                {feature.points.map((point) => (
                  <li key={point[0]} className="flex items-start gap-3 text-[14px] leading-6 text-ink-2">
                    <span aria-hidden="true" className="mt-1 grid size-4 flex-none place-items-center rounded-full bg-accent-soft text-accent"><Check className="size-2.5" strokeWidth={2.5} /></span>
                    {say(point)}
                  </li>
                ))}
              </ul>
            </div>
            <div aria-hidden="true" className={feature.reverse ? 'md:order-1' : 'md:order-2'}><FeatureArtwork variant={feature.variant} /></div>
          </div>
        ))}
      </section>

      <section className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-14 sm:px-6 sm:py-16 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-ink">{text('A clearer way to manage what you pay for', 'Voyez clair dans ce que vous payez')}</h2>
            <p className="mt-2 max-w-xl text-[15px] leading-6 text-ink-2">{text('Start with the subscriptions you remember. The others will show in your statements.', 'Commencez par les abonnements dont vous vous souvenez. Les autres apparaîtront dans vos relevés.')}</p>
          </div>
          <Link to="/signup" className={buttonStyles('primary', 'lg')}>{text('Get started', 'Commencer')} <ArrowUpRight aria-hidden="true" className="ml-1 size-4" /></Link>
        </div>
      </section>
    </div>
  )
}
