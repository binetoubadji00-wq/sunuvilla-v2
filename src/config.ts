// Configuration SunuVilla
// Le patron (administrateur) est le compte inscrit avec ce numéro.
// Il est gratuit à vie et voit l'onglet "Admin".

export const ADMIN_PHONE = '768332964';

// Numéro Wave affiché sur l'écran de paiement (abonnement expiré).
// Wave est l'unique moyen de paiement.
export const WAVE_NUMBER = '768332964';

// WhatsApp assistance (aide / preuve de paiement) — format international sans +
export const SUPPORT_WHATSAPP = '221768332964';

// Tarif mensuel en FCFA
export const SUBSCRIPTION_PRICE = 10000;

// Retourne true si l'identifiant correspond au patron (768332964),
// avec ou sans l'indicatif +221, espaces/tirets ignorés.
export function isPatronIdentifier(identifier: string): boolean {
  let digits = identifier.replace(/\D/g, '');
  if (digits.startsWith('00221')) digits = digits.slice(5);
  else if (digits.startsWith('221')) digits = digits.slice(3);
  return digits === ADMIN_PHONE;
}
