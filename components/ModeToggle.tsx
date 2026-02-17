import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useStore } from '../store';
import { UserRole } from '../types';
import { ADMIN_PRIVILEGED_ROLE_VALUES } from '../constants/roles';

const ADMIN_PORTAL_ROLES = new Set<UserRole>(
  ADMIN_PRIVILEGED_ROLE_VALUES as readonly UserRole[]
);

const ModeToggle: React.FC = () => {
  const { user } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Only show toggle for admin users
  const isAdminUser = ADMIN_PORTAL_ROLES.has(user.role as UserRole);
  if (!isAdminUser) return null;

  const currentMode = searchParams.get('mode') || 'sales';
  const isAdminMode = currentMode === 'admin';

  const handleToggle = () => {
    const newMode = isAdminMode ? 'sales' : 'admin';
    setSearchParams({ mode: newMode });
    // Reload to apply mode change with redirection logic
    window.location.search = `?mode=${newMode}`;
  };

  return (
    <button
      onClick={handleToggle}
      aria-label={isAdminMode ? 'Switch to Sales Mode' : 'Switch to Admin Mode'}
      title={isAdminMode ? 'Switch to Sales Mode' : 'Switch to Admin Mode'}
      className="p-3 rounded-xl flex items-center justify-center gap-2 transition-all duration-300 text-glass-muted hover:bg-glass-300 hover:text-strong group relative"
    >
      {isAdminMode ? (
        <>
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2m0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8m3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5m-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11m3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z"/>
          </svg>
          <span className="text-xs font-semibold hidden sm:inline">Admin</span>
        </>
      ) : (
        <>
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
            <circle cx="12" cy="7" r="4"/>
          </svg>
          <span className="text-xs font-semibold hidden sm:inline">Sales</span>
        </>
      )}

      {/* Tooltip */}
      <div 
        className={`
          absolute -bottom-8 px-2 py-1 rounded text-xs font-medium
          bg-glass-200 text-strong border border-border-glass
          opacity-0 group-hover:opacity-100 pointer-events-none
          transition-opacity duration-200 whitespace-nowrap
          shadow-lg shadow-black/10
        `}
      >
        {isAdminMode ? 'Sales Mode' : 'Admin Mode'}
      </div>
    </button>
  );
};

export default ModeToggle;
