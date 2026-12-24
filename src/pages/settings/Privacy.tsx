
import React, { useState } from 'react';
import Layout from '../../components/Layout';
import PageTitle from '@/components/PageTitle';
import { SettingsLink, SettingsList, rowClass } from '@/components/profile/SettingsList';
import { isUsageSharingOn, setUsageSharing } from '@/lib/usageSharing';
import { useNavigate } from 'react-router-dom';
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

const Privacy = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSendingReset, setIsSendingReset] = useState(false);
  const [sharesUsage, setSharesUsage] = useState(isUsageSharingOn);

  const handleUsageChange = (on: boolean) => {
    setUsageSharing(on);
    setSharesUsage(on);
  };

  const handlePasswordReset = async () => {
    if (!user?.email) return;
    setIsSendingReset(true);
    // The same email the "Forgot password?" link sends
    const { error } = await supabase.functions.invoke('send-password-reset', {
      body: { email: user.email, resetUrl: `${window.location.origin}/reset-password` },
    });
    setIsSendingReset(false);
    toast(
      error
        ? { title: 'Email not sent', description: 'Please try again.', variant: 'destructive' }
        : { title: 'Check your email', description: `We sent a link to ${user.email}.` }
    );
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
      <div className="mx-auto max-w-2xl space-y-6 pb-28 pt-4">
        <PageTitle backTo="/settings">Privacy &amp; security</PageTitle>

        <SettingsList footer="The pages you open, your device type and your browser are saved with your account and shared with Google Analytics to help improve the app. This choice applies to this device.">
          <label className={`${rowClass} cursor-pointer`}>
            Share usage data
            <Switch checked={sharesUsage} onCheckedChange={handleUsageChange} />
          </label>
        </SettingsList>

        <SettingsList footer={`We’ll email a link to ${user?.email ?? 'your address'} so you can set a new one.`}>
          <button
            type="button"
            disabled={isSendingReset}
            onClick={handlePasswordReset}
            className={`${rowClass} hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:opacity-60`}
          >
            {isSendingReset ? 'Sending...' : 'Change password'}
          </button>
        </SettingsList>

        <SettingsList>
          <SettingsLink to="/privacy-policy">Privacy Policy</SettingsLink>
          <SettingsLink to="/terms">Terms and Conditions</SettingsLink>
        </SettingsList>

        <SettingsList footer="This permanently deletes your account and all your data.">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button
                type="button"
                disabled={isDeleting}
                className={`${rowClass} font-medium text-red-700 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:opacity-60`}
              >
                {isDeleting ? 'Deleting...' : 'Delete my account'}
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete your account?</AlertDialogTitle>
                <AlertDialogDescription>
                  This permanently deletes your profile, health data, glucose logs, assistant history, and subscriptions. A confirmation email will be sent to you. This cannot be undone.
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
        </SettingsList>
      </div>
    </Layout>
  );
};

export default Privacy;
