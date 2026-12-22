interface BootScreenProps {
  leaving?: boolean
}

/** Brand-first loading screen shared by initial boot and lazy route loading. */
export function BootScreen({ leaving = false }: BootScreenProps) {
  return (
    <div
      className={leaving ? 'boot-screen boot-screen--leaving' : 'boot-screen'}
      role="status"
      aria-label="Chargement de SubWatch"
    >
      <div className="boot-screen__logo-stage" aria-hidden="true">
        <img
          className="boot-screen__logo boot-screen__logo--muted"
          src="/banana_logo.png"
          alt=""
          draggable={false}
        />
        <img
          className="boot-screen__logo boot-screen__logo--color"
          src="/banana_logo.png"
          alt=""
          draggable={false}
        />
      </div>
    </div>
  )
}
