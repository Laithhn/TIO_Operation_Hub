import { cn } from '@/shared/lib'

export interface SegmentedControlOption {
  value: string
  label: string
}

export interface SegmentedControlProps {
  value: string
  onValueChange: (value: string) => void
  options: readonly SegmentedControlOption[]
  /** Names the whole group for assistive tech, e.g. "Filter by city". */
  'aria-label': string
  className?: string
}

/**
 * A pill-style single-choice control for *filtering* the page you are already on - visually
 * identical to `Tabs`/`TabsList`/`TabsTrigger` (the class strings are copied from them
 * deliberately, so the two never drift apart) but built on plain toggle buttons.
 *
 * Reach for this instead of `Tabs` whenever there are no tab panels. Radix's `Trigger` always
 * emits `aria-controls` pointing at its `Content`'s id, so a `Tabs` with no `TabsContent`
 * anywhere - which is what a filter switch is - leaves every trigger referencing an element that
 * does not exist, a critical `aria-valid-attr-value` accessibility violation. Grouping +
 * `aria-pressed` describes "one of these filters is on" accurately and carries no expectation of
 * arrow-key roving focus the way `role="radiogroup"` would.
 *
 * The group is a real `<fieldset>` rather than a `<div role="group">`: it carries the group role
 * natively, matching this codebase's preference for a semantic element over an ARIA role wherever
 * one exists (see `Skeleton`'s `<output>` for the same idea). Tailwind's preflight already zeroes
 * a fieldset's default margin/padding/border, and `min-w-0` overrides its UA
 * `min-inline-size: min-content`, which would otherwise stop it shrinking inside a flex row.
 *
 * `Tabs` is still the right primitive when there really are panels.
 */
export function SegmentedControl({
  value,
  onValueChange,
  options,
  className,
  'aria-label': ariaLabel,
}: Readonly<SegmentedControlProps>) {
  return (
    <fieldset
      aria-label={ariaLabel}
      className={cn(
        'inline-flex h-10 min-w-0 items-center justify-center rounded-md bg-muted p-1',
        className,
      )}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onValueChange(option.value)}
          className={cn(
            'inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-semibold transition-colors',
            'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            option.value === value && 'bg-background text-foreground shadow-sm',
          )}
        >
          {option.label}
        </button>
      ))}
    </fieldset>
  )
}
