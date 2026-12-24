import React from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface InsightsSectionProps {
  insights: string[];
  hasReadings: boolean;
  isLoading: boolean;
  hasError: boolean;
  onRefresh: () => void;
}

const InsightsSection: React.FC<InsightsSectionProps> = ({
  insights,
  hasReadings,
  isLoading,
  hasError,
  onRefresh,
}) => (
  <section aria-labelledby="insights" className="rounded-xl border border-gray-200 bg-white p-4 sm:p-5">
    <div className="flex items-center justify-between">
      <h2 id="insights" className="text-lg font-semibold text-gray-900">
        AI insights
      </h2>
      {hasReadings && !isLoading && (
        <Button
          variant="ghost"
          size="icon"
          aria-label="Refresh insights"
          className="-my-2 -mr-2 h-11 w-11 text-gray-600"
          onClick={onRefresh}
        >
          <RefreshCw aria-hidden="true" />
        </Button>
      )}
    </div>

    {isLoading ? (
      <div role="status" aria-label="Loading insights" className="mt-4 space-y-3">
        {['w-full', 'w-11/12', 'w-2/3'].map((width) => (
          <div key={width} className={`h-4 animate-pulse rounded bg-gray-100 motion-reduce:animate-none ${width}`} />
        ))}
      </div>
    ) : insights.length > 0 ? (
      <>
        <ul className="mt-2 divide-y divide-gray-200">
          {insights.map((insight, index) => (
            <li key={index} className="py-3 text-[15px] leading-6 text-gray-900">
              {insight}
            </li>
          ))}
        </ul>
        <p className="mt-1 text-sm text-gray-600">
          Written by AI from your logs, and it can be wrong. Talk to your care team before changing
          your treatment.
        </p>
      </>
    ) : (
      <p className="mt-2 text-[15px] text-gray-600">
        {!hasReadings
          ? 'Log a glucose reading to get insights.'
          : hasError
            ? 'Insights didn’t load. Use the refresh button to try again.'
            : 'No insights right now.'}
      </p>
    )}
  </section>
);

export default InsightsSection;
