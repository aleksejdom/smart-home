// Gemeinsame Bühne für alle 3D-Szenen: Ladebalken, Vorschaubild, Pause außerhalb des Bildschirms.
import type { Camera, Scene, WebGLRenderer } from 'three';
import bibliothek from '../generated/three-lib.js?url';
import { $ } from '../scripts/util';

export type Three = typeof import('./three-lib');
export interface Szene {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: Camera;
  dirty: boolean;
  resize(w: number, h: number): void;
  enter?(): void;
}

const GROESSE = 560_000; // ungefähre Größe, falls der Server keine Länge nennt
let laden: Promise<Three> | undefined;
let stand = 0;
const horcher = new Set<(p: number) => void>();

function dreiLaden(melden: (p: number) => void) {
  horcher.add(melden);
  melden(stand);
  laden ??= (async () => {
    try {
      const r = await fetch(bibliothek);
      const gesamt = Number(r.headers.get('content-length')) || GROESSE;
      const leser = r.body!.getReader();
      let da = 0;
      for (;;) {
        const { done, value } = await leser.read();
        if (done) break;
        da += value.length;
        stand = Math.min(0.95, da / gesamt);
        horcher.forEach(f => f(stand));
      }
    } catch { /* der Import unten lädt die Datei dann selbst */ }
    return import(/* @vite-ignore */ bibliothek) as Promise<Three>;
  })();
  return laden;
}

export function buehne(el: HTMLElement, bauen: (c: Szene, T: Three) => void) {
  const balken = $('.laden', el);
  let begonnen = false, sichtbar = false, bild = 0;
  let c: Szene | undefined;

  const zeigen = (p: number) => {
    balken.setAttribute('aria-valuenow', String(Math.round(p * 100)));
    (balken.firstElementChild as HTMLElement).style.transform = `scaleX(${p})`;
  };
  const schleife = () => {
    bild = sichtbar && c ? requestAnimationFrame(schleife) : 0;
    if (c?.dirty) { c.dirty = false; c.renderer.render(c.scene, c.camera); }
  };

  async function start() {
    begonnen = true;
    const netz = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (netz?.saveData) { balken.hidden = true; return; }
    try {
      const T = await dreiLaden(zeigen);
      const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.75 : 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFShadowMap;
      renderer.toneMapping = T.NeutralToneMapping;
      const neu = { renderer, scene: new T.Scene(), dirty: true } as Szene;
      // Ein gedachter Raum mit Lichtflächen, der sich in Glas und Metall spiegelt
      const umgebung = new T.PMREMGenerator(renderer);
      neu.scene.environment = umgebung.fromScene(new T.RoomEnvironment(), 0.04).texture; umgebung.dispose();
      bauen(neu, T);
      renderer.domElement.setAttribute('aria-hidden', 'true');
      el.append(renderer.domElement);
      const groesse = () => {
        const { clientWidth: w, clientHeight: h } = el;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        neu.resize(w, h);
        // sofort zeichnen, sonst blitzt beim Ändern der Größe ein leeres Bild auf
        renderer.render(neu.scene, neu.camera);
      };
      new ResizeObserver(groesse).observe(el);
      groesse();
      c = neu;
      zeigen(1);
      el.classList.add('bereit');
      c.enter?.();
      if (sichtbar && !bild) schleife();
    } catch (fehler) {
      console.warn('3D nicht verfügbar, das Vorschaubild bleibt stehen.', fehler);
      balken.hidden = true;
    }
  }

  new IntersectionObserver(([e]) => {
    sichtbar = e.isIntersecting;
    if (sichtbar && !begonnen) void start();
    else if (sichtbar && c && !bild) schleife();
  }, { rootMargin: '80px' }).observe(el);
}

/** Malt eine kleine Textur mit Canvas */
export function textur(T: Three, b: number, h: number, malen: (x: CanvasRenderingContext2D) => void) {
  const f = Object.assign(document.createElement('canvas'), { width: b, height: h });
  malen(f.getContext('2d')!);
  const t = new T.CanvasTexture(f); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

interface Ziehen {
  bewegen(dx: number, dy: number, e: PointerEvent): void;
  tippen?(e: PointerEvent): void;
  anfang?(e: PointerEvent): void;
  ende?(): void;
}
/** Waagerecht ziehen dreht, senkrecht scrollt weiter (touch-action: pan-y im CSS). Kurzes Tippen zählt als Klick. */
export function ziehen(el: HTMLElement, { bewegen, tippen, anfang, ende }: Ziehen) {
  let id: number | null = null, x = 0, y = 0, weg = 0;
  el.addEventListener('pointerdown', e => {
    if ((e.target as Element).closest('button,input')) return;
    id = e.pointerId; x = e.clientX; y = e.clientY; weg = 0; anfang?.(e);
  });
  addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    const dx = e.clientX - x, dy = e.clientY - y;
    x = e.clientX; y = e.clientY; weg += Math.abs(dx) + Math.abs(dy);
    if (weg > 5) bewegen(dx, dy, e);
  });
  addEventListener('pointerup', e => {
    if (e.pointerId !== id) return;
    id = null; if (weg <= 5) tippen?.(e); ende?.();
  });
  addEventListener('pointercancel', e => { if (e.pointerId === id) { id = null; ende?.(); } });
}
