import { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { ChevronDown, ChevronsLeft, ChevronsRight, LayoutGrid, Search } from 'lucide-react'
import { isRouteActive, type MenuNode } from '@/entities/menu'
import { usePermissions } from '@/entities/permission'
import { isMenuNodePermitted, useSelectedDomain } from '@/features/visible-menu'
import { claimStorageKey, cn, readPersisted, usePersistedWrite } from '@/shared/lib'
import { Divider, DynamicIcon, type IconName } from '@/shared/ui'
import { useSectionRailTop } from '../model/topSlot'

/** True if `node` is, or holds at any depth, a page whose route contains `pathname`. */
function containsPage(node: MenuNode, pathname: string): boolean {
  if (node.route && isRouteActive(node.route, pathname)) return true
  return (node.children ?? []).some((child) => containsPage(child, pathname))
}

/** The entries the caller may see: a group keeps only its permitted pages and is dropped when
 * none are left; an entry with neither route nor pages stays (it is shown as "Soon"). */
function permittedEntries(nodes: readonly MenuNode[], permissions: string[]): MenuNode[] {
  return nodes.flatMap((node) => {
    if (!isMenuNodePermitted(node, permissions)) return []
    if (!node.children?.length) return [node]
    const children = permittedEntries(node.children, permissions)
    return children.length > 0 ? [{ ...node, children }] : []
  })
}

/** The entries whose name contains `query` - a group whose own name matches keeps all its pages,
 * otherwise only the matching ones. */
function matchingEntries(nodes: readonly MenuNode[], query: string, t: TFunction): MenuNode[] {
  return nodes.flatMap((node) => {
    if (t(node.labelKey).toLocaleLowerCase().includes(query)) return [node]
    const children = node.children ? matchingEntries(node.children, query, t) : []
    return children.length > 0 ? [{ ...node, children }] : []
  })
}

type RailState = 'open' | 'hidden'

/** Whether the user collapsed the rail - one preference for every section, kept across visits. */
const RAIL_STORAGE_KEY = 'vitip-section-rail'
claimStorageKey(RAIL_STORAGE_KEY)

function isRailState(value: string): value is RailState {
  return value === 'open' || value === 'hidden'
}

/** How the rail moves: its width (opening, collapsing, a hover peek) and a group's pages eased
 * over 300ms - none with reduced motion. */
const MOTION = 'duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none'

/** The open rail's width: the compact panel role (theme.css's `--panel-compact`), so it steps with
 * every other side panel - at a fixed w-72 its names and the top slot's text wrapped once the type
 * scale stepped up. */
const RAIL_OPEN = 'w-panel-compact'

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--top-nav-active-indicator)]'

/** One row of the open rail: icon, name, and whatever sits at its end. */
const ROW = cn(
  'relative flex min-h-11 w-full items-center gap-3 px-4 py-2 text-start text-sm transition-colors duration-150',
  FOCUS_RING,
)

/** The current page (or, collapsed, the entry holding it): a tint, an accent bar on the start
 * edge and its icon in the accent colour. */
const ACTIVE_ROW = cn(
  'bg-white/10 font-semibold text-[var(--top-nav-fg)] [&_svg]:text-[var(--top-nav-active-indicator)]',
  'before:absolute before:inset-y-0 before:start-0 before:w-1 before:bg-[var(--top-nav-active-indicator)]',
)
/** Any other entry: its name bright, its icon dimmed (text/secondary) until hovered. */
const IDLE_ROW =
  'text-[var(--top-nav-fg)] hover:bg-white/5 [&_svg]:text-[var(--top-nav-fg-dim)] hover:[&_svg]:text-[var(--top-nav-fg)]'
const SOON_ROW = 'cursor-default text-[var(--top-nav-fg-dim)]'

/** An icon row of the collapsed rail: the full rail width (hover and the current page tint all
 * of it), its icon centred under the search button - as tall as the open rail's {@link ROW}, so
 * each entry stays at the same height when the rail opens or collapses. */
const ICON_CELL = cn(
  'relative flex min-h-11 w-full py-2 shrink-0 items-center justify-center transition-colors duration-150',
  FOCUS_RING,
)

function EntryIcon({ node }: Readonly<{ node: MenuNode }>) {
  return node.icon ? (
    <DynamicIcon name={node.icon as IconName} aria-hidden="true" className="size-5 shrink-0" />
  ) : (
    <LayoutGrid aria-hidden="true" className="size-5 shrink-0" />
  )
}

/** "Soon" for assistive tech only - the row's dimmed name already shows it, and a visible tag
 * pushed long names ("Workflow management") onto two lines. */
function SoonNote() {
  const { t } = useTranslation()
  return <span className="sr-only"> ({t('sectionRail.soon', 'Soon')})</span>
}

interface OpenEntryProps {
  node: MenuNode
  /** 0 for the rail's own entries, 1 for a group's pages (indented, without icons). */
  depth: number
  isGroupOpen: (node: MenuNode) => boolean
  onToggleGroup: (node: MenuNode) => void
}

/** An entry of the open rail: a page link, a group that expands to its pages, a page that is also
 * a group (its name opens the page, the chevron shows or hides its pages), or "Soon". */
function OpenEntry({ node, depth, isGroupOpen, onToggleGroup }: Readonly<OpenEntryProps>) {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const label = t(node.labelKey)
  const indent = depth > 0 && 'ps-12'

  if (node.children?.length) {
    const open = isGroupOpen(node)
    const chevron = (
      <ChevronDown
        aria-hidden="true"
        className={cn(
          'size-4 shrink-0 text-[var(--top-nav-fg-dim)] transition-transform duration-150',
          !open && '-rotate-90 rtl:rotate-90',
        )}
      />
    )
    return (
      <li>
        {node.route ? (
          // two controls on one row, tinted as a whole while the page is the current one
          <div
            className={cn(
              'relative flex w-full items-stretch transition-colors duration-150',
              isRouteActive(node.route, pathname) ? ACTIVE_ROW : IDLE_ROW,
            )}
          >
            <NavLink
              to={node.route}
              className={cn(
                'flex min-h-11 min-w-0 flex-1 items-center gap-3 py-2 ps-4 text-start text-sm',
                FOCUS_RING,
                indent,
              )}
            >
              {depth === 0 && <EntryIcon node={node} />}
              <span className="min-w-0 break-words">{label}</span>
            </NavLink>
            <button
              type="button"
              aria-expanded={open}
              aria-label={t('sectionRail.toggleGroup', 'Show or hide the pages of {{name}}', {
                name: label,
              })}
              onClick={() => onToggleGroup(node)}
              className={cn('flex w-12 shrink-0 items-center justify-center', FOCUS_RING)}
            >
              {chevron}
            </button>
          </div>
        ) : (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => onToggleGroup(node)}
            className={cn(ROW, IDLE_ROW, indent)}
          >
            {depth === 0 && <EntryIcon node={node} />}
            <span className="min-w-0 flex-1 break-words">{label}</span>
            {chevron}
          </button>
        )}
        {/* Always rendered, so its height can ease open and shut (0fr <-> 1fr); out of reach shut. */}
        <div
          className={cn(
            'grid transition-[grid-template-rows,opacity]',
            MOTION,
            open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
          )}
          inert={!open}
          aria-hidden={!open || undefined}
        >
          <ul className="min-h-0 overflow-hidden">
            {node.children.map((child) => (
              <OpenEntry
                key={child.id}
                node={child}
                depth={depth + 1}
                isGroupOpen={isGroupOpen}
                onToggleGroup={onToggleGroup}
              />
            ))}
          </ul>
        </div>
      </li>
    )
  }

  if (!node.route) {
    return (
      <li>
        <span aria-disabled="true" className={cn(ROW, SOON_ROW, indent)}>
          {depth === 0 && <EntryIcon node={node} />}
          <span className="min-w-0 break-words">{label}</span>
          <SoonNote />
        </span>
      </li>
    )
  }

  return (
    <li>
      <NavLink
        to={node.route}
        className={({ isActive }) => cn(ROW, isActive ? ACTIVE_ROW : IDLE_ROW, indent)}
      >
        {depth === 0 && <EntryIcon node={node} />}
        <span className="min-w-0 break-words">{label}</span>
      </NavLink>
    </li>
  )
}

interface CollapsedEntryProps {
  node: MenuNode
  pathname: string
  /** Opens the rail on this group, for a group's icon. */
  onOpenGroup: (node: MenuNode) => void
}

/** An entry of the collapsed rail: its icon alone, named for assistive tech and on hover. */
function CollapsedEntry({ node, pathname, onOpenGroup }: Readonly<CollapsedEntryProps>) {
  const { t } = useTranslation()
  const label = t(node.labelKey)
  const active = containsPage(node, pathname)
  const tone = active ? ACTIVE_ROW : IDLE_ROW

  if (node.children?.length) {
    return (
      <li>
        <button
          type="button"
          aria-label={label}
          title={label}
          onClick={() => onOpenGroup(node)}
          className={cn(ICON_CELL, tone)}
        >
          <EntryIcon node={node} />
        </button>
      </li>
    )
  }

  if (!node.route) {
    const soon = t('sectionRail.soon', 'Soon')
    return (
      <li>
        <span
          role="img"
          aria-label={`${label} (${soon})`}
          title={`${label} (${soon})`}
          className={cn(ICON_CELL, SOON_ROW)}
        >
          <EntryIcon node={node} />
        </span>
      </li>
    )
  }

  return (
    <li>
      <NavLink to={node.route} aria-label={label} title={label} className={cn(ICON_CELL, tone)}>
        <EntryIcon node={node} />
      </NavLink>
    </li>
  )
}

/** The rail's sections that hold the current page start expanded; the user's own clicks win. */
function useGroupToggles(pathname: string) {
  const [toggled, setToggled] = useState<Readonly<Record<string, boolean>>>({})
  const isOpen = (node: MenuNode) => toggled[node.id] ?? containsPage(node, pathname)
  const toggle = (node: MenuNode) => setToggled((prev) => ({ ...prev, [node.id]: !isOpen(node) }))
  const open = (node: MenuNode) => setToggled((prev) => ({ ...prev, [node.id]: true }))
  return { isOpen, toggle, open }
}

/**
 * The sidebar down the screen's start edge, beside the page - shown while the current page
 * belongs to a `submenu: 'sidebar'` header item (e.g. Violation Queue), listing that item's
 * entries: pages, groups that expand to their pages (e.g. Analytics › Data analytics), and
 * entries with neither route nor pages, dimmed ("Soon" for assistive tech). Open, it is a column of
 * icon + name rows under a "Search pages" field that filters them, with "Collapse menu" at its
 * foot; collapsed, a narrow strip of the same icons (a group's icon or the search icon opens the
 * rail again) that a mouse hover opens over the page until the pointer leaves it. The choice is
 * remembered. Renders from the same menu as the top nav, wherever the nav sits (docked
 * or floating). Desktop only: below md the mobile drawer (SideMenu) lists the same pages. The
 * application may put its own content at the top (`sectionRailTop`, see SectionRailTop).
 */
export function SectionRail() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const permissions = usePermissions()
  const { pages } = useSelectedDomain()
  // The application's content above the search (createFrameworkRouter's `sectionRailTop`).
  const top = useSectionRailTop()
  const [state, setState] = useState<RailState>(() =>
    readPersisted(RAIL_STORAGE_KEY, isRailState, 'open'),
  )
  usePersistedWrite(RAIL_STORAGE_KEY, state)
  const [query, setQuery] = useState('')
  // Collapsed, a mouse hover shows the open rail over the page without changing the preference.
  const [peek, setPeek] = useState(false)
  // Just collapsed under the pointer: no peek until the pointer has left the rail once.
  const peekBlocked = useRef(false)
  // Opened from the peek: the rail is already at full width over the page, so it stays there
  // while the page slides over, instead of being clipped back to the strip and growing again.
  const [fromPeek, setFromPeek] = useState(false)
  const collapse = () => {
    setPeek(false)
    setFromPeek(false)
    peekBlocked.current = true
    setState('hidden')
  }
  const expandFromPeek = () => {
    setFromPeek(true)
    setState('open')
  }
  // Set by the collapsed rail's search icon: focus the field once the open rail renders it.
  const focusSearch = useRef(false)
  const searchRef = useRef<HTMLInputElement>(null)
  const groups = useGroupToggles(pathname)

  useEffect(() => {
    if (state !== 'open' || !focusSearch.current) return
    focusSearch.current = false
    searchRef.current?.focus()
  }, [state])

  const section = pages.find((page) => page.submenu === 'sidebar' && containsPage(page, pathname))
  const entries = permittedEntries(section?.children ?? [], permissions)

  if (!section || entries.length === 0) return null

  const sectionLabel = t(section.labelKey)
  const frame =
    'hidden shrink-0 flex-col border-e border-[var(--top-nav-floating-border)] bg-[var(--header-bg)] md:flex'
  const toggleClass = cn(
    'flex h-12 w-full shrink-0 items-center gap-3 text-sm text-[var(--top-nav-fg)] transition-colors duration-150 hover:bg-white/5',
    FOCUS_RING,
  )

  const trimmed = query.trim().toLocaleLowerCase()
  const shown = trimmed ? matchingEntries(entries, trimmed, t) : entries
  // While searching, every group with a match is open so the match shows.
  const isGroupOpen = (node: MenuNode) => !!trimmed || groups.isOpen(node)

  // 288px wide: "Workflow management" fits on one line at the 16px text size.
  // Peeking (hovered while collapsed), its foot keeps the rail open instead of collapsing it.
  const openRail = (className: string, peeking = false) => (
    <div className={className}>
      {top?.(peeking ? 'peek' : 'open')}
      <div className="p-3">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-[var(--top-nav-fg-dim)]"
          />
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label={t('sectionRail.search', 'Search pages')}
            placeholder={t('sectionRail.search', 'Search pages')}
            className={cn(
              'h-10 w-full border border-[var(--top-nav-floating-border)] bg-transparent pe-3 ps-9 text-sm text-[var(--top-nav-fg)] placeholder:text-[var(--top-nav-fg-dim)]',
              'focus-visible:border-[var(--top-nav-active-indicator)] focus-visible:outline-none',
            )}
          />
        </div>
      </div>
      <Divider className="bg-[var(--top-nav-floating-border)]" />
      <nav aria-label={sectionLabel} className="flex min-h-0 flex-1 flex-col overflow-y-auto py-1">
        {shown.length > 0 ? (
          <ul>
            {shown.map((entry) => (
              <OpenEntry
                key={entry.id}
                node={entry}
                depth={0}
                isGroupOpen={isGroupOpen}
                onToggleGroup={groups.toggle}
              />
            ))}
          </ul>
        ) : (
          <p className="px-4 py-3 text-sm text-[var(--top-nav-fg-dim)]">
            {t('sectionRail.noResults', 'No pages found')}
          </p>
        )}
      </nav>
      <Divider className="bg-[var(--top-nav-floating-border)]" />
      <button
        type="button"
        aria-expanded={!peeking}
        onClick={peeking ? expandFromPeek : collapse}
        className={cn(toggleClass, 'px-4')}
      >
        {peeking ? (
          <ChevronsRight
            aria-hidden="true"
            className="size-5 text-[var(--top-nav-fg-dim)] rtl:-scale-x-100"
          />
        ) : (
          <ChevronsLeft
            aria-hidden="true"
            className="size-5 text-[var(--top-nav-fg-dim)] rtl:-scale-x-100"
          />
        )}
        {peeking
          ? t('sectionRail.expand', 'Expand menu')
          : t('sectionRail.collapse', 'Collapse menu')}
      </button>
    </div>
  )

  // One box whose width eases between the open rail (RAIL_OPEN) and the strip (w-20), so the page
  // beside it slides instead of jumping. Open, it clips the rail while it grows (unless the rail
  // came from the peek); collapsed, the hover peek has to reach past it.
  const box = cn(
    'relative z-30 hidden shrink-0 transition-[width] md:flex',
    MOTION,
    state === 'open' ? cn(RAIL_OPEN, !fromPeek && 'overflow-hidden') : 'w-20',
  )

  if (state === 'open') {
    return <div className={box}>{openRail(cn(frame, RAIL_OPEN, 'shrink-0'))}</div>
  }

  return (
    // A mouse only: a tap on a touch screen would open the rail under the finger mid-tap.
    <div
      className={box}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse' && !peekBlocked.current) setPeek(true)
      }}
      onPointerLeave={(event) => {
        // not a leave reported from a control that just unmounted inside it (the open rail's
        // "Collapse menu" button) - the pointer is still over the strip
        if (event.target instanceof Node && !event.target.isConnected) return
        peekBlocked.current = false
        setPeek(false)
      }}
    >
      <div
        // its own key: never the open rail's nodes reused, so a control of the rail that unmounts
        // under the pointer is gone, not turned into one of the strip's
        key="strip"
        className={cn(frame, 'w-20 items-center')}
        // while the open rail lies over it, the strip is out of reach (one nav landmark, not two)
        inert={peek}
        aria-hidden={peek || undefined}
      >
        {top?.('collapsed')}
        <div className="flex w-full justify-center p-3">
          <button
            type="button"
            aria-label={t('sectionRail.search', 'Search pages')}
            title={t('sectionRail.search', 'Search pages')}
            onClick={() => {
              setState('open')
              focusSearch.current = true
            }}
            className={cn(
              // as tall as the open rail's search field (h-10), so the entries below line up
              'flex size-10 items-center justify-center border border-[var(--top-nav-floating-border)] text-[var(--top-nav-fg)] hover:bg-white/5',
              FOCUS_RING,
            )}
          >
            <Search aria-hidden="true" className="size-5" />
          </button>
        </div>
        <Divider className="bg-[var(--top-nav-floating-border)]" />
        <nav
          aria-label={sectionLabel}
          className="flex min-h-0 w-full flex-1 flex-col overflow-y-auto py-1"
        >
          <ul className="flex flex-col items-stretch">
            {entries.map((entry) => (
              <CollapsedEntry
                key={entry.id}
                node={entry}
                pathname={pathname}
                onOpenGroup={(node) => {
                  groups.open(node)
                  setState('open')
                }}
              />
            ))}
          </ul>
        </nav>
        <Divider className="bg-[var(--top-nav-floating-border)]" />
        <button
          type="button"
          aria-expanded={false}
          aria-label={t('sectionRail.expand', 'Expand menu')}
          title={t('sectionRail.expand', 'Expand menu')}
          onClick={() => setState('open')}
          className={cn(toggleClass, 'justify-center')}
        >
          <ChevronsRight aria-hidden="true" className="size-5 rtl:-scale-x-100" />
        </button>
      </div>
      {/* The peek: always rendered, it grows from the strip's width to the open rail's over the
          page and fades in, then shrinks back when the pointer leaves - its rows keep the open
          rail's width throughout, so no name rewraps mid-way. */}
      <div
        className={cn(
          'absolute inset-y-0 start-0 z-30 flex overflow-hidden transition-[width,opacity]',
          MOTION,
          peek ? cn(RAIL_OPEN, 'opacity-100') : 'pointer-events-none w-20 opacity-0',
        )}
        inert={!peek}
        aria-hidden={!peek || undefined}
      >
        {openRail(cn(frame, RAIL_OPEN, 'shrink-0'), true)}
      </div>
    </div>
  )
}
