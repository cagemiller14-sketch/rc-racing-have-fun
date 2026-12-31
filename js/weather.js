"use strict";
// Weather: any track can be raced in "clear", "rain", "snow" or "night".
// The look is mostly extra shader code added to the world's own materials when a track is built (wxMat, wxNat), so it costs almost no draw calls.
// "clear" adds nothing: its shaders are exactly the ones in world.js and nature.js.
const WXS = [{ id: "clear", name: "Clear", mu: 1 }, { id: "rain", name: "Rain", mu: 0.86 }, { id: "snow", name: "Snow", mu: 0.78 }, { id: "night", name: "Night", mu: 1 }];
let WX = "clear", STORM = false;      // STORM: heavier rain for one story chapter, darker and with more lightning. WX is "rain" then
const wxClean = id => WXS.some(w => w.id === id) ? id : "clear";                    // never trust an id from another computer
const wxMu = () => STORM ? 0.8 : WXS.find(w => w.id === WX).mu;
const trackMu = () => Math.max(0.64, (THEMES[TRACK.theme].mu || 1)*wxMu());          // grip of this track in this weather, for you, the driving help and the bots
const wxCounts = () => WX === "clear" || WX === "night";                             // rain and snow laps are no records
const wxRandom = () => { const r = Math.random(); return r < 0.55 ? "clear" : r < 0.72 ? "night" : r < 0.87 ? "rain" : "snow"; };
function setWeather(id, storm) {
  id = wxClean(id); storm = !!storm && id === "rain"; if (id === WX && storm === STORM) return; WX = id; STORM = storm;
  if (T.length) { const at0 = me.idx; buildWorld(TRACK); me.idx = at0; me.mx = null; for (const o of others.values()) o.mx = null; if (state === "menu") camPos.set(0, 0, 0); }
  renderWeatherPicker();
}
function wxTrack(k, id) {                                                            // track and weather in one go, so the world is built only once
  k = ((k % TRACKS.length) + TRACKS.length) % TRACKS.length;
  id = wxClean(id); if (TRACKS[k] === TRACK && T.length) { setWeather(id); return; }
  WX = id; STORM = false; setTrack(k); renderWeatherPicker();
}
function pickWeather(id) {
  if (channel && !solo && (isPublic || !isHost())) return;
  setWeather(id); if (channel && !solo) hello(false); updateLobby();
}

// ---------- light and air ----------
// sun: colour, strength as a part of the clear sun; sky, ground: soft light; hz, top: linear colour of the horizon and of the sky above; haze: how quickly things fade; dir: where the light comes from
const WX_LOOK = {
  rain: { sunC: 0xcfdcea, sun: 0.20, hemi: [0xc0cedc, 0x5a5e54, 1.55], exposure: 1.18, fogFar: 560, haze: 1.75, hz: [0.34, 0.39, 0.45], top: [0.105, 0.128, 0.16],
    desert: { hz: [0.44, 0.40, 0.36], top: [0.135, 0.13, 0.135] }, stadium: { hz: [0.31, 0.31, 0.41], top: [0.085, 0.09, 0.135] }, snow: { hz: [0.44, 0.50, 0.58], top: [0.15, 0.18, 0.225] } },
  snow: { sunC: 0xf0f4ff, sun: 0.38, hemi: [0xd3e0f2, 0xb9c4d6, 1.2], exposure: 0.92, fogFar: 520, haze: 2.1, hz: [0.66, 0.72, 0.80], top: [0.34, 0.39, 0.47],
    stadium: { hz: [0.56, 0.58, 0.70], top: [0.24, 0.27, 0.37] }, desert: { hz: [0.70, 0.71, 0.75], top: [0.36, 0.38, 0.44] }, snow: { hz: [0.62, 0.69, 0.79], top: [0.40, 0.46, 0.55], fogFar: 330, haze: 3.6 } },
  night: { sunC: 0xa9c2ff, sunAbs: 0.62, hemi: [0x5d7fc4, 0x1c2436, 0.62], exposure: 1.12, fogFar: 760, haze: 1.0, hz: [0.030, 0.050, 0.105], top: [0.0045, 0.0085, 0.026], dir: [-0.5, 0.66, 0.42],
    desert: { hz: [0.050, 0.046, 0.095] }, stadium: { hz: [0.075, 0.055, 0.12], hemi: [0x7f86cf, 0x2c2a35, 0.8] }, snow: { hz: [0.042, 0.072, 0.135], sunAbs: 0.7 } },
};
const wxLk = theme => { const l = WX_LOOK[WX], o = l && l[theme] ? { ...l, ...l[theme] } : l; return STORM ? { ...o, sun: 0.1, hemi: [0x93a2c4, 0x4a4c54, 1.15], exposure: 1.05, fogFar: 430, haze: 2.1, hz: o.hz.map((v, i) => v*[0.42, 0.45, 0.56][i]), top: o.top.map((v, i) => v*[0.34, 0.36, 0.46][i]) } : o; };
let wxThemeC = { key: "" };
function wxTheme(theme) {                                                            // THEMES[theme] with the light of the weather
  const b = THEMES[theme], l = wxLk(theme); if (!l) return b;
  if (wxThemeC.key !== WX + STORM + theme) wxThemeC = { key: WX + STORM + theme, th: { ...b, hemi: l.hemi, sun: [l.sunC, l.sunAbs ?? b.sun[1]*l.sun], sunDir: l.dir || b.sunDir, exposure: l.exposure, fogFar: l.fogFar, snowfall: b.snowfall && WX === "night" } };
  return wxThemeC.th;
}
const wxFxLook = L => {                                                              // dust, clods and tyre marks for fx.js
  if (WX === "rain") return { ...L, dust: [0.43, 0.48, 0.54], clod: L.clod.map(v => v*0.6), mark: [L.mark[0]*0.35, L.mark[1]*0.4, L.mark[2]*0.5, 0.5], off: [L.off[0]*0.5, L.off[1]*0.5, L.off[2]*0.5, 0.35] };
  if (WX === "snow") return { ...L, dust: [0.86, 0.91, 0.98], clod: [0.78, 0.84, 0.92], mark: [0.085, 0.075, 0.075, 0.5], off: [0.20, 0.26, 0.37, 0.45], grass: [0.84, 0.89, 0.96] };
  return L;
};

// ---------- shader parts ----------
Object.assign(WU, { uWxL: { value: WT_GREY }, uWxLP: { value: new THREE.Vector4(0, 1, 1, 1) }, uWxWarm: { value: new THREE.Color() }, uWxCool: { value: new THREE.Color() }, uWxHp: { value: new THREE.Vector4(0, -99, 0, 0) }, uWxHd: { value: new THREE.Vector4(1, 0, 0, 0) },
  uWxHz: { value: new THREE.Vector3() }, uWxTop: { value: new THREE.Vector3() }, uWxOn: { value: 0 }, uWxLens: { value: 1 } });
const WX_DECL = "uniform sampler2D uWxL; uniform vec4 uWxLP, uWxHp, uWxHd; uniform vec3 uWxWarm, uWxCool, uWxHz, uWxTop; uniform float uWxOn, uWxLens;\n";
// lamp light from one baked map (R warm lamps, A cool floodlights, GB where the light comes from) plus the two beams of your own car. No real lights needed.
const wxLit = P => `#include <lights_fragment_begin>
#if defined( RE_Direct )
if (uWxOn > .5) { vec3 wP = ${P}; vec4 wl = texture2D(uWxL, (wP.xz*10. + uWxLP.x)*uWxLP.yz);
  directLight.visible = true; directLight.direction = normalize((viewMatrix*vec4(wl.g, .9, wl.b, 0.)).xyz); directLight.color = (uWxWarm*wl.r + uWxCool*wl.a)*(1. - smoothstep(uWxLP.w*.5, uWxLP.w, wP.y));
  RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  reflectedLight.directDiffuse += directLight.color*diffuseColor.rgb*.055;
  vec3 hd = wP - uWxHp.xyz; float hf = dot(hd.xz, uWxHd.xy), hs = abs(dot(hd.xz, vec2(-uWxHd.y, uWxHd.x)));
  if (hf > 0. && hf < 62. && uWxHp.w > 0.) { float w = .55 + hf*.23, a = exp(-pow(max(0., hs - .45)/w, 2.)*1.6)*smoothstep(.1, 3.5, hf)*smoothstep(62., 22., hf)/(1. + hf*hf*.0035); a *= smoothstep(.9 + hf*.16, .2 + hf*.05, hd.y - hf*uWxHd.z);
    directLight.color = vec3(1., .93, .80)*a*uWxHp.w; directLight.direction = normalize((viewMatrix*vec4(-uWxHd.x, .42 + 2./(hf + 1.), -uWxHd.y, 0.)).xyz);
    RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); } }
#endif`;
const WX_RAIN = `
float wPud; float wxH(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.5453); }
vec2 wxRip(vec2 p) { vec2 r = vec2(0.); for (int i = 0; i < 2; i++) { vec2 q = p*(i == 0 ? .95 : .71) + float(i)*17.3, c = floor(q), f = q - c - .5; float h = wxH(c), a = wTime*1.25 + h*9., k = fract(a); f -= (vec2(wxH(c + floor(a)), wxH(c.yx + 3.1 + floor(a))) - .5)*.55; float l = length(f), e = l - k*.42; r += f/max(l, .02)*sin(e*52.)*smoothstep(.11, 0., abs(e))*(1. - k)*(1. - k); } return r; }
// what a puddle mirrors: grey sky with clouds, darker where the trees stand
vec3 wxMirror(vec3 v, vec3 n) { vec3 r = reflect(v, n); r.y = abs(r.y); float c = texture2D(uN, r.xz/(r.y + .25)*.07 + wTime*.002).r; vec3 s = mix(uWxHz*.95, uWxTop*2.2, smoothstep(.05, .6, r.y))*(.45 + 1.1*c); return mix(s*vec3(.24, .27, .26), s, smoothstep(.07, .20, r.y + (texture2D(uN, vec2(atan(r.z, r.x)*.55, .3)).g - .5)*.22)); }
`;
const WX_PUDDLE = `{ vec3 n = normalize(vWN), v = normalize(vWP - cameraPosition); vec3 w = normalize(n + vec3(gTn.x, 0., gTn.y)*(wPud > .5 ? .35 : .8));
  float fr = .025 + .975*pow(1. - clamp(dot(-v, w), 0., 1.), 5.); totalEmissiveRadiance += wxMirror(v, w)*fr*wxFilm; }`;
const WX_CAP = (k, top) => `{ float up = normalize(vWN).y, sn = smoothstep(.42, .72, up + (texture2D(uN, vWP.xz*.09 + vWP.y*.05).g - .5)*.5)*${k}; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78, .84, .93)*(.9 + .2*texture2D(uN, vWP.xz*.05).r), sn); ${top || ""} }`;
const WX_LED = `{ float on = smoothstep(.34, .22, abs(fract(vT.y/22.) - .5)), fl = smoothstep(45., 110., cd); on = mix(on, .42, fl); vec3 lc = mix(vec3(1., .74, .40), mix(vec3(1., .09, .05), vec3(1., .96, .9), sec), cor); totalEmissiveRadiance += lc*on*smoothstep(.45, .8, vT.w)*mix(.62, 1.15, cor); totalEmissiveRadiance += lc*.07*c; }`;
const WX_ADD = {
  rain: {
    paved: { color: `{ float low = n1.b*.62 + n2.b*.38; wPud = smoothstep(.56, .60, low)*smoothstep(.990, .998, normalize(vWN).y); }
        diffuseColor.rgb *= mix(.58, .40, wPud); float wxFilm = mix(.42, 1., wPud);
        #ifndef LOWQ
          gTn.xy *= 1. - .93*wPud; gTn.xy += wxRip(p)*mix(.14, .62, wPud)*smoothstep(46., 14., cd);
        #endif`,
      rough: "roughnessFactor = mix(.34, .10, wPud);", emissive: WX_PUDDLE },
    track: { color: `{ float low = n1.b*.62 + n2.b*.38 + rd*.05 - .03*step(.001, vT.w); wPud = smoothstep(.545, .585, low)*(1. - smoothstep(.93, 1., abs(lat) + (n2.r - .5)*.12))*smoothstep(.990, .998, normalize(vWN).y); }
        diffuseColor.rgb *= mix(.66, .52, gr); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(.50, .54, .60), wPud); float wxFilm = mix(.34 + .22*gr, 1., wPud);
        #ifdef LOWQ
          diffuseColor.rgb *= .80; wxFilm = mix(wxFilm*1.5, 1.4, wPud);
        #endif
        #ifndef LOWQ
          gTn.xy *= 1. - .93*wPud; gRut *= 1. - wPud; gTn.xy += wxRip(p)*mix(.12, .62, wPud)*smoothstep(46., 14., cd);
        #endif`,
      rough: "roughnessFactor = mix(mix(.50, .36, gr), .10, wPud);", emissive: WX_PUDDLE },
    land: { color: `{ float low = n1.b*.6 + n2.b*.4; wPud = smoothstep(.57, .61, low)*wear*smoothstep(.990, .998, normalize(vWN).y); }
        diffuseColor.rgb *= mix(vec3(.80, .86, .84), vec3(.62), wear); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*.5, wPud); float wxFilm = mix(.10*(1. - far), .95, wPud) + wear*.18*(1. - far);
        #ifndef LOWQ
          gTn.xy *= 1. - .92*wPud; gTn.xy += wxRip(p)*.5*wPud*smoothstep(40., 14., cd);
        #endif`,
      rough: "roughnessFactor = mix(mix(.88, .55, wear), .10, wPud);", emissive: WX_PUDDLE },
    "*": { color: "diffuseColor.rgb *= .82;", rough: "roughnessFactor = max(.10, roughnessFactor*.42);" },
  },
  snow: {
    // a snow plough has been here: dark wet road in the middle, thin snow in the lines between, banks at the edges
    paved: { color: `float wxS; { float ed = al + (n2.r - .5)*.26 + (n1.g - .5)*.16, thin = smoothstep(.50, .74, n2.g*.55 + n1.b*.45 + .08*sin(s*.02 + lat*9.))*.55;
          wxS = max(thin*(1. - .8*gRub), smoothstep(.70, .90, ed)*.95);
          vec3 sn = vec3(.74, .80, .89)*(.82 + .26*n2.r), cold = diffuseColor.rgb*vec3(.74, .78, .86) + vec3(.012, .014, .018); diffuseColor.rgb = mix(cold, sn, wxS); }
        #ifndef LOWQ
          gTn.xy *= mix(1., .55, wxS); gTn.xy += (vec2(n2.r, n2.b) - .5)*.4*wxS;
        #endif`,
      rough: "roughnessFactor = mix(.46, .80, wxS);" },
    kerb: { color: WX_CAP(".50") },
    track: { color: `float wxS; { float plough = smoothstep(.22, .80, gr*.92 + (n2.g - .5)*.55 + (n1.r - .5)*.35 + rd*.30); wxS = (1. - plough*.93)*(1. - .75*smoothstep(0., .45, vT.w)); wxS = max(wxS, smoothstep(.80, .95, abs(lat) + (n2.r - .5)*.22));
          wxS *= 1. - .45*max(smoothstep(60., 20., s), smoothstep(uLen - 640., uLen - 500., s));
          vec3 cold = diffuseColor.rgb*vec3(.60, .60, .64), sn = vec3(.74, .80, .89)*(.80 + .26*n2.r + .16*ns.g); sn *= 1. - .30*rd; cold = mix(cold, vec3(.30, .32, .37), .30*smoothstep(.35, .7, n2.b));
          diffuseColor.rgb = mix(cold, sn, wxS); }
        #ifndef LOWQ
          gTn.xy *= mix(1., .55, wxS); gTn.xy += (vec2(n2.r, n2.b) - .5)*.55*wxS;
        #endif`,
      rough: "roughnessFactor = mix(.55, .80, wxS);" },
    land: { color: `{ float rc = rk*(1. - smoothstep(.55, .9, N.y + (n2.g - .5)*.3)*.55); vec3 sn = vec3(.77, .83, .92)*(.86 + .16*n2.r + .14*n1.g); sn = mix(sn, vec3(.55, .63, .77), (1. - far)*.30*smoothstep(.5, .75, n2.b));
          float bare = wear*.22*smoothstep(.45, .7, n2.g); diffuseColor.rgb = mix(sn, diffuseColor.rgb*.75, max(rc*.8, bare));
          #if defined(K_FARM) || defined(K_STADIUM) || defined(K_DESERT)
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.10, .13, .14), smoothstep(62., 130., out_)*smoothstep(.55, .63, texture2D(uN, p*.0021 + .13).b + (n2.g - .5)*.22)*.75);
          #endif
        }
        #ifndef LOWQ
          gTn.xy *= .40; gTn.xy += (vec2(n2.g, n2.r) - .5)*.5*(1. - far); { vec2 gc = floor(p*9.); float gl = fract(sin(dot(gc, vec2(12.99, 78.23)))*43758.5); diffuseColor.rgb += step(.9965, gl)*step(.5, fract(gl*913. + dot(normalize(cameraPosition - vWP), vec3(3.1, 5.7, 4.3))*2.))*.9*smoothstep(38., 8., cd); }
        #endif`,
      rough: "roughnessFactor = .72;" },
    pipe: { color: WX_CAP(".80") }, people: { color: WX_CAP(".55") }, glass: {}, glow: {}, sign: { color: WX_CAP(".9") },
    rock: { color: WX_CAP("1.") }, "*": { color: WX_CAP(".96", "diffuseColor.rgb *= .94;") },
  },
  night: {
    pipe: { emissive: WX_LED }, sign: { emissive: "totalEmissiveRadiance += diffuseColor.rgb*.42;" }, cloth: { emissive: "totalEmissiveRadiance += diffuseColor.rgb*.10;" }, "*": {},
  },
};
// called by wMat in world.js: the material's shader parts with the weather added
function wxMat(key, o) {
  if (WX === "clear") return o;
  const a = key === "glow" ? {} : WX_ADD[WX][key] || WX_ADD[WX]["*"], j = k => (o[k] || "") + "\n" + (a[k] || "");
  return { ...o, wx: WX, fDecl: WX_DECL + (WX === "rain" ? WX_RAIN : "") + (o.fDecl || ""), color: j("color"), rough: j("rough"), emissive: j("emissive"), normal: o.normal };
}
const wxLights = (f, o) => WX === "night" && !o.basic ? f.replace("#include <lights_fragment_begin>", wxLit("vWP")) : f;
// called at the end of nature.js materials
function wxNat(s, kind) {
  if (WX === "clear") return;
  for (const k in WU) if (/^uWx/.test(k)) s.uniforms[k] = WU[k];
  let pre = "";
  const soft = TRACK.theme === "snow" ? "0.45" : "0.92";
  if (kind === "tree") pre = WX === "rain" ? "diffuseColor.rgb *= vec3(.92, 1., .98);" : WX === "snow" ? `{ float sn = smoothstep(-.05, .62, natN.y + (fract(sin(dot(floor(vQ*vec2(26., 60.)), vec2(12.9, 78.2)))*43758.5) - .5)*.5)*${soft}; diffuseColor.rgb = mix(diffuseColor.rgb*.85, vec3(.76, .82, .92), sn); }` : "";
  else if (kind === "grass") pre = WX === "rain" ? "diffuseColor.rgb *= vec3(.82, .92, .84);" : WX === "snow" ? "diffuseColor.rgb = mix(vec3(.72, .78, .87), diffuseColor.rgb*.8, smoothstep(.25, .95, vGt.x)*.55);" : "";
  else if (WX === "rain") pre = "diffuseColor.rgb *= .62;";
  if (pre) for (const m of ["physical", "lambert"]) s.fragmentShader = s.fragmentShader.replace(`#include <lights_${m}_fragment>`, pre + `\n#include <lights_${m}_fragment>`);
  if (kind === "grass" && WX === "snow") s.vertexShader = s.vertexShader.replace("float sz = uSize*", "float sz = .62*uSize*");
  if (WX !== "night") return;
  const wp = kind === "tree" ? "natW" : kind === "grass" ? "transformed" : null;
  wxWorldPos(s, wp);
}
function wxWorldPos(s, wp) {                                                         // adds a world position and the lamp light to any lit three.js shader
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWxP;").replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\n" + "__WP__");
  if (!/__WP__/.test(s.vertexShader)) s.vertexShader = s.vertexShader.replace(/\}\s*$/, "__WP__\n}");
  s.vertexShader = s.vertexShader.replace("__WP__", wp ? `vWxP = ${wp};` : "{ vec4 wq = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n wq = instanceMatrix*wq;\n#endif\n vWxP = (modelMatrix*wq).xyz; }");
  s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWxP;\n" + WX_DECL).replace("#include <lights_fragment_begin>", wxLit("vWxP"));
}

// ---------- sky ----------
const WX_SKY = { rain: `vec2 q = d.xz/(max(d.y, 0.) + .16); float a = N(q*.045 + t*.0016).r, b = N(q*.13 - t*.0024).g, k = N(q*.021 + t*.0007 + .4).b; float cl = a*.55 + b*.2 + k*.35; c = mix(hz, top, smoothstep(0., .42, d.y)); c *= mix(1., .58 + 1.0*cl, smoothstep(.0, .12, d.y)); c *= mix(1., .72, smoothstep(.55, .75, k)*smoothstep(.03, .2, d.y)); c *= 1. + flash*(.8 + 2.2*b);`,
  snow: `vec2 q = d.xz/(max(d.y, 0.) + .22); float a = N(q*.05 + t*.0022).r, b = N(q*.12 - t*.003).g; c = mix(hz, top, smoothstep(0., .6, d.y)); c *= mix(1., .82 + .36*(a*.7 + b*.3), smoothstep(0., .14, d.y));`,
  night: `float el = max(d.y, 0.); c = mix(hz, top, pow(smoothstep(0., .62, el), .55)); vec2 q = d.xz/(el + .2);
    float band = exp(-pow(dot(d, normalize(vec3(.62, .30, -.72)))*3.4, 2.)); c += vec3(.030, .034, .062)*band*pow(N(q*.09).r*1.25, 3.)*smoothstep(.02, .3, el);
    for (int i = 0; i < 2; i++) { float sc = i == 0 ? 95. : 46.; vec3 p = d*sc, f = floor(p), o = p - f - .5; float h = H3(f + float(i)*31.), th = i == 0 ? .935 - .05*band : .972; if (h > th) { vec3 j = (vec3(H3(f + 1.7), H3(f + 5.1), H3(f + 9.4)) - .5)*.6; float r = length(o - j), m = (h - th)/(1. - th); float tw = .72 + .28*sin(t*(1.5 + 3.*m) + h*400.); c += mix(vec3(1., .82, .62), vec3(.72, .84, 1.), H3(f + 3.3))*smoothstep(i == 0 ? .17 : .13, 0., r)*(i == 0 ? .35 + .9*m*m : 1.2 + 2.6*m*m)*tw*smoothstep(.01, .16, el); } }
    float cl = smoothstep(.52, .80, N(q*.035 + t*.0008).r*.7 + N(q*.11).g*.3); 
    float md = dot(d, moon), r = acos(clamp(md, -1., 1.)); vec3 mr = normalize(cross(vec3(0., 1., 0.), moon)), mu2 = cross(moon, mr); vec2 mp = vec2(dot(d, mr), dot(d, mu2))/.034;
    float disc = smoothstep(1., .955, length(mp)); float cr = N(mp*.10 + .3).r*.6 + N(mp*.27).g*.4; c = mix(c, vec3(1.55, 1.62, 1.72)*(.50 + .85*smoothstep(.28, .62, cr))*(1. - .28*dot(mp, mp)), disc);
    c += vec3(.20, .27, .46)*(exp(-r*15.)*.42 + exp(-r*4.2)*.11); c = mix(c, hz*.75 + vec3(.10, .13, .21)*exp(-r*3.), cl*.72*smoothstep(.02, .18, el)*(1. - disc*.75));` };
const wxFlash = { value: 0 }, WX_MOON = new THREE.Vector3();
function wxAces(c) {                                                                 // three.js film curve: phones mix fog in after tone mapping
  const e = renderer.toneMappingExposure/0.6, I = [[0.59719, 0.35458, 0.04823], [0.07600, 0.90834, 0.01566], [0.02840, 0.13383, 0.83777]], O = [[1.60475, -0.53108, -0.07367], [-0.10208, 1.10813, -0.00605], [-0.00327, -0.07276, 1.07602]], mul = (M, v) => M.map(r => r[0]*v[0] + r[1]*v[1] + r[2]*v[2]);
  return mul(O, mul(I, c.map(v => v*e)).map(v => (v*(v + 0.0245786) - 0.000090537)/(v*(0.983729*v + 0.4329510) + 0.238081))).map(v => Math.max(0, Math.min(1, v)));
}
function wxSky(def, th) {                                                            // replaces the photo sky; returns false for clear weather
  const l = wxLk(def.theme); if (!l) return false;
  const [hx, , hz_] = th.sunDir, hl = Math.hypot(hx, hz_) || 1, me0 = T[0].a; WX_MOON.set(Math.cos(me0 + 0.42), 0.235, Math.sin(me0 + 0.42)).normalize(); if (WX !== "night") WX_MOON.set(hx/hl, 0.4, hz_/hl).normalize();
  WU.uWxHz.value.set(...l.hz); WU.uWxTop.value.set(...l.top);
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: U.time, uN: WU.uN, hz: WU.uWxHz, top: WU.uWxTop, moon: { value: WX_MOON }, flash: wxFlash },
    vertexShader: "varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }",
    fragmentShader: `varying vec3 vD; uniform sampler2D uN; uniform vec3 hz, top, moon; uniform float t, flash;
#include <common>
#define N(p) texture2D(uN, p)
float H3(vec3 p) { p = fract(p*vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y)*p.z); }
void main() { vec3 d = normalize(vD), c; ${WX_SKY[WX]}
  gl_FragColor = vec4(max(c, 0.) + (rand(gl_FragCoord.xy) - .5)*.004*(.3 + c), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 48, 20, 0, Math.PI*2, 0, Math.PI*SKY_SPAN), mat); sky.renderOrder = -1; sky.frustumCulled = false; world.add(sky);
  const a = WT_HAZE.image.data, hf = THREE.DataUtils.toHalfFloat; for (let i = 0; i < HZ_N; i++) a.set([hf(l.hz[0]), hf(l.hz[1]), hf(l.hz[2]), hf(1)], i*4); WT_HAZE.needsUpdate = true;
  if (LOW) scene.fog.color.setRGB(...wxAces(l.hz)); else scene.fog.color.setRGB(...l.hz);
  if (!LOW) {                                                                        // reflections and soft light from a small painted sky
    const s8 = c => "rgb(" + c.map(v => Math.round(255*Math.pow(Math.min(1, v), 1/2.2))).join() + ")", gr = new THREE.Color(l.hemi[1]), g3 = [gr.r, gr.g, gr.b].map(v => v*(WX === "night" ? 0.35 : 0.6));
    const et = canvasTex(256, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, s8(l.top.map(v => v*1.3))); q.addColorStop(0.47, s8(l.hz)); q.addColorStop(0.52, s8(g3)); q.addColorStop(1, s8(g3)); g.fillStyle = q; g.fillRect(0, 0, w, h);
      if (WX === "night") { g.fillStyle = "#fff2d8"; for (let k = 0; k < 9; k++) g.fillRect(k*28 + 9, 34 + (k%2)*8, 7, 3); } else { g.globalAlpha = 0.16; for (let k = 0; k < 26; k++) { g.fillStyle = k%2 ? "#fff" : "#2c3440"; g.beginPath(); g.ellipse((k*61)%w, 6 + (k*17)%46, 26, 5, 0, 0, 7); g.fill(); } } });
    et.mapping = THREE.EquirectangularReflectionMapping; if (!pmrem) pmrem = new THREE.PMREMGenerator(renderer); const old = envRT; envRT = pmrem.fromEquirectangular(et); scene.environment = envRT.texture; et.dispose(); if (old) old.dispose();
  }
  return true;
}

// ---------- night: lamps ----------
const WX_CELL = 20, WX_PAD = 420;
let wxTex = null, wxGlow = null, wxAir = null, wxStatic = 0, wxNeedCars = false;
let calmMode = lsGet("rc_calm") === "1";
const calmMQ = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
function isCalm() { return calmMode || calmMQ.matches; }
function setCalm(on) { calmMode = !!on; lsSet("rc_calm", calmMode ? "1" : "0"); document.body.classList.toggle("calm", calmMode); }
if (calmMode) document.body.classList.add("calm");
const wxCalm = isCalm;
function wxLamps() {
  const kM = new Kit(), kG = new Kit(), warm = [], cool = [], glow = [], cones = [], stad = !!THEMES[TRACK.theme].stands, w = WORLD.w, h = WORLD.h;
  const free = (x, y, r) => !treeCols.some(o => Math.abs(o.x - x) < o.r + r && Math.abs(o.y - y) < o.r + r) && !keepOut.some(o => (o.x - x)**2 + (o.y - y)**2 < Math.min(o.r, 62)**2);
  // street lamps down the track, left and right in turn
  const n = Math.round(LEN/300);
  for (let k = 0; k < n; k++) {
    let done = false;
    for (const [ds, flip] of [[0, 1], [0, -1], [55, 1], [-55, 1], [55, -1], [-55, -1]]) { const t = atS((k + 0.5)*LEN/n + ds), sd = (k%2 ? 1 : -1)*flip;
      for (const off of [50, 78, 104]) { const p = edge(t, sd*(TW/2 + off), 0), x = p[0], y = p[2]; if (trackDist(x, y) < TW/2 + 44 || !free(x, y, 9)) continue;
        const X = x*S, Z = y*S, Y = gy(X, Z), ry = Math.atan2((t.x - x), (t.y - y)), H = 13.5; at(X, Y, Z, ry);
        box(kM, 1.5, 0.7, 1.5, 0, 0.3, 0, 0x30343b); beam(kM, [0, 0.4, 0], [0, H, 0], 0.24, 0x59616b, LOW ? 5 : 8, 0.16); beam(kM, [0, H, 0], [0, H + 1.0, 3.6], 0.15, 0x59616b, LOW ? 4 : 6); beam(kM, [0, H - 2.6, 0], [0, H + 0.5, 1.9], 0.08, 0x59616b, 4);
        box(kM, 1.6, 0.42, 3.1, 0, H + 1.1, 4.7, 0x23262c); kG.add(unitBox, mtx(0, H + 0.86, 4.7, 0, 0, 0, 1.25, 0.12, 2.6), 0xffd9a0, { gain: 9 });
        const L = _v.set(0, H + 0.8, 4.7).applyMatrix4(frameM); warm.push([L.x/S, L.z/S, 118, 2.1, 0.55]); glow.push([L.x, L.y - 0.1, L.z, 3.4, 1.0, 0.74, 0.42, 0]); cones.push([L.x, L.y, L.z, 0, 7.5, L.y, 0, 1]);
        treeCols.push({ x, y, r: 9 }); done = true; break; }
      if (done) break; }
  }
  if (!stad) {                                                                       // a few tall floodlights around the track
    const spots = []; for (let x = -60; x <= w + 60; x += 70) for (let y = -60; y <= h + 60; y += 70) { const d = trackDist(x, y); if (d > 200 && d < 460 && free(x, y, 42) && !natInCorner(x, y, 260)) spots.push([x, y, d]); }
    const used = [], max = 9; while (used.length < max) { let b = null, bs = 760; for (const s of spots) { const d = Math.min(1e4, ...used.map(u => Math.hypot(u[0] - s[0], u[1] - s[1]))) - Math.abs(s[2] - 260)*0.8; if (used.length ? d > bs : d > -1e9 && s[2] < 300) { bs = d; b = s; if (!used.length) break; } } if (!b) break; used.push(b); }
    const lampCyl = new THREE.CylinderGeometry(1.2, 1.2, 0.35, LOW ? 8 : 12);
    for (const [x, y] of used) { const q = T[nearest(x, y).i], X = x*S, Z = y*S, H = 36, ry = Math.atan2(q.x - x, q.y - y); at(X, gy(X, Z), Z, ry);
      truss(kM, [0, 0, 0], [0, H, 0], 1.7, 0.2, 0x8d959e, LOW ? 6 : 3.4); box(kM, 3.6, 1.2, 3.6, 0, 0.4, 0, 0x3a3f47); box(kM, 10.4, 6.6, 0.6, 0, H + 2, 1.1, 0x1d2026, 0, 0.34);
      for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) kG.add(lampCyl, new THREE.Matrix4().makeTranslation(0, H + 2, 1.1).multiply(new THREE.Matrix4().makeRotationX(0.34)).multiply(mtx((a - 1)*3.2, (b - 0.5)*3.0, 0.4, 0, Math.PI/2)), 0xeaf3ff, { gain: 8 });
      const L = _v.set(0, H + 2, 2).applyMatrix4(frameM); glow.push([L.x, L.y, L.z, 15, 0.62, 0.78, 1.0, 0]); cool.push([x + (q.x - x)*0.9, y + (q.y - y)*0.9, 470, 0.52, 1, x, y, H/S]); treeCols.push({ x, y, r: 20 }); }
    lampCyl.dispose();
  } else {                                                                           // the stadium is lit like a big match: huge floodlights, camera flashes, searchlights
    for (const [x, y] of [[w*0.1, h*0.1], [w*0.9, h*0.1], [w*0.5, h*0.05], [w*0.9, h*0.9], [w*0.1, h*0.9]]) cool.push([w/2 + (x - w/2)*0.55, h/2 + (y - h/2)*0.55, 900, 0.36, 1, x, y, 620]);
    for (const [x, y, r, a] of [[w + 260, h/2, 620, 0.75], [-260, h/2, 620, 0.7], [w/2, h + 260, 700, 0.75]]) cool.push([x, y, r, a, 1, w/2, h/2, 500]);
    const F = [[w*S/2, h*S + 9, w*S + 30, 0, 1], [w*S + 9, h*S/2, h*S, 1, 1], [-9, h*S/2, h*S, 1, -1]]; if (!wxCalm()) for (let k = 0; k < (LOW ? 40 : 110); k++) { const f = F[k%3], a = (hash2(k, 5) - 0.5)*f[2], r = hash2(k, 9)*32, y = 8 + r*0.55; glow.push([f[3] ? f[0] + f[4]*r : f[0] + a, y, f[3] ? f[1] + a : f[1] + r, 2.6, 0.9, 0.95, 1, 1 + hash2(k, 11)*0.99]); }
    if (!LOW) for (const [x, z, p] of [[-34, -30, 0], [w*S + 34, -30, 1.7], [w*S*0.3, -52, 3.1], [w*S*0.92, -52, 4.4]]) cones.push([x, 0, z, 1, 11, 260, p, 1.7]);
  }
  kM.mesh(wMat("metal", { vertexColors: true, roughness: 0.42, metalness: 0.6 }, { color: GRIME }), false, false); kG.mesh(wMat("glow", { vertexColors: true }, { basic: true }), false, false);
  // bake the light on the ground
  const gw = Math.ceil((w + WX_PAD*2)/WX_CELL), gh = Math.ceil((h + WX_PAD*2)/WX_CELL), acc = new Float32Array(gw*gh*4);
  const add = (ls, ch) => { for (const [x, y, R, I, , sx = x, sy = y, sh = 135] of ls) { const e = R*2.6; for (let j = Math.max(0, Math.floor((y - e + WX_PAD)/WX_CELL)); j < Math.min(gh, (y + e + WX_PAD)/WX_CELL); j++) for (let i = Math.max(0, Math.floor((x - e + WX_PAD)/WX_CELL)); i < Math.min(gw, (x + e + WX_PAD)/WX_CELL); i++) {
    const px = (i + 0.5)*WX_CELL - WX_PAD, py = (j + 0.5)*WX_CELL - WX_PAD, d = Math.hypot(px - x, py - y)/R, v = I/(1 + Math.pow(d, 3.2)*1.15)*sstep(2.6, 1.5, d); if (v <= 0) continue; const k = (j*gw + i)*4; acc[k + ch] += v; const dx = sx - px, dy = sy - py, l = Math.hypot(dx, dy, sh); acc[k + 1] += dx/l*v; acc[k + 2] += dy/l*v; } } };
  add(warm, 0); add(cool, 3);
  const b = new Uint16Array(gw*gh*4), hf = THREE.DataUtils.toHalfFloat; for (let k = 0; k < b.length; k += 4) { const s = acc[k] + acc[k + 3] || 1; b[k] = hf(acc[k]); b[k + 1] = hf(acc[k + 1]/s); b[k + 2] = hf(acc[k + 2]/s); b[k + 3] = hf(acc[k + 3]); }
  wxTex = new THREE.DataTexture(b, gw, gh, THREE.RGBAFormat, THREE.HalfFloatType); wxTex.minFilter = wxTex.magFilter = THREE.LinearFilter; wxTex.needsUpdate = true;
  WU.uWxL.value = wxTex; WU.uWxLP.value.set(WX_PAD, 1/(gw*WX_CELL), 1/(gh*WX_CELL), stad ? 70 : 40); WU.uWxWarm.value.setRGB(1.0, 0.80, 0.54); WU.uWxCool.value.setRGB(0.80, 0.90, 1.0);
  if (!LOW) wxCones(cones);
  return glow;
}
function wxCones(list) {                                                             // light you can see in the air under the lamps, and the searchlights
  if (!list.length) return;
  const c = new THREE.CylinderGeometry(1, 1, 1, 20, 1, true), g = new THREE.InstancedBufferGeometry(); g.setIndex(c.index.clone()); g.setAttribute("position", c.attributes.position.clone()); c.dispose();
  const a = new Float32Array(list.length*4), b = new Float32Array(list.length*4); list.forEach((l, i) => { a.set(l.slice(0, 4), i*4); b.set(l.slice(4), i*4); }); g.setAttribute("iA", new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute("iB", new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = list.length;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: U.time },
    vertexShader: `attribute vec4 iA, iB; uniform float t; varying float vH, vK, vS; varying vec3 vN2, vV;
void main() { float y = position.y + .5; vH = y; vS = iA.w; vK = iB.w; vec3 ax = vec3(0., -1., 0.); if (iA.w > .5) { float a = t*.22 + iB.z*2., e = .42 + .2*sin(t*.17 + iB.z); ax = normalize(vec3(sin(a)*e, 1., cos(a*.8)*e)); }
  vec3 u = normalize(cross(ax, vec3(.3, .1, 1.))), v = cross(ax, u); vec3 r = u*position.x + v*position.z; vec3 w = iA.xyz + ax*iB.y*y + r*mix(.5, iB.x, y); vN2 = r; vV = normalize(cameraPosition - w); vK *= smoothstep(4., 14., distance(cameraPosition, w)); gl_Position = projectionMatrix*viewMatrix*vec4(w, 1.); }`,
    fragmentShader: `varying float vH, vK, vS; varying vec3 vN2, vV; void main() { float e = pow(abs(dot(normalize(vN2), vV)), 1.7); float a = vS > .5 ? pow(max(0., 1. - vH), 1.6)*.075 : pow(max(0., 1. - vH), 1.3)*.060; gl_FragColor = vec4((vS > .5 ? vec3(.62, .78, 1.) : vec3(1., .78, .50))*a*e*vK, 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); m.frustumCulled = false; m.renderOrder = 4; world.add(m);
}
// soft round glows: lamps, camera flashes in the crowd and headlights. One draw call.
const WX_CARS = 20;
function wxGlows(list) {
  const n = list.length + WX_CARS, g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
  const a = new Float32Array(n*4), b = new Float32Array(n*4); list.forEach((l, i) => { a.set(l.slice(0, 4), i*4); b.set(l.slice(4), i*4); }); wxStatic = list.length;
  const A = new THREE.InstancedBufferAttribute(a, 4), B = new THREE.InstancedBufferAttribute(b, 4); A.setUsage(THREE.DynamicDrawUsage); B.setUsage(THREE.DynamicDrawUsage); g.setAttribute("iP", A); g.setAttribute("iC", B);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: U.time },
    vertexShader: `attribute vec4 iP, iC; uniform float t; varying vec2 q; varying vec3 vC; void main() { q = position.xy; vC = iC.rgb${LOW ? '*(iP.w > 2.5 ? 2.2 : .45)' : ''}; float s = iP.w${LOW ? '*(iP.w > 2.5 ? 1.25 : .7)' : ''}; if (iC.w >= 1.) { float h = fract(iC.w), a = t*(.35 + h*.5) + h*50., k = fract(a); vC *= 3.*smoothstep(.0, .008, k)*smoothstep(.045, .012, k); s *= .5 + fract(h*77.); }
  vec4 mv = viewMatrix*vec4(iP.xyz, 1.); float d = -mv.z; vC *= smoothstep(1., 5., d)*exp(-d*.0022); mv.z += min(d*.3, s*.25); s *= 1. + smoothstep(60., 260., d)*.6; if (s*dot(vC, vec3(1.)) < .001) { gl_Position = vec4(2., 2., 2., 1.); return; } mv.xy += position.xy*s; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `varying vec2 q; varying vec3 vC; void main() { float r = length(q); if (r > 1.) discard; float f = (1. - r)*(1. - r); gl_FragColor = vec4(vC*(f*f*.55 + f*.10 + exp(-r*r*90.)*1.2), 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); m.frustumCulled = false; m.renderOrder = 7; world.add(m); wxGlow = { A, B, m };
}

// ---------- rain and snow in the air ----------
// Each drop lives in a box that wraps around the camera and moves on the graphics card. The same draw call holds the splashes on the track and a few drops on the lens.
const WX_FALL = { rain: { n: [420, 1100, 2300], box: [42, 24, 42], v: [5, -44, 3] }, snow: { n: [480, 1200, 2600], box: [46, 26, 46], v: [3.2, -6.2, 1.8] }, blizzard: { n: [620, 1700, 3400], box: [44, 24, 44], v: [17, -9, 8] } };
function wxFalling() {
  const rain = WX === "rain", F = WX_FALL[rain ? "rain" : TRACK.theme === "snow" ? "blizzard" : "snow"], n = F.n[Q], lens = [0, 7, 9][Q], spl = rain ? Math.round(n*0.26) : 0, g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n*4), k = new Float32Array(n);
  for (let i = 0; i < n; i++) { a.set([Math.random(), Math.random(), Math.random(), Math.random()], i*4); k[i] = i < lens ? 2 : i < lens + spl ? 1 : 0; } g.setAttribute("aS", new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute("aK", new THREE.InstancedBufferAttribute(k, 1)); g.instanceCount = n;
  const l = wxLk(TRACK.theme), u = { t: U.time, off: { value: new THREE.Vector3() }, cam: { value: new THREE.Vector3() }, fwd: { value: new THREE.Vector3() }, box: { value: new THREE.Vector3(...F.box) }, rel: { value: new THREE.Vector3(0, -1, 0) }, px: { value: 0.002 }, asp: { value: 1 }, lens: { value: 1 }, uDist: WU.uDist, uDG: WU.uDG, tint: { value: new THREE.Vector3(...l.hz.map(v => rain ? v*1.5 + 0.12 : v*0.4 + 0.75)) }, tiny: { value: rain ? 0 : 1 } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, defines: rain ? { RAIN: 1 } : {},
    vertexShader: `attribute vec4 aS; attribute float aK; uniform float t, px, asp, lens; uniform vec3 off, cam, fwd, box, rel; uniform sampler2D uDist; uniform vec4 uDG; varying vec2 q; varying vec3 vI;
float h1(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }
void main() { q = position.xy; vI = vec3(0., aK, 0.); gl_Position = vec4(2., 2., 2., 1.);
  if (aK > 1.5) { float per = 3.5 + aS.w*4., a = t/per + aS.x*7., c = floor(a), k = a - c; vec2 o = vec2(h1(aS.xy + c), h1(aS.yz + c + 3.))*2. - 1.; o.y -= pow(k, 3.)*.22; float s = .012 + .022*aS.z*aS.z; vI.x = lens*smoothstep(0., .02, k)*smoothstep(1., .7, k)*smoothstep(.25, .75, length(o)); if (vI.x < .01) return; gl_Position = vec4(o + q*vec2(s/asp, s*(1.15 + .5*k)), -.98, 1.); vI.z = aS.w; return; }
  vec3 c0 = cam + fwd*box*.34;
#ifdef RAIN
  if (aK > .5) { float a = t*(2.2 + aS.w) + aS.z*9., c = floor(a), k = a - c; vec2 bx = vec2(34.), p = vec2(h1(aS.xy + c*.37), h1(aS.yz + c*.71))*bx; vec2 b0 = cam.xz + fwd.xz*15.; p = b0 + mod(p - b0 + bx*.5, bx) - bx*.5; float d = texture2D(uDist, (p*10. + uDG.x)/uDG.yz + uDG.w/uDG.yz).r*1000.; if (d > 175.) return;
    float s = (.05 + .24*k)*(.6 + .8*aS.x); vec4 mv = viewMatrix*vec4(p.x + q.x*s, .10, p.y + q.y*s, 1.); vI.x = (1. - k)*(1. - k)*smoothstep(1.5, 4., -mv.z)*smoothstep(32., 16., -mv.z); vI.z = k; gl_Position = projectionMatrix*mv; return; }
#endif
  vec3 p = aS.xyz*box + off;
#ifndef RAIN
  p.x += sin(t*(.7 + aS.w) + aS.y*50.)*.55; p.z += cos(t*(.6 + aS.w*.9) + aS.x*50.)*.55;
#endif
  p = mod(p - c0 + box*.5, box) - box*.5; float e = 1. - smoothstep(.36, .5, max(length(p.xz)/box.x, abs(p.y)/box.y)); vec4 mv = viewMatrix*vec4(p + c0, 1.); float d = -mv.z; if (d < .6) return;
  vec3 ax = (viewMatrix*vec4(rel, 0.)).xyz; float sp = length(ax); ax /= max(sp, .01);
#ifdef RAIN
  float w0 = ${LOW ? '.018' : '.011'} + .010*aS.w, w = max(w0, px*d*.55), len = max(sp*.0105, .1); vI.x = e*smoothstep(1., 5., d)*min(1., w0/w*1.6);
#else
  float w0 = .035 + .075*aS.w*aS.w, w = max(w0, px*d*.8), len = max(w, sp*.0062); vI.x = e*smoothstep(1.5, 6., d)*min(1., w0/w*1.3)*(w/len*.5 + .5);
#endif
  vec3 sd = normalize(cross(ax, normalize(mv.xyz))); mv.xyz += ax*q.y*len + sd*q.x*w; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 tint; varying vec2 q; varying vec3 vI; void main() { float a; vec3 c = tint; float r = length(q);
  if (vI.y > 1.5) { if (r > 1.) discard; float rim = smoothstep(.55, 1., r); c = mix(tint*1.35, tint*.25, clamp(q.y*.6 + .45, 0., 1.)); c = mix(c, tint*2.6, smoothstep(.26, .05, length(q - vec2(-.3, .42)))); a = vI.x*(.20 + .34*rim)*smoothstep(1., .86, r); }
  else if (vI.y > .5) { a = smoothstep(.34, .0, abs(r - .72))*.34*vI.x + smoothstep(.4, .0, r)*step(vI.z, .3)*.55*vI.x; c *= 1.15; }
#ifdef RAIN
  else { a = (1. - q.x*q.x)*smoothstep(-1., .3, q.y)*smoothstep(1., .6, q.y)*${LOW ? '.85' : '.46'}*vI.x; }
#else
  else { a = smoothstep(1., .25, r)*.92*vI.x; }
#endif
  if (a < .004) discard; gl_FragColor = vec4(c, a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); m.frustumCulled = false; m.renderOrder = 8; world.add(m); wxAir = { u, v: new THREE.Vector3(...F.v), last: new THREE.Vector3(), cv: new THREE.Vector3(), ok: false };
}

// ---------- build and run ----------
function wxBuild() {                                                                 // last step of buildWorld
  if (wxTex) { wxTex.dispose(); wxTex = null; WU.uWxL.value = WT_GREY; }
  wxGlow = wxAir = null; WU.uWxOn.value = WX === "night" ? 1 : 0; WU.uWxHp.value.w = 0; WU.uWxLens.value = WX === "night" ? 3.2 : WX === "clear" ? 1 : 2; wxFlash.value = 0;
  if (WX === "clear") return;
  const l = wxLk(TRACK.theme), keep = frameM; WU.uHazeK.value *= l.haze; if (WX !== "night") WU.uHazeMax.value = Math.max(WU.uHazeMax.value, 0.97);
  let glow = []; if (WX === "night") glow = wxLamps(); else wxFalling();
  wxGlows(glow); frameM = keep;
}
// cars keep their materials when the weather changes, so the lamp light is always in their shader and switched by a number
const wxDust = p => { if (WX === "night") { const a = p.amb.value; a.r += 0.42; a.g += 0.36; a.b += 0.29; } };                  // dust in the lamp light
const wxDone = new WeakSet(), wxLens = new Map();
function wxCar(m) {
  if (m.wx) return m.wx; let lens = null;
  m.g.traverse(o => {
    if (!o.isMesh) return; const rm = o.geometry.attributes.rme;
    if (rm && !lens) { const key = m.spec && m.spec.id; lens = wxLens.get(key); if (!lens) { const P = o.geometry.attributes.position, z0 = LOW ? 0.65 : 1.6; let x = -9, y = 0, z = 0, n = 0; for (let i = 0; i < P.count; i++) if (rm.getZ(i) > z0 && P.getX(i) > 1.4 && P.getY(i) > 0.55) { const w = 1; x = Math.max(x, P.getX(i)); y += P.getY(i)*w; z += Math.abs(P.getZ(i)); n++; } lens = n ? [x + 0.05, y/n, z/n] : [2.6, 1.2, 0.8]; wxLens.set(key, lens); } lens = { o, p: lens }; }
    for (const q of Array.isArray(o.material) ? o.material : [o.material]) { if (!(q.isMeshStandardMaterial || q.isMeshLambertMaterial) || wxDone.has(q)) continue; wxDone.add(q); const old = q.onBeforeCompile, key = Object.prototype.hasOwnProperty.call(q, "customProgramCacheKey") ? q.customProgramCacheKey() : old.toString();
      q.onBeforeCompile = (s, r) => { old.call(q, s, r); for (const k in WU) if (/^uWx/.test(k)) s.uniforms[k] = WU[k]; wxWorldPos(s, null); s.fragmentShader = s.fragmentShader.replace("diffuseColor.rgb*vRme.z", "diffuseColor.rgb*vRme.z*uWxLens"); }; q.customProgramCacheKey = () => "wx" + key; q.needsUpdate = true; }
  });
  return m.wx = lens || { o: m.g, p: [2.6, 1.2, 0.8] };
}
const wxP = new THREE.Vector3(), wxF = new THREE.Vector3();
let wxThunder = 6;
function wxFrame(dt) {
  let k = 0; const live = !!wxGlow, put = (m, on) => {
    const L = wxCar(m); if (!live || !on || k > WX_CARS - 2) return; L.o.updateWorldMatrix(true, false); const e = L.o.matrixWorld.elements, s = Math.hypot(e[0], e[1], e[2]) || 1; wxF.set(e[0]/s, e[1]/s, e[2]/s);
    for (const sd of [-1, 1]) { wxP.set(L.p[0], L.p[1], L.p[2]*sd).applyMatrix4(L.o.matrixWorld); const face = (wxF.x*(camera.position.x - wxP.x) + wxF.y*(camera.position.y - wxP.y) + wxF.z*(camera.position.z - wxP.z))/Math.max(1, wxP.distanceTo(camera.position)), f = sstep(-0.05, 0.6, face)*(WX === "night" ? 1.25 : 0.6), i = (wxStatic + k++)*4;
      wxGlow.A.array.set([wxP.x, wxP.y, wxP.z, WX === "night" ? 2.0 : 1.1], i); wxGlow.B.array.set([f, f*0.9, f*0.72, 0], i); }
    if (m === myMesh) { const a = WU.uWxHp.value, l = Math.hypot(wxF.x, wxF.z) || 1; wxP.set(L.p[0], L.p[1], 0).applyMatrix4(L.o.matrixWorld); a.set(wxP.x, wxP.y, wxP.z, WX === "night" ? 6.5 : 0); WU.uWxHd.value.set(wxF.x/l, wxF.z/l, Math.max(-0.2, Math.min(0.3, wxF.y/l)), 0); }
  };
  if (myMesh && myMesh.g.visible) put(myMesh, true); else WU.uWxHp.value.w = 0; for (const m of carMeshes.values()) put(m, m.g.visible);
  if (live) { for (; k < WX_CARS; k++) wxGlow.B.array.fill(0, (wxStatic + k)*4, (wxStatic + k)*4 + 4); wxGlow.A.needsUpdate = wxGlow.B.needsUpdate = true; }
  if (wxAir) { const a = wxAir, u = a.u, h = Math.max(dt, 0.001); wxP.copy(camera.position).sub(a.last).divideScalar(h); if (!a.ok || wxP.length() > 140) wxP.set(0, 0, 0); a.ok = true; a.last.copy(camera.position); a.cv.lerp(wxP, Math.min(1, dt*8));
    u.off.value.addScaledVector(a.v, dt); for (const c of ["x", "y", "z"]) u.off.value[c] %= u.box.value[c]; u.cam.value.copy(camera.position); camera.getWorldDirection(u.fwd.value); u.fwd.value.y *= 0.4; u.rel.value.copy(a.v).addScaledVector(a.cv, WX === "rain" ? -0.55 : -0.8);
    u.px.value = 2/(renderer.domElement.height*camera.projectionMatrix.elements[5]); u.asp.value = camera.aspect; u.lens.value = state === "menu" || camMode === 1 ? 0 : 1; }
  if (WX === "rain") { wxFlash.value *= Math.exp(-dt*5); if ((wxThunder -= dt) < 0) { wxThunder = STORM ? 5 + Math.random()*6 : 14 + Math.random()*22; wxFlash.value = wxCalm() ? 0 : (STORM ? 0.5 : 0.28); wxRumble(); } }
  wxSound(dt);
}

// ---------- sound ----------
let wxSnd = null, wxSndT = 0;
function wxRumble() { if (!AC || !SND || muted) return; for (const [at, v, d] of [[1.1, 0.5, 3.2], [1.9, 0.32, 3.8], [3.0, 0.2, 3.5]]) hiss(150, 55, d, v, 0.5, at, "lowpass", 0.35, SND.world); }
function wxSound(dt, inGarage) {
  if (!AC || !SND || (wxSndT += dt) < 0.1) return; const live = !inGarage && state !== "menu" && !(typeof gamePaused !== "undefined" && gamePaused); wxSndT = 0;
  if (!wxSnd) { if (WX === "clear" || inGarage) return;                                          // built the first time it is needed
    const s = wxSnd = {}, loop = (type, f, q, rate, buf) => { const n = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain(); n.buffer = buf || SND.pink; n.loop = true; n.playbackRate.value = rate; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; n.connect(b); b.connect(g); g.connect(SND.world); n.start(); return { b, g }; };
    s.hiss = loop("highpass", 2400, 0.4, 1.25); s.body = loop("bandpass", 900, 0.5, 0.9); s.drip = loop("bandpass", 3400, 0.8, 0.8, SND.gritBuf); s.wind = loop("bandpass", 420, 1.4, 0.55);
    s.lp = AC.createBiquadFilter(); s.lp.type = "lowpass"; s.lp.Q.value = 0.3; s.lp.frequency.value = 20000; SND.master.disconnect(); SND.master.connect(s.lp); s.lp.connect(AC.destination); }
  const s = wxSnd, r = !inGarage && WX === "rain" ? (live ? 1 : 0.55) : 0, sn = !inGarage && WX === "snow" ? 1 : 0, t = AC.currentTime, gust = 0.6 + 0.4*Math.sin(t*0.5)*Math.sin(t*0.21 + 2), bl = TRACK.theme === "snow" ? 1.7 : 1;
  ramp(s.hiss.g.gain, r*0.16, 0.4); ramp(s.body.g.gain, r*0.20, 0.4); ramp(s.drip.g.gain, r*0.10, 0.4); ramp(s.wind.g.gain, sn*0.30*gust*bl*(live ? 1 : 0.6) + r*0.05, 0.5); ramp(s.wind.b.frequency, 300 + 260*gust, 0.6); ramp(s.lp.frequency, sn ? 3600 : 20000, 0.3);
  if (!inGarage && WX === "night" && !document.hidden && TRACK.theme !== "stadium" && TRACK.theme !== "snow" && Math.random() < 0.09) for (let i = 0, f = 4100 + Math.random()*500; i < 4; i++) tone(f, f, 0.035, 0.008, "sine", i*0.062, SND.world);       // crickets
}

// ---------- the picker ----------
const WX_ICON = { clear: '<circle cx="12" cy="12" r="4.4"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>', rain: '<path d="M6.5 14a4 4 0 01.4-8 5.4 5.4 0 0110.2 1.2A3.5 3.5 0 0117 14z"/><path d="M8 17l-1.2 3.5M12.5 17l-1.2 3.5M17 17l-1.2 3.5"/>', snow: '<path d="M12 2.5v19M3.8 7.2l16.4 9.6M20.2 7.2L3.8 16.8M9.3 3.8L12 6.4l2.7-2.6M9.3 20.2l2.7-2.6 2.7 2.6"/>', night: '<path d="M19.5 14.6A8.3 8.3 0 119.4 4.5a6.6 6.6 0 0010.1 10.1z"/><path d="M17 3.5v4M15 5.5h4"/>' };
function renderWeatherPicker() {
  const can = !channel || solo || (isHost() && !isPublic);
  for (const box of document.querySelectorAll(".wxPick")) {
    if (!box.children.length) { box.setAttribute("role", "group"); box.setAttribute("aria-label", "Weather"); for (const w of WXS) { const b = document.createElement("button"); b.type = "button"; b.className = "wxb"; b.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + WX_ICON[w.id] + "</svg><span>" + w.name + "</span>"; b.onclick = () => pickWeather(w.id); box.appendChild(b); } }
    WXS.forEach((w, i) => { const b = box.children[i], on = w.id === WX; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); b.disabled = !can && !on; });
  }
}
