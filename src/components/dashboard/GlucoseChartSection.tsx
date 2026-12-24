import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import GlucoseChart, { TIME_RANGE_LABELS, TimeRange } from '../GlucoseChart';
import SegmentedControl from '@/components/SegmentedControl';
import { GlucoseLog } from '@/types/logs';

const RANGES = (Object.keys(TIME_RANGE_LABELS) as TimeRange[]).map((value) => ({
  value,
  label: value,
  accessibleLabel: TIME_RANGE_LABELS[value],
}));

const GlucoseChartSection: React.FC<{ glucoseLogs: GlucoseLog[] }> = ({ glucoseLogs }) => {
  const [timeRange, setTimeRange] = useState<TimeRange>('7d');

  return (
    <section aria-labelledby="glucose-trend" className="rounded-xl border border-gray-200 bg-white p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <h2 id="glucose-trend" className="text-lg font-semibold text-gray-900">
          Glucose trend
        </h2>
        <Link
          to="/logs"
          className="-my-2 -mr-2 flex h-11 items-center rounded-md px-2 text-[15px] font-medium text-buddy-600 hover:underline"
        >
          All logs
        </Link>
      </div>
      <SegmentedControl<TimeRange>
        label="Time range"
        className="my-4"
        options={RANGES}
        value={timeRange}
        onChange={setTimeRange}
      />
      <GlucoseChart data={glucoseLogs} timeRange={timeRange} />
    </section>
  );
};

export default GlucoseChartSection;
