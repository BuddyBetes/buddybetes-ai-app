
import { useState, useEffect } from 'react';
import { useGlucoseNavigation } from './useGlucoseNavigation';
import { useToast } from '@/hooks/use-toast';

export const TIME_GROUPS = {
  just_now: 'Just now',
  today: 'Today',
  yesterday: 'Yesterday',
  this_week: 'This week',
  older: 'Older'
};

export const useGlucoseLogging = () => {
  const [logCreated, setLogCreated] = useState<boolean>(false);
  const { toast } = useToast();
  
  const { processViewLogsNavigation } = useGlucoseNavigation();
  
  // Clear logCreated flag after a delay
  useEffect(() => {
    if (logCreated) {
      const timer = setTimeout(() => {
        setLogCreated(false);
      }, 5000);
      
      return () => clearTimeout(timer);
    }
  }, [logCreated]);
  
  // Handle log creation completion
  const handleLogCreated = () => {
    if (logCreated) {
      toast({
        title: "Log Added",
        description: "Your glucose reading was added successfully.",
        duration: 3000
      });
      
      setLogCreated(false);
    }
  };
  
  return {
    logCreated,
    processViewLogsNavigation,
    handleLogCreated
  };
};

// No need to re-export TIME_GROUPS here since it's already exported above
