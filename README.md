# PMI Rechnungen – iPhone-App

Eine installierbare Web-App (PWA) für deine PMI-Trainerrechnungen: Formular
mit derselben Appendix-A-Logik wie im Mac-System, PDF-Erzeugung direkt auf
dem iPhone, Teilen per Mail/WhatsApp über das native iOS-Teilen-Menü,
PIN-Sperre (+ optional Face ID/Touch ID).

**Phase 1 (fertig) = lokale Daten auf dem iPhone**, funktioniert unabhängig
vom Mac. **Phase 2 (App-Seite fertig, wartet auf deine Azure-Registrierung)
= automatischer Upload jeder neuen Rechnung nach OneDrive**, von dort holt
ein Mac-Skript sie ab - siehe Abschnitt "Phase 2" unten.

## In 5 Minuten auf GitHub Pages veröffentlichen

1. Auf [github.com/new](https://github.com/new) ein neues Repository anlegen,
   z.B. `pmi-rechnungen-app` (Sichtbarkeit "Private" ist möglich - GitHub
   Pages funktioniert auch bei privaten Repos, ggf. nur mit GitHub Pro/Team;
   bei Unsicherheit einfach "Public" wählen, die App enthält keine
   sensiblen Daten, nur das leere Formular-Grundgerüst).
2. Alle Dateien aus diesem Ordner (`index.html`, `style.css`, `app.js`,
   `manifest.json`, `sw.js`, `icons/`) in das neue Repository hochladen -
   entweder per Drag & Drop im Browser ("Add file" → "Upload files") oder
   per `git push`, falls dir das vertrauter ist.
3. Im Repository: **Settings → Pages → Source** auf "Deploy from a branch"
   stellen, Branch `main`, Ordner `/ (root)` wählen, Speichern.
4. Nach ca. 1-2 Minuten ist die App erreichbar unter
   `https://<dein-github-name>.github.io/pmi-rechnungen-app/`.
5. Diesen Link auf dem iPhone 16 in Safari öffnen, dann **Teilen-Symbol →
   "Zum Home-Bildschirm"**. Die App erscheint danach wie eine normale App
   mit eigenem Icon auf deinem Homescreen.

## Was heute schon funktioniert

- Formular: Kurstyp, Ort/Firma, Datum, Abrechnungsart (Präsenz/Online/
  Welcome Session/Kursbetreuung ASCM/Gastbeitrag) - identische Appendix-A-
  Sätze und Reisekosten-Staffel wie im Mac-System.
- PIN-Sperre beim Öffnen (erste Nutzung: PIN selbst vergeben). Face ID/
  Touch ID optional zusätzlich einrichtbar unter "Mehr" (nutzt WebAuthn -
  Erfolg hängt vom iOS-/Safari-Stand ab, PIN funktioniert immer als
  Rückfalloption).
- Rechnungen werden lokal auf dem Gerät gespeichert (IndexedDB), pro Jahr
  lückenlos nummeriert, Liste im Tab "Rechnungen".
- Status pro Rechnung direkt in der Übersicht änderbar: Erstellt / Versendet /
  Bezahlt. Antippen des Status-Badges in der Liste schaltet zur nächsten Stufe
  weiter; in der Detailansicht (Antippen der Rechnungszeile) gibt es zusätzlich
  drei Buttons zur gezielten Auswahl. Die Änderung wird sofort gespeichert und,
  falls OneDrive verbunden ist, auch dorthin synchronisiert - sie wirkt sich
  aber NICHT rückwirkend auf den Status in `PMI_Rechnungen_Tracking.xlsx` aus
  (das Mac-Importskript setzt den Status dort beim Import einmalig auf
  "Erstellt"; das Nachpflegen von Versendet/Bezahlt in der Tracking-Datei
  bleibt wie bisher manuell).
- PDF-Erzeugung direkt im Browser (jsPDF), inkl. Unterschrift-Grafik.
- Teilen-Button nutzt das native iOS-Teilen-Menü (Web Share API) - dort
  erscheinen Mail, WhatsApp (falls installiert) und alle anderen Apps, die
  PDF-Anhänge entgegennehmen.
- Offline-fähig nach dem ersten Laden (Service Worker cacht die App-Dateien).

## Bekannte Lücken

- Ohne abgeschlossene Azure-Registrierung (siehe "Phase 2" unten) bleiben
  iPhone-Rechnungen lokal auf dem Gerät - sie erscheinen erst in
  `PMI_Rechnungen_Tracking.xlsx` auf dem Mac, nachdem du die Verbindung
  eingerichtet und das Mac-Importskript einmal laufen lassen hast.
- Face ID/Touch ID ist ein Zusatz, keine Garantie - manche iOS/Safari-
  Versionen unterstützen die genutzte WebAuthn-Funktion unterschiedlich gut.
  Die PIN ist der verlässliche Grundschutz.
- Die PDF-Vorlage ist dem Mac-Layout nachempfunden, aber nicht pixelgenau
  identisch (andere PDF-Bibliothek: jsPDF statt reportlab).

## Phase 2: Anbindung an OneDrive

Die App-Seite ist bereits fertig eingebaut (Button "Mit OneDrive verbinden"
unter "Mehr", lädt jede neu erstellte Rechnung automatisch als JSON-Datei
in deine OneDrive hoch). Es fehlt nur noch die einmalige Azure-Registrierung,
die nur du als Kontoinhaber machen kannst:

1. Auf [entra.microsoft.com](https://entra.microsoft.com) mit deinem
   Microsoft-Konto anmelden → **App registrations → New registration**.
2. Name frei wählbar (z.B. "PMI Rechnungen App"), Kontotyp "Nur Konten in
   diesem Organisationsverzeichnis" oder "Alle Microsoft-Konten" (je nach
   Kontotyp), **Redirect URI**: Typ "Single-page application (SPA)", URL =
   deine GitHub-Pages-Adresse aus Schritt 4 oben.
3. Unter **API permissions**: "Add a permission" → Microsoft Graph →
   Delegated permissions → `Files.ReadWrite` und `offline_access` hinzufügen.
4. Die **Application (client) ID** von der Übersichtsseite kopieren, in der
   App unter "Mehr" → "Azure Client-ID" eintragen, "Client-ID speichern",
   dann "Mit OneDrive verbinden" antippen und mit deinem Microsoft-Konto
   anmelden.

### Der komplette Weg einer iPhone-Rechnung zum Mac

1. Auf dem iPhone eine Rechnung erstellen → App legt sie lokal ab (eigene,
   vorläufige Nummer) und lädt sie (bei bestehender OneDrive-Verbindung)
   automatisch als `iphone_app_sync.json` in dein OneDrive hoch, in:
   `APICS Andreas Schoen/Abrechnungen PMI/Automatisierung/iphone_app_sync.json`.
2. OneDrive synchronisiert diese Datei ganz normal auf deinen Mac (kein
   Mac-seitiger Graph-API-Zugriff nötig - die Datei liegt einfach im lokal
   gespiegelten OneDrive-Ordner).
3. Auf dem Mac ausführen:
   ```
   .venv/bin/python scripts/import_from_iphone.py
   ```
   Das Skript liest neue Rechnungen aus der Sync-Datei, vergibt dabei
   **immer neu** die nächste freie, lückenlose Rechnungsnummer in
   `PMI_Rechnungen_Tracking.xlsx` (unabhängig von der Nummer, die das
   iPhone lokal vergeben hatte - **die iPhone-Nummer ist nur eine
   Vorschau und wird beim Import verworfen/ersetzt**, damit Mac- und
   iPhone-seitig unabhängig vergebene Nummern nie kollidieren können),
   erzeugt direkt das PDF und trägt Status "Erstellt" ein.
   Bereits importierte Rechnungen werden anhand einer internen ID nicht
   doppelt übernommen, auch bei mehrfachem Ausführen des Skripts.
4. Die Rechnung erscheint danach wie jede andere in der Tracking-Datei -
   weiterbearbeiten (z.B. Status auf "Versendet"/"Bezahlt" setzen) wie
   gewohnt mit `status_setzen.py` o.ä.

### Archiv-Ansicht: alle PDF-Rechnungen aus OneDrive sehen

Im Tab "Rechnungen" zeigt die App unter "Archiv (OneDrive)" zusätzlich alle
PDF-Dateien, die direkt im OneDrive-Ordner
`Abrechnungen PMI/Rechnungen/` (und dessen Jahres-Unterordnern) liegen -
unabhängig davon, ob sie vom iPhone, vom Mac oder manuell dort abgelegt
wurden. Word-Dateien (.docx) werden dabei bewusst ausgeblendet. Das ist eine
reine Leseansicht (kein Import/Abgleich) und braucht die aktive
OneDrive-Verbindung von oben; ohne Verbindung steht dort nur ein Hinweis.
Antippen eines Eintrags lädt das PDF direkt über die authentifizierte
Graph-Verbindung (nicht über einen rohen Download-Link, der bei privaten
OneDrive-Konten 404-Fehler verursachen kann) und öffnet es über den
Teilen-Dialog bzw. in einem neuen Tab.

**Status auch im Archiv sehen und ändern**: Rechnungen, die ihren Status in
der Tracking-Datei eingetragen haben, zeigen daneben ein Status-Badge
(Erstellt/Versendet/Bezahlt) - antippen schaltet weiter, genau wie bei den
auf dem iPhone erstellten Rechnungen. Das ist zweistufig, nicht sofort:
1. Der Mac exportiert bei jedem Lauf von `import_from_iphone.py` den
   aktuellen Status aller Rechnungen mit PDF nach
   `mac_rechnung_status.json` - die App zeigt also immer den Stand vom
   letzten Mac-Durchlauf, nicht live.
2. Änderst du den Status im Archiv auf dem iPhone, schreibt die App das in
   `iphone_archiv_status_overrides.json` nach OneDrive - erst beim
   nächsten `import_from_iphone.py`-Lauf auf dem Mac wird das tatsächlich
   in die Tracking-Datei übernommen (danach exportiert Schritt 1 den neuen
   Stand sofort mit zurück, die Badge-Anzeige auf dem iPhone bestätigt sich
   also selbst beim nächsten Laden).

Kurz: `import_from_iphone.py` regelmäßig laufen lassen, damit beide
Richtungen aktuell bleiben - genau wie beim Nummern-Vorschlag unten.

### Nummern-Vorschlag kennt auch Mac-Rechnungen

Bei bestehender OneDrive-Verbindung liest die App zusätzlich
`mac_belegte_nummern.json` (wird vom Mac-Skript bei jeder Rechnung
automatisch aktualisiert) und bezieht die dort bereits vergebenen
Rechnungsnummern mit ein. Legst du also z.B. die vierte Rechnung eines
Jahres an, obwohl die ersten drei nur auf dem Mac existieren, schlägt die
App trotzdem korrekt "004" vor - nicht "001".

## Dateien in diesem Ordner

```
index.html      App-Oberfläche
style.css       Branding/Styling (Navy/Teal, an ASCM/PMI-M angelehnt, keine echten Logos)
app.js          Formular-Logik, Honorar-/Reisekosten-Berechnung (Appendix A), PDF, PIN-Sperre
manifest.json   PWA-Manifest (Name, Icons, Startverhalten)
sw.js           Service Worker (Offline-Fähigkeit)
icons/          App-Icons (selbst generiert, siehe make_icons.py)
make_icons.py   Erzeugt die Icons neu, falls du das Design ändern willst
```
