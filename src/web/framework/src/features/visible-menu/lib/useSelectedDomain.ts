import { useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation, useNavigate } from 'react-router'
import { containsRoute, type MenuNode } from '@/entities/menu'
import { usePermissions } from '@/entities/permission'
import { usePersistedWrite } from '@/shared/lib'
import {
  NAV_DOMAIN_STORAGE_KEY,
  setSelectedDomain,
  type NavDomainState,
} from '../model/navDomainSlice'
import { findFirstRoute, isDomainMenu, resolveSelectedDomain } from './domains'
import { isMenuNodePermitted, useVisibleMenu } from './useVisibleMenu'

type StateWithNavDomain = { navDomain: NavDomainState }

export interface SelectedDomain {
  /** The permitted domains (depth-0 nodes) - empty when the menu isn't domain-shaped. */
  domains: MenuNode[]
  /** The domain whose pages are shown, or null for a plain (non-domain) menu. */
  domain: MenuNode | null
  /** The pages the navigation shows: the domain's permitted children, or the whole permitted
   * menu when it isn't domain-shaped. */
  pages: MenuNode[]
  /** Switches domain, navigating to its first page unless the current page belongs to it too. */
  selectDomain: (domainId: string) => void
}

/** The domain-level view of the login API's menu - see isDomainMenu for the shape it expects. */
export function useSelectedDomain(): SelectedDomain {
  const visibleMenu = useVisibleMenu()
  const permissions = usePermissions()
  // The plain pathname, not useActiveMenuRoute: this runs under any router (the mobile drawer's
  // and floating nav's own tests use a non-data router), and a page's `menuRoute` override only
  // matters for highlighting within a domain, not for choosing it.
  const { pathname: activeRoute } = useLocation()
  const selectedDomainId = useSelector(
    (state: StateWithNavDomain) => state.navDomain.selectedDomainId,
  )
  const dispatch = useDispatch()
  const navigate = useNavigate()

  usePersistedWrite(NAV_DOMAIN_STORAGE_KEY, selectedDomainId ?? '')

  const domains = useMemo(() => (isDomainMenu(visibleMenu) ? visibleMenu : []), [visibleMenu])
  // Locked domains are shown in the picker but can never be the selected one.
  const openDomains = useMemo(() => domains.filter((candidate) => !candidate.locked), [domains])
  const domain = useMemo(
    () => resolveSelectedDomain(openDomains, selectedDomainId, activeRoute),
    [openDomains, selectedDomainId, activeRoute],
  )
  const pages = useMemo(
    () =>
      domain
        ? (domain.children ?? []).filter((node) => isMenuNodePermitted(node, permissions))
        : visibleMenu,
    [domain, permissions, visibleMenu],
  )

  function selectDomain(domainId: string) {
    const target = openDomains.find((candidate) => candidate.id === domainId)
    if (!target) return
    dispatch(setSelectedDomain(domainId))
    if (containsRoute([target], activeRoute)) return
    const firstRoute = findFirstRoute(
      (target.children ?? []).filter((node) => isMenuNodePermitted(node, permissions)),
    )
    if (firstRoute) void navigate(firstRoute)
  }

  return { domains, domain, pages, selectDomain }
}
