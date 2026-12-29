import type { APIRoute } from 'astro';
import { SITE } from '../data/site';
import { SAETZE } from '../lib/preise';

// Kurzfassung der Website für KI-Suchen (llms.txt). Nur Aussagen, die auch auf den Seiten stehen.
export const GET: APIRoute = ({ site }) => {
  const u = (p: string) => new URL(p, site).href;
  const text = `# ${SITE.name}

> ${SITE.name} plant und richtet Gebäudesteuerung mit Visualisierung ein: Licht, Heizung, Jalousien und Energie auf einer Oberfläche für Handy, Tablet und Wandbildschirm. Einzelunternehmen von ${SITE.inhaber}, tätig im ${SITE.region} (Baden-Württemberg).

## Angebot

- Beratung und Planung vor Ort, für Privathäuser und für Unternehmen
- Auswahl von Geräten, die zueinander passen
- Einrichtung der Steuerung und Gestaltung der Oberfläche (Visualisierung)
- Heizpläne und Auswertungen, die zeigen, wo Energie gespart werden kann
- Abstimmung mit dem Elektrofachbetrieb. Elektroarbeiten führt immer der Elektrofachbetrieb aus, nicht ${SITE.name}.

## Systeme

- KNX: Standard, über den Geräte verschiedener Hersteller miteinander sprechen. Braucht eine eigene Leitung, passt zu Neubau und Sanierung.
- Gira X1: fertiges Gerät für den Schaltschrank mit eigener App.
- Home Assistant: freie Software, die Geräte vieler Hersteller auf eine Oberfläche bringt, auch per Funk im Altbau.

## Preise

- Abgerechnet wird nach Aufwand mit ${SAETZE.stunde} € pro Stunde. Nach § 19 UStG wird keine Umsatzsteuer berechnet.
- Der Preisrechner auf der Startseite nennt einen Richtpreis ohne Angabe persönlicher Daten.
- Geräte und Arbeiten des Elektrobetriebs kommen dazu.

## Seiten

- [Startseite](${u('/')}): Gebäudesteuerung und Visualisierung, Demo zum Ausprobieren, Heizplan, Preisrechner, Anfrage
- [Privathaus](${u('/privathaus/')}): Haussteuerung einfach erklärt
- [Unternehmen](${u('/unternehmen/')}): Gebäudeautomation für Büro, Lager und Verkauf
- [KNX Visualisierung](${u('/knx-visualisierung/')}): Oberfläche für bestehende KNX-Anlagen, Gira X1 und Home Assistant im Vergleich
- [Senioren](${u('/senioren/')}): Smart Home für ältere Menschen, Licht per Bewegungsmelder, Heizung nach dem eigenen Tag, einfache Bedienung
- [Elektrobetriebe](${u('/elektrobetriebe/')}): Visualisierung als Partner von Elektrobetrieben, auf Wunsch unter deren Namen, dazu Websites für Elektrobetriebe

## Kontakt

- E-Mail: ${SITE.mail}
- Telefon: ${SITE.telefon}
- Anschrift: ${SITE.strasse}, ${SITE.plz} ${SITE.ort}
- [Anfrage](${u('/#anfrage')})
`;
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
