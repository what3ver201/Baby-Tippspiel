# Baby-Tippspiel

Gäste tippen Geschlecht und Geburtstag. Es gewinnt nur, wer beides genau richtig hat. Der Einsatz ist 5 € pro Tipp, nur in bar.
Die Seite zeigt alle Tipps in einem Kalender. Der Admin-Bereich (`#admin`) ist mit einem Passwort geschützt.

## Dateien
- `index.html`: die ganze Webseite (öffentlicher Teil und Admin unter `…/#admin`)
- `config.js`: Termin, Tippschluss, Einsatz und Supabase-Zugang
- `supabase/setup.sql`: Datenbank und Schutzregeln

Solange in `config.js` keine Supabase-Daten stehen, läuft die Seite im **Demo-Modus**.
Dann werden Tipps nur im eigenen Browser gespeichert, und das Admin-Passwort ist `demo`.

## Live schalten (einmalig, ca. 10 Minuten)
1. Auf https://supabase.com ein kostenloses Konto anlegen. Dann **New project** anlegen, Region z. B. Frankfurt.
2. **SQL Editor → New query**: den Inhalt von `supabase/setup.sql` einfügen.
   Dort `HIER-DEIN-ADMIN-PASSWORT` durch dein Passwort ersetzen und **Run** klicken.
3. Unter **Project Settings → API** (bzw. **API Keys**) die *Project URL* und den
   *anon / publishable key* kopieren und in `config.js` eintragen.
4. GitHub Pages aktivieren: **Repo → Settings → Pages → Deploy from a branch** wählen und den Branch mit diesen Dateien auswählen, Ordner `/ (root)`.
   Hinweis: Bei einem privaten Repo braucht Pages ein kostenpflichtiges GitHub-Abo. Mit GitHub Free muss das Repo dafür öffentlich sein.
   Das ist unkritisch, denn der anon-Key ist öffentlich gedacht und das Admin-Passwort steht nicht im Code.

Das Admin-Passwort später ändern (im SQL Editor):
```sql
update settings set admin_hash = extensions.crypt('NEUES-PASSWORT', extensions.gen_salt('bf')) where id = 1;
```
