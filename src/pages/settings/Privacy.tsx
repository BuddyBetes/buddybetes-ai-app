
import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import AppHeader from '@/components/AppHeader';
import { ArrowLeft, Lock, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Link, useNavigate } from 'react-router-dom';
import { hasAIConsent, setAIConsent } from '@/lib/aiConsent';
import { webAppUrl } from '@/lib/webUrl';
import { Switch } from '@/components/ui/switch';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { usesAppStoreBilling } from '@/lib/purchases';
import { subscriptionsEnabled } from '@/lib/platformFeatures';

const Privacy = () => {
  const navigate = useNavigate();
  const { signOut, user, isGuest } = useAuth();
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);
  const [aiConsent, setAiConsentState] = useState(() => hasAIConsent(user));
  const [savingAiConsent, setSavingAiConsent] = useState(false);
  useEffect(() => setAiConsentState(hasAIConsent(user)), [user]);
  const [sendingReset, setSendingReset] = useState(false);

  const handleAiConsentChange = async (granted: boolean) => {
    setSavingAiConsent(true);
    try {
      await setAIConsent(granted);
      setAiConsentState(granted);
      toast({
        title: granted ? 'AI features turned on' : 'AI features turned off',
        description: granted
          ? 'Data needed for AI features will be sent to Google Gemini when you use them.'
          : 'No data will be sent to our AI provider. AI features are unavailable until you turn this back on.',
      });
    } catch (error) {
      console.error('Failed to update AI consent:', error);
      toast({ title: 'Could not save', description: 'Please try again.', variant: 'destructive' });
    } finally {
      setSavingAiConsent(false);
    }
  };

  const handleChangePassword = async () => {
    if (!user?.email) return;
    setSendingReset(true);
    try {
      const { error } = await supabase.functions.invoke('send-password-reset', {
        body: { email: user.email, resetUrl: webAppUrl('/reset-password') },
      });
      if (error) throw error;
      toast({ title: 'Check your email', description: `We sent a link to change your password to ${user.email}.` });
    } catch (error) {
      console.error('Password reset email failed:', error);
      toast({ title: 'Could not send email', description: 'Please try again.', variant: 'destructive' });
    } finally {
      setSendingReset(false);
    }
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    try {
      const { error } = await supabase.functions.invoke('delete-account', {});
      if (error) throw error;
      await signOut();
      navigate('/');
      toast({
        title: 'Account deleted',
        description: 'Your account and data have been permanently deleted. A confirmation email has been sent.',
      });
    } catch (error) {
      console.error('Account deletion failed:', error);
      toast({
        title: 'Deletion failed',
        description: 'Please try again or email support@buddybetes.com for help.',
        variant: 'destructive',
      });
    } finally {
      setIsDeleting(false);
    }
  };
  
  return (
    <Layout title="Privacy">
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
          <h1 className="text-xl font-bold">Privacy & Security</h1>
        </div>
        
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow-sm overflow-hidden">
            <div className="p-4 border-b">
              <h2 className="text-lg font-medium">Data Privacy</h2>
            </div>
            
            <div className="p-4 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center space-x-3">
                  <Sparkles size={20} className="text-purple-500 flex-shrink-0" />
                  <div>
                    <span className="block">AI data sharing</span>
                    <span className="text-xs text-gray-500">
                      Lets meal photo analysis, glucometer reading, voice logging, the assistant and insights
                      send the data they need to Google Gemini. Off means these features are unavailable.
                    </span>
                  </div>
                </div>
                <Switch
                  checked={aiConsent}
                  disabled={savingAiConsent}
                  onCheckedChange={handleAiConsentChange}
                  aria-label="AI data sharing"
                />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm overflow-hidden">
            <div className="p-4 border-b">
              <h2 className="text-lg font-medium">Security</h2>
            </div>
            
            <div className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Lock size={20} className="text-blue-500" />
                  <span>{isGuest ? 'Create an account' : 'Change Password'}</span>
                </div>
                {/* Guests have no email or password yet */}
                {isGuest ? (
                  <Button variant="outline" size="sm" onClick={() => navigate('/account/create')}>
                    Create
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" onClick={handleChangePassword} disabled={sendingReset}>
                    {sendingReset ? 'Sending...' : 'Update'}
                  </Button>
                )}
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm overflow-hidden">
            <div className="p-4">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button 
                    variant="destructive" 
                    className="w-full"
                    disabled={isDeleting}
                  >
                    {isDeleting ? 'Deleting...' : 'Delete My Account'}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete your account?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This permanently deletes your profile, health data, glucose logs{subscriptionsEnabled() ? ', assistant history, and subscriptions' : ' and assistant history'}. A confirmation email will be sent to you. This cannot be undone.
                      {usesAppStoreBilling() && (
                        <span className="block mt-2">
                          If you subscribed through the App Store, cancel it in your Apple ID subscription settings to stop future charges.
                        </span>
                      )}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDeleteAccount}
                      disabled={isDeleting}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      {isDeleting ? 'Deleting...' : 'Yes, delete my account'}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
              <p className="text-xs text-gray-500 mt-2 text-center">
                This action permanently removes all your data and cannot be undone.
              </p>
            </div>
          </div>
          
          <div className="text-xs text-gray-500 p-4">
            <p className="mb-2">
              Your privacy is important to us. We only collect data necessary to provide you with the best diabetes management experience.
            </p>
            <p>
              View our <Link to="/privacy" className="text-blue-500 underline">Privacy Policy</Link> and <Link to="/terms" className="text-blue-500 underline">Terms of Service</Link> for more information.
            </p>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Privacy;
