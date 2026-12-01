import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import SignInLogo from '@/components/auth/SignInLogo';

// Landing page on the web for the confirmation link an iOS guest gets when
// they attach an email to their account (see CreateAccount).
const EmailVerified = () => (
  <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F8F8] p-4">
    <div className="mx-auto w-full max-w-md text-center">
      <SignInLogo />
      <div className="mt-6 rounded-xl bg-white p-6 shadow-sm space-y-3">
        <CheckCircle2 className="h-10 w-10 text-green-600 mx-auto" />
        <h1 className="text-lg font-semibold text-gray-900">Email confirmed</h1>
        <p className="text-sm text-gray-600">
          Go back to the BuddyBetes app and tap <span className="font-medium">I&apos;ve confirmed my email</span> to
          choose your password.
        </p>
      </div>
    </div>
  </div>
);

export default EmailVerified;
