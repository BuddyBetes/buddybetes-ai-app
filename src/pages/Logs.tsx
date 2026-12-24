import React, { useMemo, useState } from 'react';
import Layout from '../components/Layout';
import { useLogContext } from '../context/LogContext';
import LogDetailView from '@/components/log/LogDetailView';
import LogsLoadingState from '@/components/log/LogsLoadingState';
import LogsEmptyState from '@/components/log/LogsEmptyState';
import LogsByDate from '@/components/log/LogsByDate';
import LogFilters from '@/components/log/filters/LogFilters';
import { useLogFilters } from '@/hooks/useLogFilters';
import { groupLogsByDay } from '@/utils/logDisplay';

const Logs = () => {
  const { logs, isLoading } = useLogContext();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const { filters, setFilters, filteredLogs, activeFiltersCount, clearAllFilters, filterPresets } =
    useLogFilters(logs);

  const days = useMemo(() => groupLogsByDay(filteredLogs), [filteredLogs]);

  // Read the log from the list so the details show the new values after an edit
  const selectedLog = logs.find((log) => log.id === selectedId) ?? null;

  // Saving an edit also sets isLoading; only the first load should replace the page
  const isFirstLoad = isLoading && logs.length === 0;

  return (
    <Layout>
      <div className="mx-auto max-w-2xl space-y-6 pb-28 pt-4">
        <LogFilters
          filters={filters}
          onFiltersChange={setFilters}
          activeFiltersCount={activeFiltersCount}
          onClearAll={clearAllFilters}
          totalLogs={logs.length}
          filteredCount={filteredLogs.length}
          filterPresets={filterPresets}
        />

        {isFirstLoad ? (
          <LogsLoadingState />
        ) : days.length > 0 ? (
          days.map((day) => (
            <LogsByDate
              key={day.key}
              logs={day.logs}
              onLogSelect={(log) => {
                setSelectedId(log.id);
                setDetailOpen(true);
              }}
            />
          ))
        ) : (
          <LogsEmptyState onClearFilters={logs.length > 0 ? clearAllFilters : undefined} />
        )}
      </div>

      <LogDetailView
        key={selectedId}
        log={selectedLog}
        isOpen={detailOpen}
        onClose={() => setDetailOpen(false)}
      />
    </Layout>
  );
};

export default Logs;
