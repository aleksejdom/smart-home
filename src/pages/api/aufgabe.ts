import type { APIRoute } from 'astro';
import { neueAufgabe } from '../../lib/aufgabe';
export const prerender = false;
// Stellt die Rechenaufgabe für das Anfrageformular
export const GET: APIRoute = () => new Response(JSON.stringify(neueAufgabe()), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
