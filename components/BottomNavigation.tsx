import React from 'react';
import { useLocation } from 'react-router-dom';
import NavigationIcon from './NavigationIcon';
import VoiceAssistant from './VoiceAssistant';

const INNOCALLS_PENDING_OPEN_KEY = 'innocalls:pending-open';

interface BottomNavigationRoute {
  name: string;
  path: string;
  label: string;
  icon?: React.ReactNode;
  matchPaths?: string[];
}

interface BottomNavigationProps {
  routes: BottomNavigationRoute[];
  onNavigate: (path: string) => void;
}

const BottomNavigation: React.FC<BottomNavigationProps> = ({ routes, onNavigate }) => {
  const location = useLocation();
  const visibleRoutes = routes.slice(0, 5);
  const isActiveRoute = (route: BottomNavigationRoute): boolean => {
    const matchPaths = route.matchPaths || [];
    if (location.pathname === route.path) return true;
    return matchPaths.some((prefix) => location.pathname.startsWith(prefix));
  };

  const handleDialerClick = () => {
    const api = window.InnoCallsDialerAPI;
    if (api && typeof api.toggleWebrtc === 'function') {
      try {
        api.toggleWebrtc();
        return;
      } catch {
        // Fall through to pending open flag.
      }
    }

    try {
      window.sessionStorage.setItem(INNOCALLS_PENDING_OPEN_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  return (
    <>
      <nav
        className="md:hidden fixed inset-x-0 bottom-0 z-50 px-3"
        style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
        role="navigation"
        aria-label="Mobile navigation"
      >
        <div className="relative mx-auto w-full max-w-lg">
          <div className="pointer-events-none absolute inset-x-12 -top-10 h-16 bg-gradient-to-t from-brand-500/25 via-cyan-400/20 to-transparent blur-2xl" />
          <div className="relative overflow-visible rounded-[2rem] border border-border-glass bg-glass-100/85 shadow-2xl shadow-black/15 backdrop-blur-2xl transition-all duration-300">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/90" />
            <div className="pointer-events-none absolute -top-12 left-1/2 h-24 w-52 -translate-x-1/2 rounded-full bg-gradient-to-r from-cyan-400/25 via-brand-500/20 to-emerald-400/25 blur-2xl" />
            <div className="pointer-events-none absolute inset-x-6 bottom-1 h-4 rounded-full bg-slate-900/15 blur-xl" />

            <div className="relative grid h-20 grid-cols-5 items-end gap-1 px-1.5 pb-2 pt-3">
              {visibleRoutes.map((route) => {
                if (route.name === 'ai') {
                  return (
                    <div key={route.name} className="flex items-end justify-center">
                      <div className="flex flex-col items-center justify-center -mt-8">
                        <div className="relative">
                          <div className="pointer-events-none absolute -inset-3 rounded-[2rem] bg-brand-500/15 blur-2xl" />
                          <VoiceAssistant variant="nav" className="rounded-full" />
                        </div>
                        <span className="mt-1 max-w-[4.75rem] truncate text-center text-[11px] font-semibold text-strong">
                          {route.label}
                        </span>
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={route.name} className="flex items-end justify-center">
                    <NavigationIcon
                      name={route.name}
                      label={route.label}
                      active={isActiveRoute(route)}
                      onClick={route.name === 'dialer' ? handleDialerClick : () => onNavigate(route.path)}
                      icon={route.icon}
                      variant="bottom"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </nav>

      <div
        className="md:hidden fixed inset-x-0 bottom-0 pointer-events-none z-30"
        style={{ paddingBottom: 'max(0px, env(safe-area-inset-bottom))' }}
      />
    </>
  );
};

export default BottomNavigation;
