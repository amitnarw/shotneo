/**
 * Real-path routing (React Router v7, library mode).
 *
 * One route table drives both the browser router (main.tsx -> App.tsx) and
 * the build-time prerender (scripts/prerender.mjs via src/ssr.tsx), so the
 * static HTML crawlers get is the same tree users hydrate into.
 *
 * Routes: `/` landing, `/build` the studio (lazy: canvas + ZIP code only
 * loads for people who open the builder), `/validate` the standalone
 * checker, and the legal pages. Unknown paths redirect to `/`.
 */

import { Suspense, lazy, useEffect, useState, type ReactElement } from "react";
import {
  Link,
  Navigate,
  NavLink,
  Outlet,
  StaticRouterProvider,
  createBrowserRouter,
  createStaticHandler,
  createStaticRouter,
  useLocation,
  type RouteObject,
} from "react-router";
import { Moon, Sun } from "lucide-react";
import { THEME_KEY } from "./app/LandingScreen";
import LandingScreen from "./app/LandingScreen";
import ValidatorScreen from "./app/ValidatorScreen";
import { DeviceFramesPage, PrivacyPage, TermsPage } from "./app/LegalPages";
import AdSlot, { SponsorSlot } from "./app/components/AdSlot";
import HeroContendersPreview from "./app/components/HeroContendersPreview";
import { SPONSOR, adsEnabled } from "./app/ads";

const SetBuilder = lazy(() => import("./app/SetBuilder"));

/** Theme switch shared by the builder header and the small mastheads. The
 *  landing page carries its own copy in its nav; both write the same storage
 *  key and the same data-theme attribute the pre-paint script in index.html
 *  reads. */
function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    if (typeof document === "undefined" || typeof window === "undefined") return "light";
    const attr = document.documentElement.getAttribute("data-theme");
    if (attr === "dark" || attr === "light") return attr;
    try {
      const saved = window.localStorage.getItem(THEME_KEY);
      if (saved === "dark" || saved === "light") return saved;
    } catch {
      /* storage blocked: follow the OS below */
    }
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });

  function flip() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      /* theme lasts for this tab only */
    }
  }

  return (
    <button
      type="button"
      className="theme-toggle inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold"
      aria-pressed={theme === "dark"}
      aria-label="Dark theme"
      onClick={flip}
    >
      {theme === "dark" ? (
        <Sun size={16} aria-hidden="true" />
      ) : (
        <Moon size={16} aria-hidden="true" />
      )}
      <span className="toggle-label">Dark theme</span>
    </button>
  );
}

const MASTHEAD_NAV_LINK =
  "inline-flex min-h-11 items-center rounded-lg border border-transparent px-3.5 py-[7px] no-underline";

function MastheadNav() {
  return (
    <nav className="flex gap-1.5">
      <NavLink
        to="/build"
        className={({ isActive }) =>
          `${MASTHEAD_NAV_LINK} ${isActive ? "border border-fg bg-fg text-page" : ""}`
        }
      >
        Make a set
      </NavLink>
      <NavLink
        to="/validate"
        className={({ isActive }) =>
          `${MASTHEAD_NAV_LINK} ${isActive ? "border border-fg bg-fg text-page" : ""}`
        }
      >
        Check sizes
      </NavLink>
    </nav>
  );
}

/** Scroll to the top on route change. Hash-only changes (in-page anchors on
 *  the landing page) keep the pathname, so they never reset the scroll. */
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function RootLayout() {
  const { pathname } = useLocation();
  const isBuild = pathname === "/build";
  const isLanding = pathname === "/";
  const isContenders = pathname === "/hero-contenders";
  const isFullBleed = isLanding || isContenders;

  // The skip link moves focus instead of changing the hash: a plain anchor
  // would navigate away from the builder.
  function skipToContent(event: { preventDefault(): void }) {
    event.preventDefault();
    const target = document.getElementById(isBuild ? "studio-stage" : "main");
    target?.focus();
    target?.scrollIntoView();
  }

  return (
    <main
      id="main"
      tabIndex={-1}
      className={
        isBuild
          ? "main-studio max-w-none p-0"
          : isFullBleed
            ? "max-w-none p-0"
            : "mx-auto max-w-[1180px] px-5 pt-10 pb-20"
      }
    >
      <ScrollToTop />
      <a
        className="skip-link absolute -top-12 left-4 z-[60] rounded-b-[10px] bg-fg px-4 py-2.5 font-bold text-page no-underline transition-[top] duration-120 focus-visible:top-0"
        href="#main"
        onClick={skipToContent}
      >
        Skip to content
      </a>
      {isBuild ? (
        // The build route owns the viewport: header / body / action bar. Other
        // routes keep the original document-flow layout.
        <div className="studio grid h-dvh grid-rows-[56px_minmax(0,1fr)] max-[900px]:grid-rows-[auto_minmax(0,1fr)]">
          <header className="masthead studio-header flex min-w-0 flex-nowrap items-center gap-4 border-b border-line px-5 max-[900px]:flex-wrap max-[900px]:gap-x-3 max-[900px]:gap-y-2 max-[900px]:px-3 max-[900px]:py-2 max-[760px]:px-3 max-[760px]:py-2">
            <div className="flex min-w-0 items-baseline gap-3.5">
              <h1 className="m-0 text-[18px] whitespace-nowrap">shotneo</h1>
            </div>
            <div
              id="studio-header-actions"
              className="studio-header-actions ml-auto flex shrink-0 items-center gap-2"
            />
            <ThemeToggle />
            <MastheadNav />
          </header>
          <Outlet />
        </div>
      ) : (
        <>
          {!isFullBleed && (
            <header className="masthead mb-5 flex flex-wrap items-end justify-between gap-5 border-b border-line pb-5">
              <div>
                <h1 className="m-0 mb-1 text-[28px] tracking-[-0.02em]">shotneo</h1>
                <p className="m-0 text-muted">App Store and Google Play screenshots, made in your browser.</p>
              </div>
              <ThemeToggle />
              <MastheadNav />
            </header>
          )}

          <Outlet />
        </>
      )}

      {!isContenders && <SponsorSlot sponsor={SPONSOR} />}
      {!isContenders && <AdSlot enabled={!isBuild && adsEnabled()} />}

      {/* Landing carries its own footer (LandingFooter, inside LandingScreen);
          the full-bleed contender preview is self-contained; every other
          route keeps this small one. */}
      {!isFullBleed && (
        <footer className="text-[13px] text-muted">
          Sizes checked December 2026. Your screenshots stay in this tab and never get uploaded.
          <span className="ml-4 inline-flex gap-3.5">
            <Link to="/privacy" className="inline-flex min-h-11 items-center">Privacy</Link>
            <Link to="/terms" className="inline-flex min-h-11 items-center">Terms</Link>
            <Link to="/legal/device-frames" className="inline-flex min-h-11 items-center">Device frames</Link>
          </span>
        </footer>
      )}
    </main>
  );
}

export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    children: [
      { path: "/", element: <LandingScreen /> },
      {
        path: "/build",
        element: (
          <Suspense fallback={null}>
            <SetBuilder />
          </Suspense>
        ),
      },
      { path: "/hero-contenders", element: <HeroContendersPreview /> },
      { path: "/validate", element: <ValidatorScreen /> },
      { path: "/privacy", element: <PrivacyPage /> },
      { path: "/terms", element: <TermsPage /> },
      { path: "/legal/device-frames", element: <DeviceFramesPage /> },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
];

export function createAppBrowserRouter() {
  return createBrowserRouter(routes);
}

/**
 * Build-time element for one public route, used by the prerender script.
 * The routes have no loaders, so the static handler resolves immediately;
 * the caller runs renderToString on the returned element.
 */
export async function createStaticElement(url: string): Promise<ReactElement> {
  const handler = createStaticHandler(routes);
  const context = await handler.query(new Request(`http://localhost${url}`));
  if (context instanceof Response) {
    throw new Error(`Prerender of ${url} returned a Response (${context.status})`);
  }
  const router = createStaticRouter(routes, context);
  return <StaticRouterProvider router={router} context={context} />;
}
