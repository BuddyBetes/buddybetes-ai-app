ALTER FUNCTION public.is_admin(uuid) SET search_path = public;
ALTER FUNCTION public.has_active_subscription(uuid) SET search_path = public;
ALTER FUNCTION public.has_feature_access(uuid, text) SET search_path = public;
ALTER FUNCTION public.update_daily_active_users_enhanced() SET search_path = public;
ALTER FUNCTION public.update_daily_active_users() SET search_path = public;
ALTER FUNCTION public.trigger_daily_analytics_update() SET search_path = public;
ALTER FUNCTION public.get_monthly_active_users() SET search_path = public;
ALTER FUNCTION public.get_analytics_retention_data() SET search_path = public;
ALTER FUNCTION public.backfill_analytics_data() SET search_path = public;
ALTER FUNCTION public.get_user_lifecycle_distribution() SET search_path = public;
ALTER FUNCTION public.get_cohort_retention_data() SET search_path = public;
ALTER FUNCTION public.update_retention_cohorts() SET search_path = public;

DROP POLICY IF EXISTS "Anyone can view their pending account by token" ON public.pending_accounts;
DROP POLICY IF EXISTS "Anyone can insert pending accounts" ON public.pending_accounts;
DROP POLICY IF EXISTS "Anyone can insert registrations" ON public.event_registrations;
DROP POLICY IF EXISTS "Service can insert email logs" ON public.email_logs;