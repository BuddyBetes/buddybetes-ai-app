import { Link } from 'react-router-dom';
import EmailCodeAuth from '@/components/auth/EmailCodeAuth';

const SignIn = () => (
  <EmailCodeAuth
    mode="signin"
    title="Welcome Back"
    description="Enter your email and we’ll send you a code to sign in."
    submitLabel="Sign in"
    footer={(email) => (
      <p className="text-gray-600">
        Don't have an account?{' '}
        <Link to="/signup" state={{ email }} className="font-medium text-buddy-600 hover:text-buddy-700">
          Create an account
        </Link>
      </p>
    )}
  />
);

export default SignIn;
