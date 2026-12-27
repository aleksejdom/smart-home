import type { APIRoute } from 'astro';
export const prerender = false;
// Coolify fragt hier nach, ob die Website läuft
export const GET: APIRoute = () => new Response('ok', { headers: { 'cache-control': 'no-store' } });
