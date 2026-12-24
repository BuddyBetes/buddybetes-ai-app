import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2 } from 'lucide-react';
import { GlucoseLog } from '@/types/logs';
import { useLogContext } from '@/context/LogContext';
import { useGlucoseUnit } from '@/context/GlucoseUnitContext';
import { convertGlucoseValue } from '@/utils/glucoseUtils';
import { format } from 'date-fns';
import { MEAL_CONTEXT_LABELS } from '@/utils/logDisplay';
import FilterChip from './filters/FilterChip';

interface LogEditFormProps {
  log: GlucoseLog;
  onCancel: () => void;
  onComplete: () => void;
}

const LogEditForm: React.FC<LogEditFormProps> = ({ log, onCancel, onComplete }) => {
  const { updateLog } = useLogContext();
  const { glucoseUnit } = useGlucoseUnit();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Convert glucose value for display if needed
  const displayGlucoseValue = log.glucoseLevel && glucoseUnit === 'mmol/L' 
    ? convertGlucoseValue(log.glucoseLevel, 'mg/dL', 'mmol/L').toString()
    : log.glucoseLevel?.toString() || '';

  const [formData, setFormData] = useState({
    glucoseLevel: displayGlucoseValue,
    food: log.food || '',
    mealContext: log.mealContext,
    calories: log.calories?.toString() || '',
    protein: log.protein?.toString() || '',
    carbs: log.carbs?.toString() || '',
    fat: log.fat?.toString() || '',
    medication: log.medication || '',
    exercise: log.exercise || '',
    notes: log.notes || '',
    date: format(log.timestamp, 'yyyy-MM-dd'),
    time: format(log.timestamp, 'HH:mm')
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Create a date object from the date and time inputs
      const [year, month, day] = formData.date.split('-').map(Number);
      const [hours, minutes] = formData.time.split(':').map(Number);
      
      // Month is 0-indexed in JavaScript Date
      const timestamp = new Date(year, month - 1, day, hours, minutes);
      
      // Convert glucose level if needed
      let numericGlucoseLevel: number | undefined = undefined;
      
      if (formData.glucoseLevel === displayGlucoseValue) {
        // Untouched: keep the stored value, since converting back from mmol/L would round it
        numericGlucoseLevel = log.glucoseLevel;
      } else if (formData.glucoseLevel) {
        numericGlucoseLevel = parseFloat(formData.glucoseLevel);
        
        // Convert from mmol/L to mg/dL if necessary for storage
        if (glucoseUnit === 'mmol/L' && !isNaN(numericGlucoseLevel)) {
          numericGlucoseLevel = convertGlucoseValue(
            numericGlucoseLevel,
            'mmol/L',
            'mg/dL'
          );
        }
      }
      
      const updatedLog: GlucoseLog = {
        ...log,
        timestamp,
        glucoseLevel: isNaN(numericGlucoseLevel!) ? undefined : numericGlucoseLevel,
        food: formData.food.trim() || undefined,
        mealContext: formData.mealContext,
        calories: formData.calories ? Number(formData.calories) : undefined,
        protein: formData.protein ? Number(formData.protein) : undefined,
        carbs: formData.carbs ? Number(formData.carbs) : undefined,
        fat: formData.fat ? Number(formData.fat) : undefined,
        medication: formData.medication.trim() || undefined,
        exercise: formData.exercise.trim() || undefined,
        notes: formData.notes.trim() || undefined,
      };
      
      if (await updateLog(updatedLog)) onComplete();
    } catch (error) {
      console.error('Error updating log:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4">
          <div className="grid grid-cols-2 gap-3 [&>*]:min-w-0">
            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input
              className="h-11 text-base"
                id="date"
                name="date"
                type="date"
                value={formData.date}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="time">Time</Label>
              <Input
              className="h-11 text-base"
                id="time"
                name="time"
                type="time"
                value={formData.time}
                onChange={handleInputChange}
                required
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="glucoseLevel">Glucose ({glucoseUnit})</Label>
            <Input
              className="h-11 text-base"
              id="glucoseLevel"
              name="glucoseLevel"
              type="text"
              inputMode="decimal"
              value={formData.glucoseLevel}
              onChange={handleInputChange}
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="food">Food</Label>
            <Input
              className="h-11 text-base"
              id="food"
              name="food"
              value={formData.food}
              onChange={handleInputChange}
            />
          </div>
          
          <div className="space-y-2">
            <Label>Nutrition</Label>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="calories" className="text-sm">Calories</Label>
                <Input
              className="h-11 text-base"
                  id="calories"
                  name="calories"
                  type="number"
                  value={formData.calories}
                  onChange={handleInputChange}
                  placeholder="kcal"
                  min="0"
                />
              </div>
              
              <div className="space-y-1">
                <Label htmlFor="protein" className="text-sm">Protein (g)</Label>
                <Input
              className="h-11 text-base"
                  id="protein"
                  name="protein"
                  type="number"
                  value={formData.protein}
                  onChange={handleInputChange}
                  placeholder="g"
                  min="0"
                  step="0.1"
                />
              </div>
              
              <div className="space-y-1">
                <Label htmlFor="carbs" className="text-sm">Carbs (g)</Label>
                <Input
              className="h-11 text-base"
                  id="carbs"
                  name="carbs"
                  type="number"
                  value={formData.carbs}
                  onChange={handleInputChange}
                  placeholder="g"
                  min="0"
                  step="0.1"
                />
              </div>
              
              <div className="space-y-1">
                <Label htmlFor="fat" className="text-sm">Fat (g)</Label>
                <Input
              className="h-11 text-base"
                  id="fat"
                  name="fat"
                  type="number"
                  value={formData.fat}
                  onChange={handleInputChange}
                  placeholder="g"
                  min="0"
                  step="0.1"
                />
              </div>
            </div>
          </div>
          
          <div className="space-y-2">
            <Label id="meal-timing-label">Meal timing</Label>
            <div role="group" aria-labelledby="meal-timing-label" className="flex flex-wrap gap-2">
              {(['before', 'after', 'fasting'] as const).map((context) => (
                <FilterChip
                  key={context}
                  selected={formData.mealContext === context}
                  onClick={() =>
                    setFormData(prev => ({
                      ...prev,
                      mealContext: prev.mealContext === context ? undefined : context,
                    }))
                  }
                >
                  {MEAL_CONTEXT_LABELS[context]}
                </FilterChip>
              ))}
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="medication">Medication</Label>
            <Input
              className="h-11 text-base"
              id="medication"
              name="medication"
              value={formData.medication}
              onChange={handleInputChange}
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="exercise">Exercise</Label>
            <Input
              className="h-11 text-base"
              id="exercise"
              name="exercise"
              value={formData.exercise}
              onChange={handleInputChange}
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              name="notes"
              value={formData.notes}
              onChange={handleInputChange}
              rows={3}
            />
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-2 gap-3 pt-2">
        <Button
          type="button"
          variant="outline"
          className="h-11"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button 
          type="submit"
          className="h-11 bg-buddy-500 text-white hover:bg-buddy-600"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            'Save'
          )}
        </Button>
      </div>
    </form>
  );
};

export default LogEditForm;
