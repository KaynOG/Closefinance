REVOKE UPDATE ON public.business_companies FROM authenticated;
GRANT UPDATE (name, logo_path) ON public.business_companies TO authenticated;