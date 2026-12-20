import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { Features } from '../components/landing/Features'
import { Hero } from '../components/landing/Hero'
import { HowItWorks } from '../components/landing/HowItWorks'
import { Pricing } from '../components/landing/Pricing'

export function LandingPage() {
  const { hash } = useLocation()

  // Arriving from another page with /#section: scroll once the sections exist.
  useEffect(() => {
    if (!hash) return
    document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [hash])

  return (
    <>
      <Hero />
      <Features />
      <HowItWorks />
      <Pricing />
    </>
  )
}
