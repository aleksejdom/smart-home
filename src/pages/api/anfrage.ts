import type { APIRoute } from 'astro';
import nodemailer from 'nodemailer';
import { BEDIENUNG, GEBAEUDE, RAEUME_MAX, SYSTEME, WUENSCHE, euro, richtpreis, type Auswahl } from '../../lib/preise';
import { geloest } from '../../lib/aufgabe';

export const prerender = false;

const antwort = (status: number, fehler?: string) => new Response(JSON.stringify(fehler ? { fehler } : { ok: true }), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const einzeilig = (x: unknown, max: number) => (typeof x === 'string' ? x.replace(/[\r\n\t]+/g, ' ').trim().slice(0, max) : '');
const aus = <T extends string>(liste: readonly T[], x: unknown) => liste.find(w => w === x);

// Höchstens fünf Anfragen je Adresse in zehn Minuten. Danach ist die Adresse wieder vergessen.
const FENSTER = 600_000, MAX = 5;
const zuletzt = new Map<string, number[]>();
function zuViele(ip: string) {
  const jetzt = Date.now();
  for (const [k, zeiten] of zuletzt) if (jetzt - zeiten[zeiten.length - 1] > FENSTER) zuletzt.delete(k);
  const zeiten = (zuletzt.get(ip) ?? []).filter(t => jetzt - t < FENSTER);
  if (zeiten.length >= MAX) return true;
  zuletzt.set(ip, [...zeiten, jetzt]);
  return false;
}
setInterval(() => { const jetzt = Date.now(); for (const [k, z] of zuletzt) if (jetzt - z[z.length - 1] > FENSTER) zuletzt.delete(k); }, 60_000).unref();

export const POST: APIRoute = async ({ request, clientAddress }) => {
  // Nur Anfragen von der eigenen Website
  const herkunft = request.headers.get('origin'), host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (!herkunft || !host || !URL.canParse(herkunft) || new URL(herkunft).host !== host) return antwort(403, 'herkunft');
  if (!request.headers.get('content-type')?.startsWith('application/json')) return antwort(415, 'format');

  const roh = await request.text();
  if (roh.length > 20_000) return antwort(413, 'groesse');
  let d: Record<string, unknown>;
  try { d = JSON.parse(roh); } catch { return antwort(400, 'format'); }
  if (!d || typeof d !== 'object') return antwort(400, 'format');

  // Automatische Einträge füllen das versteckte Feld aus oder sind schneller als jeder Mensch
  if (d.website || !(Number(d.dauer) > 2500)) return antwort(200);

  // Der Proxy hängt die echte Adresse hinten an
  const ip = request.headers.get('x-forwarded-for')?.split(',').pop()?.trim() || clientAddress;
  if (zuViele(ip)) return antwort(429, 'zu-oft');
  if (!geloest(d.aufgabe)) return antwort(422, 'aufgabe');

  const name = einzeilig(d.name, 100), mail = einzeilig(d.mail, 200), text = typeof d.text === 'string' ? d.text.trim().slice(0, 3000) : '';
  const gebaeude = aus(GEBAEUDE, d.gebaeude), system = aus(SYSTEME, d.system), bedienung = aus(BEDIENUNG, d.bedienung), raeume = Number(d.raeume);
  if (!name || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(mail) || !gebaeude || !system || !bedienung || !Number.isInteger(raeume) || raeume < 1 || raeume > RAEUME_MAX) return antwort(422, 'angaben');
  const a: Auswahl = { gebaeude, system, bedienung, raeume, wuensche: WUENSCHE.filter(w => Array.isArray(d.wuensche) && d.wuensche.includes(w)) };


  const { SMTP_HOST, SMTP_PORT = '465', SMTP_USER, SMTP_PASS, ANFRAGE_VON, ANFRAGE_AN } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !ANFRAGE_AN) { console.error('Anfrageformular: SMTP ist nicht eingerichtet.'); return antwort(503, 'versand'); }

  const p = richtpreis(a);
  try {
    await nodemailer.createTransport({ host: SMTP_HOST, port: Number(SMTP_PORT), secure: SMTP_PORT === '465', requireTLS: SMTP_PORT !== '465', auth: { user: SMTP_USER, pass: SMTP_PASS }, connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 15_000 }).sendMail({
      from: { name: 'HausVisu Website', address: ANFRAGE_VON || SMTP_USER }, to: ANFRAGE_AN, replyTo: { name, address: mail },
      subject: `Anfrage von ${name}: ${a.gebaeude}, ${euro(p.von)} bis ${euro(p.bis)} €`,
      text: [`Name: ${name}`, `E-Mail: ${mail}`, '', `Gebäude: ${a.gebaeude}`, `Räume: ${a.raeume}`, `Steuern: ${a.wuensche.join(', ') || 'noch offen'}`, `Vorhanden: ${a.system}`, `Bedienung: ${a.bedienung}`, `Richtpreis: ${euro(p.von)} bis ${euro(p.bis)} €`, '', 'Nachricht:', text || '(keine)'].join('\n'),
    });
  } catch (fehler) { console.error('Anfrageformular: Versand fehlgeschlagen.', (fehler as Error).message); return antwort(502, 'versand'); }
  return antwort(200);
};
