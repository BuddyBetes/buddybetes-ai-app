
import React, { useState } from 'react';
import Layout from '../components/Layout';
import AppHeader from '@/components/AppHeader';
import ProfileHeader from '@/components/profile/ProfileHeader';
import AIPreferences from '@/components/profile/AIPreferences';
import HealthData from '@/components/profile/HealthData';
import PDFExport from '@/components/profile/PDFExport';
import { Button } from '@/components/ui/button';
import { LogOut, LogIn, Crown, UserPlus } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useSubscription } from '@/context/SubscriptionContext';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { usesAppStoreBilling } from '@/lib/purchases';
import { pendingPasswordFor } from '@/lib/guestMode';
import { subscriptionsEnabled } from '@/lib/platformFeatures';

const Profile = () => {
  const { signOut, isGuest, user } = useAuth();
  const finishingAccount = !isGuest && !!user && pendingPasswordFor() === user.id;
  const { subscription, hasActiveSubscription } = useSubscription();
  // A GCash/BPI receipt awaiting review should not block buying through the App Store
  const showPendingBadge = subscription?.status === 'pending' && !usesAppStoreBilling();
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  // No Upgrade or Premium cards in the iOS app
  const showSubscriptionCards = subscriptionsEnabled();

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      await signOut();
      navigate('/');
    } catch (error) {
      navigate('/');
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <Layout>
      <AppHeader />
      <div className="space-y-6 pb-28">
        <ProfileHeader />

        {(isGuest || finishingAccount) && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <UserPlus className="h-5 w-5 text-blue-600 flex-shrink-0" />
                <div>
                  <h3 className="font-medium text-blue-900">
                    {isGuest ? "You're using a guest account" : 'Finish creating your account'}
                  </h3>
                  <p className="text-sm text-blue-700">
                    {isGuest
                      ? 'Create an account to keep your data safe and use it on other devices.'
                      : 'Choose a password so you can sign in on other devices.'}
                  </p>
                </div>
              </div>
              <Button onClick={() => navigate('/account/create')} size="sm" className="bg-blue-600 hover:bg-blue-700">
                {isGuest ? 'Create' : 'Finish'}
              </Button>
            </div>
          </div>
        )}

        {/* Subscription Status */}
        {showSubscriptionCards && !hasActiveSubscription && (
          <div className="bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Crown className="h-5 w-5 text-purple-600" />
                <div>
                  <h3 className="font-medium text-purple-900">Upgrade to Premium</h3>
                  <p className="text-sm text-purple-700">
                    {subscription?.status === 'pending' 
                      ? 'Payment verification in progress' 
                      : 'Unlock AI insights and advanced features'}
                  </p>
                </div>
              </div>
              {showPendingBadge ? (
                <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
                  Pending
                </Badge>
              ) : (
                <Button 
                  onClick={() => navigate('/subscription')}
                  size="sm"
                  className="bg-purple-600 hover:bg-purple-700"
                >
                  Upgrade
                </Button>
              )}
            </div>
          </div>
        )}

        {showSubscriptionCards && hasActiveSubscription && (
          <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4">
            <div className="flex items-center gap-3">
              <Crown className="h-5 w-5 text-green-600" />
              <div>
                <h3 className="font-medium text-green-900">Premium Active</h3>
                <p className="text-sm text-green-700">
                  You have access to all premium features
                </p>
              </div>
            </div>
          </div>
        )}
        
        <div className="bg-white rounded-xl shadow-sm overflow-hidden mb-6">
          <AIPreferences />
          <HealthData />
        </div>

        {/* Export to PDF Button */}
        <PDFExport />

        {isGuest ? (
          // Logging out a guest would orphan their data, so offer a switch instead
          <Button
            onClick={() => navigate('/signin')}
            variant="outline"
            className="w-full h-12"
          >
            <LogIn className="mr-2 h-4 w-4" />
            Sign in to an existing account
          </Button>
        ) : (
          <Button
            onClick={handleLogout}
            variant="destructive"
            className="w-full h-12 text-white"
            disabled={isLoggingOut}
          >
            <LogOut className="mr-2 h-4 w-4" />
            {isLoggingOut ? 'Logging out...' : 'Log Out'}
          </Button>
        )}
      </div>
    </Layout>
  );
};

export default Profile;
