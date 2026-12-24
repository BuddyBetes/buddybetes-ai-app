
import React from 'react';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';

interface FormActionsProps {
  onCancel: () => void;
  loading: boolean;
}

const FormActions: React.FC<FormActionsProps> = ({ onCancel, loading }) => {
  return (
    <div className="grid grid-cols-2 gap-3 pt-3">
      <Button type="button" variant="outline" className="h-11" onClick={onCancel} disabled={loading}>
        Cancel
      </Button>
      <Button type="submit" className="h-11" disabled={loading}>
        {loading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Saving...
          </>
        ) : (
          'Save'
        )}
      </Button>
    </div>
  );
};

export default FormActions;
