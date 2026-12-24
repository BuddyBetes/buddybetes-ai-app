
import React, { useCallback, useEffect, useState } from 'react';
import HealthDataDisplay, { HealthDataType } from './HealthDataDisplay';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const HealthData = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [healthData, setHealthData] = useState<HealthDataType>({
    gender: '',
    birthdate: undefined,
    height: '',
    heightUnit: 'cm',
    weight: '',
    weightUnit: 'kg',
    diabetesType: '',
    glucoseUnit: 'mg/dL'
  });
  const [loading, setLoading] = useState(true);

  const fetchHealthData = useCallback(async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('health_data')
        .select('gender, birthdate, height, height_unit, weight, weight_unit, diabetes_type, glucose_unit')
        .eq('user_id', user.id)
        .maybeSingle(); // Use maybeSingle instead of single to handle multiple rows

      if (error) {
        console.error('Error fetching health data:', error);
        toast({
          title: "Error",
          description: "Could not load your health data. Please try again later.",
          variant: "destructive",
        });
      } else if (data) {
        setHealthData({
          gender: data.gender || '',
          birthdate: data.birthdate ? new Date(data.birthdate) : undefined,
          height: data.height || '',
          heightUnit: data.height_unit || 'cm',
          weight: data.weight || '',
          weightUnit: data.weight_unit || 'kg',
          diabetesType: data.diabetes_type || '',
          // Ensure we have a valid glucose unit
          glucoseUnit: (data.glucose_unit === 'mg/dL' || data.glucose_unit === 'mmol/L') 
            ? data.glucose_unit 
            : 'mg/dL'
        });
      }
    } catch (error) {
      console.error('Error fetching health data:', error);
      toast({
        title: "Error",
        description: "An unexpected error occurred. Please try again later.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  useEffect(() => {
    fetchHealthData();
  }, [fetchHealthData]);

  if (loading) {
    return (
      <div
        role="status"
        aria-label="Loading health data"
        className="h-72 animate-pulse rounded-xl border border-gray-200 bg-white motion-reduce:animate-none"
      />
    );
  }
  
  return <HealthDataDisplay healthData={healthData} onSaved={fetchHealthData} />;
};

export default HealthData;
