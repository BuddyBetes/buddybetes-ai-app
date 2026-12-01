
import React from 'react';
import Layout from '../../components/Layout';
import AppHeader from '@/components/AppHeader';
import { ArrowLeft, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useGlucoseUnit } from '@/context/GlucoseUnitContext';
import { useToast } from '@/hooks/use-toast';

const Settings = () => {
  const navigate = useNavigate();
  const { glucoseUnit, setGlucoseUnit } = useGlucoseUnit();
  const { toast } = useToast();
  
  const handleGlucoseUnitChange = async (unit: string) => {
    try {
      await setGlucoseUnit(unit as 'mg/dL' | 'mmol/L');
      toast({
        title: "Unit updated",
        description: `Glucose unit is now set to ${unit}`,
      });
    } catch (error) {
      console.error('Error updating glucose unit:', error);
      toast({
        title: "Update failed",
        description: "Failed to update glucose unit",
        variant: "destructive"
      });
    }
  };
  
  return (
    <Layout title="Settings">
      <AppHeader />
      <div className="pt-4 pb-28">
        <div className="flex items-center mb-6">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => navigate('/profile')}
            className="mr-2"
          >
            <ArrowLeft size={20} />
          </Button>
          <h1 className="text-xl font-bold">Settings</h1>
        </div>
        
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow-sm overflow-hidden">
            <div className="p-4 border-b">
              <h2 className="text-lg font-medium">Account</h2>
            </div>
            <div className="p-4">
              <button
                onClick={() => navigate('/settings/privacy')}
                className="w-full flex items-center justify-between text-left"
              >
                <div className="flex items-center space-x-3">
                  <Shield size={20} className="text-primary" />
                  <span>Privacy &amp; Security</span>
                </div>
                <span className="text-gray-400">›</span>
              </button>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm overflow-hidden">
            <div className="p-4 border-b">
              <h2 className="text-lg font-medium">Units &amp; Measurements</h2>
            </div>
            
            <div className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <span>Glucose Unit</span>
                <Select 
                  value={glucoseUnit}
                  onValueChange={handleGlucoseUnitChange}
                >
                  <SelectTrigger className="w-32">
                    <SelectValue placeholder="Unit" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mg/dL">mg/dL</SelectItem>
                    <SelectItem value="mmol/L">mmol/L</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="flex items-center justify-between">
                <span>Weight Unit</span>
                <Select defaultValue="kg">
                  <SelectTrigger className="w-32">
                    <SelectValue placeholder="Unit" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="lbs">Pounds (lbs)</SelectItem>
                    <SelectItem value="kg">Kilograms (kg)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Settings;
