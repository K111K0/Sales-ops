import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import { useTranslation } from '../i18n/useTranslation';
import LocationStatus from './LocationStatus';
import SalesJourneyTour, { TourButton } from './SalesJourneyTour';
import ThemeToggle from './ThemeToggle';
import ModeToggle from './ModeToggle';
import NotificationCenter from './NotificationCenter';
import BottomNavigation from './BottomNavigation';
import Sidebar from './Sidebar';
import FloatingActionMenu from './FloatingActionMenu';
import { useTheme } from '../hooks/useTheme';
import InnoCallsDialer from './InnoCallsDialer';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useStore();
  const { t } = useTranslation();
  const { theme } = useTheme();
  const shouldRenderGlobalDialer = location.pathname !== '/innocalls';

  const sidebarRoutes = [
    { name: 'home', path: '/dashboard', label: t('navigation.dashboard', 'Dashboard') },
    { name: 'customers', path: '/customers', label: t('navigation.customers', 'Customers') },
    { name: 'visits', path: '/visits', label: t('navigation.visits', 'Visits') },
    { name: 'chat', path: '/chat', label: t('navigation.chat', 'Chat') },
    { name: 'settings', path: '/settings', label: t('navigation.settings', 'Settings') }
  ];

  const bottomNavigationRoutes = [
    { name: 'home', path: '/dashboard', label: t('navigation.dashboard', 'Dashboard') },
    {
      name: 'customers',
      path: '/customers',
      label: t('navigation.customers', 'Customers'),
      matchPaths: ['/customer', '/checkin'],
    },
    { name: 'ai', path: '/assistant', label: t('dashboard.aiSupport', 'AI Assistant') },
    { name: 'chat', path: '/chat', label: t('navigation.chat', 'Chat') },
    {
      name: 'dialer',
      path: '/innocalls',
      label: t('navigation.calls', 'Dialer'),
      matchPaths: ['/calls', '/innocalls'],
    },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className={`salespro-app theme-${theme} min-h-screen flex flex-col font-sans text-text-glass overflow-x-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900`}>
      {/* Top Header */}
      <header className="sticky top-0 z-50 backdrop-blur-md bg-glass-100 border-b border-border-glass/50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">

          <div className="flex items-center gap-4">
            {user.isAuthenticated && (
              <>
              <TourButton />
              <NotificationCenter />
              <ThemeToggle />
              <ModeToggle />
              <LocationStatus />
              <div className="h-8 w-px bg-gradient-to-b from-transparent via-border-glass to-transparent hidden sm:block"/>
              <div className="flex flex-col items-end sm:flex">
                <span className="text-sm font-semibold text-strong">{user.name}</span>
              </div>
              <button
                onClick={handleLogout}
                aria-label={t('auth.logout', 'Sign Out')}
                className="p-3 rounded-xl flex items-center justify-center transition-all duration-300 text-glass-muted hover:bg-glass-300 hover:text-strong"
                title={t('auth.logout', 'Sign Out')}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                <polyline points="16 17 21 12 16 7"/>
                <line x1="21" y1="12" x2="9" y2="12"/>
                </svg>
              </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full p-4 pb-32 md:pb-8 md:ml-20 overflow-x-hidden">
        <div className="max-w-7xl mx-auto">
          {children}
        </div>
      </main>

      {/* Shared InnoCalls dialer mount for app-wide calling actions */}
      {shouldRenderGlobalDialer ? <InnoCallsDialer /> : null}

      {/* Bottom Navigation (Mobile) */}
      <BottomNavigation 
        routes={bottomNavigationRoutes}
        onNavigate={(path) => navigate(path)}
      />

      {/* Sidebar (Desktop) */}
      <Sidebar 
        routes={sidebarRoutes}
        onNavigate={(path) => navigate(path)}
      />

      {/* Voice Assistant Overlay */}
      <SalesJourneyTour />

      {/* Floating Action Menu */}
      <FloatingActionMenu />
    </div>
  );
};

export default Layout;
