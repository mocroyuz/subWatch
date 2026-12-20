import { Asterisk } from './AuthIcons'

/** Blurred multi-colour panel from the design mockup, built from layered radial gradients. */
const background = [
  'radial-gradient(38% 34% at 34% 36%, rgba(60, 40, 220, 0.85) 0%, rgba(60, 40, 220, 0) 100%)',
  'radial-gradient(52% 46% at 14% 56%, #04047a 0%, rgba(4, 4, 122, 0) 100%)',
  'radial-gradient(40% 36% at 0% 4%, #a6e6fc 0%, rgba(166, 230, 252, 0) 100%)',
  'radial-gradient(42% 36% at 100% 0%, #c471fb 0%, rgba(196, 113, 251, 0) 100%)',
  'radial-gradient(40% 40% at 88% 48%, #bfe7ff 0%, rgba(191, 231, 255, 0) 100%)',
  'radial-gradient(70% 36% at 22% 100%, #8b6cf4 0%, rgba(139, 108, 244, 0) 100%)',
  'radial-gradient(40% 30% at 100% 100%, #d5d9ff 0%, rgba(213, 217, 255, 0) 100%)',
  '#cdd7ff',
].join(', ')

export function AuthHeroPanel() {
  return (
    <div
      className="relative hidden overflow-hidden rounded-[26px] p-9 text-white md:flex md:flex-col md:justify-between"
      style={{ background }}
    >
      <Asterisk className="size-11" />
      <div className="pb-1">
        <p className="text-[15px]">You can easily</p>
        <p className="mt-4 max-w-[19rem] text-[28px] font-semibold leading-[1.18] tracking-tight">
          Get access your personal hub for clarity and productivity
        </p>
      </div>
    </div>
  )
}
