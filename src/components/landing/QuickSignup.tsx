import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useText } from '../tools/kit'
import { Roll } from './Roll'

/** Sign-up starts in the hero: the address typed here is already filled in on the sign-up page. */
export function QuickSignup() {
  const { text } = useText()
  const navigate = useNavigate()
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    navigate('/signup', { state: { email: String(new FormData(event.currentTarget).get('email') ?? '').trim() } })
  }
  return (
    <form onSubmit={submit} className="flex h-[60px] w-full max-w-[400px] items-center rounded-full bg-[#000000] p-1.5 text-[#ffffff] transition-shadow duration-300 focus-within:shadow-[0_0_0_3px_rgba(255,255,255,.85)]">
      <input name="email" type="email" required autoComplete="email" aria-label={text('Email', 'E-mail')} placeholder={text('name@email.com', 'nom@email.com')} className="h-full min-w-0 flex-1 rounded-full bg-transparent pl-[18px] pr-3 text-[16.5px] tracking-[-.012em] !outline-none placeholder:text-[#a3a3a3]" />
      <button type="submit" className="relative flex h-full flex-none items-center overflow-hidden whitespace-nowrap rounded-full bg-[#ffffff] px-6 text-[16px] font-medium tracking-[-.015em] text-[#161513] transition-[background-color,transform] duration-300 hover:bg-[#ffe06a] active:scale-[.97]"><Roll>{text('Sign Up', 'S’inscrire')}</Roll></button>
    </form>
  )
}
