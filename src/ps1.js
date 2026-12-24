// PS1-tyylinen renderöinti: pikseleihin napsahtavat verteksit, affiini tekstuurikartoitus,
// 15-bittinen väri 4x4-Bayer-ditheröinnillä, ei suodatusta eikä alfan sekoitusta.
import * as THREE from 'three';

THREE.ColorManagement.enabled = false;
export const shared = {
  uRes: { value: new THREE.Vector2(240, 480) }, uTime: { value: 0 },
  uFog: { value: new THREE.Color('#2c3c7c') }, uFogRange: { value: new THREE.Vector2(16, 42) },
};
const DITHER = `
  float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
  float bayer(vec2 a){return b2(.5*a)*.25+b2(a);}
  vec3 crush(vec3 c){return floor(clamp(c,0.,1.)*31.+bayer(gl_FragCoord.xy))/31.;}`;
const SNAP = `
  uniform vec2 uRes;
  vec4 snap(vec4 p){vec2 h=uRes*.5;p.xy=floor(p.xy/p.w*h+.5)/h*p.w;return p;}`;

export function texture(c) {
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function material(map, { color = '#fff', repeat = [1, 1], spot = 0, fog = 1 } = {}) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      ...shared, map: { value: map }, uColor: { value: new THREE.Color(color) },
      uRepeat: { value: new THREE.Vector2(...repeat) }, uSpot: { value: spot }, uFogOn: { value: fog },
    },
    vertexShader: `${SNAP}
      uniform vec2 uRepeat,uFogRange; uniform float uSpot,uFogOn;
      varying vec3 vUvw; varying vec2 vShade;
      void main(){
        vec4 w=modelMatrix*vec4(position,1.); vec4 v=viewMatrix*w;
        gl_Position=snap(projectionMatrix*v);
        vUvw=vec3(uv*uRepeat*gl_Position.w,gl_Position.w); // jakamalla fragmentissa saadaan affiini uv
        vShade=vec2(mix(1.,mix(1.05,.5,smoothstep(1.5,9.,length(w.xz))),uSpot),
          uFogOn*smoothstep(uFogRange.x,uFogRange.y,-v.z));
      }`,
    fragmentShader: `${DITHER}
      uniform sampler2D map; uniform vec3 uColor,uFog; varying vec3 vUvw; varying vec2 vShade;
      void main(){
        vec4 c=texture2D(map,vUvw.xy/vUvw.z);
        if(c.a<=bayer(gl_FragCoord.xy)+.03)discard;
        gl_FragColor=vec4(crush(mix(c.rgb*uColor*vShade.x,uFog,vShade.y)),1.);
      }`,
  });
}

/** Paperinpala, jonka origo on tekstuurin pisteessä (px, py). unit = pikseliä per yksikkö. */
export function paper(tex, px, py, unit = 64, opts) {
  const { width: w, height: h } = tex.image;
  const geo = new THREE.PlaneGeometry(w / unit, h / unit);
  geo.translate((w / 2 - px) / unit, (py - h / 2) / unit, 0);
  return new THREE.Mesh(geo, material(tex, opts));
}

export function sky() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: shared,
    vertexShader: 'varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: `${DITHER}
      uniform vec2 uRes; uniform float uTime; uniform vec3 uFog; varying vec2 p;
      float h(vec2 v){return fract(sin(dot(v,vec2(12.9898,78.233)))*43758.5453);}
      void main(){
        vec3 c=mix(uFog,vec3(.035,.04,.15),smoothstep(.3,.85,p.y));
        float w=sin(p.x*7.+uTime*.35)*.05+sin(p.x*15.-uTime*.5)*.02, y=p.y-.68-w;
        float a=smoothstep(-.015,.01,y)*smoothstep(.24,.0,y)*(.55+.45*sin(p.x*46.+sin(uTime*.6)*3.));
        c+=mix(vec3(.08,.75,.45),vec3(.45,.15,.7),clamp(y*6.,0.,1.))*a*.55;
        vec2 cell=floor(gl_FragCoord.xy/2.); float s=h(cell);
        if(s>.9965)c+=vec3(.75)*(.6+.4*sin(uTime*2.+s*9000.));
        vec2 d=gl_FragCoord.xy-uRes*vec2(.84,.75);
        if(length(d)<13.&&length(d-vec2(6.,4.))>11.)c=vec3(1.,.95,.7);
        gl_FragColor=vec4(crush(c),1.);
      }`,
  }));
  m.frustumCulled = false; m.renderOrder = -10;
  return m;
}

export function snowfall(count = 170) {
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) { pos[i * 3] = Math.random() * 16 - 8; pos[i * 3 + 1] = Math.random() * 10; pos[i * 3 + 2] = Math.random() * 14 - 9; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: shared,
    vertexShader: `${SNAP} uniform float uTime;
      void main(){vec3 q=position;q.y=mod(q.y-uTime*(.6+fract(q.x*7.)*.6),10.);q.x+=sin(uTime+q.z*3.)*.3;
      vec4 v=modelViewMatrix*vec4(q,1.);gl_Position=snap(projectionMatrix*v);gl_PointSize=v.z>-11.?3.:v.z>-15.?2.:1.;}`,
    fragmentShader: 'void main(){gl_FragColor=vec4(.94,.97,1.,1.);}',
  }));
  m.frustumCulled = false;
  return m;
}
