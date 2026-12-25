import React from 'react';
import { cn } from '@/lib/utils';

/** Goes wherever people read AI replies or insights. */
const AIDisclaimer: React.FC<{ className?: string }> = ({ className }) => (
  <p className={cn('text-sm text-gray-600', className)}>
    AI can make mistakes and doesn’t give medical advice. Check with your care team before changing your food or
    medication.
  </p>
);

export default AIDisclaimer;
