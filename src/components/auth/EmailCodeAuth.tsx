import { ReactNode, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';

import { Card, CardContent } from '@/components/ui/card';
import CodeStep from '@/components/auth/CodeStep';
import EmailStep from '@/components/auth/EmailStep';
import PasswordStep from '@/components/auth/PasswordStep';
import { useAuth } from '@/context/AuthContext';
import { REVIEW_EMAIL } from '@/lib/features';
import {
  AuthMode,
  CODE_LIFETIME_MS,
  PendingCode,
  clearPendingCode,
  loadPendingCode,
  savePendingCode,
} from '@/lib/pendingCode';

interface EmailCodeAuthProps {
  mode: AuthMode;
  title: string;
  description: string;
  submitLabel: string;
  /** Links under the card. Gets the email typed so far, to pass along. */
  footer: (email: string) => ReactNode;
}

/** Sign-in and sign-up: ask for an email, send a code, check the code. */
const EmailCodeAuth = ({ mode, title, description, submitLabel, footer }: EmailCodeAuthProps) => {
  const { sendCode, verifyCode, signInForReview } = useAuth();
  const location = useLocation();
  const [pending, setPending] = useState<PendingCode | null>(() => loadPendingCode(mode));
  const [email, setEmail] = useState<string>(pending?.email ?? location.state?.email ?? '');
  const [isReview, setIsReview] = useState(false);

  const send = async (address: string) => {
    if (mode === 'signin' && address.toLowerCase() === REVIEW_EMAIL) {
      setEmail(address);
      setIsReview(true);
      return null;
    }

    const result = await sendCode(address, { createAccount: mode === 'signup' });
    if (result.ok === false) return result.message;

    const next: PendingCode = {
      email: address,
      mode,
      resendAt: Date.now() + result.waitSeconds * 1000,
      expiresAt: Date.now() + CODE_LIFETIME_MS,
    };
    savePendingCode(next);
    setEmail(address);
    setPending(next);
    return null;
  };

  const verify = async (code: string) => {
    const result = await verifyCode(email, code);
    if (result.ok === false) return result.message;
    clearPendingCode();
    return null;
  };

  const reviewSignIn = async (password: string) => {
    const result = await signInForReview(password);
    return result.ok === false ? result.message : null;
  };

  const changeEmail = () => {
    clearPendingCode();
    setPending(null);
    setIsReview(false);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F8F8] p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="mx-auto w-full max-w-md"
      >
        <div className="mb-8 flex flex-col items-center space-y-6">
          <img src="/logo.png" alt="BuddyBetes" className="h-16 w-16" />
          <div className="text-center">
            <h1 className="mb-2 text-3xl font-semibold tracking-tight">{isReview ? 'Enter your password' : pending ? 'Enter your code' : title}</h1>
            <p className="text-lg text-gray-600">
              {isReview ? (
                <>Signing in as <strong className="break-all font-medium text-gray-900">{email}</strong>.</>
              ) : !pending ? (
                description
              ) : mode === 'signup' ? (
                <>We sent a code to <strong className="break-all font-medium text-gray-900">{email}</strong>.</>
              ) : (
                <>If <strong className="break-all font-medium text-gray-900">{email}</strong> has an account, we’ve sent it a code.</>
              )}{' '}
              {pending && 'Check your spam folder if you don’t see it.'}
            </p>
          </div>
        </div>

        <Card className="border-none shadow-lg">
          <CardContent className="p-6">
            {isReview ? (
              <PasswordStep onSubmit={reviewSignIn} onChangeEmail={changeEmail} />
            ) : pending ? (
              <CodeStep
                submitLabel={submitLabel}
                resendAt={pending.resendAt}
                onVerify={verify}
                onResend={() => send(email)}
                onChangeEmail={changeEmail}
              />
            ) : (
              <EmailStep mode={mode} defaultEmail={email} onSubmit={send} />
            )}
          </CardContent>
        </Card>

        <div className="mt-8 text-center">{footer(email)}</div>
      </motion.div>
    </div>
  );
};

export default EmailCodeAuth;
