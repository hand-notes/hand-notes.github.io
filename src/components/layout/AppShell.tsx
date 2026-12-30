import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Compass, Home, Map, Menu, Upload } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuth } from '@/contexts/AuthProvider'
import { recordSiteVisit } from '@/lib/engagement'
import { loadGoogleAnalytics } from '@/lib/googleAnalytics'
import { profilePath } from '@/lib/paths'
import { loadTagManager } from '@/lib/tagManager'
import { cn } from '@/lib/utils'

const navItems = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/explore', label: 'Explore', icon: Compass },
  { to: '/bcs', label: 'BCS', icon: Map },
  { to: '/upload', label: 'Upload', icon: Upload },
]

function isNavActive(to: string, pathname: string) {
  if (to === '/') return pathname === '/'
  if (to === '/explore') return pathname === '/explore' || pathname.startsWith('/notes/')
  return pathname === to || pathname.startsWith(`${to}/`)
}

export function AppShell() {
  const { user, profile, isAdmin, signOut, configured, loading } = useAuth()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const isLibrary = location.pathname === '/explore' || location.pathname.startsWith('/notes/')
  const isBcs = location.pathname === '/bcs' || location.pathname.startsWith('/bcs/')

  useEffect(() => {
    // Wait for the admin check so an admin's first page is not counted.
    if (!configured || loading) return
    void recordSiteVisit(location.pathname).catch(() => undefined)
    loadGoogleAnalytics()
    loadTagManager()
  }, [configured, loading, location.pathname])

  return (
    <div
      className={
        isLibrary
          ? 'flex h-svh flex-col overflow-hidden bg-[radial-gradient(circle_at_top,_oklch(0.97_0.02_85),_var(--background)_42%)]'
          : 'flex min-h-svh flex-col bg-[radial-gradient(circle_at_top,_oklch(0.97_0.02_85),_var(--background)_42%)]'
      }
    >
      <header className="sticky top-0 z-40 shrink-0 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="flex min-w-0 items-center gap-2" aria-label="hand notes home">
            <img
              src="/logo-icon.jpg"
              alt=""
              className="size-9 shrink-0 rounded-lg object-cover ring-1 ring-foreground/10"
            />
            <span className="truncate text-base font-semibold tracking-tight">hand notes</span>
          </Link>

          <nav className="hidden items-center rounded-full border bg-muted/70 p-1 shadow-sm md:flex">
            {navItems.map((item) => {
              const Icon = item.icon
              const active = isNavActive(item.to, location.pathname)
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors',
                    active
                      ? 'bg-background text-foreground shadow-sm ring-1 ring-foreground/10'
                      : 'text-muted-foreground hover:bg-background/70 hover:text-foreground',
                  )}
                >
                  <Icon className="size-3.5" />
                  {item.label}
                </NavLink>
              )
            })}
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="gap-2 px-2">
                    <Avatar size="sm">
                      <AvatarImage src={profile?.avatar_url ?? undefined} alt="" />
                      <AvatarFallback>
                        {(profile?.display_name ?? 'U').slice(0, 1).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="hidden sm:inline">{profile?.display_name ?? 'Account'}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem asChild>
                    <Link to="/me">My contributions</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to={profile ? profilePath(profile) : `/u/${user.id}`}>Public profile</Link>
                  </DropdownMenuItem>
                  {isAdmin ? (
                    <DropdownMenuItem asChild>
                      <Link to="/admin">Admin</Link>
                    </DropdownMenuItem>
                  ) : null}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => void signOut()}>Sign out</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button asChild>
                <Link to="/login">Sign in</Link>
              </Button>
            )}
            <Button
              variant="outline"
              size="icon"
              className="md:hidden"
              onClick={() => setOpen((value) => !value)}
              aria-label="Open menu"
            >
              <Menu />
            </Button>
          </div>
        </div>
        {open ? (
          <div className="border-t px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1 rounded-2xl border bg-muted/50 p-1">
              {navItems.map((item) => {
                const Icon = item.icon
                const active = isNavActive(item.to, location.pathname)
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setOpen(false)}
                    className={cn(
                      'inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium',
                      active
                        ? 'bg-background text-foreground shadow-sm ring-1 ring-foreground/10'
                        : 'text-muted-foreground hover:bg-background/80 hover:text-foreground',
                    )}
                  >
                    <Icon className="size-4" />
                    {item.label}
                  </NavLink>
                )
              })}
            </div>
          </div>
        ) : null}
      </header>

      {!configured ? (
        <div className="border-b bg-amber-50 px-4 py-2 text-center text-sm text-amber-950">
          Supabase is not configured yet. Copy `.env.example` to `.env`, add your project URL and
          anon or publishable key, then restart the preview server.
        </div>
      ) : null}

      <main
        className={
          isLibrary
            ? 'flex min-h-0 w-full flex-1 flex-col overflow-hidden'
            : isBcs
              ? 'mx-auto w-full max-w-7xl flex-1 px-4 py-8'
              : 'mx-auto w-full max-w-6xl flex-1 px-4 py-8'
        }
      >
        <Outlet />
      </main>

      <footer className={isLibrary ? 'hidden' : 'mt-auto border-t'}>
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>handnote is a free library of handwritten study notes.</p>
          <div className="flex gap-4">
            <Link to="/bcs" className="hover:text-foreground">
              BCS
            </Link>
            <Link to="/terms" className="hover:text-foreground">
              Terms
            </Link>
            <Link to="/privacy" className="hover:text-foreground">
              Privacy
            </Link>
            <a href="/sitemap.xml" className="hover:text-foreground">
              Sitemap
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
