// ─────────────────────────────────────────────────────────────
//  Konfiguration Baby-Tippspiel
//  Solange SUPABASE_URL leer ist, läuft die Seite im DEMO-MODUS:
//  Tipps werden nur im eigenen Browser gespeichert (Admin-Passwort: demo).
// ─────────────────────────────────────────────────────────────
window.TIPP_CONFIG = {
  SUPABASE_URL: "",        // z. B. "https://abcdefgh.supabase.co"
  SUPABASE_KEY: "",        // "anon"/"publishable" Key aus Supabase → Project Settings → API

  BABY_NAME: "Baby Hammerer",
  DUE_DATE: "2027-01-01",                 // errechneter Termin
  DEADLINE: "2026-12-24T23:59:59+01:00",  // Tippschluss (MEZ)
  RANGE_FROM: "2026-12-01",               // frühester tippbarer Tag
  RANGE_TO: "2027-01-31",                 // spätester tippbarer Tag
  STAKE: 5                                // Einsatz pro Tipp in €
};
