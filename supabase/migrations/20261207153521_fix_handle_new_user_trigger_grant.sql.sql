-- Réparation du trigger d'inscription : le rôle supabase_auth_admin (utilisé
-- par Supabase Auth lors d'un signUp) doit pouvoir exécuter handle_new_user,
-- sinon l'inscription échoue avec "Database error finding user" et le compte
-- est annulé. anon/authenticated restent sans exécution directe.

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_phone text;
  v_admin_phone text := '771249672';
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

REVOKE EXECUTE ON FUNCTION handle_new_user() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION handle_new_user() FROM anon;
REVOKE EXECUTE ON FUNCTION handle_new_user() FROM authenticated;
GRANT EXECUTE ON FUNCTION handle_new_user() TO supabase_auth_admin;