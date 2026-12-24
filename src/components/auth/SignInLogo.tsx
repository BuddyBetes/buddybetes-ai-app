
import React from 'react';

const SignInLogo: React.FC = () => {
  return (
    <div className="flex flex-col items-center space-y-6 mb-8">
      <img src="/logo.png" alt="BuddyBetes" className="h-16 w-16" />
      <div className="text-center">
        <h1 className="text-3xl font-semibold tracking-tight mb-2">Welcome Back</h1>
        <p className="text-gray-500 text-lg">
          Sign in to continue to BuddyBetes
        </p>
      </div>
    </div>
  );
};

export default SignInLogo;
