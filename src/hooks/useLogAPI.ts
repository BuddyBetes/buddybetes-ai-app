import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { GlucoseLog } from '@/types/logs';
import { useLogUtils } from './useLogUtils';

const newestFirst = (logs: GlucoseLog[]) =>
  [...logs].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

export const useLogAPI = () => {
  const [logs, setLogs] = useState<GlucoseLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();
  const { validateMealContext } = useLogUtils(logs);

  const validateMealContextFn = (mealContext: string | null): 'before' | 'after' | 'fasting' | undefined => {
    if (mealContext === 'before' || mealContext === 'after' || mealContext === 'fasting') {
      return mealContext;
    }
    return undefined;
  };

  const validateGlucoseMeasurementMethod = (method: string | null): 'finger_prick' | 'cgm' | undefined => {
    if (method === 'finger_prick' || method === 'cgm') {
      return method;
    }
    return undefined;
  };

  const fetchLogs = useCallback(async () => {
    if (!user) {
      console.log('No authenticated user found, clearing logs');
      setLogs([]);
      setIsLoading(false);
      return;
    }

    try {
      console.log('Fetching logs for user:', user.id);
      setIsLoading(true);
      const { data, error } = await supabase
        .from('glucose_logs')
        .select('*')
        .eq('user_id', user.id)
        .order('timestamp', { ascending: false });

      if (error) {
        console.error('Error fetching glucose logs:', error);
        toast({
          title: "Error fetching logs",
          description: error.message,
          variant: "destructive",
        });
      } else if (data) {
        console.log('Received logs from Supabase:', data.length);
        const glucoseLogs: GlucoseLog[] = data.map(row => ({
          id: row.id,
          timestamp: new Date(row.timestamp),
          glucoseLevel: row.glucose_level !== null ? row.glucose_level : undefined,
          food: row.food,
          mealContext: validateMealContextFn(row.meal_context),
          glucoseMeasurementMethod: validateGlucoseMeasurementMethod(row.glucose_measurement_method),
          calories: row.calories !== null ? Number(row.calories) : undefined,
          protein: row.protein !== null ? Number(row.protein) : undefined,
          carbs: row.carbs !== null ? Number(row.carbs) : undefined,
          fat: row.fat !== null ? Number(row.fat) : undefined,
          exercise: row.exercise,
          medication: row.medication,
          notes: row.notes
        }));
        setLogs(glucoseLogs);
      }
    } catch (error) {
      console.error('Error fetching logs:', error);
    } finally {
      setIsLoading(false);
    }
  }, [user, toast]);

  /** Resolves to true once the log is saved. */
  const addLog = async (log: Omit<GlucoseLog, 'id'>): Promise<boolean> => {
    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please sign in to add logs",
        variant: "destructive",
      });
      return false;
    }

    try {
      setIsLoading(true);
      
      const logData = {
        user_id: user.id,
        timestamp: log.timestamp.toISOString(),
        glucose_level: log.glucoseLevel,
        meal_context: log.mealContext,
        glucose_measurement_method: log.glucoseMeasurementMethod,
        food: log.food,
        calories: log.calories,
        protein: log.protein,
        carbs: log.carbs,
        fat: log.fat,
        exercise: log.exercise,
        medication: log.medication,
        notes: log.notes
      };

      console.log('Adding new log to Supabase:', logData);
      const { data, error } = await supabase
        .from('glucose_logs')
        .insert(logData)
        .select()
        .single();

      if (error) {
        console.error('Error adding log:', error);
        toast({
          title: "Error adding log",
          description: error.message,
          variant: "destructive",
        });
        return false;
      } else if (data) {
        const newLog: GlucoseLog = {
          id: data.id,
          timestamp: new Date(data.timestamp),
          glucoseLevel: data.glucose_level !== null ? data.glucose_level : undefined,
          food: data.food,
          mealContext: validateMealContextFn(data.meal_context),
          glucoseMeasurementMethod: validateGlucoseMeasurementMethod(data.glucose_measurement_method),
          calories: data.calories !== null ? Number(data.calories) : undefined,
          protein: data.protein !== null ? Number(data.protein) : undefined,
          carbs: data.carbs !== null ? Number(data.carbs) : undefined,
          fat: data.fat !== null ? Number(data.fat) : undefined,
          exercise: data.exercise,
          medication: data.medication,
          notes: data.notes
        };
        
        setLogs(prev => newestFirst([newLog, ...prev]));
        console.log('Log added successfully:', newLog);
        
        toast({ title: "Log added" });
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error adding log:', error);
      toast({
        title: "Error adding log",
        description: "An unexpected error occurred",
        variant: "destructive",
      });
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  /** Resolves to true once the change is saved, so the form knows whether to close. */
  const updateLog = async (log: GlucoseLog): Promise<boolean> => {
    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please sign in to update logs",
        variant: "destructive",
      });
      return false;
    }

    try {
      setIsLoading(true);
      
      // undefined keys are dropped from the request, so send null to clear a field
      const logData = {
        timestamp: log.timestamp.toISOString(),
        glucose_level: log.glucoseLevel ?? null,
        meal_context: log.mealContext ?? null,
        glucose_measurement_method: log.glucoseMeasurementMethod ?? null,
        food: log.food ?? null,
        calories: log.calories ?? null,
        protein: log.protein ?? null,
        carbs: log.carbs ?? null,
        fat: log.fat ?? null,
        exercise: log.exercise ?? null,
        medication: log.medication ?? null,
        notes: log.notes ?? null
      };

      const { data, error } = await supabase
        .from('glucose_logs')
        .update(logData)
        .eq('id', log.id)
        .eq('user_id', user.id)
        .select()
        .single();

      if (error) {
        console.error('Error updating log:', error);
        toast({
          title: "Error updating log",
          description: error.message,
          variant: "destructive",
        });
        return false;
      } else if (data) {
        const updatedLog: GlucoseLog = {
          id: data.id,
          timestamp: new Date(data.timestamp),
          glucoseLevel: data.glucose_level !== null ? data.glucose_level : undefined,
          food: data.food,
          mealContext: validateMealContextFn(data.meal_context),
          glucoseMeasurementMethod: validateGlucoseMeasurementMethod(data.glucose_measurement_method),
          calories: data.calories !== null ? Number(data.calories) : undefined,
          protein: data.protein !== null ? Number(data.protein) : undefined,
          carbs: data.carbs !== null ? Number(data.carbs) : undefined,
          fat: data.fat !== null ? Number(data.fat) : undefined,
          exercise: data.exercise,
          medication: data.medication,
          notes: data.notes
        };
        
        setLogs(prev => newestFirst(prev.map(item => item.id === updatedLog.id ? updatedLog : item)));
        
        toast({ title: "Log updated" });
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error updating log:', error);
      toast({
        title: "Error updating log",
        description: "An unexpected error occurred",
        variant: "destructive",
      });
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const deleteLog = async (logId: string): Promise<void> => {
    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please sign in to delete logs",
        variant: "destructive",
      });
      throw new Error("Authentication required");
    }

    try {
      // Don't set global loading state to avoid UI freezing
      // Only the delete button should show loading state
      
      const { error } = await supabase
        .from('glucose_logs')
        .delete()
        .eq('id', logId)
        .eq('user_id', user.id);

      if (error) {
        console.error('Error deleting log:', error);
        toast({
          title: "Error deleting log",
          description: error.message,
          variant: "destructive",
        });
        throw error;
      } else {
        // Update local state immediately
        setLogs(prev => prev.filter(log => log.id !== logId));
      }
    } catch (error) {
      console.error('Error deleting log:', error);
      toast({
        title: "Error deleting log",
        description: "An unexpected error occurred",
        variant: "destructive",
      });
      throw error;
    }
  };

  return {
    logs,
    isLoading,
    fetchLogs,
    addLog,
    updateLog,
    deleteLog
  };
};
