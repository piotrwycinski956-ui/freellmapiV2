import { ChartNoAxesColumn } from 'lucide-react'

// The chart-sized empty state. It keeps the footprint of the chart it replaces
// (so cards do not collapse while a range has no traffic) but says "nothing yet"
// with the same soft tile the other empty states use, instead of a lone line of
// grey text floating in white space.
export function ChartEmpty({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-8">
      <span className="grid size-8 place-items-center rounded-full border border-border/70 bg-muted/50 text-muted-foreground/80">
        <ChartNoAxesColumn className="size-3.5" />
      </span>
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  )
}
