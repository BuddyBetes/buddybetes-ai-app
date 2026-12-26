
# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

### Added
- Log reminders: push notifications at times you choose, set in Settings. On iPhone and iPad the app has to be on the home screen first

### Changed
- The assistant and AI insights describe your logs and share general facts. They no longer suggest what to eat or change, and send those questions to your doctor or dietitian
- The chat, voice mode and AI insights say that AI can make mistakes and doesn't give medical advice
- Logs made with the assistant use the time you mention, like "at 8am" or "last night", and the reply says which time was used
- Voice assistant is now hands-free: it answers when you pause, keeps listening, and stops when you talk over it
- Assistant replies start sooner: your message shows at once, greetings and plain questions skip the check for a glucose or meal log, and saving runs in the background
- Spoken replies start with the first sentence while the rest is prepared, using the `gemini-3.8-flash-lite-tts` voice model (Google shuts the previous one down on January 30, 2027)
- The assistant gets the last few messages of the current visit, so it can follow the conversation
- Newsletter checkbox hidden during onboarding
- Logs page redesigned: one compact list per day, readings marked Low, In range or High, a filter sheet, and details that show every recorded value
- Medication and exercise can be edited on an existing log
- Turning off "Share usage data" now also stops Google Analytics in the app
- Sign-in and sign-up use a 6-digit code sent by email instead of a password; `/admin` still uses a password
- App store reviewers can sign in to one review account with a fixed code, checked by the new `review-sign-in` function
- Removed the password reset pages and the `send-email-confirmation` and `send-password-reset` functions
- Payments turned off with `PAYMENTS_ENABLED` in `src/lib/features.ts`: no paywall, upgrade card or subscription page, and AI insights are open to everyone
- Dashboard leads with the latest glucose reading, its day and time, and a 7-day average; the last meal is listed below it, and events moved to the end
- Glucose chart uses a real time axis, straight lines between readings, a shaded 70 to 180 mg/dL band, and every reading in the chosen range
- Add log opens straight to one form with scan buttons above it, and the date and time can be changed
- Profile shows health data as a list and links to Settings; the Tagalog switch moved to Settings
- Buttons, switches and focus rings use the brand teal, dark enough for white text
- Privacy Policy page at `/privacy-policy`, linked from sign-up, Privacy settings, the terms and the account deletion page

### Removed
- Settings that were never connected: theme, language, push notifications, sound effects, weight unit, personalized content, and the "Download My Data" button


### Fixed
- "log 120" is saved right away, typed or spoken, instead of waiting for a food or a time; before, a typed reading without a food was never saved
- Assistant messages are grouped under Today, Yesterday and so on, instead of "undefined"
- A reading spoken together with a meal keeps the reading, not only the meal
- The assistant says so when a log could not be saved, instead of "Added"
- Questions about a number, like "is 120 okay?", go to the assistant and are not logged
- The assistant no longer sees meal-only logs as "undefined mg/dL" or counts them as 0 in trends
- `glucose-assistant` no longer writes messages and glucose history to the function logs
- The seven AI functions only answer signed-in users. Before, anyone with a function's address could use up the Gemini quota
- Logs are grouped by the local day instead of the UTC day
- Glucose filters no longer let through logs without a reading, and the end date of a custom range is included
- Editing a log no longer adds "Before meal" on its own, and clearing a field now saves
- A failed save keeps the add or edit form open
- New logs are no longer tagged "Before meal" unless someone picks it
- Cancel on the health data form no longer saves the changes, and saved changes show right away
- "Change password" and the usage data switch on the Privacy page now work
- Tab bar, icon buttons and message close buttons have names for screen readers and keyboards

### Added
- Initial application setup with Supabase authentication
- Sign-in and sign-up functionality
- User profile management
- Health data tracking capabilities
- Glucose logging system
- Assistant feature for user support
- Dashboard with glucose insights
- Food logging with meal context tracking
- Responsive design using Tailwind CSS
- Toast notifications for user feedback
- Mobile-friendly interfaces
- Date-grouped log display
- Delete log functionality with confirmation dialog
- Enhanced visual differentiation between food and glucose entries with distinctive icons and badges
- Improved log details display with better layout and visual hierarchy
- Move edit and delete actions to log detail view for cleaner list display
- Replace three-dot menu with chevron icon in log list for better navigation indication
- Added edit functionality to log entries with simplified form layout and manual date/time inputs

### Authentication Improvements
- Enhanced password reset flow with more intuitive user experience
- Added show/hide password toggle for all password input fields across authentication forms
- Improved error handling and user feedback during authentication processes
- Implemented redirect to sign-in page after successful password reset
- Refined authentication state management in AuthContext
- Refactored authentication components for better maintainability and code organization
- Extracted password reset logic into dedicated context for improved state management

### Technical Features
- React with TypeScript implementation
- Supabase integration for backend services
- Authentication context for session management
- Form validation using React Hook Form
- Styled components using shadcn/ui
- Animation effects with Framer Motion
- Clean component architecture
- Robust error handling for date formatting and invalid data

### Changed
- Refined sign-in page component structure
- Extracted form logic into separate components for better code organization
- Improved error messaging during authentication
- Enhanced UI consistency across authentication flows
- Optimized authentication state detection and handling
- Refactored ResetPassword page into smaller, focused components
- Enhanced log detail view with better visual organization
- Improved UI differentiation between log entry types
- Updated dashboard to properly display glucose values in user's preferred unit (mg/dL or mmol/L)
- Redesigned log list with cleaner UI and right-arrow navigation indicator
- Moved log management actions to detail view for better user experience
- Simplified application header by removing text and keeping only the logo icon
- Improved date handling in logs display to prevent undefined or invalid dates
- Updated log edit form with single-row layout and manual date/time inputs
- Redesigned health data edit form with one-row-per-field layout and manual date input

### Fixed
- Various UI/UX improvements
- Performance optimizations for mobile devices
- Improved alignment and styling of authentication forms
- Enhanced accessibility in authentication components
- Fixed date handling issues in log display components
- Resolved invalid prop warnings in React components
- Corrected empty dropdown values in health data edit forms
- Improved error handling for invalid date values
- Fixed glucose unit conversion in dashboard and charts when switching between mg/dL and mmol/L
- Fixed issue with undefined dates in message list

## [0.1.0] - Initial Release
- Core functionality established
