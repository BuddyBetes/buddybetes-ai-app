
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import PageTitle from '@/components/PageTitle';
import LogForm from '@/components/log/LogForm';
import CameraModal from '@/components/food/CameraModal';
import GlucometerScanModal from '@/components/glucose/GlucometerScanModal';
import FoodAnalysisResult from '@/components/food/FoodAnalysisResult';
import { FoodItem } from '@/components/food/types';
import { useImageAnalysis } from '@/hooks/useImageAnalysis';
import { Button } from '@/components/ui/button';
import { Camera, ScanLine } from 'lucide-react';
import { useLogContext } from '@/context/LogContext';

const AddLog: React.FC = () => {
  const navigate = useNavigate();
  const [showCamera, setShowCamera] = useState(false);
  const [showGlucometerScan, setShowGlucometerScan] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [capturedGlucoseReading, setCapturedGlucoseReading] = useState<number>();
  const { analyzeImage, resetAnalysis, isAnalyzing, result, error } = useImageAnalysis();
  const { addLog } = useLogContext();

  const handleImageCapture = (imageData: string) => {
    setShowResults(true);
    
    // Wrap in setTimeout to ensure the UI updates before the potentially 
    // long-running analysis starts, preventing race conditions
    setTimeout(() => {
      analyzeImage(imageData);
    }, 50);
  };

  const handleGlucometerCapture = async (reading: number) => {
    const saved = await addLog({
      timestamp: new Date(),
      glucoseLevel: reading,
      glucoseMeasurementMethod: 'finger_prick',
      notes: 'Scanned from glucometer',
    });
    if (saved) {
      navigate('/logs');
    } else {
      // Keep the reading in the form so it can be saved again
      setCapturedGlucoseReading(reading);
    }
  };

  const handleSaveFood = async (foodItems: FoodItem[]) => {
    // Process food items to ensure carbs are rounded up to whole numbers
    const processedFoodItems = foodItems.map(item => ({
      ...item,
      carbs: Math.ceil(item.carbs), // Round up carbs to whole numbers
      protein: Math.round(item.protein),
      fat: Math.round(item.fat),
      calories: Math.round(item.calories)
    }));
    
    // Calculate total nutritional values
    const totalCalories = processedFoodItems.reduce((sum, item) => sum + item.calories, 0);
    const totalProtein = processedFoodItems.reduce((sum, item) => sum + item.protein, 0);
    const totalCarbs = processedFoodItems.reduce((sum, item) => sum + item.carbs, 0);
    const totalFat = processedFoodItems.reduce((sum, item) => sum + item.fat, 0);
    
    // Create a food log with the analyzed items
    const saved = await addLog({
      timestamp: new Date(),
      glucoseLevel: undefined,
      food: processedFoodItems.map(item => item.name).join(', '),
      calories: totalCalories,
      protein: totalProtein,
      carbs: totalCarbs,
      fat: totalFat,
      notes: undefined
    });

    if (!saved) return;
    setShowResults(false);
    resetAnalysis();
    navigate('/logs');
  };

  const handleCancel = () => {
    setShowResults(false);
    resetAnalysis();
  };

  return (
    <Layout title="Add Glucose Log">
      <div className="mx-auto max-w-2xl space-y-5 pb-20 pt-4">
        {showResults ? (
          <FoodAnalysisResult
            isLoading={isAnalyzing}
            error={error || undefined}
            foodItems={result?.foodItems || []}
            onSave={handleSaveFood}
            onCancel={handleCancel}
          />
        ) : (
          <>
            <PageTitle>Add a log</PageTitle>

            <div className="grid grid-cols-2 gap-3">
              <Button
                variant="outline"
                className="h-12 border-gray-300 px-2 text-[15px]"
                onClick={() => setShowCamera(true)}
              >
                <Camera className="text-buddy-600" aria-hidden="true" />
                Scan food
              </Button>
              <Button
                variant="outline"
                className="h-12 border-gray-300 px-2 text-[15px]"
                onClick={() => setShowGlucometerScan(true)}
              >
                <ScanLine className="text-buddy-600" aria-hidden="true" />
                Scan meter
              </Button>
            </div>

            <LogForm
              key={capturedGlucoseReading}
              onLogAdded={() => navigate('/logs')}
              initialGlucoseLevel={capturedGlucoseReading}
            />
          </>
        )}
      </div>

      <CameraModal
        open={showCamera}
        onOpenChange={setShowCamera}
        onImageCapture={handleImageCapture}
      />
      
      <GlucometerScanModal
        open={showGlucometerScan}
        onOpenChange={setShowGlucometerScan}
        onReadingCapture={handleGlucometerCapture}
      />
    </Layout>
  );
};

export default AddLog;
