// Preiskalkulator. Alle Preise entstehen aus Stunden mal Stundensatz, Endpreise in Euro ohne Geräte.
// Kleinunternehmer nach § 19 UStG, deshalb kommt keine Umsatzsteuer dazu.
// Zum Anpassen reicht meist die erste Zahl. Stand: Dezember 2026.
// Alle Stunden sind Schätzungen vor dem ersten Projekt und sollen nach den ersten Aufträgen nachgezogen werden.
export const SAETZE = {
  stunde: 70,
  planung: { Wohnung: 4, Haus: 6, Unternehmen: 10 },
  // Kommt bei jedem Auftrag dazu: Anfahrt zählt zur Planung, der Rest zur Einrichtung
  rahmen: { anfahrt: 2, test: 2, einweisung: 1.5, korrekturen: 2 },
  grund: { 'Noch nichts': 6, KNX: 6, 'Gira X1': 2, 'Home Assistant': 2, 'Weiß ich nicht': 6 },
  jeRaum: { Licht: 0.5, Heizung: 0.5, Jalousien: 0.5 },
  pauschal: { Energieverbrauch: 4, 'Tür und Kamera': 3, 'Solar, Speicher und Wallbox': 6 },
  bestand: { 'Noch nichts': 1, KNX: 0.7, 'Gira X1': 0.5, 'Home Assistant': 0.5, 'Weiß ich nicht': 1 },
  oberflaeche: { grund: 5, jeRaum: 0.5, wand: 3 },
  abRaum: 10, // ab dem 11. Raum wiederholt sich vieles
  danach: 0.6,
  spanne: 1.25,
};

export const GEBAEUDE = ['Wohnung', 'Haus', 'Unternehmen'] as const;
export const WUENSCHE = ['Licht', 'Heizung', 'Jalousien', 'Energieverbrauch', 'Solar, Speicher und Wallbox', 'Tür und Kamera'] as const;
export const SYSTEME = ['Noch nichts', 'KNX', 'Gira X1', 'Home Assistant', 'Weiß ich nicht'] as const;
/** Ohne vorhandene Technik hängt der Aufwand zu stark von Geräten und Elektroarbeiten ab */
export const OHNE_PREIS: (typeof SYSTEME)[number] = 'Noch nichts';
export const BEDIENUNG = ['Handy und Tablet', 'Dazu ein Wandbildschirm'] as const;
export const RAEUME_MAX = 40;

export interface Auswahl {
  gebaeude: (typeof GEBAEUDE)[number];
  wuensche: (typeof WUENSCHE)[number][];
  system: (typeof SYSTEME)[number];
  bedienung: (typeof BEDIENUNG)[number];
  raeume: number;
}

/** Stunden für Planung, Einrichtung und Oberfläche */
export function stunden(a: Auswahl, S = SAETZE): [number, number, number] {
  const raeume = Math.min(a.raeume, S.abRaum) + Math.max(0, a.raeume - S.abRaum) * S.danach;
  const summe = (werte: Partial<Record<string, number>>) => a.wuensche.reduce((s, w) => s + (werte[w] ?? 0), 0);
  return [
    S.planung[a.gebaeude] + S.rahmen.anfahrt,
    S.grund[a.system] + summe(S.jeRaum) * raeume * S.bestand[a.system] + summe(S.pauschal) + S.rahmen.test + S.rahmen.einweisung + S.rahmen.korrekturen,
    S.oberflaeche.grund + S.oberflaeche.jeRaum * raeume + (a.bedienung === 'Dazu ein Wandbildschirm' ? S.oberflaeche.wand : 0),
  ];
}

export function richtpreis(a: Auswahl, S = SAETZE) {
  const teile = stunden(a, S).map(h => h * S.stunde);
  const summe = teile.reduce((x, y) => x + y, 0);
  const auf50 = (n: number) => Math.round(n / 50) * 50;
  return { teile, summe, von: auf50(summe), bis: auf50(summe * S.spanne), offen: a.system === OHNE_PREIS };
}

export const euro = (n: number) => Math.round(n).toLocaleString('de-DE');

/** Preis als Text, auch für die E-Mail */
export const preistext = (p: ReturnType<typeof richtpreis>) => (p.offen ? 'Preis nach Gespräch' : `${euro(p.von)} bis ${euro(p.bis)} €`);
