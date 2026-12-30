"use strict";
// RC Rush core: config, tracks, terrain shape, renderer, shared helpers. All js/*.js files are classic scripts sharing one global scope, loaded in order by index.html.
if (!window.THREE) { document.getElementById("loadErr").style.display = "flex"; throw new Error("three.js did not load"); }
// ---------- config ----------
const SB_URL = "https://oajikunohrbmotvmhvml.supabase.co";
const SB_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9hamlrdW5vaHJibW90dm1odm1sIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3NDcwNTMsImV4cCI6MjExMTMyMzA1M30.HdQz_CNfo9a-ji5BcXRjSNzQOxTejdLLU_AVN4x_KQA";
let LAPS = 3, roomLaps = 0; const MAX_PLAYERS = 8;       // LAPS: career events or room host may change it for one race
const COLORS = ["#e8381f","#1f6fe8","#f2c418","#1fae5a","#8a3df0","#f05aa8","#f08a1f","#f2f2f2","#0d0e10","#19d3f3","#b8ff1a","#c8102e","#f5c542","#d4dce6","#12264a","#0f8a5f","#e89cae","#4af2c8"], FIRST_COLORS = 8;      // black & exotic colors are for who picks them: new cars start with one of the first eight
const seeColor = c => c === "#0d0e10" ? "#8d95a0" : c;      // black would be invisible as a picture on the dark menus
const $ = id => document.getElementById(id);
const lsGet = k => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, String(v)); return true; } catch { return false; } };
const lsDel = k => { try { localStorage.removeItem(k); } catch {} };
const S = 0.1;      // world px -> 3D units
const G = 70;       // gravity, units/s² (true scale: 1 unit ≈ 13 cm on a 1/10 truck)
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// ---------- tracks ----------
// Each track: control points of a closed loop (world px), hand-placed jumps [sample index, type], and a look.
const TRACKS = [
  { id: "farm", name: "Outlaw RC Park", emoji: "🏁",
    ctrl: [[420,1750],[400,1000],[520,560],[900,330],[1300,420],[1420,760],[1320,1060],[1560,1260],[1960,1050],[2060,620],[2380,360],[2780,440],[2900,820],[2780,1240],[2500,1460],[2760,1780],[2560,2050],[2000,2000],[1640,1760],[1180,1900],[760,2060]],
    feat: [[22,"double"],[352,"whoops"],[492,"table"],[556,"ramp"]], theme: "farm" },
  { id: "desert", name: "Desert Canyon", emoji: "🌵",
    ctrl: [[400,1900],[400,1300],[400,700],[650,380],[1100,320],[1700,320],[2300,320],[2750,450],[2900,850],[2700,1200],[2200,1260],[1700,1260],[1300,1360],[1150,1650],[950,2000],[600,2130]],
    feat: [[16,"ramp"],[110,"ramp"],[146,"whoops"],[288,"double"],[376,"table"]], theme: "desert" },
  { id: "snow", name: "Snowy Pines", emoji: "❄️",
    ctrl: [[500,1800],[500,1100],[700,600],[1200,450],[1500,800],[1900,1000],[2400,700],[2800,800],[2850,1300],[2500,1700],[2000,1700],[1500,1750],[1000,2000]],
    feat: [[16,"table"],[158,"double"],[284,"ramp"],[314,"whoops"]], theme: "snow" },
  { id: "stadium", name: "Sunset Stadium", emoji: "🏟️",
    ctrl: [[600,1500],[600,800],[900,500],[1500,500],[2100,500],[2400,800],[2400,1100],[2000,1250],[1500,1250],[1200,1450],[1500,1700],[2100,1700],[2400,1900],[2100,2100],[1000,2100],[700,1950]],
    feat: [[76,"double"],[198,"whoops"],[306,"table"],[390,"ramp"],[415,"ramp"]], theme: "stadium" },
  { id: "beach", name: "Pirate Beach", emoji: "🏴‍☠️",
    ctrl: [[420,1720],[420,1200],[430,790],[640,480],[1100,390],[1650,385],[2250,395],[2700,520],[2920,860],[2740,1180],[2320,1270],[1900,1090],[1500,930],[1110,1040],[980,1390],[1260,1680],[1780,1710],[2280,1790],[2590,1950],[2620,2140],[2380,2270],[1850,2260],[1300,2200],[800,2170],[500,2050]],
    feat: [[11,"ramp"],[110,"double"],[151,"ramp"],[472,"ramp"],[618,"table"],[663,"ramp"]], theme: "beach" },
  { id: "city", name: "Night Construction", emoji: "🏗️",
    ctrl: [[420,1560],[420,1080],[430,700],[640,450],[1000,450],[1180,720],[1200,1020],[1430,1210],[1650,1020],[1670,690],[1880,440],[2300,430],[2560,660],[2420,920],[2130,1070],[2150,1330],[2480,1460],[2620,1740],[2340,1930],[1800,1920],[1300,1920],[800,1920],[500,1840]],
    feat: [[8,"ramp"],[552,"whoops"],[578,"ramp"],[607,"ramp"]], theme: "city" },
  // drift tracks: paved, no jumps, bends that link left-right-left
  { id: "docks", name: "Drift Docks", emoji: "⚓", kind: "drift",
    ctrl: [[420,1650],[420,1100],[440,680],[680,430],[960,470],[1090,740],[1080,1060],[1180,1310],[1400,1350],[1540,1120],[1640,760],[1880,430],[2300,360],[2640,620],[2660,1020],[2380,1270],[1980,1350],[1870,1590],[1960,1830],[2380,1840],[2640,1990],[2620,2220],[2400,2330],[1900,2300],[1300,2260],[820,2200],[500,2020]],
    feat: [], theme: "docks" },
  { id: "touge", name: "Mountain Pass", emoji: "🍁", kind: "drift",
    ctrl: [[420,1650],[420,1150],[480,700],[760,430],[1080,560],[1200,900],[1470,1060],[1720,860],[1800,520],[2120,330],[2480,430],[2580,760],[2360,1000],[2060,1150],[2060,1430],[2380,1560],[2640,1760],[2640,2010],[2400,2140],[2060,2040],[1760,1820],[1440,1700],[1180,1880],[880,2100],[540,1990]],
    feat: [], theme: "touge" },
  // paved too, but a normal race track
  { id: "airfield", name: "Old Airfield", emoji: "✈️",
    ctrl: [[450,1700],[450,1150],[640,640],[1120,400],[1620,540],[1860,940],[2180,1180],[2540,1000],[2700,620],[3010,380],[3330,620],[3340,1180],[3040,1650],[2480,1800],[1920,1690],[1450,1580],[1130,1800],[850,2110],[530,2060]],
    feat: [], theme: "airfield" },
  // RC drag strip. Real RC cars race 132 feet (1/4 mile at 1/10 size) or 66 feet; 1 foot = 13.6 here. After the finish there is room to slow down. js/drag.js stops the clock; the return lane is only for normal laps
  { id: "drag", name: "RC Drag Strip", emoji: "🚦", kind: "drag",
    ctrl: [...Array.from({ length: 11 }, (_, i) => [900 + i*560, 1200]), [6730,1040], [6730,720], ...Array.from({ length: 11 }, (_, i) => [6500 - i*590, 560]), [320,720], [320,1040], [530,1194], [740,1200]],
    feat: [], theme: "dragpark" },
  // two more street races. Neon Nights: short straights and square corners between the houses. Palm Bay: long, fast bends beside the sea.
  // New tracks go at the end: saves and online rooms remember a track by its place in this list
  { id: "neon", name: "Neon Nights", emoji: "🌃",
    ctrl: [[420,1400],[420,1050],[420,700],[560,460],[900,420],[1250,420],[1420,560],[1450,850],[1600,1010],[1900,1030],[2060,880],[2080,600],[2240,430],[2600,420],[3000,430],[3160,600],[3170,1000],[3160,1300],[3000,1450],[2650,1470],[2250,1470],[2080,1600],[2060,1800],[1900,1950],[1600,1960],[1450,1800],[1430,1550],[1300,1420],[1100,1430],[980,1580],[960,1850],[830,2070],[600,2100],[440,1960],[420,1680]],
    feat: [], theme: "neon" },
  { id: "coast", name: "Palm Bay", emoji: "🌴",
    ctrl: [[420,1480],[420,1100],[450,750],[700,440],[1200,380],[1800,370],[2400,370],[2950,400],[3280,620],[3260,960],[2950,1120],[2550,1050],[2150,900],[1700,840],[1300,900],[1120,1180],[1320,1430],[1750,1440],[2200,1400],[2650,1500],[2900,1760],[2760,2060],[2350,2130],[1900,2010],[1450,1900],[1050,2020],[700,2170],[490,2060],[420,1780]],
    feat: [], theme: "coast" },
  // six more paved street car race tracks (pure road circuits for supercars & VIP hypercars)
  { id: "monaco", name: "Harbor Grand Prix", emoji: "🏎️",
    ctrl: [[440,1520],[440,1020],[520,560],[860,370],[1400,380],[1960,420],[2540,400],[3020,520],[3220,860],[2960,1140],[2480,1080],[2140,860],[1720,920],[1520,1240],[1840,1480],[2440,1460],[2940,1640],[3020,1980],[2640,2140],[2040,2040],[1440,1960],[920,2120],[520,1960]],
    feat: [], theme: "coast" },
  { id: "tokyo", name: "Midnight Expressway", emoji: "🗼",
    ctrl: [[440,1600],[440,1080],[460,580],[760,370],[1380,360],[2100,360],[2840,380],[3240,580],[3280,980],[3080,1260],[2520,1280],[1860,1260],[1260,1220],[980,1440],[1240,1700],[1900,1740],[2660,1720],[3160,1860],[3040,2130],[2380,2160],[1620,2140],[880,2140],[500,1960]],
    feat: [], theme: "neon" },
  { id: "apex", name: "Apex Speedway", emoji: "🏆",
    ctrl: [[460,1560],[460,960],[680,500],[1220,380],[1860,390],[2500,380],[3080,500],[3300,880],[3120,1300],[2640,1360],[2200,1120],[1780,980],[1360,1140],[1300,1520],[1720,1680],[2280,1660],[2760,1820],[2640,2130],[2020,2140],[1320,2080],[740,2100],[480,1880]],
    feat: [], theme: "airfield" },
  { id: "skyline", name: "Skyline Hairpins", emoji: "🌆",
    ctrl: [[440,1620],[440,1100],[560,640],[920,400],[1340,540],[1500,900],[1820,1040],[2120,780],[2320,440],[2760,380],[3140,620],[3120,1040],[2740,1240],[2260,1280],[2020,1520],[2340,1760],[2860,1820],[2980,2100],[2540,2180],[1960,2020],[1460,1840],[1020,2040],[580,2040]],
    feat: [], theme: "touge" },
  { id: "bayfront", name: "Bayfront Boulevard", emoji: "🌉",
    ctrl: [[440,1580],[440,1040],[480,560],[840,390],[1360,400],[1580,680],[1620,1020],[1940,1160],[2320,960],[2460,560],[2840,400],[3200,620],[3220,1100],[2940,1420],[2420,1440],[1920,1440],[1640,1680],[1920,1960],[2480,1940],[2920,2060],[2760,2340],[2160,2300],[1540,2200],[960,2160],[520,1980]],
    feat: [], theme: "docks" },
  { id: "miami", name: "Sunset Strip", emoji: "🌅",
    ctrl: [[440,1500],[440,980],[500,540],[860,380],[1440,380],[2060,380],[2680,400],[3140,560],[3220,940],[2880,1160],[2340,1120],[1820,980],[1320,1040],[1080,1320],[1360,1560],[1940,1540],[2540,1540],[3020,1700],[2960,2040],[2420,2140],[1740,2060],[1120,2120],[600,2040]],
    feat: [], theme: "neon" },
  // three more dirt tracks (jumps, whoops, tabletops & wide clay/sand/stadium berms)
  { id: "mudbowl", name: "Red Clay Bowl", emoji: "🪵",
    ctrl: [[440,1640],[440,1080],[580,580],[1040,380],[1560,480],[1760,860],[2120,980],[2480,680],[2860,480],[3140,820],[2980,1260],[2520,1360],[2260,1620],[2480,1940],[2220,2200],[1680,2140],[1200,1960],[760,2100],[480,1920]],
    feat: [[12,"ramp"],[268,"table"],[476,"double"]], theme: "farm" },
  { id: "badlands", name: "Badlands Ridge", emoji: "🏜️",
    ctrl: [[440,1680],[440,1120],[520,620],[920,380],[1520,360],[2160,380],[2760,460],[3140,780],[3040,1220],[2560,1340],[2000,1200],[1400,1220],[1140,1520],[1460,1800],[2180,1760],[2780,1840],[2860,2200],[2280,2360],[1540,2240],[880,2140],[500,1960]],
    feat: [[12,"double"],[124,"table"],[296,"whoops"],[530,"ramp"]], theme: "desert" },
  { id: "bajaarena", name: "Baja Arena", emoji: "🏟️",
    ctrl: [[500,1560],[500,980],[700,520],[1240,420],[1860,420],[2460,480],[2860,780],[2760,1180],[2260,1280],[1720,1180],[1260,1340],[1460,1660],[2040,1680],[2620,1820],[2460,2120],[1820,2140],[1140,2100],[640,1960]],
    feat: [[12,"table"],[124,"double"],[246,"whoops"],[348,"ramp"]], theme: "stadium" },
  // three more drift tracks (paved, no jumps, linked sweeping hairpins & S-bends)
  { id: "neondrift", name: "Neon Drift Park", emoji: "💨", kind: "drift",
    ctrl: [[440,1600],[440,1080],[520,620],[880,420],[1240,560],[1360,940],[1660,1140],[1980,920],[2120,520],[2560,400],[2980,620],[3020,1040],[2660,1280],[2240,1400],[2220,1720],[2640,1860],[2840,2120],[2440,2280],[1900,2140],[1460,1900],[1040,2080],[600,2040]],
    feat: [], theme: "neon" },
  { id: "harbordrift", name: "Harbor Switchbacks", emoji: "🌊", kind: "drift",
    ctrl: [[440,1560],[440,1040],[560,580],[980,380],[1480,440],[1680,800],[1560,1160],[1880,1360],[2280,1140],[2460,700],[2860,500],[3180,800],[3060,1260],[2640,1460],[2440,1780],[2780,2020],[2640,2320],[2080,2260],[1480,2020],[960,2120],[480,1920]],
    feat: [], theme: "coast" },
  { id: "canyondrift", name: "Canyon Touge", emoji: "⛰️", kind: "drift",
    ctrl: [[440,1640],[440,1120],[540,640],[880,420],[1260,600],[1440,980],[1780,1080],[2060,780],[2240,420],[2680,380],[3040,660],[2960,1100],[2540,1280],[2160,1420],[2360,1740],[2800,1940],[2560,2240],[1980,2140],[1520,1860],[1120,2040],[680,2060]],
    feat: [], theme: "touge" },
  // rock crawling: slow, one lap, only for rock crawlers (js/crawl.js)
  { id: "boulder2", name: "Boulder Ridge", emoji: "🪨", kind: "crawl",
    ctrl: [[440,1100],[440,760],[560,470],[860,380],[1180,470],[1330,720],[1560,900],[1860,800],[2080,980],[2040,1290],[1740,1400],[1420,1300],[1150,1120],[880,1180],[760,1420],[540,1420]],
    feat: [], theme: "crag" },
];
// every track is this much longer than the points above (and TW below made the road wider). Lap times only count on one size: change SIZE_TAG when this changes
const BIGGER = 1.2, SIZE_TAG = "_c";
for (const t of TRACKS) t.ctrl = t.ctrl.map(([x, y]) => [Math.round(400 + (x - 400)*BIGGER), Math.round(330 + (y - 330)*BIGGER)]);
const ROAD_TRACKS = new Set(["airfield", "neon", "coast", "monaco", "tokyo", "apex", "skyline", "bayfront", "miami"]);
const trackTag = id => id + SIZE_TAG + (id === "drag" ? "3" : ROAD_TRACKS.has(id) ? "s2" : ""), bestKey = (id = TRACK.id) => "rc_best_" + trackTag(id), ghostKey = (id = TRACK.id) => "rc_ghost_" + trackTag(id);      // drag strip & paved road tracks versioned after length/speed changes
try { for (const t of TRACKS) for (const k of ["rc_best_", "rc_ghost_"]) localStorage.removeItem(k + t.id); for (const k of Object.keys(localStorage)) if (/^rc_(?:best|ghost)_.*_b\d?$/.test(k) || /^rc_ghost_(?:airfield|neon|coast|monaco|tokyo|apex|skyline|bayfront|miami)_c2?$/.test(k)) localStorage.removeItem(k); } catch {}      // times/ghosts from smaller tracks, old _b records, and pre-speed-tier road ghosts
const THEMES = {
  farm: { ground: "#557f35", gShades: ["#4b7530","#5f8c3b","#46692b","#6c9845","#53783a","#7a9a4a"], patch: "rgba(120,100,60,.10)",
    dirt: "#8d6038", dShades: ["#7f5531","#9a6b41","#71492a","#a57a4d","#866039","#5d3c22"], berm: "#77502e", bShades: ["#694526","#8a5e37","#5a3a1f","#9a6d44"], bermFleck: "rgba(80,120,50,.35)",
    sky: ["#3d7cc9","#78ade3","#c9dff0","#dfe9ef","#b9c7a6"], fog: 0xc9dff0, fogFar: 900, hemi: [0xbfdcff, 0x5f6a34, 1.0], sun: [0xffe9c6, 3.9], sunDir: [-0.55, 0.71, 0.38], exposure: 1.0, hills: 0x5f7f4a, clouds: 14, mu: 1.0 },
  desert: { ground: "#d3ab72", gShades: ["#c9a066","#dcb985","#bf955c","#e2c294","#b88d55","#d6ae78"], patch: "rgba(150,95,55,.10)",
    dirt: "#b0623a", dShades: ["#a25934","#bd6f45","#96512e","#c67a4e","#a8603a","#7e4425"], berm: "#9a5533", bShades: ["#8a4a2c","#a8603a","#7a4126","#b46b42"], bermFleck: "rgba(220,190,140,.35)",
    sky: ["#2f78cc","#86bde9","#e9d6b0","#f1dfbd","#cfa874"], fog: 0xeed7b0, fogFar: 1000, hemi: [0xb9d2f5, 0xa8683a, 0.95], sun: [0xffdca8, 4.3], sunDir: [-0.6, 0.4, 0.35], exposure: 1.0, hills: 0xa95d38, clouds: 5, mu: 0.9 },
  snow: { ground: "#e8eef3", gShades: ["#dfe7ee","#f4f7fa","#d6e0e8","#ffffff","#e4ebf1","#cfdae3"], patch: "rgba(140,160,185,.12)",
    dirt: "#6e4b2f", dShades: ["#634329","#7a5536","#573a23","#85603f","#6b482d","#4a3020"], berm: "#d6dfe7", bShades: ["#c9d4de","#e6edf3","#bfcbd6","#f2f6f9"], bermFleck: "rgba(110,75,47,.45)",
    sky: ["#6f8db0","#a9bfd4","#dfe7ee","#e9eef3","#dfe6ec"], fog: 0xdfe7ee, fogFar: 800, hemi: [0xa9c6f2, 0x9fb0c8, 1.25], sun: [0xffe6c0, 3.0], sunDir: [-0.8, 0.36, -0.35], exposure: 0.95, hills: 0xe6edf2, clouds: 0, snowfall: true, mu: 0.75 },
  stadium: { ground: "#6a4c31", gShades: ["#5e432b","#755538","#523a25","#7d5c3d","#664830","#4a3421"], patch: "rgba(40,25,12,.14)",
    dirt: "#a77a4b", dShades: ["#9a6f43","#b48756","#8c643c","#bd9261","#a07446","#7a5533"], berm: "#5e4128", bShades: ["#523822","#6b4a2e","#47301c","#76543a"], bermFleck: "rgba(30,20,10,.3)",
    sky: ["#28306f","#7a4f8f","#f08a4b","#ffb36b","#6b4a3a"], fog: 0xd8916b, fogFar: 900, hemi: [0xb9a6e0, 0x7a5a40, 1.35], sun: [0xffbd88, 3.7], sunDir: [-0.3, 0.27, -0.82], exposure: 1.08, hills: 0x4c3a4a, clouds: 6, stands: true, mu: 1.12 },
  // sea: height of the water. lamps: floodlight pools on the ground (night). paved: asphalt instead of dirt
  beach: { ground: "#d9c195", dirt: "#a97a48",
    sky: ["#2c6fc0","#79b2e4","#e2e3d6","#f3e6c8","#d9c195"], fog: 0xdfe3dc, fogFar: 1000, hemi: [0xbfdcff, 0xb79a6a, 1.0], sun: [0xffe0ae, 4.2], sunDir: [0.72, 0.60, -0.42], exposure: 1.0, sea: -0.7, mu: 0.92 },
  city: { ground: "#6d665c", dirt: "#6e4b2f",
    sky: ["#0b1330","#16264e","#3a3f5e","#5a4b4c","#3a3a44"], skyGain: 1.0, fog: 0x3a3f5e, fogFar: 800, hemi: [0x9db4ea, 0x6a5a4a, 1.75], sun: [0xe6ecff, 2.1], sunDir: [0.50, 0.84, -0.42], exposure: 1.12, lamps: true, mu: 1.05 },
  docks: { ground: "#8a8478", dirt: "#4a4a4e",
    sky: ["#3a4a86","#8a6a94","#f0a060","#ffc283","#6b5a52"], fog: 0xe0a47c, fogFar: 1000, hemi: [0xb6b0e6, 0x80685a, 1.35], sun: [0xffc48a, 3.9], sunDir: [0.80, 0.30, -0.35], exposure: 1.06, sea: -2.4, paved: true, mu: 1.0 },
  touge: { ground: "#8a6a42", dirt: "#4a4a4e",
    sky: ["#3f78bc","#8db8de","#e4e6e2","#f0e6d2","#a08a62"], fog: 0xd9dcd8, fogFar: 1000, hemi: [0xbcd6f6, 0x9a7448, 1.1], sun: [0xffe0b2, 3.9], sunDir: [-0.60, 0.44, 0.30], exposure: 1.02, paved: true, mu: 1.0 },
  airfield: { ground: "#7d8a4a", dirt: "#8c8a80",
    sky: ["#2f72c4","#7fb4e6","#dfe9ee","#eef0e6","#a8a878"], fog: 0xd6e2ea, fogFar: 1100, hemi: [0xc2ddff, 0x9a9a72, 1.0], sun: [0xfff0d2, 4.0], sunDir: [0.35, 0.56, -0.60], exposure: 1.0, paved: true, mu: 1.0 },
  dragpark: { ground: "#6f8a44", dirt: "#33343a",
    sky: ["#2f72c4","#7fb4e6","#dfe9ee","#eef0e6","#a8a878"], fog: 0xd6e2ea, fogFar: 1100, hemi: [0xc2ddff, 0x9a9a72, 1.0], sun: [0xfff0d2, 4.0], sunDir: [0.35, 0.56, -0.60], exposure: 1.0, paved: true, mu: 1.0 },
  neon: { ground: "#4a4a52", dirt: "#2e2f36",
    sky: ["#0b1330","#16264e","#3a3f5e","#5a4b4c","#3a3a44"], skyGain: 1.0, fog: 0x33355e, fogFar: 850, hemi: [0xa8a4f0, 0x5c4c70, 1.6], sun: [0xdfe2ff, 1.7], sunDir: [0.50, 0.84, -0.42], exposure: 1.12, lamps: true, paved: true, mu: 1.0 },
  coast: { ground: "#d9c195", dirt: "#5a5a5e",
    sky: ["#2c6fc0","#79b2e4","#e2e3d6","#f3e6c8","#d9c195"], fog: 0xdfe3dc, fogFar: 1050, hemi: [0xbfdcff, 0xb79a6a, 1.0], sun: [0xffe6bc, 4.2], sunDir: [0.72, 0.60, -0.42], exposure: 1.0, sea: -0.7, paved: true, mu: 1.0 },
  crag: { ground: "#8d8574", dirt: "#8a7c68",
    sky: ["#3f78bc","#8db8de","#e4e6e2","#f0e6d2","#a08a62"], fog: 0xd9dcd8, fogFar: 1100, hemi: [0xc4dafa, 0x9a8468, 1.0], sun: [0xffe4bc, 4.3], sunDir: [-0.60, 0.44, 0.30], exposure: 1.0, mu: 1.0 },
};

const PHOTO = {      // assets/tex/<name>_diff.webp + _nor.webp, assets/sky/<theme>.webp (top 54% of the sphere, sun already turned to match sunDir)
  farm:    { track: "dirt_floor",      ground: "grass",      berm: "dirt_floor",      sky: "farm" },
  desert:  { track: "red_dirt_mud_01", ground: "aerial_sand", berm: "red_dirt_mud_01", sky: "desert" },
  snow:    { track: "brown_mud_03",    ground: "snow_02",    berm: "snow_02",         sky: "snow" },
  stadium: { track: "dirt_floor",      ground: "grass",      berm: "dirt_floor",      sky: "stadium" },
  beach:   { track: "damp_sand",       ground: "aerial_beach_01", sky: "beach" },
  city:    { track: "brown_mud_03",    ground: "gravel_concrete_02", sky: "city" },
  docks:    { track: "aerial_asphalt_01", ground: "dirty_concrete", sky: "docks" },
  touge:    { track: "aerial_asphalt_01", ground: "forest_floor", sky: "touge" },
  airfield: { track: "dirty_concrete",    ground: "grass", sky: "airfield" },
  dragpark: { track: "aerial_asphalt_01", ground: "grass", sky: "airfield" },
  crag:     { track: "gravel_concrete_02", ground: "dirt_floor", groundN: "rock", sky: "touge" },
  neon:     { track: "aerial_asphalt_01", ground: "dirty_concrete", sky: "city" },
  coast:    { track: "aerial_asphalt_01", ground: "aerial_beach_01", sky: "beach" },
};
const texLoader = new THREE.TextureLoader();
const photoCache = new Map();
function loadPhoto(file, color) {
  const key = file + (color ? "c" : "n");
  if (photoCache.has(key)) return photoCache.get(key);
  const p = new Promise(res => texLoader.load(file, t => { if (color) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); res(t); }, undefined, () => res(null)));
  photoCache.set(key, p); return p;
}
// swap a material over to a photo texture (diffuse + normal) once it has downloaded
function usePhoto(mat, name, rx, ry, tint) {
  const myWorld = world;
  Promise.all([loadPhoto("assets/tex/" + name + "_diff.webp", true), LOW ? null : loadPhoto("assets/tex/" + name + "_nor.webp", false)]).then(([d, n]) => {
    if (!d || world !== myWorld) return;
    const dm = d.clone(); dm.needsUpdate = true; dm.repeat.set(rx, ry); mat.map = dm;
    let nm = null;
    if (n) { nm = n.clone(); nm.needsUpdate = true; nm.repeat.set(rx, ry); mat.normalMap = nm; mat.normalScale = new THREE.Vector2(0.9, 0.9); }
    mat.addEventListener("dispose", () => { dm.dispose(); if (nm) nm.dispose(); });
    mat.bumpMap = null; if (tint != null) mat.color.set(tint);
    mat.needsUpdate = true;
  });
}
let pmrem = null;

// live track state (rebuilt when the track changes)
let TRACK = TRACKS[0], WORLD = { w: 3200, h: 2300 };
let T = [], N = 0, Ls = new Float64Array(1), LEN = 1, FEAT = [], TS = [];
const TW = 208;
function trackPoints(CTRL) {
  const n = CTRL.length, SEG = 30, T = [];
  for (let i = 0; i < n; i++) {
    const p0 = CTRL[(i-1+n)%n], p1 = CTRL[i], p2 = CTRL[(i+1)%n], p3 = CTRL[(i+2)%n];
    for (let s = 0; s < SEG; s++) {
      const t = s/SEG, t2 = t*t, t3 = t2*t;
      const f = k => 0.5*((2*p1[k]) + (-p0[k]+p2[k])*t + (2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t2 + (-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t3);
      T.push({ x: f(0), y: f(1) });
    }
  }
  return T;
}
// a track the other way round: the same road, with the jumps turned to face you. It keeps its id, so the place around it stays the same
const backs = new Map(), trackNo = d => TRACKS.findIndex(t => t.id === d.id);
function backwards(d) {
  if (backs.has(d.id)) return backs.get(d.id);
  const P = trackPoints(d.ctrl), n = P.length, L = [0]; for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n]; L.push(L[i] + Math.hypot(q.x - p.x, q.y - p.y)); }
  const feat = d.feat.map(([i, type]) => { const end = (L[i] + FEAT_LEN[type]) % L[n]; let k = 0; while (k < n - 1 && L[k + 1] < end) k++; return [(n - k - 1) % n, type]; }).sort((x, y) => x[0] - y[0]);
  const b = { ...d, rev: true, ctrl: [d.ctrl[0], ...d.ctrl.slice(1).reverse()], feat }; backs.set(d.id, b); return b;
}
function computeTrack(def) {
  const CTRL = def.ctrl;
  T = trackPoints(CTRL); N = T.length;
  for (let i = 0; i < N; i++) { const a = T[(i-1+N)%N], b = T[(i+1)%N]; T[i].a = Math.atan2(b.y-a.y, b.x-a.x); }
  Ls = new Float64Array(N + 1);
  for (let i = 0; i < N; i++) { const a = T[i], b = T[(i+1)%N]; Ls[i+1] = Ls[i] + Math.hypot(b.x-a.x, b.y-a.y); }
  LEN = Ls[N];
  FEAT = def.feat.map(([i, type]) => ({ i, s0: Ls[i], type }));
  let mx = 0, my = 0; for (const [x, y] of CTRL) { mx = Math.max(mx, x); my = Math.max(my, y); }
  WORLD = { w: mx + 380, h: my + 380 };
  TS = [];
  const SUB = 4;
  for (let i = 0; i < N; i++) {
    const a = T[i], b = T[(i+1)%N];
    for (let k = 0; k < SUB; k++) { const f = k/SUB; TS.push({ x: a.x + (b.x-a.x)*f, y: a.y + (b.y-a.y)*f, a: a.a + angDiff(b.a, a.a)*f, s: Ls[i] + (Ls[i+1]-Ls[i])*f }); }
  }
  buildDistGrid(); Crawl.bake(def);
  TS.forEach(t => t.h = trackH(t.s));
}

function nearest(x, y, hint) {
  let best = 0, bd = Infinity;
  if (hint == null || hint < 0 || hint >= N) {
    for (let i = 0; i < N; i++) { const dx = T[i].x-x, dy = T[i].y-y, d = dx*dx+dy*dy; if (d < bd) { bd = d; best = i; } }
  } else {
    for (let k = -70; k <= 70; k++) { const i = (hint+k+N)%N; const dx = T[i].x-x, dy = T[i].y-y, d = dx*dx+dy*dy; if (d < bd) { bd = d; best = i; } }
    if (bd > (TW*2)**2) return nearest(x, y, -1);
  }
  const t = T[best], lat = Math.abs(-(x-t.x)*Math.sin(t.a) + (y-t.y)*Math.cos(t.a));
  return { i: best, d: lat, dist: Math.sqrt(bd) };
}
function sOf(x, y, idx) { const t = T[idx]; const s = Ls[idx] + (x-t.x)*Math.cos(t.a) + (y-t.y)*Math.sin(t.a); return ((s % LEN) + LEN) % LEN; }

// ---------- jumps & whoops ----------
const RAMP = { up: 150, top: 55, down: 260, H: 2.8 };
const RAMP_LEN = RAMP.up + RAMP.top + RAMP.down, WHOOP_LEN = 6*72;
function rampH(d) {
  if (d < 0 || d > RAMP_LEN) return 0;
  if (d < RAMP.up) return RAMP.H * Math.pow(d/RAMP.up, 1.6);      // kicker with a lip
  if (d < RAMP.up + RAMP.top) return RAMP.H;
  const t = (d - RAMP.up - RAMP.top)/RAMP.down; return RAMP.H * 0.5*(1 + Math.cos(Math.PI*t));
}
const TABLE = { up: 150, top: 300, down: 220, H: 2.4 }, TABLE_LEN = TABLE.up + TABLE.top + TABLE.down;
function tableH(d) {
  if (d < 0 || d > TABLE_LEN) return 0;
  if (d < TABLE.up) return TABLE.H*Math.pow(d/TABLE.up, 1.5);
  if (d < TABLE.up + TABLE.top) return TABLE.H;
  const t = (d - TABLE.up - TABLE.top)/TABLE.down; return TABLE.H*0.5*(1 + Math.cos(Math.PI*t));
}
// double: a kicker, a gap, then a landing mound. Come up short and you case it.
const DBL = { up: 140, drop: 45, gap: 210, face: 70, down: 240, H: 2.7, H2: 2.4 }, DBL_LEN = DBL.up + DBL.drop + DBL.gap + DBL.face + DBL.down;
function doubleH(d) {
  if (d < 0 || d > DBL_LEN) return 0;
  if (d < DBL.up) return DBL.H*Math.pow(d/DBL.up, 1.6);
  d -= DBL.up; if (d < DBL.drop) return DBL.H*(1 - d/DBL.drop);
  d -= DBL.drop; if (d < DBL.gap) return 0;
  d -= DBL.gap; if (d < DBL.face) return DBL.H2*Math.sin(d/DBL.face*Math.PI/2);
  d -= DBL.face; return DBL.H2*0.5*(1 + Math.cos(Math.PI*d/DBL.down));
}
function featH(type, d) { return type === "ramp" ? rampH(d) : type === "table" ? tableH(d) : type === "double" ? doubleH(d) : whoopH(d); }
function whoopH(d) { if (d < 0 || d > WHOOP_LEN) return 0; const s = Math.sin(Math.PI*d/72); return 0.55*s*s; }
const FEAT_LEN = { ramp: RAMP_LEN, table: TABLE_LEN, double: DBL_LEN, whoops: WHOOP_LEN };
function trackH(s) {
  if (Crawl.on) return Crawl.centre(s);
  let h = 0;
  for (const f of FEAT) {
    let d = s - f.s0; if (d < -LEN/2) d += LEN; if (d > LEN/2) d -= LEN;
    h += featH(f.type, d);
  }
  return h;
}
function groundAt(x, y, idx, lat) { if (Crawl.on) return Crawl.height(x, y); return lat <= TW/2 ? trackH(sOf(x, y, idx)) : terrainH(x, y); }
let rnd = 7; const rand = () => (rnd = (rnd*16807) % 2147483647) / 2147483647;

// ---------- distance to the track + terrain shape ----------
// distGrid: distance (world px) from any point to the track centre line, sampled on a coarse grid. trackDist() is fast enough to call thousands of times.
const DG = { cell: 20, pad: 800, w: 0, h: 0, a: null, tex: null };
function buildDistGrid() {
  DG.w = Math.ceil((WORLD.w + DG.pad*2)/DG.cell) + 1; DG.h = Math.ceil((WORLD.h + DG.pad*2)/DG.cell) + 1;
  const a = DG.a = new Float32Array(DG.w*DG.h), BW = 160, bins = Array.from({ length: Math.ceil(WORLD.w/BW) + 1 }, () => []); for (const p of T) bins[Math.max(0, Math.min(bins.length - 1, Math.floor(p.x/BW)))].push(p);
  for (let j = 0; j < DG.h; j++) for (let i = 0; i < DG.w; i++) {
    const x = i*DG.cell - DG.pad, y = j*DG.cell - DG.pad; let bd = Infinity;
    const c = Math.max(0, Math.min(bins.length - 1, Math.floor(x/BW)));      // look in the nearest strips first, and stop when the next strip is further away than the best point
    for (let r = 0; r < bins.length; r++) {
      const near = Math.max(0, (r - 1)*BW); if (near*near > bd) break;
      for (const q of r ? [c - r, c + r] : [c]) if (q >= 0 && q < bins.length) for (const p of bins[q]) { const dx = p.x - x, dy = p.y - y, d = dx*dx + dy*dy; if (d < bd) bd = d; }
    }
    a[j*DG.w + i] = Math.sqrt(bd);
  }
  if (DG.tex) DG.tex.dispose();
  // shader version: R = distance/1000 (world px), covers x,y from -pad to WORLD+pad. uv = (worldPos.xz/S + pad) / (cell*(w,h)) + half texel
  const b = new Uint16Array(DG.w*DG.h); for (let i = 0; i < b.length; i++) b[i] = THREE.DataUtils.toHalfFloat(a[i]/1000);
  DG.tex = new THREE.DataTexture(b, DG.w, DG.h, THREE.RedFormat, THREE.HalfFloatType); DG.tex.minFilter = DG.tex.magFilter = THREE.LinearFilter; DG.tex.needsUpdate = true;
}
function trackDist(x, y) {
  const u = Math.max(0, Math.min(DG.w - 1.001, (x + DG.pad)/DG.cell)), v = Math.max(0, Math.min(DG.h - 1.001, (y + DG.pad)/DG.cell));
  const i = u | 0, j = v | 0, fx = u - i, fy = v - j, a = DG.a, k = j*DG.w + i;
  return (a[k]*(1-fx) + a[k+1]*fx)*(1-fy) + (a[k+DG.w]*(1-fx) + a[k+DG.w+1]*fx)*fy;
}
const hash2 = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0)/4294967296; };
function vnoise(x, y) { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u*u*(3-2*u); v = v*v*(3-2*v); return (hash2(i,j)*(1-u) + hash2(i+1,j)*u)*(1-v) + (hash2(i,j+1)*(1-u) + hash2(i+1,j+1)*u)*v; }
function fbm(x, y, o = 4) { let s = 0, a = 0.5, n = 0; for (let k = 0; k < o; k++) { s += a*vnoise(x, y); n += a; a *= 0.5; x = x*2.03 + 17.1; y = y*2.03 + 9.2; } return s/n; }
const sstep = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a)/(b - a))); return x*x*(3 - 2*x); };
// height (3D units) of the land at world px (x,y). Flat beside the track, gentle infield hills, big scenery beyond the fence. The cars drive on this too.
const LAND = { farm: { hill: 3.0, far: 62, kind: "roll" }, desert: { hill: 2.6, far: 92, kind: "mesa" }, snow: { hill: 3.2, far: 185, kind: "alp" }, stadium: { hill: 0.7, far: 30, kind: "roll" },
  beach: { hill: 1.5, far: 58, kind: "shore" }, city: { hill: 0.5, far: 0, kind: "flat" },
  docks: { hill: 0, far: 0, kind: "quay" }, touge: { hill: 5, far: 120, kind: "alp" }, airfield: { hill: 0.5, far: 20, kind: "roll" }, dragpark: { hill: 0.3, far: 20, kind: "roll" },
  crag: { hill: 0, far: 175, kind: "alp" }, neon: { hill: 0, far: 0, kind: "flat" }, coast: { hill: 0.9, far: 46, kind: "shore" } };
// sea side of the beach: which y (world px) the sand starts to dip at, for every x. A bay on the left, a rocky headland on the right
const shoreAt = x => 184 - 10*Math.sin(x/310) + 900*sstep(-150, -3200, x) - 2600*sstep(WORLD.w + 250, WORLD.w + 2600, x);
function terrainH(x, y) {
  if (Crawl.on && Crawl.inside(x, y)) return Crawl.ground(x, y);
  const L = LAND[TRACK.theme], d = trackDist(x, y), seed = trackNo(TRACK)*31.7;
  let h = d < TW/2 + 90 ? 0 : sstep(TW/2 + 90, TW/2 + 480, d)*L.hill*sstep(0.28, 0.72, fbm(x/520 + seed, y/520, 3));
  const ox = Math.max(0, -x, x - WORLD.w), oy = Math.max(0, -y, y - WORLD.h);
  if (ox + oy > 0) {
    const o = Math.hypot(ox, oy)*S, X = x*S, Y = y*S;   // o = units outside the fence
    if (L.kind === "roll") { if (o > 70) h += L.far*(sstep(70, 330, o)*0.42*fbm(X/130 + seed, Y/130, 3) + sstep(230, 640, o)*(0.15 + 1.1*sstep(0.25, 0.8, fbm(X/250 + seed, Y/250, 4)))); }
    else if (L.kind === "mesa") {        // flat-topped buttes with a sloping skirt of rubble, taller further out
      if (o > 45) { const n = fbm(X/150 + seed, Y/150, 4) + sstep(260, 560, o)*0.07;
        const t = sstep(0.40, 0.50, n)*0.22 + sstep(0.505, 0.525, n)*0.43 + sstep(0.525, 0.585, n)*0.06 + sstep(0.595, 0.612, n)*0.32;
        h += sstep(45, 120, o)*L.far*(t*(0.62 + 0.75*sstep(150, 520, o)) + n*0.07); } }
    else if (L.kind === "shore") { h += L.far*sstep(0, 900, y - shoreAt(x))*(sstep(25, 90, o)*0.07*fbm(X/40, Y/40, 3) + sstep(90, 380, o)*(0.10 + 0.9*sstep(0.3, 0.8, fbm(X/170 + seed, Y/170, 4))));
      const e = sstep(26, 60, (x - WORLD.w)*S)*sstep(20, 420, y - shoreAt(x))*sstep(0.42, 0.47, fbm(X/60 + 3, Y/60, 4) + sstep(60, 260, (x - WORLD.w)*S)*0.09); h += e*(20 + 12*fbm(X/30, Y/30, 3)); }      // cliffs of the headland
    else if (L.kind === "flat") { if (L.far) h += L.far*sstep(300, 700, o)*fbm(X/200 + seed, Y/200, 4); }
    else if (o > 60) { const n = 1 - Math.abs(fbm(X/230 + seed, Y/230, 5)*2 - 1); h += L.far*(sstep(60, 300, o)*0.13*fbm(X/90, Y/90, 3) + sstep(170, 560, o)*(0.10 + 1.15*n*n*n)); }
  }
  if (Crawl.on) h += Crawl.ground(Math.max(0, Math.min(WORLD.w, x)), Math.max(0, Math.min(WORLD.h, y)))*(1 - sstep(12, 70, Math.hypot(ox, oy)*S));
  if (L.kind === "quay") h -= 9*sstep(-95, -150, y);      // the harbour basin starts behind the quay wall
  if (L.kind === "shore") { const a = shoreAt(x) - y; if (a > -300) h *= sstep(20, -300, a); if (a > 0) h -= 1.55*sstep(0, 190, a) + 9*sstep(230, 1500, a); }
  return h;
}

// ---------- tiny event bus: game events that sound, effects and UI react to ----------
// events: "count"(n) "go" "land"{impact,clean,airT} "crash" "bump"{power} "boost"{level} "charge"{level} "lap"{time,best,delta,left} "finish" "reset" "ui"
const bus = new Map();
function on(ev, fn) { if (!bus.has(ev)) bus.set(ev, []); bus.get(ev).push(fn); }
function emit(ev, data) { for (const f of bus.get(ev) || []) { try { f(data || {}); } catch (e) { console.error(e); } } }
let treeCols = [];          // solid things beside the track, filled by nature.js/world.js: {x, y, r} in world px. Cleared by buildWorld.


// ---------- renderer & scene ----------
const isTouch = matchMedia("(pointer: coarse)").matches || ("ontouchstart" in window && !matchMedia("(hover: hover)").matches);   // a Chromebook with a touch screen still counts as a laptop
if (isTouch) document.body.classList.add("touch");
const cv = $("c");
// graphics level: 0 = phone, 1 = Chromebook / integrated graphics, 2 = strong computer. The player can override it in the menu.
const Q = (() => {
  const p = new URLSearchParams(location.search).get("q") ?? lsGet("rc_quality");
  if (p === "0" || p === "1" || p === "2") return +p;
  if (isTouch) return 0;
  try {
    const gl = document.createElement("canvas").getContext("webgl2"); if (!gl) return 0;
    const ext = gl.getExtension("WEBGL_debug_renderer_info"), n = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "";
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    if (/swiftshader|llvmpipe|basic render/i.test(n)) return 0;
    if (/nvidia|geforce|rtx|radeon (rx|pro)|apple m\d|arc\W/i.test(n)) return 2;
  } catch {}
  return 1;
})();
const LOW = Q === 0;
function setQuality(v) { if (v === "auto") lsDel("rc_quality"); else lsSet("rc_quality", String(v)); location.reload(); }   // v: "auto" | 0 | 1 | 2
const U = { time: { value: 0 }, wind: { value: 1 } };       // shared shader uniforms (render.js advances time)
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: !LOW, powerPreference: "high-performance" }); }
catch (e) { const el = $("loadErr"); if (el) { el.textContent = "WebGL is not available on this device or browser."; el.style.display = "flex"; } throw e; }
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, LOW ? 1.4 : 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xc9dff0, 140, 560);
const camera = new THREE.PerspectiveCamera(60, 1, 0.3, 1600);
const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x6b5233, 1.15); scene.add(hemi);
const sunL = new THREE.DirectionalLight(0xffe8c4, 3.4);
sunL.castShadow = true;
sunL.shadow.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048);
Object.assign(sunL.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 10, far: 340 });
sunL.shadow.bias = -0.0006; sunL.shadow.normalBias = 0.04;
scene.add(sunL, sunL.target);
const SUN_DIR = new THREE.Vector3(-0.55, 0.75, 0.38).normalize();

function canvasTex(w, h, paint, repeat) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; paint(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}
const nrm = a => [-Math.sin(a), Math.cos(a)];
const edge = (t, d, h) => { const n = nrm(t.a); return [t.x + n[0]*d, h, t.y + n[1]*d]; };

// everything that belongs to one track lives in `world` so it can be swapped
let world = new THREE.Group(); scene.add(world);
let sky = null, snow = null;
function disposeWorld() {
  const texSlots = ["map", "normalMap", "bumpMap", "roughnessMap", "metalnessMap", "alphaMap", "emissiveMap", "aoMap"];
  world.traverse(o => {
    if (o.isInstancedMesh && typeof o.dispose === "function") o.dispose();
    if (o.geometry && !o.geometry.userData?.shared) o.geometry.dispose();
    if (o.customDepthMaterial && !o.customDepthMaterial.userData?.shared) o.customDepthMaterial.dispose();
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) {
      if (m.userData?.shared) continue;
      for (const s of texSlots) if (m[s] && !m[s].userData?.shared) m[s].dispose();
      m.dispose();
    }
  });
  sky = snow = null;
  scene.remove(world); world = new THREE.Group(); scene.add(world);
}

function ribbon(edgeA, edgeB, mat, vScale, shadows) {
  const M = TS.length, pos = [], uv = [], idx = [];
  for (let i = 0; i <= M; i++) {
    const t = TS[i%M], L = i === M ? LEN : t.s;
    const a = edgeA(t), b = edgeB(t);
    pos.push(a[0]*S, a[1], a[2]*S, b[0]*S, b[1], b[2]*S); uv.push(0, L/vScale, 1, L/vScale);
    if (i < M) { const k = i*2; idx.push(k, k+2, k+1, k+1, k+2, k+3); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = !!shadows; world.add(m); return m;
}
function farFromTrack(x, y, min) { const n = nearest(x, y); return n.d > min && n.dist > min; }
const dummy = new THREE.Object3D();
const col = new THREE.Color();
function inst(geo, mat, count, shadow) { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, count)); m.castShadow = !!shadow; world.add(m); return m; }
function setInst(m, i, x, y, z, ry, sx, sy, sz) { dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.scale.set(sx, sy ?? sx, sz ?? sx); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }
