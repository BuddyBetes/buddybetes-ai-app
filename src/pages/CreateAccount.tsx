import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, MailCheck, ShieldCheck } from 'lucide-react';
import Layout from '@/components/Layout';
import AppHeader from '@/components/AppHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { webAppUrl } from '@/lib/webUrl';
import { pendingPasswordFor, setPendingPasswordFor } from '@/lib/guestMode';

/**
 * Turns a guest (anonymous) account into a normal one by attaching an email
 * and password to the same user, so their logs and subscription carry over.
 * Supabase requires the email to be confirmed before a password can be set.
 */
const CreateAccount = () => {
  const { user, isGuest } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [editingEmail, setEditingEmail] = useState(false);

  if (!user) return <Navigate to="/signin" replace />;

  const pendingEmail = isGuest ? user.new_email : undefined;
  const needsPassword = !isGuest && pendingPasswordFor() === user.id;
  if (!isGuest && !needsPassword) return <Navigate to="/profile" replace />;

  const saveProfileEmail = async (address: string) => {
    const { error } = await supabase.from('profiles').update({ email: address }).eq('id', user.id);
    if (error) console.error('Failed to save profile email:', error);
  };

  const handleSubmitEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.updateUser(
        { email: email.trim() },
        { emailRedirectTo: webAppUrl('/email-verified') },
      );
      if (error) throw error;
      setPendingPasswordFor(user.id);
      setEditingEmail(false);
      // Projects without email confirmation attach the address immediately
      if (data.user?.email && !data.user.new_email) {
        await supabase.auth.refreshSession();
        await saveProfileEmail(data.user.email);
      }
    } catch (error) {
      console.error('Failed to attach email:', error);
      const message = error instanceof Error ? error.message : '';
      toast({
        title: 'Could not use that email',
        description: /already|registered|exists/i.test(message)
          ? 'That email already has an account. Sign in to it instead.'
          : 'Please check the address and try again.',
        variant: 'destructive',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleCheckConfirmed = async () => {
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.refreshSession();
      if (error) throw error;
      const refreshed = data.user;
      if (refreshed && !refreshed.is_anonymous && refreshed.email) {
        await saveProfileEmail(refreshed.email);
      } else {
        toast({ title: 'Not confirmed yet', description: 'Open the link in the email we sent, then try again.' });
      }
    } catch (error) {
      console.error('Failed to refresh session:', error);
      toast({ title: 'Could not check', description: 'Please try again.', variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      toast({ title: 'Password too short', description: 'Use at least 8 characters.', variant: 'destructive' });
      return;
    }
    if (password !== confirmPassword) {
      toast({ title: "Passwords don't match", variant: 'destructive' });
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setPendingPasswordFor(null);
      toast({ title: 'Account created', description: `You can now sign in with ${user.email} on any device.` });
      navigate('/profile', { replace: true });
    } catch (error) {
      console.error('Failed to set password:', error);
      toast({ title: 'Could not set password', description: 'Please try again.', variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Layout>
      <AppHeader />
      <div className="pt-4 pb-28 max-w-md mx-auto">
        <div className="flex items-center mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate('/profile')} className="mr-2" aria-label="Back">
            <ArrowLeft size={20} />
          </Button>
          <h1 className="text-xl font-bold">Create your account</h1>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-5 space-y-5">
          <div className="flex gap-3 text-sm text-gray-600">
            <ShieldCheck className="h-5 w-5 text-green-600 flex-shrink-0" />
            <p>
              Everything you&apos;ve logged so far stays with you. An account lets you sign in on other devices and
              keeps your data if you delete the app.
            </p>
          </div>

          {needsPassword ? (
            <form onSubmit={handleSubmitPassword} className="space-y-4">
              <p className="text-sm text-gray-700">
                Email confirmed: <span className="font-medium">{user.email}</span>. Now choose a password.
              </p>
              <div className="space-y-2">
                <Label htmlFor="new-password">Password</Label>
                <Input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirm password</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save password'}
              </Button>
            </form>
          ) : pendingEmail && !editingEmail ? (
            <div className="space-y-4 text-center">
              <MailCheck className="h-10 w-10 text-purple-500 mx-auto" />
              <p className="text-sm text-gray-700">
                We sent a confirmation link to <span className="font-medium">{pendingEmail}</span>. Open it, then
                come back here.
              </p>
              <Button className="w-full" onClick={handleCheckConfirmed} disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "I've confirmed my email"}
              </Button>
              <Button variant="ghost" className="w-full" onClick={() => setEditingEmail(true)} disabled={busy}>
                Use a different email
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmitEmail} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="account-email">Email</Label>
                <Input
                  id="account-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Continue'}
              </Button>
              <p className="text-xs text-gray-500 text-center">
                Already have an account?{' '}
                <button type="button" className="underline" onClick={() => navigate('/signin')}>
                  Sign in
                </button>
              </p>
            </form>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default CreateAccount;
