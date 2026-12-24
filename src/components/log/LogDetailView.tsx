import React, { useState } from 'react';
import { format } from 'date-fns';
import { Pencil, Trash2 } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { GlucoseLog } from '@/types/logs';
import { useLogContext } from '@/context/LogContext';
import { useToast } from '@/hooks/use-toast';
import { useIsMobile } from '@/hooks/use-mobile';
import { formatLogDay, formatLogTime, MEAL_CONTEXT_LABELS, METHOD_LABELS } from '@/utils/logDisplay';
import GlucoseReading from './GlucoseReading';
import LogEditForm from './LogEditForm';

interface LogDetailViewProps {
  log: GlucoseLog | null;
  isOpen: boolean;
  onClose: () => void;
}

const LogDetailView: React.FC<LogDetailViewProps> = ({ log, isOpen, onClose }) => {
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const { deleteLog } = useLogContext();
  const { toast } = useToast();
  const isMobile = useIsMobile();

  if (!log) return null;

  const close = () => {
    setIsEditing(false);
    onClose();
  };

  const handleDelete = async (event: React.MouseEvent) => {
    event.preventDefault(); // keep the dialog open until the delete finishes
    setIsDeleting(true);
    try {
      await deleteLog(log.id); // shows its own error message
      toast({ title: 'Log deleted' });
      close();
    } catch {
      setIsDeleteDialogOpen(false);
    } finally {
      setIsDeleting(false);
    }
  };

  const details = [
    { label: 'Meal timing', value: log.mealContext && MEAL_CONTEXT_LABELS[log.mealContext] },
    {
      label: 'Measured with',
      value: log.glucoseMeasurementMethod && METHOD_LABELS[log.glucoseMeasurementMethod],
    },
    { label: 'Food', value: log.food },
    { label: 'Calories', value: log.calories !== undefined && `${log.calories} kcal` },
    { label: 'Carbs', value: log.carbs !== undefined && `${log.carbs} g` },
    { label: 'Protein', value: log.protein !== undefined && `${log.protein} g` },
    { label: 'Fat', value: log.fat !== undefined && `${log.fat} g` },
    { label: 'Medication', value: log.medication },
    { label: 'Exercise', value: log.exercise },
    { label: 'Notes', value: log.notes },
  ].filter((row) => row.value);

  return (
    <>
      <Sheet open={isOpen} onOpenChange={(open) => !open && close()}>
        <SheetContent
          side={isMobile ? 'bottom' : 'right'}
          className={
            isMobile
              ? 'max-h-[88dvh] overflow-y-auto rounded-t-2xl px-5 pb-[calc(var(--safe-area-bottom)+1.5rem)]'
              : 'w-full overflow-y-auto sm:max-w-md'
          }
        >
          <SheetHeader className="mb-5 pr-8 text-left">
            <SheetTitle>{isEditing ? 'Edit log' : formatLogDay(log.timestamp)}</SheetTitle>
            <SheetDescription className="text-gray-600">
              {isEditing
                ? 'Clear a field to remove it from this log.'
                : `${format(log.timestamp, 'MMMM d, yyyy')} at ${formatLogTime(log.timestamp)}`}
            </SheetDescription>
          </SheetHeader>

          {isEditing ? (
            <LogEditForm
              log={log}
              onCancel={() => setIsEditing(false)}
              onComplete={() => setIsEditing(false)}
            />
          ) : (
            <>
              {log.glucoseLevel !== undefined && (
                <div className="mb-5">
                  <GlucoseReading mgdl={log.glucoseLevel} large />
                </div>
              )}

              {details.length > 0 && (
                <dl className="divide-y divide-gray-200 border-y border-gray-200">
                  {details.map(({ label, value }) => (
                    <div key={label} className="flex gap-4 py-3 text-[15px] leading-[22px]">
                      <dt className="w-28 shrink-0 text-gray-600">{label}</dt>
                      <dd className="min-w-0 flex-1 whitespace-pre-line text-gray-900 [overflow-wrap:anywhere]">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}

              <div className="mt-6 grid grid-cols-2 gap-3">
                <Button variant="outline" className="h-11 gap-2" onClick={() => setIsEditing(true)}>
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                  Edit
                </Button>
                <Button
                  variant="outline"
                  className="h-11 gap-2 text-red-700 hover:bg-red-50 hover:text-red-800"
                  onClick={() => setIsDeleteDialogOpen(true)}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Delete
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this log?</AlertDialogTitle>
            <AlertDialogDescription>You can't undo this.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11" disabled={isDeleting}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="h-11 bg-red-700 text-white hover:bg-red-800"
            >
              {isDeleting ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default LogDetailView;
