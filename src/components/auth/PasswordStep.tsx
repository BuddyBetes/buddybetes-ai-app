import { FormEvent, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface PasswordStepProps {
  /** Resolves to an error message, or null when it worked. */
  onSubmit: (password: string) => Promise<string | null>;
  onChangeEmail: () => void;
}

/** Shown only for the app store review account. */
const PasswordStep = ({ onSubmit, onChangeEmail }: PasswordStepProps) => {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!password) {
      setError('Enter the password.');
      return;
    }
    setBusy(true);
    setError(null);
    const message = await onSubmit(password);
    // On success the route guard moves on, so the button stays busy until then.
    if (!message) return;
    setBusy(false);
    setError(message);
  };

  return (
    <form noValidate className="space-y-5" onSubmit={submit}>
      <div className="space-y-2">
        <label htmlFor="review-password" className="text-sm font-medium text-gray-700">
          Password
        </label>
        <Input
          id="review-password"
          type="password"
          autoFocus
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-invalid={!!error}
          aria-describedby="review-password-message"
          className="h-12 border-gray-200 text-base focus:border-buddy-500"
        />
        <div id="review-password-message">
          {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
        </div>
      </div>

      <Button
        type="submit"
        disabled={busy}
        className="h-12 w-full bg-buddy-600 text-base font-medium hover:bg-buddy-700"
      >
        {busy ? 'Signing in...' : 'Sign in'}
      </Button>

      <div className="flex justify-center">
        <button
          type="button"
          onClick={onChangeEmail}
          className="inline-flex min-h-11 items-center rounded text-[15px] font-medium text-buddy-600 hover:text-buddy-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Use a different email
        </button>
      </div>
    </form>
  );
};

export default PasswordStep;
