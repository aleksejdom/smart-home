// Drehregler. Mit der Maus im Kreis drehen, am Handy waagerecht wischen, per Tastatur über den Schieberegler.
import { buehne, ziehen } from './buehne';
import { gsap, D } from '../scripts/util';

interface Aussehen { sockel?: string; dunkel?: string; zeiger?: string; klein?: boolean }

export function regler(el: HTMLElement, gedreht: (p: number) => void, look: Aussehen = {}) {
  const s = { p: 0.5, gezeigt: 0, warm: false }, neigung = { x: 0, y: 0 };
  let gehen: ((dauer?: number) => void) | undefined;

  buehne(el, (c, T) => {
    const stoff = (color: string, roughness = 0.5) => new T.MeshStandardMaterial({ color, roughness });
    const alles = new T.Group(), knopf = new T.Group();
    c.scene.add(alles); alles.add(knopf);

    // geriffelter Rand
    const ZAHN = 72, form = new T.Shape();
    for (let i = 0; i <= ZAHN * 2; i++) {
      const a = (i / (ZAHN * 2)) * Math.PI * 2, r = i % 2 ? 1.87 : 1.93;
      form[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    const rand = new T.Mesh(new T.ExtrudeGeometry(form, { depth: 0.8, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 4 }), stoff('#e4ebe6', 0.42));
    rand.castShadow = true; knopf.add(rand);
    const deckel = new T.Mesh(new T.CylinderGeometry(1.66, 1.76, 0.12, 96), stoff('#f7faf7', 0.6));
    deckel.rotation.x = Math.PI / 2; deckel.position.z = 0.9; deckel.receiveShadow = true; knopf.add(deckel);
    const zeiger = new T.Mesh(new T.BoxGeometry(0.11, look.klein ? 0.2 : 0.42, 0.08), stoff(look.zeiger ?? '#0c4a50'));
    zeiger.position.set(0, look.klein ? 1.49 : 1.36, 0.97); knopf.add(zeiger);
    const sockel = new T.Mesh(new T.CylinderGeometry(2.52, 2.6, 0.28, 96), stoff(look.sockel ?? '#0b4b52', 0.7));
    sockel.rotation.x = Math.PI / 2; sockel.position.z = -0.2; sockel.receiveShadow = true; alles.add(sockel);

    // Leuchtstriche
    const K = 55, START = Math.PI * 1.25, BOGEN = Math.PI * 1.5;
    const striche = new T.InstancedMesh(new T.BoxGeometry(0.055, 0.24, 0.06), new T.MeshBasicMaterial({ color: '#ffffff' }), K);
    const o = new T.Object3D();
    for (let i = 0; i < K; i++) {
      const a = START - (BOGEN * i) / (K - 1);
      o.position.set(Math.cos(a) * 2.24, Math.sin(a) * 2.3, 0.12); o.rotation.z = a - Math.PI / 2; o.updateMatrix();
      striche.setMatrixAt(i, o.matrix);
    }
    alles.add(striche);

    const licht = new T.DirectionalLight('#ffffff', 2.4);
    licht.position.set(-3, 5, 6); licht.castShadow = true; licht.shadow.mapSize.set(1024, 1024); licht.shadow.normalBias = 0.03;
    Object.assign(licht.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
    c.scene.add(licht, new T.HemisphereLight('#ffffff', '#5a8d8c', 1.7));
    const kamera = new T.PerspectiveCamera(28, 1, 0.1, 50);
    c.camera = kamera;
    c.resize = (w, h) => { const a = w / h; kamera.aspect = a; kamera.position.set(0, 0, a < 1 ? 11.9 / a : 11.9); kamera.updateProjectionMatrix(); };

    // Die Leuchtstriche laufen selbst als Verlauf von Gelb nach Koralle
    const gelb = new T.Color('#ffd25e'), koralle = new T.Color('#ff7a52'), aus = new T.Color(look.dunkel ?? '#2f7075'), farbe = new T.Color();
    const malen = () => {
      knopf.rotation.z = BOGEN / 2 - BOGEN * s.gezeigt;
      alles.rotation.set(-0.2 + neigung.x, 0.17 + neigung.y, 0);
      for (let i = 0; i < K; i++) {
        const t = i / (K - 1);
        farbe.copy(gelb); if (s.warm) farbe.lerp(koralle, t);
        striche.setColorAt(i, t <= s.gezeigt + 0.001 ? farbe : aus);
      }
      striche.instanceColor!.needsUpdate = true; c.dirty = true;
    };
    malen();
    gehen = (dauer = 0.35) => { gsap.to(s, { gezeigt: s.p, duration: D(dauer), ease: 'power3.out', overwrite: true, onUpdate: malen }); };
    c.enter = () => gehen!(1.6);

    const winkel = (e: PointerEvent) => { const b = el.getBoundingClientRect(); return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2); };
    let zuletzt = 0;
    ziehen(el, {
      anfang: e => { zuletzt = winkel(e); },
      // Tippen springt direkt an die Stelle
      tippen: e => { let a = winkel(e) - Math.PI * 0.75; while (a < 0) a += Math.PI * 2; const p = a / BOGEN; gedreht(p <= 1 ? p : p < 1.165 ? 1 : 0); },
      bewegen: (dx, _dy, e) => {
        let d: number;
        if (e.pointerType === 'touch') d = dx / 260;
        else {
          const a = winkel(e); d = a - zuletzt; zuletzt = a;
          if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
          d /= BOGEN;
        }
        gedreht(Math.max(0, Math.min(1, s.p + d)));
      },
    });
    if (matchMedia('(hover:hover)').matches) el.closest('section')?.addEventListener('pointermove', e => {
      gsap.to(neigung, { x: (e.clientY / innerHeight - 0.5) * 0.22, y: (e.clientX / innerWidth - 0.5) * 0.3, duration: D(0.8), overwrite: true, onUpdate: malen });
    });
  });

  return { setzen(p: number, warm = false) { s.p = p; s.warm = warm; gehen?.(); } };
}
