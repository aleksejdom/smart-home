// Drehregler. Mit der Maus im Kreis drehen, am Handy waagerecht wischen, per Tastatur über den Schieberegler.
import { buehne, textur, ziehen } from './buehne';
import { gsap, D } from '../scripts/util';

const BOGEN = Math.PI * 1.5; // Weg des Reglers von Anfang bis Ende

export function regler(el: HTMLElement, gedreht: (p: number) => void) {
  const s = { p: 0.5, gezeigt: 0, warm: false }, neigung = { x: 0, y: 0 };
  let gehen: ((dauer?: number) => void) | undefined;

  buehne(el, (c, T) => {
    const alles = new T.Group(), knopf = new T.Group();
    c.scene.add(alles); alles.add(knopf); c.scene.environmentIntensity = 0.7;
    const metall = (color: string, roughness: number) => new T.MeshStandardMaterial({ color, roughness, metalness: 1 });

    // Fein gerändelter Ring aus gebürstetem Metall
    const ZAHN = 132, form = new T.Shape();
    for (let i = 0; i <= ZAHN * 2; i++) {
      const a = (i / (ZAHN * 2)) * Math.PI * 2, r = i % 2 ? 1.885 : 1.92;
      form[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    const rand = new T.Mesh(new T.ExtrudeGeometry(form, { depth: 0.62, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4 }), metall('#e9dcd6', 0.3));
    rand.castShadow = true; knopf.add(rand);
    // Polierte Fase und leicht gewölbtes, dunkles Glas
    const drehkoerper = (punkte: number[][], m: InstanceType<typeof T.MeshStandardMaterial>) => { const k = new T.Mesh(new T.LatheGeometry(punkte.map(([r, h]) => new T.Vector2(r, h)), 128), m); k.rotation.x = Math.PI / 2; k.receiveShadow = true; knopf.add(k); };
    drehkoerper([[1.94, 0.6], [1.9, 0.72], [1.8, 0.82], [1.7, 0.84], [1.64, 0.8], [1.62, 0.7]], metall('#fff1ea', 0.16));
    const wolke: number[][] = []; for (let i = 0; i <= 16; i++) { const r = 1.65 * (1 - i / 16); wolke.push([r, 0.76 + 0.1 * (1 - (r / 1.65) ** 2)]); }
    drehkoerper(wolke, new T.MeshStandardMaterial({ color: '#1c0f25', roughness: 0.46 }));
    const zeiger = new T.Mesh(new T.RoundedBoxGeometry(0.1, 0.36, 0.05, 3, 0.024), new T.MeshBasicMaterial({ color: '#ff8a5c', toneMapped: false }));
    zeiger.position.set(0, 1.36, 0.83); knopf.add(zeiger);
    const sockel = new T.Mesh(new T.CylinderGeometry(2.5, 2.6, 0.26, 128), new T.MeshPhysicalMaterial({ color: '#32203c', roughness: 0.42, metalness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.3 }));
    sockel.rotation.x = Math.PI / 2; sockel.position.z = -0.2; sockel.receiveShadow = true; alles.add(sockel);

    // Leuchtstriche mit weichem Schein
    const K = 61, START = Math.PI * 1.25;
    const schein = textur(T, 64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
    const striche = new T.InstancedMesh(new T.RoundedBoxGeometry(0.05, 0.24, 0.05, 2, 0.022), new T.MeshBasicMaterial({ toneMapped: false }), K);
    const hof = new T.InstancedMesh(new T.PlaneGeometry(0.62, 0.8), new T.MeshBasicMaterial({ map: schein, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }), K);
    const o = new T.Object3D();
    for (let i = 0; i < K; i++) {
      const a = START - (BOGEN * i) / (K - 1);
      o.position.set(Math.cos(a) * 2.22, Math.sin(a) * 2.22, 0); o.rotation.z = a - Math.PI / 2; o.position.z = 0.1; o.updateMatrix();
      striche.setMatrixAt(i, o.matrix); o.position.z = 0.13; o.updateMatrix(); hof.setMatrixAt(i, o.matrix);
    }
    alles.add(striche, hof);

    const licht = new T.DirectionalLight('#fff0e4', 2);
    licht.position.set(-3, 5, 6); licht.castShadow = true; licht.shadow.mapSize.set(1024, 1024); licht.shadow.normalBias = 0.03;
    Object.assign(licht.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
    c.scene.add(licht, new T.HemisphereLight('#ffffff', '#7a4a78', 0.7));
    const kamera = new T.PerspectiveCamera(28, 1, 0.1, 50);
    c.camera = kamera;
    c.resize = (w, h) => { const a = w / h; kamera.aspect = a; kamera.position.set(0, 0, a < 1 ? 11.9 / a : 11.9); kamera.updateProjectionMatrix(); };

    // Die Leuchtstriche laufen selbst als Verlauf von Gelb nach Koralle
    const gelb = new T.Color('#ffd25e'), koralle = new T.Color('#ff7a52'), aus = new T.Color('#66506f'), dunkel = new T.Color('#000000'), farbe = new T.Color();
    const malen = () => {
      knopf.rotation.z = BOGEN / 2 - BOGEN * s.gezeigt;
      alles.rotation.set(-0.2 + neigung.x, 0.17 + neigung.y, 0);
      for (let i = 0; i < K; i++) {
        const t = i / (K - 1);
        farbe.copy(gelb); if (s.warm) farbe.lerp(koralle, t);
        const an = t <= s.gezeigt + 0.001;
        striche.setColorAt(i, an ? farbe : aus); hof.setColorAt(i, an ? farbe : dunkel);
      }
      striche.instanceColor!.needsUpdate = hof.instanceColor!.needsUpdate = true; c.dirty = true;
    };
    malen();
    gehen = (dauer = 0.35) => { gsap.to(s, { gezeigt: s.p, duration: D(dauer), ease: 'power3.out', overwrite: true, onUpdate: malen }); };
    c.enter = () => gehen!(1.6);

    if (matchMedia('(hover:hover)').matches) el.closest('section')?.addEventListener('pointermove', e => {
      gsap.to(neigung, { x: (e.clientY / innerHeight - 0.5) * 0.22, y: (e.clientX / innerWidth - 0.5) * 0.3, duration: D(0.8), overwrite: true, onUpdate: malen });
    });
  });

  // Drehen geht auch, solange das 3D-Modell noch lädt oder fehlt
  const winkel = (e: PointerEvent) => { const b = el.getBoundingClientRect(); return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2); };
  // Direkt über der Mitte springt der Winkel, dort zählt die Bewegung nicht
  const mitte = (e: PointerEvent) => { const b = el.getBoundingClientRect(); return Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) < b.width * 0.1; };
  let zuletzt = 0;
  ziehen(el, {
    anfang: e => { zuletzt = winkel(e); },
    // Tippen springt direkt an die Stelle
    tippen: e => { let a = winkel(e) - Math.PI * 0.75; while (a < 0) a += Math.PI * 2; const p = a / BOGEN; gedreht(p <= 1 ? p : p < 1.165 ? 1 : 0); },
    bewegen: (_dx, _dy, e) => {
      // Maus und Daumen führen den Knauf im Kreis, wie an einem echten Drehregler
      const a = winkel(e); let d = a - zuletzt; zuletzt = a;
      if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
      d = mitte(e) ? 0 : d / BOGEN;
      gedreht(Math.max(0, Math.min(1, s.p + d)));
    },
  });

  return { setzen(p: number, warm = false) { s.p = p; s.warm = warm; gehen?.(); } };
}
