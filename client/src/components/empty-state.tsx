import type { ComponentType, ReactNode } from 'react'
import { cn } from '@/lib/utils'

// The dashboard's one empty-state idiom: dashed card, an icon on a soft tile, a
// title, and ideally an action that tells the user what to do next (an empty
// state without a next step is a dead end).
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ComponentType<{ className?: string }>
  title: string
  description?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('rounded-3xl border border-dashed border-border/80 bg-card/50 px-6 py-10 text-center', className)}>
      {Icon && (
        <span className="mx-auto mb-3.5 grid size-10 place-items-center rounded-2xl bg-muted text-muted-foreground">
          <Icon className="size-5" />
        </span>
      )}
      <p className="text-[15px] font-medium tracking-[-0.01em]">{title}</p>
      {description && (
        <div className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">{description}</div>
      )}
      {action && <div className="mt-5 flex flex-wrap items-center justify-center gap-2">{action}</div>}
    </div>
  )
}
