// Kleine Rechenaufgabe gegen automatische Einträge. Der Server unterschreibt die Aufgabe, damit niemand sich selbst eine stellt.
import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

const GEHEIM = randomBytes(32), GILT = 30 * 60_000;
const benutzt = new Map<string, number>();
const zeichen = (a: number, b: number, t: number) => createHmac('sha256', GEHEIM).update(`${a}+${b}@${t}`).digest('hex');

export function neueAufgabe() {
  const a = randomInt(2, 10), b = randomInt(1, 10), t = Date.now();
  return { a, b, t, s: zeichen(a, b, t) };
}

/** Prüft Unterschrift, Alter und Ergebnis. Jede Aufgabe gilt nur einmal. */
export function geloest(x: unknown, einloesen = true) {
  if (!x || typeof x !== 'object') return false;
  const { a, b, t, s, ergebnis } = x as Record<string, unknown>;
  if (![a, b, t].every(Number.isInteger) || typeof s !== 'string' || s.length !== 64) return false;
  const jetzt = Date.now(), soll = Buffer.from(zeichen(a as number, b as number, t as number)), ist = Buffer.from(s);
  for (const [k, zeit] of benutzt) if (jetzt - zeit > GILT) benutzt.delete(k);
  if (soll.length !== ist.length || !timingSafeEqual(soll, ist) || jetzt - (t as number) > GILT || benutzt.has(s)) return false;
  if (String(ergebnis).trim() !== String((a as number) + (b as number))) return false;
  if (einloesen) benutzt.set(s, jetzt);
  return true;
}
