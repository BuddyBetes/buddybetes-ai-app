import React from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  eachDayOfInterval,
  eachHourOfInterval,
  eachMonthOfInterval,
  format,
  subDays,
  subHours,
  subMonths,
} from 'date-fns';
import { useGlucoseUnit } from '@/context/GlucoseUnitContext';
import { GlucoseLog } from '@/types/logs';
import {
  GLUCOSE_CATEGORY_LABELS,
  GLUCOSE_HIGH,
  GLUCOSE_LOW,
  formatLogDay,
  formatLogTime,
  getGlucoseCategory,
  toDisplayGlucose,
} from '@/utils/logDisplay';

export type TimeRange = '24h' | '7d' | '30d' | '3m' | '6m';

export const TIME_RANGE_LABELS: Record<TimeRange, string> = {
  '24h': '24 hours',
  '7d': '7 days',
  '30d': '30 days',
  '3m': '3 months',
  '6m': '6 months',
};

const LINE_COLOR = '#208687'; // buddy-500
const BAND_COLOR = '#e6f7f7'; // buddy-50
const AXIS_TEXT = { fontSize: 13, fill: '#4b5563' };
/** Past this many readings the points run together, so only the line is drawn. */
const MAX_POINTS = 60;

const getAxis = (range: TimeRange, now: Date) => {
  switch (range) {
    case '24h': {
      const start = subHours(now, 24);
      return {
        start,
        ticks: eachHourOfInterval({ start, end: now }).filter((d) => d >= start && d.getHours() % 6 === 0),
        label: 'h a',
      };
    }
    case '7d': {
      const start = subDays(now, 7);
      return { start, ticks: eachDayOfInterval({ start, end: now }).filter((d) => d >= start), label: 'EEE' };
    }
    case '30d': {
      const start = subDays(now, 30);
      return {
        start,
        ticks: eachDayOfInterval({ start, end: now }).filter((d) => d >= start && d.getDay() === 1),
        label: 'MMM d',
      };
    }
    default: {
      const start = subMonths(now, range === '3m' ? 3 : 6);
      return { start, ticks: eachMonthOfInterval({ start, end: now }).filter((d) => d >= start), label: 'MMM' };
    }
  }
};

interface Point {
  time: number;
  value: number;
  mgdl: number;
}

const ChartTooltip: React.FC<{ active?: boolean; payload?: { payload: Point }[]; unit: string }> = ({
  active,
  payload,
  unit,
}) => {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  const date = new Date(point.time);

  return (
    <div className="rounded-lg border border-gray-200 bg-white px-3 py-2 shadow-md">
      <p className="text-[15px] font-semibold tabular-nums text-gray-900">
        {point.value} {unit}
        <span className="ml-2 text-sm font-medium text-gray-600">
          {GLUCOSE_CATEGORY_LABELS[getGlucoseCategory(point.mgdl)]}
        </span>
      </p>
      <p className="text-sm text-gray-600">
        {formatLogDay(date)}, {formatLogTime(date)}
      </p>
    </div>
  );
};

interface GlucoseChartProps {
  /** Glucose readings in any order. */
  data: GlucoseLog[];
  timeRange: TimeRange;
}

const GlucoseChart: React.FC<GlucoseChartProps> = ({ data, timeRange }) => {
  const { glucoseUnit } = useGlucoseUnit();
  const now = new Date();
  const { start, ticks, label } = getAxis(timeRange, now);

  const points: Point[] = data
    .filter((log) => log.glucoseLevel !== undefined && log.timestamp >= start && log.timestamp <= now)
    .map((log) => ({
      time: log.timestamp.getTime(),
      value: Number(toDisplayGlucose(log.glucoseLevel!, glucoseUnit)),
      mgdl: log.glucoseLevel!,
    }))
    .sort((a, b) => a.time - b.time);

  if (points.length === 0) {
    return (
      <p className="flex h-56 items-center justify-center text-[15px] text-gray-600">
        No glucose readings in the last {TIME_RANGE_LABELS[timeRange]}.
      </p>
    );
  }

  const values = points.map((point) => point.value);
  const lowest = Math.min(...values);
  const highest = Math.max(...values);
  const inRange = points.filter((point) => getGlucoseCategory(point.mgdl) === 'normal').length;

  const step = glucoseUnit === 'mmol/L' ? 3 : 50;
  const bottom = Math.min(step, Math.floor((lowest - 1) / step) * step);
  const top = Math.max(step * 4, Math.ceil((highest + 1) / step) * step);
  const yTicks: number[] = [];
  for (let tick = Math.max(0, bottom); tick <= top; tick += step) yTicks.push(tick);

  const low = Number(toDisplayGlucose(GLUCOSE_LOW, glucoseUnit));
  const high = Number(toDisplayGlucose(GLUCOSE_HIGH, glucoseUnit));

  const summary = `${inRange} of ${points.length} ${points.length === 1 ? 'reading' : 'readings'} in range. Lowest ${lowest}, highest ${highest} ${glucoseUnit}.`;

  return (
    <figure>
      <div
        role="img"
        aria-label={`Glucose over the last ${TIME_RANGE_LABELS[timeRange]}. ${summary}`}
        className="-ml-1 h-56 sm:h-64"
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <ReferenceArea y1={low} y2={high} fill={BAND_COLOR} fillOpacity={1} strokeWidth={0} />
            <CartesianGrid vertical={false} stroke="#e5e7eb" />
            <XAxis
              dataKey="time"
              type="number"
              scale="time"
              domain={[start.getTime(), now.getTime()]}
              ticks={ticks.map((tick) => tick.getTime())}
              tickFormatter={(time: number) => format(time, label)}
              tick={AXIS_TEXT}
              tickLine={false}
              axisLine={{ stroke: '#d1d5db' }}
              tickMargin={8}
              interval="equidistantPreserveStart"
              minTickGap={6}
            />
            <YAxis
              domain={[yTicks[0], top]}
              ticks={yTicks}
              tick={AXIS_TEXT}
              tickLine={false}
              axisLine={false}
              width={36}
            />
            <Tooltip
              content={<ChartTooltip unit={glucoseUnit} />}
              cursor={{ stroke: '#9ca3af', strokeWidth: 1 }}
              isAnimationActive={false}
            />
            <Line
              dataKey="value"
              type="linear"
              stroke={LINE_COLOR}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
              dot={
                points.length <= MAX_POINTS
                  ? { r: 4.5, fill: LINE_COLOR, stroke: '#ffffff', strokeWidth: 2 }
                  : false
              }
              activeDot={{ r: 6, fill: LINE_COLOR, stroke: '#ffffff', strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="mt-3 space-y-1 text-[15px] text-gray-600">
        <p className="text-gray-900">{summary}</p>
        <p className="flex items-center gap-2 text-sm">
          <span aria-hidden="true" className="h-3 w-5 shrink-0 rounded-sm border border-buddy-200 bg-buddy-50" />
          In range is {low} to {high} {glucoseUnit}
        </p>
      </figcaption>
    </figure>
  );
};

export default GlucoseChart;
