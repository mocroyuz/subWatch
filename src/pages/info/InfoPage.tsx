import { useEffect } from 'react'
import { useLanguage } from '../../context/LanguageContext'
import type { PageSeo } from '../../seo/seo'
import { useSeo } from '../../seo/seo'

export interface InfoContent {
  title: string
  intro: string
  sections: { heading: string; body: string }[]
}

export function InfoPage({ content, seo }: { content: Record<'en' | 'fr', InfoContent>; seo: (language: 'en' | 'fr') => PageSeo }) {
  const { language } = useLanguage()
  const { title, intro, sections } = content[language]
  useSeo(seo(language))
  useEffect(() => { window.scrollTo(0, 0) }, [])

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6 sm:py-20">
      <h1 className="text-3xl font-semibold tracking-tight text-ink">{title}</h1>
      <p className="mt-4 text-[15px] leading-7 text-ink-2">{intro}</p>
      <div className="mt-10 space-y-8">
        {sections.map((section) => (
          <section key={section.heading}>
            <h2 className="text-[15px] font-semibold text-ink">{section.heading}</h2>
            <p className="mt-2 text-[14px] leading-7 text-ink-2">{section.body}</p>
          </section>
        ))}
      </div>
    </div>
  )
}
