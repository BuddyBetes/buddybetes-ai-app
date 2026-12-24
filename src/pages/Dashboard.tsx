import React from 'react';
import Layout from '../components/Layout';
import PageTitle from '@/components/PageTitle';
import { useLogContext } from '../context/LogContext';
import { useGlucoseInsights } from '@/hooks/useGlucoseInsights';
import DashboardStats from '@/components/dashboard/DashboardStats';
import GlucoseChartSection from '@/components/dashboard/GlucoseChartSection';
import InsightsSection from '@/components/dashboard/InsightsSection';
import PaywallWrapper from '@/components/paywall/PaywallWrapper';
import AnnouncementsCarousel from '@/components/dashboard/AnnouncementsCarousel';

const Dashboard = () => {
  const { getGlucoseLogsOnly, getLogsForToday, logs, isLoading: logsLoading } = useLogContext();
  const { insights, isLoading, hasError, refreshInsights } = useGlucoseInsights();
  const glucoseLogs = getGlucoseLogsOnly(logs.length);

  return (
    <Layout>
      <div className="mx-auto max-w-2xl space-y-5 pb-28 pt-4">
        <PageTitle>Dashboard</PageTitle>

        <DashboardStats logs={logs} isLoading={logsLoading} logsToday={getLogsForToday().length} />

        {glucoseLogs.length > 0 && <GlucoseChartSection glucoseLogs={glucoseLogs} />}

        <PaywallWrapper
          feature="ai_insights"
          title="AI-Powered Insights"
          description="Get personalized diabetes insights powered by AI"
        >
          <InsightsSection
            insights={insights}
            hasReadings={glucoseLogs.length > 0}
            isLoading={isLoading || logsLoading}
            hasError={hasError}
            onRefresh={refreshInsights}
          />
        </PaywallWrapper>

        <AnnouncementsCarousel />
      </div>
    </Layout>
  );
};

export default Dashboard;
