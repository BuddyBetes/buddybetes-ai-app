import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, ClipboardList, Mic, UserCircle, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { name: 'Dashboard', path: '/dashboard', icon: Home },
  { name: 'Logs', path: '/logs', icon: ClipboardList },
  { name: 'Assistant', path: '/assistant', icon: Mic },
  { name: 'Profile', path: '/profile', icon: UserCircle },
];

const Navigation: React.FC = () => {
  const { pathname } = useLocation();

  return (
    <>
      <nav
        aria-label="Main"
        className="fixed bottom-0 left-0 right-0 z-50 flex border-t border-gray-200 bg-white px-2 pb-safe-bottom"
      >
        {NAV_ITEMS.map(({ name, path, icon: Icon }) => {
          const isActive = pathname === path;
          return (
            <Link
              key={path}
              to={path}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'flex h-16 flex-1 touch-manipulation select-none flex-col items-center justify-center gap-1 rounded-md text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                isActive ? 'font-semibold text-buddy-600' : 'text-gray-600'
              )}
            >
              <Icon size={22} strokeWidth={isActive ? 2.4 : 2} aria-hidden="true" />
              {name}
            </Link>
          );
        })}
      </nav>

      {(pathname === '/dashboard' || pathname === '/logs') && (
        <Link
          to="/add-log"
          aria-label="Add a log"
          className="fixed bottom-[calc(80px+var(--safe-area-bottom,0px))] right-5 z-40 flex h-14 w-14 touch-manipulation items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <Plus size={24} aria-hidden="true" />
        </Link>
      )}
    </>
  );
};

export default Navigation;
