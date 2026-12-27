// Aufgeklapptes Haus. Räume lassen sich antippen, das Haus lässt sich drehen.
import type { BoxGeometry, Color, Group, Mesh, MeshStandardMaterial, PointLight } from 'three';
import { buehne, ziehen } from './buehne';
import { gsap, D } from '../scripts/util';

export type Szenenname = 'start' | 'morgen' | 'mittag' | 'feierabend' | 'nacht';
interface Stimmung { raeume: boolean[]; jalousie: number; sonne: number; himmel: number; farbe: string; heizung: number }
const SZENEN: Record<Szenenname, Stimmung> = {
  start: { raeume: [true, false, false, true], jalousie: 0, sonne: 2.6, himmel: 1.9, farbe: '#fff0dc', heizung: 21 },
  morgen: { raeume: [false, true, true, false], jalousie: 0, sonne: 2.6, himmel: 1.9, farbe: '#ffe6c8', heizung: 21 },
  mittag: { raeume: [false, false, false, false], jalousie: 0.5, sonne: 3.4, himmel: 2.3, farbe: '#ffffff', heizung: 18 },
  feierabend: { raeume: [true, true, false, false], jalousie: 0.25, sonne: 1.7, himmel: 1.35, farbe: '#ffb48a', heizung: 21 },
  nacht: { raeume: [false, false, false, false], jalousie: 1, sonne: 0.5, himmel: 0.85, farbe: '#a9a4ff', heizung: 17 },
};
export interface Hausstand { raeume: boolean[]; jalousie: number; heizung: number }

export function haus(el: HTMLElement, geaendert: (s: Hausstand) => void) {
  const stand: Hausstand = { raeume: [...SZENEN.start.raeume], jalousie: 0, heizung: 21 };
  let uhr: number | undefined;
  let api: { stunde(h: number): void; anwenden(s?: Stimmung, dauer?: number): void } | undefined;
  const hub = { v: 0 }, dreh = { v: 0 };

  buehne(el, (c, T) => {
    const W = 6, Z = 4.2, H = 1.55, t = 0.12;
    const wurzel = new T.Group();
    const stoff = (color: string, roughness = 0.95) => new T.MeshStandardMaterial({ color, roughness });
    const M = { schale: stoff('#fff4ee'), pflaume: stoff('#6b3f63'), rot: stoff('#e2553d'), holz: stoff('#d79a6b'), hell: stoff('#f7dfd8'), weiss: stoff('#ffffff'), solar: stoff('#3a1f41', 0.45), blatt: stoff('#5d8a5a'), glas: stoff('#cfe3ee', 0.3), lamelle: stoff('#fbe9e0') };
    type Kiste = Mesh<BoxGeometry, MeshStandardMaterial>;
    const kiste = (g: Group, x: number, y: number, z: number, w: number, h: number, d: number, m: MeshStandardMaterial): Kiste => {
      const k = new T.Mesh(new T.BoxGeometry(w, h, d), m);
      k.position.set(x + w / 2, y + h / 2, z + d / 2); k.castShadow = k.receiveShadow = true; g.add(k); return k;
    };
    interface Raum { boden: MeshStandardMaterial; wand: MeshStandardMaterial; lampe: MeshStandardMaterial; licht: PointLight; v: number }
    const raeume: Raum[] = [], jalousien: Group[] = [], treffer: Kiste[] = [], nummer = new Map<Kiste, number>();
    const merken = (k: Kiste, raum: number) => { treffer.push(k); nummer.set(k, raum); };

    function etage(y: number, erster: number, mitte: number) {
      const g = new T.Group(); g.position.y = y; wurzel.add(g);
      kiste(g, -t, -0.2, -t, W + t, 0.2, Z + t, M.schale);
      ([[0, mitte, erster], [mitte, W, erster + 1]] as const).forEach(([a, b, k]) => {
        const boden = stoff('#b98798'), wand = stoff('#a3708a'), w0 = a + 0.75, w1 = b - 0.75;
        merken(kiste(g, a, 0, 0, b - a, 0.02, Z, boden), k);
        // Rückwand mit Fensteröffnung
        ([[a, 0, w0 - a, H], [w1, 0, b - w1, H], [w0, 0, w1 - w0, 0.5], [w0, 1.3, w1 - w0, H - 1.3]] as const)
          .forEach(([x, yy, w, h]) => merken(kiste(g, x, yy, -t, w, h, t, wand), k));
        kiste(g, w0, 0.5, -0.09, w1 - w0, 0.8, 0.03, M.glas);
        const jal = new T.Group(); jal.position.set(w0, 1.3, 0.02); g.add(jal);
        for (let i = 0; i < 7; i++) kiste(jal, 0, -0.114 * (i + 1), 0, w1 - w0, 0.095, 0.03, M.lamelle);
        jalousien.push(jal);
        if (a === 0) merken(kiste(g, -t, 0, 0, t, H, Z, wand), k);
        const cx = (a + b) / 2, lampe = stoff('#6b3f63');
        const kugel = new T.Mesh(new T.SphereGeometry(0.15, 24, 16), lampe); kugel.position.set(cx, 1.08, 2.2); g.add(kugel);
        kiste(g, cx - 0.012, 1.2, 2.188, 0.024, H - 1.2, 0.024, M.pflaume);
        const licht = new T.PointLight('#ffc766', 0, 5.5, 1.5); licht.position.set(cx, 1.15, 2.2); g.add(licht);
        raeume[k] = { boden, wand, lampe, licht, v: 0 };
      });
      kiste(g, mitte - 0.05, 0, 0, 0.1, H, 1.7, M.schale);
      return g;
    }
    const unten = etage(0, 0, 3.1), oben = etage(H + 0.2, 2, 3.1), dach = new T.Group(); wurzel.add(dach);
    // Wohnen, Küche
    kiste(unten, 0.3, 0, 0.6, 0.85, 0.32, 2.2, M.rot); kiste(unten, 0.15, 0, 0.6, 0.22, 0.72, 2.2, M.rot);
    kiste(unten, 1.6, 0, 1.3, 0.8, 0.25, 1, M.holz); kiste(unten, 2.5, 0, 3.4, 0.3, 0.3, 0.3, M.hell); kiste(unten, 2.55, 0.3, 3.45, 0.2, 0.45, 0.2, M.blatt);
    kiste(unten, 3.4, 0, 0.1, 2.4, 0.62, 0.6, M.hell); kiste(unten, 4, 0.44, 2, 1.3, 0.07, 0.9, M.holz);
    [[4.05, 2.05], [5.15, 2.05], [4.05, 2.75], [5.15, 2.75]].forEach(([x, z]) => kiste(unten, x, 0, z, 0.09, 0.44, 0.09, M.holz));
    kiste(unten, 4.2, 0, 3.15, 0.35, 0.3, 0.35, M.rot); kiste(unten, 4.8, 0, 3.15, 0.35, 0.3, 0.35, M.rot);
    // Schlafen, Büro
    kiste(oben, 0.3, 0, 0.6, 2, 0.3, 1.5, M.hell); kiste(oben, 0.35, 0.3, 0.7, 0.45, 0.12, 1.3, M.weiss); kiste(oben, 1, 0.3, 0.58, 1.32, 0.08, 1.54, M.rot); kiste(oben, 0.4, 0, 2.9, 1.5, 0.5, 0.5, M.holz);
    kiste(oben, 3.6, 0.5, 0.35, 1.8, 0.07, 0.75, M.holz);
    [[3.65, 0.4], [5.25, 0.4], [3.65, 0.98], [5.25, 0.98]].forEach(([x, z]) => kiste(oben, x, 0, z, 0.08, 0.5, 0.08, M.holz));
    kiste(oben, 4.1, 0.6, 0.45, 0.8, 0.45, 0.06, M.pflaume); kiste(oben, 4.25, 0, 1.4, 0.5, 0.4, 0.5, M.rot); kiste(oben, 5.3, 0, 2.6, 0.5, 1.1, 1.2, M.hell);
    // Dach mit Solarmodulen
    kiste(dach, -t, 0, -t, W + t, 0.2, Z + t, M.schale);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) kiste(dach, 0.35 + i * 1.8, 0.3, 0.35 + j * 1.8, 1.6, 0.06, 1.45, M.solar).rotation.x = 0.1;

    const grund = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShadowMaterial({ opacity: 0.2, color: '#2c1830' }));
    grund.rotation.x = -Math.PI / 2; grund.position.y = -0.21; grund.receiveShadow = true; c.scene.add(grund);
    wurzel.position.set(-W / 2, 0, -Z / 2);
    const teller = new T.Group(); teller.add(wurzel); c.scene.add(teller);

    const himmel = new T.HemisphereLight('#ffffff', '#d99a94', 1.9), sonne = new T.DirectionalLight('#fff0dc', 2.6);
    sonne.position.set(6, 11, 7); sonne.castShadow = true; sonne.shadow.mapSize.set(1024, 1024); sonne.shadow.radius = 4; sonne.shadow.bias = -0.0008; sonne.shadow.normalBias = 0.03;
    Object.assign(sonne.shadow.camera, { left: -10, right: 10, top: 11, bottom: -10, far: 34 });
    c.scene.add(himmel, sonne);

    const kamera = new T.OrthographicCamera(); c.camera = kamera;
    const ziel = new T.Vector3();
    c.resize = (w, h) => {
      const a = w / h, hoch = Math.max(10.4, 8.7 / a);
      Object.assign(kamera, { top: hoch / 2, bottom: -hoch / 2, left: (-hoch * a) / 2, right: (hoch * a) / 2, near: -20, far: 60 });
      kamera.updateProjectionMatrix();
    };
    const stellen = () => {
      oben.position.y = H + 0.2 + hub.v * 1.25; dach.position.y = 2 * (H + 0.2) - 0.2 + hub.v * 2.75;
      teller.rotation.y = dreh.v; ziel.y = 1.75 + hub.v * 1.15;
      kamera.position.set(10, 9.2 + ziel.y, 10); kamera.lookAt(ziel); c.dirty = true;
    };
    const F = (x: string): Color => new T.Color(x);
    const bodenAus = F('#b98798'), bodenAn = F('#ffd25e'), wandAus = F('#a3708a'), wandAn = F('#ffe6a0'), lampeAus = F('#6b3f63'), lampeAn = F('#fff6d8');
    const malen = (r: Raum) => {
      r.boden.color.lerpColors(bodenAus, bodenAn, r.v); r.wand.color.lerpColors(wandAus, wandAn, r.v); r.lampe.color.lerpColors(lampeAus, lampeAn, r.v);
      r.lampe.emissive.copy(lampeAn).multiplyScalar(r.v * 0.8); r.licht.intensity = 5 * r.v; c.dirty = true;
    };
    const jal = { v: 0 };
    const jalousie = () => { jalousien.forEach(b => b.children.forEach((l, i) => { l.position.y = -0.114 * (i + 1) * Math.max(jal.v, 0.12) + 0.0475; })); c.dirty = true; };
    const neu = () => { c.dirty = true; };
    jalousie(); stellen(); raeume.forEach(malen);

    api = {
      stunde(h) { const a = ((h - 6) / 12) * Math.PI, y = Math.max(0, Math.sin(a)); gsap.to(sonne.position, { x: Math.cos(a) * -5 + 3, y: 9 + y * 4, duration: D(0.5), overwrite: true, onUpdate: neu }); },
      anwenden(s, dauer = 0.8) {
        raeume.forEach((r, i) => gsap.to(r, { v: stand.raeume[i] ? 1 : 0, duration: D(dauer * 0.6), delay: D(s ? i * 0.07 : 0), overwrite: true, onUpdate: () => malen(r) }));
        gsap.to(jal, { v: stand.jalousie, duration: D(dauer), overwrite: true, onUpdate: jalousie });
        if (!s) return;
        const k = F(s.farbe);
        gsap.to(sonne, { intensity: s.sonne, duration: D(dauer), overwrite: true, onUpdate: neu });
        gsap.to(himmel, { intensity: s.himmel, duration: D(dauer), overwrite: true });
        gsap.to(sonne.color, { r: k.r, g: k.g, b: k.b, duration: D(dauer), overwrite: true });
      },
    };
    c.enter = () => {
      api!.anwenden(SZENEN[name]); if (uhr != null) api!.stunde(uhr);
      gsap.fromTo(hub, { v: 0 }, { v: 1, duration: D(1.5), ease: 'expo.inOut', onUpdate: stellen });
      gsap.fromTo(dreh, { v: -0.5 }, { v: 0, duration: D(1.7), ease: 'expo.out', onUpdate: stellen });
    };

    const strahl = new T.Raycaster(), p = new T.Vector2();
    const raumBei = (e: PointerEvent) => {
      const b = el.getBoundingClientRect(); p.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2);
      strahl.setFromCamera(p, kamera);
      const erster = strahl.intersectObjects(treffer)[0];
      return erster && nummer.get(erster.object as Kiste);
    };
    ziehen(el, {
      bewegen: dx => { gsap.killTweensOf(dreh); dreh.v = Math.max(-0.62, Math.min(0.62, dreh.v + dx * 0.006)); stellen(); },
      tippen: e => { const k = raumBei(e); if (k != null) schalten(k); },
      ende: () => { gsap.to(dreh, { v: 0, duration: D(1.6), delay: D(1.2), ease: 'power3.inOut', onUpdate: stellen }); },
    });
    el.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !e.buttons) el.style.cursor = raumBei(e) != null ? 'pointer' : 'grab'; });
  });

  let name: Szenenname = 'start';
  const melden = () => geaendert(stand);
  function schalten(k: number) { stand.raeume[k] = !stand.raeume[k]; api?.anwenden(); melden(); }
  function szene(n: Szenenname) {
    const s = SZENEN[(name = n)];
    stand.raeume = [...s.raeume]; stand.jalousie = s.jalousie; stand.heizung = s.heizung;
    api?.anwenden(s, 1); melden();
  }
  melden();
  return { schalten, szene, stunde(h: number) { uhr = h; api?.stunde(h); } };
}
