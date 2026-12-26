"use strict";
// World: sky, land, track surface, gantry, driver stand, crowd, buildings, stadium.
// Most static props are merged into a few big meshes ("kits", one per material) so a whole track costs few draw calls.

// ---------- shared uniforms + textures ----------
const flatTex = (r, g, b) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };
const WT_GREY = flatTex(120, 110, 95), WT_FLATN = flatTex(128, 128, 255);
// four tileable cloud-noise layers in one small texture; breaks up the tiling of the photo textures
const WT_NOISE = (() => {
  const n = 256, b = new Uint8Array(n*n*4), v = (x, y, p, s) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, w = y - j; u = u*u*(3-2*u); w = w*w*(3-2*w); const h = (a, c) => hash2(((a%p)+p)%p + s*911, ((c%p)+p)%p + s*577);
    return (h(i,j)*(1-u) + h(i+1,j)*u)*(1-w) + (h(i,j+1)*(1-u) + h(i+1,j+1)*u)*w; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 4; c++) {
    let s = 0, a = 0.5, t = 0, p = c === 1 ? 12 : 6; for (let k = 0; k < 4; k++) { s += a*v(x/n*p, y/n*p, p, c*7 + k); t += a; a *= 0.55; p *= 2; }
    b[(y*n + x)*4 + c] = Math.max(0, Math.min(255, ((s/t - 0.5)*1.75 + 0.5)*255));
  }
  const t = new THREE.DataTexture(b, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
})();
const HZ_N = 128, WT_HAZE = new THREE.DataTexture(new Uint16Array(HZ_N*4), HZ_N, 1, THREE.RGBAFormat, THREE.HalfFloatType); WT_HAZE.wrapS = THREE.RepeatWrapping; WT_HAZE.minFilter = WT_HAZE.magFilter = THREE.LinearFilter;
const WU = {      // uniforms shared by every world material; values are swapped when the track changes
  wTime: { value: 0 }, uG: { value: WT_GREY }, uGn: { value: WT_FLATN }, uD: { value: WT_GREY }, uDn: { value: WT_FLATN }, uR: { value: WT_GREY }, uN: { value: WT_NOISE }, uDist: { value: null }, uHz: { value: WT_HAZE },
  uDG: { value: new THREE.Vector4() }, uBox: { value: new THREE.Vector2() }, uTA: { value: new THREE.Color() }, uTB: { value: new THREE.Color() }, uDT: { value: new THREE.Color() }, uR1: { value: new THREE.Color() }, uR2: { value: new THREE.Color() }, uR3: { value: new THREE.Color() },
  uWear: { value: new THREE.Vector2(120, 180) }, uScale: { value: new THREE.Vector2(12, 12) }, uHazeK: { value: 0.002 }, uHazeMax: { value: 0.94 }, uSkyGain: { value: 1.5 }, uLen: { value: 1 }, uP1: { value: new THREE.Color() }, uP2: { value: new THREE.Color() }, uP3: { value: new THREE.Color() }, uLit: { value: flatTex(0, 0, 0) },
};
// look of each theme's ground: tints multiply the photo textures
const LOOK = {
  farm:    { a: 0xbfe07a, b: 0xe8d27c, dirt: 0xb89c80, r1: 0x8a7b62, r2: 0x77684f, r3: 0x9a8a6c, wear: [112, 176], gs: 15, ds: 13, haze: 0.0016, max: 0.90, pipe: [0xf4f1e8, 0xd8261c, 0xf4f1e8] },
  desert:  { a: 0xffe0b4, b: 0xf6bd86, dirt: 0xffe2cc, r1: 0xb55830, r2: 0xe39a62, r3: 0x7e3520, wear: [112, 230], gs: 26, ds: 11, haze: 0.0013, max: 0.86, pipe: [0xf6ead2, 0xe0521a, 0xf6ead2] },
  snow:    { a: 0xf7fbff, b: 0xdfeaf8, dirt: 0xffe2c4, r1: 0x70757f, r2: 0x8d9199, r3: 0x51555e, wear: [96, 124], gs: 20, ds: 13, haze: 0.0013, max: 0.86, pipe: [0x2463c4, 0xd8261c, 0xf6f6f6] },
  stadium: { a: 0x9fc265, b: 0xb0c46a, dirt: 0xdccfac, r1: 0x8a7b62, r2: 0x77684f, r3: 0x9a8a6c, wear: [112, 140], gs: 15, ds: 14, haze: 0.0010, max: 0.86, pipe: [0xf2c21a, 0xd8261c, 0xf4f1e8] },
  beach:   { a: 0xffeccb, b: 0xf6d9a6, dirt: 0xf6e2c4, r1: 0xa88a62, r2: 0xd6bd92, r3: 0x7c6244, wear: [110, 190], gs: 17, ds: 13, haze: 0.0010, max: 0.84, pipe: [0xd9bd8a, 0xc8371c, 0xf3ead6] },
  docks:   { a: 0xf2e6d8, b: 0xd8cabc, dirt: 0xf4e8dc, r1: 0x77736c, r2: 0x8d8880, r3: 0x5b5752, wear: [97, 106], gs: 22, ds: 17, haze: 0.0011, max: 0.84, pipe: [0xd9d4ca, 0xd8261c, 0xf4f1e8] },
  touge:   { a: 0xffe6c0, b: 0xe2c08e, dirt: 0xe8e8ee, r1: 0x6f6a5e, r2: 0x8a8272, r3: 0x4c483e, wear: [97, 106], gs: 15, ds: 17, haze: 0.0013, max: 0.86, pipe: [0xcfcdc6, 0xd8261c, 0xf4f1e8] },
  airfield: { a: 0xc8d684, b: 0xe6d890, dirt: 0xe9e4d6, r1: 0x8a7b62, r2: 0x77684f, r3: 0x9a8a6c, wear: [97, 108], gs: 15, ds: 24, haze: 0.0010, max: 0.88, pipe: [0xd9d6cc, 0xd8261c, 0xf4f1e8] },
  city:    { a: 0xa9a59c, b: 0xc0b29c, dirt: 0xf0c8a0, r1: 0x77736c, r2: 0x8d8880, r3: 0x5b5752, wear: [112, 205], gs: 13, ds: 13, haze: 0.0011, max: 0.80, pipe: [0xf2b41a, 0x17181b, 0xf2b41a] },
};
const WGLSL = `
varying vec3 vWP, vWN;
uniform float wTime, uHazeK, uHazeMax, uLen; uniform sampler2D uG, uGn, uD, uDn, uR, uN, uDist, uHz; uniform vec4 uDG; uniform vec2 uBox, uWear, uScale; uniform vec3 uTA, uTB, uDT, uR1, uR2, uR3, uP1, uP2, uP3;
float wLum(vec3 c) { return dot(c, vec3(.3, .6, .1)); }
#ifdef K_LAMPS
uniform sampler2D uLit;      // light of the floodlights and lamps, baked per track; fades with height above the ground
vec3 wLit(vec3 p) { return texture2D(uLit, (p.xz*10. + uDG.x)/uDG.yz + uDG.w/uDG.yz).rgb*exp(-max(0., p.y - 6.)*.035); }
#endif
vec3 wRock(vec3 p, vec3 n) {
  vec3 a = abs(n); vec4 nz = texture2D(uN, vec2(p.x + p.z, p.y*2.)*.011);
  vec3 t = a.x > a.z ? mix(texture2D(uR, p.zy*.045).rgb, texture2D(uR, p.xy*.045).rgb, smoothstep(.4, .6, a.z/(a.x + a.z))) : mix(texture2D(uR, p.zy*.045).rgb, texture2D(uR, p.xy*.045).rgb, smoothstep(.4, .6, a.z/(a.x + a.z)));
  t = mix(t, texture2D(uR, p.xz*.05).rgb, smoothstep(.75, .9, a.y));
  float s = texture2D(uN, vec2((p.x + p.z)*.0012, p.y*.021 + nz.g*.03)).r, s2 = texture2D(uN, vec2((p.x - p.z)*.0016 + .5, p.y*.075)).g;
  vec3 c = mix(uR1, uR2, smoothstep(.45, .62, s)); c = mix(c, uR3, smoothstep(.55, .7, s2)*.75);
  #ifdef K_SNOW
    vec3 tf = a.x > a.z ? texture2D(uR, p.zy*.0075).rgb : texture2D(uR, p.xy*.0075).rgb; t = mix(t, tf, smoothstep(60., 200., distance(cameraPosition, p))); c = mix(uR3, uR2, smoothstep(.3, .7, nz.r*.6 + s2*.4)); return c*(.15 + t*2.2);
  #endif
  return c*(.35 + t*1.75)*(.82 + nz.b*.36);
}
vec3 wHaze(vec3 c) {
  vec3 d = vWP - cameraPosition; float l = length(d), f = (1. - exp(-pow(l*uHazeK, 1.35)))*uHazeMax; f *= mix(1., .62, smoothstep(5., 150., vWP.y));
  return mix(c, texture2D(uHz, vec2(atan(d.z, d.x)/6.2831853 + .5, .5)).rgb, f);
}
`;
// lit material with haze, plus optional GLSL hooks: vDecl vMain (after begin_vertex) fDecl color rough normal emissive
function wMat(key, params, o = {}) {
  o = wxMat(key, o);
  const std = !LOW && !o.cheap && !o.basic, p = { ...params }; if (!std) { delete p.roughness; delete p.metalness; delete p.envMapIntensity; }
  const m = new (o.basic ? THREE.MeshBasicMaterial : std ? THREE.MeshStandardMaterial : THREE.MeshLambertMaterial)(p);
  m.fog = false; const thm = THEMES[TRACK.theme], kind = TRACK.theme.toUpperCase() + (thm.lamps ? "\n#define K_LAMPS" : "") + (thm.paved ? "\n#define K_PAVED" : "");
  const wx = o.wx || ""; m.customProgramCacheKey = () => key + kind + wx;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, WU);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP, vWN; uniform float wTime;\n" + (o.vDecl || ""))
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n" + (o.vMain || ""))
      .replace("#include <project_vertex>", `#include <project_vertex>
        { vec4 q = vec4(transformed, 1.); ${o.basic ? "vec3 n0 = normal;" : "vec3 n0 = objectNormal;"}
        #ifdef USE_INSTANCING
          q = instanceMatrix*q; n0 = mat3(instanceMatrix)*n0;
        #endif
        vWP = (modelMatrix*q).xyz; vWN = mat3(modelMatrix)*n0; }`);
    let f = sh.fragmentShader.replace("#include <common>", `#include <common>\n#define K_${kind}\n${LOW ? "#define LOWQ\n" : ""}` + WGLSL + (o.fDecl || ""))
      .replace("#include <color_fragment>", "#include <color_fragment>\n" + (o.color || ""))
      .replace("#include <fog_fragment>", "").replace("#include <tonemapping_fragment>", "gl_FragColor.rgb = wHaze(gl_FragColor.rgb);\n#include <tonemapping_fragment>");
    if (thm.lamps && !o.basic) f = f.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.directSpecular /= 1. + 3.2*max(reflectedLight.directSpecular.r, reflectedLight.directSpecular.b);");
    if (thm.lamps && !o.basic) f = f.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n{ vec3 lq = diffuseColor.rgb*wLit(vWP)" + (o.noNormal ? "" : "*(.55 + .45*clamp(normalize(vWN).y + .35, 0., 1.))") + "; totalEmissiveRadiance += lq/(1. + 1.5*max(lq.r, max(lq.g, lq.b))); }");
    if (o.emissive) f = f.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + o.emissive);
    if (std && o.rough) f = f.replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n" + o.rough);
    if (std && o.normal) f = f.replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n" + o.normal);
    sh.fragmentShader = wxLights(f, o);
  };
  return m;
}
const MAT_TERRAIN = { fDecl: `vec3 gTn; float gWet;`, color: `
  vec3 N = normalize(vWN); vec2 p = vWP.xz; float cd = distance(cameraPosition, vWP);
  vec4 n1 = texture2D(uN, p*.0061), n2 = texture2D(uN, p*.037 + .3); float far = smoothstep(50., 190., cd);
  vec2 u = p/uScale.x; vec2 ur = mat2(.8, .6, -.6, .8)*u*.83 + .37;
  vec3 g = texture2D(uG, u).rgb;
  #ifndef LOWQ
    g = mix(g, texture2D(uG, ur).rgb, smoothstep(.4, .6, n2.g + (wLum(g) - .3)*.4));
  #endif
  vec3 gFar = texture2D(uG, u*.13).rgb; g = mix(g, gFar, far*.75);
  g *= .72 + n1.r*.56; g *= mix(uTA, uTB, smoothstep(.35, .75, n1.g*.6 + n2.r*.4));
  float out_ = length(max(vec2(0.), max(-p, p - uBox)));
  #ifdef K_FARM
    g *= 1.35; float clover = smoothstep(.55, .7, n2.b); g = mix(g, g*vec3(.62, .82, .55), clover*.7);
    // patchwork of fields and woods on the far hills
    vec2 fp = mat2(.94, .34, -.34, .94)*(p + (n1.rg - .5)*30.)/vec2(118., 82.); vec2 fi = floor(fp), ff = fract(fp); float fh = fract(sin(dot(fi, vec2(12.9, 78.2)))*43758.5);
    vec3 crop = fh < .3 ? vec3(.40, .30, .085) : fh < .55 ? vec3(.115, .17, .03) : fh < .8 ? vec3(.17, .21, .045) : vec3(.20, .125, .06);
    crop *= .8 + .4*n2.r; crop *= 1. - .16*step(.5, fract(fp.y*14.))*smoothstep(500., 160., cd);
    float hedge = smoothstep(.045, .02, min(min(ff.x, 1. - ff.x), min(ff.y, 1. - ff.y)));
    float wood = max(smoothstep(.56, .62, texture2D(uN, p*.0021 + .13).b + (n2.g - .5)*.22), hedge); vec3 trees = vec3(.030, .062, .016)*(.5 + 1.3*texture2D(uN, p*.055).g);
    float fo = smoothstep(62., 110., out_); g = mix(g, mix(crop, trees, wood), fo*.92);
  #endif
  #ifdef K_STADIUM
    g *= 1.25; g *= .86 + .28*step(.5, fract((p.x + p.y*.35)/22.));
    g = mix(g, vec3(.075, .07, .055)*(.6 + n2.r*.8), smoothstep(30., 90., out_));
  #endif
  #ifdef K_DESERT
    g *= 1.18; g = mix(g, g*vec3(.80, .60, .48), smoothstep(.5, .72, n2.b)*.75);
  #endif
  #ifdef K_SNOW
    g = mix(g, vec3(.80, .85, .92), .45); g *= .93 + n2.g*.14;
  #endif
  float wetS = 0.;
  #ifdef K_BEACH
    g *= 1.28; g *= .90 + .2*texture2D(uN, vec2(p.x*.004, p.y*.03)).g;                       // long wind-blown streaks
    float veg = smoothstep(.44, .60, n1.b*.6 + n2.r*.4 + smoothstep(8., 30., vWP.y)*.35)*smoothstep(25., 70., out_)*smoothstep(1.2, 5., vWP.y); vec3 gr = mix(vec3(.10, .17, .035), vec3(.045, .10, .022), n2.g)*(.6 + .8*texture2D(uN, p*.09).r); g = mix(g, gr, veg);
    wetS = smoothstep(.10, -.55, vWP.y + (n2.g - .5)*.35); g *= mix(vec3(1.), vec3(.56, .50, .45), wetS);
    g = mix(g, g*.8, smoothstep(.60, .66, n2.b)*smoothstep(-.4, .1, vWP.y)*.35);
  #endif
  #ifdef K_CITY
    vec2 sl = p/14.; vec2 sf = fract(sl); float slab = step(.60, texture2D(uN, floor(sl)*.0137 + .21).r)*(1. - smoothstep(30., 60., out_)); float jo = smoothstep(.035, .012, min(min(sf.x, 1. - sf.x), min(sf.y, 1. - sf.y)));
    vec3 conc = vec3(.30, .295, .28)*(.75 + .5*n2.r)*(1. - .55*jo); g = mix(g, conc, slab*smoothstep(.30, .52, n2.g + (n1.r - .5)*.25)*.6);
    wetS = smoothstep(.60, .67, n1.b*.7 + n2.r*.3)*(1. - far); g *= 1. - .55*wetS;
  #endif
  #ifdef K_DOCKS
    { vec2 sl = p/16., sf = fract(sl), si = floor(sl); float jo = smoothstep(.022, .008, min(min(sf.x, 1. - sf.x), min(sf.y, 1. - sf.y))); g *= .92 + .16*texture2D(uN, si*.0137 + .21).r; g *= 1. - .5*jo; g *= 1. - .35*smoothstep(.60, .70, n2.b)*(1. - far);
      vec2 bb = p/vec2(44., 19.), bf = fract(bb); float bay = max(step(abs(bf.x - .5), .0045), step(abs(bf.y - .5), .0105)*step(.06, bf.x)*step(bf.x, .94))*step(.52, texture2D(uN, floor(bb)*.031 + .4).g); g = mix(g, vec3(.62, .40, .04), bay*.7*smoothstep(.25, .45, n2.r)); }
  #endif
  #ifdef K_TOUGE
    { float moss = smoothstep(.50, .66, n1.b*.6 + n2.r*.4); g = mix(g*1.05, vec3(.075, .105, .022)*(.5 + texture2D(uN, p*.11).g), moss*.6);
      vec4 w1 = texture2D(uN, p*.019), w2 = texture2D(uN, p*.0047 + .3); vec3 fc = mix(vec3(.040, .072, .020), mix(vec3(.30, .085, .014), vec3(.34, .19, .025), smoothstep(.45, .6, w1.b)), smoothstep(.44, .56, w2.g + (w1.r - .5)*.5)); fc *= .45 + 1.25*texture2D(uN, p*.062).g; g = mix(g, fc, smoothstep(55., 110., out_)*.95); }
  #endif
  #ifdef K_AIRFIELD
    { g *= 1.25; float dry = smoothstep(.45, .62, n1.b*.6 + n2.g*.4); g = mix(g, vec3(.30, .235, .095)*(.6 + .8*texture2D(uN, p*.12).r), dry*.62);
      float ap = smoothstep(3., 1., p.x + (n2.g - .5)*1.5)*smoothstep(-96., -94., p.x)*smoothstep(-40., -38., p.y)*smoothstep(uBox.y + 40., uBox.y + 38., p.y); vec2 sf = fract(p/13.); float jo = smoothstep(.03, .010, min(min(sf.x, 1. - sf.x), min(sf.y, 1. - sf.y)));
      vec3 co = texture2D(uD, p/uScale.y).rgb*uDT*(.9 + n2.r*.3); co = mix(co, vec3(.10, .13, .035), jo*.75*smoothstep(.3, .6, n2.b)); co = mix(co, vec3(.68, .46, .05), step(abs(p.x + 34. + 5.*sin(p.y*.02)), .22)*.8); g = mix(g, co, ap);
      vec4 w2 = texture2D(uN, p*.0041 + .3); g = mix(g, vec3(.032, .060, .017)*(.5 + 1.2*texture2D(uN, p*.055).g), smoothstep(.54, .58, w2.b + (n2.g - .5)*.15)*smoothstep(80., 130., out_)*.9); }
  #endif
  // slopes turn to rock
  float slope = 1. - N.y;
  #ifdef K_DESERT
    float rk = smoothstep(.07, .17, slope + (n2.g - .5)*.07); rk = max(rk, smoothstep(.62, .75, n1.b)*.35);
  #elif defined(K_BEACH)
    float rk = smoothstep(.17, .30, slope + (n2.g - .5)*.1)*smoothstep(1.5, 6., vWP.y);
  #elif defined(K_SNOW)
    float rk = smoothstep(.16, .30, slope + (n2.g - .5)*.22 + (n1.b - .5)*.1)*smoothstep(4., 16., vWP.y);
  #else
    float rk = smoothstep(.22, .36, slope + (n2.g - .5)*.1)*.6*smoothstep(20., 45., out_);
  #endif
  g = mix(g, wRock(vWP, N), rk);
  // worn dirt beside the track
  float d = texture2D(uDist, (p*10. + uDG.x)/uDG.yz + uDG.w/uDG.yz).r*1000.;
  vec3 dirt = texture2D(uD, p/uScale.y).rgb; float hb = (n2.g - .5)*62. + (n1.g - .5)*34. + (wLum(g) - wLum(dirt))*26.;
  #ifdef K_PAVED
    hb *= .16;
  #endif
  #ifdef K_SNOW
    float wear = (1. - smoothstep(uWear.x, uWear.y, d + (n2.g - .5)*34.))*.92; wear = max(wear, .20*(1. - smoothstep(120., 210., d + hb)));
  #else
    float wear = 1. - smoothstep(uWear.x, uWear.y, d + hb);
  #endif
  dirt *= uDT*(.9 + n2.r*.45);
  #ifdef K_SNOW
    dirt *= 1.7;
  #endif
  g = mix(g, dirt*1.06, wear);
  gTn = vec3(0., 0., 1.);
  #ifndef LOWQ
    gTn = mix(texture2D(uGn, u).xyz, texture2D(uDn, p/uScale.y).xyz, wear)*2. - 1.; gTn.xy *= (1. - far)*(1. - rk);
  #endif
  diffuseColor.rgb = g;`,
  rough: `roughnessFactor = mix(.95, .82, wear);
  #ifdef K_SNOW
    roughnessFactor = .62;
  #endif
  #if defined(K_BEACH) || defined(K_CITY)
    roughnessFactor = mix(roughnessFactor, .16, wetS*(1. - wear*.7)); gTn.xy *= 1. - wetS*.85;
  #endif`,
  normal: `{ float k = .9;
  #ifdef K_SNOW
    k = .55;
  #endif
  vec3 nw = normalize(normalize(vWN) + vec3(gTn.x, 0., gTn.y)*k); normal = normalize((viewMatrix*vec4(nw, 0.)).xyz); }` };
const MAT_TRACK = { vDecl: "attribute vec4 aT; attribute vec2 aA; varying vec4 vT; varying vec2 vA;", vMain: "vT = aT; vA = aA;", fDecl: "varying vec4 vT; varying vec2 vA; vec3 gTn; float gWet, gRut, gPud;", color: `
  vec2 p = vWP.xz; float cd = distance(cameraPosition, vWP), lat = vT.x, s = vT.y; vec4 n1 = texture2D(uN, p*.0083 + .2), n2 = texture2D(uN, p*.045); vec4 ns = texture2D(uN, vec2(lat*.42 + .1, s*.00055)), ns2 = texture2D(uN, vec2(lat*1.3, s*.0013));
  vec2 u = p/uScale.y; vec3 c = texture2D(uD, u).rgb;
  #ifndef LOWQ
    c = mix(c, texture2D(uD, mat2(.6, .8, -.8, .6)*u*.79 + .41).rgb, smoothstep(.42, .58, n2.g));
  #endif
  c = mix(c, texture2D(uD, u*.17).rgb, smoothstep(40., 150., cd)*.7);
  c *= uDT*(.92 + n1.r*.46);
  #ifdef K_SNOW
    c = mix(c*1.6, vec3(.215, .150, .105), .42);
  #endif
  // darker packed groove on the racing line, fluffy lighter dirt outside it
  float g = lat - vT.z, gr = exp(-pow(abs(g)/(.44 + (n1.g - .5)*.22), 3.));
  c *= mix(vec3(1.12, 1.10, 1.07), vec3(.70, .66, .63), gr*(.62 + .5*ns.g));
  c *= .93 + .16*ns2.r;
  // tyre ruts: a few pairs of wandering wheel lines
  gRut = 0.; float rd = 0.;
  for (int i = 0; i < 3; i++) { float fi = float(i), w = g + (texture2D(uN, vec2(.21*fi + .07, s*.00042 + fi*.37)).r - .5)*(.35 + fi*.42) + (fi - 1.)*.10; w = abs(w) - .115; float r = exp(-w*w/.00055)*smoothstep(.36, .6, texture2D(uN, vec2(.4 + fi*.2, s*.0008)).g + .1); rd = max(rd, r); gRut += r*sign(-w)*.5*sign(g); }
  float lugs = .5 + .5*sin(s*1.9 + abs(g)*50.); c *= 1. - rd*(.20 + .14*lugs*smoothstep(45., 12., cd));
  // damp patches
  gWet = smoothstep(.60, .74, n1.b*.75 + n2.b*.25)*(.35 + .65*gr); 
  #ifdef K_SNOW
    gWet = max(gWet, gr*.45);
  #endif
  #ifdef K_DESERT
    gWet *= .15;
  #endif
  #ifdef K_BEACH
    gWet *= .55; c *= 1.12;
  #endif
  #ifdef K_CITY
    c *= 1.25; gPud = smoothstep(.575, .61, texture2D(uN, p*.021 + .43).b + (n2.r - .5)*.05); gWet = max(gWet, gPud); gRut *= 1. - gPud;      // puddles
  #endif
  c *= 1. - .42*gWet;
  // loose crumbs drifting to the edges
  float e = smoothstep(.66, 1.02, abs(lat) + (n2.r - .5)*.34); vec3 loose = texture2D(uD, u*1.9).rgb*uDT*1.22;
  #ifdef K_SNOW
    loose = mix(loose, vec3(.62, .67, .74), smoothstep(.80, .98, abs(lat) + (n2.r - .5)*.3));
  #endif
  c = mix(c, loose, e*.75);
  // painted jump faces: kerb stripes up both sides, a bright lip and chalk chevrons
  if (vT.w > .001) { float wearP = smoothstep(.22, .5, n2.g*.5 + n2.r*.5 + .06);
    float side = smoothstep(.79, .80, abs(lat))*smoothstep(.985, .975, abs(lat)); vec3 pc = mix(uP2, vec3(.93), step(.5, fract(s/36.)));
    c = mix(c, pc*(.75 + .3*n2.r), side*wearP*.95);
    float lip = smoothstep(.885, .90, vT.w); vec3 lc = mix(uP2, vec3(.95), step(.5, fract(lat*4.))); c = mix(c, lc*(.8 + .25*n2.r), lip*wearP*.95);
    float ch = vT.w*2.6 - (1. - abs(lat))*.55; float cv = smoothstep(.0, .04, fract(ch))*smoothstep(.34, .30, fract(ch)); c = mix(c, vec3(.92, .90, .84), cv*(1. - smoothstep(.60, .62, abs(lat)))*(1. - lip)*wearP*.55); }
  // chequered start line
  { float q = s < 40. ? s : s - uLen; if (q > -1. && q < 26.) { float k = mod(floor(q/8.667) + floor((lat + 1.)*11.), 2.); c = mix(c, vec3(k > .5 ? .88 : .03), .90*smoothstep(.12, .34, n2.g)*step(abs(lat), .985)); }
    float qb = q < 0. ? -q : 1e5; if (qb < 520.) { float bay = abs(fract(qb/86.) - .5)*86., lx = abs(abs(lat) - .40); float ln = step(lx, .20)*step(abs(bay - 40.), 1.8) + step(abs(lx - .20), .012)*step(26., bay); c = mix(c, vec3(.86), clamp(ln, 0., 1.)*.65*smoothstep(.2, .5, n2.g)); } }
  gTn = vec3(0., 0., 1.);
  #ifndef LOWQ
    gTn = texture2D(uDn, u).xyz*2. - 1.; vec3 t2 = texture2D(uDn, u*.31).xyz*2. - 1.; gTn.xy = (gTn.xy*(1. - .45*gr) + t2.xy*.6)*(1. - .7*gWet)*(1. - smoothstep(90., 220., cd));
  #endif
  #ifdef K_CITY
    gTn.xy *= 1. - gPud;
  #endif
  diffuseColor.rgb = c;`,
  rough: "roughnessFactor = mix(.96, .74, gr); roughnessFactor = mix(roughnessFactor, .44, gWet*.8);\n#ifdef K_CITY\nroughnessFactor = mix(roughnessFactor, .16, gPud);\n#endif",
  normal: `{ vec2 L = vec2(-vA.y, vA.x); vec3 nw = normalize(normalize(vWN) + vec3(gTn.x, 0., gTn.y)*1.05 + vec3(L.x, 0., L.y)*gRut*.35*(1. - smoothstep(25., 70., cd))); normal = normalize((viewMatrix*vec4(nw, 0.)).xyz); }` };
// asphalt or old concrete with painted lines, rubber and tyre marks (THEMES.paved)
const MAT_PAVED = { vDecl: MAT_TRACK.vDecl, vMain: MAT_TRACK.vMain, fDecl: "varying vec4 vT; varying vec2 vA; vec3 gTn; float gRub, gPnt; float ln(float x, float c, float w) { float f = fwidth(x) + .0005; return 1. - smoothstep(w, w + f*1.2, abs(x - c)); }", color: `
  vec2 p = vWP.xz; float cd = distance(cameraPosition, vWP), lat = vT.x, s = vT.y, al = abs(lat), cor = smoothstep(.12, .30, abs(vT.z)); vec4 n1 = texture2D(uN, p*.0083 + .2), n2 = texture2D(uN, p*.045);
  vec2 u = p/uScale.y; vec3 c = texture2D(uD, u).rgb; c = mix(c, texture2D(uD, mat2(.6, .8, -.8, .6)*u*.63 + .41).rgb, smoothstep(.4, .6, n1.g)); c = mix(c, texture2D(uD, u*.17).rgb, smoothstep(40., 150., cd)*.6);
  c *= uDT*(.80 + n1.r*.44); gRub = 0.; gPnt = 0.; vec3 pc = vec3(.80, .79, .74); float wearP = smoothstep(.20, .46, n2.g*.6 + n2.r*.4 + .02);
  #ifdef K_DOCKS
    c *= 1.22; vec2 rp = floor(p/vec2(23., 17.)); float pt = step(.68, texture2D(uN, rp*.043 + .1).b); c *= 1. - .22*pt;      // patched squares
  #endif
  #ifdef K_TOUGE
    c *= .86;
  #endif
  #ifdef K_AIRFIELD
    { vec2 sf = vec2(fract(s/130.), fract(lat*2. + .5)); float jo = max(1. - smoothstep(.0025, .006, abs(sf.x - .5)), 1. - smoothstep(.010, .022, abs(sf.y - .5))); c *= .93 + .16*texture2D(uN, vec2(floor(s/130. + .5)*.17, floor(lat*2. + .5)*.23)).r; vec3 weed = mix(vec3(.05, .045, .035), vec3(.10, .15, .035), smoothstep(.5, .62, n2.b)); c = mix(c, weed, jo*.8); }
  #endif
  // sealed cracks
  { float cr = abs(texture2D(uN, p*.013 + .7).g - .5 + (n2.b - .5)*.09); c *= 1. - .45*smoothstep(.0045, .0015, cr)*smoothstep(130., 40., cd); }
  // paint
  gPnt = ln(al, .945, .016);
  #ifdef K_TOUGE
    { float y = ln(al, .030, .012); gPnt = max(gPnt, y); pc = mix(pc, vec3(.72, .42, .03), step(al, .1)); }
  #elif defined(K_AIRFIELD)
    gPnt = max(gPnt, ln(lat, 0., .034)*step(.42, fract(s/150.))); gPnt = max(gPnt, ln(al, .88, .010));
  #else
    gPnt = max(gPnt, ln(lat, 0., .014)*step(.5, fract(s/64.)));
  #endif
  // drift zones: painted stripes along the outside of the bends
  { float o = -lat*sign(vT.z), z = step(.66, o)*step(o, .90)*smoothstep(.26, .30, abs(vT.z)); float st = step(.5, fract(s/46. + o*2.2)); float e = max(ln(o, .66, .010), ln(o, .90, .010))*smoothstep(.26, .30, abs(vT.z)); gPnt = max(gPnt, max(z*st*.75, e)); pc = mix(pc, uP2, max(z*st, 0.)*step(o, .895)*step(.665, o)); }
  c = mix(c, pc, gPnt*wearP*.9);
  // chequered start line and grid boxes
  { float q = s < 40. ? s : s - uLen; if (q > -1. && q < 26.) { float k = mod(floor(q/8.667) + floor((lat + 1.)*11.), 2.); c = mix(c, vec3(k > .5 ? .86 : .03), .92*step(al, .93)); }
    float qb = q < 0. ? -q : 1e5; if (qb < 520.) { float bay = abs(fract(qb/86.) - .5)*86., lx = abs(al - .40); float l = step(lx, .20)*step(abs(bay - 40.), 1.8) + step(abs(lx - .20), .012)*step(26., bay); c = mix(c, vec3(.84), clamp(l, 0., 1.)*.8*wearP); } }
  // rubber: a dark band on the racing line and long curved slides, pairs of tyres swinging across the road
  float g = lat - vT.z; gRub = exp(-pow(abs(g)/(.42 + (n1.g - .5)*.2), 4.))*(.20 + .26*cor);
  for (int i = 0; i < 4; i++) { float fi = float(i), a = (texture2D(uN, vec2(.17*fi + .11, s*(.00036 + .00009*fi) + fi*.31)).g - .5)*(1.5 + .5*fi), w = lat - vT.z*.6 - a, wd = .075 + .05*sin(s*.004 + fi*2.); float r = max(1. - smoothstep(.012, .026, abs(w - wd)), 1. - smoothstep(.012, .026, abs(w + wd))); r *= smoothstep(.50, .60, texture2D(uN, vec2(.3 + fi*.23, s*.0011)).b + cor*.10)*(.6 + .4*n2.g); gRub = max(gRub, r*.62); }
  c *= 1. - gRub; c = mix(c, vec3(.022, .021, .021), gRub*.18);
  // leaves, sand or grass blown to the edges
  float e = smoothstep(.80, 1.02, al + (n2.r - .5)*.28);
  #ifdef K_TOUGE
    c = mix(c, texture2D(uG, p/uScale.x).rgb*uTA*.95, e*.72);
  #else
    c *= 1. - .22*e;
  #endif
  gTn = vec3(0., 0., 1.);
  #ifndef LOWQ
    gTn = texture2D(uDn, u).xyz*2. - 1.; gTn.xy *= (1. - smoothstep(60., 180., cd))*(1. - .5*gPnt);
  #endif
  diffuseColor.rgb = c;`,
  rough: "roughnessFactor = mix(.86, .60, clamp(gRub*1.4, 0., 1.)); roughnessFactor = mix(roughnessFactor, .55, gPnt*.6);",
  normal: "{ vec3 nw = normalize(normalize(vWN) + vec3(gTn.x, 0., gTn.y)*.7); normal = normalize((viewMatrix*vec4(nw, 0.)).xyz); }" };
// low concrete kerb beside a paved road, painted in the bends
const MAT_KERB = { vDecl: MAT_TRACK.vDecl, vMain: "vT = aT; vA = aA;", fDecl: "varying vec4 vT; varying vec2 vA;", color: `
  float sec = step(.5, fract(vT.y/64.)); vec3 c = mix(uP1, mix(uP2, uP3, sec), step(.5, vT.z)); float jt = 1. - smoothstep(.8, 1.5, abs(mod(vT.y, 32.) - 16.)); vec4 nz = texture2D(uN, vWP.xz*.11); c *= .74 + .34*nz.r; c *= 1. - .4*jt*(1. - smoothstep(30., 90., distance(cameraPosition, vWP))); c = mix(c, c*.35, smoothstep(.55, .70, nz.g)*.45); diffuseColor.rgb = c;` };
// corrugated drainage pipe: aT = (angle, s, corner 0..1, height)
const MAT_PIPE = { vDecl: "attribute vec4 aT; attribute vec2 aA; varying vec4 vT; varying vec2 vA;", vMain: "vT = aT; vA = aA;", fDecl: "varying vec4 vT; varying vec2 vA; float gRd;", color: `
  float cd = distance(cameraPosition, vWP), fade = 1. - smoothstep(18., 60., cd), ph = vT.y*2.35, rg = sin(ph);
  float cor = step(.5, vT.z), sec = step(.5, fract(vT.y/64.)); vec3 c = mix(uP1, mix(uP2, uP3, sec), cor);
  float seam = 1. - smoothstep(1.6, 2.2, abs(fract(vT.y/(cor > .5 ? 32. : 260.) + .001) - .5)*0. + abs(mod(vT.y + 130., 260.) - 130.)); 
  vec4 nz = texture2D(uN, vec2(vT.y*.004, vT.x*.3)); c *= 1. - fade*.42*smoothstep(.15, -.85, rg); c = mix(c, c*.35, seam*(1. - cor));
  float mud = smoothstep(.62, .05, vT.w + (nz.g - .5)*.55); c = mix(c, uDT*vec3(.23, .17, .12), mud*.78); c *= .88 + .2*nz.r; gRd = cos(ph)*fade; diffuseColor.rgb = c;`,
  rough: "roughnessFactor = mix(.42, .9, mud);", normal: "{ vec3 nw = normalize(normalize(vWN) - vec3(vA.x, 0., vA.y)*gRd*.55); normal = normalize((viewMatrix*vec4(nw, 0.)).xyz); }" };
const GRIME = `{ vec3 an = abs(vWN); vec2 q = an.y > .7*length(vWN) ? vWP.xz : vec2(vWP.x + vWP.z, vWP.y); float a = texture2D(uN, q*.043).r, b = texture2D(uN, q*vec2(.21, .05)).g; diffuseColor.rgb *= .74 + .30*a + .20*b; }`;

// ---------- geometry kits ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);
let frameM = new THREE.Matrix4();          // current local frame for kit parts
function at(x, y, z, ry = 0) { frameM = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z); }
const mtx = (x, y, z, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, "YXZ")), _s.set(sx, sy, sz));
// Split one merged mesh into map tiles that share the same vertex data, so whatever is off screen (or outside the shadow box) costs nothing.
const tileOf = (x, z) => { const nx = LOW ? 2 : 3, w = WORLD.w*S, h = WORLD.h*S; return Math.max(0, Math.min(nx - 1, Math.floor(x/w*nx))) + nx*Math.max(0, Math.min(1, Math.floor(z/h*2))); };
function tiled(g, mat, cast, minTris = 900) {
  const ix = g.index.array, P = g.attributes.position.array, sets = new Map(), out = [], add = geo => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; world.add(m); out.push(m); };
  if (ix.length/3 < minTris) { add(g); return out; }
  for (let i = 0; i < ix.length; i += 3) { const a = ix[i]*3, k = tileOf(P[a], P[a+2]); let l = sets.get(k); if (!l) sets.set(k, l = []); l.push(ix[i], ix[i+1], ix[i+2]); }
  for (const l of sets.values()) {
    const q = new THREE.BufferGeometry(); for (const n in g.attributes) q.setAttribute(n, g.attributes[n]); q.setIndex(P.length/3 > 65535 ? new THREE.Uint32BufferAttribute(l, 1) : new THREE.Uint16BufferAttribute(l, 1));
    const b = new THREE.Box3(); for (const v of l) b.expandByPoint(_v.set(P[v*3], P[v*3+1], P[v*3+2])); q.boundingBox = b; q.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); q.boundingSphere.radius += 1; add(q);
  }
  return out;
}
// instanced props, one InstancedMesh per map tile. list items: {x, z, put(mesh, i)}
function tiledInst(geo, mat, list, cast) {
  const sets = new Map(); for (const o of list) { const k = list.length > 24 ? tileOf(o.x, o.z) : 0; if (!sets.has(k)) sets.set(k, []); sets.get(k).push(o); }
  for (const l of sets.values()) { const m = inst(geo, mat, l.length, cast); m.receiveShadow = true; l.forEach((o, i) => o.put(m, i)); m.computeBoundingSphere(); }
}
class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.w = []; }
  add(geo, m, color = 0xffffff, o = {}) {       // o.uv: [u0,v0,u1,v1] atlas rect, o.wave: fn(x,y,z)->flutter, o.gain
    m = m ? frameM.clone().multiply(m) : frameM; const nm = new THREE.Matrix3().getNormalMatrix(m), P = geo.attributes.position, Nn = geo.attributes.normal, Uv = geo.attributes.uv, base = this.p.length/3;
    _c.set(color); const g = o.gain || 1, r = o.uv;
    for (let k = 0; k < P.count; k++) {
      _v.fromBufferAttribute(P, k); this.w.push(o.wave ? o.wave(_v.x, _v.y, _v.z) : 0); _v.applyMatrix4(m); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(Nn, k).applyMatrix3(nm).normalize(); this.n.push(_v.x, _v.y, _v.z); this.c.push(_c.r*g, _c.g*g, _c.b*g);
      const a = Uv ? Uv.getX(k) : 0, b = Uv ? Uv.getY(k) : 0; if (r) this.u.push(r[0] + (r[2]-r[0])*a, r[1] + (r[3]-r[1])*b); else this.u.push(a, b);
    }
    if (geo.index) for (const k of geo.index.array) this.i.push(base + k); else for (let k = 0; k < P.count; k++) this.i.push(base + k);
  }
  mesh(mat, cast = true, split = true) {
    if (!this.i.length) { mat.dispose(); return null; }
    const g = new THREE.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); f("position", this.p, 3); f("normal", this.n, 3); f("color", this.c, 3); f("uv", this.u, 2); f("aW", this.w, 1);
    g.setIndex(this.i); return tiled(g, mat, cast, split ? 900 : Infinity);
  }
}
// box with chamfered edges so it catches light like a made thing
const boxCache = new Map();
function cboxGeo(w, h, d, b) {
  const key = [w, h, d, b].map(v => v.toFixed(2)).join(); let g = boxCache.get(key); if (g) return g;
  const H = [w/2, h/2, d/2], pos = [], nor = [], face = pts => { const a = _v.clone().fromArray(pts[0]), e1 = new THREE.Vector3().fromArray(pts[1]).sub(a), e2 = new THREE.Vector3().fromArray(pts[2]).sub(a), n = e1.cross(e2).normalize(); const c = [0, 1, 2].map(k => pts.reduce((s, p) => s + p[k], 0)); if (n.x*c[0] + n.y*c[1] + n.z*c[2] < 0) { pts.reverse(); n.negate(); }
    for (let k = 2; k < pts.length; k++) for (const p of [pts[0], pts[k-1], pts[k]]) { pos.push(...p); nor.push(n.x, n.y, n.z); } };
  const V = (s, ax) => s.map((k, i) => k*(i === ax ? H[i] : H[i] - b));      // corner pulled onto the face of axis ax
  for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) { const [u, v] = [0, 1, 2].filter(k => k !== ax); face([[1,1],[1,-1],[-1,-1],[-1,1]].map(([a, c]) => { const s = []; s[ax] = sg; s[u] = a; s[v] = c; return V(s, ax); })); }
  for (let ax = 0; ax < 3; ax++) { const [u, v] = [0, 1, 2].filter(k => k !== ax); for (const a of [-1, 1]) for (const c of [-1, 1]) { const s1 = [], s2 = []; s1[ax] = -1; s2[ax] = 1; s1[u] = s2[u] = a; s1[v] = s2[v] = c; face([V(s1, u), V(s2, u), V(s2, v), V(s1, v)]); } }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) face([V([x,y,z], 0), V([x,y,z], 1), V([x,y,z], 2)]);
  g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); boxCache.set(key, g); return g;
}
const unitBox = new THREE.BoxGeometry(1, 1, 1);
function box(kit, w, h, d, x, y, z, c, ry = 0, rx = 0, rz = 0) {
  const b = Math.min(w, h, d); if (!LOW && b > 0.35) kit.add(cboxGeo(w, h, d, Math.min(0.14, b*0.16)), mtx(x, y, z, ry, rx, rz), c); else kit.add(unitBox, mtx(x, y, z, ry, rx, rz, w, h, d), c);
}
// timber: grain texture runs along the longest side of every face
function plank(kit, w, h, d, x, y, z, c, ry = 0, rx = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d), u = g.attributes.uv, D = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]], o = rand();
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f*4 + k, a = u.getX(i)*D[f][0], b = u.getY(i)*D[f][1]; if (D[f][0] >= D[f][1]) u.setXY(i, a/12 + o, b/4 + o); else u.setXY(i, b/12 + o, a/4 + o); }
  kit.add(g, mtx(x, y, z, ry, rx, rz), c);
}
const cylCache = new Map();
function cyl(r0, r1, sides, open = true) { const k = r0.toFixed(3) + "," + r1.toFixed(3) + "," + sides + open; let g = cylCache.get(k); if (!g) cylCache.set(k, g = new THREE.CylinderGeometry(r1, r0, 1, sides, 1, open)); return g; }
function beam(kit, a, b, r, c, sides = 5, r2 = r, open = true) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length(); if (l < 0.01) return;
  const m = new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.multiplyScalar(1/l)), new THREE.Vector3(1, l, 1)); kit.add(cyl(r, r2, sides, open), m, c);
}
// square lattice truss from a to b
function truss(kit, a, b, w, r, c, seg) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(); d.normalize();
  const s = Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), t = d.clone().cross(s).normalize(), k = Math.max(2, Math.round(L/seg)), P = (i, q) => A.clone().addScaledVector(d, L*i/k).addScaledVector(s, (q < 2 ? -1 : 1)*w/2).addScaledVector(t, (q === 0 || q === 3 ? -1 : 1)*w/2).toArray();
  for (let q = 0; q < 4; q++) beam(kit, P(0, q), P(k, q), r, c, LOW ? 4 : 6);
  for (let i = 0; i < k; i++) for (let q = 0; q < 4; q++) { const o = (q + 1)%4; beam(kit, P(i, i%2 ? q : o), P(i + 1, i%2 ? o : q), r*0.55, c, 4); if (!LOW) beam(kit, P(i, q), P(i, o), r*0.5, c, 3); }
}
const planeGeo = new THREE.PlaneGeometry(1, 1);
let K = {};      // kits of the track being built

// ---------- sign atlas (made-up sponsors) ----------
const SG = {}; let signTexC = null;
const SPON = ["volt", "apex", "torq", "nitro", "grip", "rush2"];
function paintSigns(g) {
  const cell = (n, x, y, w, h, f) => { SG[n] = [(x + 5)/2048, 1 - (y + h - 5)/1024, (x + w - 5)/2048, 1 - (y + 5)/1024]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h); g.restore(); };
  const F = "'Russo One', Impact, sans-serif", bg = (w, h, a, b) => { const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, w, h); };
  const txt = (s, x, y, px, c, sk = -0.14, al = "center", max) => { g.save(); g.translate(x, y); g.transform(1, 0, sk, 1, 0, 0); g.font = px + "px " + F; g.textAlign = al; g.textBaseline = "middle"; g.fillStyle = c; g.fillText(s, 0, 0, max); g.restore(); };
  const poly = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); };
  const chk = (x, y, n, m, s) => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { g.fillStyle = (i + j)%2 ? "#111" : "#f2f2f2"; g.fillRect(x + i*s, y + j*s, s, s); } };
  cell("rush", 0, 0, 1024, 256, (w, h) => { bg(w, h, "#15171c", "#262a33"); poly("#ff6a1f", [0, h], [150, 0], [230, 0], [80, h]); poly("#ffb31f", [100, h], [250, 0], [280, 0], [130, h]); txt("RC RUSH", 610, 134, 168, "#ffffff"); chk(0, 0, 32, 1, 32); chk(0, 224, 32, 1, 32); });
  cell("start", 1024, 0, 1024, 256, (w, h) => { bg(w, h, "#e8450f", "#ff7a1f"); chk(0, 0, 4, 8, 32); chk(w - 128, 0, 4, 8, 32); txt("START", w/2, 134, 170, "#fff"); });
  cell("volt", 0, 256, 512, 256, (w, h) => { bg(w, h, "#ffd21a", "#ffbe00"); poly("#15171c", [86, 24], [36, 140], [84, 140], [62, 232], [148, 100], [98, 100], [128, 24]); txt("VOLT", 318, 136, 128, "#15171c"); });
  cell("apex", 512, 256, 512, 256, (w, h) => { bg(w, h, "#0c4fc4", "#0a2f86"); poly("#fff", [92, 40], [24, 214], [66, 214], [92, 138], [118, 214], [160, 214]); poly("#35c8ff", [92, 160], [74, 214], [110, 214]); txt("APEX", 326, 136, 122, "#fff"); });
  cell("torq", 1024, 256, 512, 256, (w, h) => { bg(w, h, "#d11b1b", "#9d0f14"); g.strokeStyle = "#fff"; g.lineWidth = 20; g.beginPath(); g.arc(94, 128, 44, 0, 7); g.stroke(); for (let k = 0; k < 8; k++) { g.save(); g.translate(94, 128); g.rotate(k*Math.PI/4); g.fillStyle = "#fff"; g.fillRect(-10, -72, 20, 24); g.restore(); } txt("TORQ", 326, 136, 118, "#fff"); });
  cell("nitro", 1536, 256, 512, 256, (w, h) => { bg(w, h, "#17181d", "#2b2140"); poly("#ff3d8b", [30, 214], [74, 120], [60, 100], [104, 36], [96, 96], [132, 84], [108, 214]); poly("#ffb7d5", [60, 214], [84, 140], [92, 214]); txt("NITRO", 326, 136, 104, "#ff4f97"); });
  cell("grip", 0, 512, 512, 256, (w, h) => { bg(w, h, "#0f8a4c", "#0a5f38"); for (let k = 0; k < 4; k++) poly("#c9ff5a", [20 + k*30, 220], [54 + k*30, 128], [20 + k*30, 36], [38 + k*30, 36], [72 + k*30, 128], [38 + k*30, 220]); txt("GRIP+", 338, 136, 100, "#fff"); });
  cell("rush2", 512, 512, 512, 256, (w, h) => { bg(w, h, "#ff6a1f", "#e8450f"); poly("#15171c", [0, h], [60, 0], [96, 0], [36, h]); txt("RC RUSH", 286, 136, 88, "#fff"); });
  const arrow = d => (w, h) => { g.fillStyle = "#121316"; g.fillRect(0, 0, w, h); g.strokeStyle = "#ffcf1a"; g.lineWidth = 10; g.strokeRect(9, 9, w - 18, h - 18); g.save(); g.translate(w/2, h/2); g.scale(d, 1); poly("#ffcf1a", [-66, -92], [4, -92], [78, 0], [4, 92], [-66, 92], [8, 0]); g.restore(); };
  cell("chevR", 1024, 512, 256, 256, arrow(1)); cell("chevL", 1280, 512, 256, 256, arrow(-1));
  const warn = (label, paint) => (w, h) => { g.fillStyle = "#ffcf1a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#121316"; g.lineWidth = 12; g.strokeRect(12, 12, w - 24, h - 24); g.strokeStyle = g.fillStyle = "#121316"; g.lineWidth = 16; g.lineJoin = "round"; paint(); txt(label, w/2, 206, 50, "#121316", 0); };
  const line = (...p) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
  cell("ramp", 1536, 512, 256, 256, warn("JUMP", () => { poly("#121316", [44, 160], [128, 160], [128, 92]); g.beginPath(); g.setLineDash([18, 14]); g.arc(150, 130, 66, -2.2, -0.2); g.stroke(); g.setLineDash([]); poly("#121316", [196, 100], [232, 112], [206, 142]); }));
  cell("whoops", 1792, 512, 256, 256, warn("BUMPS", () => { g.beginPath(); g.moveTo(34, 150); for (let k = 0; k < 3; k++) { g.quadraticCurveTo(50 + k*63, 60, 66 + k*63, 150); if (k < 2) g.lineTo(97 + k*63, 150); } g.lineTo(222, 150); g.stroke(); }));
  cell("table", 0, 768, 256, 256, warn("TABLE", () => poly("#121316", [34, 160], [84, 84], [172, 84], [222, 160])));
  cell("double", 256, 768, 256, 256, warn("DOUBLE", () => { poly("#121316", [30, 160], [96, 84], [108, 160]); poly("#121316", [148, 160], [170, 90], [226, 160]); }));
  cell("stand", 512, 768, 512, 128, (w, h) => { bg(w, h, "#15171c", "#2a2e38"); g.fillStyle = "#ff6a1f"; g.fillRect(0, h - 14, w, 14); txt("DRIVER STAND", w/2, 60, 58, "#fff"); });
  cell("pit", 512, 896, 512, 128, (w, h) => { bg(w, h, "#e8450f", "#ff7a1f"); txt("PIT LANE", w/2, 66, 76, "#fff"); });
  for (let k = 0; k < 4; k++) cell("m" + k, 1024 + k*128, 768, 128, 128, (w, h) => { g.fillStyle = "#f4f4f4"; g.fillRect(0, 0, w, h); g.fillStyle = "#e8450f"; g.fillRect(0, 0, w, 16); g.fillRect(0, h - 16, w, 16); txt(String(k + 1), w/2, 68, 84, "#15171c", 0); });
  cell("checks", 1024, 896, 256, 128, () => chk(0, 0, 8, 4, 32));
  cell("spare", 1280, 896, 128, 128, (w, h) => bg(w, h, "#ffffff", "#ffffff"));
  cell("skull", 1408, 896, 128, 128, (w, h) => { g.fillStyle = "#141519"; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = "#f1ece0"; g.lineWidth = 9; g.lineCap = "round"; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64 - s*44, 76); g.lineTo(64 + s*44, 110); g.stroke(); for (const e of [-1, 1]) for (const q of [-5, 5]) { g.beginPath(); g.arc(64 + e*46, 93 + e*s*17 + q, 7, 0, 7); g.fill(); } } g.beginPath(); g.arc(64, 48, 30, 0, 7); g.fill(); g.fillRect(48, 66, 32, 22); g.fillStyle = "#141519"; for (const s of [-1, 1]) { g.beginPath(); g.arc(64 + s*12, 50, 8, 0, 7); g.fill(); } g.beginPath(); g.moveTo(64, 58); g.lineTo(58, 70); g.lineTo(70, 70); g.fill(); for (const x of [55, 63, 71]) g.fillRect(x, 78, 3, 10); });
  cell("wood", 1536, 768, 512, 256, (w, h) => { for (let y = 0; y < 4; y++) { bg(1, 1, "#000", "#000"); g.fillStyle = ["#8a6238", "#7b5530", "#946b3f", "#80592f"][y]; g.fillRect(0, y*64, w, 62); g.fillStyle = "#3a2614"; g.fillRect(0, y*64 + 61, w, 4); for (let k = 0; k < 40; k++) { g.fillStyle = "rgba(50,30,12,.25)"; g.fillRect((k*97)%w, y*64 + (k*31)%60, 60 + (k*13)%90, 1.5); } } const n = TRACK.name.toUpperCase(); txt(n, w/2, 88, 62, "#fff3d8", 0, "center", 470); txt("RC RACEWAY", w/2, 172, 50, "#ffd27a", 0); });
}
function signsTex() {
  if (!signTexC) { signTexC = canvasTex(2048, 1024, paintSigns); signTexC.anisotropy = 8; if (document.fonts) document.fonts.load("40px 'Russo One'").catch(() => {}).then(() => { paintSigns(signTexC.image.getContext("2d")); signTexC.needsUpdate = true; }); }
  else { paintSigns(signTexC.image.getContext("2d")); signTexC.needsUpdate = true; }
  return signTexC;
}
// flat sign facing +z of the local frame
function sign(name, w, h, x, y, z, ry = 0, rx = 0, two = false) { const o = { uv: SG[name] }; K.sign.add(planeGeo, mtx(x, y, z, ry, rx, 0, w, h, 1), 0xffffff, o); if (two) K.sign.add(planeGeo, mtx(x - Math.sin(ry)*0.06, y, z - Math.cos(ry)*0.06, ry + Math.PI, -rx, 0, w, h, 1), 0xffffff, o); }

// ---------- placement helpers ----------
let keepOut = [];                 // footprints of big things in world px {x, y, r}: nature must not grow there
let wPlaced = [];
const gy = (x, z) => terrainH(x/S, z/S);        // land height at 3D units
function claim(x, y, r, solid) { wPlaced.push({ x, y, r }); keepOut.push({ x, y, r: r + 12 }); if (solid) treeCols.push({ x, y, r: solid === true ? r : solid }); }
const isFree = (x, y, r, clear) => trackDist(x, y) > clear + r && !wPlaced.some(o => (o.x-x)**2 + (o.y-y)**2 < (o.r + r)**2);
let CURV = [];                    // smoothed signed curvature per sample (1/px), + = right turn
function atS(s) {
  s = ((s % LEN) + LEN) % LEN; let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (Ls[m] <= s) lo = m; else hi = m; }
  const a = T[lo], b = T[(lo + 1)%N], f = (s - Ls[lo])/Math.max(1e-6, Ls[lo+1] - Ls[lo]);
  return { x: a.x + (b.x - a.x)*f, y: a.y + (b.y - a.y)*f, a: a.a + angDiff(b.a, a.a)*f, s, h: trackH(s), k: CURV[lo] + (CURV[(lo+1)%N] - CURV[lo])*f };
}
const FLEN = { ramp: RAMP_LEN, table: TABLE_LEN, double: DBL_LEN, whoops: WHOOP_LEN }, FUP = { ramp: RAMP.up, table: TABLE.up, double: DBL.up };
function jumpCode(s) { for (const f of FEAT) { const u = FUP[f.type]; if (!u) continue; let d = s - f.s0; if (d < -LEN/2) d += LEN; if (d > LEN/2) d -= LEN; if (d > 0 && d <= u) return d/u; } return 0; }
function trackRows() {
  const ss = [], step = LOW ? 24 : 14; for (let s = 0; s < LEN - 1; s += LEN/Math.round(LEN/step)) ss.push(s);
  for (const f of FEAT) { for (let d = -8; d <= FLEN[f.type] + 8; d += LOW ? 10 : 6) ss.push(f.s0 + d); const u = FUP[f.type]; if (u) ss.push(f.s0 + u - 0.4, f.s0 + u + 0.6); }
  const a = ss.map(s => ((s % LEN) + LEN) % LEN).sort((x, y) => x - y).filter((s, i, r) => !i || s - r[i-1] > 0.35), rows = a.map(atS); rows.push({ ...rows[0], s: LEN }); return rows;
}

// ---------- land, track, pipes ----------
function buildLand() {
  const w = WORLD.w*S, h = WORLD.h*S, st = [5.4, 3.6, 2.9][Q], gr = [1.115, 1.075, 1.062][Q], ext = 760;
  const axis = L => { const a = [], n = Math.ceil((L + 16)/st); for (let i = 0; i <= n; i++) a.push(-8 + (L + 16)*i/n); let d = st, x = a[0]; const lo = []; while (x > -ext) { d = Math.min(d*gr, LOW ? 34 : 20); x -= d; lo.unshift(x); } d = st; x = a[a.length-1]; while (x < L + ext) { d = Math.min(d*gr, LOW ? 34 : 20); x += d; a.push(x); } return lo.concat(a); };
  const X = axis(w), Z = axis(h), nx = X.length, nz = Z.length, pos = new Float32Array(nx*nz*3), idx = new Uint32Array((nx-1)*(nz-1)*6); let q = 0;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = X[i], z = Z[j], k = (j*nx + i)*3, d = trackDist(x/S, z/S), inside = x > -9 && z > -9 && x < w + 9 && z < h + 9;
    pos[k] = x; pos[k+1] = terrainH(x/S, z/S) - (inside ? 0.6*(1 - sstep(60, 106, d)) : 0); pos[k+2] = z;
    if (i && j) { const a = (j-1)*nx + i - 1; idx.set([a, a + nx, a + 1, a + 1, a + nx, a + nx + 1], q); q += 6; }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
  const mat = wMat("land", { roughness: 0.95, metalness: 0, envMapIntensity: 0.55 }, MAT_TERRAIN), m = new THREE.Mesh(g, mat); m.receiveShadow = true; world.add(m); return mat;
}
function buildSurface(landMat) {
  const paved = !!THEMES[TRACK.theme].paved, R = trackRows(), M = R.length, lats = LOW ? [-1, -0.8, 0, 0.8, 1] : [-1, -0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9, 1], C = lats.length;
  const grid = (cols, fn, mat, extra) => {
    const pos = [], aT = [], aA = [], idx = [];
    for (let i = 0; i < M; i++) { const r = R[i], cs = Math.cos(r.a), sn = Math.sin(r.a); for (let c = 0; c < cols; c++) { const [d, y, ...t] = fn(r, c); pos.push((r.x - sn*d)*S, y, (r.y + cs*d)*S); if (extra) { aT.push(...t); aA.push(cs, sn); } if (i && c) { const k = (i-1)*cols + c - 1; idx.push(k, k + 1, k + cols, k + 1, k + cols + 1, k + cols); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); if (extra) { g.setAttribute("aT", new THREE.Float32BufferAttribute(aT, 4)); g.setAttribute("aA", new THREE.Float32BufferAttribute(aA, 2)); }
    g.setIndex(idx); g.computeVertexNormals(); const n = g.attributes.normal; for (let c = 0; c < cols; c++) { const e = (M-1)*cols + c; _v.fromBufferAttribute(n, c).add(_s.fromBufferAttribute(n, e)).normalize(); n.setXYZ(c, _v.x, _v.y, _v.z); n.setXYZ(e, _v.x, _v.y, _v.z); }
    tiled(g, mat, false); return g;
  };
  grid(C, (r, c) => [lats[c]*TW/2, r.h + 0.06, lats[c], r.s, Math.max(-0.42, Math.min(0.42, r.k*170)), jumpCode(r.s)], paved ? wMat("paved", { roughness: 0.85, metalness: 0, envMapIntensity: 0.6 }, MAT_PAVED) : wMat("track", { roughness: 0.95, metalness: 0, envMapIntensity: 0.6 }, MAT_TRACK), true);
  // soft shoulders with a lumpy low berm, using the land material so the join is invisible
  for (const sd of [1, -1]) {
    const sh = grid(6, (r, c0) => { const c = sd > 0 ? c0 : 5 - c0, kk = r.k*sd, out = sstep(0.0004, 0.0022, -kk), lump = vnoise(r.s/46, sd*9 + 40), b = paved ? 0.05 : (0.20 + 0.22*lump)*(0.7 + 0.8*out), sp = r.h*7;
      let d = TW/2 + [-1, 4 + sp, 15 + sp, 25 + sp, 37 + sp, 52 + sp][c]; if (kk > 0.0008) d = Math.min(d, 0.94/kk);
      return [sd*d, [r.h + 0.03, paved ? 0.05 : 0.10 + r.h*0.25, b, b*0.8, b*0.28, -0.05][c]]; }, landMat, false);
    const n = sh.attributes.normal, e = sd > 0 ? 5 : 0; for (let i = 0; i < M; i++) n.setXYZ(i*6 + e, 0, 1, 0);
  }
  // corrugated drainage pipe along both edges, red and white in the corners
  const sides = [6, 6, 8][Q], pr = 0.42, pos = [], nor = [], aT = [], aA = [], idx = [];
  for (const sd of [1, -1]) { const base = pos.length/3;
    for (let i = 0; i < M; i++) { const r = R[i], cs = Math.cos(r.a), sn = Math.sin(r.a), d = sd*(TW/2 + 3.5), cor = sstep(0.0009, 0.0011, Math.max(Math.abs(r.k), Math.abs(CURV[(nearestIdx(r.s) + 6)%N])));
      for (let k = 0; k <= sides; k++) { const t = k/sides*Math.PI*1.5 - Math.PI*0.25, lx = Math.cos(t), ly = Math.sin(t); const px = lx*(paved ? 0.62 : pr), py = paved ? 0.10 + Math.max(-0.12, ly)*0.20 : 0.24 + ly*pr; pos.push((r.x - sn*d)*S - sn*px, r.h + py, (r.y + cs*d)*S + cs*px); nor.push(-sn*lx, ly, cs*lx); aT.push(k/sides, r.s, cor, ly*0.5 + 0.5); aA.push(cs, sn);
        if (i && k) { const q = base + (i-1)*(sides + 1) + k - 1; idx.push(q, q + 1, q + sides + 1, q + 1, q + sides + 2, q + sides + 1); } } } }
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); pg.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); pg.setAttribute("aT", new THREE.Float32BufferAttribute(aT, 4)); pg.setAttribute("aA", new THREE.Float32BufferAttribute(aA, 2)); pg.setIndex(idx);
  if (paved) { tiled(pg, wMat("kerb", { roughness: 0.8, metalness: 0, side: THREE.DoubleSide }, MAT_KERB), false); return; }
  tiled(pg, wMat("pipe", { roughness: 0.45, metalness: 0, side: THREE.DoubleSide }, MAT_PIPE), Q === 2);
  // hold-down stakes with a hooked top
  for (let s = 0; s < LEN; s += LOW ? 260 : 130) { const r = atS(s); for (const sd of [1, -1]) { const e = edge(r, sd*(TW/2 + 8.5), 0), x = e[0]*S, z = e[2]*S; frameM.identity(); beam(K.metal, [x, r.h - 0.3, z], [x, r.h + 0.95, z], 0.06, 0x8b9096, 4); } }
}
const nearestIdx = s => { let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (Ls[m] <= s) lo = m; else hi = m; } return lo; };

// ---------- people ----------
// one low-poly figure per pose; the colours of skin, clothes and hair come from the instance number in the shader
let peopleJobs = {};
function personGeo(pose, lod) {
  const pos = [], nor = [], part = [], idx = [], add = (g, m, p) => { const b = pos.length/3, P = g.attributes.position, Nn = g.attributes.normal, nm = new THREE.Matrix3().getNormalMatrix(m); for (let k = 0; k < P.count; k++) { _v.fromBufferAttribute(P, k).applyMatrix4(m); pos.push(_v.x, _v.y, _v.z); _v.fromBufferAttribute(Nn, k).applyMatrix3(nm).normalize(); nor.push(_v.x, _v.y, _v.z); part.push(p); } for (const k of g.index.array) idx.push(b + k); };
  const n = lod ? 4 : 7, limb = (a, b, r0, r1, p) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length(); add(new THREE.CylinderGeometry(r1, r0, l, n, 1, true), new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), new THREE.Vector3(1, 1, 1)), p); };
  const ball = (x, y, z, r, p, sy = 1) => (r < 0.6 && lod) || add(new THREE.SphereGeometry(r, lod ? 6 : r < 0.6 ? 6 : 10, lod ? 4 : r < 0.6 ? 4 : 7), mtx(x, y, z, 0, 0, 0, 1, sy, 1), p), sit = pose === "sit" || pose === "sitcheer", b = sit ? -2.9 : 0;
  for (const s of [-1, 1]) {
    if (sit) { limb([s*0.62, 2.5, 0], [s*0.72, 2.6, 2.5], 0.62, 0.52, 2); limb([s*0.72, 2.6, 2.4], [s*0.72, 0.2, 2.5], 0.5, 0.36, 2); if (!lod) ball(s*0.72, 0.2, 2.9, 0.5, 4, 0.6); }
    else { limb([s*0.62, 0.35, 0], [s*0.55, 5.4, 0], 0.4, 0.66, 2); add(new THREE.BoxGeometry(0.75, 0.55, 1.5), mtx(s*0.64, 0.27, 0.3), 4); }
    const up = pose === "cheer" || pose === "sitcheer", sh = [s*1.3, 8.45 + b, 0], el = up ? [s*2.15, 9.6 + b, 0.3] : pose === "radio" ? [s*1.55, 6.9 + b, 0.5] : [s*1.75, 6.8 + b, -0.05], ha = up ? [s*1.75, 11.5 + b, 0.5] : pose === "radio" ? [s*0.6, 6.9 + b, 1.9] : sit ? [s*0.9, 5.9 + b, 1.7] : [s*1.65, 5.2 + b, 0.45];
    limb(sh, el, 0.46, 0.38, 1); limb(el, ha, 0.34, 0.26, up ? 0 : s > 0 ? 0 : 1); ball(...ha, 0.34, 0);
  }
  add(new THREE.CylinderGeometry(1.42, 1.02, 3.6, lod ? 6 : 10, 1, true), mtx(0, 7.05 + b, 0, 0, 0, 0, 1, 1, 0.66), 1); add(new THREE.SphereGeometry(1.4, lod ? 6 : 10, lod ? 2 : 4, 0, 6.2832, 0, 1.5708), mtx(0, 8.75 + b, 0, 0, 0, 0, 1, 0.42, 0.68), 1); limb([0, 8.9 + b, 0], [0, 9.6 + b, 0.05], 0.38, 0.38, 0);
  ball(0, 10.25 + b, 0.08, 0.86, 0, 1.12); add(new THREE.SphereGeometry(0.95, lod ? 6 : 10, lod ? 2 : 4, 0, Math.PI*2, 0, Math.PI*0.52), mtx(0, 10.36 + b, -0.06, 0, -0.16, 0, 1, 1.1, 1), 3);
  if (!lod) add(new THREE.BoxGeometry(1.15, 0.1, 0.9), mtx(0, 10.62 + b, 1.0, 0, 0.12), 6);     // cap peak (hidden on people without a cap)
  if (pose === "radio") { add(new THREE.BoxGeometry(1.5, 1.0, 0.5), mtx(0, 6.95 + b, 2.0, 0, -0.5), 5); limb([0.45, 7.4 + b, 1.9], [0.55, 9.6 + b, 2.6], 0.05, 0.03, 5); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("aP", new THREE.Float32BufferAttribute(part, 1)); g.setIndex(idx); return g;
}
const SHIRTS = [0xd8261c, 0x1f5fd0, 0xf0bf1c, 0xf2f2ee, 0x1d2026, 0x239a55, 0xf07a1c, 0x7a3fc0, 0x39b6d8, 0x5a6470, 0xe85a92, 0x2b3a5c];
function person(pose, x, y, z, ry, s = 1, shirt) { (peopleJobs[pose] ||= []).push([x, y, z, ry, s*(0.86 + rand()*0.24), shirt ?? SHIRTS[(rand()*SHIRTS.length) | 0]]); }
const PEOPLE_GLSL = { vDecl: `attribute float aP; varying vec3 vPC; float ph(float n) { return fract(sin(n*12.9898 + 4.1)*43758.5453); }
  vec3 pk(float h, vec3 a, vec3 b, vec3 c, vec3 d) { return h < .25 ? a : h < .5 ? b : h < .75 ? c : d; }`,
  vMain: `{ float id = float(gl_InstanceID), h1 = ph(id), h2 = ph(id + 71.), h3 = ph(id + 133.), h4 = ph(id + 211.); vec3 hair = pk(h2, vec3(.02,.015,.01), vec3(.07,.035,.015), vec3(.25,.14,.05), vec3(.03,.02,.015)); bool cap = h3 > .55; vec3 shirt = vec3(1.);
    #ifdef USE_INSTANCING_COLOR
      shirt = instanceColor;
    #endif
    vec3 capC = pk(h4, shirt, vec3(.75,.05,.03), vec3(.02,.05,.16), vec3(.72,.72,.7));
    vPC = aP < .5 ? pk(h1, vec3(.68,.42,.28), vec3(.50,.28,.16), vec3(.24,.12,.065), vec3(.76,.50,.36)) : aP < 1.5 ? shirt : aP < 2.5 ? pk(h4, vec3(.045,.075,.16), vec3(.20,.16,.10), vec3(.03,.03,.035), vec3(.11,.12,.14)) : aP < 3.5 ? (cap ? capC : hair) : aP < 4.5 ? vec3(h2 > .5 ? .5 : .04) : aP < 5.5 ? vec3(.02) : capC;
    if (aP > 5.5 && !cap) transformed = vec3(0., 9.8, 0.);
    float t = wTime*(3. + 3.*h1) + h2*40.; float up = step(.62, h3); transformed.y += up*abs(sin(t))*.45*smoothstep(-.2, .6, sin(wTime*.35 + h4*6.28)); transformed.x += sin(t*.7)*.018*transformed.y; transformed.z += cos(t*.5)*.01*transformed.y; }`,
  fDecl: "varying vec3 vPC;", color: "diffuseColor.rgb = vPC*(.62 + .38*smoothstep(-.6, .6, normalize(vWN).y))*(.86 + .28*texture2D(uN, vec2(vWP.x + vWP.z, vWP.y)*.09).r);" };
function flushPeople(crowdLod) {
  for (const [pose, list] of Object.entries(peopleJobs)) {
    tiledInst(personGeo(pose, crowdLod || Q < 2), wMat("people", { color: 0xffffff, roughness: 0.85 }, PEOPLE_GLSL), list.map(([x, y, z, ry, s, c]) => ({ x, z, put(m, i) { setInst(m, i, x, y, z, ry, s); m.setColorAt(i, col.set(c)); } })), Q === 2 && !pose.startsWith("sit"));
  }
  peopleJobs = {};
}

// ---------- trackside ----------
let lampMesh = null, lampState = 0, lampOff = 0;
function setLamps() {
  if (!lampMesh) return; const n = lampMesh.count/2;
  for (let i = 0; i < lampMesh.count; i++) { const k = i%n; if (lampState === "go") col.setRGB(0, 0.62, 0.02); else if (k < lampState*2 - 1) col.setRGB(1.1, 0, 0); else col.setRGB(0.05, 0.035, 0.035); lampMesh.setColorAt(i, col); }
  lampMesh.instanceColor.needsUpdate = true;
}
on("count", n => { const k = typeof n === "number" ? n : (n && n.n) || 0; lampState = k >= 3 ? 1 : k === 2 ? 2 : 3; lampOff = 0; setLamps(); });
on("go", () => { lampState = "go"; lampOff = 4; setLamps(); });
function buildGantry() {
  const t = T[0], half = TW*S/2 + 7.4, H = 12.5, steel = 0xb9bec4, z0 = 1.6;
  at(t.x*S, 0, t.y*S, -t.a - Math.PI/2);          // local -z = driving direction, so +z faces the cars
  for (const s of [-1, 1]) {
    for (const x of [0, 1]) truss(K.metal, [s*(half + x*0.0), 0.6, z0*(x ? 1 : -1)], [s*half, H + 1.2, z0*(x ? 1 : -1)], 1.1, 0.11, steel, 1.7);
    box(K.matte, 3.6, 0.7, 5.6, s*half, 0.35, 0, 0x5b5f66); box(K.matte, 2.9, 1.5, 4.7, s*half, 1.3, 0, 0x23262c);
    sign(s > 0 ? "volt" : "nitro", 3.0, 1.5, s*half, 5.4, z0 + 0.72); K.sign.add(planeGeo, mtx(s*half, 6.9, z0 + 0.72, 0, 0, Math.PI/2, 6, 1.7, 1), 0xffffff, { uv: SG[s > 0 ? "apex" : "torq"] });
    const w = edge(t, s*half/S, 0); claim(w[0], w[2], 24, 20);
    // steps of sandbags
    for (let k = 0; k < 3; k++) K.matte.add(new THREE.SphereGeometry(0.8, 8, 6), mtx(s*(half + 2.2), 0.35, -1.6 + k*1.6, 0.3*k, 0, 0, 1, 0.5, 0.75), 0xb09868);
  }
  for (const z of [-z0, z0]) truss(K.metal, [-half - 0.5, H + 1.2, z], [half + 0.5, H + 1.2, z], 1.1, 0.12, steel, 1.7);
  const W2 = half*2 - 1.6;
  box(K.matte, W2, 3.7, 0.5, 0, H + 1.1, z0 + 0.8, 0x1b1d22); box(K.matte, W2, 3.7, 0.5, 0, H + 1.1, -z0 - 0.8, 0x1b1d22);
  sign("rush", 14.0, 3.4, 0, H + 1.1, z0 + 1.08); sign("start", 14.0, 3.4, 0, H + 1.1, -z0 - 1.08, Math.PI);
  for (const s of [-1, 1]) { const sw = (W2 - 14)/2; sign(s > 0 ? "torq" : "volt", sw - 0.3, 3.4, s*(7 + sw/2), H + 1.1, z0 + 1.08); sign(s > 0 ? "apex" : "grip", sw - 0.3, 3.4, s*(7 + sw/2), H + 1.1, -z0 - 1.08, Math.PI); }
  // start lights: two pods of five
  const F = frameM.clone(), pts = [];
  for (const s of [-1, 1]) { box(K.matte, 7.4, 1.7, 0.7, s*4.6, H - 1.9, z0 + 0.9, 0x121316); beam(K.metal, [s*4.6 - 2.6, H - 1.1, z0 + 0.8], [s*4.6 - 2.6, H - 0.4, z0 + 0.8], 0.09, steel); beam(K.metal, [s*4.6 + 2.6, H - 1.1, z0 + 0.8], [s*4.6 + 2.6, H - 0.4, z0 + 0.8], 0.09, steel);
    for (let k = 0; k < 5; k++) { const x = s*4.6 + (k - 2)*1.38; pts.push([x, H - 1.9, z0 + 1.28]); K.matte.add(new THREE.CylinderGeometry(0.62, 0.62, 0.5, 14, 1, true, Math.PI/2, Math.PI), mtx(x, H - 1.9, z0 + 1.5, 0, Math.PI/2), 0x0b0c0e); } }
  lampMesh = inst(new THREE.SphereGeometry(0.5, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }), 10, false); pts.forEach((p, i) => { dummy.position.set(...p).applyMatrix4(F); lampMesh.setMatrixAt(i, _m.makeScale(1, 1, 0.5).premultiply(new THREE.Matrix4().makeRotationY(-t.a - Math.PI/2)).setPosition(dummy.position)); }); lampState = 0; setLamps(); lampMesh.computeBoundingSphere();
}
function buildDriverStand() {
  const eye = standPos(), t = T[(N - 30)%N], ry = Math.atan2(t.x*S - eye.x, t.y*S - eye.z), sp = { x: eye.x - Math.sin(ry)*6.4, y: eye.y, z: eye.z - Math.cos(ry)*6.4 }, D = 9, H = sp.y - 9.6, snowy = TRACK.theme === "snow"; let W = 44; const fits = w => [-1, 1].every(e => [-1, 1].every(f => { const a = e*(w/2 + (e > 0 ? 10 : 1)), b = f*D/2; return trackDist((sp.x + Math.cos(ry)*a + Math.sin(ry)*b)/S, (sp.z - Math.sin(ry)*a + Math.cos(ry)*b)/S) > TW/2 + 48; })); while (W > 20 && !fits(W)) W -= 1;
  at(sp.x, 0, sp.z, ry); const timber = 0xc09a6a, dark = 0x8f6b45, post = 0xa9afb5;
  for (let k = 0; k < 6; k++) plank(K.wood, W, 0.35, D/6 - 0.08, 0, H, -D/2 + (k + 0.5)*D/6, k%2 ? timber : 0xb48e5e);
  plank(K.wood, W + 0.4, 0.8, 0.3, 0, H - 0.35, D/2 + 0.1, dark); plank(K.wood, W + 0.4, 0.8, 0.3, 0, H - 0.35, -D/2 - 0.1, dark);
  for (let k = 0; k <= 6; k++) { const x = -W/2 + 0.5 + k*(W - 1)/6; for (const z of [-D/2 + 0.5, D/2 - 0.5]) plank(K.wood, 0.7, H, 0.7, x, H/2, z, dark); if (k < 6) beam(K.wood, [x, 0.6, D/2 - 0.5], [x + (W-1)/6, H - 0.7, D/2 - 0.5], 0.16, dark, 4);
    if (k%2 === 0) for (const z of [-D/2 + 0.4, D/2 - 0.4]) beam(K.metal, [x, H, z], [x, H + 14 + (z > 0 ? 1.6 : 0), z], 0.22, post, 8);
    beam(K.metal, [x, H, D/2 - 0.2], [x, H + 5.2, D/2 - 0.2], 0.12, post, 6); }
  for (const y of [3.4, 5.2]) beam(K.metal, [-W/2 + 0.4, H + y, D/2 - 0.2], [W/2 - 0.4, H + y, D/2 - 0.2], 0.13, post, 6);
  // pitched metal roof with ribs
  const ra = 0.13, rw = D + 4; box(K.metal, W + 3, 0.3, rw, 0, H + 15.2, 0, snowy ? 0xeaf1f8 : 0xc8371c, 0, -ra); if (!LOW) for (let k = 0; k <= 15; k++) box(K.metal, 0.22, 0.28, rw, -W/2 - 1 + k*(W + 2)/15, H + 15.4, 0, snowy ? 0xffffff : 0xa52b14, 0, -ra);
  sign("stand", Math.min(16, W*0.42), Math.min(16, W*0.42)/8, 0, H - 2.0, D/2 + 0.32); if (W > 29) { sign("volt", 6.4, 3.2, -W*0.33, H - 2.2, D/2 + 0.32); sign("apex", 6.4, 3.2, W*0.33, H - 2.2, D/2 + 0.32); } box(K.matte, W + 3, 1.5, 0.3, 0, H + 15.5, rw/2, 0x1b1d22); sign("rush", 6.0, 1.45, 0, H + 15.5, rw/2 + 0.2);
  for (let k = 0; k < 9; k++) plank(K.wood, 5, 0.3, 1.1, W/2 + 1 + k*0.95, H - 0.2 - k*H/9, 0, k%2 ? timber : dark, Math.PI/2);
  for (const z of [-2.6, 2.6]) { beam(K.metal, [W/2, H + 4.4, z], [W/2 + 9, 4.2, z], 0.12, post, 6); beam(K.metal, [W/2 + 9, 0, z], [W/2 + 9, 4.2, z], 0.12, post, 6); }
  const c = Math.cos(ry), s = Math.sin(ry); for (const x of [-0.42, -0.31, -0.2, 0.2, 0.31, 0.42].map(k => k*W)) if (Math.abs(x) > 5) person("radio", sp.x + c*x + s*2.3, H + 0.15, sp.z - s*x + c*2.3, ry + (rand() - 0.5)*0.4);
  for (const x of [-W*0.36, 0, W*0.36]) claim((sp.x + c*x)/S, (sp.z - s*x)/S, 95, 58);
}
// sharp corners: { i: apex sample, dir: +1 right / -1 left, i0, i1 }
let CORNERS = [];
function findCorners() {
  CORNERS = []; const th = 0.0017; let i0 = -1; const st = CURV.findIndex(k => Math.abs(k) < th);
  for (let n = 0; n <= N; n++) { const i = (st + n)%N, on_ = Math.abs(CURV[i]) > th, sg = Math.sign(CURV[i]);
    if (i0 >= 0 && (!on_ || sg !== Math.sign(CURV[i0]))) { const len = (i - i0 + N)%N; if (len > 7) { let turn = 0; for (let k = 0; k < len; k++) turn += angDiff(T[(i0+k+1)%N].a, T[(i0+k)%N].a); if (Math.abs(turn) > 0.65) CORNERS.push({ i0, i1: i, i: (i0 + (len >> 1))%N, dir: Math.sign(turn), turn: Math.abs(turn), len }); } i0 = -1; }
    if (on_ && i0 < 0) i0 = i; }
}
function buildChevrons() {
  for (const c of CORNERS) {
    const cnt = c.turn > 1.5 ? 4 : 3;
    for (let k = 0; k < cnt; k++) {
      const i = (c.i0 + Math.round(c.len*(0.18 + 0.62*k/(cnt - 1))))%N, t = T[i], p = edge(t, -c.dir*(TW/2 + 88), 0); if (!isFree(p[0], p[2], 14, TW/2 + 52)) continue;
      const src = T[(c.i0 - 14 + k*4 + N)%N], ry = Math.atan2(src.x - p[0], src.y - p[2]); at(p[0]*S, gy(p[0]*S, p[2]*S), p[2]*S, ry);
      for (const s of [-1, 1]) plank(K.wood, 0.4, 6.2, 0.4, s*1.7, 3.0, -0.3, 0x8f6b45); box(K.matte, 5.2, 5.2, 0.3, 0, 4.7, 0, 0x2a2c31); sign(c.dir > 0 ? "chevR" : "chevL", 5.0, 5.0, 0, 4.7, 0.17); claim(p[0], p[2], 24, 16);
    }
  }
}
function buildSigns() {
  for (const f of FEAT) { const t = T[(f.i - 9 + N)%N];
    for (const sd of [1, -1]) { const p = edge(t, sd*(TW/2 + 66), 0); if (!isFree(p[0], p[2], 8, TW/2 + 40)) continue; at(p[0]*S, 0, p[2]*S, -t.a - Math.PI/2);
      for (const s of [-1, 1]) beam(K.metal, [s*1.2, 0, -0.2], [s*1.2, 5.6, -0.2], 0.13, 0x9aa0a6, 6); box(K.matte, 4.0, 4.0, 0.24, 0, 4.5, 0, 0x2a2c31); sign(f.type, 3.8, 3.8, 0, 4.5, 0.14); claim(p[0], p[2], 16, 10); } }
}
let tyreJobs = [], barrierJobs = [], baleJobs = [];
function buildTrackside() {
  const theme = TRACK.theme;
  // tyre walls round the outside of the sharp corners
  if (!PLACES[theme] || !PLACES[theme].rails) for (const c of CORNERS) { let last = null; const per = LOW ? 40 : 27, i0 = c.i0 + Math.round(c.len*0.12);
    for (let k = 0; k < c.len*1.0; k++) { const t = T[(i0 + k)%N], p = edge(t, -c.dir*(TW/2 + 60), 0); if (last && Math.hypot(p[0] - last[0], p[2] - last[2]) < per) continue; if (!isFree(p[0], p[2], 10, TW/2 + 30)) continue; last = p; tyreJobs.push([p[0], p[2], tyreJobs.length]); treeCols.push({ x: p[0], y: p[2], r: 13 }); wPlaced.push({ x: p[0], y: p[2], r: 8 }); } }
  // straights: hay bales on the farm, plastic barriers elsewhere, sponsor boards everywhere
  let run = 0;
  for (let s = 60; s < LEN; s += 118) { const t = atS(s); if (Math.abs(t.k) > 0.0013) continue; run++;
    for (const sd of [1, -1]) { const p = edge(t, sd*(TW/2 + 64), 0); if (!isFree(p[0], p[2], 34, TW/2 + 14)) continue; const k = (run + (sd > 0 ? 1 : 0))%3;
      if (k === 0) { at(p[0]*S, gy(p[0]*S, p[2]*S), p[2]*S, sd > 0 ? -t.a + Math.PI : -t.a); const nm = SPON[(run*2 + (sd > 0 ? 3 : 0))%6];
        box(K.matte, 9.2, 3.4, 0.35, 0, 1.95, 0, 0xe8e8e6, 0, -0.14); K.sign.add(planeGeo, mtx(-2.2, 1.95, 0.22, 0, -0.14, 0, 4.3, 3.0, 1), 0xffffff, { uv: SG[nm] }); K.sign.add(planeGeo, mtx(2.2, 1.95, 0.22, 0, -0.14, 0, 4.3, 3.0, 1), 0xffffff, { uv: SG[SPON[(run*2 + 2)%6]] }); K.sign.add(planeGeo, mtx(0, 1.95, -0.22, Math.PI, 0.14, 0, 6, 3.0, 1), 0xffffff, { uv: SG.rush2 });
        for (const x of [-3.8, 3.8]) beam(K.metal, [x, 0, -1.5], [x, 3.1, -0.45], 0.1, 0x8b9096, 5);
        for (const x of [-32, 0, 32]) treeCols.push({ x: p[0] + Math.cos(t.a)*x, y: p[2] + Math.sin(t.a)*x, r: 15 }); }
      else if (k === 1 && PLACES[theme] && PLACES[theme].barrier) PLACES[theme].barrier(p, t, sd);
      else if (k === 1) { const n = theme === "farm" ? 2 : 3; for (let q = 0; q < n; q++) { const o = (q - (n-1)/2)*(theme === "farm" ? 44 : 35), x = p[0] + Math.cos(t.a)*o, y = p[2] + Math.sin(t.a)*o; (theme === "farm" ? baleJobs : barrierJobs).push([x, y, t.a, q]); treeCols.push({ x, y, r: 17 }); } }
      else continue;
      wPlaced.push({ x: p[0], y: p[2], r: 46 }); keepOut.push({ x: p[0], y: p[2], r: 52 }); } }
  // tyre stacks: proper rounded treads, white and red painted middles
  const prof = [[0.62, 0], [0.62, 0.12], [1.08, 0.02], [1.33, 0.2], [1.33, 0.68], [1.08, 0.86], [0.66, 0.8]], pts = [], pc = []; for (let h = 0; h < 3; h++) prof.forEach(([r, y]) => { pts.push(new THREE.Vector2(r, y + h*0.86)); pc.push(h); });
  const tg = new THREE.LatheGeometry(pts, [8, 10, 13][Q]), tc = []; for (let i = 0; i < tg.attributes.position.count; i++) tc.push(pc[i%pts.length] === 1 ? 1 : 0); tg.setAttribute("aP", new THREE.Float32BufferAttribute(tc, 1));
  tiledInst(tg, wMat("tyre", { color: 0xffffff, roughness: 0.8, side: THREE.DoubleSide }, { vDecl: "attribute float aP; varying float vP; varying vec3 vIC; varying vec3 vLP;", vMain: "vP = aP; vLP = position;\n#ifdef USE_INSTANCING_COLOR\n vIC = instanceColor;\n#else\n vIC = vec3(1.);\n#endif", fDecl: "varying float vP; varying vec3 vIC; varying vec3 vLP;", color: "{ float a = atan(vLP.z, vLP.x), r = length(vLP.xz), tr = smoothstep(1.26, 1.33, r)*step(.0, sin(a*34. + sign(sin(vLP.y*14.6))*1.2)); vec3 k = mix(vec3(.018), vIC, step(.5, vP)); k *= 1. - .45*tr; k = mix(k, uDT*vec3(.2, .15, .1), smoothstep(.9, 0., vLP.y)*.5 + .18*texture2D(uN, vWP.xz*.2 + vLP.y).r); diffuseColor.rgb = k*smoothstep(.45, 1.1, r); }" }), tyreJobs.map(([x, y, i]) => ({ x: x*S, z: y*S, put(m, n) { setInst(m, n, x*S, gy(x*S, y*S) - 0.03, y*S, rand()*6, 0.94 + rand()*0.12); m.setColorAt(n, col.set(i%2 ? 0xc92318 : 0xe6e4de)); } })), !LOW);
  if (baleJobs.length) {
    const bt = canvasTex(256, 128, (g, w, h) => { g.fillStyle = "#b8913f"; g.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { g.strokeStyle = ["#8f6c28", "#e0bd66", "#c79f48", "#70521c", "#efd38a"][i%5]; g.globalAlpha = 0.55; g.lineWidth = 0.7 + rand(); g.beginPath(); const x = rand()*w, y = rand()*h; g.moveTo(x, y); g.lineTo(x + rand()*26 - 13, y + rand()*8 - 4); g.stroke(); } g.globalAlpha = 1; for (const x of [70, 186]) { g.fillStyle = "#4b3816"; g.fillRect(x - 2, 0, 7, h); g.fillStyle = "#d9622b"; g.fillRect(x, 0, 3, h); } }, true);
    const g = new THREE.BoxGeometry(4.2, 1.9, 2.1, 6, 3, 3), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 - 0.16*Math.pow(Math.abs(y)/0.95, 4)*0.6, st = Math.abs(Math.abs(x) - 0.7) < 0.1 ? 0.93 : 1; P.setXYZ(i, x*(1 - 0.05*Math.pow(Math.abs(z)/1.05, 3)) + (hash2(i, 3) - 0.5)*0.05, y*st, z*k*st + (hash2(i, 5) - 0.5)*0.06); } g.computeVertexNormals();
    const m = inst(g, wMat("bale", { map: bt, roughness: 1 }, { color: "diffuseColor.rgb *= .75 + .4*texture2D(uN, vWP.xz*.03 + vWP.y*.05).r;" }), baleJobs.length*3, true); m.receiveShadow = true; let n = 0;
    for (let i = 0; i < baleJobs.length; i++) { const [x, y, a] = baleJobs[i]; for (let q = 0; q < 2; q++) { setInst(m, n++, x*S, 0.93 + q*1.84, y*S, -a + (rand() - 0.5)*0.14, 1); } } m.count = n; m.computeBoundingSphere();
  }
  if (barrierJobs.length) { const bc = theme === "city" ? [0xf08a1a, 0xe9e7e2] : theme === "desert" ? [0xe9e7e2, 0xe05a16] : null;
    const sh = new THREE.Shape(); [[-1.0, 0], [-1.0, 0.45], [-0.62, 0.85], [-0.38, 2.3], [-0.26, 2.42], [0.26, 2.42], [0.38, 2.3], [0.62, 0.85], [1.0, 0.45], [1.0, 0]].forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y));
    const g = new THREE.ExtrudeGeometry(sh, { depth: 3.2, bevelEnabled: !LOW, bevelSize: 0.08, bevelThickness: 0.1, bevelSegments: 1 }); g.translate(0, 0, -1.6); g.rotateY(Math.PI/2);
    const m = inst(g, wMat("barrier", { color: 0xffffff, roughness: 0.42 }, { color: "diffuseColor.rgb *= .8 + .3*texture2D(uN, vWP.xz*.05 + vWP.y*.04).r; diffuseColor.rgb = mix(diffuseColor.rgb, uDT*vec3(.25, .18, .12), smoothstep(1.1, 0., vWP.y)*.55);" }), barrierJobs.length, true); m.receiveShadow = true;
    barrierJobs.forEach(([x, y, a, q], i) => { setInst(m, i, x*S, gy(x*S, y*S), y*S, -a + (rand() - 0.5)*0.05, 1); m.setColorAt(i, col.set(theme === "city" ? bc[q%2] : (q + (theme === "desert" ? 0 : 1))%2 ? 0xe9e7e2 : theme === "desert" ? 0xe05a16 : 0xcf2318)); }); m.computeBoundingSphere();
  }
}
function feather(x, z, ry, name, H = 11) {      // tall curved club flag
  at(x, gy(x, z), z, ry); beam(K.metal, [0, 0, 0], [0, H*0.72, 0], 0.11, 0xd4d8dc, 5, 0.09); beam(K.metal, [0, H*0.72, 0], [0.7, H*0.93, 0], 0.09, 0xd4d8dc, 5, 0.05); beam(K.metal, [0.7, H*0.93, 0], [2.0, H, 0], 0.05, 0xd4d8dc, 4);
  const g = new THREE.PlaneGeometry(1, 1, 3, 9), P = g.attributes.position, U2 = g.attributes.uv, r = SG[name]; for (let i = 0; i < P.count; i++) { const u = U2.getX(i), v = U2.getY(i), y = 2.2 + v*(H - 2.4), bend = Math.max(0, (y/H - 0.72)/0.28), wd = 2.5*(1 - 0.25*v); P.setXYZ(i, 0.05 + bend*bend*1.7 + u*wd*(1 - bend*0.55), y - u*bend*0.9, 0); U2.setXY(i, r[0] + (r[2]-r[0])*v, r[3] - (r[3]-r[1])*u); }
  g.computeVertexNormals(); K.cloth.add(g, null, 0xffffff, { wave: px => Math.max(0, px)*0.5 });
}
function buildFlags() {
  let k = 0; const put = (i, sd) => { const t = T[((i%N) + N)%N], p = edge(t, sd*(TW/2 + 92), 0); if (!isFree(p[0], p[2], 8, TW/2 + 62)) return; feather(p[0]*S, p[2]*S, -t.a, SPON[k++%6], 11 + (k%3)*0.8); claim(p[0], p[2], 14, 8); };
  for (const o of [-14, -5, 6, 15, 24]) { put(o, 1); put(o, -1); } for (const c of CORNERS) { put(c.i, c.dir); put(c.i1 + 8, -c.dir); } for (const f of FEAT) { put(f.i + 2, 1); put(f.i + 2, -1); }
}
function buildMarshals() {
  let n = 0;
  for (const c of CORNERS) { if (n >= 4) break; const t = T[c.i]; let p = null; for (const d of [150, 190, 240]) for (const s of [-c.dir, c.dir]) { const q = edge(t, s*(TW/2 + d), 0); if (!p && q[0] > 50 && q[2] > 50 && q[0] < WORLD.w - 50 && q[2] < WORLD.h - 50 && isFree(q[0], q[2], 45, TW/2 + 45)) p = q; } if (!p) continue;
    const x = p[0]*S, z = p[2]*S, y = gy(x, z), ry = Math.atan2(t.x - p[0], t.y - p[2]); at(x, y, z, ry); claim(p[0], p[2], 45, 34);
    for (let k = 0; k < 4; k++) plank(K.wood, 6.4, 0.3, 1.25, 0, 2.6, -2 + k*1.35, k%2 ? 0xc09a6a : 0xad8757); for (const a of [-2.8, 2.8]) for (const b of [-2.2, 2.2]) plank(K.wood, 0.45, 3.6, 0.45, a, 0.9, b, 0x8f6b45);
    sign("m" + n, 2.6, 2.6, 0, 1.35, 2.75); box(K.matte, 6.2, 2.7, 0.2, 0, 1.35, 2.6, 0xe8450f);
    // shade umbrella
    beam(K.metal, [-1.9, 2.7, -1], [-1.9, 16, -1], 0.13, 0xd4d8dc, 6); K.cloth.add(new THREE.ConeGeometry(5.2, 2.2, LOW ? 8 : 12, 1, true), mtx(-1.9, 16, -1), n%2 ? 0xf2c21a : 0xe8450f, { uv: SG.spare });
    person("stand", x + Math.cos(ry)*0.9, y + 2.7, z - Math.sin(ry)*0.9, ry, 1, 0xff5a0a); n++; }
}
function tent(x, z, ry, color, pose) {       // pop-up canopy with a work table
  at(x, gy(x, z), z, ry); const W = 20, D = 16, H = 15.5; for (const a of [-1, 1]) for (const b of [-1, 1]) { box(K.metal, 0.5, H, 0.5, a*W/2, H/2, b*D/2, 0xc9cdd2); beam(K.metal, [a*W/2, H - 4, b*D/2], [a*W/2*0.45, H - 0.3, b*D/2], 0.12, 0xc9cdd2, 4); }
  const roof = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, LOW ? 1 : 4, true); roof.rotateY(Math.PI/4); K.cloth.add(roof, mtx(0, H + 2.4, 0, 0, 0, 0, W + 1, 5, D + 1), color, { uv: SG.spare });
  for (const [a, b, r, w] of [[0, D/2 + 0.5, 0, W + 1], [0, -D/2 - 0.5, Math.PI, W + 1], [W/2 + 0.5, 0, Math.PI/2, D + 1], [-W/2 - 0.5, 0, -Math.PI/2, D + 1]]) K.cloth.add(new THREE.PlaneGeometry(1, 1, 8, 1), mtx(a, H - 0.9, b, r, 0, 0, w, 1.9, 1), color, { uv: SG.spare, wave: (px, py) => py < 0 ? 0.35 : 0 });
  sign(SPON[(rand()*6) | 0], 5.6, 2.0, 0, H - 0.8, D/2 + 0.75);
  box(K.matte, 13, 0.4, 4.6, 0, 5.4, 2, 0xe9e9e6); for (const a of [-5.8, 5.8]) for (const b of [0.2, 3.8]) beam(K.metal, [a, 0, b], [a, 5.3, b], 0.15, 0x8b9096, 5);
  for (const [a, w, h, c] of [[-4, 3.2, 2.0, 0xc8371c], [-0.4, 1.8, 1.1, 0x23262c], [2.4, 2.2, 0.9, 0x1f5fd0], [4.8, 1.2, 2.3, 0xf0bf1c]]) { box(K.matte, w, h, 1.8, a, 5.6 + h/2, 2, c); box(K.metal, w*0.5, 0.18, 0.22, a, 5.75 + h, 2, 0xc9cdd2); }
  for (let k = 0; k < 3; k++) K.matte.add(new THREE.TorusGeometry(1.0, 0.48, 7, 12), mtx(8, 0.5 + k*0.9, -4, 0, Math.PI/2), 0x1a1b1e);
  const c = Math.cos(ry), s = Math.sin(ry), at2 = (a, b, pose, r) => person(pose, x + c*a + s*b, gy(x, z), z - s*a + c*b, ry + r); at2(-3.4, -1.8, "stand", 0.2); at2(3.2, -2.2, "radio", -0.3); if (!LOW) at2(-7, 6.5, "stand", 2.4);
}
function crowdLine(x0, z0, x1, z1, ry, n) { for (let k = 0; k < n; k++) { const f = (k + 0.15 + rand()*0.7)/n, x = x0 + (x1 - x0)*f, z = z0 + (z1 - z0)*f; person(rand() < 0.3 ? "cheer" : "stand", x + (rand() - 0.5)*2, gy(x, z), z + (rand() - 0.5)*2, ry + (rand() - 0.5)*0.6); } }
function buildPeopleAndPits() {
  const t = T[0], w = WORLD.w*S, h = WORLD.h*S, z = t.y*S, k = LOW ? 0.35 : 1, col3 = [0x1f5fd0, 0xe8450f, 0xf2f2ee];
  // pits on the left of the start straight, outside the fence
  if (TRACK.theme !== "stadium") { for (let i = 0; i < 3; i++) { const tz = z + 14 + i*26 - 16; if (tz < h - 12) { tent(-26, tz, Math.PI/2, col3[i]); claim(-260, tz/S, 150); } }
    at(-10, 0, z - 24, Math.PI/2); for (const s of [-6, 6]) beam(K.metal, [s, 0, 0], [s, 9, 0], 0.2, 0x9aa0a6, 6); box(K.matte, 13, 3.4, 0.3, 0, 8, 0, 0x23262c); sign("pit", 12.4, 3.1, 0, 8, 0.18, 0, 0, true); }
  const spots = [[-7, z - 95, -7, z - 32, Math.PI/2, 15]];
  for (const c of CORNERS) { const a = T[c.i], x = a.x*S, y = a.y*S; if (y < 75) { if (THEMES[TRACK.theme].sea == null) spots.push([x - 24, -7, x + 24, -7, 0, 11]); } else if (y > h - 75) spots.push([x - 24, h + 7, x + 24, h + 7, Math.PI, 11]); else if (x > w - 75) spots.push([w + 7, y - 24, w + 7, y + 24, -Math.PI/2, 11]); }
  for (const s of spots.slice(0, 7)) { crowdLine(...s.slice(0, 5), Math.round(s[5]*k)); if (!LOW) crowdLine(s[0] - Math.sin(s[4])*4.5, s[1] - Math.cos(s[4])*4.5, s[2] - Math.sin(s[4])*4.5, s[3] - Math.cos(s[4])*4.5, s[4], Math.round(s[5]*0.6)); for (let q = 0; q < 3; q++) claim((s[0] + (s[2] - s[0])*q/2)/S, (s[1] + (s[3] - s[1])*q/2)/S, 120); }
}
function buildFence() {
  const w = WORLD.w*S, h = WORLD.h*S, th = TRACK.theme; const L = [[0, 0, w, 0], [w, 0, w, h], [w, h, 0, h], [0, h, 0, 0]]; let n = 0;
  for (const [x0, z0, x1, z1] of L) { const len = Math.hypot(x1 - x0, z1 - z0), c = Math.round(len/(th === "stadium" ? 10 : 9)), st = len/c, ry = Math.atan2(-(z1 - z0), x1 - x0);
    if (PLACES[th]) { PLACES[th].fence(x0, z0, x1, z1, c, st, ry); continue; }
    for (let k = 0; k < c; k++) { const f = (k + 0.5)/c, x = x0 + (x1 - x0)*f, z = z0 + (z1 - z0)*f, y = gy(x, z); at(x, y, z, ry); n++;
      if (th === "farm") { plank(K.wood, 0.55, 5, 0.55, -st/2, 2.3, 0, 0x9c8468, rand()*0.2, (rand()-0.5)*0.05); for (const q of [1.3, 2.7, 4.1]) plank(K.wood, st + 0.5, 0.5, 0.22, 0, q, 0.3, [0xa89074, 0x94795a, 0xb39c80][(rand()*3) | 0], 0, 0, (rand() - 0.5)*0.03); }
      else if (th === "desert") { beam(K.wood, [-st/2, -0.3, 0], [-st/2 + (rand()-0.5)*0.5, 4.6, (rand()-0.5)*0.4], 0.34, 0x9a7a58, 6, 0.26); for (const q of [2.0, 3.9]) { beam(K.matte, [-st/2, q, 0], [0, q - 0.45, 0], 0.09, 0xd8c39a, 4); beam(K.matte, [0, q - 0.45, 0], [st/2, q, 0], 0.09, 0xd8c39a, 4); } }
      else if (th === "snow") { plank(K.wood, 0.6, 5, 0.6, -st/2, 2.3, 0, 0x6f5238); K.matte.add(new THREE.SphereGeometry(0.52, 7, 4, 0, 6.3, 0, 1.6), mtx(-st/2, 4.75, 0, 0, 0, 0, 1, 0.8, 1), 0xf4f8fd); for (const s of [-1, 1]) beam(K.wood, [-st/2, s > 0 ? 0.9 : 4.2, 0], [st/2, s > 0 ? 4.2 : 0.9, 0], 0.17, 0x7d5d40, 5); beam(K.wood, [-st/2, 4.3, 0], [st/2, 4.3, 0], 0.2, 0x7d5d40, 5); K.matte.add(unitBox, mtx(0, 4.52, 0, 0, 0, 0, st - 0.6, 0.18, 0.34), 0xf4f8fd); }
      else { box(K.matte, st - 0.1, 4.4, 0.5, 0, 2.2, -0.3, 0x23262c); sign(SPON[(n*5 + (n >> 3))%6], st - 0.5, 4.0, 0, 2.2, 0, z0 === z1 && z0 > 0 || x0 === x1 && x0 > 0 ? 0 : 0, 0, false); }
    } }
}

// ---------- landmarks ----------
function rockColumn(x, z, R, H, seed, cap = 1.12) {
  const n = LOW ? 12 : 26, m = LOW ? 9 : 26, g = new THREE.CylinderGeometry(1, 1, 1, n, m), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const px = P.getX(i), v = P.getY(i) + 0.5, pz = P.getZ(i), a = Math.atan2(pz, px), y = v*H, led = Math.round(vnoise(seed*3.1, y*0.42)*4)/4;
    let r = R*(0.68 + 0.34*led + 0.42*Math.pow(1 - v, 3)); if (v > 0.8) r = Math.max(r, R*cap*(0.95 - (v - 0.8)*0.9)); const rl = Math.hypot(px, pz); r *= rl > 0.01 ? rl : 0; r *= 0.80 + 0.42*vnoise(Math.cos(a)*1.7 + seed*7 + 20, Math.sin(a)*1.7 + y*0.10 + 20) + 0.12*vnoise(Math.cos(a)*5 + seed + 40, Math.sin(a)*5 + y*0.5 + 40);
    P.setXYZ(i, Math.cos(a)*r, y - 1.2 + (v > 0.99 ? vnoise(px*2 + seed + 9, pz*2 + 9)*1.6 : 0), Math.sin(a)*r); }
  g.computeVertexNormals(); at(x, gy(x, z), z); K.rock.add(g, null);
}
function buildArch(i) {
  const t = T[i], R = TW*S/2 + 15.5; at(t.x*S, 0, t.y*S, -t.a - Math.PI/2); archRock(R, 25);
  for (const s of [-1, 1]) { const p = edge(t, s*(R + 0.5)/S, 0); claim(p[0], p[2], 105, 88); }
}
function archRock(R, H) {
  const n = LOW ? 24 : 72, m = LOW ? 10 : 30, pos = [], idx = [];
  for (let a = 0; a <= n; a++) { const u = a/n, th = Math.PI*u, cx = -Math.cos(th)*R*(1 + 0.05*Math.sin(u*9)), cy = Math.pow(Math.sin(th), 0.72)*H - 2, r0 = 5.2 + 3.2*Math.pow(Math.abs(u - 0.47)*2, 2.2) + 1.6*vnoise(u*7 + 3, 5), tx = Math.sin(th)*R, ty = Math.cos(th)*H*0.95, l = Math.hypot(tx, ty) || 1, nx = -ty/l, ny = tx/l;
    for (let b = 0; b <= m; b++) { const q = b%m/m*Math.PI*2; let r = r0*(0.84 + 0.34*vnoise(Math.cos(q)*1.5 + u*11 + 30, Math.sin(q)*1.5 + 30) + 0.12*vnoise(Math.cos(q)*5 + u*40 + 30, Math.sin(q)*5 + 30)); let x = cx + nx*Math.cos(q)*r, y = cy + ny*Math.cos(q)*r, z = Math.sin(q)*r*1.15; const led = 1 + 0.10*(Math.round(vnoise(3, y*0.45 + 50)*4)/4 - 0.5); z *= led; pos.push(x, Math.max(-3, y), z); if (a && b) { const k = (a-1)*(m+1) + b - 1; idx.push(k, k + m + 1, k + 1, k + 1, k + m + 1, k + m + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const nn = g.attributes.normal; for (let a = 0; a <= n; a++) { const k0 = a*(m+1), k1 = k0 + m; _v.fromBufferAttribute(nn, k0).add(_s.fromBufferAttribute(nn, k1)).normalize(); nn.setXYZ(k0, _v.x, _v.y, _v.z); nn.setXYZ(k1, _v.x, _v.y, _v.z); }
  K.rock.add(g, null);
}
function buildDesertProps() {
  let best = 40, bd = -1; for (let i = 30; i < N - 30; i++) { if (Math.abs(CURV[i]) > 0.0004) continue; const t = T[i], c = Math.min(...[1, -1].map(s => { const p = edge(t, s*330, 0); return trackDist(p[0], p[2]) < 300 ? 0 : 1; })); if (!c) continue; if (FEAT.some(f => { const d = (Ls[i] - f.s0 + LEN)%LEN; return d < 900 || d > LEN - 200; })) continue; const sc = 1000 - Math.abs(i - 78); if (sc > bd) { bd = sc; best = i; } }
  buildArch(best);
  let n = 0; for (let k = 0; k < 900 && n < (LOW ? 9 : 17); k++) { const x = -350 + rand()*(WORLD.w + 700), y = -350 + rand()*(WORLD.h + 700), R = 28 + rand()*50, ins = x > 0 && y > 0 && x < WORLD.w && y < WORLD.h; if (!isFree(x, y, R*1.5 + 40, TW/2 + 95)) continue; if (Math.hypot(x/S - standPos().x, y/S - standPos().z) < 45) continue;
    rockColumn(x*S, y*S, R*S, R*S*(ins ? 1.7 + rand()*1.5 : 2.4 + rand()*2.2), k); claim(x, y, R*1.5, R*1.25); if (rand() < 0.7) { const a = rand()*6, q = R*1.5; rockColumn((x + Math.cos(a)*q)*S, (y + Math.sin(a)*q)*S, R*0.055, R*S*(0.8 + rand()), k + 0.5); claim(x + Math.cos(a)*q, y + Math.sin(a)*q, R*0.8, R*0.7); } n++; }
}
function gable(kit, W, D, y0, y1, z, c, face) { const s = new THREE.Shape(); s.moveTo(-W/2, y0); s.lineTo(W/2, y0); s.lineTo(0, y1); const g = new THREE.ShapeGeometry(s); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i)/12, u.getX(i)/4); kit.add(g, mtx(0, 0, z, face), c); }
function buildFarmProps() {
  const h = WORLD.h*S, red = 0x9c2a1c, white = 0xf0ebe0;
  { // barn: board walls, gambrel roof, crossed doors
    const bx = -62, bz = 40, by = gy(bx, bz) - 1; at(bx, by, bz, 0.95); claim(bx/S, bz/S, 480); const W = 40, D = 58, H = 21, bw = LOW ? 5 : 2;
    for (const s of [-1, 1]) { for (let k = 0; k < D/bw; k++) plank(K.wood, 0.6, H, bw - 0.12, s*W/2, H/2, -D/2 + (k + 0.5)*bw, k%3 ? red : 0x8c2417); }
    const prof = [[-W/2 - 2, H - 1.5], [-W/2 + 7, H + 13], [0, H + 21], [W/2 - 7, H + 13], [W/2 + 2, H - 1.5]];
    for (const s of [-1, 1]) { const sh = new THREE.Shape(); sh.moveTo(-W/2, 0); sh.lineTo(W/2, 0); sh.lineTo(W/2, H); sh.lineTo(W/2 - 7, H + 12.4); sh.lineTo(0, H + 20.2); sh.lineTo(-W/2 + 7, H + 12.4); sh.lineTo(-W/2, H); const g = new THREE.ShapeGeometry(sh), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i)/12, u.getX(i)/4); K.wood.add(g, mtx(0, 0, s*(D/2 - 0.1), s > 0 ? 0 : Math.PI), red);
      const z = s*(D/2 + 0.2), P = (a, b, w = 0.9) => { const l = Math.hypot(b[0]-a[0], b[1]-a[1]); plank(K.wood, l, w, 0.35, (a[0]+b[0])/2, (a[1]+b[1])/2, z, white, 0, 0, Math.atan2(b[1]-a[1], b[0]-a[0])); };
      P([-W/2, 0], [-W/2, H]); P([W/2, 0], [W/2, H]); P([-W/2, H], [-W/2 + 7, H + 12.4]); P([W/2, H], [W/2 - 7, H + 12.4]); P([-W/2 + 7, H + 12.4], [0, H + 20.2]); P([W/2 - 7, H + 12.4], [0, H + 20.2]); P([-W/2, H], [W/2, H]);
      for (const q of [-1, 1]) { const a = q*0.4, b = q*9.4; P([a, 0], [a, 16]); P([b, 0], [b, 16]); P([a, 16], [b, 16]); P([a, 0.4], [b, 0.4]); P([a, 0], [b, 16], 0.7); P([b, 0], [a, 16], 0.7); }
      P([-3, H + 4], [3, H + 4]); P([-3, H + 11], [3, H + 11]); P([-3, H + 4], [-3, H + 11]); P([3, H + 4], [3, H + 11]); box(K.matte, 5.4, 6.6, 0.2, 0, H + 7.5, z - s*0.1, 0x1c1512); }
    for (let k = 0; k < 4; k++) { const a = prof[k], b = prof[k+1], l = Math.hypot(b[0]-a[0], b[1]-a[1]), an = Math.atan2(b[1]-a[1], b[0]-a[0]), mx = (a[0]+b[0])/2, my = (a[1]+b[1])/2 + 0.4; box(K.metal, l + 0.4, 0.5, D + 4, mx, my, 0, 0x777f86, 0, 0, an); if (!LOW) for (let q = 0; q <= 14; q++) box(K.metal, l + 0.4, 0.34, 0.3, mx - Math.sin(an)*0.4, my + Math.cos(an)*0.4, -D/2 - 1.5 + q*(D + 3)/14, 0x8d959c, 0, 0, an); }
    // silo beside it
    at(bx + 38, by, bz - 32, 0); claim((bx + 38)/S, (bz - 32)/S, 130); K.metal.add(new THREE.CylinderGeometry(9, 9, 46, LOW ? 14 : 28, 1, true), mtx(0, 23, 0), 0xb4bbc0); K.metal.add(new THREE.SphereGeometry(9.2, LOW ? 14 : 28, 8, 0, 6.2832, 0, Math.PI/2), mtx(0, 46, 0, 0, 0, 0, 1, 0.72, 1), 0x8f989f); for (let k = 0; k < (LOW ? 6 : 15); k++) K.metal.add(new THREE.CylinderGeometry(9.18, 9.18, 0.35, LOW ? 14 : 28, 1, true), mtx(0, 1.5 + k*(LOW ? 7.4 : 3.1), 0), 0x8b9399); for (const s of [-0.8, 0.8]) beam(K.metal, [s, 0, 9.6], [s, 47, 9.6], 0.13, 0x6d757b, 4); if (!LOW) for (let k = 0; k < 23; k++) beam(K.metal, [-0.8, 1 + k*2, 9.6], [0.8, 1 + k*2, 9.6], 0.08, 0x6d757b, 3);
  }
  { // farm windmill, turned by updateWorld
    const x = 118, z = -46, y = gy(x, z), H = 48; at(x, y, z, 0.3); claim(x/S, z/S, 90); const C = (k, v) => { const a = k*Math.PI/2 + Math.PI/4, r = 7.5*(1 - v) + 1.0*v; return [Math.cos(a)*r, v*H, Math.sin(a)*r]; };
    for (let k = 0; k < 4; k++) { beam(K.metal, C(k, 0), C(k, 1), 0.3, 0x9aa1a6, 5); for (let q = 0; q < 6; q++) { beam(K.metal, C(k, q/6), C(k + 1, q/6), 0.15, 0x9aa1a6, 4); beam(K.metal, C(k, q/6), C(k + 1, (q+1)/6), 0.11, 0x9aa1a6, 3); } }
    box(K.metal, 2, 2, 5, 0, H + 1, 0, 0x8d3a24); beam(K.metal, [0, H + 1, -2], [0, H + 1, -9], 0.22, 0x9aa1a6, 5); K.metal.add(unitBox, mtx(0, H + 1.4, -11, 0, 0, 0, 0.2, 5, 5.5), 0xc8371c);
    const f = new Kit(), keep = frameM; frameM = new THREE.Matrix4(); for (let k = 0; k < 18; k++) { const a = k/18*Math.PI*2, g = new THREE.BoxGeometry(2.1, 6.6, 0.12); f.add(g, new THREE.Matrix4().makeRotationZ(a).multiply(mtx(0, 6.6, 0, 0.45)), k%6 ? 0xc3c9cd : 0xc8371c); } for (const r of [4, 9]) f.add(new THREE.TorusGeometry(r, 0.12, 4, 28), null, 0x8b9399); f.add(new THREE.SphereGeometry(1, 10, 8), null, 0x8d3a24); frameM = keep;
    const m = f.mesh(wMat("metal", { vertexColors: true, roughness: 0.45, metalness: 0.55 }, { color: GRIME }), !LOW, false); m[0].position.set(0, H + 1, 3.2).applyMatrix4(keep); m[0].rotation.y = 0.3; wSpin.push([m[0], 0.9]);
  }
  tractor(WORLD.w*S*0.40, -24, -0.5);
  for (let k = 0; k < (LOW ? 8 : 16); k++) { const a = k%4, x = a === 0 ? 20 + rand()*(WORLD.w*S - 40) : a === 1 ? WORLD.w*S + 24 + rand()*60 : a === 2 ? 40 + rand()*(WORLD.w*S - 60) : -30 - rand()*50, z = a === 0 ? -26 - rand()*60 : a === 1 ? 20 + rand()*(h - 40) : a === 2 ? h + 22 + rand()*50 : h*0.35 + rand()*30; if (!isFree(x/S, z/S, 60, 200)) continue; at(x, gy(x, z), z, rand()*3); claim(x/S, z/S, 62);
    K.matte.add(new THREE.CylinderGeometry(5.4, 5.4, 9, LOW ? 12 : 22, 1), mtx(0, 5.1, 0, 0, 0, Math.PI/2), 0xc09a48); for (const q of [-3, -1, 1, 3]) K.matte.add(new THREE.CylinderGeometry(5.48, 5.48, 0.2, LOW ? 12 : 22, 1, true), mtx(q, 5.1, 0, 0, 0, Math.PI/2), 0xe6dcc0); for (const s of [-1, 1]) for (const r of [1.5, 3, 4.4]) K.matte.add(new THREE.TorusGeometry(r, 0.12, 4, LOW ? 10 : 20), mtx(s*4.55, 5.1, 0, Math.PI/2), 0x8f6c28); }
}
function tractor(x, z, ry) {
  at(x, gy(x, z), z, ry); claim(x/S, z/S, 200); const g = 0x1f7a34, y = 0xf2c21a, d = 0x1c1e22, sd = LOW ? 12 : 26;
  const wheel = (wx, wz, r, w) => { K.matte.add(new THREE.TorusGeometry(r - w*0.36, w*0.42, 8, sd), mtx(wx, r, wz, 0, 0, 0, 1, 1, 1.25), d); if (!LOW) for (let k = 0; k < 20; k++) { const a = k/20*Math.PI*2; K.matte.add(unitBox, new THREE.Matrix4().makeTranslation(wx, r, wz).multiply(new THREE.Matrix4().makeRotationZ(a)).multiply(mtx(0, r + 0.02, (k%2 ? 1 : -1)*w*0.24, 0.5, 0, 0, 0.5, 0.5, w*0.62)), 0x26282c); } K.metal.add(new THREE.CylinderGeometry(r*0.62, r*0.62, w*0.35, sd), mtx(wx, r, wz, 0, Math.PI/2), y); K.matte.add(new THREE.CylinderGeometry(r*0.2, r*0.2, w*0.9, 10), mtx(wx, r, wz, 0, Math.PI/2), g); };
  for (const s of [-1, 1]) { wheel(-6, s*6.6, 6.2, 3.6); wheel(9, s*5.6, 3.9, 2.4); K.matte.add(new THREE.CylinderGeometry(7.2, 7.2, 4, sd, 1, true, -1.5, 2.6), mtx(-6, 6.2, s*6.6, 0, Math.PI/2, 0), g); }
  box(K.matte, 14, 5, 5.4, 6, 8.2, 0, g); box(K.matte, 13, 1, 5.6, 6, 10.9, 0, 0x2a9444); box(K.matte, 0.5, 4.2, 4.6, 13.1, 8.2, 0, d); box(K.matte, 13.2, 0.7, 5.7, 6, 7.6, 0, y); box(K.matte, 9, 3, 6, -5, 6.5, 0, d);
  for (const a of [-9.6, -0.8]) for (const b of [-3.6, 3.6]) box(K.matte, 0.55, 8.5, 0.55, a, 13, b, g); box(K.matte, 11.4, 0.9, 9, -5.2, 17.6, 0, y); box(K.glass, 8.2, 7.4, 0.12, -5.2, 13.2, 3.6, 0x9fc6d8); box(K.glass, 8.2, 7.4, 0.12, -5.2, 13.2, -3.6, 0x9fc6d8); box(K.glass, 0.12, 7.4, 6.8, -0.8, 13.2, 0, 0x9fc6d8);
  beam(K.metal, [4, 10, 2], [4, 17, 2], 0.35, 0x3a3d42, 8); box(K.matte, 3, 3.4, 3.4, -6, 10, 0, 0x2b2d31);
}
function stringLights(pts, sag, step) {      // cable with warm bulbs
  const cols = [0xffb45a, 0xffc77a, 0xff7a4a, 0x7ad0ff, 0xffd86a]; let k = 0; frameM = new THREE.Matrix4();
  for (let i = 1; i < pts.length; i++) { const a = pts[i-1], b = pts[i], L = Math.hypot(b[0]-a[0], b[2]-a[2]), n = Math.max(3, Math.round(L/step)); let pr = a; for (let q = 1; q <= n; q++) { const f = q/n, p = [a[0] + (b[0]-a[0])*f, a[1] + (b[1]-a[1])*f - sag*4*f*(1-f), a[2] + (b[2]-a[2])*f]; beam(K.matte, pr, p, 0.05, 0x1b1d22, 3); if (q < n) K.glow.add(new THREE.SphereGeometry(0.3, 6, 5), mtx(p[0], p[1] - 0.35, p[2], 0, 0, 0, 1, 1.25, 1), cols[k++%5], { gain: 2.6 }); pr = p; } }
}
function buildSnowProps() {
  { // log cabin
    const x = -48, z = T[0].y*S - 122, y = gy(x, z) - 0.6, W = 44, D = 30, H = 17, log = 0x7a5232; at(x, y, z, Math.PI/2 - 0.35); claim(x/S, z/S, 360); const n = LOW ? 7 : 10, r = H/n/2;
    for (let k = 0; k < n; k++) { const ly = r + k*2*r, c = k%2 ? log : 0x6b4629; for (const s of [-1, 1]) { beam(K.wood, [-W/2 - 1.6, ly, s*D/2], [W/2 + 1.6, ly, s*D/2], r*1.06, c, LOW ? 6 : 9, r*1.06, false); beam(K.wood, [s*W/2, ly, -D/2 - 1.6], [s*W/2, ly, D/2 + 1.6], r*1.06, c, LOW ? 6 : 9, r*1.06, false); } }
    for (const s of [-1, 1]) { const sh = new THREE.Shape(); sh.moveTo(-D/2, H); sh.lineTo(D/2, H); sh.lineTo(0, H + 13); const g = new THREE.ShapeGeometry(sh); K.wood.add(g, mtx(s*W/2, 0, 0, s*Math.PI/2), 0x7f5736); }
    const an = Math.atan2(13.6, D/2 + 3), l = Math.hypot(13.6, D/2 + 3) + 1; for (const s of [-1, 1]) { box(K.wood, W + 7, 0.7, l, 0, H + 6, s*(D/4 + 1.3), 0x4f3826, 0, s*an); const sg = new THREE.BoxGeometry(W + 7.6, 1.9, l + 0.6, 10, 1, 6), P = sg.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > 0) P.setY(i, 0.9 + vnoise(P.getX(i)*0.18 + 60, P.getZ(i)*0.3 + 60*s + 90)*1.3 - 0.9*Math.pow(Math.max(Math.abs(P.getX(i))/(W/2 + 3.8), Math.abs(P.getZ(i))/(l/2 + 0.3)), 6)); sg.computeVertexNormals(); K.matte.add(sg, mtx(0, H + 7.3, s*(D/4 + 1.3), 0, s*an), 0xf3f8fe); if (!LOW) for (let k = 0; k < 26; k++) { const q = 0.7 + rand()*1.9; K.glass.add(new THREE.ConeGeometry(0.22, q, 5), mtx(-W/2 - 3 + k*(W + 6)/25, H - 1.0 - q/2, s*(D/2 + 3.6), 0, Math.PI), 0xcfe6fb); } }
    box(K.matte, 5, 14, 5, -12, H + 12, -6, 0x77706a); box(K.matte, 6, 1.2, 6, -12, H + 19, -6, 0x5f5953); K.matte.add(new THREE.SphereGeometry(3.3, 10, 5, 0, 6.3, 0, 1.57), mtx(-12, H + 19.5, -6, 0, 0, 0, 1, 0.4, 1), 0xf3f8fe);
    const win = (a, b, r2, w = 6, hh = 6) => { K.glow.add(planeGeo, mtx(a, 9.5, b, r2, 0, 0, w, hh, 1), 0xffa23a, { gain: 2.4 }); const c = Math.cos(r2), s = Math.sin(r2), P = (u, v, ww, h2) => plank(K.wood, ww, h2, 0.4, a + c*u + s*0.2, 9.5 + v, b - s*u + c*0.2, 0xe9e2d4, r2); P(0, hh/2, w + 1, 0.6); P(0, -hh/2, w + 1.4, 0.7); P(-w/2, 0, 0.6, hh); P(w/2, 0, 0.6, hh); P(0, 0, 0.3, hh); P(0, 0, w, 0.3); K.matte.add(unitBox, mtx(a + s*0.5, 9.5 - hh/2 + 0.55, b + c*0.5, r2, 0, 0, w + 1.2, 0.4, 0.9), 0xf3f8fe); };
    win(-13, D/2 + 1.1, 0); win(13, D/2 + 1.1, 0); win(W/2 + 1.1, 0, Math.PI/2, 7); plank(K.wood, 6.4, 12.5, 0.5, 0, 6.3, D/2 + 1.1, 0x8a2f1f); K.glow.add(planeGeo, mtx(0, 9.6, D/2 + 1.42, 0, 0, 0, 2.6, 2.6, 1), 0xffa23a, { gain: 2 }); for (let k = 0; k < 6; k++) plank(K.wood, W, 0.4, 1.3, 0, 0.9, D/2 + 2 + k*1.4, 0x8a6a48); for (const s of [-W/2 + 1, -5, 5, W/2 - 1]) beam(K.wood, [s, 0, D/2 + 9.6], [s, H - 1, D/2 + 9.6], 0.55, log, 8); box(K.wood, W + 4, 0.6, 10, 0, H - 0.4, D/2 + 6, 0x4f3826, 0, 0.12); K.matte.add(new THREE.BoxGeometry(W + 4.4, 1.3, 10.4), mtx(0, H + 0.4, D/2 + 6, 0, 0.12), 0xf3f8fe);
    const f = frameM.clone(), P = (a, b, c) => new THREE.Vector3(a, b, c).applyMatrix4(f).toArray(); stringLights([P(-W/2 - 2, H - 1.6, D/2 + 11.2), P(0, H - 1.6, D/2 + 11.2), P(W/2 + 2, H - 1.6, D/2 + 11.2)], 1.2, 2.2);
  }
  // festoon lights on poles down both sides of the start straight
  for (const sd of [1, -1]) { const pts = []; for (let i = -22; i <= 44; i += 11) { const t = T[(i + N)%N], p = edge(t, sd*(TW/2 + 104), 0); if (trackDist(p[0], p[2]) < TW/2 + 70) continue; if (wPlaced.some(o => (o.x-p[0])**2 + (o.y-p[2])**2 < (o.r*0.7)**2)) { if (pts.length > 1) stringLights(pts.splice(0), 1.6, 2.6); else pts.length = 0; continue; } const x = p[0]*S, z = p[2]*S, y = gy(x, z); at(0, 0, 0); beam(K.wood, [x, y - 0.5, z], [x, y + 12, z], 0.3, 0x6f5238, 6, 0.24); K.matte.add(new THREE.SphereGeometry(0.42, 7, 4, 0, 6.3, 0, 1.6), mtx(x, y + 12, z), 0xf4f8fd); claim(p[0], p[2], 10, 8); pts.push([x, y + 11.6, z]); } if (pts.length > 1) stringLights(pts, 1.6, 2.6); }
}
function buildStadium() {
  const w = WORLD.w*S, h = WORLD.h*S, conc = 0xa7a39c, dark = 0x6f6c68, rows = 6, rise = 3.1, dep = 5.6, gap = 9;
  // stands on three sides; the north end is open to the sunset
  const sides = [{ x: w/2, z: h + gap, L: w + 40, ry: Math.PI, roof: false }, { x: w + gap, z: h/2, L: h + 10, ry: -Math.PI/2, roof: true }, { x: -gap, z: h/2, L: h + 10, ry: Math.PI/2, roof: false }];
  for (const sd of sides) {
    const c = Math.cos(sd.ry), s = Math.sin(sd.ry), aisle = 34, seatC = sd.roof ? 0x1f4fa8 : 0xa82a1e, W = (a, b) => [sd.x + c*a + s*b, sd.z - s*a + c*b]; at(sd.x, 0, sd.z, sd.ry);
    box(K.matte, sd.L, 5.0, 1, 0, 2.5, 0.5, conc); box(K.metal, sd.L, 0.2, 0.2, 0, 6.6, 0.4, 0xc9cdd2);
    for (let r = 0; r < rows; r++) { const y = 3 + r*rise, z = -r*dep - dep/2; box(K.matte, sd.L, rise + 0.6, dep, 0, y - 0.2, z, r%2 ? conc : 0x9c988f); const na = Math.floor(sd.L/aisle), al = sd.L/na;
      for (let a = 0; a < na; a++) { const ax = -sd.L/2 + (a + 0.5)*al; box(K.matte, al - 3.4, 0.35, 2.2, ax, y + rise/2 + 1.8, z - 0.9, seatC); box(K.matte, al - 3.4, 2.4, 0.3, ax, y + rise/2 + 3.0, z - 2.1, seatC); box(K.matte, 2.6, 1.0, 1.4, ax - al/2, y + rise/2 + 0.4, z + dep/2 - 0.7, 0xd9b53a);
        const sp = [6.4, 4.3, 3.6][Q], np = Math.floor((al - 4.4)/sp); for (let k = 0; k < np; k++) { if (rand() < (LOW ? 0.45 : 0.16)) continue; const p = W(ax - (al - 4.4)/2 + (k + 0.5)*sp + (rand()-0.5)*0.5, z - 0.7); person(rand() < 0.24 ? "sitcheer" : "sit", p[0], y + rise/2 + 0.2, p[1], sd.ry + (rand() - 0.5)*0.3, 0.98); } } }
    const top = 3 + rows*rise, bz = -rows*dep; box(K.matte, sd.L, top + 6, 1, 0, (top + 6)/2, bz - 0.5, dark); for (const e of [-1, 1]) for (let r = 0; r < rows; r++) box(K.matte, 1, 3 + r*rise + 5, dep, e*(sd.L/2 + 0.5), (3 + r*rise + 5)/2, -r*dep - dep/2, dark);
    if (sd.roof) { const ry = top + 21; box(K.metal, sd.L, 0.6, rows*dep + 10, 0, ry, bz/2 + 2, 0xe2e2de, 0, 0.09); for (let k = 0; k <= 9; k++) { const x = -sd.L/2 + 2 + k*(sd.L - 4)/9; beam(K.metal, [x, top, bz], [x, ry + 1, bz], 0.55, 0xc9cdd2, 8); truss(K.metal, [x, ry - 1.6, bz], [x, ry - 0.4, 5], 1.3, 0.16, 0xc9cdd2, 3.2); } for (let k = 0; k < 6; k++) { const x = (k - 2.5)*sd.L/6.3; sign(SPON[k], 20, 4.6, x, ry + 0.2, 7.0); } for (let k = 0; k < 18; k++) K.glow.add(unitBox, mtx((k - 8.5)*sd.L/19, ry - 1.4, 3, 0, 0, 0, 5, 0.25, 0.9), 0xffe2b0, { gain: 3 }); }
    else for (let k = 0; k < 8; k++) { const x = (k - 3.5)*sd.L/8.2; beam(K.metal, [x, top + 6, bz], [x, top + 21, bz], 0.22, 0xd4d8dc, 6); const g = new THREE.PlaneGeometry(9, 4.6, 8, 2); K.cloth.add(g, mtx(x + 4.6, top + 18.4, bz), 0xffffff, { uv: SG[SPON[k%6]], wave: px => (px + 4.5)*0.22 }); }
  }
  // floodlight towers
  const towers = [[-14, -8], [w + 14, -8], [w*0.5, -26], [w + 24, h + 20], [-24, h + 20]]; const spr = [];
  for (const [x, z] of towers) { const H = 62, ry = Math.atan2(w/2 - x, h/2 - z); at(x, 0, z, ry); claim(x/S, z/S, 80); truss(K.metal, [0, 0, 0], [0, H, 0], 3.2, 0.32, 0x9aa1a6, 5); box(K.matte, 7, 2, 7, 0, 0.6, 0, dark); box(K.matte, 17, 10.5, 0.8, 0, H + 3, 1.6, 0x23262c, 0, 0.32);
    for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) K.glow.add(new THREE.CylinderGeometry(1.25, 1.25, 0.4, LOW ? 8 : 12), new THREE.Matrix4().makeTranslation(0, H + 3, 1.6).multiply(new THREE.Matrix4().makeRotationX(0.32)).multiply(mtx((a - 2)*3.2, (b - 1)*3.1, 0.6, 0, Math.PI/2)), 0xfff0d0, { gain: 5 }); spr.push(new THREE.Vector3(0, H + 3, 4).applyMatrix4(frameM)); }
  const gt = canvasTex(128, 128, g => { const q = g.createRadialGradient(64, 64, 2, 64, 64, 64); q.addColorStop(0, "rgba(255,238,205,1)"); q.addColorStop(.18, "rgba(255,220,170,.42)"); q.addColorStop(.5, "rgba(255,190,130,.10)"); q.addColorStop(1, "rgba(255,170,110,0)"); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  const sm = new THREE.SpriteMaterial({ map: gt, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity: 0.85 }); for (const p of spr) { const s = new THREE.Sprite(sm); s.position.copy(p); s.scale.setScalar(46); world.add(s); }
  // big screen at the open end
  const st = canvasTex(1024, 512, (g, W, H) => { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, "#1a2550"); q.addColorStop(1, "#0a0f26"); g.fillStyle = q; g.fillRect(0, 0, W, H); g.fillStyle = "#ff6a1f"; g.beginPath(); g.moveTo(0, 0); g.lineTo(640, 0); g.lineTo(590, 118); g.lineTo(0, 118); g.fill(); g.fillStyle = "#fff"; g.textBaseline = "middle"; g.font = "80px 'Russo One', Impact, sans-serif"; g.fillText("RC RUSH LIVE", 28, 64); g.fillStyle = "#ff3030"; g.beginPath(); g.arc(700, 60, 16, 0, 7); g.fill(); g.fillStyle = "#cfe0ff"; g.font = "44px 'Russo One', Impact, sans-serif"; g.fillText("MAIN EVENT", 734, 62);
    ["TURBO", "DUSTY", "ROCKET"].forEach((n, i) => { const y = 180 + i*78; g.fillStyle = i%2 ? "#17224a" : "#202e62"; g.fillRect(24, y - 34, 520, 68); g.fillStyle = "#ffcf1a"; g.fillText(String(i + 1), 44, y); g.fillStyle = "#fff"; g.fillText(n, 110, y); g.fillStyle = "#9fc0ff"; g.fillText(["0:41.2", "+0.8", "+1.5"][i], 372, y); });
    g.strokeStyle = "#ffb31f"; g.lineWidth = 22; g.lineJoin = "round"; g.beginPath(); TS.forEach((p, i) => { const x = 590 + p.x/WORLD.w*410, y = 150 + p.y/WORLD.h*300; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.stroke(); g.strokeStyle = "#fff"; g.lineWidth = 3; g.stroke(); g.fillStyle = "#ff6a1f"; g.fillRect(0, 440, W, 72); g.fillStyle = "#fff"; g.fillText("VOLT  /  APEX  /  TORQ  /  NITRO  /  GRIP+", 40, 478, 940); });
  const sx = w*0.66, sz = -32; at(sx, 0, sz, 0); claim(sx/S, sz/S, 330); for (const s of [-24, 24]) truss(K.metal, [s, 0, -2], [s, 44, -2], 3, 0.3, 0x9aa1a6, 4.5); box(K.matte, 66, 34, 3, 0, 27, 0, 0x17191d); const sc = new THREE.Mesh(new THREE.PlaneGeometry(63, 31.5), new THREE.MeshBasicMaterial({ map: st, fog: false, color: new THREE.Color(1.25, 1.25, 1.25) })); sc.position.set(sx, 27, sz + 1.7); world.add(sc);
  // tents and people at the open end
  for (const [i, x] of [w*0.16, w*0.3, w*0.44].entries()) { tent(x, -22, 0, [0x1f5fd0, 0xe8450f, 0xf2f2ee][i]); claim(x/S, -220, 150); }
}

// ---------- sky ----------
const srgbLin = c => c <= 0.04045 ? c/12.92 : Math.pow((c + 0.055)/1.055, 2.4);
// photos are display-ready; this lifts them so they look right again after the ACES tone curve, with clouds and sun above 1 so they can bloom
const SKY_GLSL = "vec3 wSky(vec3 c, float g) { float l = dot(c, vec3(.3, .6, .1)); return c*g*(.72 + .75*l + 2.2*pow(l, 7.)); }";
function skyCurve(r, g, b, k) { const l = 0.3*r + 0.6*g + 0.1*b, m = k*(0.72 + 0.75*l + 2.2*Math.pow(l, 7)); return [r*m, g*m, b*m]; }
const SKY_SPAN = 1106/2048; let envRT = null;
function setHaze(px, gain) {       // px: HZ_N x 1 display colours of the horizon
  const a = WT_HAZE.image.data, lin = [], hf = THREE.DataUtils.toHalfFloat; let R = 0, G2 = 0, B = 0; for (let i = 0; i < HZ_N; i++) { const c = skyCurve(srgbLin(px[i*4]/255), srgbLin(px[i*4+1]/255), srgbLin(px[i*4+2]/255), gain); lin.push(c); R += c[0]; G2 += c[1]; B += c[2]; }
  for (let i = 0; i < HZ_N; i++) { const o = [0, 0, 0]; let w = 0; for (let k = -9; k <= 9; k++) { const e = Math.exp(-k*k/26), c = lin[(i + k + HZ_N)%HZ_N]; w += e; for (let j = 0; j < 3; j++) o[j] += c[j]*e; } a.set([hf(o[0]/w), hf(o[1]/w), hf(o[2]/w), hf(1)], i*4); }      // smooth, or clouds on the horizon draw stripes down the hills
  WT_HAZE.needsUpdate = true; scene.fog.color.setRGB(R/HZ_N, G2/HZ_N, B/HZ_N);
  if (LOW) { let r = 0, g = 0, b = 0; for (let i = 0; i < HZ_N; i++) { r += px[i*4]; g += px[i*4+1]; b += px[i*4+2]; } scene.fog.color.setRGB(r/HZ_N/255, g/HZ_N/255, b/HZ_N/255, THREE.SRGBColorSpace); }      // Q0 mixes fog after tone mapping
}
function buildSky(def, th) {
  if (wxSky(def, th)) return;
  const myWorld = world, gain = th.skyGain || 1.35, grad = canvasTex(8, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, th.sky[0]); q.addColorStop(0.6, th.sky[1]); q.addColorStop(0.88, th.sky[2]); q.addColorStop(1, th.sky[3]); g.fillStyle = q; g.fillRect(0, 0, w, h); });
  const mat = new THREE.MeshBasicMaterial({ map: grad, side: THREE.BackSide, fog: false, depthWrite: false }); mat.customProgramCacheKey = () => "wsky";
  mat.onBeforeCompile = sh => { sh.uniforms.uSkyGain = WU.uSkyGain; sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uSkyGain;\n" + SKY_GLSL).replace("#include <map_fragment>", "#include <map_fragment>\n diffuseColor.rgb = wSky(diffuseColor.rgb, uSkyGain) + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)))*43758.5453) - .5)*.006;"); };
  WU.uSkyGain.value = gain; const geo = new THREE.SphereGeometry(1400, 48, 20, 0, Math.PI*2, 0, Math.PI*SKY_SPAN), u = geo.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i));
  sky = new THREE.Mesh(geo, mat); sky.renderOrder = -1; sky.frustumCulled = false; world.add(sky);
  const c0 = new THREE.Color(th.sky[2]).convertLinearToSRGB(), px = new Uint8Array(HZ_N*4); for (let i = 0; i < HZ_N; i++) px.set([c0.r*255, c0.g*255, c0.b*255, 255], i*4); setHaze(px, gain);
  loadPhoto("assets/sky/" + PHOTO[def.theme].sky + ".webp", true).then(t => {
    if (!t || world !== myWorld) return; const img = t.image;
    grad.dispose(); t.wrapT = THREE.ClampToEdgeWrapping; mat.map = t; mat.needsUpdate = true;
    const c = document.createElement("canvas"); c.width = HZ_N; c.height = 1; let g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; const y0 = img.height*(0.5 - 0.022)/SKY_SPAN, hh = img.height*0.020/SKY_SPAN; g.drawImage(img, 0, y0, img.width, hh, 0, 0, HZ_N, 1); setHaze(g.getImageData(0, 0, HZ_N, 1).data, gain);
    if (!LOW) {      // light the scene from the photo: sky above, bounce from the ground below
      const e = document.createElement("canvas"); e.width = 1024; e.height = 512; g = e.getContext("2d"); g.drawImage(img, 0, 0, 1024, 512*SKY_SPAN); const q = g.createLinearGradient(0, 252, 0, 512), b = "#" + new THREE.Color(th.hemi[1]).getHexString(); q.addColorStop(0, b + "00"); q.addColorStop(0.08, b); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 252, 1024, 260);
      const et = new THREE.CanvasTexture(e); et.colorSpace = THREE.SRGBColorSpace; et.mapping = THREE.EquirectangularReflectionMapping; if (!pmrem) pmrem = new THREE.PMREMGenerator(renderer);
      const old = envRT; envRT = pmrem.fromEquirectangular(et); scene.environment = envRT.texture; et.dispose(); if (old) old.dispose();
    }
  });
}
function woodTex() { return canvasTex(256, 128, (g, w, h) => { g.fillStyle = "#cfc4b4"; g.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { const y = rand()*h; g.strokeStyle = rand() < 0.5 ? "rgba(70,50,34," + (0.08 + rand()*0.22) + ")" : "rgba(255,248,235," + (0.06 + rand()*0.16) + ")"; g.lineWidth = 0.5 + rand()*1.6; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w*0.3, y + rand()*4 - 2, w*0.7, y + rand()*4 - 2, w, y); g.stroke(); } for (let i = 0; i < 5; i++) { const x = rand()*w, y = rand()*h; for (let k = 5; k > 0; k--) { g.strokeStyle = "rgba(60,38,22,.35)"; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, k*2.4, k*1.2, 0, 0, 7); g.stroke(); } } }, true); }

// ---------- build ----------
let wSpin = [];
function buildWorld(def) {
  world.traverse(o => { if (o.isInstancedMesh) o.dispose(); });
  disposeWorld();
  rnd = 7 + TRACKS.indexOf(def)*101;
  TRACK = def; computeTrack(def); treeCols = []; keepOut = []; wPlaced = []; wSpin = []; peopleJobs = {}; tyreJobs = []; barrierJobs = []; baleJobs = []; lampMesh = null; clearPlace();
  const th = wxTheme(def.theme), lk = LOOK[def.theme], ph = PHOTO[def.theme];
  CURV = T.map((_, i) => { let k = 0, w = 0; for (let o = -10; o <= 10; o += 2) { const a = (i + o - 2 + N)%N, b = (i + o + 2 + N)%N, d = (Ls[b] - Ls[a] + LEN)%LEN; k += angDiff(T[b].a, T[a].a); w += d; } return k/w; });
  // lighting & atmosphere
  scene.fog.color.set(th.fog); scene.fog.far = th.fogFar; scene.fog.near = th.fogFar*0.08;
  hemi.color.set(th.hemi[0]); hemi.groundColor.set(th.hemi[1]); hemi.intensity = th.hemi[2]*(LOW ? 1.9 : 0.55);
  sunL.color.set(th.sun[0]); sunL.intensity = th.sun[1]; SUN_DIR.set(...th.sunDir).normalize();
  renderer.toneMappingExposure = th.exposure;
  // shared uniforms for this track; free the photo textures of the last one
  const T2 = n => "assets/tex/" + n + "_diff.webp", N2 = n => "assets/tex/" + n + "_nor.webp", want = new Set([T2(ph.ground) + "c", N2(ph.ground) + "n", T2(ph.track) + "c", N2(ph.track) + "n", T2("rock") + "c", "assets/sky/" + ph.sky + ".webpc"]);
  for (const [k, p] of photoCache) if (/^assets\/(tex|sky)\//.test(k) && !want.has(k)) { photoCache.delete(k); p.then(t => t && t.dispose()); }
  const set = (u, f, c, fb) => { WU[u].value = fb; const w = world; loadPhoto(f, c).then(t => { if (t && world === w) WU[u].value = t; }); };
  set("uG", T2(ph.ground), true, WT_GREY); set("uD", T2(ph.track), true, WT_GREY); set("uR", T2("rock"), true, WT_GREY); if (!LOW) { set("uGn", N2(ph.ground), false, WT_FLATN); set("uDn", N2(ph.track), false, WT_FLATN); }
  WU.uDist.value = DG.tex; WU.uDG.value.set(DG.pad, DG.w*DG.cell, DG.h*DG.cell, DG.cell/2); WU.uBox.value.set(WORLD.w*S, WORLD.h*S); WU.uLen.value = LEN;
  WU.uTA.value.set(lk.a); WU.uTB.value.set(lk.b); WU.uDT.value.set(lk.dirt); WU.uR1.value.set(lk.r1); WU.uR2.value.set(lk.r2); WU.uR3.value.set(lk.r3); WU.uWear.value.set(...lk.wear); WU.uScale.value.set(lk.gs, lk.ds); WU.uHazeK.value = lk.haze; WU.uHazeMax.value = lk.max; WU.uP1.value.set(lk.pipe[0]); WU.uP2.value.set(lk.pipe[1]); WU.uP3.value.set(lk.pipe[2]);
  buildSky(def, th);
  K = { matte: new Kit(), wood: new Kit(), metal: new Kit(), sign: new Kit(), cloth: new Kit(), glow: new Kit(), glass: new Kit(), rock: new Kit(), cont: new Kit(), blink: new Kit() };
  const st = signsTex(); buildSurface(buildLand()); findCorners();
  buildGantry(); buildDriverStand();
  if (PLACES[def.theme]) { PLACES[def.theme].props(); rnd = 4242 + TRACKS.indexOf(def); } else if (def.theme === "farm") buildFarmProps(); else if (def.theme === "desert") buildDesertProps(); else if (def.theme === "snow") buildSnowProps(); else buildStadium();
  buildSigns(); buildChevrons(); buildTrackside(); buildMarshals(); buildFlags(); buildPeopleAndPits(); buildFence();
  // merge the kits
  K.matte.mesh(wMat("matte", { vertexColors: true, roughness: 0.82, metalness: 0 }, { color: GRIME }));
  K.wood.mesh(wMat("wood", { vertexColors: true, map: woodTex(), roughness: 0.86, metalness: 0, side: THREE.DoubleSide }, { color: GRIME }));
  K.metal.mesh(wMat("metal", { vertexColors: true, roughness: 0.42, metalness: 0.6 }, { color: GRIME }), !LOW);
  K.sign.mesh(wMat("sign", { vertexColors: true, map: st, roughness: 0.55, metalness: 0 }, { color: "diffuseColor.rgb *= .88 + .16*texture2D(uN, vec2(vWP.x + vWP.z, vWP.y)*.05).r;" }), false);
  const cl = K.cloth.mesh(wMat("cloth", { vertexColors: true, map: st, roughness: 0.8, metalness: 0, side: THREE.DoubleSide }, { vDecl: "attribute float aW;", vMain: "{ float a = wTime*5.2 + position.x*.75 + position.z*.75 + position.y*.35; transformed += vec3(normal.x, .12, normal.z)*aW*(sin(a)*.42 + sin(a*1.73 + 1.)*.2); }", emissive: "totalEmissiveRadiance += diffuseColor.rgb*.10;" })); if (cl) for (const m of cl) m.geometry.boundingSphere.radius += 2;
  K.glow.mesh(wMat("glow", { vertexColors: true }, { basic: true }), false);
  K.glass.mesh(wMat("glass", { vertexColors: true, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.55 }, {}), false);
  K.rock.mesh(wMat("rock", { roughness: 0.92, metalness: 0 }, { color: "diffuseColor.rgb = wRock(vWP, normalize(vWN)); { float t = smoothstep(.72, .92, normalize(vWN).y); diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(uG, vWP.xz/uScale.x).rgb*uTA*1.05, t*.7); }" }));
  if (PLACES[def.theme]) finishPlace(th);
  K = {}; flushPeople(def.theme === "stadium");
  if (PLACES[def.theme]) PLACES[def.theme].nature();
  if (def.theme === "farm") buildFarm();
  if (def.theme === "desert") buildDesert();
  if (def.theme === "snow") buildSnow();
  if (def.theme === "stadium" && typeof buildStadiumNature === "function") buildStadiumNature(def);
  // falling snow
  snow = null;
  if (th.snowfall) {
    const cnt = LOW ? 700 : 1600, pos = new Float32Array(cnt*3);
    for (let i = 0; i < cnt; i++) { pos[i*3] = (Math.random()-.5)*120; pos[i*3+1] = Math.random()*50; pos[i*3+2] = (Math.random()-.5)*120; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const fl = canvasTex(32, 32, g => { const q = g.createRadialGradient(16, 16, 1, 16, 16, 15); q.addColorStop(0, "rgba(255,255,255,1)"); q.addColorStop(.5, "rgba(255,255,255,.7)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(0, 0, 32, 32); });
    snow = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, map: fl, size: 0.42, transparent: true, opacity: 0.85, depthWrite: false }));
    snow.frustumCulled = false; world.add(snow);
  }
  wxBuild();
  clearMarks();
  resize();
}
// animated things: flags, crowd, windmill, start lights. Called every frame by render.js
function updateWorld(dt) {
  WU.wTime.value = (WU.wTime.value + dt) % 3600;
  for (const [m, v] of wSpin) m.rotation.z += dt*v;
  tickPlace(dt);
  if (lampOff > 0 && (lampOff -= dt) <= 0) { lampState = 0; setLamps(); }
}
