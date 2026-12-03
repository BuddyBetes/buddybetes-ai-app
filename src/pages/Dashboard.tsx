
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useLogContext } from '../context/LogContext';
import AppHeader from '@/components/AppHeader';
import { useGlucoseInsights } from '@/hooks/useGlucoseInsights';
import { useSubscription } from '@/context/SubscriptionContext';
import { useGlucoseUnit } from '@/context/GlucoseUnitContext';
import { convertGlucoseValue } from '@/utils/glucoseUtils';
import DashboardStats from '@/components/dashboard/DashboardStats';
import GlucoseChartSection from '@/components/dashboard/GlucoseChartSection';
import InsightsSection from '@/components/dashboard/InsightsSection';
import PaywallWrapper from '@/components/paywall/PaywallWrapper';
import AnnouncementsCarousel from '@/components/dashboard/AnnouncementsCarousel';
import { subscriptionsEnabled } from '@/lib/platformFeatures';

const Dashboard = () => {
  const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d' | '3m' | '6m'>('7d');
  const { getGlucoseLogsOnly, getLogsForToday, getAverageGlucose, logs } = useLogContext();
  const { glucoseUnit } = useGlucoseUnit();
  
  // Get more data for longer time ranges
  const dataCount = timeRange === '6m' ? 180 : timeRange === '3m' ? 90 : 30;
  const glucoseLogs = getGlucoseLogsOnly(dataCount);
  
  const { hasFeatureAccess, isLoading: subscriptionLoading } = useSubscription();
  const canSeeInsights = !subscriptionLoading && hasFeatureAccess('ai_insights');
  const { insights, stats, isLoading, refreshInsights, consentRequired } = useGlucoseInsights(timeRange, {
    enabled: canSeeInsights,
  });
  const navigate = useNavigate();

  const lastReading = glucoseLogs[0]?.glucoseLevel || 0;
  const displayLastReading = lastReading > 0 ? 
    (glucoseUnit === 'mg/dL' ? 
      lastReading : 
      convertGlucoseValue(lastReading, 'mg/dL', 'mmol/L')
    ) : 0;
  
  const isInRange = lastReading >= 70 && lastReading <= 180;
  
  const logsToday = getLogsForToday().length;
  
  const averageGlucose = stats?.average || getAverageGlucose();
  const displayAverage = glucoseUnit === 'mg/dL' ? 
    averageGlucose : 
    convertGlucoseValue(averageGlucose, 'mg/dL', 'mmol/L');
  
  const lastFoodEntry = [...logs].sort((a, b) => 
    new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  ).find(log => log.food && log.food.trim().length > 0);

  return (
    <Layout>
      <AppHeader />
      <div className="space-y-5 pb-20 pt-6">
        <DashboardStats
          lastFoodEntry={lastFoodEntry}
          lastReading={lastReading}
          displayLastReading={displayLastReading}
          isInRange={isInRange}
          glucoseLogs={glucoseLogs}
          displayAverage={displayAverage}
          logsToday={logsToday}
        />

        <AnnouncementsCarousel />

        <GlucoseChartSection glucoseLogs={glucoseLogs} />

        {subscriptionsEnabled() ? (
          <PaywallWrapper
            feature="ai_insights"
            title="AI-Powered Insights"
            description="Get personalized diabetes insights powered by AI"
          >
            <InsightsSection
              allInsights={insights}
              isLoading={isLoading}
              refreshInsights={refreshInsights}
              consentRequired={consentRequired}
            />
          </PaywallWrapper>
        ) : (
          // iOS: no paywall teaser. Accounts that already have insights
          // (from a web subscription) still see them; others see nothing.
          canSeeInsights && (
            <InsightsSection
              allInsights={insights}
              isLoading={isLoading}
              refreshInsights={refreshInsights}
              consentRequired={consentRequired}
            />
          )
        )}
      </div>
    </Layout>
  );
};

export default Dashboard;
