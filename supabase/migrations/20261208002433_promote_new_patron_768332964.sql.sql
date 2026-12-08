-- 1. Le patron est désormais le 768332964 (admin à vie, gratuit).
-- 2. Suppression de l'ancien compte patron 771249672.

-- Déclencheur d'inscription : admin = 768332964
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_phone text;
  v_admin_phone text := '768332964';
BEGIN
  IF NEW.email ~ '^[0-9]+@sunuvilla\.sn$' THEN
    v_phone := split_part(NEW.email, '@', 1);
  END IF;

  INSERT INTO profiles (id, phone, is_admin, subscription_status, trial_ends_at)
  VALUES (
    NEW.id,
    v_phone,
    (v_phone = v_admin_phone),
    'trial',
    now() + interval '14 days'
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION handle_new_user();

REVOKE EXECUTE ON FUNCTION handle_new_user() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION handle_new_user() TO supabase_auth_admin;

-- Promotion du nouveau patron
UPDATE public.profiles
SET is_admin = true,
    subscription_status = 'active',
    subscription_ends_at = now() + interval '100 years'
WHERE phone = '768332964';