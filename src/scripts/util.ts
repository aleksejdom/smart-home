import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
// Die Adressleiste am Handy ändert die Fensterhöhe. Das soll keine Animation springen lassen.
ScrollTrigger.config({ ignoreMobileResize: true });
export { gsap, ScrollTrigger };

type Wurzel = Document | Element;
/** Findet ein Element, das es sicher gibt */
export const $ = <T extends Element = HTMLElement>(s: string, r: Wurzel = document) => r.querySelector(s) as T;
export const $$ = <T extends Element = HTMLElement>(s: string, r: Wurzel = document) => [...r.querySelectorAll<T>(s)];

const ruhe = matchMedia('(prefers-reduced-motion: reduce)');
export const ruhig = () => ruhe.matches;
/** Dauer einer Animation, bei „Bewegung reduzieren“ null */
export const D = (s: number) => (ruhig() ? 0 : s);

export const de = (n: number, stellen = 0) => n.toLocaleString('de-DE', { minimumFractionDigits: stellen, maximumFractionDigits: stellen });
export const druck = (b: Element, an: unknown) => b.setAttribute('aria-pressed', String(!!an));
export const istAn = (b: Element) => b.getAttribute('aria-pressed') === 'true';
export const fuellen = (r: HTMLInputElement) => r.style.setProperty('--f', ((+r.value - +r.min) / (+r.max - +r.min)) * 100 + '%');
