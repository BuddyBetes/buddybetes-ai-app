import React, { useState } from 'react';
import { differenceInYears, format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Sheet, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import AdaptiveSheetContent from '@/components/AdaptiveSheetContent';
import HealthDataEdit from './HealthDataEdit';
import { SettingsList, rowClass } from './SettingsList';
import { GlucoseUnit } from '@/types/global';

export interface HealthDataType {
  gender: string;
  birthdate: Date | undefined;
  height: string;
  heightUnit: string;
  weight: string;
  weightUnit: string;
  diabetesType: string;
  glucoseUnit: GlucoseUnit;
}

interface HealthDataDisplayProps {
  healthData: HealthDataType;
  onSaved: () => void;
}

/** "prefer-not-to-say" becomes "Prefer not to say", "type2" becomes "Type 2". */
const toLabel = (value: string) => {
  const words = value.replace(/[-_]/g, ' ').replace(/^type(\d)$/, 'type $1');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const HealthDataDisplay: React.FC<HealthDataDisplayProps> = ({ healthData, onSaved }) => {
  const [isEditing, setIsEditing] = useState(false);
  const { gender, birthdate, height, heightUnit, weight, weightUnit, diabetesType } = healthData;

  const rows: [string, string | false | undefined][] = [
    ['Diabetes type', diabetesType && toLabel(diabetesType)],
    [
      'Date of birth',
      birthdate && `${format(birthdate, 'MMM d, yyyy')} (age\u00a0${differenceInYears(new Date(), birthdate)})`,
    ],
    ['Gender', gender && toLabel(gender)],
    ['Height', height && `${height} ${heightUnit}`],
    ['Weight', weight && `${weight} ${weightUnit}`],
  ];

  return (
    <>
      <SettingsList
        title="Health data"
        action={
          <Button
            variant="ghost"
            className="-mr-3 h-11 px-3 text-[15px] text-buddy-600 hover:text-buddy-700"
            aria-label="Edit health data"
            onClick={() => setIsEditing(true)}
          >
            Edit
          </Button>
        }
      >
        <dl className="divide-y divide-gray-200">
          {rows.map(([label, value]) => (
            <div key={label} className={rowClass}>
              <dt className="shrink-0 text-gray-600">{label}</dt>
              <dd className={value ? 'text-right' : 'text-gray-500'}>{value || 'Not set'}</dd>
            </div>
          ))}
        </dl>
      </SettingsList>

      <Sheet open={isEditing} onOpenChange={setIsEditing}>
        <AdaptiveSheetContent>
          <SheetHeader className="mb-5 text-left">
            <SheetTitle className="text-xl">Edit health data</SheetTitle>
            <SheetDescription className="sr-only">Change your health details, then save.</SheetDescription>
          </SheetHeader>
          <HealthDataEdit
            healthData={{
              gender,
              birthdate,
              height,
              height_unit: heightUnit,
              weight,
              weight_unit: weightUnit,
              diabetes_type: diabetesType,
              glucose_unit: healthData.glucoseUnit,
            }}
            onUpdate={() => {
              setIsEditing(false);
              onSaved();
            }}
            onCancel={() => setIsEditing(false)}
          />
        </AdaptiveSheetContent>
      </Sheet>
    </>
  );
};

export default HealthDataDisplay;
