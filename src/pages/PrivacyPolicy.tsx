import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface PolicySection {
  title: string;
  intro: string;
  items?: string[];
  outro?: string;
}

// Same text as the Privacy Policy on the landing page. Change both together, with the date.
const LAST_UPDATED = 'March 29, 2025';

const SECTIONS: PolicySection[] = [
  {
    title: 'Introduction',
    intro:
      'At BuddyBetes, we take your privacy seriously. This Privacy Policy describes how we collect, use, and disclose your personal information when you use our application and services.',
  },
  {
    title: 'Information We Collect',
    intro: 'We collect several types of information, including:',
    items: [
      'Personal information (name, email address, phone number)',
      'Health data (blood glucose readings, medication information, dietary information)',
      'Usage data (how you interact with our application)',
      'Device information (IP address, browser type, device type)',
    ],
  },
  {
    title: 'How We Use Your Information',
    intro: 'We use your information to:',
    items: [
      'Provide and maintain our services',
      'Improve and personalize your experience',
      'Communicate with you about updates or changes',
      'Develop new features and services',
      'Monitor usage patterns and technical performance',
    ],
  },
  {
    title: 'HIPAA Compliance',
    intro:
      'As a health technology company, we are committed to maintaining compliance with the Health Insurance Portability and Accountability Act (HIPAA). We implement physical, technical, and administrative safeguards to protect your health information.',
  },
  {
    title: 'Data Sharing and Disclosure',
    intro: 'We may share your information with:',
    items: [
      'Healthcare providers (with your consent)',
      'Service providers who help us deliver our services',
      'Legal authorities when required by law',
    ],
    outro: 'We will never sell your personal information to third parties.',
  },
  {
    title: 'Your Rights',
    intro:
      'Depending on your location, you may have certain rights regarding your personal information, including the right to:',
    items: [
      'Access your personal information',
      'Correct inaccurate information',
      'Delete your information',
      'Restrict or object to certain processing',
      'Data portability',
    ],
  },
  {
    title: 'Data Security',
    intro:
      'We implement appropriate technical and organizational measures to protect your personal information from unauthorized access, disclosure, alteration, or destruction.',
  },
  {
    title: 'International Data Transfers',
    intro:
      'Your information may be transferred to and processed in countries other than your country of residence. We ensure appropriate safeguards are in place to protect your information.',
  },
  {
    title: 'Changes to This Privacy Policy',
    intro:
      'We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page and updating the "Last Updated" date.',
  },
];

const PrivacyPolicy = () => {
  const navigate = useNavigate();
  const { key } = useLocation();

  // "default" means the page was opened directly, so there is nothing to go back to
  const handleBack = () => (key === 'default' ? navigate('/') : navigate(-1));

  return (
    <div className="min-h-screen bg-gray-50 px-4 pb-16 pt-[calc(var(--safe-area-top)+1rem)]">
      <main className="mx-auto max-w-2xl">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" aria-label="Back" className="-ml-3 h-11 w-11" onClick={handleBack}>
            <ChevronLeft className="!size-6" aria-hidden="true" />
          </Button>
          <h1 className="text-[28px] font-bold leading-9 tracking-tight text-gray-900">Privacy Policy</h1>
        </div>
        <p className="mt-1 text-[15px] text-gray-600">Last Updated: {LAST_UPDATED}</p>

        <div className="mt-6 space-y-6 text-base leading-7 text-gray-800">
          {SECTIONS.map(({ title, intro, items, outro }, index) => (
            <section key={title}>
              <h2 className="mb-1 text-lg font-semibold text-gray-900">
                {index + 1}. {title}
              </h2>
              <p>{intro}</p>
              {items && (
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
              {outro && <p className="mt-2">{outro}</p>}
            </section>
          ))}
          <section>
            <h2 className="mb-1 text-lg font-semibold text-gray-900">{SECTIONS.length + 1}. Contact Us</h2>
            <p>
              If you have any questions about this Privacy Policy, please contact us at{' '}
              <a href="mailto:privacy@buddybetes.com" className="text-buddy-600 underline">
                privacy@buddybetes.com
              </a>
              .
            </p>
          </section>
        </div>
      </main>
    </div>
  );
};

export default PrivacyPolicy;
