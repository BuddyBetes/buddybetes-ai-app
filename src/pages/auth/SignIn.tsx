
import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

import { useAuth } from '@/context/AuthContext';
import ForgotPassword from '@/components/auth/ForgotPassword';
import SignInForm from '@/components/auth/SignInForm';
import SignInLogo from '@/components/auth/SignInLogo';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { guestModeEnabled } from '@/lib/guestMode';

const SignIn = () => {
  const { isAuthenticated, isGuest, startGuestSession } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [startingGuest, setStartingGuest] = useState(false);

  const handleContinueAsGuest = async () => {
    setStartingGuest(true);
    try {
      await startGuestSession();
      navigate('/dashboard', { replace: true });
    } catch (error) {
      console.error('Guest sign-in failed:', error);
      toast({ title: 'Could not continue', description: 'Please check your connection and try again.', variant: 'destructive' });
    } finally {
      setStartingGuest(false);
    }
  };
  
  const fromSignup = location.state?.fromSignup;
  const signupEmail = location.state?.email;
  const requiresConfirmation = location.state?.requiresConfirmation;

  // Redirect signed-in users to the dashboard. Guests stay, to switch accounts.
  if (isAuthenticated && !isGuest) {
    return <Navigate to="/dashboard" replace />;
  }

  if (showForgotPassword) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F8F8] p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="mx-auto w-full max-w-md"
        >
          <ForgotPassword onCancel={() => setShowForgotPassword(false)} />
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F8F8] p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="mx-auto w-full max-w-md"
      >
        <SignInLogo />
        
        <SignInForm 
          onForgotPassword={() => setShowForgotPassword(true)}
          showEmailConfirmationReminder={fromSignup}
          signupEmail={signupEmail}
          emphasizeConfirmation={requiresConfirmation}
        />

        {isGuest && (
          <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <p>
              You&apos;re using BuddyBetes as a guest. Signing in switches to that account, and what you
              logged as a guest stays behind. To keep it,{' '}
              <Link to="/account/create" className="font-medium underline">create an account</Link> instead.
            </p>
            <Button variant="ghost" className="mt-2 w-full" onClick={() => navigate('/dashboard')}>
              Back to the app
            </Button>
          </div>
        )}

        {!isAuthenticated && guestModeEnabled() && (
          <Button
            variant="ghost"
            className="mt-4 w-full text-gray-600"
            onClick={handleContinueAsGuest}
            disabled={startingGuest}
          >
            {startingGuest ? 'Starting...' : 'Continue without an account'}
          </Button>
        )}
      </motion.div>
    </div>
  );
};

export default SignIn;
