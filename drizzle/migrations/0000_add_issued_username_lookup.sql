ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS username text;
CREATE UNIQUE INDEX IF NOT EXISTS profiles_username_lower_unique ON public.profiles (lower(username)) WHERE username IS NOT NULL;
CREATE OR REPLACE FUNCTION public.resolve_login_identifier(_identifier text)
RETURNS TABLE(email text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.email
  FROM public.profiles AS p
  WHERE lower(p.email) = lower(trim(_identifier))
     OR lower(p.username) = lower(trim(_identifier))
  LIMIT 1;
$$;
GRANT EXECUTE ON FUNCTION public.resolve_login_identifier(text) TO anon, authenticated;
