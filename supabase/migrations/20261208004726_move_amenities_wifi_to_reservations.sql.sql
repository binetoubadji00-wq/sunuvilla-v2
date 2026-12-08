-- Équipements et code Wi-Fi déplacés des logements vers les réservations.
-- Les colonnes des logements sont conservées (données existantes), mais
-- l'application ne les saisit plus à la création/modification d'un logement.

ALTER TABLE reservations ADD COLUMN IF NOT EXISTS amenities text[] NOT NULL DEFAULT '{}';
ALTER TABLE reservations ADD COLUMN IF NOT EXISTS wifi_code text;

GRANT SELECT, INSERT, UPDATE ON reservations TO authenticated;