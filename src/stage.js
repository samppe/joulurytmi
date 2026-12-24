// 3D-näyttämö: paperihahmot, kuusi ja tausta.
import * as THREE from 'three';
import * as art from './art.js';
import { texture, material, paper, sky, snowfall, shared } from './ps1.js';

const U = 64;
const ease = (x) => { x = Math.min(Math.max(x, 0), 1); return x * x * (3 - 2 * x); };

function puppet(a, o) {
  const root = new THREE.Group(), rig = new THREE.Group();
  root.add(rig);
  const heads = a.head.map(texture);
  const add = (tex, px, py, x, y, z) => { const m = paper(tex, px, py, U); m.position.set(x / U, y / U, z); rig.add(m); return m; };
  const legT = texture(a.leg);
  const legs = [-1, 1].map((s) => add(legT, 17, 6, s * o.hip, 35, 0));
  const upper = new THREE.Group(); rig.add(upper);
  const addU = (...args) => { const m = add(...args); upper.add(m); return m; };
  const free = addU(texture(a.arm), 18, 10, o.shoulder[0], o.shoulder[1], -0.03);
  addU(texture(a.body), ...o.body, 0.03);
  const head = addU(heads[0], ...o.head, 0.06);
  const micArm = addU(texture(a.micArm), 18, 10, -o.shoulder[0], o.shoulder[1], 0.1);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1), material(texture(art.blob)));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.05; root.add(shadow);
  const st = { root, sang: -9, flip: -9, side: 0 };

  st.sing = (t) => { st.sang = t; st.side ^= 1; };
  st.update = (t, beat, active, mood) => {
    const since = t - st.sang, hit = Math.max(0, 1 - since / 0.24);
    const bounce = Math.abs(Math.sin(beat * Math.PI)), sway = Math.sin(beat * Math.PI);
    head.material.uniforms.map.value = heads[since < 0.2 ? 1 : 0];
    const sq = 1 - 0.05 * (1 - bounce) + hit * 0.1;
    rig.scale.set(o.scale * (2 - sq), o.scale * sq, 1);
    rig.position.y = hit > 0 ? Math.sin(hit * Math.PI) * 0.28 : 0;
    rig.rotation.y = ease((t - st.flip) / 0.45) * Math.PI * 2;
    upper.rotation.z = sway * 0.05 + hit * (st.side ? 0.1 : -0.1);
    upper.position.y = bounce * 0.03;
    head.rotation.z = -sway * 0.09 + (mood < 0 ? Math.sin(t * 22) * 0.1 : 0);
    legs[0].rotation.z = -Math.max(0, sway) * 0.35 - hit * 0.3;
    legs[1].rotation.z = Math.max(0, -sway) * 0.35 + hit * 0.3;
    micArm.rotation.z = active ? o.mic + Math.sin(beat * Math.PI * 2) * 0.05 : 0.35 + sway * 0.25;
    free.rotation.z = mood > 0 ? 2.6 + Math.sin(t * 16) * 0.3 : 0.45 + bounce * 0.35 + hit * 1.5;
  };
  return st;
}

export class Stage {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'low-power' });
    this.renderer.setPixelRatio(1);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 1, 1, 80);
    this.camX = 0; this.zoom = 1;
    const s = this.scene;
    s.add(sky(), snowfall());

    const ground = new THREE.PlaneGeometry(64, 48, 24, 24); ground.rotateX(-Math.PI / 2);
    const p = ground.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), far = Math.max(0, Math.hypot(x, z) - 6);
      p.setY(i, far > 0 ? Math.sin(x * 1.3 + z) * 0.25 * Math.min(far / 4, 1) + far * 0.045 : 0);
    }
    const snow = new THREE.Mesh(ground, material(texture(art.snow), { repeat: [26, 20], spot: 1 }));
    s.add(snow);
    const rugGeo = new THREE.PlaneGeometry(4.6, 2.2, 3, 2); rugGeo.rotateX(-Math.PI / 2);
    const rug = new THREE.Mesh(rugGeo, material(texture(art.rug), { repeat: [2, 1] }));
    rug.position.set(0, 0.03, 0.35); s.add(rug);

    this.santa = puppet(art.santa, { hip: 17, shoulder: [-38, 96], body: [52, 84, 0, 30], head: [52, 100, 0, 98], mic: -1.95, scale: 0.78 });
    this.santa.root.position.set(-1.02, 0, 0.3);
    this.elf = puppet(art.elf, { hip: 11, shoulder: [24, 76], body: [38, 56, 0, 34], head: [50, 114, 0, 78], mic: 2.05, scale: 0.74 });
    this.elf.root.position.set(1.08, 0, 0.45);
    s.add(this.santa.root, this.elf.root);

    // kuusi koristeineen
    const TU = 46;
    this.tree = new THREE.Group(); this.tree.position.set(0, 0, -1.4); s.add(this.tree);
    this.treeTex = art.tree.map(texture);
    this.treeMesh = paper(this.treeTex[0], 88, 238, TU); this.tree.add(this.treeMesh);
    const ballT = texture(art.ball);
    this.balls = art.SLOTS.map(([x, y]) => {
      const m = paper(ballT, 11, 13, 50);
      m.userData.home = new THREE.Vector3((x - 88) / TU, (238 - y) / TU, 0.06);
      m.visible = false; this.tree.add(m); return m;
    });
    this.star = paper(texture(art.star), 26, 27, TU); this.star.position.set(0, 230 / TU, 0.08); this.tree.add(this.star);

    // taustalavasteet
    const st = texture(art.smallTree);
    this.extras = [[-3.6, -4], [3.7, -3.4], [-6.2, -7], [-2.6, -8.5], [5.9, -8.5], [-9.5, -10], [9.6, -9.5], [1.6, -11], [-5.4, -13], [7, -14]].map(([x, z], i) => {
      const m = paper(st, 40, 106, 36 - (i % 3) * 6); m.position.set(x, Math.max(0, Math.hypot(x, z) - 6) * 0.045 - 0.1, z); s.add(m); return m;
    });
    const cabin = paper(texture(art.cabin), 84, 126, 42); cabin.position.set(3.1, 0.05, -6.4); s.add(cabin);
    this.snowTex = art.snowman.map(texture);
    this.snowman = paper(this.snowTex[0], 42, 122, 62); this.snowman.position.set(-2.35, 0, -1.7); s.add(this.snowman);
    [['#ffd23c', '#e02838', -1.5, -0.95], ['#e02838', '#fffaf0', 1.55, -0.8], ['#8c50d0', '#ffd23c', 2.15, -1.1]].forEach(([a, b, x, z]) => {
      const m = paper(texture(art.gift(a, b)), 24, 45, 58); m.position.set(x, 0, z); s.add(m);
    });

    // paperisilppu
    const white = document.createElement('canvas'); white.width = white.height = 2;
    const wg = white.getContext('2d'); wg.fillStyle = '#fff'; wg.fillRect(0, 0, 2, 2);
    const wt = texture(white);
    this.bits = Array.from({ length: 36 }, (_, i) => {
      const m = paper(wt, 1, 1, 18, { color: ['#ffd23c', '#ff4c5c', '#50e08c', '#70b8ff'][i % 4] });
      m.visible = false; m.userData = { v: new THREE.Vector3(), life: 0 }; s.add(m); return m;
    });
    this.bitI = 0;
    this.reset();
  }

  reset() {
    this.balls.forEach((b) => { b.visible = false; b.userData.t = null; });
    this.lit = false;
  }

  resize(w, h) {
    this.renderer.setSize(w, h, false);
    shared.uRes.value.set(w, h);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    const tan = Math.tan((20 * Math.PI) / 180);
    this.dist = Math.max(2.2 / (tan * w / h), 3.7 / tan);
    this.visH = this.dist * tan * 2;
    shared.uFogRange.value.set(this.dist + 4, this.dist + 26);
  }

  burst(x, y, z, n) {
    for (let i = 0; i < n; i++) {
      const b = this.bits[this.bitI++ % this.bits.length];
      b.position.set(x, y, z); b.visible = true; b.userData.life = 0.8;
      b.userData.v.set((Math.random() - 0.5) * 5, 2 + Math.random() * 3.5, Math.random() * 1.5);
    }
  }

  award(i, t, gold) {
    const b = this.balls[i];
    b.visible = true; b.userData.t = t; b.userData.gold = gold;
    b.material.uniforms.uColor.value.set(gold ? '#ffd23c' : ['#ff3c50', '#50a0ff', '#ff70c0', '#ff9030'][i % 4]);
  }

  render(t, dt, beat, turn, moods) {
    shared.uTime.value = t;
    this.santa.update(t, beat, turn === 'santa', moods.santa);
    this.elf.update(t, beat, turn === 'elf', moods.elf);
    const sway = Math.sin(beat * Math.PI), bounce = Math.abs(sway);
    this.tree.rotation.z = Math.sin(beat * Math.PI / 2) * 0.035;
    this.tree.scale.y = 0.98 + bounce * 0.03;
    this.treeMesh.material.uniforms.map.value = this.treeTex[this.lit || moods.elf > 0 ? 1 : (t % 3.7 < 0.13 ? 2 : 0)];
    const from = new THREE.Vector3(1.08, 1.4, 2);
    this.balls.forEach((b, i) => {
      const d = b.userData; if (d.t === null) return;
      const k = ease((t - d.t) / 0.6);
      b.position.lerpVectors(from, d.home, k); b.position.y += Math.sin(k * Math.PI) * 1.2;
      b.rotation.y = (1 - k) * 9;
      const blink = this.lit ? (Math.floor(beat * 2) + i) % 2 : (Math.floor(beat) + i) % 4 === 0;
      b.scale.setScalar(k < 1 ? 1.6 - k * 0.6 : blink ? 1.22 : 1);
    });
    this.star.material.uniforms.uColor.value.set(this.lit ? (Math.floor(beat * 2) % 2 ? '#fff6b0' : '#ffd23c') : '#6c7090');
    this.star.scale.setScalar(this.lit ? 1.5 + bounce * 0.25 : 1);
    this.star.rotation.y = this.lit ? t * 3 : 0;
    this.extras.forEach((m, i) => { m.rotation.z = Math.sin(beat * Math.PI / 2 + i) * 0.05; });
    this.snowman.rotation.z = -sway * 0.08; this.snowman.scale.y = 0.96 + bounce * 0.06;
    this.snowman.material.uniforms.map.value = this.snowTex[bounce > 0.75 ? 1 : 0];
    for (const b of this.bits) if (b.visible) {
      b.userData.life -= dt; b.userData.v.y -= 9 * dt; b.position.addScaledVector(b.userData.v, dt);
      b.rotation.x += dt * 11; b.rotation.y += dt * 8; b.visible = b.userData.life > 0;
    }
    const k = 1 - Math.exp(-dt * 4);
    this.camX += ((turn === 'santa' ? -0.3 : turn === 'elf' ? 0.3 : Math.sin(t * 0.4) * 0.35) - this.camX) * k;
    this.zoom += ((turn ? 0.96 : 1) - this.zoom) * k;
    const y = this.visH * 0.22;
    this.camera.position.set(this.camX * 2.2, y + 1.3, this.dist * this.zoom - bounce * 0.05);
    this.camera.lookAt(this.camX * 0.5, y, 0);
    this.renderer.render(this.scene, this.camera);
  }
}
