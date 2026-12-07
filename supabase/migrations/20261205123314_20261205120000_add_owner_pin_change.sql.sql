/*
# Modification du code PIN de protection des annulations

1. Objectif
- Permettre à un compte (Patron ou gérant) de MODIFIER son code PIN à 4
  chiffres — celui qui est exigé avant toute suppression / annulation de
  réservation (nuitée ou passe-temps) — depuis les paramètres de son espace.

2. Nouvelles fonctions SECURITY DEFINER
- `change_owner_pin(p_old_pin text, p_new_pin text)` : vérifie l'ancien code
  PIN de l'appelant (via verify_owner_pin) puis enregistre le nouveau. Erreur
  « Ancien code PIN incorrect » si l'ancien code ne correspond pas, et erreur
  si le nouveau n'a pas exactement 4 chiffres.
- `owner_pin_configured()` → boolean : indique si l'appelant a déjà défini un
  code PIN (utile à l'interface pour proposer « Définir » ou « Modifier »).

3. Sécurité
- Le code PIN reste stocké HACHÉ (SHA-256 + sel) : jamais lisible en clair,
  aucune nouvelle exposition de colonne. Les colonnes pin_hash / pin_salt
  restent inaccessibles en lecture et en écriture directe aux clients.
- EXECUTE des deux fonctions révoqué à PUBLIC et anon, accordé à authenticated.
*/

CREATE OR REPLACE FUNCTION change_owner_pin(p_old_pin text, p_new_pin text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_salt text;
BEGIN
  IF p_new_pin IS NULL OR p_new_pin !~ '^\d{4}$' THEN
    RAISE EXCEPTION 'Le code PIN doit contenir exactement 4 chiffres';
  END IF;

  IF NOT verify_owner_pin(p_old_pin) THEN
    RAISE EXCEPTION 'Ancien code PIN incorrect';
  END IF;

  SELECT pin_salt INTO v_salt FROM profiles WHERE id = auth.uid();

  UPDATE profiles
  SET pin_hash = encode(digest(v_salt || p_new_pin, 'sha256'::text), 'hex'::text)
  WHERE id = auth.uid();
END;
$$;

CREATE OR REPLACE FUNCTION owner_pin_configured()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND pin_hash IS NOT NULL
  );
$$;

REVOKE EXECUTE ON FUNCTION change_owner_pin(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION change_owner_pin(text, text) TO authenticated;

REVOKE EXECUTE ON FUNCTION owner_pin_configured() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION owner_pin_configured() TO authenticated;
