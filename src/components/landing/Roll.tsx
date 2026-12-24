/** A label that rolls over when its link or button is hovered. The second copy is drawn by the style sheet, so the text is only there once. */
export const Roll = ({ children }: { children: string }) => <span className="ld-roll" data-label={children}><span>{children}</span></span>
