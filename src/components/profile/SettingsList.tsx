import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

/** A titled group of rows, used on Profile, Settings and Privacy. */
export const SettingsList: React.FC<{
  title?: string;
  action?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, action, footer, children }) => (
  <section>
    {(title || action) && (
      <div className="mb-1.5 flex min-h-11 items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
        {action}
      </div>
    )}
    <div className="divide-y divide-gray-200 overflow-hidden rounded-xl border border-gray-200 bg-white">{children}</div>
    {footer && <p className="mt-2 text-sm text-gray-600">{footer}</p>}
  </section>
);

export const rowClass = 'flex min-h-[52px] w-full items-center justify-between gap-4 px-4 py-3 text-left text-base text-gray-900';

export const SettingsLink: React.FC<{ to: string; children: React.ReactNode }> = ({ to, children }) => (
  <Link to={to} className={`${rowClass} hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring`}>
    {children}
    <ChevronRight className="h-5 w-5 shrink-0 text-gray-500" aria-hidden="true" />
  </Link>
);
