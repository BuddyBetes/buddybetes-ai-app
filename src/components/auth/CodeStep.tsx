import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';

/** Keep in step with "Email OTP Length" in Supabase. */
const CODE_LENGTH = 6;

interface CodeStepProps {
  submitLabel: string;
  resendAt: number;
  /** Both resolve to an error message, or null when it worked. */
  onVerify: (code: string) => Promise<string | null>;
  onResend: () => Promise<string | null>;
  onChangeEmail: () => void;
}

const secondsUntil = (time: number) => Math.max(0, Math.ceil((time - Date.now()) / 1000));

const linkClass =
  'inline-flex min-h-11 items-center rounded text-[15px] font-medium text-buddy-600 hover:text-buddy-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:text-gray-600';

const CodeStep = ({ submitLabel, resendAt, onVerify, onResend, onChangeEmail }: CodeStepProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'checking' | 'sending' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(() => secondsUntil(resendAt));

  useEffect(() => {
    setSecondsLeft(secondsUntil(resendAt));
    const timer = setInterval(() => setSecondsLeft(secondsUntil(resendAt)), 1000);
    return () => clearInterval(timer);
  }, [resendAt]);

  const verify = async (value: string) => {
    if (busy) return;
    setStatus('');
    if (value.length < CODE_LENGTH) {
      setError(`Enter all ${CODE_LENGTH} digits.`);
      inputRef.current?.focus();
      return;
    }
    setBusy('checking');
    setError(null);
    const message = await onVerify(value);
    // On success the route guard moves on, so the button stays busy until then.
    if (!message) return;
    setBusy(null);
    setError(message);
    setCode('');
    inputRef.current?.focus();
  };

  const resend = async () => {
    setBusy('sending');
    setError(null);
    setStatus('');
    const message = await onResend();
    setBusy(null);
    setCode('');
    if (message) setError(message);
    else setStatus('New code sent. Older codes no longer work.');
    inputRef.current?.focus();
  };

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        verify(code);
      }}
    >
      <div className="space-y-2">
        <label htmlFor="sign-in-code" className="text-sm font-medium text-gray-700">
          6-digit code
        </label>
        <InputOTP
          ref={inputRef}
          id="sign-in-code"
          autoFocus
          maxLength={CODE_LENGTH}
          pattern="^\d+$"
          pasteTransformer={(text) => text.replace(/\D/g, '')}
          value={code}
          onChange={setCode}
          onComplete={verify}
          aria-invalid={!!error}
          aria-describedby="sign-in-code-message"
        >
          <InputOTPGroup className="w-full gap-2">
            {Array.from({ length: CODE_LENGTH }, (_, index) => (
              <InputOTPSlot
                key={index}
                index={index}
                className="h-14 w-auto min-w-0 flex-1 rounded-md border border-gray-500 text-2xl font-semibold tabular-nums text-gray-900"
              />
            ))}
          </InputOTPGroup>
        </InputOTP>
        <div id="sign-in-code-message" className="text-sm">
          {error && <p role="alert" className="font-medium text-destructive">{error}</p>}
          <p role="status" className="text-gray-700">{status}</p>
        </div>
      </div>

      <Button
        type="submit"
        disabled={busy !== null}
        className="h-12 w-full bg-buddy-600 text-base font-medium hover:bg-buddy-700"
      >
        {busy === 'checking' ? 'Checking...' : submitLabel}
      </Button>

      <div className="flex flex-col items-center">
        <button type="button" className={linkClass} disabled={secondsLeft > 0 || busy !== null} onClick={resend}>
          {busy === 'sending'
            ? 'Sending...'
            : secondsLeft > 0
              ? `Send a new code in ${secondsLeft}s`
              : 'Send a new code'}
        </button>
        <button type="button" className={linkClass} onClick={onChangeEmail}>
          Use a different email
        </button>
      </div>
    </form>
  );
};

export default CodeStep;
