# MatheSnack 1.2.0 – Änderungen

Version 1.2.0 · versionCode 10200 · iOS-Build 10201

## Neu: zwei Wege für die Klasse

Die Spielauswahl der Lehrkraft hat jetzt zwei Gruppen:

- **📱 Per QR-Code:** Jede/r spielt in der App. Für Schülerinnen und
  Schüler bleibt alles kostenlos.
- **📽️ Am Beamer:** Ohne Schülergeräte. Die Aufgaben stehen am Beamer, die
  Antworten auf einem Zettel, die Auflösung geht mit Bewegung.

### 📝 Kopfrechen-Runde (neues Spiel, Lehrkraft-Paket mit 3 Probestarts)
- 5, 10, 15 oder 20 Aufgaben stehen groß am Beamer. Je Aufgabe 10 bis 60 s oder „von Hand weiter“.
- Steuerung mit Fernbedienung oder Tastatur: → weiter, ← zurück, Leertaste Pause.
  Wenn die App in den Hintergrund geht, hält die Zeit an.
- „Stifte weg!“ → Auflösung **einzeln mit Bewegung** (richtig → kurz aufstehen,
  falsch → sitzen bleiben und verbessern) oder **alle Lösungen auf einmal**.
- **Bewegung bei der Auflösung einstellbar:** 🧍 Aufstehen oder 👍 Daumen hoch/runter
  (leise, z. B. für enge Räume). Einstellbar auf der Spielseite und direkt bei
  „Stifte weg!“; die App merkt sich die Wahl auf dem Gerät.
- Direkt am Spiel gibt es den passenden Antwortzettel als PDF.

### 🎯 Bingo mit Papierkarten
- Die App erstellt 10 bis 60 verschiedene, nummerierte Karten als PDF, 4 Karten
  je A4-Seite. Auf jeder Karte steht der Spielcode.
- Die Spielleitung bekommt den Knopf **„Papierkarte prüfen“**. Die Lehrkraft
  gibt die Kartennummer ein und sieht sofort, welche Felder schon gezogen sind
  und ob eine Reihe vollständig ist.
- **„Ergebnisse zum Eintragen“**: Für leere Karten sieht die Klasse vorher alle
  möglichen Ergebnisse.
- Gedruckte Karten lassen sich später weiterspielen: Dazu gibt es den Knopf
  „Zuletzt gedruckte Karten öffnen“ oder man gibt den Spielcode ein.

### 🖨️ Zettelvorlagen (frei, ohne Paket)
- Antwortzettel 1–10 (4 je Seite) und 1–20 (2 je Seite), mit Name, Datum,
  Kästchen zum Abhaken und „Richtig: __ / n“.
- Leere Bingo-Karten 3 × 3 und 4 × 4 (4 je Seite).
- Einmal drucken, beliebig kopieren.

## Verbessert: QR-Code präsentieren (Einstiegsspiele)
- **„Aufgaben & Lösungen“** für die Besprechung. Bei der Fehlersuche sieht
  man alle Runden mit den falschen Rechnungen und der richtigen Lösung. Beim
  Sprint sieht man die ersten 20 Aufgaben in der Reihenfolge, die alle Geräte
  zeigen. Bei Memory, Domino und Zuordnen sieht man alle Paare.
- **Zeit für die Klasse:** Ein Timer für 2, 3 oder 5 Minuten steht neben dem
  QR-Code. Am Ende kommt ein Gong.

## Fehler behoben
1. **Schnelle Tipps gingen verloren.** Der Schutz gegen Doppeltipp-Zoom hat jeden
   zweiten Tipp innerhalb von 0,35 s verworfen. Davon betroffen waren die zweite
   Memory-Karte, die nächste Sprint-Antwort sowie Domino und Bingo. Jetzt gilt
   der Schutz nur außerhalb von Knöpfen. Dort verhindert CSS das Zoomen bereits.
2. **Versehentliches Verlassen:** „‹ Start“ und die Android-Zurück-Taste fragen
   jetzt nach, solange eine Bingo-Spielleitung, Kopfrechen-Runde, Move & Brain oder
   „Schiffe: Klasse gegen Lehrkraft“ läuft.
3. **Codes aus neueren Versionen:** Bisher hieß es „Code stimmt nicht“ oder „kein
   MatheSnack-Code“. Jetzt erscheint „Bitte die App aktualisieren“. Das ist wichtig,
   sobald Lehrkräfte mit 1.3 neue Spiele zeigen und Kinder noch 1.2 haben.
4. **Bildschirm-Sperre (Browser/Entwicklung):** Beim Wechsel vom QR-Code zur
   Spielleitung ging die Wach-Sperre verloren. Die alte Sperre wird jetzt erst
   vergessen und dann freigegeben.
5. **Kauf wiederherstellen:** Kam die Bestätigung des Stores erst nach der Meldung
   „Kein Kauf gefunden“, blieb diese Meldung neben „Paket freigeschaltet“ stehen.
6. **Dialoge auf kleinen Handys** sind jetzt scrollbar und nicht mehr abgeschnitten.
7. **Rallye-Daten wachsen nicht mehr unbegrenzt.** Auf Klassengeräten bleiben nur
   die letzten 12 Rallyes gespeichert.
8. **Schiffe versenken (allein/zu zweit):** Man kann jetzt auch direkt ins
   Koordinatensystem tippen, nicht nur +/−.

9. **QR-Code auf dem iPad im Hochformat (seit 1.1):** Bei Fensterbreiten zwischen
   801 und etwa 960 px (iPad, iPad Air, iPad Pro 11″ hochkant) lief der QR-Code
   links aus dem Bild. Jetzt stehen QR-Code und Infos dort untereinander. Ab
   981 px stehen sie nebeneinander, und der QR-Code wird so verkleinert, dass
   beides passt. Geprüft habe ich 13 Bildschirmgrößen vom iPhone SE bis Full HD.
   Außerdem habe ich alle 29 Bildschirme der App bei 5 Größen auf Deutsch und
   Englisch auf Überlauf geprüft (Build 10201).

## Technik
- Neue Datei `www/js/runde.js`. Sie wird vor `games.js` geladen.
  `validate.js` prüft die Reihenfolge.
- Das neue Spiel steht **hinten** in `GAMES` (Index 9). Bestehende Spielcodes
  bleiben gültig. Die Fehlersuche liefert für alte Codes dieselben Runden wie
  in 1.1, weil der Zufallsablauf in `fehlerRounds()` unverändert ist.
- `validate.js`: neue Prüfungen für Kopfrechen-Runde (alle Themen),
  Papier-Bingo (Karten verschieden, Prüfung korrekt), Fehlersuche-Lösungen
  und Codes neuerer Versionen. Insgesamt sind es 122 571 Prüfungen, 0 Fehler.
- `smoketest.js`: 29 neue Abläufe (insgesamt 120), unter anderem schnelle Touch-Tipps,
  Kopfrechen-Runde mit Fernbedienungstasten, die Rückfrage beim Verlassen,
  alle PDFs mit Seitenzahl, Papierkarte prüfen und den Abgleich der
  Lösungsübersicht mit den Schülergeräten. Alles grün.
- STORE-TEXTE.md enthält neue Beschreibungen und einen Text für „Was ist neu“.

## Entscheidungen (geklärt am 12.12.2026)
- Kopfrechen-Runde und Bingo-Papierkarten gehören zum Lehrkraft-Paket (je 3 Probestarts).
  Zettelvorlagen bleiben frei.
- Bewegung bei der Auflösung ist einstellbar (Aufstehen / Daumen).
- Android: Es bleibt bei der Hinweisseite mit „In MatheSnack öffnen“ (ein Tipp mehr);
  keine App-Links.

## Endcheck
- Gezielte Randfall-Tests: Zeitmodus mit automatischem Weiterschalten, Leertaste
  pausiert auch dann, wenn ein Knopf den Fokus hat (vorher hätte sie „Weiter“
  ausgelöst), Pause im Hintergrund, Rückkehr zu den Aufgaben, Aufgabenbank mit
  weniger Aufgaben, alle 13 Themen, Englisch und Dunkelmodus, Dialog auf einem
  360 × 640-Handy.
- PDF-Größe: 60 Bingokarten (15 Seiten) sind jetzt rund 2,2 MB groß. Vorlagen und
  Karten werden etwas stärker komprimiert, damit das Teilen-Menü auch auf
  älteren Geräten nicht hängt.

## Offen / Empfehlungen für später
- „Nochmal“ und „Neue Aufgaben“ auf dem Ergebnisbildschirm von Beamer-Spielen
  (Move & Brain, Kopfrechen-Runde) verbrauchen keinen weiteren Probestart.
  Das war schon in 1.1 so und ist bewusst großzügig.
