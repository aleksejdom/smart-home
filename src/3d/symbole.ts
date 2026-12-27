// Sechs Gegenstände für die Leistungen, die auf einem Sockel wechseln
import type { BufferGeometry, Group, Material } from 'three';
import { baukasten } from './baukasten';
import { buehne, textur, ziehen, type Three } from './buehne';
import { gsap, D } from '../scripts/util';

export function formen(T: Three): Group[] {
  const { stoff, lack } = baukasten(T), B = T.RoundedBoxGeometry;
  const creme = lack('#fff3e6', 0.35), rot = lack('#e2553d', 0.32), gelb = lack('#ffc53d', 0.35), petrol = lack('#13696d', 0.3), pflaume = lack('#3a2042', 0.28), gruen = lack('#5fae7b', 0.35);
  const metall = stoff('#f1edf4', 0.34, 0.55), papier = stoff('#fffdf8', 0.8), glut = new T.MeshBasicMaterial({ color: '#fff0b8' });
  const bild = (b: number, h: number, malen: (x: CanvasRenderingContext2D) => void) => new T.MeshBasicMaterial({ map: textur(T, b, h, malen) });
  const teil = (g: Group, form: BufferGeometry, m: Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const n = new T.Mesh(form, m); n.position.set(x, y, z); n.rotation.set(rx, ry, rz); n.castShadow = n.receiveShadow = true; g.add(n); return n; };
  const dreh = (p: number[][]) => new T.LatheGeometry(p.map(([r, h]) => new T.Vector2(r, h)), 64);
  const neu = () => new T.Group(), Q = Math.PI / 2;

  // Geräte vernetzen: eine Zentrale, vier Geräte an Kabeln
  const netz = neu();
  teil(netz, new B(0.95, 0.95, 0.42, 6, 0.16), petrol); teil(netz, new T.TorusGeometry(0.24, 0.05, 16, 48), gelb, 0, 0, 0.23); teil(netz, new T.SphereGeometry(0.1, 24, 16), glut, 0, 0, 0.22);
  ([[-0.92, 0.78, rot], [0.92, 0.78, gelb], [-0.92, -0.78, creme], [0.92, -0.78, pflaume]] as const).forEach(([x, y, m], i) => {
    const sx = Math.sign(x), sy = Math.sign(y);
    teil(netz, new T.TubeGeometry(new T.CatmullRomCurve3([[0.4 * sx, 0.18 * sy, 0], [0.66 * sx, 0.2 * sy, 0.14], [0.78 * sx, 0.5 * sy, 0.1], [x, y, 0]].map(q => new T.Vector3(...(q as [number, number, number])))), 40, 0.055, 14), i % 3 ? pflaume : creme);
    teil(netz, new B(0.62, 0.62, 0.3, 6, 0.13), m, x, y); teil(netz, i % 2 ? new T.TorusGeometry(0.12, 0.035, 12, 36) : new T.SphereGeometry(0.11, 24, 16), i === 2 ? rot : i === 1 ? pflaume : creme, x, y, 0.16);
  });

  // Oberfläche gestalten: Tablet mit Übersicht, davor ein Handy
  const geraete = neu(), tafel = (g: Group, b: number, h: number, malen: (x: CanvasRenderingContext2D) => void) => {
    teil(g, new B(b, h, 0.12, 6, 0.055), pflaume); teil(g, new B(b + 0.03, h + 0.03, 0.07, 5, 0.035), metall, 0, 0, -0.03);
    const n = teil(g, new T.PlaneGeometry(b - 0.13, h - 0.13), bild(Math.round(b * 300), Math.round(h * 300), malen), 0, 0, 0.0615); n.castShadow = false;
  };
  const grund = (x: CanvasRenderingContext2D) => { const { width: b, height: h } = x.canvas, v = x.createLinearGradient(0, 0, b, h); v.addColorStop(0, '#1d6a6e'); v.addColorStop(0.55, '#59305c'); v.addColorStop(1, '#e2553d'); x.fillStyle = v; x.fillRect(0, 0, b, h); return [b, h]; };
  const feld = (x: CanvasRenderingContext2D, a: number, b: number, c: number, d: number, f: string) => { x.fillStyle = f; x.beginPath(); x.roundRect(a, b, c, d, 22); x.fill(); };
  tafel(geraete, 2.25, 1.6, x => {
    grund(x); feld(x, 34, 34, 280, 260, '#fff3e633'); x.lineCap = 'round'; x.lineWidth = 26; x.strokeStyle = '#ffffff40'; x.beginPath(); x.arc(174, 172, 82, 2.36, 7.07); x.stroke(); x.strokeStyle = '#ffd25e'; x.beginPath(); x.arc(174, 172, 82, 2.36, 5.6); x.stroke();
    feld(x, 336, 34, 146, 122, '#ffd25e'); feld(x, 500, 34, 142, 122, '#fff3e633'); feld(x, 336, 174, 306, 120, '#fff3e633'); feld(x, 34, 316, 608, 130, '#fff3e633');
    [40, 66, 52, 88, 74, 96, 60, 82].forEach((h, i) => feld(x, 66 + i * 70, 434 - h, 46, h, i === 5 ? '#ffd25e' : '#ff9a73')); feld(x, 366, 220, 246, 26, '#ffffff40'); feld(x, 366, 220, 160, 26, '#ffd25e');
  });
  const handy = neu(); tafel(handy, 0.78, 1.45, x => { grund(x); feld(x, 24, 40, 186, 150, '#ffd25e'); feld(x, 24, 208, 86, 90, '#fff3e640'); feld(x, 124, 208, 86, 90, '#fff3e640'); feld(x, 24, 316, 186, 90, '#fff3e640'); });
  handy.position.set(0.95, -0.3, 0.5); handy.rotation.y = -0.22; geraete.children.forEach(k => { k.position.x -= 0.25; k.position.y += 0.12; }); geraete.add(handy);

  // Energieplan: Anzeige von sparsam bis hoch
  const anzeige = neu();
  teil(anzeige, dreh([[0, -0.2], [1.12, -0.2], [1.22, -0.12], [1.22, 0.12], [1.14, 0.2], [1.04, 0.2], [1, 0.12], [0, 0.12]]), pflaume, 0, 0, 0, Q);
  teil(anzeige, new T.CylinderGeometry(1, 1, 0.02, 64), creme, 0, 0, 0.13, Q);
  [gruen, gruen, gelb, gelb, rot].forEach((m, i) => teil(anzeige, new T.TorusGeometry(0.76, 0.1, 18, 24, 0.7), m, 0, -0.08, 0.17, 0, 0, Math.PI * 1.14 - 0.75 - i * 0.79));
  const nadel = neu(); teil(nadel, new B(0.09, 0.72, 0.07, 4, 0.034), rot, 0, 0.3); nadel.position.set(0, -0.12, 0.27); nadel.rotation.z = 0.72; anzeige.add(nadel); teil(anzeige, new T.SphereGeometry(0.15, 32, 20), pflaume, 0, -0.12, 0.25); teil(anzeige, new B(0.62, 0.17, 0.05, 4, 0.024), petrol, 0, -0.56, 0.15);

  // Planen und beraten: Klemmbrett mit Haken und Stift
  const brett = neu();
  teil(brett, new B(1.75, 2.2, 0.16, 6, 0.075), petrol); teil(brett, new B(1.47, 1.85, 0.05, 4, 0.02), papier, 0, -0.08, 0.1); teil(brett, new B(0.78, 0.24, 0.2, 6, 0.09), metall, 0, 0.99, 0.13); teil(brett, new T.TorusGeometry(0.14, 0.045, 14, 36), metall, 0, 1.13, 0.12);
  [0.48, 0.02, -0.44].forEach((y, i) => {
    teil(brett, new B(0.32, 0.32, 0.08, 5, 0.035), [gruen, gelb, rot][i], -0.46, y, 0.14); teil(brett, new B(0.68 - i * 0.12, 0.1, 0.05, 4, 0.022), pflaume, 0.2 - i * 0.06, y, 0.135);
    if (i < 2) { teil(brett, new B(0.05, 0.11, 0.04, 3, 0.018), papier, -0.51, y - 0.02, 0.19, 0, 0, 0.8); teil(brett, new B(0.05, 0.2, 0.04, 3, 0.018), papier, -0.43, y + 0.01, 0.19, 0, 0, -0.65); }
  });
  const stift = neu(); teil(stift, new T.CylinderGeometry(0.1, 0.1, 1.15, 6), gelb); teil(stift, new T.CylinderGeometry(0.1, 0.018, 0.26, 24), stoff('#f0c9a0', 0.7), 0, -0.7); teil(stift, new T.SphereGeometry(0.03, 12, 8), pflaume, 0, -0.82); teil(stift, new T.CylinderGeometry(0.104, 0.104, 0.12, 24), metall, 0, 0.62); teil(stift, new T.CylinderGeometry(0.095, 0.1, 0.14, 24), rot, 0, 0.74);
  stift.position.set(0.78, -0.34, 0.42); stift.rotation.z = -0.5; brett.add(stift);

  // Geräte aussuchen: Glühlampe
  const lampe = neu();
  const kolben = new T.CatmullRomCurve3([[0.36, -0.42], [0.42, -0.2], [0.62, 0.08], [0.8, 0.36], [0.86, 0.62], [0.8, 0.9], [0.62, 1.14], [0.34, 1.3], [0, 1.35]].map(([a, b]) => new T.Vector3(a, b, 0))).getPoints(48).map(q => [Math.max(0, q.x), q.y]);
  teil(lampe, dreh(kolben), new T.MeshPhysicalMaterial({ color: '#ffb224', roughness: 0.06, transparent: true, opacity: 0.55, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false })).castShadow = false;
  teil(lampe, new T.TubeGeometry(new T.CatmullRomCurve3([[-0.15, -0.4, 0], [-0.24, 0.3, 0], [-0.3, 0.62, 0], [-0.1, 0.42, 0], [0, 0.7, 0], [0.1, 0.42, 0], [0.3, 0.62, 0], [0.24, 0.3, 0], [0.15, -0.4, 0]].map(q => new T.Vector3(...(q as [number, number, number])))), 120, 0.042, 12), rot);
  const hof = new T.Sprite(new T.SpriteMaterial({ map: textur(T, 128, 128, x => { const v = x.createRadialGradient(64, 64, 0, 64, 64, 64); v.addColorStop(0, 'rgba(255,240,180,.95)'); v.addColorStop(0.4, 'rgba(255,205,90,.4)'); v.addColorStop(1, 'rgba(255,190,80,0)'); x.fillStyle = v; x.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false })); hof.position.y = 0.5; hof.scale.setScalar(1.9); lampe.add(hof);
  teil(lampe, dreh([[0, -1.12], [0.16, -1.1], [0.3, -0.98], ...[0, 1, 2, 3].flatMap(i => [[0.38, -0.92 + i * 0.14], [0.33, -0.85 + i * 0.14]]), [0.4, -0.38], [0, -0.38]]), metall); teil(lampe, new T.SphereGeometry(0.15, 24, 16), pflaume, 0, -1.08);

  // Mit dem Elektrobetrieb: Schraubenschlüssel und Schraubendreher
  const werkzeug = neu(), schluessel = neu(), dreher = neu(), f = new T.Shape();
  f.moveTo(-0.15, -0.75); f.lineTo(-0.15, 0.5); f.absarc(0, 0.86, 0.4, Math.PI * 1.36, Math.PI * 0.64, true); f.lineTo(-0.17, 0.84); f.lineTo(0, 0.72); f.lineTo(0.17, 0.84); f.absarc(0, 0.86, 0.4, Math.PI * 0.36, -Math.PI * 0.36, true); f.lineTo(0.15, -0.75); f.absarc(0, -0.95, 0.3, 0.9, Math.PI - 0.9, true);
  const loch = new T.Path(); loch.absarc(0, -0.95, 0.14, 0, Math.PI * 2, true); f.holes.push(loch);
  teil(schluessel, new T.ExtrudeGeometry(f, { depth: 0.12, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.04, bevelSegments: 5, curveSegments: 32 }), metall, 0, 0, -0.06);
  teil(dreher, dreh([[0, -1.2], [0.14, -1.18], [0.21, -1.05], [0.19, -0.8], [0.22, -0.55], [0.2, -0.32], [0.12, -0.24], [0, -0.24]]), gelb); teil(dreher, new T.CylinderGeometry(0.205, 0.205, 0.1, 40), rot, 0, -0.5); teil(dreher, new T.CylinderGeometry(0.06, 0.06, 1.3, 24), metall, 0, 0.38); teil(dreher, new B(0.17, 0.26, 0.05, 3, 0.02), metall, 0, 1.08);
  schluessel.rotation.z = 0.62; dreher.rotation.z = -0.62; dreher.position.z = 0.3; werkzeug.add(schluessel, dreher);

  return [netz, geraete, anzeige, brett, lampe, werkzeug];
}

/** Warmes Licht von links oben, wie bei Haus und Regler */
export function licht(T: Three, scene: InstanceType<Three['Scene']>) {
  const l = new T.DirectionalLight('#fff2e2', 2.3); l.position.set(-3, 6, 5); l.castShadow = true; l.shadow.mapSize.setScalar(1024); l.shadow.normalBias = 0.03; l.shadow.radius = 5;
  Object.assign(l.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, far: 16 });
  scene.add(l, new T.HemisphereLight('#fff3e8', '#d98a6a', 0.9)); scene.environmentIntensity = 0.75;
}

export function symbole(el: HTMLElement) {
  let i = 0, wechseln: ((n: number) => void) | undefined;
  buehne(el, (c, T) => {
    licht(T, c.scene);
    const { lack } = baukasten(T), alle = formen(T), dreher = new T.Group(); c.scene.add(dreher);
    alle.forEach((g, n) => { g.visible = n === i; dreher.add(g); });
    const sockel = (r: number, h: number, y: number, farbe: string) => { const p = new T.Mesh(new T.LatheGeometry([[0, 0], [r - 0.05, 0], [r, 0.05], [r, h - 0.06], [r - 0.06, h], [0, h]].map(([a, b]) => new T.Vector2(a, b)), 96), lack(farbe, 0.4)); p.position.y = y; p.castShadow = p.receiveShadow = true; c.scene.add(p); };
    sockel(1.75, 0.24, -1.86, '#e2553d'); sockel(1.5, 0.26, -1.62, '#fff3e6');
    const kamera = new T.PerspectiveCamera(26, 1, 0.1, 40); kamera.position.set(0, 2.1, 9.7); kamera.lookAt(0, -0.24, 0); c.camera = kamera;
    c.resize = (w, h) => { kamera.aspect = w / h; kamera.updateProjectionMatrix(); c.dirty = true; };
    const neu = () => { c.dirty = true; }, RUHE = -0.38;
    const auftritt = () => {
      gsap.fromTo(dreher.rotation, { y: RUHE - Math.PI * 1.2 }, { y: RUHE, duration: D(1.1), ease: 'power3.out', overwrite: true, onUpdate: neu });
      gsap.fromTo(dreher.scale, { x: 0.35, y: 0.35, z: 0.35 }, { x: 1, y: 1, z: 1, duration: D(0.8), ease: 'back.out(1.7)', overwrite: true, onUpdate: neu });
    };
    dreher.rotation.y = RUHE; c.enter = auftritt;
    wechseln = n => { alle.forEach((g, x) => { g.visible = x === n; }); auftritt(); };
    ziehen(el, { bewegen: dx => { gsap.killTweensOf(dreher.rotation); dreher.rotation.y += dx * 0.012; neu(); }, ende: () => { const ganz = Math.round((dreher.rotation.y - RUHE) / (Math.PI * 2)) * Math.PI * 2; gsap.to(dreher.rotation, { y: RUHE + ganz, duration: D(1), ease: 'power3.out', overwrite: true, onUpdate: neu }); } });
  });
  return { zeigen(n: number) { if (n === i) return; i = n; wechseln?.(n); } };
}
