// ============================================================
//  Einstellungen für das Baby-Tippspiel
//  Diese Datei ist die einzige, die du anpassen musst.
// ============================================================

export const SETTINGS = {
  // Titel oben auf der Seite
  title: "Baby-Tippspiel",
  // Optionaler Untertitel, z. B. "Baby Mustermann"
  subtitle: "Wann kommt das Baby, und wird es ein Mädchen oder ein Junge?",

  // Errechneter Geburtstermin (Format JJJJ-MM-TT)
  dueDate: "2027-01-01",

  // Wie viele Tage vor/nach dem Termin getippt werden darf (28 = ±4 Wochen)
  rangeDays: 28,

  // Einsatz pro Tipp in Euro
  pricePerTip: 5,

  // Hinweis, wie bezahlt wird (wird nach jedem Tipp angezeigt)
  paymentHint: "Bitte gib die 5 € pro Tipp bar bei den werdenden Eltern ab.",

  // Optional: Ab diesem Zeitpunkt sind keine neuen Tipps mehr möglich
  // (ISO-Format, z. B. "2026-12-20T23:59:59"). null = kein Tippschluss.
  closesAt: null,
};

// ------------------------------------------------------------
//  Firebase-Konfiguration
//  Firebase-Konsole → Projekteinstellungen → "Meine Apps" → Web-App
//  Solange apiKey leer ist, läuft die Seite im DEMO-MODUS
//  (Tipps werden nur lokal im Browser gespeichert).
// ------------------------------------------------------------
export const FIREBASE_CONFIG = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: "",
};

// UID(s) der Admin-Konten (Firebase-Konsole → Authentication → Users).
// Muss mit der Liste in firestore.rules übereinstimmen.
export const ADMIN_UIDS = [];
