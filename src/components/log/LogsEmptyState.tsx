import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';

interface LogsEmptyStateProps {
  /** Set when logs exist but the filters hide all of them. */
  onClearFilters?: () => void;
}

const LogsEmptyState: React.FC<LogsEmptyStateProps> = ({ onClearFilters }) => {
  const navigate = useNavigate();

  return (
    <div className="rounded-xl border border-gray-200 bg-white px-6 py-12 text-center">
      <h2 className="text-lg font-semibold text-gray-900">
        {onClearFilters ? 'No logs match these filters' : 'No logs yet'}
      </h2>
      <p className="mx-auto mt-1 max-w-xs text-[15px] text-gray-600">
        {onClearFilters
          ? 'Try a longer date range, or clear the filters to see everything.'
          : 'Add a glucose reading, meal, medication or workout and it will show up here.'}
      </p>
      <Button
        className="mt-5 h-11 bg-buddy-500 px-5 text-white hover:bg-buddy-600"
        onClick={onClearFilters ?? (() => navigate('/add-log'))}
      >
        {onClearFilters ? 'Clear filters' : 'Add a log'}
      </Button>
    </div>
  );
};

export default LogsEmptyState;
