import type { ReactNode } from 'react'

// Every page's first block. One type scale for the whole dashboard: the title is
// large enough to anchor the screen, the description is the only paragraph at
// reading size, and the actions sit on the same baseline as the title's last
// line. `eyebrow` is for the rare page that needs a section label above it.
export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
  divider = true,
}: {
  title: string
  description?: string
  actions?: ReactNode
  eyebrow?: string
  divider?: boolean
}) {
  return (
    <div className={`mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 ${divider ? 'border-b border-border/70 pb-6' : ''}`}>
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1.5 text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">{eyebrow}</p>
        )}
        <h1 className="text-[26px] leading-[1.15] font-semibold tracking-[-0.022em] text-balance">{title}</h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p>
        )}
      </div>
      {actions && <div className="flex max-w-full flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  )
}
