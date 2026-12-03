import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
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
import { useToast } from '@/hooks/use-toast';
import { registerAIConsentPrompt, setAIConsent } from '@/lib/aiConsent';

// Shown the first time any AI feature is used (see invokeAIFunction).
const AIConsentPrompt = () => {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const resolveRef = useRef<((granted: boolean) => void) | null>(null);

  const finish = useCallback((granted: boolean) => {
    resolveRef.current?.(granted);
    resolveRef.current = null;
    setOpen(false);
  }, []);

  useEffect(
    () =>
      registerAIConsentPrompt(
        () =>
          new Promise<boolean>((resolve) => {
            resolveRef.current = resolve;
            setOpen(true);
          }),
      ),
    [],
  );

  // Resolves synchronously: Radix fires onOpenChange(false) right after a button
  // click, and by then the pending request must already be settled.
  const handleAllow = () => {
    finish(true);
    setAIConsent(true).catch((error) => {
      // They agreed, so the feature continues; they are asked again next launch
      console.error('Failed to save AI consent:', error);
    });
  };

  const handleDecline = () => {
    if (!resolveRef.current) return;
    finish(false);
    toast({
      title: 'AI features are off',
      description: 'You can turn them on anytime in Settings → Privacy & Security.',
    });
  };

  return (
    <AlertDialog open={open} onOpenChange={(isOpen) => !isOpen && handleDecline()}>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-500" />
            Allow AI to use your data?
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-3 text-left text-sm text-gray-600">
              <p>
                BuddyBetes uses <span className="font-medium text-gray-800">Google Gemini</span>, a third-party AI
                service, for meal photo analysis, glucometer reading, voice logging, the assistant and your
                insights.
              </p>
              <p>When you use these features, the data they need is sent to Google for processing:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>photos of meals and glucometers you take or choose</li>
                <li>your voice recordings</li>
                <li>your messages, and relevant parts of your health profile and glucose logs</li>
              </ul>
              <p>
                It is used only to give you results. We don&apos;t sell your data or use it for ads. You can change
                this anytime in Settings → Privacy &amp; Security.
              </p>
              <p className="text-xs text-gray-500">
                AI results can be wrong and are not medical advice. Read our{' '}
                <Link to="/privacy" className="underline" onClick={() => handleDecline()}>
                  Privacy Policy
                </Link>
                .
              </p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={handleDecline}>Not now</AlertDialogCancel>
          <AlertDialogAction onClick={handleAllow} className="bg-purple-600 hover:bg-purple-700">
            Allow
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default AIConsentPrompt;
