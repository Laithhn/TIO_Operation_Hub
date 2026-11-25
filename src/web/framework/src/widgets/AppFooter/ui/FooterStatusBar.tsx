import { Activity } from 'lucide-react'
import { Fragment, type ComponentType } from 'react'
import { cn } from '@/shared/lib'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  Divider,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/shared/ui'

/** neutral = all fine; warning / critical colour the cell's icon and value. */
export type FooterStatusTone = 'neutral' | 'warning' | 'critical'

export interface FooterStatusAction {
  readonly id: string
  readonly label: string
  readonly icon?: ComponentType<{ className?: string }>
  readonly onSelect: () => void
  /** Draws a separator above this action (groups the menu like the legacy status bar). */
  readonly separatorBefore?: boolean
}

export interface FooterStatusItem {
  readonly id: string
  readonly icon: ComponentType<{ className?: string }>
  /** The cell's name - its accessible name and its menu's title. */
  readonly label: string
  /** Shown after the icon: a count, `?` while unknown, a key name. */
  readonly value?: string
  readonly tone?: FooterStatusTone
  /** One line on the state ("All 18 services are running") - tooltip and the menu's first line. */
  readonly summary: string
  /** Opened as a menu on click. */
  readonly actions?: readonly FooterStatusAction[]
  /** Run on click when the cell has no menu. */
  readonly onActivate?: () => void
  /** Puts the cell at the footer's end, beside the version (e.g. a keyboard hint). */
  readonly end?: boolean
}

interface FooterStatusBarProps {
  readonly items: readonly FooterStatusItem[]
  /** The collapsed (phone) button's name, e.g. "System status". */
  readonly label: string
}

const TONE: Record<FooterStatusTone, string> = {
  neutral: '',
  warning: 'text-[var(--footer-warning)]',
  critical: 'text-[var(--footer-critical)]',
}

const TONE_RANK: Record<FooterStatusTone, number> = { neutral: 0, warning: 1, critical: 2 }

const CELL =
  'flex h-full shrink-0 cursor-pointer items-center gap-1.5 px-2.5 hover:bg-[var(--footer-cell-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--footer-fg)] data-[state=open]:bg-[var(--footer-cell-hover)]'

function CellContent({ item }: { item: FooterStatusItem }) {
  const Icon = item.icon
  const tone = TONE[item.tone ?? 'neutral']
  return (
    <>
      <Icon className={cn('size-4 shrink-0', tone)} aria-hidden />
      {item.value && <span className={cn('tabular-nums', tone)}>{item.value}</span>}
    </>
  )
}

function ActionItems({ item }: { item: FooterStatusItem }) {
  return (
    <>
      <DropdownMenuLabel>{item.label}</DropdownMenuLabel>
      <p className="max-w-72 px-2 pb-1.5 text-xs text-muted-foreground">{item.summary}</p>
      {item.actions?.map((action) => {
        const Icon = action.icon
        return (
          <Fragment key={action.id}>
            {action.separatorBefore && <DropdownMenuSeparator />}
            <DropdownMenuItem onSelect={action.onSelect}>
              {Icon && <Icon className="size-4" aria-hidden />}
              {action.label}
            </DropdownMenuItem>
          </Fragment>
        )
      })}
    </>
  )
}

/** One cell: a menu when it has actions, else a button. The tooltip repeats what the menu's
 * first line says, so nothing is hover-only (wall screens have no mouse). */
function StatusCell({ item }: { item: FooterStatusItem }) {
  const name = `${item.label}: ${item.summary}`
  const tooltip = <TooltipContent side="top">{item.summary}</TooltipContent>

  if (item.actions?.length) {
    return (
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger className={CELL} aria-label={name}>
              <CellContent item={item} />
            </DropdownMenuTrigger>
          </TooltipTrigger>
          {tooltip}
        </Tooltip>
        <DropdownMenuContent side="top" align="start">
          <ActionItems item={item} />
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" className={CELL} aria-label={name} onClick={item.onActivate}>
          <CellContent item={item} />
        </button>
      </TooltipTrigger>
      {tooltip}
    </Tooltip>
  )
}

/**
 * The footer's status cells (the legacy PSOP status bar): an icon + value per cell, coloured by
 * tone, each opening its menu of actions. From `md` up every cell shows, separated by a hairline;
 * on a phone they collapse into one button - tinted by the worst tone, counting the cells that need
 * attention - whose menu lists every cell (collapse, don't squash).
 */
export function FooterStatusBar({ items, label }: FooterStatusBarProps) {
  const worst = items.reduce<FooterStatusTone>(
    (acc, item) => (TONE_RANK[item.tone ?? 'neutral'] > TONE_RANK[acc] ? item.tone! : acc),
    'neutral',
  )
  const alerts = items.filter((item) => (item.tone ?? 'neutral') !== 'neutral').length

  return (
    <div className="flex h-full min-w-0 flex-1 items-stretch">
      <ul aria-label={label} className="hidden h-full min-w-0 flex-1 items-stretch md:flex">
        {[...items.filter((item) => !item.end), ...items.filter((item) => item.end)].map(
          (item, index, all) => (
            <li
              key={item.id}
              className={cn(
                'flex h-full items-stretch',
                // The first end cell takes the free space before it.
                item.end && !all[index - 1]?.end && 'ms-auto',
              )}
            >
              <Divider
                orientation="vertical"
                className="my-1.5 h-auto bg-[var(--footer-fg-secondary)]"
              />
              <StatusCell item={item} />
            </li>
          ),
        )}
      </ul>
      <div className="flex h-full md:hidden">
        <DropdownMenu>
          <DropdownMenuTrigger className={CELL} aria-label={label}>
            <Activity className={cn('size-4 shrink-0', TONE[worst])} aria-hidden />
            {alerts > 0 && <span className={cn('tabular-nums', TONE[worst])}>{alerts}</span>}
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start">
            <DropdownMenuLabel>{label}</DropdownMenuLabel>
            {items.map((item) => {
              const Icon = item.icon
              const row = (
                <>
                  <Icon className={cn('size-4', TONE[item.tone ?? 'neutral'])} aria-hidden />
                  <span className="flex-1">{item.label}</span>
                  {item.value && <span className="tabular-nums">{item.value}</span>}
                </>
              )
              return item.actions?.length ? (
                <DropdownMenuSub key={item.id}>
                  <DropdownMenuSubTrigger className="gap-2">{row}</DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                    <ActionItems item={item} />
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              ) : (
                <DropdownMenuItem key={item.id} onSelect={item.onActivate}>
                  {row}
                </DropdownMenuItem>
              )
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}
