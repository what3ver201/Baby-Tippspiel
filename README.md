# 🍼 Baby-Tippspiel

Ein Tippspiel ohne Anmeldung: Gäste tippen auf **Geschlecht** und **Geburtstag** des Babys.
Jeder Tipp kostet 5 €, und es dürfen beliebig viele Tipps abgegeben werden. Alle Tipps erscheinen live in einem Kalender.

- Errechneter Termin: **01.01.2027**, getippt werden kann ±4 Wochen (04.12.2026 bis 29.01.2027)
- Kalender mit allen Tipps (Mädchen rosa, Junge blau); ein Klick auf einen Tag zeigt, wer ihn getippt hat
- Statistik: Anzahl Tipps, Betrag im Topf, Verteilung Mädchen/Junge
- Liste aller Tipps mit Suche und Bezahlstatus
- **Admin-Bereich** (nur für die Eltern): Zahlungen abhaken, Tipps löschen, nach der Geburt das Ergebnis eintragen.
  Danach ist das Tippspiel geschlossen und die Tipps, die am nächsten dran sind, werden mit 🏆 markiert.

Technik: eine statische Seite (HTML/CSS/JavaScript, kein Build-Schritt) auf **GitHub Pages** und **Firebase Firestore** als gemeinsamer Speicher.

---

## Ausprobieren (Demo-Modus)

Solange in `config.js` kein Firebase eingetragen ist, läuft die Seite im Demo-Modus: Tipps werden nur im eigenen Browser gespeichert, und der Admin-Login akzeptiert jede Eingabe.

```bash
python3 -m http.server 8000
```

Dann <http://localhost:8000> öffnen.

---

## Einrichtung (einmalig, etwa 15 Minuten)

### 1. Firebase-Projekt anlegen
1. In der [Firebase-Konsole](https://console.firebase.google.com/) ein neues Projekt anlegen (Google Analytics wird nicht benötigt).
2. **Firestore Database** → *Datenbank erstellen*, Standort z. B. `europe-west3` (Frankfurt), im **Produktionsmodus** starten.
3. **Authentication** → *Jetzt starten* → Anmeldeanbieter **E-Mail/Passwort** aktivieren.
4. Unter **Authentication → Users** ein Konto für euch als Admin anlegen und die **Benutzer-UID** kopieren.
5. **Projekteinstellungen → Allgemein → Meine Apps** → Web-App (`</>`) hinzufügen. Firebase zeigt ein `firebaseConfig`-Objekt an.

Offizielle Anleitung: [Firebase zu einer Web-App hinzufügen](https://firebase.google.com/docs/web/setup)

### 2. `config.js` ausfüllen
- Die Werte aus `firebaseConfig` in `FIREBASE_CONFIG` eintragen.
- Die Admin-UID in `ADMIN_UIDS` eintragen, z. B. `["abc123..."]`.
- Optional: Titel, Untertitel, Bezahlhinweis und Tippschluss (`closesAt`) anpassen.

> Die Web-Konfiguration (inkl. `apiKey`) ist laut Firebase kein Geheimnis und darf öffentlich im Code stehen.
> Geschützt werden die Daten über die Sicherheitsregeln aus Schritt 3.
> Quelle: [Firebase: Learn about using and managing API keys](https://firebase.google.com/docs/projects/api-keys)

### 3. Sicherheitsregeln veröffentlichen
1. In `firestore.rules` den Platzhalter `ADMIN_UID_HIER_EINTRAGEN` durch eure UID ersetzen.
2. Den Inhalt in der Firebase-Konsole unter **Firestore Database → Regeln** einfügen und **Veröffentlichen**.

Die Regeln sorgen dafür, dass:
- jeder Tipps lesen und neue Tipps anlegen kann, aber nur mit gültigem Namen (1–40 Zeichen), Geschlecht und Datum im erlaubten Zeitraum,
- niemand außer den Admins Tipps ändern oder löschen kann (auch nicht den eigenen Tipp),
- nach dem Eintragen des Ergebnisses keine neuen Tipps mehr möglich sind.

> Wenn ihr den Termin oder den Zeitraum in `config.js` ändert, müsst ihr die Datumsgrenzen in `firestore.rules` (Funktion `validDate`) ebenfalls anpassen.

Mehr dazu: [Firestore-Sicherheitsregeln](https://firebase.google.com/docs/firestore/security/get-started)

### 4. Auf GitHub Pages veröffentlichen
1. Änderungen auf den `main`-Branch bringen.
2. Im Repository: **Settings → Pages → Build and deployment → Source: Deploy from a branch** → Branch `main`, Ordner `/ (root)` → *Save*.
3. Nach ein bis zwei Minuten ist die Seite unter `https://<benutzername>.github.io/<repository>/` erreichbar. Diesen Link an Familie und Freunde schicken.

Offizielle Anleitung: [GitHub Pages: Veröffentlichungsquelle konfigurieren](https://docs.github.com/de/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

> Hinweis: Für **private** Repositories ist GitHub Pages je nach GitHub-Tarif nicht verfügbar, siehe
> [Informationen zu GitHub Pages](https://docs.github.com/de/pages/getting-started-with-github-pages/about-github-pages).
> Ein öffentliches Repository enthält keine Tipps; die liegen ausschließlich in Firebase.

### Kosten
Für ein Tippspiel im Familien- und Freundeskreis reicht der kostenlose **Spark-Tarif** von Firebase.
Die aktuellen Grenzen stehen hier: [Firestore-Kontingente](https://firebase.google.com/docs/firestore/quotas) und [Firebase-Preise](https://firebase.google.com/pricing).

---

## Bedienung für die Eltern (Admin)

- Unten auf der Seite auf **Admin-Login** klicken und mit dem in Firebase angelegten Konto anmelden.
- In der Liste **„Alle Tipps“** erscheint pro Tipp eine Checkbox für *bezahlt* und ein *Löschen*-Knopf.
- Im Admin-Bereich steht, wie viel schon bezahlt wurde und wie viel noch offen ist.
- **Das Baby ist da:** Geburtstag und Geschlecht eintragen → *Ergebnis speichern*. Alle Besucher sehen das Ergebnis; die Tipps mit dem richtigen Geschlecht und dem kleinsten Abstand zum Geburtstag werden mit 🏆 hervorgehoben (bei Gleichstand mehrere).
  Hat niemand das richtige Geschlecht getippt, zählt nur das Datum.

## Dateien

| Datei | Inhalt |
|---|---|
| `index.html` | Seitenaufbau |
| `style.css` | Gestaltung (auch für Handys) |
| `config.js` | **Einstellungen und Firebase-Zugang**, die einzige Datei, die ihr anpassen müsst |
| `js/app.js` | Logik: Kalender, Formular, Liste, Auswertung |
| `js/store-firebase.js` | Speicherung in Firebase |
| `js/store-demo.js` | Speicherung im Browser für den Demo-Modus |
| `firestore.rules` | Sicherheitsregeln für Firestore |
