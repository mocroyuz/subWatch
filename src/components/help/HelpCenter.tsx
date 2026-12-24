import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, ChevronRight, Mail, Search, TriangleAlert, X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useLanguage } from '../../context/LanguageContext'
import { helpArticles, helpCategories, popularArticles, type HelpArticle, type HelpText } from '../../data/helpArticles'
import { legal } from '../../data/legal'
import { searchHelp } from '../../lib/helpSearch'
import { useSeo } from '../../seo/seo'

const byId = new Map(helpArticles.map((article) => [article.id, article]))
const pick = (ids: string[]) => ids.flatMap((id) => byId.get(id) ?? [])

/** Search, then articles by topic. The same center opens inside the app and on the public site. */
export function HelpCenter({ base, onOpenPage }: { base: '/help' | '/app/help'; onOpenPage?: () => void }) {
  const { articleId } = useParams()
  const { language } = useLanguage()
  const [query, setQuery] = useState('')
  // French quotes and double punctuation never end up alone on a line.
  const say = (text: HelpText) => language === 'fr' ? text[1].replace(/« /g, '«\u00a0').replace(/ ([»?!:;€])/g, '\u00a0$1') : text[0]
  const article = articleId ? byId.get(articleId) : undefined

  // A new page is read from its top, as with any link.
  const opened = useRef(onOpenPage)
  opened.current = onOpenPage
  useEffect(() => {
    window.scrollTo(0, 0)
    opened.current?.()
  }, [articleId])

  const title = article ? say(article.title) : say(['Help center', 'Centre d’aide'])
  useSeo({
    path: article ? `${base}/${article.id}` : base, language, title: title.length > 55 ? title : `${title} | ${legal.productName}`,
    description: article ? say(article.summary) : say(['Answers about Banana Sub: adding a subscription, payment dates, alerts, cancelling, plans, account and data.', 'Les réponses sur Banana Sub : ajouter un abonnement, dates de prélèvement, alertes, résiliation, offres, compte et données.']),
    noindex: base !== '/help' || (Boolean(articleId) && !article),
  })

  return (
    <div className="help mx-auto w-full max-w-[860px] text-[var(--help-ink)]">
      {article
        ? <Article article={article} base={base} say={say} />
        : <Home base={base} say={say} query={query} setQuery={setQuery} unknown={Boolean(articleId)} language={language} />}
      <Contact say={say} about={article ? say(article.title) : query} />
    </div>
  )
}

type Say = (text: HelpText) => string

function Home({ base, say, query, setQuery, unknown, language }: {
  base: string; say: Say; query: string; setQuery: (query: string) => void; unknown: boolean; language: 'en' | 'fr'
}) {
  const results = useMemo(() => searchHelp(helpArticles, query, language), [query, language])
  const searching = query.trim().length > 1

  return (
    <>
      <h1 className="text-[30px] font-semibold tracking-[-.04em] sm:text-[38px]">{say(['How can we help?', 'Comment pouvons-nous vous aider ?'])}</h1>
      {unknown && <p role="status" className="mt-3 text-[14px] text-[var(--help-muted)]">{say(['This article does not exist any more. Search for it below.', 'Cet article n’existe plus. Cherchez-le ci-dessous.'])}</p>}

      <div role="search" className="relative mt-6">
        <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--help-muted)]" />
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Escape') setQuery('') }}
          aria-label={say(['Search the help center', 'Rechercher dans le centre d’aide'])}
          placeholder={say(['Describe your problem, for example “I am still charged”', 'Décrivez votre problème, par exemple « je suis encore prélevé »'])}
          className="h-14 w-full rounded-[16px] border border-[var(--help-line)] bg-[var(--help-field)] pl-11 pr-12 text-[16px] text-[var(--help-ink)] outline-none placeholder:text-[var(--help-muted)] focus-visible:border-[var(--help-ink)] [&::-webkit-search-cancel-button]:hidden" />
        {query && (
          <button type="button" onClick={() => setQuery('')} aria-label={say(['Clear the search', 'Effacer la recherche'])} className="absolute right-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full text-[var(--help-muted)] hover:text-[var(--help-ink)]">
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      {searching ? (
        <section aria-live="polite" className="mt-8">
          <h2 className="text-[15px] font-semibold">
            {results.length
              ? say([`${results.length} ${results.length > 1 ? 'answers' : 'answer'}`, `${results.length} ${results.length > 1 ? 'réponses' : 'réponse'}`])
              : say(['No answer found', 'Aucune réponse trouvée'])}
          </h2>
          {results.length
            ? <ArticleList articles={results} base={base} say={say} detailed />
            : <p className="mt-2 text-[14px] leading-6 text-[var(--help-muted)]">{say(['Try fewer words, such as “card”, “calendar” or “cancel”, or clear the search to see every topic.', 'Essayez avec moins de mots, comme « carte », « calendrier » ou « résilier », ou effacez la recherche pour voir tous les sujets.'])}</p>}
        </section>
      ) : (
        <>
          <section className="mt-10">
            <h2 className="text-[19px] font-semibold tracking-[-.02em]">{say(['Most useful', 'Les plus utiles'])}</h2>
            <ArticleList articles={pick(popularArticles)} base={base} say={say} detailed />
          </section>
          <div className="mt-12 grid gap-x-12 gap-y-10 sm:grid-cols-2">
            {helpCategories.map((category) => (
              <section key={category.id} aria-labelledby={`help-${category.id}`}>
                <h2 id={`help-${category.id}`} className="text-[16px] font-semibold tracking-[-.02em]">{say(category.title)}</h2>
                <ArticleList articles={helpArticles.filter((article) => article.category === category.id)} base={base} say={say} />
              </section>
            ))}
          </div>
        </>
      )}
    </>
  )
}

function ArticleList({ articles, base, say, detailed = false }: { articles: HelpArticle[]; base: string; say: Say; detailed?: boolean }) {
  return (
    <ul className={`m-0 mt-2 list-none p-0 ${detailed ? 'divide-y divide-[var(--help-line)] border-y border-[var(--help-line)] mt-4' : ''}`}>
      {articles.map((article) => (
        <li key={article.id}>
          <Link to={`${base}/${article.id}`} className={`group flex items-center gap-3 ${detailed ? 'py-3.5' : 'py-2'}`}>
            <span className="min-w-0 flex-1">
              <span className={`block group-hover:underline group-hover:underline-offset-4 ${detailed ? 'text-[15px] font-medium' : 'text-[14px]'}`}>{say(article.title)}</span>
              {detailed && <span className="mt-0.5 block text-[13px] leading-5 text-[var(--help-muted)]">{say(article.summary)}</span>}
            </span>
            {detailed && <ChevronRight size={16} aria-hidden="true" className="flex-none text-[var(--help-muted)]" />}
          </Link>
        </li>
      ))}
    </ul>
  )
}

function Article({ article, base, say }: { article: HelpArticle; base: string; say: Say }) {
  const { isAuthenticated } = useAuth()
  const linkClass = 'inline-flex h-11 items-center gap-2 rounded-full px-5 text-[14px] font-semibold'

  return (
    <article>
      <Link to={base} className="-ml-2 inline-flex h-10 items-center gap-1.5 rounded-full px-2 text-[13.5px] text-[var(--help-muted)] hover:text-[var(--help-ink)]">
        <ArrowLeft size={15} aria-hidden="true" />{say(['All help topics', 'Tous les sujets d’aide'])}
      </Link>
      <h1 className="mt-4 max-w-[640px] text-balance text-[28px] font-semibold leading-[1.12] tracking-[-.035em] sm:text-[34px]">{say(article.title)}</h1>
      <p className="mt-3 max-w-[640px] text-[16px] leading-7 text-[var(--help-muted)]">{say(article.summary)}</p>

      {article.steps && (
        <ol className="m-0 mt-8 max-w-[680px] list-none space-y-5 p-0">
          {article.steps.map((step, index) => (
            <li key={step[0]} className="flex gap-4">
              <span aria-hidden="true" className="grid size-7 flex-none place-items-center rounded-full bg-[#f7d11e] text-[13px] font-semibold text-[#111111]">{index + 1}</span>
              <p className="pt-0.5 text-[15.5px] leading-[1.6]">{say(step)}</p>
            </li>
          ))}
        </ol>
      )}

      {article.details && (
        <div className="mt-8 max-w-[680px] space-y-4 text-[15.5px] leading-[1.65]">
          {article.details.map((detail) => <p key={detail[0]}>{say(detail)}</p>)}
        </div>
      )}

      {article.warning && (
        <p className="mt-8 flex max-w-[680px] gap-3 rounded-[14px] bg-[var(--help-note)] p-4 text-[14.5px] leading-6">
          <TriangleAlert size={18} aria-hidden="true" className="mt-0.5 flex-none" />
          <span><b className="font-semibold">{say(['Good to know. ', 'À savoir. '])}</b>{say(article.warning)}</span>
        </p>
      )}

      {((isAuthenticated && article.action) || article.links) && (
        <div className="mt-8 flex flex-wrap gap-2.5">
          {isAuthenticated && article.action && (
            <Link to={article.action.to} className={`${linkClass} bg-[var(--help-ink)] text-[var(--help-paper)]`}>
              {say(article.action.label)}<ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          )}
          {/* A signed-in user is sent back to the app by the password page, so it is only offered signed out. */}
          {article.links?.filter((link) => !isAuthenticated || link.to !== '/forgot-password').map((link) => (
            <Link key={link.to} to={link.to} className={`${linkClass} border border-[var(--help-line)] hover:border-[var(--help-ink)]`}>{say(link.label)}</Link>
          ))}
        </div>
      )}

      <section aria-labelledby="help-related" className="mt-12">
        <h2 id="help-related" className="text-[16px] font-semibold tracking-[-.02em]">{say(['Read next', 'À lire ensuite'])}</h2>
        <ArticleList articles={pick(article.related)} base={base} say={say} />
      </section>
    </article>
  )
}

/** Shown once a support address is set in `legal.supportEmail`. */
function Contact({ say, about }: { say: Say; about: string }) {
  if (!legal.supportEmail) return null
  const subject = encodeURIComponent(`${legal.productName}${about.trim() ? ` · ${about.trim()}` : ''}`)
  return (
    <section className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--help-line)] pt-6">
      <div>
        <h2 className="text-[16px] font-semibold tracking-[-.02em]">{say(['Still stuck?', 'Toujours bloqué ?'])}</h2>
        <p className="mt-1 max-w-[460px] text-[13.5px] leading-6 text-[var(--help-muted)]">{say(['Write to us from the address of your account and say what you see on the screen. Never send your password.', 'Écrivez-nous depuis l’adresse de votre compte et dites ce que vous voyez à l’écran. N’envoyez jamais votre mot de passe.'])}</p>
      </div>
      <a href={`mailto:${legal.supportEmail}?subject=${subject}`} className="inline-flex h-11 items-center gap-2 rounded-full border border-[var(--help-line)] px-5 text-[14px] font-semibold hover:border-[var(--help-ink)]">
        <Mail size={15} aria-hidden="true" />{say(['Write to support', 'Écrire au support'])}
      </a>
    </section>
  )
}
