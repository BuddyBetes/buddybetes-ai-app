import { useState } from 'react';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { AuthMode } from '@/lib/pendingCode';

const email = z.string().trim().email('Please enter a valid email');
const schemas = {
  signin: z.object({ email, termsAccepted: z.boolean() }),
  signup: z.object({
    email,
    termsAccepted: z.boolean().refine(Boolean, 'You must accept the Terms and Conditions'),
  }),
};

interface EmailStepProps {
  mode: AuthMode;
  defaultEmail: string;
  /** Sends the code. Resolves to an error message, or null when it was sent. */
  onSubmit: (email: string) => Promise<string | null>;
}

const EmailStep = ({ mode, defaultEmail, onSubmit }: EmailStepProps) => {
  const [error, setError] = useState<string | null>(null);
  const form = useForm<z.infer<typeof schemas.signup>>({
    resolver: zodResolver(schemas[mode]),
    defaultValues: { email: defaultEmail, termsAccepted: false },
  });
  const { isSubmitting } = form.formState;

  return (
    <Form {...form}>
      <form
        noValidate
        className="space-y-5"
        onSubmit={form.handleSubmit(async (values) => {
          setError(null);
          setError(await onSubmit(values.email));
        })}
      >
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="font-medium text-gray-700">Email</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="send"
                  placeholder="your@email.com"
                  {...field}
                  className="h-12 border-gray-200 text-base focus:border-buddy-500"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {mode === 'signup' && (
          <FormField
            control={form.control}
            name="termsAccepted"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border border-gray-100 bg-gray-50 p-4">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    className="data-[state=checked]:border-buddy-500 data-[state=checked]:bg-buddy-500"
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel className="text-sm font-medium leading-none">
                    I have read and accept the{' '}
                    <Link to="/terms" className="cursor-pointer text-buddy-600 hover:underline">
                      Terms and Conditions
                    </Link>
                  </FormLabel>
                  <FormMessage />
                </div>
              </FormItem>
            )}
          />
        )}

        {error && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        )}

        <Button
          type="submit"
          disabled={isSubmitting}
          className="h-12 w-full bg-buddy-600 text-base font-medium hover:bg-buddy-700"
        >
          {isSubmitting ? 'Sending...' : 'Send code'}
        </Button>
      </form>
    </Form>
  );
};

export default EmailStep;
