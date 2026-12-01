import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

const LAST_UPDATED = 'December 1, 2026';
const CONTACT_EMAIL = 'support@buddybetes.com';

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="space-y-2">
    <h2 className="text-lg font-semibold text-gray-900 mt-6">{title}</h2>
    {children}
  </section>
);

// Public page. Its URL (/privacy) is the Privacy Policy URL in App Store Connect,
// so it must load without signing in.
const PrivacyPolicy = () => {
  const navigate = useNavigate();
  const goBack = () => (window.history.length > 1 ? navigate(-1) : navigate('/'));

  return (
    <div className="min-h-screen bg-[#F8F8F8] px-4 pb-10 pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="mx-auto w-full max-w-3xl bg-white rounded-lg shadow-lg p-6">
        <div className="flex items-center mb-4">
          <Button variant="ghost" size="icon" className="mr-2" onClick={goBack} aria-label="Back">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-2xl font-semibold">Privacy Policy</h1>
        </div>

        <div className="space-y-3 text-gray-700 text-sm sm:text-base leading-relaxed">
          <p className="text-gray-500">Last updated: {LAST_UPDATED}</p>
          <p>
            This policy explains what information BuddyBetes collects, how we use it, who we share it
            with, and the choices you have. It applies to the BuddyBetes iOS and Android apps and the
            BuddyBetes website.
          </p>

          <Section title="1. Information we collect">
            <ul className="list-disc pl-5 space-y-1">
              <li><span className="font-medium">Account details:</span> your name and email address.</li>
              <li><span className="font-medium">Health profile:</span> diabetes type, birthdate, height and weight.</li>
              <li>
                <span className="font-medium">Health logs:</span> glucose readings and the meal, nutrition,
                medication, exercise and notes you add to them.
              </li>
              <li>
                <span className="font-medium">Photos:</span> meal photos and glucometer photos you take or
                choose. They are sent for analysis and are not stored by BuddyBetes afterwards.
              </li>
              <li>
                <span className="font-medium">Voice:</span> audio you record to talk to the assistant or log
                by voice. It is converted to text and the audio is not stored by BuddyBetes.
              </li>
              <li><span className="font-medium">Assistant conversations:</span> your messages and the replies.</li>
              <li><span className="font-medium">Event registrations:</span> events you sign up for and check-in codes.</li>
              <li>
                <span className="font-medium">Subscription and payment records:</span> your plan, its status and
                dates. If you pay by GCash or bank transfer, the receipt image you upload. Card and App Store
                payments are handled by Stripe and Apple; we never see your full card details.
              </li>
              <li>
                <span className="font-medium">Usage data:</span> pages you open, session times, device type and
                browser, used to understand how the app is used and to fix problems.
              </li>
            </ul>
          </Section>

          <Section title="2. How we use your information">
            <ul className="list-disc pl-5 space-y-1">
              <li>To run the app: store your logs, show your trends and generate your insights.</li>
              <li>To provide AI features such as meal photo analysis, glucometer reading, voice logging and the assistant.</li>
              <li>To manage your account, subscription and event registrations.</li>
              <li>To send account, payment and service emails, and newsletters you can unsubscribe from.</li>
              <li>To keep the service secure and improve it.</li>
            </ul>
            <p>We do not sell your personal information and we do not use it for advertising.</p>
          </Section>

          <Section title="3. AI features and Google Gemini">
            <p>
              BuddyBetes uses Google&apos;s Gemini AI service to power its AI features. When you use one, the
              data that feature needs is sent to Google for processing:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li><span className="font-medium">Meal photo analysis:</span> the meal photo.</li>
              <li><span className="font-medium">Glucometer reading:</span> the glucometer photo.</li>
              <li><span className="font-medium">Voice logging and voice chat:</span> your voice recording and its transcript.</li>
              <li>
                <span className="font-medium">Assistant and insights:</span> your message and relevant parts of your
                health profile and glucose logs.
              </li>
              <li><span className="font-medium">Read-aloud replies:</span> the text of the assistant&apos;s reply.</li>
            </ul>
            <p>
              Food names may also be looked up in the FatSecret nutrition database. Only the food name is sent.
            </p>
            <p>
              We ask for your permission before any of your data is sent to an AI service. You can withdraw
              permission at any time in Settings → Privacy &amp; Security. AI features stop working until you
              allow it again; the rest of the app keeps working.
            </p>
            <p>
              AI results can be wrong. BuddyBetes is not a medical device and does not provide medical advice,
              diagnosis or treatment. Always check with your healthcare provider before changing your treatment.
            </p>
          </Section>

          <Section title="4. Who we share information with">
            <p>We share information only with service providers that help us run BuddyBetes:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li><span className="font-medium">Supabase:</span> hosting, database, sign-in and file storage.</li>
              <li><span className="font-medium">Google:</span> Gemini AI processing, as described above, and Google Analytics on our website only (not in the mobile apps).</li>
              <li><span className="font-medium">FatSecret:</span> food name lookups.</li>
              <li><span className="font-medium">Resend:</span> sending emails.</li>
              <li><span className="font-medium">Stripe:</span> card payments on the website.</li>
              <li><span className="font-medium">Apple and RevenueCat:</span> App Store subscriptions in the iOS app.</li>
            </ul>
            <p>
              We may also disclose information if the law requires it, or to protect the safety of our users.
            </p>
          </Section>

          <Section title="5. How long we keep it, and deleting your account">
            <p>
              We keep your information while your account is open. You can delete your account at any time in
              Settings → Privacy &amp; Security → Delete account. This removes your profile, health data, logs,
              assistant history, event registrations and subscription records. Copies in encrypted backups are
              removed within 30 days. Payment providers may keep records they are legally required to keep.
            </p>
            <p>
              See <Link to="/delete-account" className="underline text-primary">Deleting your account</Link> for
              full details, including how to request deletion by email.
            </p>
            <p>
              If you subscribed through the App Store, deleting your account does not cancel the subscription.
              Cancel it in your Apple ID subscription settings.
            </p>
          </Section>

          <Section title="6. Your choices and rights">
            <p>
              You can view and update your profile in the app, withdraw AI permission, unsubscribe from
              newsletters, and delete your account. Depending on where you live, you may also have the right to
              request a copy of your data or to object to how it is used. Email us to make a request.
            </p>
          </Section>

          <Section title="7. Security">
            <p>
              Data is encrypted in transit and access is restricted to the people and services that need it. No
              system is perfectly secure, so please use a strong, unique password.
            </p>
          </Section>

          <Section title="8. Children">
            <p>
              BuddyBetes is not intended for children under 13. If you believe a child under 13 has created an
              account, contact us and we will delete it.
            </p>
          </Section>

          <Section title="9. Changes to this policy">
            <p>
              If we make significant changes we will tell you in the app or by email. The date at the top shows
              when this policy was last updated.
            </p>
          </Section>

          <Section title="10. Contact us">
            <p>
              Questions or requests about your data:{' '}
              <a href={`mailto:${CONTACT_EMAIL}`} className="underline text-primary">{CONTACT_EMAIL}</a>
            </p>
          </Section>

          <p className="pt-6 text-xs text-gray-500 text-center">
            See also our <Link to="/terms" className="underline">Terms of Service</Link>.
          </p>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
