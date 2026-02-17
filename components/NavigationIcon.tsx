import React from 'react';

interface NavigationIconProps {
  name: string;
  active: boolean;
  onClick: () => void | Promise<void>;
  icon?: React.ReactNode;
  label?: string;
  variant?: 'sidebar' | 'bottom';
}

const DEFAULT_ICONS: Record<string, React.ReactNode> = {
  home: (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
      <polyline points="9 22 9 12 15 12 15 22"/>
    </svg>
  ),
  customers: (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
      <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  visits: (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
      <line x1="16" x2="16" y1="2" y2="6"/>
      <line x1="8" x2="8" y1="2" y2="6"/>
      <line x1="3" x2="21" y1="10" y2="10"/>
    </svg>
  ),
  ai: (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2a3 3 0 0 1 3 3v1h1a3 3 0 0 1 3 3v2a3 3 0 0 1-3 3h-1v1a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3v-1H5a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3h1V5a3 3 0 0 1 3-3z"/>
      <path d="M9 10h6"/>
      <path d="M9 14h6"/>
      <path d="M9 18h6"/>
    </svg>
  ),
  chat: (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
    </svg>
  ),
  settings: (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3"/>
      <path d="M12 2v2"/>
      <path d="M12 20v2"/>
      <path d="m4.93 4.93 1.41 1.41"/>
      <path d="m17.66 17.66 1.41 1.41"/>
      <path d="M2 12h2"/>
      <path d="M20 12h2"/>
      <path d="m6.34 17.66-1.41 1.41"/>
      <path d="m19.07 4.93-1.41 1.41"/>
    </svg>
  ),
  dialer: (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.94.38 1.85.7 2.71a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.94.32 1.94.57 2.71.7A2 2 0 0 1 22 16.92z"/>
    </svg>
  ),
  innocalls: (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.94.38 1.85.7 2.71a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.94.32 1.94.57 2.71.7A2 2 0 0 1 22 16.92z"/>
    </svg>
  )
};

type MobilePalette = {
  activeShell: string;
  activeIcon: string;
  glow: string;
};

const MOBILE_PALETTES: Record<string, MobilePalette> = {
  home: {
    activeShell: 'from-sky-500/20 via-blue-500/15 to-indigo-500/20',
    activeIcon: 'from-sky-500 to-blue-600',
    glow: 'shadow-sky-500/35',
  },
  customers: {
    activeShell: 'from-emerald-500/20 via-teal-500/15 to-cyan-500/20',
    activeIcon: 'from-emerald-500 to-teal-600',
    glow: 'shadow-emerald-500/35',
  },
  visits: { // Added palette for 'visits' icon
    activeShell: 'from-purple-500/20 via-indigo-500/15 to-violet-500/20',
    activeIcon: 'from-purple-500 to-indigo-600',
    glow: 'shadow-purple-500/35',
  },
  ai: {
    activeShell: 'from-brand-500/30 via-fuchsia-500/20 to-cyan-500/30',
    activeIcon: 'from-brand-500 to-fuchsia-600',
    glow: 'shadow-fuchsia-500/40',
  },
  chat: {
    activeShell: 'from-amber-500/20 via-orange-500/15 to-rose-500/20',
    activeIcon: 'from-amber-500 to-orange-600',
    glow: 'shadow-amber-500/35',
  },
  dialer: {
    activeShell: 'from-rose-500/20 via-pink-500/15 to-red-500/20',
    activeIcon: 'from-rose-500 to-red-600',
    glow: 'shadow-rose-500/35',
  },
  innocalls: { // Added distinct palette for 'innocalls' icon
    activeShell: 'from-lime-500/20 via-green-500/15 to-emerald-500/20',
    activeIcon: 'from-lime-500 to-green-600',
    glow: 'shadow-lime-500/35',
  },
};

const DEFAULT_MOBILE_PALETTE: MobilePalette = {
  activeShell: 'from-brand-500/20 via-brand-500/10 to-brand-600/20',
  activeIcon: 'from-brand-500 to-brand-600',
  glow: 'shadow-brand-500/35',
};

/**
 * NavigationIcon Component
 * 
 * A reusable icon button for navigation with active state styling.
 * Supports both desktop (sidebar) and mobile (bottom nav) layouts.
 */
const NavigationIcon: React.FC<NavigationIconProps> = ({
  name,
  active,
  onClick,
  icon,
  label,
  variant = 'sidebar',
}) => {
  const displayIcon = icon || DEFAULT_ICONS[name];
  const palette = MOBILE_PALETTES[name] || DEFAULT_MOBILE_PALETTE;
  const isAiAction = name === 'ai';

  if (variant === 'bottom') {
    return (
      <button
        type="button"
        onClick={onClick}
        className={[
          'group relative flex flex-col items-center justify-center rounded-2xl px-2 pb-2 pt-1.5 transition-all duration-300',
          'min-w-[3.8rem]',
          isAiAction ? '-mt-5' : '',
          active ? '-translate-y-0.5' : '',
        ].join(' ')}
        title={label}
        aria-label={label}
      >
        <span
          className={[
            'pointer-events-none absolute inset-0 rounded-2xl border transition-all duration-300',
            active
              ? `border-white/70 bg-gradient-to-b ${palette.activeShell}`
              : 'border-transparent group-hover:border-white/50 group-hover:bg-white/40',
          ].join(' ')}
          aria-hidden="true"
        />
        <span
          className={[
            'relative flex items-center justify-center border transition-all duration-300',
            'text-slate-500',
            isAiAction ? 'h-12 w-12 rounded-2xl' : 'h-10 w-10 rounded-xl',
            active
              ? `bg-gradient-to-br ${palette.activeIcon} border-white/30 text-white shadow-lg ${palette.glow}`
              : 'border-white/60 bg-white/65 group-hover:border-white group-hover:bg-white group-hover:text-slate-700',
          ].join(' ')}
        >
          <span className="h-5 w-5 [&>svg]:h-5 [&>svg]:w-5">{displayIcon}</span>
        </span>
        <span
          className={[
            'relative mt-1 max-w-[4.75rem] truncate text-center text-[11px] font-semibold leading-none transition-colors duration-300',
            active ? 'text-strong' : 'text-glass-muted group-hover:text-slate-700',
          ].join(' ')}
        >
          {label}
        </span>
        <span
          className={[
            'pointer-events-none absolute -bottom-0.5 h-1 rounded-full transition-all duration-300',
            isAiAction ? 'w-8' : 'w-6',
            active ? 'bg-slate-700/80' : 'bg-transparent group-hover:bg-slate-400/50',
          ].join(' ')}
          aria-hidden="true"
        />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`
        relative flex items-center justify-center transition-all duration-300
        rounded-lg p-2 group min-w-fit
        ${active
          ? 'bg-brand-500 text-on-accent shadow-lg shadow-brand-500/40'
          : 'text-glass-muted hover:bg-glass-300 hover:text-strong'
        }
      `}
      title={label}
      aria-label={label}
      role="menuitem"
    >
      {displayIcon}
      {/* Subtle background animation on hover when inactive */}
      {!active && (
        <span className="absolute inset-0 rounded-xl bg-gradient-to-b from-brand-500/0 to-brand-500/0 group-hover:from-brand-500/5 group-hover:to-brand-500/10 transition-all duration-300" />
      )}
    </button>
  );
};

export default NavigationIcon;
