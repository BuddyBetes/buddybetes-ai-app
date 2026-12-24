import React from 'react';
import { Skeleton } from '@/components/ui/skeleton';

const LogsLoadingState: React.FC = () => (
  <div role="status">
    <span className="sr-only">Loading your logs</span>
    <Skeleton className="mb-3 ml-1 h-5 w-24 bg-gray-200" />
    <div className="divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white">
      {[0, 1, 2, 3].map((row) => (
        <div key={row} className="flex gap-3 px-4 py-4">
          <Skeleton className="h-4 w-14 bg-gray-200" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-6 w-32 bg-gray-200" />
            <Skeleton className="h-4 w-48 max-w-full bg-gray-200" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

export default LogsLoadingState;
