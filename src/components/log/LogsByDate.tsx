import React from 'react';
import { GlucoseLog } from '@/types/logs';
import { formatLogDay } from '@/utils/logDisplay';
import LogItem from './LogItem';

interface LogsByDateProps {
  logs: GlucoseLog[];
  onLogSelect: (log: GlucoseLog) => void;
}

const LogsByDate: React.FC<LogsByDateProps> = ({ logs, onLogSelect }) => (
  <section>
    <h2 className="mb-2 px-1 text-base font-semibold text-gray-900">
      {formatLogDay(logs[0].timestamp)}
    </h2>
    <ul className="divide-y divide-gray-200 overflow-hidden rounded-xl border border-gray-200 bg-white">
      {logs.map((log) => (
        <li key={log.id}>
          <LogItem log={log} onSelect={onLogSelect} />
        </li>
      ))}
    </ul>
  </section>
);

export default LogsByDate;
