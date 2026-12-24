import { Link } from 'react-router-dom';
import EmailCodeAuth from '@/components/auth/EmailCodeAuth';

const SignUp = () => (
  <EmailCodeAuth
    mode="signup"
    title="Create Account"
    description="Enter your email and we’ll send you a code to confirm it."
    submitLabel="Create account"
    footer={(email) => (
      <>
        <p className="text-gray-600">
          Already have an account?{' '}
          <Link to="/signin" state={{ email }} className="font-medium text-buddy-600 hover:text-buddy-700">
            Sign in
          </Link>
        </p>
        <p className="mt-2">
          <Link
            to="/privacy-policy"
            className="inline-flex h-11 items-center text-[15px] text-gray-600 underline hover:text-gray-900"
          >
            Privacy Policy
          </Link>
        </p>
      </>
    )}
  />
);

export default SignUp;
