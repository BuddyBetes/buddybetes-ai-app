
import React from 'react';
import { Bell } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useNotifications } from '@/hooks/useNotifications';
import { SheetTrigger } from '@/components/ui/sheet';

interface NotificationIndicatorProps {
  className?: string;
}

const NotificationIndicator: React.FC<NotificationIndicatorProps> = ({ className }) => {
  const { unreadCount, isLoading } = useNotifications();
  
  return (
    <SheetTrigger
      aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
      className={cn('relative flex h-11 w-11 items-center justify-center rounded-full hover:bg-gray-100', className)}
    >
      <Bell className="h-5 w-5" aria-hidden="true" />
      {!isLoading && unreadCount > 0 && (
        <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-700 px-1 text-xs font-bold text-white">
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </SheetTrigger>
  );
};

export default NotificationIndicator;
