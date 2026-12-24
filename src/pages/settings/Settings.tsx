import React from 'react';
import Layout from '../../components/Layout';
import PageTitle from '@/components/PageTitle';
import SegmentedControl from '@/components/SegmentedControl';
import AIPreferences from '@/components/profile/AIPreferences';
import LogReminders from '@/components/profile/LogReminders';
import { SettingsLink, SettingsList, rowClass } from '@/components/profile/SettingsList';
import { useGlucoseUnit } from '@/context/GlucoseUnitContext';
import { useToast } from '@/hooks/use-toast';
import { GlucoseUnit } from '@/types/global';

const UNITS: { value: GlucoseUnit; label: string }[] = [
  { value: 'mg/dL', label: 'mg/dL' },
  { value: 'mmol/L', label: 'mmol/L' },
];

const Settings = () => {
  const { glucoseUnit, setGlucoseUnit } = useGlucoseUnit();
  const { toast } = useToast();

  const handleGlucoseUnitChange = async (unit: GlucoseUnit) => {
    try {
      await setGlucoseUnit(unit);
    } catch (error) {
      console.error('Error updating glucose unit:', error);
      toast({
        title: 'Unit not changed',
        description: 'Please try again.',
        variant: 'destructive',
      });
    }
  };

  return (
    <Layout title="Settings">
      <div className="mx-auto max-w-2xl space-y-6 pb-28 pt-4">
        <PageTitle backTo="/profile">Settings</PageTitle>

        <SettingsList>
          <div className={rowClass}>
            Glucose unit
            <SegmentedControl
              label="Glucose unit"
              className="w-44 shrink-0"
              options={UNITS}
              value={glucoseUnit}
              onChange={handleGlucoseUnitChange}
            />
          </div>
          <AIPreferences />
        </SettingsList>

        <LogReminders />

        <SettingsList>
          <SettingsLink to="/settings/privacy">Privacy &amp; security</SettingsLink>
        </SettingsList>
      </div>
    </Layout>
  );
};

export default Settings;
