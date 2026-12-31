"use strict";
// Car models (sculpted in code, cached and shared) and how they are posed.
// Local car space: +x forward, +y up, +z the car's right side. Tyres touch y = 0.
const CARS = [
  { id: "sct", name: "Short Course", emoji: "🛻", desc: "All-rounder", wrF: 0.78, wrR: 0.78, twF: 0.66, twR: 0.66, wx: [1.45, -1.4], wz: [1.08, 1.12], drop: 0.24, labelY: 3.7, phys: {} },
  { id: "buggy", name: "Buggy", emoji: "🏎️", desc: "Light & nimble", wrF: 0.6, wrR: 0.74, twF: 0.42, twR: 0.7, wx: [1.55, -1.45], wz: [1.12, 1.15], shockH: 0.68, labelY: 3.1, phys: { mu: 1.08, drive: 1600, vMax: 790, I: 180, h: 4 } },
  { id: "truggy", name: "Truggy", emoji: "🚙", desc: "Big & stable", wrF: 0.92, wrR: 0.92, twF: 0.74, twR: 0.74, wx: [1.75, -1.75], wz: [1.32, 1.32], shockH: 0.78, labelY: 3.6, phys: { mu: 1.02, drive: 1550, vMax: 770, I: 240, h: 5.5, a: 18, b: 16 } },
  { id: "monster", name: "Monster Truck", emoji: "🚚", desc: "Huge wheels, tips in turns", wrF: 1.3, wrR: 1.3, twF: 1.0, twR: 1.0, wx: [1.55, -1.55], wz: [1.45, 1.45], chassisY: 1.4, shockH: 1.25, rearSteer: 0.6, visSteer: 0.4, drop: 0.24, labelY: 4.8, phys: { mu: 0.98, drive: 1350, vMax: 640, I: 240, h: 6, a: 15, b: 17, rearSteer: 0.6 } },
  { id: "rally", name: "Rally Car", emoji: "🚗", desc: "Fast & grippy, hates grass", wrF: 0.58, wrR: 0.58, twF: 0.5, twR: 0.5, wx: [1.4, -1.35], wz: [0.98, 0.98], shockH: 0.62, visSteer: 0.42, drop: 0.2, labelY: 3.3, phys: { mu: 1.0, muOff: 0.55, drive: 1500, vMax: 820, I: 200, h: 4 } },
  { id: "stadium", name: "Stadium Truck", emoji: "🏁", desc: "Wide & planted", wrF: 0.8, wrR: 0.8, twF: 0.78, twR: 0.78, wx: [1.5, -1.5], wz: [1.25, 1.25], shockH: 0.76, labelY: 3.4, phys: { mu: 1.03, drive: 1500, vMax: 770, I: 200, h: 5 } },
  { id: "layerup", buy: 1, name: "layerupprints.com", emoji: "🏎️", desc: "Obsidian, cyan & coral open-wheel racer", fixedColor: true, wrF: 0.64, wrR: 0.68, twF: 0.46, twR: 0.66, trF: "slick", trR: "slick", wx: [1.95, -1.6], wz: [1.2, 1.14], shockH: 0.2, shockZ: 0.22, armZ: 0.2, visSteer: 0.4, drop: 0.15, labelY: 3.1, phys: { mu: 1.14, muOff: 0.54, drive: 1800, vMax: 865, I: 174, h: 3.1 } },
  { id: "supra", name: "LayerUp Soprano", emoji: "🏎️", desc: "Open-top 90s street racer in obsidian, cyan & coral", kind: "drift", fixedColor: true, wrF: 0.6, wrR: 0.63, twF: 0.48, twR: 0.64, trF: "slick", trR: "slick", lp: 1, wx: [1.72, -1.5], wz: [1.14, 1.1], shockH: 0.38, visSteer: 0.72, drop: 0.12, labelY: 3.3, phys: { mu: 1.02, muOff: 0.6, drive: 1840, vMax: 845, I: 180, h: 3.3 } },
  { id: "jesko", buy: 1, name: "LayerUp Jexo", emoji: "⚡", desc: "Obsidian, cyan & coral teardrop hypercar", fixedColor: true, wrF: 0.6, wrR: 0.67, twF: 0.52, twR: 0.78, trF: "road", trR: "road", lp: 1, wx: [1.72, -1.52], wz: [1.12, 1.08], shockH: 0.2, shockZ: 0.42, visSteer: 0.55, drop: 0.13, labelY: 3.4, phys: { mu: 1.09, muOff: 0.58, drive: 1900, vMax: 880, I: 184, h: 3.1 } },
  { id: "chiron", buy: 1, name: "LayerUp Charon", emoji: "💎", desc: "Big 16-cylinder hypercar in obsidian, cyan & coral", fixedColor: true, wrF: 0.61, wrR: 0.67, twF: 0.52, twR: 0.76, trF: "road", trR: "road", lp: 1, wx: [1.7, -1.52], wz: [1.12, 1.1], shockH: 0.2, shockZ: 0.42, visSteer: 0.45, drop: 0.12, labelY: 3.3, phys: { mu: 1.1, muOff: 0.58, drive: 1900, vMax: 880, I: 186, h: 3.1 } },
  { id: "apollo", buy: 1, name: "Apogee Platinum", emoji: "💎", desc: "VIP diamond-platinum track hypercar with glowing cyan aero & shark-fin", fixedColor: true, wrF: 0.6, wrR: 0.68, twF: 0.54, twR: 0.8, trF: "road", trR: "road", lp: 1, wx: [1.76, -1.56], wz: [1.14, 1.12], shockH: 0.14, shockZ: 0.7, slots: { servo: [1.1, 0.44, 0], brakes: [0.85, 0.48, 0.22] }, visSteer: 0.55, drop: 0.12, labelY: 3.2, phys: { mu: 1.16, muOff: 0.6, drive: 2040, vMax: 915, I: 180, h: 3.0 } },
  { id: "spyker", buy: 1, name: "Striker Platinum", emoji: "✈️", desc: "VIP champagne-titanium aviation exotic with glowing amber jet turbines", fixedColor: true, wrF: 0.57, wrR: 0.65, twF: 0.52, twR: 0.76, trF: "road", trR: "road", lp: 1, wx: [1.76, -1.52], wz: [1.12, 1.1], shockH: 0.16, shockZ: 0.68, slots: { servo: [1.1, 0.44, 0], brakes: [0.85, 0.48, 0.22] }, visSteer: 0.52, drop: 0.12, labelY: 3.2, phys: { mu: 1.15, muOff: 0.6, drive: 2010, vMax: 905, I: 182, h: 3.0 } },
  { id: "p918", buy: 1, name: "819 Platinum", emoji: "⚡", desc: "VIP open-top platinum hybrid roadster with top-exit pipes & Acid-Lime aero", fixedColor: true, wrF: 0.57, wrR: 0.66, twF: 0.52, twR: 0.78, trF: "road", trR: "road", lp: 1, wx: [1.76, -1.52], wz: [1.14, 1.12], shockH: 0.14, shockZ: 0.7, slots: { servo: [1.1, 0.44, 0], brakes: [0.85, 0.48, 0.22] }, visSteer: 0.54, drop: 0.12, labelY: 3.2, phys: { mu: 1.155, muOff: 0.6, drive: 2025, vMax: 910, I: 181, h: 3.0 } },
  { id: "tuatara", buy: 1, name: "Tarantula Platinum", emoji: "🚀", desc: "VIP pearl-platinum 300mph speed king with twin jet fins & crimson rims", fixedColor: true, wrF: 0.57, wrR: 0.66, twF: 0.52, twR: 0.8, trF: "road", trR: "road", lp: 1, wx: [1.78, -1.56], wz: [1.14, 1.12], shockH: 0.14, shockZ: 0.7, slots: { servo: [1.1, 0.44, 0], brakes: [0.85, 0.48, 0.22] }, visSteer: 0.52, drop: 0.12, labelY: 3.2, phys: { mu: 1.15, muOff: 0.6, drive: 2060, vMax: 925, I: 180, h: 3.0 } },
  { id: "daytona", buy: 1, name: "Daystar V12", emoji: "🔥", desc: "VIP open-top racing-red V12 targa with blue seats & straked aero", fixedColor: true, wrF: 0.57, wrR: 0.66, twF: 0.54, twR: 0.78, trF: "road", trR: "road", lp: 1, wx: [1.76, -1.54], wz: [1.14, 1.12], shockH: 0.14, shockZ: 0.7, slots: { servo: [1.1, 0.44, 0], brakes: [0.85, 0.48, 0.22] }, visSteer: 0.56, drop: 0.12, labelY: 3.2, phys: { mu: 1.16, muOff: 0.6, drive: 2030, vMax: 912, I: 179, h: 3.0 } },
  { id: "thunder", buy: 1, name: "Thunder McCallister", emoji: "⚡", desc: "VIP #95 crimson lightning stock-car legend — boom, gone!", fixedColor: true, wrF: 0.59, wrR: 0.63, twF: 0.54, twR: 0.72, trF: "road", trR: "road", lp: 1, wx: [1.72, -1.5], wz: [1.14, 1.12], shockH: 0.22, shockZ: 0.58, slots: { servo: [1.1, 0.44, 0], brakes: [0.85, 0.48, 0.22] }, visSteer: 0.58, drop: 0.12, labelY: 3.4, phys: { mu: 1.165, muOff: 0.66, drive: 2035, vMax: 908, I: 178, h: 3.2 } },
  { id: "gt3rs", buy: 1, name: "RT3 Sport", emoji: "🏁", desc: "VIP motorsport track weapon with swan-neck DRS wing & crimson rims", fixedColor: true, wrF: 0.57, wrR: 0.66, twF: 0.54, twR: 0.78, trF: "road", trR: "road", lp: 1, wx: [1.78, -1.5], wz: [1.14, 1.12], shockH: 0.16, shockZ: 0.66, slots: { servo: [1.1, 0.44, 0], brakes: [0.85, 0.48, 0.22] }, visSteer: 0.58, drop: 0.12, labelY: 3.3, phys: { mu: 1.175, muOff: 0.6, drive: 2045, vMax: 914, I: 176, h: 3.0 } },
  // the unlock garage. trF / trR: tyre type (default blocky dirt tyre), lp: low-profile rubber, armZ / shockZ: where arms and shocks meet the chassis
  { id: "baja", tier: 2, name: "Baja Crusher", emoji: "🏜️", desc: "Desert truck that eats bumps", wrF: 0.9, wrR: 0.9, twF: 0.62, twR: 0.62, wx: [1.6, -1.65], wz: [1.22, 1.22], chassisY: 0.82, shockH: 0.92, visSteer: 0.42, drop: 0.26, labelY: 4.0, phys: { mu: 1.04, muOff: 0.82, drive: 1560, vMax: 800, I: 230, h: 5.2 } },
  { id: "rail", tier: 2, name: "Dune Rail", emoji: "🏖️", desc: "Paddle tyres, king of the dunes", wrF: 0.68, wrR: 0.95, twF: 0.34, twR: 0.84, trF: "rib", trR: "paddle", wx: [1.95, -1.35], wz: [1.24, 1.24], chassisY: 0.72, shockH: 0.42, labelY: 3.7, phys: { mu: 1.08, muOff: 0.85, drive: 1700, vMax: 805, I: 178, h: 4 } },
  { id: "muscle", tier: 2, name: "Street Muscle", emoji: "💪", desc: "Loud, fast and heavy on the gas", wrF: 0.66, wrR: 0.75, twF: 0.48, twR: 0.8, trF: "road", trR: "road", wx: [1.6, -1.5], wz: [1.04, 0.97], shockH: 0.5, visSteer: 0.42, drop: 0.16, labelY: 3.4, phys: { mu: 1.0, muOff: 0.6, drive: 1750, vMax: 835, I: 210, h: 4.3 } },
  { id: "hyper", tier: 2, name: "Hyper GT", emoji: "🚀", desc: "Low, wide and seriously quick", wrF: 0.6, wrR: 0.66, twF: 0.5, twR: 0.7, trF: "road", trR: "road", lp: 1, wx: [1.68, -1.5], wz: [1.1, 1.06], shockH: 0.2, shockZ: 0.42, visSteer: 0.34, drop: 0.13, labelY: 3.2, phys: { mu: 1.08, muOff: 0.56, drive: 1720, vMax: 850, I: 190, h: 3.5 } },
  { id: "formula", tier: 2, name: "Open Wheel", emoji: "🏁", desc: "Pure race car, glued to the track", wrF: 0.64, wrR: 0.68, twF: 0.46, twR: 0.66, trF: "slick", trR: "slick", wx: [1.95, -1.6], wz: [1.2, 1.14], shockH: 0.2, shockZ: 0.22, armZ: 0.2, visSteer: 0.4, drop: 0.15, labelY: 3.1, phys: { mu: 1.13, muOff: 0.52, drive: 1760, vMax: 860, I: 176, h: 3.1 } },
  { id: "volt", tier: 2, name: "Jolt X", emoji: "⚡", desc: "Electric racer from the future", wrF: 0.62, wrR: 0.62, twF: 0.5, twR: 0.58, trF: "road", trR: "road", lp: 1, wx: [1.7, -1.6], wz: [1.08, 0.99], shockH: 0.2, shockZ: 0.42, visSteer: 0.34, drop: 0.12, labelY: 3.1, phys: { mu: 1.12, muOff: 0.62, drive: 1820, vMax: 870, I: 182, h: 3.3 } },
  { id: "night", tier: 2, name: "Night Racer 24", emoji: "🌙", desc: "Long, low and built to race all night", wrF: 0.58, wrR: 0.64, twF: 0.52, twR: 0.72, trF: "road", trR: "road", lp: 1, wx: [1.78, -1.62], wz: [1.14, 1.1], shockH: 0.38, visSteer: 0.4, drop: 0.1, labelY: 3.4, phys: { mu: 1.12, muOff: 0.56, drive: 1780, vMax: 872, I: 188, h: 3.4 } },
  // drift show cars and trucks: low-profile road tyres and lots of front steering angle
  { id: "slide", tier: 3, kind: "drift", name: "Slide Coupe", emoji: "🌀", desc: "Boxy, light and always sideways", wrF: 0.58, wrR: 0.61, twF: 0.44, twR: 0.62, trF: "slick", trR: "slick", lp: 1, wx: [1.62, -1.5], wz: [1.1, 1.04], shockH: 0.42, visSteer: 0.75, drop: 0.12, labelY: 3.3, phys: { mu: 0.98, muOff: 0.6, drive: 1700, vMax: 790, I: 185, h: 3.6 } },
  { id: "burnout", tier: 3, kind: "drift", name: "Burnout", emoji: "🔥", desc: "Giant blown engine, tiny roof", wrF: 0.6, wrR: 0.78, twF: 0.4, twR: 0.88, trF: "slick", trR: "slick", lp: 1, wx: [1.72, -1.45], wz: [1.08, 0.98], shockH: 0.32, visSteer: 0.75, drop: 0.13, labelY: 3.4, phys: { mu: 0.97, muOff: 0.6, drive: 1800, vMax: 800, I: 200, h: 4 } },
  { id: "hauler", tier: 3, kind: "drift", name: "Smoke Hauler", emoji: "💨", desc: "Slammed truck, engine in the bed", wrF: 0.6, wrR: 0.8, twF: 0.42, twR: 0.86, trF: "slick", trR: "slick", lp: 1, wx: [1.72, -1.6], wz: [1.1, 1.14], shockH: 0.26, visSteer: 0.75, drop: 0.13, labelY: 3.5, phys: { mu: 0.98, muOff: 0.62, drive: 1780, vMax: 790, I: 210, h: 4.2 } },
  { id: "wagon", tier: 3, kind: "drift", name: "Sideways Wagon", emoji: "🧳", desc: "Family car gone wild", wrF: 0.58, wrR: 0.6, twF: 0.44, twR: 0.6, trF: "slick", trR: "slick", lp: 1, wx: [1.66, -1.58], wz: [1.1, 1.06], shockH: 0.42, visSteer: 0.75, drop: 0.12, labelY: 3.5, phys: { mu: 0.99, muOff: 0.6, drive: 1690, vMax: 785, I: 205, h: 4 } },
  { id: "slayer", tier: 3, kind: "drift", name: "Tire Slayer", emoji: "👹", desc: "All-wheel-drive smoke monster", wrF: 0.66, wrR: 0.7, twF: 0.56, twR: 0.76, trF: "slick", trR: "slick", lp: 1, wx: [1.7, -1.55], wz: [1.2, 1.16], shockH: 0.36, visSteer: 0.72, drop: 0.13, labelY: 3.8, phys: { mu: 1.02, muOff: 0.62, drive: 1900, vMax: 820, I: 180, h: 3.4 } },
  { id: "roadster", tier: 3, kind: "drift", name: "Slip Roadster", emoji: "🌬️", desc: "Tiny, open-top and super quick to turn", wrF: 0.55, wrR: 0.58, twF: 0.42, twR: 0.58, trF: "slick", trR: "slick", lp: 1, wx: [1.45, -1.35], wz: [1.02, 0.98], shockH: 0.4, visSteer: 0.75, drop: 0.12, labelY: 3.1, phys: { mu: 0.99, muOff: 0.6, drive: 1680, vMax: 785, I: 170, h: 3.3 } },
  { id: "bigrig", tier: 3, kind: "drift", name: "Big Rig Slider", emoji: "🚛", desc: "A whole race truck, sideways", wrF: 0.74, wrR: 0.92, twF: 0.5, twR: 1.0, trF: "slick", trR: "slick", wx: [1.72, -1.7], wz: [1.16, 1.12], chassisY: 0.74, shockH: 0.1, visSteer: 0.68, drop: 0.14, labelY: 4.6, phys: { mu: 0.95, muOff: 0.6, drive: 1850, vMax: 760, I: 260, h: 5.2 } },
  { id: "ratrod", tier: 3, kind: "drift", name: "Rat Rod Truck", emoji: "🐀", desc: "Chopped, loud and all engine", wrF: 0.66, wrR: 0.86, twF: 0.34, twR: 0.92, trF: "slick", trR: "slick", wx: [2.0, -1.5], wz: [1.06, 1.1], chassisY: 0.6, shockH: 0.2, shockZ: 0.34, armZ: 0.26, visSteer: 0.75, labelY: 3.4, phys: { mu: 0.97, muOff: 0.6, drive: 1790, vMax: 790, I: 195, h: 4 } },
  { id: "midnight", tier: 3, kind: "drift", name: "Midnight 34", emoji: "🌃", desc: "Square, tuned and made to go sideways", wrF: 0.6, wrR: 0.62, twF: 0.5, twR: 0.64, trF: "slick", trR: "slick", lp: 1, wx: [1.64, -1.5], wz: [1.12, 1.1], shockH: 0.42, visSteer: 0.75, drop: 0.12, labelY: 3.4, phys: { mu: 1.0, muOff: 0.6, drive: 1770, vMax: 815, I: 184, h: 3.5 } },
  { id: "viking", tier: 3, name: "Viking One", emoji: "⚡", desc: "A rocket with a giant wing", wrF: 0.6, wrR: 0.67, twF: 0.52, twR: 0.78, trF: "slick", trR: "slick", lp: 1, wx: [1.72, -1.52], wz: [1.12, 1.08], shockH: 0.2, shockZ: 0.42, visSteer: 0.6, drop: 0.13, labelY: 3.4, phys: { mu: 1.02, muOff: 0.58, drive: 1860, vMax: 860, I: 188, h: 3.2 } },
  { id: "turbo", tier: 3, kind: "drift", name: "Turbo 94", emoji: "🏁", desc: "Smooth 90s shape, big turbo, tall hoop wing", wrF: 0.6, wrR: 0.63, twF: 0.48, twR: 0.64, trF: "slick", trR: "slick", lp: 1, wx: [1.72, -1.5], wz: [1.14, 1.1], shockH: 0.38, visSteer: 0.7, drop: 0.12, labelY: 3.4, phys: { mu: 1.01, muOff: 0.59, drive: 1810, vMax: 830, I: 184, h: 3.4 } },
  { id: "copper", tier: 3, kind: "drift", name: "Copper", emoji: "💪", desc: "Heavy muscle car with side pipes", wrF: 0.64, wrR: 0.7, twF: 0.5, twR: 0.76, trF: "slick", trR: "slick", lp: 1, wx: [1.86, -1.6], wz: [1.14, 1.08], shockH: 0.38, visSteer: 0.7, drop: 0.1, labelY: 3.4, phys: { mu: 0.98, muOff: 0.6, drive: 1840, vMax: 815, I: 200, h: 3.7 } },
  { id: "wedge", tier: 3, kind: "drift", name: "Retro Wedge", emoji: "📐", desc: "Razor-sharp 80s wedge supercar", wrF: 0.54, wrR: 0.62, twF: 0.46, twR: 0.72, trF: "slick", trR: "slick", lp: 1, wx: [1.7, -1.52], wz: [1.14, 1.12], shockH: 0.22, shockZ: 0.42, visSteer: 0.72, drop: 0.11, labelY: 3.2, phys: { mu: 1.0, muOff: 0.58, drive: 1830, vMax: 840, I: 182, h: 3.1 } },
  { id: "fang", tier: 3, name: "Nitro Fang", emoji: "", desc: "Fire-breathing drag racer. Only in the Elite Crate", wrF: 0.46, wrR: 0.94, twF: 0.34, twR: 1.02, trF: "road", trR: "slick", wx: [2.35, -1.62], wz: [1.0, 1.1], shockH: 0.2, shockZ: 0.42, visSteer: 0.7, drop: 0.06, labelY: 3.4, phys: { mu: 1.105, muOff: 0.54, drive: 1945, vMax: 882, I: 208, h: 3.4 } },
  { id: "rboss", tier: 2, name: "Rock Boss", emoji: "", desc: "Rock crawler that climbs over anything. Only in the Pro Crate", wrF: 0.92, wrR: 0.92, twF: 0.78, twR: 0.78, wx: [1.8, -1.7], wz: [1.22, 1.22], shockH: 0.38, visSteer: 0.7, drop: 0, labelY: 4.6, crawl: { top: 62, belly: 0.86, lift: 0.34 }, phys: { mu: 1.1, muOff: 0.95, drive: 1760, vMax: 800, I: 205, h: 4.4 } },
  { id: "phantom", tier: 2, name: "Phantom X", emoji: "", desc: "One of the fastest cars on roads, slow on dirt. Only in the Legend Crate", wrF: 0.6, wrR: 0.68, twF: 0.54, twR: 0.8, trF: "road", trR: "road", lp: 1, wx: [1.8, -1.6], wz: [1.16, 1.12], shockH: 0.12, shockZ: 0.74, slots: { servo: [1.1, 0.44, 0], brakes: [0.85, 0.48, 0.22] }, visSteer: 0.6, drop: 0.13, labelY: 3.2, phys: { mu: 1.135, muOff: 0.57, drive: 1955, vMax: 888, I: 184, h: 3.1 } },
  { id: "dbug", tier: 2, name: "Dust Bug", emoji: "", desc: "Little and nimble, engine out the back. Only in the Street Crate", wrF: 0.66, wrR: 0.88, twF: 0.44, twR: 0.8, trF: "dirt", trR: "dirt", wx: [1.72, -1.4], wz: [1.16, 1.2], shockH: 0.42, visSteer: 0.6, drop: 0, labelY: 4.2, phys: { mu: 1.06, muOff: 0.86, drive: 1600, vMax: 790, I: 182, h: 4.1 } },
  { id: "tcat", tier: 2, name: "Trail Cat", emoji: "", desc: "Long springs that soak up jumps", wrF: 0.8, wrR: 0.84, twF: 0.6, twR: 0.66, trF: "dirt", trR: "dirt", wx: [1.75, -1.65], wz: [1.26, 1.26], shockH: 0.42, visSteer: 0.6, drop: 0, labelY: 4.2, phys: { mu: 1.07, muOff: 0.9, drive: 1660, vMax: 800, I: 185, h: 4.5 } },
  { id: "mdog", tier: 2, name: "Mud Dog", emoji: "", desc: "Giant tires that love the mud", wrF: 1.16, wrR: 1.16, twF: 0.8, twR: 0.8, trF: "dirt", trR: "paddle", wx: [1.85, -1.75], wz: [1.62, 1.62], shockH: 0.42, visSteer: 0.6, drop: 0, labelY: 4.2, phys: { mu: 1.04, muOff: 0.95, drive: 1700, vMax: 735, I: 232, h: 5.6, a: 16, b: 16 } },
  { id: "gghost", tier: 2, name: "Gravel Ghost", emoji: "", desc: "Old school rally rocket, the fastest on dirt", wrF: 0.64, wrR: 0.64, twF: 0.52, twR: 0.54, trF: "dirt", trR: "dirt", wx: [1.66, -1.5], wz: [1.14, 1.14], shockH: 0.42, visSteer: 0.6, drop: 0.02, labelY: 4.2, phys: { mu: 1.075, muOff: 0.82, drive: 1720, vMax: 822, I: 190, h: 4 } },
  { id: "dhop", tier: 2, name: "Dune Hopper", emoji: "", desc: "Open beach buggy that skips over the sand", wrF: 0.7, wrR: 0.92, twF: 0.46, twR: 0.84, trF: "dirt", trR: "paddle", wx: [1.7, -1.4], wz: [1.14, 1.18], shockH: 0.42, visSteer: 0.6, drop: 0, labelY: 4.2, phys: { mu: 1.06, muOff: 0.88, drive: 1640, vMax: 800, I: 184, h: 4.1 } },
  { id: "falcon", tier: 2, name: "Sand Falcon", emoji: "", desc: "Desert rally racer that flies over dunes", wrF: 0.88, wrR: 0.88, twF: 0.62, twR: 0.62, trF: "dirt", trR: "dirt", wx: [1.72, -1.62], wz: [1.3, 1.3], shockH: 0.42, visSteer: 0.6, drop: 0, labelY: 4.2, phys: { mu: 1.07, muOff: 0.92, drive: 1690, vMax: 811, I: 188, h: 4.3 } },
  { id: "ridge", tier: 2, name: "Ridge Runner", emoji: "", desc: "Boxy 4x4 that never gets stuck", wrF: 0.98, wrR: 0.98, twF: 0.66, twR: 0.66, trF: "dirt", trR: "dirt", wx: [1.66, -1.6], wz: [1.3, 1.3], shockH: 0.42, visSteer: 0.6, drop: 0, labelY: 4.2, phys: { mu: 1.055, muOff: 0.96, drive: 1660, vMax: 765, I: 212, h: 5 } },
  { id: "outlaw", tier: 2, name: "Dirt Outlaw", emoji: "", desc: "Lifted muscle car with a loud V8", wrF: 0.92, wrR: 0.98, twF: 0.62, twR: 0.76, trF: "dirt", trR: "dirt", wx: [1.68, -1.6], wz: [1.26, 1.24], shockH: 0.42, visSteer: 0.6, drop: 0, labelY: 4.2, phys: { mu: 1.055, muOff: 0.86, drive: 1700, vMax: 806, I: 192, h: 4.6 } },
  { id: "safari911", buy: 1, name: "Safari 119 Turbo", emoji: "🏁", desc: "VIP lifted heritage Safari rally coupe with quad hood pods & roof spare", fixedColor: true, wrF: 0.86, wrR: 0.88, twF: 0.60, twR: 0.64, trF: "dirt", trR: "dirt", wx: [1.68, -1.54], wz: [1.26, 1.28], shockH: 0.42, visSteer: 0.62, drop: 0, labelY: 4.1, phys: { mu: 1.135, muOff: 0.94, drive: 1865, vMax: 850, I: 176, h: 3.8 } },
  { id: "g63", buy: 1, name: "K63 6×6 Raid", emoji: "🚙", desc: "VIP 6-wheel armored matte-black & bronze desert monster with bull bar & LED rack", fixedColor: true, wrF: 0.88, wrR: 0.88, twF: 0.62, twR: 0.62, trF: "dirt", trR: "dirt", wx: [1.92, -1.48], six: -3.34, wz: [1.34, 1.34], shockH: 0.50, visSteer: 0.56, drop: 0, labelY: 4.5, phys: { mu: 1.13, muOff: 0.98, drive: 1890, vMax: 855, I: 196, h: 4.5 } },
  { id: "broncor", buy: 1, name: "Bronto R Desert", emoji: "🏜️", desc: "VIP widebody desert race SUV with halo LEDs, roof bar & rear spare rack", fixedColor: true, wrF: 0.90, wrR: 0.92, twF: 0.64, twR: 0.66, trF: "dirt", trR: "dirt", wx: [1.74, -1.62], wz: [1.34, 1.36], shockH: 0.54, visSteer: 0.60, drop: 0, labelY: 4.3, crawl: { top: 66, belly: 0.88, lift: 0.34, top0: 0.92, only: 1 }, phys: { mu: 1.14, muOff: 0.97, drive: 1880, vMax: 855, I: 182, h: 4.2 } },
  { id: "rubicon", buy: 1, name: "Rubble V8 Trail", emoji: "🐊", desc: "VIP lifted open-top toxic-lime V8 4×4 crawler with slotted grille, winch bumper, roll cage & upright spare", fixedColor: true, wrF: 0.94, wrR: 0.94, twF: 0.66, twR: 0.66, trF: "dirt", trR: "dirt", wx: [1.76, -1.78], wz: [1.36, 1.36], shockH: 0.56, visSteer: 0.66, drop: 0, labelY: 4.7, crawl: { top: 67, belly: 0.88, lift: 0.34, top0: 0.92 }, phys: { mu: 1.14, muOff: 0.99, drive: 1885, vMax: 852, I: 184, h: 4.3 } },
  { id: "viper", buy: 1, name: "Anaconda V10 Drift", emoji: "🐍", desc: "VIP satin-crimson & carbon V10 pro-drift supercar with side-exit pipes & towering wing", fixedColor: true, kind: "drift", wrF: 0.58, wrR: 0.65, twF: 0.52, twR: 0.76, trF: "slick", trR: "slick", lp: 1, wx: [1.92, -1.56], wz: [1.14, 1.16], shockH: 0.18, shockZ: 0.62, visSteer: 0.74, drop: 0.12, labelY: 3.2, phys: { mu: 1.03, muOff: 0.58, drive: 1960, vMax: 875, I: 178, h: 3.1 } },
  { id: "hellcat", buy: 1, name: "Wildcat Widebody Drift", emoji: "😈", desc: "VIP toxic-purple & satin-black supercharged widebody drift monster with blower & quad halos", fixedColor: true, kind: "drift", wrF: 0.62, wrR: 0.68, twF: 0.52, twR: 0.78, trF: "slick", trR: "slick", lp: 1, wx: [1.82, -1.56], wz: [1.16, 1.16], shockH: 0.24, shockZ: 0.56, visSteer: 0.74, drop: 0.12, labelY: 3.4, phys: { mu: 1.02, muOff: 0.58, drive: 1975, vMax: 872, I: 186, h: 3.3 } },
];
const NO_WING = { rubicon: 1, g63: 1, broncor: 1, ridge: 1, rboss: 1, mdog: 1, monster: 1, bigrig: 1, hauler: 1, wagon: 1, baja: 1, sct: 1, tcat: 1, dhop: 1, dbug: 1, ratrod: 1 };
const carById = (id) => CARS.find(c => c.id === id) || CARS[0];

const CarKit = (() => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a)*t, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const FONT = "'Russo One', Impact, 'Arial Black', sans-serif";
  // smooth curve through points that never overshoots (monotone cubic)
  function sp(pts) {
    const p = pts.slice().sort((a, b) => a[0] - b[0]), n = p.length, d = [], m = [];
    for (let i = 0; i < n - 1; i++) d.push((p[i+1][1] - p[i][1])/(p[i+1][0] - p[i][0]));
    m.push(d[0]); for (let i = 1; i < n - 1; i++) m.push(d[i-1]*d[i] <= 0 ? 0 : 2*d[i-1]*d[i]/(d[i-1] + d[i])); m.push(d[n-2]);
    return x => {
      if (x <= p[0][0]) return p[0][1]; if (x >= p[n-1][0]) return p[n-1][1];
      let i = 0; while (x > p[i+1][0]) i++;
      const h = p[i+1][0] - p[i][0], t = (x - p[i][0])/h, t2 = t*t, t3 = t2*t;
      return (2*t3 - 3*t2 + 1)*p[i][1] + (t3 - 2*t2 + t)*h*m[i] + (3*t2 - 2*t3)*p[i+1][1] + (t3 - t2)*h*m[i+1];
    };
  }

  // ---------- shared detail texture: sidewall lettering, carbon, mesh grille, stickers ----------
  const AT = 1024, RECT = { white: [0, 790, 1024, 234], side: [0, 0, 512, 512], carbon: [520, 8, 240, 240], mesh: [776, 8, 240, 240], tread: [520, 264, 240, 240], rim: [776, 264, 240, 240], batt: [8, 520, 496, 120], motor: [520, 520, 240, 112], plate: [776, 520, 240, 112], lens: [520, 648, 112, 112], vent: [648, 648, 112, 112], coil: [900, 656, 112, 112] };
  const uvr = (k, pad = 2) => { const r = RECT[k]; return [(r[0] + pad)/AT, 1 - (r[1] + r[3] - pad)/AT, (r[0] + r[2] - pad)/AT, 1 - (r[1] + pad)/AT]; };
  const atlas = canvasTex(AT, AT, (c) => {
    const box = (k, fn) => { const r = RECT[k]; c.save(); c.translate(r[0], r[1]); c.beginPath(); c.rect(-4, -4, r[2] + 8, r[3] + 8); c.clip(); fn(r[2], r[3]); c.restore(); };
    c.fillStyle = "#1c1b1a"; c.fillRect(0, 0, AT, 780); c.fillStyle = "#fff"; c.fillRect(0, 780, AT, 244);
    box("side", w => {
      const r = w/2; c.fillStyle = "#1b1a19"; c.fillRect(0, 0, w, w); c.translate(r, r);
      for (let i = 0; i < 180; i++) { c.save(); c.rotate(i/180*Math.PI*2); c.fillStyle = "rgba(255,255,255,.055)"; c.fillRect(r*0.9, -1.4, r*0.1, 2.8); c.restore(); }
      for (const q of [0.655, 0.69, 0.885]) { c.strokeStyle = "rgba(255,255,255,.14)"; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r*q, 0, 7); c.stroke(); }
      const ring = (txt, mid, size, col) => { c.font = `${size}px ${FONT}`; c.fillStyle = col; c.textAlign = "center"; c.textBaseline = "middle"; const rad = r*0.785, tot = c.measureText(txt).width; let a = mid - tot/rad/2;
        for (const ch of txt) { const wd = c.measureText(ch).width; a += wd/rad/2; c.save(); c.rotate(a); c.translate(0, -rad); c.fillText(ch, 0, 0); c.restore(); a += wd/rad/2; } };
      ring("DIRTKING", 0, 40, "#e9e6df"); ring("DIRTKING", Math.PI, 40, "#e9e6df"); ring("CLAWTRAC 2.2", Math.PI/2, 22, "#a8a49c"); ring("CLAWTRAC 2.2", -Math.PI/2, 22, "#a8a49c");
      const g = c.createRadialGradient(0, 0, r*0.6, 0, 0, r); g.addColorStop(0, "rgba(125,92,62,0)"); g.addColorStop(0.75, "rgba(125,92,62,.10)"); g.addColorStop(1, "rgba(125,92,62,.42)"); c.fillStyle = g; c.fillRect(-r, -r, w, w);
    });
    box("carbon", w => { c.fillStyle = "#17181a"; c.fillRect(0, 0, w, w); for (let y = 0; y < w; y += 10) for (let x = 0; x < w; x += 10) { const k = ((x + y)/10) % 4 < 2; c.fillStyle = k ? "#33363a" : "#1b1c1f"; c.fillRect(x, y, 9, 9); } });
    box("mesh", w => { c.fillStyle = "#070809"; c.fillRect(0, 0, w, w); c.strokeStyle = "#4a4e54"; c.lineWidth = 4; for (let j = -1; j < 11; j++) for (let i = -1; i < 9; i++) { const x = i*30 + (j & 1)*15, y = j*26; c.beginPath(); for (let k = 0; k < 7; k++) { const a = k*Math.PI/3 + Math.PI/6; c.lineTo(x + Math.cos(a)*16, y + Math.sin(a)*16); } c.stroke(); } });
    box("tread", w => { c.fillStyle = "#1a1816"; c.fillRect(0, 0, w, w); c.fillStyle = "#4a4139"; for (const [x, y, a, b] of [[24, 14, 50, 60], [24, 134, 50, 60], [90, 70, 60, 56], [90, 190, 60, 50], [166, 14, 50, 60], [166, 134, 50, 60], [0, 74, 16, 50], [0, 194, 16, 46], [224, 74, 16, 50], [224, 194, 16, 46]]) c.fillRect(x, y, a, b); });
    box("rim", w => { const r = w/2; c.fillStyle = "#101113"; c.fillRect(0, 0, w, w); c.translate(r, r); c.strokeStyle = "#fff"; c.lineWidth = 18; c.beginPath(); c.arc(0, 0, r - 10, 0, 7); c.stroke(); c.lineWidth = 20; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(i*Math.PI/3)*r*0.9, Math.sin(i*Math.PI/3)*r*0.9); c.stroke(); } c.fillStyle = "#fff"; c.beginPath(); c.arc(0, 0, r*0.24, 0, 7); c.fill(); c.fillStyle = "#333"; c.beginPath(); c.arc(0, 0, r*0.11, 0, 7); c.fill(); });
    box("batt", (w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, "#0d2f66"); g.addColorStop(1, "#1a75d8"); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = "#ffd21f"; c.fillRect(0, h - 22, w, 8); c.fillStyle = "#fff"; c.font = `56px ${FONT}`; c.textBaseline = "middle"; c.fillText("OHMZILLA", 18, 46); c.font = `26px ${FONT}`; c.fillText("7600 mAh", 344, 34); c.fillText("2S  120C", 344, 64); });
    box("motor", (w, h) => { c.fillStyle = "#c4161c"; c.fillRect(0, 0, w, h); c.fillStyle = "#111"; c.fillRect(0, h*0.62, w, h*0.38); c.fillStyle = "#fff"; c.font = `40px ${FONT}`; c.textAlign = "center"; c.fillText("TORQ 13.5", w/2, h*0.46); });
    box("plate", (w, h) => { c.fillStyle = "#f2f2ee"; c.fillRect(0, 0, w, h); c.strokeStyle = "#15171b"; c.lineWidth = 8; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = "#15171b"; c.font = `58px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("RUSH", w/2, h/2 + 4); });
    box("lens", w => { const g = c.createRadialGradient(w/2, w/2, 4, w/2, w/2, w/2); g.addColorStop(0, "#fff"); g.addColorStop(.35, "#fffbe8"); g.addColorStop(.6, "#b9c0c6"); g.addColorStop(.8, "#f4f6f8"); g.addColorStop(1, "#767d85"); c.fillStyle = g; c.fillRect(0, 0, w, w); });
    box("vent", w => { c.fillStyle = "#050505"; c.fillRect(0, 0, w, w); c.fillStyle = "#3d4046"; for (let y = 6; y < w; y += 22) c.fillRect(0, y, w, 8); });
    box("coil", (w) => { c.fillStyle = "#222"; c.fillRect(0, 0, w, w); c.fillStyle = "#fff"; for (let y = 0; y < w; y += 16) c.fillRect(0, y, w, 9); });
  });

  // ---------- geometry collector: every part is merged into one buffer with its own colour, roughness, metalness and glow ----------
  const tc = new THREE.Color(), tv = V(0, 0, 0), WHITE = (() => { const u = uvr("white", 20); return [(u[0]+u[2])/2, (u[1]+u[3])/2]; })();
  const MAT = {  // [roughness, metalness, glow]
    satin: [0.55, 0.0, 0], rubber: [0.92, 0, 0], alu: [0.3, 0.85, 0], ano: [0.28, 0.75, 0], chrome: [0.12, 0.95, 0], glass: [0.05, 0.55, 0], gloss: [0.2, 0.05, 0], steel: [0.35, 0.8, 0], carbon: [0.35, 0.15, 0], lamp: [0.15, 0.1, LOW ? 0.7 : 1.7], lens: [0.08, 0.1, 0.35], strip: [0.3, 0, LOW ? 1.1 : 2.2], bright: [0.16, 0.55, 0],
  };
  class Soup {
    constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.r = []; this.i = []; }
    add(g, o = {}) {
      if (!g) return this;
      const base = this.p.length/3, P = g.attributes.position, Nn = g.attributes.normal, Uv = g.attributes.uv, m = o.m, nm = m && new THREE.Matrix3().getNormalMatrix(m);
      tc.set(o.c ?? 0xffffff); const cr = tc.r, cg = tc.g, cb = tc.b, rm = MAT[o.k || "satin"], uv = o.uv && uvr(o.uv, 5), met = LOW ? rm[1]*0.6 : rm[1];
      for (let i = 0; i < P.count; i++) {
        tv.fromBufferAttribute(P, i); if (m) tv.applyMatrix4(m); this.p.push(tv.x, tv.y, tv.z);
        tv.fromBufferAttribute(Nn, i); if (m) tv.applyMatrix3(nm).normalize(); this.n.push(tv.x, tv.y, tv.z);
        if (o.rawUv) this.u.push(Uv.getX(i), Uv.getY(i)); else if (uv) this.u.push(lerp(uv[0], uv[2], cl(Uv.getX(i))), lerp(uv[1], uv[3], cl(Uv.getY(i)))); else this.u.push(WHITE[0], WHITE[1]);
        this.c.push(cr, cg, cb); this.r.push(rm[0], met, rm[2]);
      }
      const flip = m && m.determinant() < 0, id = g.index, cnt = id ? id.count : P.count;
      for (let k = 0; k < cnt; k += 3) { const a = base + (id ? id.getX(k) : k), b = base + (id ? id.getX(k+1) : k+1), c = base + (id ? id.getX(k+2) : k+2); if (flip) this.i.push(a, c, b); else this.i.push(a, b, c); }
      if (o.mir) this.add(g, { ...o, mir: false, m: new THREE.Matrix4().makeScale(1, 1, -1).multiply(m || new THREE.Matrix4()) });
      return this;
    }
    merge(g, m) { const base = this.p.length/3, at = g.attributes, nm = new THREE.Matrix3().getNormalMatrix(m); for (let i = 0; i < at.position.count; i++) { tv.fromBufferAttribute(at.position, i).applyMatrix4(m); this.p.push(tv.x, tv.y, tv.z); tv.fromBufferAttribute(at.normal, i).applyMatrix3(nm).normalize(); this.n.push(tv.x, tv.y, tv.z); this.u.push(at.uv.getX(i), at.uv.getY(i)); this.c.push(at.color.getX(i), at.color.getY(i), at.color.getZ(i)); this.r.push(at.rme.getX(i), at.rme.getY(i), at.rme.getZ(i)); } for (const i of g.index.array) this.i.push(i + base); }
    // dust settles on the lower parts
    dusty(y0, y1, amt) { const d = new THREE.Color("#8a6a4a"); for (let i = 0; i < this.p.length; i += 3) { const k = (1 - sstep(y0, y1, this.p[i+1]))*amt*(0.6 + 0.8*hash2(i, 7)); if (this.r[i+2] > 0) continue; this.c[i] = lerp(this.c[i], d.r, k); this.c[i+1] = lerp(this.c[i+1], d.g, k); this.c[i+2] = lerp(this.c[i+2], d.b, k); this.r[i] = lerp(this.r[i], 0.9, k); this.r[i+1] *= 1 - k; } return this; }
    geo() {
      const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n);
      g.setAttribute("position", F(this.p, 3)); g.setAttribute("normal", F(this.n, 3)); g.setAttribute("uv", F(this.u, 2));
      if (this.c.length) { g.setAttribute("color", F(this.c, 3)); g.setAttribute("rme", F(this.r, 3)); }
      g.setIndex(this.i); g.cut = this.cut; g.gut = this.gut; g.computeBoundingSphere(); return g;
    }
  }
  const T = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(s, s, s));
  // box with softened edges; fn(v) can reshape it (taper, rake...)
  function cbox(w, h, d, ch = 0.03, fn, D = 1) {
    if (D === 0) { const g = new THREE.BoxGeometry(w, h, d); if (fn) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { tv.fromBufferAttribute(p, i); fn(tv); p.setXYZ(i, tv.x, tv.y, tv.z); } g.computeVertexNormals(); } return g; }
    ch = Math.min(ch, w*0.45, h*0.45, d*0.45);
    const P = [], U2 = [], I = [], hs = [w/2, h/2, d/2], id = (sx, sy, sz, ax) => ((sx > 0 ? 1 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 4 : 0))*3 + ax;
    for (let k = 0; k < 8; k++) for (let ax = 0; ax < 3; ax++) { const s = [k & 1 ? 1 : -1, k & 2 ? 1 : -1, k & 4 ? 1 : -1], v = s.map((q, a) => q*(a === ax ? hs[a] : hs[a] - ch)); P.push(v);
      U2.push(ax === 0 ? 0.5 + v[2]/d : 0.5 + v[0]/w, ax === 1 ? 0.5 + v[2]/d : 0.5 + v[1]/h); }
    const a = V(0,0,0), b = V(0,0,0), c = V(0,0,0);
    const tri = (i, j, k) => { a.fromArray(P[i]); b.fromArray(P[j]).sub(a); c.fromArray(P[k]).sub(a); const nn = b.cross(c); if (nn.dot(a) < 0) I.push(i, k, j); else I.push(i, j, k); };
    for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) { const q = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u, v]) => { const e = [0,0,0]; e[ax] = s; e[(ax+1)%3] = u; e[(ax+2)%3] = v; return id(e[0], e[1], e[2], ax); }); tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]);
      for (const v of [-1, 1]) if (s) { const b1 = (ax+1)%3, c1 = (ax+2)%3, e = [0,0,0]; e[ax] = s; e[b1] = v; e[c1] = -1; const e2 = e.slice(); e2[c1] = 1; const q2 = [id(...e, ax), id(...e2, ax), id(...e2, b1), id(...e, b1)]; tri(q2[0], q2[1], q2[2]); tri(q2[0], q2[2], q2[3]); } }
    for (let k = 0; k < 8; k++) tri(k*3, k*3 + 1, k*3 + 2);
    const g = new THREE.BufferGeometry(), out = []; for (const v of P) { tv.fromArray(v); if (fn) fn(tv); out.push(tv.x, tv.y, tv.z); }
    g.setAttribute("position", new THREE.Float32BufferAttribute(out, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U2, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  function cyl(p, q, r, seg = 10, r2 = r, open = false) {
    const a = V(...p), b = V(...q), g = new THREE.CylinderGeometry(r2, r, a.distanceTo(b), seg, 1, open);
    g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()), V(1, 1, 1))); return g;
  }
  const tube = (pts, r, seg, n) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, "centripetal"), n, r, seg);
  function plate(pts, depth, bev = 0.015, D = 1) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: D > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 1 }); g.translate(0, 0, -depth/2); return g; }

  // ---------- body shells: a side surface and a top surface joined by a rounded shoulder, with wheel arches cut out ----------
  function grid(S0, ni, nj, fn, flip) {
    const base = S0.p.length/3;
    for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) { const v = fn(i, j); S0.p.push(v[0], v[1], v[2]); S0.u.push(v[3] ?? WHITE[0], v[4] ?? WHITE[1]); S0.n.push(0, 0, 0); }
    const st = S0.i.length;
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const a = base + i*(nj+1) + j, b = a + nj + 1; if (flip) S0.i.push(a, b+1, b, a, a+1, b+1); else S0.i.push(a, b, b+1, a, b+1, a+1); }
    const P = S0.p, N2 = S0.n;
    for (let k = st; k < S0.i.length; k += 3) { const [a, b, c] = [S0.i[k]*3, S0.i[k+1]*3, S0.i[k+2]*3];
      const ux = P[b]-P[a], uy = P[b+1]-P[a+1], uz = P[b+2]-P[a+2], vx = P[c]-P[a], vy = P[c+1]-P[a+1], vz = P[c+2]-P[a+2], x = uy*vz-uz*vy, y = uz*vx-ux*vz, z = ux*vy-uy*vx;
      for (const q of [a, b, c]) { N2[q] += x; N2[q+1] += y; N2[q+2] += z; } }
  }
  function weld(S0, ang) {     // smooth across patch seams, keep hard creases
    const map = new Map(), P = S0.p, N2 = S0.n, out = new Float32Array(N2.length), cs = Math.cos(ang);
    const L = []; for (let i = 0; i < N2.length; i += 3) { L.push(Math.hypot(N2[i], N2[i+1], N2[i+2]) || 1e-9); const k = Math.round(P[i]*500) + "," + Math.round(P[i+1]*500) + "," + Math.round(P[i+2]*500); if (!map.has(k)) map.set(k, []); map.get(k).push(i); }
    for (const a of map.values()) for (const i of a) { let x = 0, y = 0, z = 0; for (const j of a) { const d = (N2[i]*N2[j] + N2[i+1]*N2[j+1] + N2[i+2]*N2[j+2])/(L[i/3]*L[j/3]); if (d >= cs || i === j) { x += N2[j]; y += N2[j+1]; z += N2[j+2]; } } const l = Math.hypot(x, y, z) || 1; out[i] = x/l; out[i+1] = y/l; out[i+2] = z/l; }
    S0.n = Array.from(out);
  }
  // paint sheet layout (fractions of height): top view, right side, left side, wing
  const RG = { T: [0, 0.42], R: [0.42, 0.665], L: [0.665, 0.91], W: [0.91, 1] };
  const uTop = (A, x, z) => [(x - A.x0)/(A.x1 - A.x0), 1 - lerp(RG.T[0], RG.T[1], cl((z + A.zm)/(2*A.zm), 0.004, 0.996))];
  const uSide = (A, x, y, right) => { const r = right ? RG.R : RG.L; return [(x - A.x0)/(A.x1 - A.x0), 1 - lerp(r[0], r[1], cl((A.y1 - y)/(A.y1 - A.y0), 0.005, 0.995))]; };
  function sideZ(d, x, y, w) {
    let z = w;
    if (d.tum != null) { const h = y - d.base; z -= d.tum*h + (d.tumC || 0)*h*h; }
    else { const m = d.mid; if (y < m) z -= (d.tl ?? 0.08)*((m - y)/0.8)**2; else z -= (d.tt ?? 0.06)*((y - m)/0.6)**2; if (d.crease) z += d.crease*(1 - sstep(0, 0.16, Math.abs(y - (d.creaseY ?? m)))); }
    for (const a of d.arches || []) { const e = Math.hypot((x - a.x)/a.rx, (y - a.y)/a.ry); z += a.fl*(1 - sstep(1.0, 1 + (a.fw ?? 0.32), e)); }
    return z;
  }
  function roundPoly(pts, rad, segs, sub) {
    const out = [[...pts[0]]];
    for (let i = 1; i < pts.length; i++) {
      const a = out[out.length-1], b = pts[i], c = pts[i+1];
      let end = b, arc = [];
      if (c) { const l1 = Math.hypot(b[0]-a[0], b[1]-a[1]), l2 = Math.hypot(c[0]-b[0], c[1]-b[1]), r = Math.min(rad, l1*0.45, l2*0.45), p = [b[0] + (a[0]-b[0])/l1*r, b[1] + (a[1]-b[1])/l1*r], q = [b[0] + (c[0]-b[0])/l2*r, b[1] + (c[1]-b[1])/l2*r]; end = p;
        for (let k = 1; k <= segs; k++) { const t = k/segs; arc.push([(1-t)*(1-t)*p[0] + 2*t*(1-t)*b[0] + t*t*q[0], (1-t)*(1-t)*p[1] + 2*t*(1-t)*b[1] + t*t*q[1]]); } }
      for (let k = 1; k <= sub; k++) out.push([lerp(a[0], end[0], k/sub), lerp(a[1], end[1], k/sub)]);
      out.push(...arc);
    }
    return out;
  }
  function loft(paint, trim, A, d, D) {
    const nS = [3, 5, 8][D], nR = [1, 2, 4][D], nT = d.nT ? d.nT[D] : [2, 4, 7][D], st = [], fe = d.front, re = d.rear;
    if (d.prof) for (const [x, y] of roundPoly(d.prof, d.pr ?? 0.14, [1, 2, 4][D], [1, 2, 4][D])) st.push({ x, ys: y, yc: y + (d.crown || 0), w: d.w(x), b: Math.min(d.base, y - 0.005) });
    else {
      const xs = new Set(), n = [12, 15, 24][D]; for (let i = 0; i <= n; i++) xs.add(lerp(d.xR + re.rx, d.xF - fe.rx, i/n));
      const ne = [2, 3, 6][D]; for (let i = 1; i <= ne; i++) { const s = Math.sin(i/ne*Math.PI/2); xs.add(d.xF - fe.rx + fe.rx*s); xs.add(d.xR + re.rx - re.rx*s); }
      for (const a of d.arches || []) { const na = [6, 10, 15][D]; for (let i = 0; i <= na; i++) xs.add(a.x + a.rx*Math.cos(i/na*Math.PI)*0.9995); }
      for (const x of d.cuts || []) { xs.add(x - 0.012); xs.add(x + 0.012); }
      let l = [...xs].filter(x => x >= d.xR && x <= d.xF).sort((a, b) => a - b); const keep = new Set((d.cuts || []).flatMap(x => [x - 0.012, x + 0.012]));
      l = l.filter((x, i) => i === 0 || i === l.length - 1 || keep.has(x) || (x - l[i-1] > (D === 2 ? 0.018 : 0.05) && ![...keep].some(k => Math.abs(k - x) < 0.02)));
      for (const x of l) {
        const kf = 1 - Math.sqrt(1 - cl((x - d.xF + fe.rx)/fe.rx)**2), kr = 1 - Math.sqrt(1 - cl((d.xR + re.rx - x)/re.rx)**2);
        const ys = d.ys(x) - kf*fe.ry - kr*re.ry; let b = d.b(x) + kf*(fe.rb || 0) + kr*(re.rb || 0);
        for (const a of d.arches || []) { const e = (x - a.x)/a.rx; if (Math.abs(e) < 1) b = Math.max(b, a.y + a.ry*Math.sqrt(1 - e*e)); }
        st.push({ x, ys, yc: d.yc(x) - kf*fe.ry - kr*re.ry, w: d.w(x) - kf*fe.rw - kr*re.rw, b: Math.min(b, ys - 0.03) });
      }
    }
    if (d.prof) st.reverse(); // always tail to nose
    const mid = nS + Math.ceil(nR/2), rows = nS + nR + nT, tz = d.topZ || [];
    const pt = (s, j) => {
      const h = s.ys - s.b, r = Math.min(d.r ?? 0.12, h*0.6), y0 = s.ys - r; let y, z;
      if (j <= nS) { y = lerp(s.b, y0, (j/nS)**(d.arches ? 1.35 : 1)); z = sideZ(d, s.x, y, s.w); }
      else { const z0 = sideZ(d, s.x, y0, s.w);
        if (j <= nS + nR) { const f = (j - nS)/nR*Math.PI/2; y = y0 + r*Math.sin(f); z = z0 - r*(1 - Math.cos(f)); }
        else { const k = j - nS - nR, zE = z0 - r; if (k <= tz.length) z = Math.min(tz[k-1], zE*(1 - k*0.02)); else { const zs = tz.length ? Math.min(tz[tz.length-1], zE*(1 - tz.length*0.02)) : zE; z = zs*(1 - (k - tz.length)/(nT - tz.length)); }
          const f = z/zE; y = lerp(s.yc, s.ys, d.q ? d.q(f) : f*f) + (d.bump ? d.bump(s.x, z) : 0); } }
      const bx = d.bow && zc(s) > 0.02 ? d.bow(s.x)*(1 - (z/Math.max(0.1, s.w))**2) : 0;
      return [s.x + bx, y, z];
    };
    const zc = s => s.ys - s.b, n = st.length - 1;
    for (const sd of [1, -1]) grid(paint, n, mid, (i, j) => { const v = pt(st[i], j); return [v[0], v[1], v[2]*sd, ...uSide(A, v[0], v[1], sd > 0)]; }, sd < 0);
    const m2 = rows - mid; grid(paint, n, m2*2, (i, j) => { const o = j <= m2, v = pt(st[i], o ? mid + j : rows - (j - m2)); const z = o ? v[2] : -v[2]; return [v[0], v[1], z, ...uTop(A, v[0], z)]; });
    if (!d.prof) for (const [s, f] of [[st[n], 1], [st[0], -1]]) { const nz = D ? 6 : 2; const top = s.ys;
      grid(paint, rows, nz, (j, k) => { const v = pt(s, j), z = v[2]*(1 - 2*k/nz); return [v[0] + f*(d.capB ?? 0.05)*(1 - (z/s.w)**2), v[1], z, ...uTop(A, v[0] + f*(top - v[1] + 0.02), z)]; }, f > 0); }
    // folded lip along the bottom edge and arches gives the shell thickness
    if (D > 0 && !d.prof) { const lip = new Soup(); for (const sd of [1, -1]) { grid(lip, n, 1, (i, j) => { const v = pt(st[i], 0); return [v[0], v[1] - (j ? 0 : 0.012), (v[2] + (j ? 0.012 : -0.09))*sd]; }, sd < 0); grid(lip, n, 1, (i, j) => { const v = pt(st[i], 0); return [v[0], v[1] + (j ? 0.028 : -0.0), (v[2] + 0.014)*sd]; }, sd < 0); }
      weld(lip, 0.5); trim.add(lip.geo0(), { c: 0x141518, k: "satin" }); }
    d.pt = pt;
  }
  Soup.prototype.geo0 = function () { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); return g; };
  // rounded window patch on the cabin side: corners given at the bottom and top edge
  function winSide(trim, d, yl, yh, xl0, xr0, xl1, xr1, D, k = "glass", c = 0x26323c) {
    const go = (grow, off, col, kk) => { const S1 = new Soup(), m = D ? 8 : 3, h = yh - yl + grow*2, rc = Math.min(0.09, h*0.3);
      for (const sd of [1, -1]) grid(S1, D ? 6 : 2, m, (i, j) => { const f = j/m, y = yl - grow + h*f, dy = Math.min(y - (yl - grow), yh + grow - y), ins = D ? rc - Math.sqrt(Math.max(0, rc*rc - Math.max(0, rc - dy)**2)) : 0; const a = lerp(xl0, xl1, f) - grow + ins, b = lerp(xr0, xr1, f) + grow - ins, x = lerp(a, b, i/(D ? 6 : 2)); return [x, y, (sideZ(d, x, y, d.w(x)) + off)*sd]; }, sd < 0);
      weld(S1, 0.8); trim.add(S1.geo0(), { c: col, k: kk }); };
    if (D) go(0.035, 0.008, 0x0a0b0d, "satin"); go(0, 0.017, c, k);
  }
  // window on the windshield / rear glass: between two profile points
  function winTop(trim, d, a, b, fa, fb, sa, sb, D, k = "glass", c = 0x26323c) {
    const go = (grow, off, col, kk) => { const S1 = new Soup(), m = D ? 8 : 3, nz = D ? 8 : 2, L = Math.hypot(b[0]-a[0], b[1]-a[1]), nx = -(b[1]-a[1])/L*Math.sign(a[0]-b[0] || 1), ny = Math.abs(b[0]-a[0])/L, g = grow/L; const nnx = (a[1]-b[1])*(a[0] > b[0] ? -1 : 1)/L;
      grid(S1, m, nz, (i, j) => { const t = i/m, f = lerp(fa - g, fb + g, t), dl = Math.min(t, 1 - t)*(fb - fa + 2*g)*L, rc = 0.09, ins = D ? rc - Math.sqrt(Math.max(0, rc*rc - Math.max(0, rc - dl)**2)) : 0; const x = lerp(a[0], b[0], f), y = lerp(a[1], b[1], f), w = d.w(x);
        const zE = sideZ(d, x, y - 0.05, w) - (d.r ?? 0.12), z = ((zE*lerp(sa, sb, t) + grow - ins))*(1 - 2*j/nz), q = z/zE, bx = d.bow ? d.bow(x)*(1 - (z/w)**2) : 0; return [x + bx + nnx*off, y + (d.crown || 0)*(1 - q*q) + ny*off, z]; }, a[0] > b[0]);
      weld(S1, 0.8); trim.add(S1.geo0(), { c: col, k: kk }); };
    if (D) go(0.035, 0.012, 0x0a0b0d, "satin"); go(0, 0.024, c, k);
  }
  // a painted extra piece (mirror, scoop, pod): each triangle takes its paint from the matching view
  function addPaint(paint, A, g, m, mir) {
    g = g.index ? g.toNonIndexed() : g; const P = g.attributes.position, N2 = g.attributes.normal;
    for (const s of mir ? [1, -1] : [1]) for (let k = 0; k < P.count; k += 3) {
      const q = [], nn = []; for (let i = 0; i < 3; i++) { tv.fromBufferAttribute(P, k + i); if (m) tv.applyMatrix4(m); q.push([tv.x, tv.y, tv.z*s]); tv.fromBufferAttribute(N2, k + i); if (m) tv.transformDirection(m); nn.push([tv.x, tv.y, tv.z*s]); }
      if (s < 0) { q.reverse(); nn.reverse(); }
      const az = Math.abs(nn[0][2] + nn[1][2] + nn[2][2])/3, base = paint.p.length/3, side = az > 0.6, zz = q[0][2];
      for (let i = 0; i < 3; i++) { paint.p.push(...q[i]); paint.n.push(...nn[i]); paint.u.push(...(side ? uSide(A, q[i][0], q[i][1], zz > 0) : uTop(A, q[i][0], q[i][2]))); }
      paint.i.push(base, base + 1, base + 2);
    }
  }
  // race wing: curved foil with a kicked-up trailing edge, painted end plates and struts
  function wing(late, trim, A, w, D) {
    const nz = D ? 10 : 2, nc = [2, 5, 9][D], y = (t, z) => w.y + 0.10*Math.sin(t*Math.PI)*w.len + (t > 0.72 ? (t - 0.72)**2*w.len*2.4 : 0) + 0.05*(1 - (z/(w.w/2))**2), x = t => w.x + w.len/2 - w.len*t;
    const uv = (t, z) => [0.01 + (z/w.w + 0.5)*0.74, 1 - lerp(RG.W[0] + 0.003, RG.W[1] - 0.003, t)];
    grid(late, nc, nz, (i, j) => { const t = i/nc, z = w.w*(j/nz - 0.5); return [x(t), y(t, z) + 0.03*Math.sin(Math.min(1, t*3)*Math.PI/2)*(1 - t*0.6), z, ...uv(t, z)]; });
    grid(late, nc, nz, (i, j) => { const t = i/nc, z = w.w*(j/nz - 0.5); return [x(t), y(t, z) - 0.02*(1 - t*0.6), z, 0.005, 1 - lerp(RG.W[0], RG.W[1], 0.5)]; }, true);
    const L = w.len, e = plate([[-L*0.62, -0.08], [-L*0.66, 0.26], [-L*0.5, 0.34], [L*0.3, 0.2], [L*0.56, 0.04], [L*0.5, -0.12], [L*0.1, -0.2], [-L*0.3, -0.2]], 0.03, 0.008, D);
    const u = e.attributes.uv, p = e.attributes.position; for (let i = 0; i < p.count; i++) u.setXY(i, 0.77 + 0.22*cl(p.getX(i)/(L*1.36) + 0.5), 1 - lerp(RG.W[1] - 0.004, RG.W[0] + 0.004, cl((p.getY(i) + 0.22)/0.58)));
    const E = late.extra || new Soup(); E.add(e, { rawUv: true, m: T(w.x, w.y + 0.02, w.w/2) }); const e2 = e.clone(), u2 = e2.attributes.uv; for (let i = 0; i < u2.count; i++) u2.setX(i, 0.77 + 0.99 - u2.getX(i)); E.add(e2, { rawUv: true, m: T(w.x, w.y + 0.02, -w.w/2) }); late.extra = E;
    for (const s of w.post || [0.32]) { trim.add(plate([[-0.14, 0], [0.12, 0], [0.02, w.h], [-0.2, w.h]], 0.04, 0.01, D), { m: T(w.x + (w.px ?? 0.2), w.y - w.h + 0.03, s), c: 0x17181b, k: "satin", mir: true }); if (D) trim.add(cyl([w.x + 0.02, w.y + 0.1, s], [w.x + 0.02, w.y + 0.16, s], 0.05, 8), { c: 0xd3d7dc, k: "alu", mir: true }); }
  }

  // ---------- running gear ----------
  const ANO = { falcon: 0xffb52e, ridge: 0x8fd14f, outlaw: 0xff7a1a, safari911: 0xd4a838, g63: 0xb88944, broncor: 0xd81e28, rubicon: 0x62e820, viper: 0xd81822, hellcat: 0x9b2cff, dhop: 0x19b8d8, dbug: 0xffb01f, tcat: 0x35d06a, mdog: 0xe23b2e, gghost: 0xd8a02a, phantom: 0xb04bff, fang: 0x5dff3a, rboss: 0xff7a1a, sct: 0x1f6fe8, buggy: 0x7d3cf0, truggy: 0xe23b2e, monster: 0x57c61c, rally: 0xd79a1e, stadium: 0xff7a1a, layerup: 0x19d3f3, supra: 0x19d3f3, jesko: 0x19d3f3, chiron: 0xff5a26, apollo: 0x49e6ff, spyker: 0xffa62b, p918: 0xc4ff1a, tuatara: 0xff3b1f, daytona: 0xe01822, thunder: 0xffd21a, gt3rs: 0xe01e2b, baja: 0xff7a1a, rail: 0xe23b2e, muscle: 0xd0a02a, hyper: 0xe0b040, formula: 0xe23b2e, volt: 0x38c6ff, night: 0xff7a1a, slide: 0xff3d7f, burnout: 0xd8231a, hauler: 0xd8231a, wagon: 0x27b8a4, slayer: 0xff5a1f, roadster: 0x7d3cf0, bigrig: 0xe23b2e, ratrod: 0xd8231a, midnight: 0xe0b040, viking: 0xff7a1a, turbo: 0xe0b040, copper: 0xd79a1e, wedge: 0xe2ab2e };
  function lamp(tr, x, y, z, r, D, ry = 0, mir = true, pod) {
    const m = T(x, y, z, 0, -ry, 0);
    if (pod) tr.add(cyl([-0.16, 0, 0], [0.02, 0, 0], r*0.8, D ? 14 : 8, r*1.12), { m, c: 0x1a1b1e, k: "satin", mir });
    else if (D) tr.add(new THREE.TorusGeometry(r*1.06, r*0.13, 5, 18).rotateY(Math.PI/2), { m, c: 0xb9bec4, k: "chrome", mir });
    tr.add(new THREE.CircleGeometry(r, D ? 16 : 8).rotateY(Math.PI/2).translate(0.026, 0, 0), { m, c: 0xfff6e0, k: "lamp", uv: "lens", mir });
  }
  function chassis(k) { k.tr.cut = k.tr.i.length;      // everything after this is chassis: the garage lifts the body off
    const { tr, D, s } = k, f = s.wx[0], r = s.wx[1], cy = s.chassisY ?? Math.min(s.wrF, s.wrR)*0.75, ano = ANO[s.id], hw = k.chW || 0.56, c0 = D === 0;
    k.cy = cy;
    const pl = [[r - 0.5, -0.28], [r - 0.1, -0.34], [r + 0.75, -hw], [f - 0.95, -hw], [f - 0.3, -0.34], [f + 0.5, -0.24], [f + 0.5, 0.24], [f - 0.3, 0.34], [f - 0.95, hw], [r + 0.75, hw], [r - 0.1, 0.34], [r - 0.5, 0.28]];
    tr.add(plate(pl, 0.05, 0.015, D), { m: T(0, cy - 0.06, 0, -Math.PI/2), c: 0x8d99a6, k: "alu" });
    if (!c0) tr.add(plate(pl.map(p => [p[0]*0.93, p[1]*0.86]), 0.03, 0.01, 0), { m: T(0, cy + 0.0, 0, -Math.PI/2), c: 0x1b1c1f, k: "satin" });
    // battery, motor, speed control, gearboxes
    const gut0 = tr.i.length;      // gut = the simple insides. The garage swaps them for the real parts
    if (!k.noGuts) { tr.add(cbox(1.35, 0.3, 0.44, 0.04, null, D), { m: T(0.12, cy + 0.2, -0.27), c: 0xffffff, k: "gloss", uv: "batt" });
    const mx = r + 0.72, mg = cyl([mx, cy + 0.26, 0.06], [mx, cy + 0.26, 0.56], 0.21, c0 ? 8 : 18); tr.add(mg, { c: 0xffffff, k: "ano", uv: "motor" });
    if (D) { for (let i = 0; i < (D === 2 ? 6 : 3); i++) tr.add(cyl([mx, cy + 0.26, 0.14 + i*(D === 2 ? 0.06 : 0.12)], [mx, cy + 0.26, 0.165 + i*(D === 2 ? 0.06 : 0.12)], 0.245, 16), { c: ano, k: "ano" });
      tr.add(cbox(0.42, 0.24, 0.4, 0.04), { m: T(0.62, cy + 0.17, 0.27), c: 0x202226, k: "satin" }); tr.add(cbox(0.34, 0.05, 0.3, 0.02), { m: T(0.62, cy + 0.31, 0.27), c: ano, k: "ano" });
      tr.add(tube([[0.5, cy + 0.3, 0.3], [0.1, cy + 0.5, 0.34], [mx + 0.25, cy + 0.42, 0.36], [mx, cy + 0.28, 0.56]], 0.026, 5, 14), { c: 0xd01c1c, k: "satin" });
      tr.add(tube([[0.5, cy + 0.3, 0.2], [0.1, cy + 0.46, 0.16], [mx + 0.3, cy + 0.44, 0.2], [mx, cy + 0.3, 0.58]], 0.026, 5, 14), { c: 0x1c4fd0, k: "satin" });
      for (const x of [f, r]) { tr.add(cyl([x, s.wrR*0.98 + (cy > 1 ? -0.0 : 0), -0.3], [x, s.wrR*0.98, 0.3], 0.13, 12), { c: 0x2a2c30, k: "satin" }); tr.add(cbox(0.1, 0.1, 0.7, 0.02), { m: T(x, cy + 0.06, 0), c: ano, k: "ano" }); } } }
    if (!k.noBox) for (const x of [f, r]) tr.add(cbox(0.55, Math.max(0.36, s.wrR*0.5), 0.46, 0.06, null, D), { m: T(x, cy + 0.22, 0), c: 0x1a1b1e, k: "satin" });
    tr.gut = [gut0, tr.i.length];
    // carbon shock towers
    if (!k.noTower) { const th = s.wrR + (s.shockH ?? 0.95) - cy + 0.06; for (const [x, dir] of [[f, -1], [r, 1]]) { const w = Math.min(k.twW || 0.6, s.wz[0]*0.56);
      tr.add(plate([[-0.22, 0], [0.22, 0], [0.3, th*0.5], [w, th*0.86], [w, th], [w*0.55, th], [0.12, th*0.74], [-0.12, th*0.74], [-w*0.55, th], [-w, th], [-w, th*0.86], [-0.3, th*0.5]], 0.05, 0.01, D), { m: T(x + dir*0.2, cy, 0, 0, Math.PI/2), c: 0xffffff, k: "carbon", uv: "carbon" }); } }
    // bumper and skid plate
    const bx = k.bump ?? f + 0.9; if (bx) {
      tr.add(cbox(0.2, 0.26, k.bumpW || 1.2, 0.07, v => { v.x -= (v.z/((k.bumpW || 1.2)/2))**2*0.22; }, D), { m: T(bx, cy + 0.13 + (k.bumpY || 0), 0), c: 0x191a1d, k: "satin" });
      tr.add(cbox(bx - f - 0.05, 0.05, 0.62, 0.02, v => { v.y += Math.max(0, v.x)*(k.bumpY ? -0.05 : 0.25); }, D), { m: T((bx + f)/2 + 0.05, cy - 0.02, 0), c: 0x232428, k: "satin" });
    }
  }
  const RIMS = { falcon: { n: 6, twin: 1, c: 0x17191d, ring: 0xffb52e, k: "gloss" }, ridge: { n: 6, fat: 1, c: 0x23262b, ring: 0x8fd14f, k: "gloss" }, outlaw: { n: 5, fat: 1, c: 0xdfe3e8, ring: 0xdfe3e8, k: "bright", dish: 1 }, safari911: { n: 10, thin: 1, c: 0x2a2d34, ring: 0x3b4048, k: "satin" }, g63: { n: 8, fat: 1, c: 0x9e7438, ring: 0xc2934c, k: "ano" }, broncor: { n: 8, fat: 1, c: 0x17191d, ring: 0xd81e28, k: "gloss" }, rubicon: { n: 8, fat: 1, c: 0x17191d, ring: 0x3a3f48, k: "gloss" }, viper: { n: 10, thin: 1, c: 0x16181d, ring: 0xd81822, k: "gloss" }, hellcat: { n: 5, fat: 1, c: 0x16181d, ring: 0x9b2cff, k: "gloss", glow: 0x9b2cff }, dhop: { n: 5, fat: 1, c: 0xdfe3e8, ring: 0xdfe3e8, k: "bright", dish: 1 }, dbug: { n: 5, fat: 1, c: 0xf2f3f5, ring: 0xdfe3e8, k: "bright", dish: 1 }, tcat: { n: 6, twin: 1, c: 0x17191d, ring: 0x35d06a, k: "gloss" }, mdog: { n: 8, fat: 1, c: 0xdfe3e8, ring: 0xe23b2e, k: "bright" }, gghost: { n: 7, twin: 1, c: 0xf4f5f7, ring: 0xf4f5f7, k: "gloss" }, phantom: { n: 7, fat: 1, c: 0x5b6070, ring: 0xb04bff, k: "gloss", glow: 0xb04bff }, fang: { n: 5, fat: 1, c: 0xdfe3e8, ring: 0xdfe3e8, k: "bright", dish: 1 }, rboss: { n: 6, fat: 1, c: 0x17191d, ring: 0xff7a1a, k: "gloss" }, sct: { n: 6, twin: 1, c: 0x23262b, ring: 0xd9dde2, k: "gloss" }, buggy: { n: 0, c: 0xf6f6f2, ring: 0xf6f6f2, k: "gloss" }, truggy: { n: 0, c: 0xffcf1a, ring: 0x1d1f23, k: "gloss" }, monster: { n: 5, c: 0xdfe3e8, ring: 0x57c61c, k: "chrome", fat: 1 }, rally: { n: 5, twin: 1, c: 0xd2a23a, ring: 0xd2a23a, k: "ano", thin: 1 }, stadium: { n: 5, c: 0xe9ecef, ring: 0xff7a1a, k: "chrome" }, layerup: { n: 9, c: 0x161920, ring: 0x19d3f3, k: "gloss", thin: 1 }, supra: { n: 7, c: 0x161920, ring: 0x19d3f3, k: "gloss", thin: 1 }, jesko: { n: 7, c: 0x161920, ring: 0x19d3f3, k: "gloss", thin: 1 }, chiron: { n: 9, c: 0x161920, ring: 0x19d3f3, k: "gloss", thin: 1 }, apollo: { n: 5, twin: 1, thin: 1, c: 0xeef4fc, ring: 0x49e6ff, k: "chrome", glow: 0x49e6ff }, spyker: { n: 0, fan: 1, c: 0xf7e7c8, ring: 0xffa62b, k: "chrome", glow: 0xffa62b }, p918: { n: 10, thin: 1, c: 0xeef4fc, ring: 0xc4ff1a, k: "chrome", glow: 0xc4ff1a }, tuatara: { n: 7, thin: 1, c: 0x1a1d24, ring: 0xff3b1f, k: "gloss", glow: 0xff3b1f }, daytona: { n: 5, fat: 1, c: 0xe8edf4, ring: 0xdfe5ec, k: "chrome" }, thunder: { n: 5, fat: 1, c: 0xd81418, ring: 0xe62222, k: "gloss" }, gt3rs: { n: 10, thin: 1, c: 0xd91c2b, ring: 0xff2a3c, k: "ano" },
    baja: { n: 8, c: 0x24272c, ring: 0xc9ced4, k: "gloss" }, rail: { n: 0, c: 0xe9ebec, ring: 0xe9ebec, k: "gloss" }, muscle: { n: 5, c: 0xdfe3e8, ring: 0xdfe3e8, k: "bright", dish: 1 }, hyper: { n: 5, twin: 1, c: 0x33373d, ring: 0xb9bec4, k: "ano", thin: 1 }, formula: { n: 9, c: 0x1a1c20, ring: 0xf2c418, k: "gloss", thin: 1 }, volt: { n: 0, c: 0x1b1f25, ring: 0x9aa4ae, k: "gloss", glow: 0x49cfff }, night: { n: 10, twin: 1, thin: 1, c: 0x1c1f24, ring: 0xff7a1a, k: "gloss" },
    slide: { n: 5, twin: 1, c: 0xf4f4f1, ring: 0xdfe3e8, k: "gloss", dish: 1 }, burnout: { n: 5, fat: 1, c: 0xb4bac1, ring: 0xdfe3e8, k: "gloss", dish: 1 }, hauler: { n: 0, c: 0xdfe3e8, ring: 0xdfe3e8, k: "bright" }, wagon: { n: 8, c: 0xe2ab2e, ring: 0xdfe3e8, k: "ano", dish: 1, thin: 1 },
    slayer: { n: 6, c: 0xff5a14, ring: 0xff5a14, k: "gloss", dish: 1, lip: 0x2a2c30 }, roadster: { n: 4, fat: 1, c: 0xf4f4f1, ring: 0xf4f4f1, k: "gloss", dish: 1 }, bigrig: { n: 10, c: 0xdfe3e8, ring: 0xdfe3e8, k: "bright" }, ratrod: { n: 0, c: 0xc62a1e, ring: 0xdfe3e8, k: "gloss" }, midnight: { n: 6, c: 0xb98a4a, ring: 0xc79a58, k: "ano" }, viking: { n: 7, c: 0x1c1f24, ring: 0x2b2f36, k: "gloss", thin: 1 }, turbo: { n: 5, c: 0xdfe3e8, ring: 0xdfe3e8, k: "bright", dish: 1 }, copper: { n: 5, fat: 1, c: 0x4a4e55, ring: 0xdfe3e8, k: "bright", dish: 1 }, wedge: { n: 5, fat: 1, c: 0xd9a832, ring: 0xf2d06b, k: "ano", dish: 1 } };
  // wheel choices 1-3: black split spokes with an orange lip, polished turbine covers, gold six-spokes. 4-6 come out of crates: red line, blue ice, night glow
  const RIMX = [null, { n: 5, twin: 1, c: 0x17191d, ring: 0xff6a14, k: "gloss" }, { n: 0, fan: 1, c: 0xd3d9e0, ring: 0xd3d9e0, k: "gloss" }, { n: 6, c: 0xe2ab2e, ring: 0xe2ab2e, k: "ano" },
    { n: 10, thin: 1, c: 0x17191d, ring: 0xe3121f, k: "gloss" }, { n: 7, c: 0x1f86ff, ring: 0xd6ecff, k: "ano" }, { n: 0, c: 0x15171c, ring: 0x8a3dff, k: "gloss", glow: 0xb14dff },
    { n: 9, thin: 1, c: 0x7a2bff, ring: 0x15161a, k: "ano" }, { n: 5, fat: 1, c: 0x121316, ring: 0xc9101c, k: "gloss", seam: 0xff5a12 },      // 4 to 8 only come out of crates
    { n: 5, fat: 1, c: 0xf0f4f8, ring: 0xffffff, k: "chrome" }, { n: 10, thin: 1, c: 0x14171d, ring: 0x19e3ff, k: "gloss", glow: 0x19e3ff }, { n: 10, thin: 1, c: 0xf0be38, ring: 0xffe27a, k: "ano" },
    { n: 5, fat: 1, c: 0x121418, ring: 0xe01e2b, k: "gloss", dish: 1, lip: 0xe01e2b }, { n: 5, twin: 1, c: 0x22262e, ring: 0xb8ff1a, k: "gloss", glow: 0xb8ff1a },
    { n: 0, fan: 1, c: 0xeaf0f8, ring: 0xffffff, k: "chrome", glow: 0x99d8ff }, { n: 5, fat: 1, c: 0x16327a, ring: 0xe01e2b, k: "gloss", seam: 0xffffff }];
  const GLOW_HEX = [0, 0x19e3ff, 0xff2fa0, 0xb8ff1a, 0xffc824, 0xff2438, 0xa84bff, 0xeef8ff, 0xffffff, 0x19e3ff];
  const glowCol = (look, def) => (look && look.glow > 0 ? (look.glow === 8 ? 0x19a8ff : GLOW_HEX[look.glow]) : 0) || def;
  function wheelGeo(s, front, D, rs = 0, glow = 0) {
    const S0 = new Soup(), R = front ? s.wrF : s.wrR, w = front ? s.twF : s.twR, rim0 = RIMX[rs] || RIMS[s.id], gc = glow > 0 ? (glow === 8 ? 0x19a8ff : GLOW_HEX[glow]) : 0, rim = gc && rim0.glow ? { ...rim0, glow: gc, ring: gc } : rim0, kind = front ? s.trF : s.trR, rib = s.id === "buggy" && front || kind === "rib", slick = kind === "slick", road = s.id === "rally" || kind === "road" || slick, pad = kind === "paddle", kh = slick ? 0.004 : road ? 0.03 : rib ? 0.035 : pad ? R*0.1 : R*0.075, rb = R - kh, br = R*(s.lp ? 0.76 : road ? 0.7 : 0.62);
    const seg = [18, 22, 28][D], half = [[br, 0.36], [br + 0.015, 0.45], [s.lp ? R*0.82 : R*0.75, 0.5], [s.lp ? R*0.89 : R*0.87, 0.495], [rb*0.965, 0.45], [rb, 0.37], [rb*1.004, 0.15]], pr = D ? half : [half[0], half[2], half[4], half[5]];
    const ur = uvr("side"), lipR = pr[pr.length - 1][0];
    for (const sd of [1, -1]) {      // outside and inside half of the tire, so the letters read the right way on both
      const hf = [...pr.map(p => new THREE.Vector2(p[0], p[1]*w*sd)), new THREE.Vector2(lipR, 0)]; if (sd > 0) hf.reverse(); const ty = new THREE.LatheGeometry(hf, seg); ty.rotateX(Math.PI/2); const pp = ty.attributes.position, uu = ty.attributes.uv;
      // make sure faces look outwards
      const n0 = ty.attributes.normal; let sm = 0; for (let i = 0; i < pp.count; i++) sm += pp.getX(i)*n0.getX(i) + pp.getY(i)*n0.getY(i); if (sm < 0) { const id = ty.index.array; for (let i = 0; i < id.length; i += 3) { const t = id[i]; id[i] = id[i+1]; id[i+1] = t; } ty.computeVertexNormals(); }
      const out = Math.sign(pp.getZ(sd > 0 ? hf.length - 1 : 0)) || sd; for (let i = 0; i < pp.count; i++) uu.setXY(i, lerp(ur[0], ur[2], 0.5 + out*pp.getX(i)/R*0.495), lerp(ur[1], ur[3], 0.5 + pp.getY(i)/R*0.495));
      S0.add(ty, { rawUv: true, k: "rubber", c: slick ? 0xa8a8a8 : 0xffffff });
    }
    // tread blocks
    const block = (lx, h, lz, tp) => { const g = new THREE.BoxGeometry(lx, h, lz), p = g.attributes.position; for (let i = 0; i < p.count; i++) { if (p.getY(i) > 0) p.setXYZ(i, p.getX(i)*tp, p.getY(i), p.getZ(i)*tp); } g.computeVertexNormals(); g.setIndex([...g.index.array].filter((_, i) => i < 18 || i >= 24)); return g; };
    const put = (g, an, r, z, tilt, tw, c) => S0.add(g, { m: new THREE.Matrix4().makeRotationZ(-an).multiply(T(0, r, z, tilt, tw)), k: "rubber", c });
    if (pad && D) { const n = 14, g = block(Math.PI*2*R/n*0.2, kh*2, w*0.5, 0.85); for (let i = 0; i < n; i++) for (const q of [-1, 1]) put(g, i/n*Math.PI*2, rb, q*w*0.235, q*0.06, q*0.2, 0x2f2b27); }
    else if (slick) { if (D) for (const z of [-0.2, 0.2]) { const g = new THREE.CylinderGeometry(R + 0.001, R + 0.001, w*0.02, seg, 1, true); g.rotateX(Math.PI/2); S0.add(g, { m: T(0, 0, z*w), k: "rubber", c: 0x090909 }); } }
    else if (D) {
      const n = Math.round((road ? 34 : rib ? 30 : 17)*(D === 2 ? 1 : 0.7)*(R > 1 ? 1.25 : 1)), pitch = Math.PI*2*R/n, C1 = 0x2f2b27, C2 = 0x35302a;
      if (rib) { for (const z of [-0.32, -0.11, 0.11, 0.32]) { const g = new THREE.CylinderGeometry(R, R, w*0.12, seg, 1, false); g.rotateX(Math.PI/2); S0.add(g, { m: T(0, 0, z*w), k: "rubber", c: C1 }); } }
      else { const ctr = block(pitch*(road ? 0.72 : 0.5), kh*2, w*(road ? 0.2 : 0.21), 0.8), sh = block(pitch*(road ? 0.7 : 0.55), kh*2, w*0.17, 0.78);
        for (let i = 0; i < n; i++) { const a = i/n*Math.PI*2, h = Math.PI/n;
          put(ctr, a, rb, w*0.13, 0, road ? 0 : 0.25, C2); put(ctr, a + h, rb, -w*0.13, 0, road ? 0 : -0.25, C2);
          put(sh, a + h*0.9, rb - 0.004, w*0.385, 0.2, 0, C1); put(sh, a + h*0.1, rb - 0.004, -w*0.385, -0.2, 0, C1);
          if (D === 2 && !road) { const lug = block(pitch*0.42, kh*1.3, w*0.1, 0.8); put(lug, a + h*0.9, rb*0.94, w*0.475, 1.15, 0, C1); } } }
    } else { const g = new THREE.CylinderGeometry(R, R, w*0.8, seg, 1, true); g.rotateX(Math.PI/2); const id = g.toNonIndexed(), u = id.attributes.uv, q = id.attributes.position; for (let i = 0; i < u.count; i++) { const t3 = Math.floor(i/6); u.setXY(i, cl(q.getZ(i)/(w*0.8) + 0.5), cl(u.getX(i)*seg - t3)); } S0.add(id, { k: "rubber", uv: "tread" }); }
    // rim: barrel, beadlock ring with bolts, spokes or dish, hex nut
    const zo = w*0.44, L2 = (a, sg = seg) => { const g = new THREE.LatheGeometry(a.map(p => new THREE.Vector2(p[0], p[1])), sg); g.rotateX(Math.PI/2); return g; };
    if (D === 0) { const cg = new THREE.CircleGeometry(br*1.03, seg); S0.add(cg, { m: T(0, 0, zo*0.9), uv: rim.n ? "rim" : null, c: rim.c, k: rim.k }); S0.add(new THREE.CircleGeometry(br, 10), { m: T(0, 0, -zo*0.8, 0, Math.PI), c: 0x17181a }); if (rim.glow || rim.seam) S0.add(new THREE.RingGeometry(br*0.66, br*0.74, seg), { m: T(0, 0, zo*0.9 + 0.01), c: rim.glow || rim.seam, k: "strip" }); if (!rim.n) S0.add(cyl([0, 0, zo*0.9], [0, 0, zo*0.9 + 0.08], 0.1, 6), { c: ANO[s.id], k: "ano" }); return S0.dusty(-9, -8, 0).geo(); }
    // profile direction: outer lip to centre gives faces towards +z
    const ringP = [[br*0.86, zo - 0.02], [br*0.88, zo + 0.045], [br*1.03, zo + 0.045], [br*1.05, zo - 0.01]], fix = g => { const n0 = g.attributes.normal; let z = 0; for (let i = 0; i < n0.count; i++) z += n0.getZ(i); if (z < 0) { const id = g.index.array; for (let i = 0; i < id.length; i += 3) { const t = id[i]; id[i] = id[i+1]; id[i+1] = t; } g.computeVertexNormals(); } return g; };
    S0.add(fix(L2(ringP)), { c: rim.ring, k: rim.k === "gloss" ? "alu" : "ano" });
    if (!road) for (let i = 0; i < (D === 2 ? 10 : 5); i++) { const a = i/(D === 2 ? 10 : 5)*Math.PI*2; S0.add(cyl([Math.cos(a)*br*0.955, Math.sin(a)*br*0.955, zo + 0.03], [Math.cos(a)*br*0.955, Math.sin(a)*br*0.955, zo + 0.075], R*0.034, 6), { c: 0x3a3d42, k: "steel" }); }
    const dish = rim.dish ? w*0.13 : 0, bs = rim.dish ? 0.88 : 1; if (dish) S0.add(fix(L2([[br*0.7, zo - dish], [br*0.72, zo - dish*0.9], [br*0.86, zo - 0.01], [br*0.88, zo + 0.02]])), { c: rim.lip ?? 0xdfe3e8, k: "bright" });
    if (rim.n) {
      S0.add(fix(L2([[0.001, w*0.12], [br*0.5, w*0.12], [br*(dish ? 0.7 : 0.8), w*0.16], [br*(dish ? 0.71 : 0.87), zo - dish]])), { c: 0x14161a, k: "satin" });
      const cnt = rim.n*(rim.twin ? 2 : 1); for (let i = 0; i < cnt; i++) { const a = (rim.twin ? (Math.floor(i/2) + (i & 1 ? 0.17 : -0.17)) : i)/rim.n*Math.PI*2, wd = R*(rim.fat ? 0.22 : rim.thin ? 0.055 : rim.twin ? 0.075 : 0.15), ln = br*0.8*bs;
        S0.add(cbox(ln, wd, w*0.12, 0.02, v => { const t = v.x/ln + 0.5; v.z += lerp(-w*0.06, 0, t*t); if (!rim.thin) v.y *= lerp(1.25, 0.8, t); }, D), { m: new THREE.Matrix4().makeRotationZ(a).multiply(T(br*0.08 + ln/2, 0, zo - w*0.07 - dish)), c: rim.c, k: rim.k });
        if (rim.seam) S0.add(cbox(ln*0.74, wd*0.16, 0.014, 0.004, v => { const t = v.x/ln + 0.5; v.z += lerp(-w*0.06, 0, t*t); }, 0), { m: new THREE.Matrix4().makeRotationZ(a).multiply(T(br*0.1 + ln/2, 0, zo - w*0.008 - dish)), c: rim.seam, k: "strip" }); }
      S0.add(cyl([0, 0, w*0.1], [0, 0, zo - w*0.03 - dish], br*0.24, 14, br*0.2), { c: rim.c, k: rim.k });
      if (rim.glow) S0.add(new THREE.RingGeometry(br*0.8, br*0.87, seg), { m: T(0, 0, zo + 0.025), c: rim.glow, k: "strip" });
    } else {
      S0.add(fix(L2([[0.001, zo - w*0.1], [br*0.22, zo - w*0.1], [br*0.3, zo - w*0.02], [br*0.62, zo + 0.02], [br*0.8, zo - w*0.04], [br*0.87, zo]])), { c: rim.c, k: rim.k });
      if (rim.fan) { for (let i = 0; i < (D === 2 ? 14 : 9); i++) S0.add(cbox(br*0.34, R*0.05, 0.03, 0.01, null, 0), { m: new THREE.Matrix4().makeRotationZ(i/(D === 2 ? 14 : 9)*Math.PI*2).multiply(T(br*0.62, 0, zo + 0.006, 0, 0.06, 0.5)), c: 0x15171a, k: "satin" }); if (rim.glow) S0.add(new THREE.RingGeometry(br*0.8, br*0.87, seg), { m: T(0, 0, zo + 0.024), c: rim.glow, k: "strip" }); }
      else if (rim.glow) { S0.add(new THREE.RingGeometry(br*0.645, br*0.69, seg), { m: T(0, 0, zo + 0.022), c: rim.glow, k: "strip" }); for (let i = 0; i < 3; i++) S0.add(cbox(br*0.4, R*0.02, 0.012, 0.004, null, 0), { m: new THREE.Matrix4().makeRotationZ(i/3*Math.PI*2).multiply(T(br*0.42, 0, zo + 0.012)), c: 0x4a525b, k: "steel" }); }
      else for (let i = 0; i < 5; i++) { const a = i/5*Math.PI*2; S0.add(cyl([Math.cos(a)*br*0.46, Math.sin(a)*br*0.46, zo - 0.03], [Math.cos(a)*br*0.46, Math.sin(a)*br*0.46, zo + 0.022], br*0.075, 8), { c: 0x101113, k: "satin" }); }
    }
    S0.add(cyl([0, 0, zo - w*0.1 - dish], [0, 0, zo + 0.03 - dish], br*0.15, 6), { c: ANO[s.id], k: "ano" }); S0.add(cyl([0, 0, zo - dish], [0, 0, zo + 0.07 - dish], br*0.06, 8), { c: 0xcfd4d9, k: "steel" });
    S0.add(new THREE.CircleGeometry(br, seg/2), { m: T(0, 0, -w*0.2, 0, Math.PI), c: 0x1b1c1f }); S0.add(cyl([0, 0, -w*0.42], [0, 0, -w*0.15], br*0.4, 12), { c: 0x8b9097, k: "steel" });
    return S0.geo();
  }
  // suspension pieces: unit length along y (+y end sits on the chassis), stretched into place every frame
  function armGeo(s, D) { const S0 = new Soup(), big = s.wrR > 1 ? 1.35 : 1;
    for (const sd of [-1, 1]) S0.add(cbox(0.1*big, 1, 0.09*big, 0.02, v => { const t = v.y + 0.5; v.x += sd*lerp(0.05, 0.27, t)*big; }, D), { c: 0x1b1c1f, k: "satin" });
    if (D) { S0.add(cbox(0.36*big, 0.08, 0.07*big, 0.02), { m: T(0, 0.12, 0), c: 0x1b1c1f }); S0.add(cbox(0.24*big, 0.16, 0.2*big, 0.03), { m: T(0, -0.46, 0), c: ANO[s.id], k: "ano" }); S0.add(cyl([-0.36*big, 0.47, 0], [0.36*big, 0.47, 0], 0.028*big, 6), { c: 0xd6dadf, k: "steel" }); }
    return S0.geo(); }
  function shockGeo(s, D) { const S0 = new Soup(), b = s.wrR > 1 ? 1.45 : 1, spc = { sct: 0xf2c418, buggy: 0x2a7fff, truggy: 0xe23b2e, monster: 0x8be02a, rally: 0xff7a1a, stadium: 0xf3f3f3, layerup: 0x19d3f3, baja: 0xf2f2f2, rail: 0xf2c418, muscle: 0xe23b2e, hyper: 0xe23b2e, formula: 0x3a3d42, volt: 0x38c6ff, night: 0xff7a1a, supra: 0x19d3f3 }[s.id] ?? 0xe23b2e;
    if (D === 0) { const g = new THREE.CylinderGeometry(0.12*b, 0.12*b, 0.85, 6, 1, true); return S0.add(g, { c: spc, uv: "coil", k: "gloss" }).geo(); }
    S0.add(cyl([0, 0.0, 0], [0, 0.42, 0], 0.075*b, 10), { c: 0xc8ced5, k: "alu" }); S0.add(cyl([0, 0.4, 0], [0, 0.5, 0], 0.1*b, 10), { c: ANO[s.id], k: "ano" }); S0.add(cyl([0, 0.27, 0], [0, 0.31, 0], 0.125*b, 12), { c: ANO[s.id], k: "ano" });
    S0.add(cyl([0, -0.5, 0], [0, 0.02, 0], 0.028*b, 6), { c: 0xe6eaee, k: "chrome" }); S0.add(cyl([0, -0.44, 0], [0, -0.38, 0], 0.125*b, 12), { c: 0x1b1c1f });
    const tn = 6, sg = D === 2 ? 9 : 6, p = []; for (let i = 0; i <= tn*sg; i++) { const a = i/sg*Math.PI*2; p.push(V(Math.cos(a)*0.118*b, lerp(-0.37, 0.27, i/(tn*sg)), Math.sin(a)*0.118*b)); }
    S0.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), tn*sg, 0.021*b, D === 2 ? 4 : 3), { c: spc, k: "gloss" }); return S0.geo(); }
  // solid axle of a rock crawler: tube, gearbox in the middle, knuckles at the ends. It turns as one piece, so when one wheel climbs the other one drops
  function axleGeo(s, D) { const S0 = new Soup(), h = s.wz[0] - s.twF*0.40, sg = D ? 12 : 6, m = 0x24262a;
    S0.add(cyl([0, 0, -h], [0, 0, h], 0.125, sg), { c: m, k: "satin" });
    S0.add(new THREE.SphereGeometry(0.30, sg, D ? 9 : 5), { m: T(0, 0, 0.16), c: m, k: "satin" });
    if (D) { S0.add(cyl([-0.31, 0, 0.16], [-0.20, 0, 0.16], 0.20, 12), { c: ANO[s.id], k: "ano" }); S0.add(cyl([0.17, 0, 0.16], [0.36, 0, 0.16], 0.10, 8), { c: 0x9aa1a8, k: "steel" });
      for (const q of [-1, 1]) { S0.add(cbox(0.30, 0.46, 0.17, 0.05), { m: T(0, 0, q*(h - 0.04)), c: ANO[s.id], k: "ano" }); S0.add(cbox(0.42, 0.12, 0.20, 0.03), { m: T(0, 0.17, q*(h - 0.36)), c: 0x8f979f, k: "alu" }); S0.add(cyl([0, 0.24, q*(h - 0.04)], [0, 0.29, q*(h - 0.04)], 0.055, 6), { c: 0xcfd4d9, k: "steel" }); }
      if (D === 2) for (let i = 0; i < 6; i++) { const a = i/6*6.283; S0.add(cyl([-0.33, Math.cos(a)*0.15, 0.16 + Math.sin(a)*0.15], [-0.30, Math.cos(a)*0.15, 0.16 + Math.sin(a)*0.15], 0.024, 6), { c: 0xdfe3e8, k: "steel" }); } }
    return S0.geo(); }
  function rodGeo() { const S0 = new Soup(); S0.add(cyl([0, -0.5, 0], [0, 0.5, 0], 0.03, 6), { c: 0xcdd3d9, k: "steel" }); for (const y of [-0.45, 0.45]) S0.add(cyl([0, y - 0.05, 0], [0, y + 0.05, 0], 0.055, 6), { c: 0x1b1c1f }); return S0.geo(); }

  // ---------- the first six cars ----------
  const BUILD = {
    sct(k) {
      const { D, tr, pa, A, s } = k; k.bump = 2.5; k.bumpW = 2.2;
      const bed = (x, z) => x < -1.42 && x > -2.4 && Math.abs(z) < 1.05 ? -0.36 : 0;
      const d = { xF: 2.62, xR: -2.55, mid: 1.3, tl: 0.1, tt: 0.05, r: 0.13, crease: 0.03, creaseY: 1.5, w: sp([[-2.55, 1.36], [-1.4, 1.46], [-0.5, 1.4], [0.4, 1.4], [1.45, 1.46], [2.1, 1.4], [2.62, 1.22]]),
        ys: sp([[-2.55, 1.98], [-1.4, 2.02], [-0.5, 1.9], [0.5, 1.88], [1.4, 1.99], [2.0, 1.86], [2.62, 1.56]]), yc: sp([[-2.55, 1.96], [-1.2, 1.95], [0.7, 1.86], [1.5, 1.78], [2.1, 1.66], [2.62, 1.46]]), b: sp([[-2.55, 1.15], [-2.35, 1.05], [-0.5, 0.74], [0.5, 0.74], [2.4, 0.86], [2.62, 0.95]]),
        arches: [{ x: 1.45, y: 0.8, rx: 1.0, ry: 0.86, fl: 0.09 }, { x: -1.4, y: 0.8, rx: 1.0, ry: 0.86, fl: 0.09 }], front: { rx: 0.3, ry: 0.2, rw: 0.3, rb: 0.06 }, rear: { rx: 0.14, ry: 0.08, rw: 0.12, rb: 0.04 }, q: f => sstep(0.42, 0.86, f), cuts: [-1.42, -2.4], topZ: [1.065, 1.035], nT: [4, 6, 10],
        bump: (x, z) => bed(x, z) + 0.05*sstep(0.55, 0.45, Math.abs(z))*sstep(0.7, 0.9, x)*sstep(2.35, 2.0, x) };
      loft(pa, tr, A, d, D);
      const P = [[1.0, 1.84], [0.12, 2.52], [-0.92, 2.55], [-1.3, 1.9]], cab = { prof: P, base: 1.84, w: sp([[-1.3, 1.2], [0, 1.25], [1.0, 1.14]]), tum: 0.3, tumC: 0.05, r: 0.1, crown: 0.045, pr: 0.16, bow: sp([[-1.3, -0.06], [-0.9, 0], [0.1, 0], [0.6, 0.12], [1.0, 0.16]]) };
      loft(pa, tr, A, cab, D);
      winTop(tr, cab, P[0], P[1], 0.12, 0.88, 0.93, 0.93, D); winTop(tr, cab, P[2], P[3], 0.2, 0.75, 0.8, 0.8, D);
      winSide(tr, cab, 1.98, 2.36, -0.32, 0.6, -0.32, 0.1, D); if (D) winSide(tr, cab, 1.98, 2.36, -1.0, -0.46, -0.82, -0.46, D);
      // sail panels from cab to bed, spare wheel, ribs, roll bar
      addPaint(pa, A, cbox(1.0, 0.42, 0.09, 0.03, v => { if (v.y > 0) { v.x = lerp(-0.5, 0.5, (v.x + 0.5)); v.y = lerp(-0.19, 0.21, sstep(-0.5, 0.5, v.x)); v.z -= 0.08*sstep(-0.5, 0.5, v.x); } }, D), T(-1.62, 2.16, 1.14), true);
      tr.add(cbox(0.98, 0.03, 2.05, 0.01, null, 0), { m: T(-1.91, 1.62, 0), c: 0x17181b }); if (D) { for (let z = -0.8; z <= 0.8; z += 0.2) tr.add(cbox(0.92, 0.03, 0.07, 0.01), { m: T(-1.91, 1.645, z), c: 0x26282c }); }
      const sw = wheelGeo(s, true, 0, k.look.wheels); tr.add(sw, { m: T(-1.88, 1.86, 0, -Math.PI/2 + 0.12, 0, 0.0, 0.62), rawUv: true, c: 0x777777, k: "rubber" });
      if (D) tr.add(cbox(0.1, 0.03, 1.5, 0.01), { m: T(-1.88, 2.08, 0), c: ANO.sct, k: "ano" });
      tr.add(tube([[-1.48, 1.7, 0.98], [-1.42, 2.3, 0.95], [-1.4, 2.62, 0.8], [-1.4, 2.66, 0], [-1.4, 2.62, -0.8], [-1.42, 2.3, -0.95], [-1.48, 1.7, -0.98]], 0.045, D ? 7 : 4, D ? 26 : 8), { c: 0x1a1b1e });
      if (D) for (const z of [0.7]) tr.add(tube([[-1.4, 2.58, z], [-1.9, 2.2, z + 0.12], [-2.34, 1.75, z + 0.2]], 0.038, 6, 8), { c: 0x1a1b1e, mir: true });
      // nose: grille, headlights, splitter, hood vents
      tr.add(cbox(0.08, 0.26, 1.25, 0.03, v => { v.x -= v.y*0.15; }, D), { m: T(2.63, 1.16, 0), c: 0xffffff, uv: "mesh", k: "gloss" });
      tr.add(cbox(0.1, 0.2, 0.44, 0.04, v => { v.x -= Math.max(0, v.z)*0.32; }, D), { m: T(2.62, 1.17, 0.86), c: 0x0c0d0f, k: "gloss", mir: true }); lamp(tr, 2.665, 1.175, 0.77, 0.082, D, 0.0); lamp(tr, 2.625, 1.175, 0.97, 0.07, D, 0.3);
      if (D) { tr.add(cbox(0.42, 0.02, 0.36, 0.008, v => { v.z += v.x*0.12; }), { m: T(1.35, 1.862, 0.34, 0, 0, -0.17), c: 0x55585e, uv: "vent", k: "satin", mir: true }); tr.add(cbox(0.03, 0.18, 0.62, 0.01), { m: T(-2.63, 1.24, 0), c: 0xffffff, uv: "plate", k: "gloss" }); tr.add(cbox(0.18, 0.12, 0.22, 0.04), { m: T(0.52, 2.06, 1.4), c: 0x141518, k: "gloss", mir: true }); tr.add(cbox(0.12, 0.05, 0.2, 0.015), { m: T(0.56, 2.03, 1.27), c: 0x141518, mir: true }); }
      tr.add(cbox(0.16, 0.2, 2.2, 0.05, null, D), { m: T(-2.52, 0.98, 0), c: 0x191a1d }); if (D) for (const z of [0.62]) tr.add(cbox(0.05, 0.42, 0.62, 0.02, v => { v.x -= (0.2 - v.y)*0.15; }), { m: T(-2.42, 0.72, z + 0.25), c: 0x141414, k: "rubber", mir: true });
      k.tail.add(cbox(0.05, 0.34, 0.14, 0.02, null, D), { m: T(-2.55, 1.68, 1.13), mir: true, c: 0xffffff }); carWing(k, null);
    },
    rally(k) {
      const { D, tr, pa, A } = k; k.bump = 0; k.twW = 0.5;
      const d = { xF: 2.32, xR: -2.2, mid: 0.95, tl: 0.05, tt: 0.05, r: 0.1, crease: 0.028, creaseY: 1.1, w: sp([[-2.2, 1.02], [-1.35, 1.16], [0, 1.15], [1.4, 1.16], [2.0, 1.08], [2.32, 0.92]]),
        ys: sp([[-2.2, 1.42], [-1.35, 1.46], [0, 1.42], [1.3, 1.42], [1.9, 1.26], [2.32, 1.02]]), yc: sp([[-2.2, 1.44], [0.6, 1.44], [1.3, 1.38], [1.9, 1.22], [2.32, 0.98]]), b: sp([[-2.2, 0.5], [-1.9, 0.42], [0, 0.34], [1.9, 0.36], [2.32, 0.4]]),
        arches: [{ x: 1.4, y: 0.6, rx: 0.77, ry: 0.68, fl: 0.11, fw: 0.24 }, { x: -1.35, y: 0.6, rx: 0.75, ry: 0.68, fl: 0.11, fw: 0.24 }], front: { rx: 0.34, ry: 0.2, rw: 0.3, rb: 0.02 }, rear: { rx: 0.24, ry: 0.1, rw: 0.18, rb: 0.05 }, capB: 0.09, q: f => sstep(0.5, 0.95, f), nT: [3, 5, 8],
        bump: (x, z) => 0.045*sstep(0.62, 0.45, Math.abs(z))*sstep(0.75, 1.05, x)*sstep(2.05, 1.6, x) };
      loft(pa, tr, A, d, D);
      const P = [[1.02, 1.42], [0.12, 2.02], [-1.12, 2.06], [-1.98, 1.46]], cab = { prof: P, base: 1.4, w: sp([[-1.98, 0.98], [-1, 1.05], [0.1, 1.07], [1.02, 1.0]]), tum: 0.3, tumC: 0.08, r: 0.1, crown: 0.04, pr: 0.2, bow: sp([[-1.98, -0.1], [-1.3, -0.03], [-0.9, 0], [0.1, 0], [0.6, 0.1], [1.02, 0.16]]) };
      loft(pa, tr, A, cab, D);
      winTop(tr, cab, P[0], P[1], 0.1, 0.88, 0.94, 0.94, D); winTop(tr, cab, P[2], P[3], 0.2, 0.86, 0.9, 0.9, D);
      winSide(tr, cab, 1.52, 1.9, -0.42, 0.72, -0.42, 0.18, D); winSide(tr, cab, 1.52, 1.9, -1.5, -0.55, -1.14, -0.55, D);
      carWing(k, { x: -1.98, y: 2.16, len: 0.56, w: 1.9, h: 0.55, post: [0.5], px: 0.28 });
      // mirrors, roof scoop, hood vents, lamp pod, splitter, diffuser, mud flaps, exhaust
      addPaint(pa, A, cbox(0.2, 0.15, 0.24, 0.05, null, D), T(0.66, 1.62, 1.2), true); tr.add(cbox(0.08, 0.05, 0.2, 0.015, null, D), { m: T(0.68, 1.56, 1.06), c: 0x141518, mir: true });
      addPaint(pa, A, cbox(0.42, 0.13, 0.42, 0.04, v => { if (v.x < 0) { v.y = Math.min(v.y, -0.045); v.z *= 0.8; } }, D), T(-0.32, 2.12, 0)); tr.add(cbox(0.02, 0.09, 0.34, 0.008, null, 0), { m: T(-0.108, 2.125, 0), c: 0x050505 });
      if (D) { tr.add(cbox(0.3, 0.02, 0.3, 0.008), { m: T(1.35, 1.415, 0.36, 0, 0, -0.16), c: 0x55585e, uv: "vent", mir: true }); }
      tr.add(cbox(0.12, 0.2, 1.3, 0.04, v => { v.x -= v.z*v.z*0.25; }, D), { m: T(2.12, 1.3, 0), c: 0x17181b }); for (const z of [0.18, 0.5]) lamp(tr, 2.19 - z*z*0.25, 1.33, z, 0.135, D, z*0.2, true, true);
      tr.add(cbox(0.1, 0.24, 1.0, 0.03, null, D), { m: T(2.37, 0.62, 0), c: 0xffffff, uv: "mesh", k: "gloss" }); tr.add(cbox(0.24, 0.15, 0.42, 0.05, v => { v.x -= v.z*0.75; }, D), { m: T(2.18, 0.98, 0.76), c: 0xe8f0f6, k: "lens", uv: "lens", mir: true });
      tr.add(cbox(0.42, 0.045, 2.1, 0.02, v => { v.x -= v.z*v.z*0.22*(v.x > 0 ? 1 : 0); }, D), { m: T(2.28, 0.37, 0), c: 0xffffff, uv: "carbon", k: "carbon" });
      tr.add(cbox(0.36, 0.2, 1.5, 0.04, v => { if (v.x < 0) v.y += 0.06; }, D), { m: T(-2.1, 0.48, 0), c: 0x17181b }); if (D) { for (const z of [-0.45, -0.15, 0.15, 0.45]) tr.add(cbox(0.3, 0.18, 0.03, 0.01), { m: T(-2.22, 0.46, z), c: 0x222428 }); tr.add(cyl([-2.36, 0.55, 0.62], [-2.05, 0.55, 0.62], 0.075, 12, 0.075, true), { c: 0xc9ced3, k: "chrome" }); }
      for (const x of [1.4 - 0.82, -1.35 - 0.8]) tr.add(cbox(0.03, 0.4, 0.42, 0.01, null, 0), { m: T(x, 0.36, 0.98, 0, 0, -0.1), c: 0xb51f1f, k: "satin", mir: true });
      tr.add(cbox(1.5, 0.12, 0.1, 0.03, null, D), { m: T(0.03, 0.36, 1.12), c: 0x17181b, mir: true });
      k.tail.add(cbox(0.1, 0.18, 0.44, 0.04, v => { v.x += Math.max(0, v.z)*0.45; }, D), { m: T(-2.23, 1.2, 0.74), mir: true });
      if (D) tr.add(cbox(0.03, 0.17, 0.5, 0.01), { m: T(-2.31, 0.92, 0), c: 0xffffff, uv: "plate", k: "gloss" });
    },
    monster(k) {
      const { D, tr, pa, A } = k; k.bump = 0; k.chW = 0.5; k.twW = 0.7;
      const d = { xF: 2.5, xR: -2.45, mid: 2.6, tl: 0.03, tt: 0.05, r: 0.12, crease: 0.035, creaseY: 2.62, w: sp([[-2.45, 1.1], [-1.5, 1.16], [0, 1.15], [1.5, 1.16], [2.2, 1.12], [2.5, 1.02]]),
        ys: sp([[-2.45, 3.02], [-0.8, 3.0], [0.7, 3.0], [1.6, 2.98], [2.2, 2.88], [2.5, 2.76]]), yc: sp([[-2.45, 3.02], [0.7, 3.04], [1.6, 3.0], [2.2, 2.9], [2.5, 2.78]]), b: sp([[-2.45, 2.28], [-2.3, 2.2], [0, 2.08], [2.3, 2.14], [2.5, 2.2]]),
        arches: [{ x: 1.55, y: 1.55, rx: 1.16, ry: 1.18, fl: 0.13, fw: 0.16 }, { x: -1.55, y: 1.55, rx: 1.16, ry: 1.18, fl: 0.13, fw: 0.16 }], front: { rx: 0.18, ry: 0.1, rw: 0.14, rb: 0.03 }, rear: { rx: 0.1, ry: 0.05, rw: 0.06, rb: 0.03 }, q: f => sstep(0.5, 0.95, f), cuts: [-0.95, -2.34], topZ: [0.945, 0.915], nT: [4, 6, 9],
        bump: (x, z) => x < -0.95 && x > -2.34 && Math.abs(z) < 0.93 ? -0.4 : 0.07*sstep(0.72, 0.6, Math.abs(z))*sstep(0.8, 0.95, x)*sstep(2.42, 2.15, x) };
      loft(pa, tr, A, d, D);
      const P = [[0.92, 3.0], [0.36, 3.64], [-0.66, 3.67], [-0.88, 3.0]], cab = { prof: P, base: 2.98, w: sp([[-0.9, 1.04], [0.92, 1.03]]), tum: 0.22, tumC: 0.06, r: 0.1, crown: 0.04, pr: 0.14, bow: sp([[-0.9, -0.03], [-0.6, 0], [0.35, 0], [0.92, 0.1]]) };
      loft(pa, tr, A, cab, D);
      winTop(tr, cab, P[0], P[1], 0.12, 0.88, 0.95, 0.95, D); winTop(tr, cab, P[2], P[3], 0.18, 0.72, 0.9, 0.9, D); winSide(tr, cab, 3.1, 3.5, -0.62, 0.7, -0.52, 0.4, D);
      tr.add(cbox(1.36, 0.03, 1.8, 0.01, null, 0), { m: T(-1.64, 2.64, 0), c: 0x17181b }); if (D) for (let z = -0.7; z <= 0.71; z += 0.2) tr.add(cbox(1.3, 0.03, 0.07, 0.01), { m: T(-1.64, 2.665, z), c: 0x292b30 });
      // bed roll bar with lamps, roof light bar, blower through the hood, exhaust stacks
      for (const x of [-1.12, -1.32]) tr.add(tube([[x, 2.66, 0.85], [x, 3.5, 0.8], [x, 3.78, 0.6], [x, 3.8, 0], [x, 3.78, -0.6], [x, 3.5, -0.8], [x, 2.66, -0.85]], 0.05, D ? 8 : 4, D ? 24 : 8), { c: 0xd5dae0, k: "chrome" });
      if (D) tr.add(tube([[-1.32, 3.6, 0.76], [-1.8, 3.2, 0.8], [-2.26, 2.68, 0.82]], 0.045, 7, 8), { c: 0xd5dae0, k: "chrome", mir: true });
      for (const z of [0.18, 0.52]) lamp(tr, -1.02, 3.92, z, 0.115, D, 0, true, true);
      if (D) { tr.add(cbox(0.7, 0.2, 0.5, 0.04), { m: T(1.55, 3.12, 0), c: 0xb9bfc6, k: "alu" }); for (let i = 0; i < 5; i++) tr.add(cbox(0.03, 0.22, 0.52, 0.01), { m: T(1.3 + i*0.12, 3.13, 0), c: 0x8d949c, k: "alu" }); tr.add(cyl([1.95, 3.13, 0], [2.02, 3.13, 0], 0.13, 14), { c: 0x202226, k: "steel" }); }
      tr.add(cbox(0.5, 0.2, 0.56, 0.05, v => { if (v.x < 0) v.y *= 0.55; }, D), { m: T(1.52, 3.3, 0), c: ANO.monster, k: "ano" }); tr.add(cbox(0.02, 0.13, 0.46, 0.005, null, 0), { m: T(1.772, 3.3, 0), c: 0x050505 });
      // face: grille, twin round lamps, push bar
      tr.add(cbox(0.06, 0.34, 1.2, 0.03, null, D), { m: T(2.57, 2.5, 0), c: 0xffffff, uv: "mesh", k: "gloss" }); if (D) { tr.add(cbox(0.05, 0.05, 1.96, 0.02, v => { v.x -= v.z*v.z*0.06; }), { m: T(2.61, 2.69, 0), c: 0xd5dae0, k: "chrome" }); tr.add(cbox(0.05, 0.05, 1.96, 0.02, v => { v.x -= v.z*v.z*0.06; }), { m: T(2.61, 2.31, 0), c: 0xd5dae0, k: "chrome" }); }
      tr.add(cbox(0.06, 0.3, 0.36, 0.04, null, D), { m: T(2.53, 2.5, 0.8), c: 0x101113, k: "gloss", mir: true }); lamp(tr, 2.555, 2.5, 0.8, 0.125, D, 0.0);
      tr.add(tube([[2.3, 2.12, 0.82], [2.66, 2.14, 0.7], [2.72, 2.15, 0], [2.66, 2.14, -0.7], [2.3, 2.12, -0.82]], 0.075, D ? 8 : 4, D ? 18 : 6), { c: 0xd5dae0, k: "chrome" }); tr.add(tube([[-2.3, 2.16, 0.86], [-2.6, 2.17, 0.7], [-2.64, 2.18, 0], [-2.6, 2.17, -0.7], [-2.3, 2.16, -0.86]], 0.07, D ? 8 : 4, D ? 16 : 6), { c: 0xd5dae0, k: "chrome" });
      if (D) tr.add(cbox(0.16, 0.24, 0.12, 0.04), { m: T(0.62, 3.2, 1.2), c: 0xd5dae0, k: "chrome", mir: true });
      // tube frame, axles, body posts, links
      const cy = 1.4; for (const z of [0.5]) { tr.add(tube([[2.1, cy + 0.35, z*0.8], [0.9, cy - 0.05, z], [-0.9, cy - 0.05, z], [-2.1, cy + 0.35, z*0.8]], 0.065, D ? 8 : 4, D ? 20 : 6), { c: ANO.monster, k: "gloss", mir: true }); tr.add(tube([[2.1, cy + 0.4, z*0.8], [1.0, cy + 0.62, z], [-1.0, cy + 0.62, z], [-2.1, cy + 0.4, z*0.8]], 0.055, D ? 8 : 4, D ? 20 : 6), { c: ANO.monster, k: "gloss", mir: true });
        if (D) for (const [a, b] of [[-0.95, -0.3], [-0.3, 0.35], [0.35, 1.0]]) tr.add(cyl([a, cy - 0.04, z], [b, cy + 0.62, z], 0.042, 6), { c: ANO.monster, k: "gloss", mir: true }); }
      for (const x of [1.0, -1.0]) tr.add(cyl([x, cy + 0.5, 0.5], [x, 2.7, 0.62], 0.045, 6), { c: 0xb9bfc6, k: "alu", mir: true });
      k.tail.add(cbox(0.05, 0.34, 0.16, 0.03, null, D), { m: T(-2.46, 2.66, 0.94), mir: true }); carWing(k, null);
      if (D) tr.add(cbox(0.03, 0.16, 0.5, 0.01), { m: T(-2.66, 2.36, 0), c: 0xffffff, uv: "plate", k: "gloss" });
    },
    stadium(k) {
      const { D, tr, pa, A } = k; k.bump = 2.5; k.bumpW = 1.15; k.twW = 0.62;
      const d = { xF: 2.36, xR: -2.3, mid: 1.0, tl: 0.1, tt: 0.05, r: 0.1, crease: 0.025, creaseY: 1.15, w: sp([[-2.3, 0.74], [-1.5, 0.82], [-0.5, 0.92], [0.3, 0.9], [0.9, 0.66], [1.4, 0.5], [2.36, 0.4]]),
        ys: sp([[-2.3, 1.62], [-1.0, 1.56], [0.4, 1.44], [1.4, 1.18], [2.36, 0.86]]), yc: sp([[-2.3, 1.6], [-1, 1.56], [0.4, 1.5], [1.4, 1.25], [2.36, 0.9]]), b: sp([[-2.3, 0.95], [-1.6, 0.78], [0, 0.56], [1.2, 0.56], [2.36, 0.62]]),
        front: { rx: 0.22, ry: 0.12, rw: 0.14, rb: 0.03 }, rear: { rx: 0.08, ry: 0.04, rw: 0.05 }, q: f => sstep(0.5, 1, f), cuts: [-1.16, -2.18], topZ: [0.655, 0.625], nT: [4, 6, 9], bump: (x, z) => x < -1.16 && x > -2.18 && Math.abs(z) < 0.64 ? -0.3 : 0 };
      loft(pa, tr, A, d, D);
      const P = [[0.86, 1.42], [0.1, 2.04], [-0.74, 2.07], [-1.08, 1.52]], cab = { prof: P, base: 1.42, w: sp([[-1.08, 0.8], [0, 0.84], [0.86, 0.68]]), tum: 0.24, tumC: 0.06, r: 0.1, crown: 0.045, pr: 0.16, bow: sp([[-1.08, -0.05], [-0.7, 0], [0.1, 0], [0.86, 0.14]]) };
      loft(pa, tr, A, cab, D); winTop(tr, cab, P[0], P[1], 0.14, 0.88, 0.92, 0.92, D); winTop(tr, cab, P[2], P[3], 0.2, 0.74, 0.86, 0.86, D); winSide(tr, cab, 1.56, 1.9, -0.78, 0.5, -0.66, 0.14, D);
      tr.add(cbox(1.0, 0.03, 1.26, 0.01, null, 0), { m: T(-1.67, 1.31, 0), c: 0x17181b }); if (D) for (let z = -0.48; z <= 0.49; z += 0.16) tr.add(cbox(0.96, 0.03, 0.06, 0.01), { m: T(-1.67, 1.335, z), c: 0x292b30 });
      tr.add(tube([[-1.22, 1.35, 0.6], [-1.2, 2.0, 0.58], [-1.2, 2.18, 0.42], [-1.2, 2.2, 0], [-1.2, 2.18, -0.42], [-1.2, 2.0, -0.58], [-1.22, 1.35, -0.6]], 0.04, D ? 7 : 4, D ? 22 : 8), { c: 0x1a1b1e }); if (D) tr.add(tube([[-1.2, 2.08, 0.5], [-1.7, 1.75, 0.54], [-2.1, 1.38, 0.56]], 0.035, 6, 8), { c: 0x1a1b1e, mir: true });
      carWing(k, { x: -2.3, y: 2.22, len: 0.74, w: 1.95, h: 0.78, post: [0.34], px: 0.24 });
      // side nerf bars, hood scoop, lights
      tr.add(tube([[0.78, 0.62, 0.55], [0.6, 0.62, 1.1], [0.35, 0.62, 1.26], [-0.32, 0.62, 1.26], [-0.55, 0.62, 1.1], [-0.72, 0.62, 0.6]], 0.05, D ? 8 : 4, D ? 22 : 8), { c: 0x1d1f23, mir: true }); if (D) { tr.add(cbox(0.82, 0.03, 0.46, 0.01), { m: T(0.02, 0.6, 1.02), c: 0xffffff, uv: "mesh", mir: true }); }
      addPaint(pa, A, cbox(0.52, 0.16, 0.44, 0.05, v => { if (v.x < 0) v.y = Math.min(v.y, -0.02); }, D), T(1.12, 1.4, 0, 0, 0, -0.2)); tr.add(cbox(0.02, 0.1, 0.34, 0.006, null, 0), { m: T(1.375, 1.36, 0, 0, 0, -0.2), c: 0x050505 });
      tr.add(cbox(0.05, 0.15, 0.36, 0.02, null, D), { m: T(2.37, 0.74, 0), c: 0xffffff, uv: "mesh", k: "gloss" }); lamp(tr, 2.33, 0.78, 0.29, 0.068, D, 0.15);
      k.tail.add(cbox(0.04, 0.24, 0.12, 0.02, null, D), { m: T(-2.31, 1.36, 0.62), mir: true }); if (D) tr.add(cbox(0.03, 0.16, 0.46, 0.01), { m: T(-2.37, 1.16, 0), c: 0xffffff, uv: "plate", k: "gloss" });
    },
    open(k, g) {     // buggy and truggy: cab-forward, exposed wheels
      const { D, tr, pa, A, s } = k, X = g.X, Y = g.Y, Z = g.Z, X2 = a => a.map(p => [p[0]*X, p[1]]), y = v => g.y0 + (v - 0.42)*Y, YS = a => a.map(p => [p[0]*X, y(p[1])]), WS = a => a.map(p => [p[0]*X, p[1]*Z]);
      k.bump = s.wx[0] + 0.86; k.bumpY = -0.12; k.bumpW = 0.95*Z; k.twW = 0.55*Z;
      const d = { xF: 2.12*X, xR: -1.86*X, mid: y(0.72), tl: 0.12, tt: 0.05, r: 0.1, w: sp(WS([[-1.86, 0.3], [-1.3, 0.38], [-0.6, 0.52], [0.2, 0.56], [0.85, 0.46], [1.4, 0.33], [2.12, 0.24]])),
        ys: sp(YS([[-1.86, 0.98], [-1.1, 1.08], [-0.2, 1.06], [0.6, 0.98], [1.4, 0.84], [2.12, 0.6]])), yc: sp(YS([[-1.86, 1.02], [-1.1, 1.12], [-0.2, 1.1], [0.6, 1.04], [1.4, 0.92], [2.12, 0.66]])), b: sp(YS([[-1.86, 0.62], [-1.2, 0.5], [-0.4, 0.42], [1.2, 0.42], [2.12, 0.46]])),
        front: { rx: 0.2, ry: 0.08, rw: 0.1, rb: 0.04 }, rear: { rx: 0.08, ry: 0.03, rw: 0.04 }, q: f => sstep(0.3, 1, f), nT: [2, 4, 7] };
      loft(pa, tr, A, d, D);
      const P = g.prof.map(p => [p[0]*X, y(p[1])]), cab = { prof: P, base: y(0.96), w: sp(WS(g.cw)), tum: 0.34, tumC: 0.1, r: 0.09, crown: 0.05, pr: 0.16, bow: sp([[-1.8*X, 0], [0.2*X, 0], [1.2*X, 0.14]]) };
      loft(pa, tr, A, cab, D); winTop(tr, cab, P[0], P[1], 0.16, 0.86, 0.9, 0.88, D);
      winSide(tr, cab, y(1.1), y(g.wy), g.sw[0]*X, g.sw[1]*X, g.sw[2]*X, g.sw[3]*X, D);
      // side pods with intakes
      const pod = cbox(1.5*X, 0.42*Y, 0.52*Z, 0.07, v => { const t = v.x/(1.5*X) + 0.5; if (v.y > 0) { v.y *= lerp(1.15, 0.5, sstep(0.25, 1, t)); v.z -= 0.05*Z; } v.z *= lerp(0.72, 1, sstep(-0.1, 0.35, t))*lerp(1, 0.72, sstep(0.6, 1, t)); }, D); addPaint(pa, A, pod, T(0.08*X, y(0.66), 0.74*Z), true);
      if (D) { tr.add(cbox(0.36*X, 0.02, 0.26*Z, 0.006), { m: T(-0.3*X, y(0.9), 0.74*Z), c: 0x55585e, uv: "vent", mir: true }); tr.add(cbox(1.56*X, 0.06, 0.12, 0.02), { m: T(0.08*X, y(0.45), 0.97*Z), c: 0x1a1b1e, mir: true });
        for (const x of [-0.75, -0.95, -1.15]) tr.add(cbox(0.1*X, 0.02, 0.2*Z, 0.006), { m: T(x*X, y(g.lou(x)) + 0.05, 0, 0, 0, 0.26), c: 0x090a0b }); }
      // shark fin, nose lights
      if (g.fin) addPaint(pa, A, plate([[-0.55*X, 0], [0.35*X, 0.0], [0.1*X, 0.1], [-0.42*X, 0.34*Y], [-0.6*X, 0.34*Y]], 0.03, 0.01, D), T(-1.15*X, y(1.2), 0));
      tr.add(cbox(0.1, 0.09*Y, 0.32*Z, 0.03, null, D), { m: T(2.13*X, y(0.55), 0), c: 0x0b0c0e, k: "gloss" }); lamp(tr, 2.16*X, y(0.555), 0.09*Z, 0.045*Y, D);
      carWing(k, { x: s.wx[1] - 0.55*X, y: g.wingY, len: 0.86*X, w: g.wingW, h: g.wingY - s.wrR*1.45, post: [0.26*Z], px: 0.3 });
      if (D) { for (const z of [-0.12, 0.12]) tr.add(cyl([-1.7*X, y(0.95), z*Z], [s.wx[1] - 0.5*X, g.wingY - 0.1, z*Z], 0.03, 6), { c: 0xcdd3d9, k: "steel" }); }
      k.tail.add(cbox(0.05, 0.08*Y, 0.36*Z, 0.02, null, D), { m: T(-1.88*X, y(0.86), 0) });
    },
    buggy(k) { BUILD.open(k, { X: 1, Y: 1, Z: 1, y0: 0.46, prof: [[1.18, 0.95], [0.46, 1.5], [-0.22, 1.56], [-1.8, 1.04]], cw: [[-1.8, 0.24], [-0.9, 0.36], [-0.1, 0.47], [0.5, 0.46], [1.18, 0.36]], wy: 1.38, sw: [-0.52, 0.72, -0.2, 0.42], fin: true, wingY: 2.0, wingW: 1.9, lou: x => 1.42 + (x + 0.65)*0.33 }); },
    truggy(k) { BUILD.open(k, { X: 1.17, Y: 1.22, Z: 1.12, y0: 0.62, prof: [[1.3, 0.92], [0.62, 1.54], [-0.42, 1.6], [-0.95, 1.2], [-1.8, 1.04]], cw: [[-1.8, 0.28], [-0.95, 0.44], [-0.1, 0.52], [0.6, 0.5], [1.3, 0.38]], wy: 1.42, sw: [-0.66, 0.82, -0.42, 0.52], fin: false, wingY: 2.42, wingW: 2.3, lou: x => 1.16 + (x + 0.95)*0.18 }); },
  };
  // ---------- tools for the newer cars ----------
  // k.late: painted parts with a flat colour (tubes, wings...). 0 body colour, 1 second colour, 2 accent, 3 dark
  function flat(k, g, sw, m, mir) { const u = g.attributes.uv, n = g.attributes.position.count, a = new Float32Array(n*2); for (let i = 0; i < n; i++) { a[i*2] = 0.015; a[i*2+1] = 1 - (sw + 0.5)*0.028; } if (u) g = g.clone(); g.setAttribute("uv", new THREE.BufferAttribute(a, 2)); k.late.add(g, { rawUv: true, m, mir }); }
  // a patch that lies exactly on the body: corners in the view plane (y: from above x,z | z: from the side x,y | X / N: from the front / back z,y)
  function skin(k, ax, q, na, nb, off = 0.012, src = k.pa) {
    const P = src.p, I = src.i, X = { y: [0, 2, 1, 1], z: [0, 1, 2, 1], X: [2, 1, 0, 1], N: [2, 1, 0, -1] }[ax], [ia, ib, ic, sg] = X;
    const hit = (a, b) => { let best = -1e9; for (let t = 0; t < I.length; t += 3) { const p = I[t]*3, r = I[t+1]*3, s = I[t+2]*3, a0 = P[p+ia] - a, a1 = P[r+ia] - a, a2 = P[s+ia] - a; if ((a0 > 0 && a1 > 0 && a2 > 0) || (a0 < 0 && a1 < 0 && a2 < 0)) continue; const b0 = P[p+ib] - b, b1 = P[r+ib] - b, b2 = P[s+ib] - b, w0 = a1*b2 - a2*b1, w1 = a2*b0 - a0*b2, w2 = a0*b1 - a1*b0, W0 = w0 + w1 + w2; if (Math.abs(W0) < 1e-12 || w0*W0 < 0 || w1*W0 < 0 || w2*W0 < 0) continue; best = Math.max(best, sg*(w0*P[p+ic] + w1*P[r+ic] + w2*P[s+ic])/W0); } return best; };
    const ca = (q[0][0] + q[1][0] + q[2][0] + q[3][0])/4, cb = (q[0][1] + q[1][1] + q[2][1] + q[3][1])/4, pos = [], uv = [], id = [];
    for (let i = 0; i <= na; i++) for (let j = 0; j <= nb; j++) { const u = i/na, v = j/nb, a = lerp(lerp(q[0][0], q[1][0], u), lerp(q[3][0], q[2][0], u), v), b = lerp(lerp(q[0][1], q[1][1], u), lerp(q[3][1], q[2][1], u), v); let h = hit(a, b); for (let t = 1; h < -1e8 && t <= 16; t++) h = hit(lerp(a, ca, t/16), lerp(b, cb, t/16)); if (h < -1e8) h = 0;
      const p = [0, 0, 0]; p[ia] = a; p[ib] = b; p[ic] = sg*(h + off); pos.push(...p); uv.push(u, v); }
    for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) { const a = i*(nb + 1) + j, b = a + nb + 1; id.push(a, b, b + 1, a, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals();
    let s = 0; const N2 = g.attributes.normal; for (let i = 0; i < N2.count; i++) s += N2.array[i*3 + ic]; if (s*sg < 0) { for (let i = 0; i < id.length; i += 3) { const t = id[i]; id[i] = id[i+1]; id[i+1] = t; } g.setIndex(id); g.computeVertexNormals(); } return g;
  }
  const rect = (a0, a1, b0, b1) => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
  // the same, but wearing the livery
  function livSkin(k, ax, q, na, nb, off, src) { const g = skin(k, ax, q, na, nb, off, src), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, ...(ax === "z" ? uSide(k.A, p.getX(i), p.getY(i), true) : uTop(k.A, p.getX(i), p.getZ(i)))); k.late.add(g, { rawUv: true }); }
  const bar = (k, pts, r, n) => tube(pts, r, [4, 6, 9][k.D], Math.max(2, Math.round((n || pts.length*4)*[0.5, 0.8, 1.2][k.D])));
  const both = pts => [...pts, ...pts.slice(0, -1).reverse().map(p => [p[0], p[1], -p[2]])];   // half a hoop, ends on the centre line
  function spare(k, m, front = false) { k.tr.merge(wheelGeo(k.s, front, k.D, k.look.wheels), m); }
  // flat wing plane without end plates, used for second decks, front wings and lips
  function foil(k, o, sw = 3) { const D = k.D, nz = D ? 10 : 4, nc = [1, 3, 5][D], S1 = new Soup(), f = (i, j, t2) => { const t = i/nc, z = o.w*(j/nz - 0.5), e = Math.abs(z)/(o.w/2), len = o.len*(1 - (o.tap || 0)*e); return [o.x + len/2 - len*t - (o.sweep || 0)*e*e, o.y + (o.dih || 0)*e*e + Math.sin(t*Math.PI)*0.06*len + (o.kick ?? 0.35)*t*t*len - t2*(1 - t*0.7), z]; };
    grid(S1, nc, nz, (i, j) => f(i, j, 0)); grid(S1, nc, nz, (i, j) => f(i, j, o.th || 0.035), true); weld(S1, 0.7); flat(k, S1.geo0(), sw); }
  // wing choice: 0 as designed, 1 low swept sport wing, 2 tall double-deck big wing
  const WALT = {
    falcon: [{ x: -2.4, y: 2.3, len: 0.5, w: 2.2, h: 0.5, post: [0.7], px: 0.2 }, { x: -2.4, y: 2.8, len: 0.66, w: 2.4, h: 0.98, post: [0.6], px: 0.24 }],
    ridge: [{ x: -2.3, y: 3.2, len: 0.5, w: 2.1, h: 0.34, post: [0.8], px: 0.2 }, { x: -2.3, y: 3.66, len: 0.66, w: 2.3, h: 0.82, post: [0.8], px: 0.24 }],
    outlaw: [{ x: -2.3, y: 2.52, len: 0.46, w: 2.1, h: 0.46, post: [0.7], px: 0.16 }, { x: -2.34, y: 2.86, len: 0.62, w: 2.3, h: 0.8, post: [0.62], px: 0.2 }],
    phantom: [{ x: -2.5, y: 1.72, len: 0.5, w: 2.1, h: 0.4, post: [0.6], px: 0.2 }, { x: -2.55, y: 2.3, len: 0.66, w: 2.3, h: 0.95, post: [0.5], px: 0.24 }],
    fang: [{ x: -2.7, y: 2.2, len: 0.5, w: 2.4, h: 0.4, post: [0.8], px: 0.2 }, { x: -2.7, y: 2.55, len: 0.7, w: 2.5, h: 0.75, post: [0.66], px: 0.24 }],
    rboss: [{ x: -1.95, y: 3.3, len: 0.5, w: 2.1, h: 0.36, post: [0.8], px: 0.3 }, { x: -2.0, y: 3.75, len: 0.66, w: 2.3, h: 0.82, post: [0.8], px: 0.36 }],
    sct: [{ x: -2.42, y: 2.24, len: 0.5, w: 2.3, h: 0.3, post: [0.9], px: 0.12 }, { x: -2.3, y: 2.78, len: 0.62, w: 2.3, h: 0.86, post: [0.8], px: 0.12 }],
    monster: [{ x: -2.3, y: 3.28, len: 0.5, w: 2.1, h: 0.34, post: [0.8], px: 0.12 }, { x: -2.25, y: 3.75, len: 0.66, w: 2.3, h: 0.86, post: [0.8], px: 0.16 }],
    baja: [{ x: -2.5, y: 2.5, len: 0.5, w: 2.3, h: 0.42, post: [0.92], px: 0.14 }, { x: -2.45, y: 3.05, len: 0.66, w: 2.5, h: 0.95, post: [0.92], px: 0.16 }],
    rail: [{ x: -1.5, y: 2.66, len: 0.6, w: 1.6, h: 0.62, post: [0.36], px: 0.4 }, { x: -1.75, y: 2.95, len: 0.8, w: 2.1, h: 0.95, post: [0.36], px: 0.42 }],
    muscle: [{ x: -2.3, y: 1.98, len: 0.46, w: 2.2, h: 0.4, post: [0.8], px: 0.16 }, { x: -2.34, y: 2.3, len: 0.6, w: 2.2, h: 0.7, post: [0.62], px: 0.2 }],
    copper: [{ x: -2.5, y: 1.96, len: 0.46, w: 2.2, h: 0.42, post: [0.76], px: 0.16 }, { x: -2.54, y: 2.3, len: 0.62, w: 2.26, h: 0.76, post: [0.64], px: 0.2 }],
  };
  // a round headlight that lies in the fender: ring, lens and four small lights. up: how far it looks up, out: how far to the side
  const roundLamp = (k, x, y, z, r, up, out, o = {}) => { const n = k.D ? 20 : 10, m = T(x, y, z, 0, -out, up, 1), disc = (rr, th, dx, c) => k.tr.add(new THREE.SphereGeometry(1, n, k.D ? 10 : 6).scale(th, rr*(o.tall || 1), rr), { m: m.clone().multiply(T(dx, 0, 0)), ...c, mir: true });
    disc(r, r*0.34, 0, o.ring || BLK); disc(r*0.86, r*0.34, r*0.07, o.lens || { c: 0xb9cad8, k: "bright" }); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.tr.add(new THREE.SphereGeometry(r*0.17, 8, 6), { m: m.clone().multiply(T(r*0.35, a*r*0.3*(o.tall || 1), b*r*0.3)), c: 0xffffff, k: "lamp", mir: true }); };
  function carWing(k, base) {
    if (NO_WING[k.s.id]) return;
    const o = k.look.wing, alt = WALT[k.s.id]; if (!base && (!o || !alt)) return; const { tr, A, D } = k, w = base || alt[o - 1];
    if (!o) return wing(k.wing, tr, A, w, D);
    if (o === 2) { const up = base ? 0.14 : 0, b = { ...w, y: w.y + up, h: w.h + up, w: w.w*1.06, len: w.len*1.04 }; wing(k.wing, tr, A, b, D); foil(k, { x: b.x - b.len*0.2, y: b.y + 0.3, len: b.len*0.5, w: b.w*0.985, kick: 0.5 }, 3); for (const z of [-0.18, 0.18]) tr.add(cbox(0.1, 0.28, 0.03, 0.008, null, D), { m: T(b.x - b.len*0.1, b.y + 0.2, z*b.w), c: 0x17181b }); return; }
    const lo = base ? Math.min(0.26, w.h*0.42) : 0, y = w.y - lo, h = w.h - lo, len = w.len*(base ? 0.74 : 1); foil(k, { x: w.x, y, len, w: w.w*0.98, sweep: 0.3, dih: 0.07, tap: 0.35, th: 0.05 }, k.A.sw ? 0 : 3); if (k.A.sw) foil(k, { x: w.x - len*0.43, y: y + len*0.24, len: 0.06, w: w.w*0.9, sweep: 0.29, dih: 0.07, kick: 1.2, th: 0.03 }, 2);
    for (const s of w.post || [0.32]) tr.add(plate([[-0.12, 0], [0.1, 0], [0.0, h], [-0.16, h]], 0.05, 0.01, D), { m: T(w.x + (w.px ?? 0.2), y - h + 0.03, s), c: 0x17181b, mir: true });
  }
  function blower(k, x, y, z = 0, s = 1, col = null) {   // supercharger with a butterfly scoop
    const { tr, D } = k, m = (a, b, c = 0) => T(x + a*s, y + b*s, z + c*s, 0, 0, 0, s), ano = col ?? ANO[k.s.id];
    tr.add(cbox(0.78, 0.2, 0.5, 0.04, null, D), { m: m(0, 0.1), c: 0xc3c9d0, k: "alu" }); if (D) for (let i = 0; i < 6; i++) tr.add(cbox(0.035, 0.22, 0.53, 0.01, null, D === 2 ? 1 : 0), { m: m(-0.3 + i*0.12, 0.11), c: 0x8d949c, k: "alu" });
    tr.add(cyl([x + 0.4*s, y + 0.1*s, z], [x + 0.5*s, y + 0.1*s, z], 0.15*s, D ? 16 : 8), { c: 0x202226, k: "steel" }); tr.add(cbox(0.05, 0.42, 0.1, 0.01, null, 0), { m: m(0.46, -0.08), c: 0x0c0c0d, k: "rubber" });
    tr.add(cbox(0.56, 0.2, 0.52, 0.06, v => { if (v.x < 0) v.y = v.y > 0 ? v.y*0.4 : v.y; }, D), { m: m(0.02, 0.32), c: ano, k: "ano" }); for (const q of [-0.16, 0, 0.16]) tr.add(cyl([x + 0.29*s, y + 0.325*s, z + q*s], [x + 0.312*s, y + 0.325*s, z + q*s], 0.07*s, D ? 12 : 6), { c: 0x060607 });
  }
  const hoopLamp = (k, x, y, z, r) => lamp(k.tr, x, y, z, r, k.D, 0, true, true);

  Object.assign(BUILD, {
    baja(k) {
      const { D, tr, pa, A, s } = k; k.bump = 0; k.chW = 0.5; k.twW = 0.62;
      const d = { xF: 2.86, xR: -2.74, mid: 1.6, tl: 0.1, tt: 0.05, r: 0.15, crease: 0.04, creaseY: 1.78, w: sp([[-2.74, 1.34], [-1.65, 1.56], [-0.6, 1.3], [0.4, 1.28], [1.6, 1.55], [2.4, 1.4], [2.86, 1.12]]),
        ys: sp([[-2.74, 2.18], [-1.65, 2.27], [-0.5, 2.06], [0.5, 2.05], [1.6, 2.24], [2.3, 2.02], [2.86, 1.66]]), yc: sp([[-2.74, 2.16], [-1.2, 2.1], [0.7, 2.04], [1.5, 1.94], [2.2, 1.78], [2.86, 1.52]]), b: sp([[-2.74, 1.62], [-2.4, 1.4], [-0.5, 0.92], [0.5, 0.92], [2.4, 1.12], [2.86, 1.2]]),
        arches: [{ x: 1.6, y: 0.92, rx: 1.12, ry: 1.02, fl: 0.13, fw: 0.2 }, { x: -1.65, y: 0.92, rx: 1.12, ry: 1.02, fl: 0.13, fw: 0.2 }], front: { rx: 0.26, ry: 0.16, rw: 0.26, rb: 0.05 }, rear: { rx: 0.12, ry: 0.06, rw: 0.1, rb: 0.03 }, q: f => sstep(0.46, 0.74, f), cuts: [-1.2, -2.58], topZ: [0.98, 0.95], nT: [4, 6, 10],
        bump: (x, z) => (x < -1.2 && x > -2.58 && Math.abs(z) < 0.97 ? -0.42 : 0) + 0.07*sstep(0.6, 0.5, Math.abs(z))*sstep(0.8, 1.0, x)*sstep(2.6, 2.2, x) };
      loft(pa, tr, A, d, D);
      const P = [[1.05, 2.0], [0.34, 2.72], [-0.72, 2.76], [-1.06, 2.04]], cab = { prof: P, base: 1.98, w: sp([[-1.06, 1.14], [0, 1.18], [1.05, 1.08]]), tum: 0.24, tumC: 0.08, r: 0.1, crown: 0.045, pr: 0.15, bow: sp([[-1.06, -0.05], [-0.7, 0], [0.3, 0], [0.7, 0.12], [1.05, 0.17]]) };
      loft(pa, tr, A, cab, D); winTop(tr, cab, P[0], P[1], 0.12, 0.88, 0.94, 0.94, D); winTop(tr, cab, P[2], P[3], 0.18, 0.74, 0.84, 0.84, D); winSide(tr, cab, 2.14, 2.56, -0.74, 0.7, -0.62, 0.3, D);
      // bed: floor, two spare tyres, cage that runs from the roof down to the tail
      tr.add(cbox(1.36, 0.03, 1.94, 0.01, null, 0), { m: T(-1.89, 1.7, 0), c: 0x17181b });
      for (const [x, y] of [[-1.56, 2.18], [-2.02, 2.1]]) spare(k, new THREE.Matrix4().makeTranslation(x, y, 0).multiply(new THREE.Matrix4().makeRotationZ(-0.62)).multiply(new THREE.Matrix4().makeRotationY(-Math.PI/2)).multiply(new THREE.Matrix4().makeScale(0.8, 0.8, 0.62)));
      const hoop = bar(k, both([[-1.18, 1.75, 0.98], [-1.14, 2.5, 0.92], [-1.12, 2.9, 0.74], [-1.12, 2.95, 0]]), 0.052, 26); tr.add(hoop, { c: 0x1a1b1e }); tr.add(bar(k, [[-1.12, 2.82, 0.8], [-1.75, 2.62, 0.86], [-2.36, 2.24, 0.92], [-2.5, 1.8, 0.94]], 0.045, 12), { c: 0x1a1b1e, mir: true });
      tr.add(bar(k, both([[-1.86, 2.57, 0.87], [-1.88, 2.6, 0]]), 0.04, 6), { c: 0x1a1b1e }); if (D) { tr.add(bar(k, [[-1.14, 2.0, 0.95], [-1.84, 2.55, 0.86]], 0.034, 2), { c: 0x1a1b1e, mir: true }); tr.add(cbox(0.06, 0.06, 1.5, 0.015), { m: T(-1.8, 2.53, 0), c: ANO.baja, k: "ano" }); }
      // roof light bar, front bumper with big lamps, skid plate
      tr.add(cbox(0.14, 0.17, 1.72, 0.04, v => { v.x -= v.z*v.z*0.13; }, D), { m: T(0.3, 2.9, 0), c: 0x121316 }); for (let i = 0; i < 4; i++) { const z = 0.1 + i*0.205; tr.add(new THREE.PlaneGeometry(0.18, 0.115).rotateY(Math.PI/2), { m: T(0.376 - z*z*0.13, 2.9, z, 0, -z*0.26, 0), c: 0xfff6e0, k: "lamp", uv: "lens", mir: true }); } tr.add(cbox(0.1, 0.14, 0.05, 0.01, null, 0), { m: T(0.22, 2.78, 0.6), c: 0x121316, mir: true });
      tr.add(bar(k, both([[2.3, 0.98, 0.5], [2.95, 1.12, 0.66], [3.06, 1.36, 0.62], [3.08, 1.4, 0]]), 0.055, 18), { c: 0x1a1b1e }); tr.add(bar(k, both([[2.96, 1.12, 0.66], [3.0, 1.06, 0]]), 0.045, 6), { c: 0x1a1b1e }); for (const z of [0.24]) lamp(tr, 3.12, 1.22, z, 0.17, D, 0, true, true);
      tr.add(plate([[-0.46, -0.42], [0.5, -0.5], [0.62, 0], [0.5, 0.5], [-0.46, 0.42]], 0.035, 0.01, D), { m: T(2.55, 0.92, 0, -Math.PI/2, -0.34, 0), c: 0xaab2bb, k: "alu" });
      // face, hood vents, tail
      tr.add(skin(k, "X", rect(-0.86, 0.86, 1.26, 1.47), 8, 2), { c: 0xffffff, uv: "mesh", k: "gloss" }); tr.add(skin(k, "X", [[0.68, 1.5], [1.08, 1.5], [1.06, 1.66], [0.72, 1.6]], 4, 2, 0.02), { c: 0x0a0b0d, k: "gloss", mir: true }); tr.add(skin(k, "X", [[0.74, 1.53], [1.03, 1.535], [1.02, 1.6], [0.76, 1.57]], 4, 1, 0.032), { c: 0xf4f9ff, k: "lamp", mir: true });
      if (D) { tr.add(skin(k, "y", [[1.05, 0.2], [1.62, 0.2], [1.62, 0.48], [1.05, 0.52]], 4, 2, 0.014), { c: 0x6a6d73, uv: "vent", mir: true }); for (let i = 0; i < 3; i++) tr.add(skin(k, "z", [[0.86 - i*0.13, 1.62], [0.93 - i*0.13, 1.62], [0.86 - i*0.13, 1.9], [0.79 - i*0.13, 1.9]], 1, 3, 0.012), { c: 0x08090a, mir: true });
        tr.add(cbox(0.16, 0.12, 0.22, 0.04), { m: T(0.62, 2.24, 1.36), c: 0x141518, k: "gloss", mir: true }); tr.add(cbox(0.1, 0.04, 0.2, 0.012), { m: T(0.64, 2.2, 1.22), c: 0x141518, mir: true }); }
      tr.add(bar(k, both([[-2.5, 1.3, 0.62], [-2.86, 1.42, 0.72], [-2.9, 1.44, 0]]), 0.05, 12), { c: 0x1a1b1e }); tr.add(cbox(0.03, 0.62, 0.62, 0.01, null, 0), { m: T(-2.62, 1.08, 1.2, 0, 0, -0.12), c: 0x111112, k: "rubber", mir: true });
      tr.add(skin(k, "N", rect(0.96, 1.24, 1.68, 2.1), 2, 2, 0.012), { c: 0x08090a, k: "gloss", mir: true }); k.tail.add(skin(k, "N", rect(1.0, 1.2, 1.72, 2.06), 2, 2, 0.024), { mir: true }); if (D) tr.add(skin(k, "N", rect(-0.24, 0.24, 1.6, 1.74), 1, 1, 0.02), { c: 0xffffff, uv: "plate", k: "gloss" });
      carWing(k, null);
    },
    rail(k) {
      const { D, tr, pa, A, s } = k; k.bump = 0; k.noGuts = true; k.chW = 0.5; k.twW = 0.5; const dk = 0x1b1c1f;
      // nose cone
      const d = { xF: 2.72, xR: 1.02, mid: 1.05, tl: 0.1, tt: 0.05, r: 0.1, w: sp([[1.02, 0.5], [1.7, 0.4], [2.3, 0.27], [2.72, 0.2]]), ys: sp([[1.02, 1.36], [1.7, 1.24], [2.3, 1.06], [2.72, 0.92]]), yc: sp([[1.02, 1.42], [1.7, 1.3], [2.3, 1.1], [2.72, 0.95]]), b: sp([[1.02, 0.76], [2.0, 0.76], [2.72, 0.78]]), front: { rx: 0.16, ry: 0.07, rw: 0.07, rb: 0.03 }, rear: { rx: 0.02, ry: 0.0, rw: 0.0 }, nT: [2, 4, 6] };
      loft(pa, tr, A, d, D);
      // side panels, roof panel, dash
      addPaint(pa, A, plate([[-0.62, 0.02], [1.2, 0], [1.34, 0.3], [1.12, 0.62], [0.35, 0.66], [-0.1, 0.8], [-0.62, 0.84]], 0.045, 0.014, D), T(0, 0.74, 0.575, 0.05, 0.035, 0), true);
      addPaint(pa, A, cbox(1.0, 0.045, 0.94, 0.015, v => { v.y += 0.04*(1 - (v.z/0.47)**2) - (v.x > 0 ? 0.05 : 0); v.z *= 1 - (v.x + 0.5)*0.12; }, D), T(-0.02, 2.47, 0));
      tr.add(cbox(0.16, 0.3, 0.92, 0.05, null, D), { m: T(1.0, 1.28, 0, 0, 0, 0.35), c: 0x121316 });
      // the cage, painted in the body colour
      const R = 0.048, tb = (pts, n, r = R, sw = 0) => flat(k, bar(k, pts, r, n), sw, null, pts.at(-1)[2] !== 0 || pts[0][2] === 0 ? true : false), hoop = (pts, n) => flat(k, bar(k, both(pts), R*1.1, n), 0);
      hoop([[-0.56, 0.7, 0.56], [-0.58, 1.55, 0.66], [-0.62, 2.28, 0.54], [-0.64, 2.44, 0.36], [-0.64, 2.46, 0]], 26); hoop([[1.16, 1.36, 0.52], [0.86, 1.86, 0.5], [0.52, 2.32, 0.46], [0.46, 2.42, 0.32], [0.46, 2.44, 0]], 22);
      tb([[2.6, 0.84, 0.2], [1.5, 0.72, 0.42], [0.8, 0.7, 0.56], [-0.7, 0.7, 0.56], [-1.4, 0.8, 0.42], [-2.0, 1.0, 0.34]], 14); tb([[2.4, 1.1, 0.22], [1.2, 1.38, 0.52], [0.3, 1.5, 0.66], [-0.6, 1.58, 0.66], [-1.4, 1.42, 0.46], [-2.0, 1.1, 0.34]], 16);
      tb([[0.46, 2.4, 0.38], [-0.64, 2.43, 0.42]], 3); tb([[-0.62, 2.32, 0.5], [-1.2, 1.86, 0.46], [-1.66, 1.34, 0.4]], 8); tb([[-0.6, 1.58, 0.65], [-1.0, 1.1, 0.5], [-1.4, 0.8, 0.42]], 4, 0.036); if (D) { tb([[0.1, 1.5, 0.66], [-0.58, 2.02, 0.6]], 3, 0.036); flat(k, bar(k, both([[-1.66, 1.32, 0.4], [-1.68, 1.33, 0]]), 0.036, 4), 0); flat(k, bar(k, [[-0.62, 2.36, 0.42], [-0.58, 1.6, -0.6]], 0.034, 3), 0); }
      // two race seats, steering wheel
      for (const z of [0.27]) { tr.add(cbox(0.6, 0.12, 0.42, 0.05, null, D), { m: T(0.0, 0.94, z, 0, 0, 0.1), c: 0x17181b, mir: true }); tr.add(cbox(0.13, 0.86, 0.42, 0.05, v => { if (v.y > 0.2) v.z *= 0.72; }, D), { m: T(-0.36, 1.34, z, 0, 0, 0.2), c: 0x17181b, mir: true }); tr.add(cbox(0.03, 0.62, 0.05, 0.01, null, 0), { m: T(-0.24, 1.34, z + 0.09, 0, 0, 0.2), c: 0xd8231a, mir: true }); tr.add(cbox(0.03, 0.62, 0.05, 0.01, null, 0), { m: T(-0.24, 1.34, z - 0.09, 0, 0, 0.2), c: 0xd8231a, mir: true }); }
      if (D) { tr.add(new THREE.TorusGeometry(0.16, 0.024, 6, 18), { m: T(0.68, 1.42, 0.27, 0, Math.PI/2, 0).multiply(T(0, 0, 0, 0.4)), c: 0x0f1012 }); tr.add(cyl([0.68, 1.42, 0.27], [0.98, 1.3, 0.27], 0.025, 6), { c: 0x9aa1a8, k: "steel" }); }
      // big V8 hanging out the back: block, heads, intake trumpets, headers and upswept pipes
      const ex = -1.36, ey = 1.12; tr.add(cbox(0.86, 0.36, 0.42, 0.05, null, D), { m: T(ex, ey - 0.06, 0), c: 0x6d747c, k: "alu" }); tr.add(cbox(0.84, 0.2, 0.24, 0.05, null, D), { m: T(ex, ey + 0.2, 0.25, 0.7), c: ANO.rail, k: "ano", mir: true }); if (D) for (let i = 0; i < 4; i++) tr.add(cbox(0.07, 0.03, 0.2, 0.01, null, 0), { m: T(ex - 0.3 + i*0.2, ey + 0.29, 0.32, 0.7), c: 0xe8ecef, k: "bright", mir: true });
      tr.add(cbox(0.8, 0.12, 0.22, 0.03, null, D), { m: T(ex, ey + 0.26, 0), c: 0x2a2c30 }); for (let i = 0; i < 4; i++) { const x = ex - 0.3 + i*0.2; tr.add(cyl([x, ey + 0.3, 0.07], [x, ey + 0.55, 0.12], 0.045, D ? 10 : 5, 0.075), { c: 0xdfe4e9, k: "bright", mir: true }); if (D) { tr.add(new THREE.CircleGeometry(0.068, 10).rotateX(-Math.PI/2 + 0.2), { m: T(x, ey + 0.552, 0.121), c: 0x060607, mir: true }); tr.add(bar(k, [[x, ey + 0.12, 0.38], [x - 0.1, ey + 0.02, 0.52], [-1.9, ey - 0.02 + i*0.025, 0.5 + i*0.015]], 0.032, 6), { c: 0xb8a58c, k: "steel", mir: true }); } }
      tr.add(bar(k, [[-1.75, ey, 0.52], [-2.08, ey + 0.03, 0.5], [-2.3, ey + 0.3, 0.46], [-2.42, ey + 0.78, 0.42]], 0.075, 12), { c: 0xdfe4e9, k: "bright", mir: true }); if (D) tr.add(new THREE.CircleGeometry(0.066, 10).rotateX(-Math.PI/2), { m: T(-2.424, ey + 0.786, 0.418, 0, 0, 0.24), c: 0x050506, mir: true });
      tr.add(cbox(0.1, 0.5, 0.8, 0.03, null, D), { m: T(-0.86, 1.98, 0, 0, 0, -0.35), c: 0x1a1b1e }); tr.add(new THREE.PlaneGeometry(0.74, 0.44).rotateY(-Math.PI/2), { m: T(-0.915, 1.98, 0, 0, 0, -0.35), c: 0xffffff, uv: "mesh", k: "gloss" }); if (D) for (const z of [-0.19, 0.19]) tr.add(new THREE.TorusGeometry(0.16, 0.018, 5, 16).rotateY(Math.PI/2), { m: T(-0.93, 1.98, z, 0, 0, -0.35), c: ANO.rail, k: "ano" });
      // lights
      for (const z of [0.14, 0.38]) hoopLamp(k, 0.64, 2.54, z, 0.1); lamp(tr, 2.735, 0.9, 0.1, 0.06, D); tr.add(bar(k, both([[2.3, 0.72, 0.24], [2.92, 0.78, 0.36], [2.98, 0.8, 0]]), 0.05, 10), { c: dk });
      k.tail.add(cbox(0.05, 0.1, 0.22, 0.02, null, D), { m: T(-1.74, 1.34, 0.22), mir: true });
      carWing(k, null);
    },
    muscle(k) {
      const { D, tr, pa, A } = k; k.bump = 0; k.twW = 0.5; k.chW = 0.5;
      const d = { xF: 2.72, xR: -2.62, mid: 1.0, tl: 0.07, tt: 0.05, r: 0.1, crease: 0.04, creaseY: 1.24, w: sp([[-2.62, 1.16], [-1.5, 1.38], [-0.5, 1.17], [0.5, 1.16], [1.6, 1.28], [2.35, 1.2], [2.72, 1.12]]),
        ys: sp([[-2.62, 1.5], [-1.55, 1.75], [-0.5, 1.5], [0.6, 1.46], [1.6, 1.53], [2.3, 1.45], [2.72, 1.33]]), yc: sp([[-2.62, 1.53], [-1.5, 1.7], [0.6, 1.5], [1.6, 1.53], [2.3, 1.45], [2.72, 1.33]]), b: sp([[-2.62, 0.66], [-2.3, 0.56], [0, 0.42], [2.3, 0.46], [2.72, 0.52]]),
        arches: [{ x: 1.6, y: 0.66, rx: 0.86, ry: 0.74, fl: 0.1, fw: 0.2 }, { x: -1.5, y: 0.72, rx: 0.92, ry: 0.86, fl: 0.13, fw: 0.2 }], front: { rx: 0.1, ry: 0.06, rw: 0.08, rb: 0.03 }, rear: { rx: 0.1, ry: 0.05, rw: 0.08, rb: 0.03 }, capB: 0.05, q: f => sstep(0.5, 0.92, f), nT: [3, 5, 8],
        bump: (x, z) => 0.05*sstep(0.6, 0.48, Math.abs(z))*sstep(0.8, 1.0, x)*sstep(2.66, 2.3, x) };
      loft(pa, tr, A, d, D);
      const P = [[0.68, 1.47], [-0.06, 2.06], [-0.92, 2.09], [-2.2, 1.62]], cab = { prof: P, base: 1.46, w: sp([[-2.2, 0.98], [-1, 1.04], [0, 1.06], [0.68, 1.0]]), tum: 0.34, tumC: 0.1, r: 0.1, crown: 0.045, pr: 0.2, bow: sp([[-2.2, -0.08], [-1, 0], [-0.1, 0], [0.68, 0.18]]) };
      loft(pa, tr, A, cab, D); winTop(tr, cab, P[0], P[1], 0.1, 0.88, 0.94, 0.94, D); winTop(tr, cab, P[2], P[3], 0.16, 0.72, 0.84, 0.8, D); winSide(tr, cab, 1.6, 1.94, -0.46, 0.5, -0.46, 0.1, D); winSide(tr, cab, 1.62, 1.92, -1.18, -0.6, -0.92, -0.6, D);
      if (D) for (let i = 0; i < 5; i++) { const f = 0.22 + i*0.115; tr.add(cbox(0.17, 0.025, 1.36, 0.008, null, D === 2 ? 1 : 0), { m: T(lerp(P[2][0], P[3][0], f), lerp(P[2][1], P[3][1], f) + 0.1, 0, 0, 0, 0.08), c: 0x101114, k: "gloss" }); }
      // shaker scoop through the hood
      addPaint(pa, A, cbox(0.92, 0.26, 0.66, 0.08, v => { if (v.x < 0.1 && v.y > 0) v.y *= lerp(0.15, 1, sstep(-0.46, 0.1, v.x)); if (v.y > 0) v.z *= 0.82; }, D), T(1.4, 1.68, 0)); tr.add(cbox(0.03, 0.13, 0.46, 0.01, null, 0), { m: T(1.855, 1.7, 0), c: 0x060607 }); if (D) { tr.add(cbox(0.03, 0.13, 0.02, 0.005, null, 0), { m: T(1.865, 1.7, 0), c: 0xb9bfc6, k: "alu" }); for (const z of [0.38]) tr.add(cyl([2.2, 1.5, z], [2.2, 1.535, z], 0.035, 8), { c: 0xdfe3e8, k: "bright", mir: true }); }
      // face: one dark mouth with four round lamps, chrome bumpers, chin spoiler
      tr.add(skin(k, "X", rect(-1.0, 1.0, 0.9, 1.24), 10, 2, 0.012), { c: 0x08090a, k: "gloss" }); tr.add(skin(k, "X", rect(-0.46, 0.46, 0.94, 1.2), 4, 1, 0.022), { c: 0xffffff, uv: "mesh", k: "gloss" }); const lx = z => 2.805 - 0.05*(z/1.04)**2; for (const z of [0.6, 0.86]) lamp(tr, lx(z) - 0.02, 1.07, z, 0.112, D, 0.05);
      tr.add(cbox(0.13, 0.13, 2.26, 0.04, v => { v.x -= v.z*v.z*0.07; }, D), { m: T(2.82, 0.8, 0), c: 0xdfe3e8, k: "bright" }); tr.add(cbox(0.13, 0.13, 2.3, 0.04, v => { v.x += v.z*v.z*0.07; }, D), { m: T(-2.72, 0.86, 0), c: 0xdfe3e8, k: "bright" });
      tr.add(cbox(0.3, 0.14, 2.2, 0.04, v => { v.x -= v.z*v.z*0.12; if (v.x > 0) v.y -= 0.04; }, D), { m: T(2.66, 0.5, 0), c: 0x131416 });
      // side pipes, mirrors, ducktail
      tr.add(cyl([0.66, 0.42, 1.18], [-0.52, 0.42, 1.18], 0.075, D ? 12 : 6), { c: 0xdfe3e8, k: "bright", mir: true }); if (D) { tr.add(cyl([-0.5, 0.42, 1.18], [-0.68, 0.42, 1.3], 0.075, 12, 0.09, true), { c: 0xdfe3e8, k: "bright", mir: true }); tr.add(cyl([0.4, 0.42, 1.18], [-0.3, 0.42, 1.18], 0.098, 12), { c: 0x3a3d42, k: "steel", mir: true }); tr.add(skin(k, "N", rect(-0.2, 0.2, 1.1, 1.27), 2, 2, 0.03), { c: 0xffffff, uv: "plate", k: "gloss" }); }
      addPaint(pa, A, cbox(0.15, 0.13, 0.2, 0.04, null, D), T(0.44, 1.64, 1.17), true); addPaint(pa, A, cbox(0.5, 0.2, 2.2, 0.05, v => { v.y = v.y > 0 ? 0.02 + 0.16*sstep(0.2, -0.25, v.x) : v.y; v.x -= Math.abs(v.z) > 0.8 ? -0.03 : 0; }, D), T(-2.42, 1.53, 0));
      tr.add(skin(k, "N", rect(-1.0, 1.0, 1.02, 1.36), 8, 2, 0.012), { c: 0x08090a, k: "gloss" }); for (const z of [0.36, 0.6, 0.84]) k.tail.add(skin(k, "N", rect(z - 0.1, z + 0.1, 1.08, 1.3), 1, 1, 0.026), { mir: true });
      carWing(k, null);
    },
    hyper(k) {
      const { D, tr, pa, A } = k; k.bump = 0; k.twW = 0.4; k.chW = 0.5;
      const d = { xF: 2.74, xR: -2.5, mid: 0.85, tl: 0.06, tt: 0.05, r: 0.13, crease: 0.03, creaseY: 1.0, w: sp([[-2.5, 1.2], [-1.45, 1.46], [-0.65, 1.2], [0.3, 1.16], [1.68, 1.38], [2.35, 1.22], [2.74, 0.92]]),
        ys: sp([[-2.5, 1.26], [-1.5, 1.52], [-0.5, 1.26], [0.5, 1.13], [1.6, 1.42], [1.95, 1.37], [2.3, 1.13], [2.74, 0.64]]), yc: sp([[-2.5, 1.2], [-1.4, 1.38], [0, 1.2], [1.2, 1.06], [1.75, 0.98], [2.3, 0.78], [2.74, 0.56]]), b: sp([[-2.5, 0.62], [-2.2, 0.42], [0, 0.3], [2.2, 0.3], [2.74, 0.34]]),
        arches: [{ x: 1.68, y: 0.6, rx: 0.78, ry: 0.68, fl: 0.07, fw: 0.18 }, { x: -1.5, y: 0.66, rx: 0.82, ry: 0.74, fl: 0.07, fw: 0.18 }], front: { rx: 0.4, ry: 0.06, rw: 0.36, rb: 0.0 }, rear: { rx: 0.18, ry: 0.05, rw: 0.14, rb: 0.04 }, capB: 0.09, q: f => sstep(0.26, 0.52, f), nT: [5, 7, 11] };
      loft(pa, tr, A, d, D);
      const P = [[1.52, 1.0], [0.3, 1.74], [-0.5, 1.78], [-2.2, 1.28]], cab = { prof: P, base: 0.98, w: sp([[-2.2, 0.5], [-1.2, 0.78], [-0.3, 0.97], [0.5, 0.95], [1.1, 0.8], [1.52, 0.6]]), tum: 0.3, tumC: 0.12, r: 0.12, crown: 0.05, pr: 0.3, bow: sp([[-2.2, 0], [0.3, 0], [1.52, 0.2]]) };
      loft(pa, tr, A, cab, D); winTop(tr, cab, P[0], P[1], 0.1, 0.92, 0.94, 0.9, D); winSide(tr, cab, 1.24, 1.6, -0.62, 0.62, -0.34, 0.24, D);
      // engine cover: spine and louvres
      if (D) { const y = x => lerp(P[2][1], P[3][1], (x - P[2][0])/(P[3][0] - P[2][0])); for (let i = 0; i < 5; i++) { const x = -0.86 - i*0.2; tr.add(cbox(0.15, 0.03, 1.02 - i*0.1, 0.01, null, D === 2 ? 1 : 0), { m: T(x, y(x) + 0.055, 0, 0, 0, 0.12), c: 0x0d0e10, k: "gloss" }); } }
      addPaint(pa, A, plate([[-1.0, 0], [0.2, 0.0], [0.0, 0.1], [-0.8, 0.36], [-1.02, 0.38]], 0.035, 0.012, D), T(-1.1, 1.52, 0, 0, 0, 0)); tr.add(cbox(0.34, 0.12, 0.3, 0.04, v => { if (v.x < 0) v.y = Math.min(v.y, -0.02); }, D), { m: T(-0.42, 1.86, 0), c: 0x121316, k: "carbon" }); tr.add(cbox(0.02, 0.07, 0.22, 0.005, null, 0), { m: T(-0.245, 1.865, 0), c: 0x050505 });
      // side intakes and air blades
      tr.add(skin(k, "z", [[-0.98, 0.62], [-0.38, 0.58], [-0.5, 1.12], [-0.98, 1.22]], 5, 4, 0.012), { c: 0x08090a, k: "gloss", mir: true }); if (D) { tr.add(skin(k, "z", [[-0.94, 0.66], [-0.72, 0.65], [-0.76, 1.12], [-0.94, 1.16]], 2, 3, 0.02), { c: 0xffffff, uv: "mesh", k: "gloss", mir: true }); }
      flat(k, plate([[-0.42, 0.5], [-0.28, 0.5], [-0.46, 1.16], [-0.66, 1.24]], 0.035, 0.01, D), 0, T(0, 0, 1.26, 0.03, 0.12), true);
      // slim lamps, nose ducts, hood vents
      tr.add(skin(k, "y", [[2.4, 0.62], [2.1, 1.06], [1.94, 1.1], [2.28, 0.6]], 6, 2, 0.014), { c: 0x08090a, k: "gloss", mir: true }); tr.add(skin(k, "y", [[2.38, 0.64], [2.09, 1.03], [2.045, 1.035], [2.34, 0.63]], 6, 1, 0.026), { c: 0xf4f9ff, k: "lamp", mir: true });
      tr.add(skin(k, "X", [[0.28, 0.37], [0.88, 0.37], [0.8, 0.52], [0.34, 0.48]], 5, 1, 0.014), { c: 0xffffff, uv: "mesh", k: "gloss", mir: true }); if (D) { tr.add(skin(k, "y", [[2.12, 0.16], [1.84, 0.18], [1.84, 0.5], [2.02, 0.46]], 6, 6, 0.02), { c: 0x0a0b0d, k: "gloss", mir: true }); for (let i = 0; i < 3; i++) tr.add(skin(k, "y", [[1.42 - i*0.12, 0.98], [1.48 - i*0.12, 0.98], [1.48 - i*0.12, 1.24], [1.42 - i*0.12, 1.24]], 1, 3, 0.012), { c: 0x070708, mir: true }); }
      // carbon splitter, skirts, diffuser
      const cb = { c: 0xffffff, uv: "carbon", k: "carbon" }; tr.add(cbox(0.66, 0.04, 2.56, 0.015, v => { v.x -= v.z*v.z*0.24*(v.x > 0 ? 1 : 0); }, D ? 1 : 0), { m: T(2.62, 0.28, 0), ...cb }); tr.add(cbox(0.34, 0.2, 0.03, 0.01, v => { if (v.x > 0 && v.y > 0) v.y = -0.02; }, D), { m: T(2.52, 0.38, 1.14), ...cb, mir: true }); tr.add(cbox(1.7, 0.05, 0.2, 0.015, null, D), { m: T(0.08, 0.27, 1.2), ...cb, mir: true }); if (D) tr.add(cbox(0.3, 0.16, 0.03, 0.01, v => { if (v.x > 0 && v.y > 0) v.y = -0.04; }), { m: T(-0.6, 0.36, 1.28), ...cb, mir: true });
      tr.add(cbox(0.72, 0.06, 1.6, 0.02, v => { if (v.x < 0) v.y += 0.24; }, D), { m: T(-2.36, 0.34, 0), ...cb }); for (const z of D ? [0.12, 0.38, 0.64] : [0.38]) tr.add(plate([[0.34, 0], [-0.42, 0.06], [-0.42, 0.34], [0.34, 0.08]], 0.025, 0.006, 0), { m: T(-2.32, 0.26, z), ...cb, mir: true });
      // tail: dark panel, thin light bar, twin pipes
      tr.add(skin(k, "N", [[-0.98, 0.7], [0.98, 0.7], [1.02, 0.98], [-1.02, 0.98]], 14, 5, 0.02), { c: 0xffffff, uv: "mesh", k: "gloss" }); k.tail.add(skin(k, "N", rect(-1.04, 1.04, 0.99, 1.035), 14, 1, 0.032)); k.tail.add(skin(k, "N", [[0.82, 0.84], [1.04, 0.92], [1.04, 0.99], [0.86, 0.92]], 2, 1, 0.024), { mir: true });
      for (const z of [0.15]) { tr.add(cyl([-2.72, 0.88, z], [-2.45, 0.88, z], 0.1, D ? 14 : 7, 0.1, true), { c: 0xb9a58f, k: "bright", mir: true }); tr.add(new THREE.CircleGeometry(0.09, 12).rotateY(-Math.PI/2), { m: T(-2.66, 0.88, z), c: 0x040404, mir: true }); }
      addPaint(pa, A, cbox(0.24, 0.11, 0.2, 0.04, v => { if (v.x < 0) v.y *= 0.6; }, D), T(0.8, 1.38, 1.14), true); tr.add(cbox(0.07, 0.03, 0.26, 0.01, null, 0), { m: T(0.77, 1.32, 0.98, -0.25), c: 0x121316, mir: true });
      carWing(k, { x: -2.2, y: 2.06, len: 0.6, w: 2.5, h: 0.72, post: [0.56], px: 0.24 });
    },
    formula(k) {
      const { D, tr, pa, A, s } = k; k.bump = 0; k.noTower = k.noGuts = k.noBox = true; k.chW = 0.42; const cb = { c: 0xffffff, uv: "carbon", k: "carbon" };
      const pit = (x, z) => x < 0.72 && x > -0.3 && Math.abs(z) < 0.285 ? -0.42 : 0;
      const d = { xF: 3.02, xR: -2.0, mid: 0.8, tl: 0.1, tt: 0.05, r: 0.1, w: sp([[-2.0, 0.2], [-1.2, 0.34], [-0.4, 0.44], [0.4, 0.43], [1.1, 0.34], [1.95, 0.23], [3.02, 0.15]]), ys: sp([[-2.0, 0.92], [-0.6, 1.1], [0.4, 1.1], [1.1, 1.04], [1.95, 0.88], [3.02, 0.47]]), yc: sp([[-2.0, 0.95], [-0.6, 1.12], [0.5, 1.13], [1.1, 1.08], [1.95, 0.93], [3.02, 0.5]]), b: sp([[-2.0, 0.5], [-1.2, 0.36], [0.6, 0.32], [1.3, 0.42], [1.95, 0.54], [3.02, 0.33]]),
        front: { rx: 0.18, ry: 0.07, rw: 0.06, rb: 0.03 }, rear: { rx: 0.06, ry: 0.03, rw: 0.03 }, q: f => sstep(0.5, 1, f), cuts: [0.72, -0.3], topZ: [0.3, 0.27], nT: [4, 5, 8], bump: pit };
      loft(pa, tr, A, d, D); tr.add(cbox(1.0, 0.02, 0.54, 0.005, null, 0), { m: T(0.21, 0.72, 0), c: 0x101114 });
      // side pods pulled in like a bottle, with dark mouths
      const p2 = { xF: 0.62, xR: -1.86, mid: 0.72, tl: 0.2, tt: 0.12, r: 0.15, w: sp([[-1.86, 0.2], [-1.2, 0.46], [-0.7, 0.76], [-0.1, 0.96], [0.62, 0.96]]), ys: sp([[-1.86, 0.66], [-0.9, 0.84], [0, 0.94], [0.62, 0.96]]), yc: sp([[-1.86, 0.7], [-0.9, 0.9], [0.62, 1.0]]), b: sp([[-1.86, 0.36], [0.2, 0.32], [0.62, 0.42]]), front: { rx: 0.08, ry: 0.05, rw: 0.06, rb: 0.03 }, rear: { rx: 0.06, ry: 0.03, rw: 0.03 }, q: f => sstep(0.3, 0.9, f), bump: (x, z) => Math.abs(z) < 0.4 ? -0.3 : 0, nT: [3, 5, 7] };
      loft(pa, tr, A, p2, D); tr.add(cbox(0.03, 0.34, 0.42, 0.06, v => { v.z += v.y*0.12; }, D), { m: T(0.655, 0.75, 0.7), c: 0x060607, k: "gloss", mir: true });
      // engine cover with air box, fin
      const P = [[-0.3, 1.06], [-0.42, 1.66], [-0.78, 1.66], [-2.0, 0.92]], cov = { prof: P, base: 0.9, w: sp([[-2.0, 0.11], [-1.2, 0.22], [-0.6, 0.27], [-0.3, 0.26]]), tum: 0.14, tumC: 0.05, r: 0.1, crown: 0.02, pr: 0.12 }; loft(pa, tr, A, cov, D); tr.add(skin(k, "X", [[-0.09, 1.38], [0.09, 1.38], [0.075, 1.59], [-0.075, 1.59]], 2, 2, 0.012), { c: 0x050506 }); addPaint(pa, A, plate([[-0.75, 0], [0.35, 0], [0.2, 0.12], [-0.45, 0.42], [-0.75, 0.42]], 0.025, 0.008, D), T(-1.2, 1.14, 0));
      // driver: shoulders, helmet with visor; halo bar over the top
      tr.add(cbox(0.3, 0.26, 0.5, 0.1, null, D), { m: T(-0.1, 1.0, 0), c: 0x1b1d22 }); tr.add(cbox(0.24, 0.16, 0.5, 0.05, null, D), { m: T(-0.22, 1.18, 0), c: 0x121316 });
      const hs = [7, 12, 20][D], hy = 1.31, hx = 0.02; flat(k, new THREE.SphereGeometry(0.205, hs, [6, 9, 14][D]).scale(1.12, 1.05, 0.95), 1, T(hx, hy, 0)); flat(k, new THREE.SphereGeometry(0.209, [2, 3, 4][D], [6, 9, 14][D], Math.PI*0.5 - 0.18, 0.36).scale(1.12, 1.05, 0.95).rotateY(-Math.PI/2), 2, T(hx, hy, 0)); flat(k, new THREE.SphereGeometry(0.209, [2, 3, 4][D], [6, 9, 14][D], -Math.PI*0.5 - 0.18, 0.36).scale(1.12, 1.05, 0.95).rotateY(-Math.PI/2), 2, T(hx, hy, 0));
      tr.add(new THREE.SphereGeometry(0.213, hs, 5, Math.PI - 1.15, 2.3, Math.PI*0.4, Math.PI*0.21).scale(1.12, 1.05, 0.95), { m: T(hx, hy, 0), c: 0x1a2028, k: "glass" }); if (D) { tr.add(new THREE.TorusGeometry(0.12, 0.022, 5, 14).rotateY(Math.PI/2), { m: T(0.48, 1.09, 0, 0, 0, 0.3), c: 0x101114 }); for (const z of [0.12]) tr.add(cyl([0.0, 1.06, 0.2], [0.44, 1.09, 0.12], 0.05, 8), { c: 0x2a2d34, mir: true }); }
      tr.add(bar(k, both([[-0.34, 1.26, 0.36], [0.02, 1.47, 0.35], [0.36, 1.52, 0.24], [0.5, 1.53, 0]]), 0.036, 22), { c: 0x1b1c1f, k: "gloss" }); tr.add(bar(k, [[0.5, 1.53, 0], [0.62, 1.4, 0], [0.82, 1.08, 0]], 0.034, 7), { c: 0x1b1c1f, k: "gloss" });
      // front wing: main plane, two flaps, end plates, pylons
      foil(k, { x: 2.98, y: 0.25, len: 0.42, w: 2.4, sweep: 0.16, kick: 0.12 }, 0); foil(k, { x: 2.78, y: 0.35, len: 0.26, w: 2.36, sweep: 0.14, kick: 0.5 }, 1); if (D) foil(k, { x: 2.64, y: 0.47, len: 0.16, w: 2.32, sweep: 0.12, kick: 0.7 }, 0); flat(k, plate([[-0.42, 0], [0.3, 0], [0.32, 0.1], [0.1, 0.24], [-0.42, 0.34]], 0.03, 0.008, D), 0, T(2.72, 0.2, 1.2), true); tr.add(cbox(0.2, 0.18, 0.03, 0.01, null, D), { m: T(2.9, 0.34, 0.1), c: 0x141518, mir: true });
      // floor, bargeboards, diffuser, mirrors, rear light
      tr.add(plate([[-2.05, -0.5], [-1.0, -0.72], [-0.7, -1.02], [0.75, -1.02], [1.15, -0.4], [1.15, 0.4], [0.75, 1.02], [-0.7, 1.02], [-1.0, 0.72], [-2.05, 0.5]], 0.035, 0.008, D), { m: T(0, 0.27, 0, -Math.PI/2), ...cb }); if (D) { for (const x of [0.78, 0.94]) tr.add(plate([[-0.1, 0], [0.12, 0], [0.04, 0.36], [-0.12, 0.44]], 0.02, 0.005, 0), { m: T(x, 0.3, 0.72 - (x - 0.78)*0.8, 0, -0.2), c: 0x141518, mir: true }); tr.add(cbox(0.13, 0.09, 0.2, 0.03), { m: T(0.66, 1.2, 0.7), c: 0x141518, k: "gloss", mir: true }); tr.add(cyl([0.66, 1.18, 0.62], [0.6, 1.02, 0.4], 0.014, 5), { c: 0x141518, mir: true }); }
      tr.add(cbox(0.4, 0.05, 1.0, 0.015, v => { if (v.x < 0) v.y += 0.2; }, D), { m: T(-2.14, 0.34, 0), ...cb }); tr.add(cyl([-1.9, 0.72, 0], [-2.2, 0.76, 0], 0.07, 10), { c: 0xa89a88, k: "steel" }); k.tail.add(cbox(0.05, 0.16, 0.1, 0.02, null, D), { m: T(-2.36, 0.58, 0) }); tr.add(cbox(0.36, 0.16, 0.12, 0.04, null, D), { m: T(-2.16, 0.58, 0), c: 0x17181b });
      carWing(k, { x: -2.14, y: 1.6, len: 0.56, w: 1.72, h: 0.9, post: [0.12], px: 0.12 }); if (D) foil(k, { x: -2.2, y: 1.02, len: 0.22, w: 1.1, kick: 0.6 }, 3);
    },
    layerup(k) {
      const { D, tr, pa, A } = k; k.bump = 0; k.noTower = k.noGuts = k.noBox = true; k.chW = 0.42;
      const m2 = pickHex(k.look.main), t2 = pickHex(k.look.trim), OBS = { c: m2 || 0x15181f, k: m2 ? "gloss" : "satin" }, CYN = { c: t2 || 0x19d3f3, k: "gloss" }, COR = { c: t2 ? mate(t2) : 0xff5a26, k: "gloss" }, cb = { c: 0xffffff, uv: "carbon", k: "carbon" };
      const pit = (x, z) => x < 0.72 && x > -0.3 && Math.abs(z) < 0.285 ? -0.42 : 0;
      const d = { xF: 3.06, xR: -2.02, mid: 0.8, tl: 0.1, tt: 0.05, r: 0.1, w: sp([[-2.02, 0.2], [-1.2, 0.34], [-0.4, 0.44], [0.4, 0.43], [1.1, 0.34], [1.95, 0.23], [3.06, 0.14]]), ys: sp([[-2.02, 0.92], [-0.6, 1.1], [0.4, 1.1], [1.1, 1.04], [1.95, 0.86], [3.06, 0.44]]), yc: sp([[-2.02, 0.95], [-0.6, 1.12], [0.5, 1.13], [1.1, 1.08], [1.95, 0.91], [3.06, 0.47]]), b: sp([[-2.02, 0.5], [-1.2, 0.36], [0.6, 0.31], [1.3, 0.4], [1.95, 0.52], [3.06, 0.31]]),
        front: { rx: 0.18, ry: 0.07, rw: 0.06, rb: 0.03 }, rear: { rx: 0.06, ry: 0.03, rw: 0.03 }, q: f => sstep(0.5, 1, f), cuts: [0.72, -0.3], topZ: [0.3, 0.27], nT: [4, 5, 8], bump: pit };
      loft(pa, tr, A, d, D); tr.add(cbox(1.0, 0.02, 0.54, 0.005, null, 0), { m: T(0.21, 0.72, 0), c: 0x101114 });
      // sculpted ground-effect sidepods
      const p2 = { xF: 0.66, xR: -1.86, mid: 0.72, tl: 0.2, tt: 0.12, r: 0.15, w: sp([[-1.86, 0.2], [-1.2, 0.48], [-0.7, 0.78], [-0.1, 0.98], [0.66, 0.98]]), ys: sp([[-1.86, 0.66], [-0.9, 0.85], [0, 0.96], [0.66, 0.98]]), yc: sp([[-1.86, 0.7], [-0.9, 0.92], [0.66, 1.02]]), b: sp([[-1.86, 0.36], [0.2, 0.31], [0.66, 0.42]]), front: { rx: 0.08, ry: 0.05, rw: 0.06, rb: 0.03 }, rear: { rx: 0.06, ry: 0.03, rw: 0.03 }, q: f => sstep(0.3, 0.9, f), bump: (x, z) => Math.abs(z) < 0.4 ? -0.3 : 0, nT: [3, 5, 7] };
      loft(pa, tr, A, p2, D); tr.add(cbox(0.03, 0.34, 0.44, 0.06, v => { v.z += v.y*0.12; }, D), { m: T(0.695, 0.76, 0.71), c: 0x060607, k: "gloss", mir: true });
      // engine cover, airbox with coral intake bezel, shark fin
      const P = [[-0.3, 1.06], [-0.42, 1.66], [-0.78, 1.66], [-2.02, 0.92]], cov = { prof: P, base: 0.9, w: sp([[-2.02, 0.11], [-1.2, 0.22], [-0.6, 0.27], [-0.3, 0.26]]), tum: 0.14, tumC: 0.05, r: 0.1, crown: 0.02, pr: 0.12 }; loft(pa, tr, A, cov, D); tr.add(skin(k, "X", [[-0.09, 1.38], [0.09, 1.38], [0.075, 1.59], [-0.075, 1.59]], 2, 2, 0.012), { c: 0x050506 });
      tr.add(cbox(0.14, 0.055, 0.34, 0.02, null, D), { m: T(-0.46, 1.67, 0), ...COR });
      addPaint(pa, A, plate([[-0.76, 0], [0.35, 0], [0.2, 0.14], [-0.45, 0.44], [-0.76, 0.44]], 0.025, 0.008, D), T(-1.2, 1.14, 0));
      // driver & obsidian/cyan/coral helmet + halo
      tr.add(cbox(0.3, 0.26, 0.5, 0.1, null, D), { m: T(-0.1, 1.0, 0), ...OBS }); tr.add(cbox(0.24, 0.16, 0.5, 0.05, null, D), { m: T(-0.22, 1.18, 0), c: 0x121316 });
      const hs = [7, 12, 20][D], hy = 1.31, hx = 0.02; tr.add(new THREE.SphereGeometry(0.205, hs, [6, 9, 14][D]).scale(1.12, 1.05, 0.95), { m: T(hx, hy, 0), ...OBS }); tr.add(new THREE.SphereGeometry(0.209, [2, 3, 4][D], [6, 9, 14][D], Math.PI*0.5 - 0.18, 0.36).scale(1.12, 1.05, 0.95).rotateY(-Math.PI/2), { m: T(hx, hy, 0), ...COR }); tr.add(new THREE.SphereGeometry(0.209, [2, 3, 4][D], [6, 9, 14][D], -Math.PI*0.5 - 0.18, 0.36).scale(1.12, 1.05, 0.95).rotateY(-Math.PI/2), { m: T(hx, hy, 0), ...CYN });
      tr.add(new THREE.SphereGeometry(0.213, hs, 5, Math.PI - 1.15, 2.3, Math.PI*0.4, Math.PI*0.21).scale(1.12, 1.05, 0.95), { m: T(hx, hy, 0), c: 0x102430, k: "glass" }); if (D) { tr.add(new THREE.TorusGeometry(0.12, 0.022, 5, 14).rotateY(Math.PI/2), { m: T(0.48, 1.09, 0, 0, 0, 0.3), c: 0x101114 }); for (const z of [0.12]) tr.add(cyl([0.0, 1.06, 0.2], [0.44, 1.09, 0.12], 0.05, 8), { c: 0x242830, mir: true }); }
      tr.add(bar(k, both([[-0.34, 1.26, 0.36], [0.02, 1.47, 0.35], [0.36, 1.52, 0.24], [0.5, 1.53, 0]]), 0.036, 22), OBS); tr.add(bar(k, [[0.5, 1.53, 0], [0.62, 1.4, 0], [0.82, 1.08, 0]], 0.034, 7), OBS);
      if (D) tr.add(bar(k, both([[-0.28, 1.29, 0.36], [0.04, 1.495, 0.35], [0.36, 1.545, 0.23], [0.48, 1.555, 0]]), 0.014, 16), CYN);
      // front wing: obsidian main plane, coral-orange leading edge & endplates, electric cyan upper flap
      tr.add(cbox(0.42, 0.045, 2.44, 0.015, v => { v.x -= Math.abs(v.z)*0.12; v.y += Math.max(0, -v.x)*0.12; }, D), { m: T(2.98, 0.24, 0), ...OBS });
      tr.add(cbox(0.12, 0.05, 2.42, 0.015, v => { v.x -= Math.abs(v.z)*0.12; }, D), { m: T(3.16, 0.235, 0), ...COR });
      tr.add(cbox(0.24, 0.04, 2.36, 0.012, v => { v.x -= Math.abs(v.z)*0.11; v.y += (0.12 - v.x)*0.45; }, D), { m: T(2.76, 0.36, 0), ...CYN });
      if (D) tr.add(cbox(0.14, 0.035, 2.28, 0.01, v => { v.x -= Math.abs(v.z)*0.1; v.y += (0.07 - v.x)*0.65; }, D), { m: T(2.62, 0.48, 0), ...COR });
      tr.add(plate([[-0.44, 0], [0.32, 0], [0.34, 0.12], [0.1, 0.28], [-0.44, 0.36]], 0.03, 0.008, D), { m: T(2.74, 0.2, 1.22), ...COR, mir: true });
      tr.add(cbox(0.2, 0.18, 0.03, 0.01, null, D), { m: T(2.9, 0.34, 0.1), ...OBS, mir: true });
      // front wheel aero deflectors (obsidian arch with coral lip)
      if (D) { tr.add(bar(k, [[1.48, 0.66, 0.92], [1.62, 1.08, 0.96], [1.94, 1.24, 0.98], [2.22, 1.14, 0.96]], 0.04, 12), { ...OBS, mir: true }); tr.add(bar(k, [[1.52, 0.72, 0.955], [1.66, 1.11, 0.995], [1.95, 1.265, 1.015], [2.2, 1.17, 0.995]], 0.016, 12), { ...COR, mir: true }); }
      // floor with coral-orange outer aero skirt, bargeboards, diffuser, mirrors, rear light
      tr.add(plate([[-2.05, -0.5], [-1.0, -0.72], [-0.7, -1.04], [0.78, -1.04], [1.15, -0.4], [1.15, 0.4], [0.78, 1.04], [-0.7, 1.04], [-1.0, 0.72], [-2.05, 0.5]], 0.035, 0.008, D), { m: T(0, 0.27, 0, -Math.PI/2), ...cb });
      tr.add(cbox(1.54, 0.048, 0.06, 0.012, null, D), { m: T(0.04, 0.295, 1.04), ...COR, mir: true });
      if (D) { for (const x of [0.78, 0.94]) tr.add(plate([[-0.1, 0], [0.12, 0], [0.04, 0.36], [-0.12, 0.44]], 0.02, 0.005, 0), { m: T(x, 0.3, 0.72 - (x - 0.78)*0.8, 0, -0.2), ...OBS, mir: true }); tr.add(cbox(0.13, 0.09, 0.2, 0.03), { m: T(0.66, 1.2, 0.7), ...CYN, mir: true }); tr.add(cyl([0.66, 1.18, 0.62], [0.6, 1.02, 0.4], 0.014, 5), { ...OBS, mir: true }); }
      tr.add(cbox(0.4, 0.05, 1.0, 0.015, v => { if (v.x < 0) v.y += 0.2; }, D), { m: T(-2.14, 0.34, 0), ...cb }); tr.add(cyl([-1.9, 0.72, 0], [-2.2, 0.76, 0], 0.07, 10), { c: 0xa89a88, k: "steel" }); k.tail.add(cbox(0.05, 0.16, 0.1, 0.02, null, D), { m: T(-2.36, 0.58, 0) }); tr.add(cbox(0.36, 0.16, 0.12, 0.04, null, D), { m: T(-2.16, 0.58, 0), ...OBS });
      carWing(k, { x: -2.14, y: 1.6, len: 0.56, w: 1.76, h: 0.9, post: [0.12], px: 0.12 }); if (D) tr.add(cbox(0.22, 0.035, 1.12, 0.01, v => { v.y += (0.11 - v.x)*0.55; }, D), { m: T(-2.2, 1.02, 0), ...COR });
    },
    volt(k) {
      const { D, tr, pa, A } = k; k.bump = 0; k.twW = 0.4; k.chW = 0.5; const L = { c: glowCol(k.look, 0x49cfff), k: "strip" }, cb = { c: 0xffffff, uv: "carbon", k: "carbon" };
      const d = { xF: 2.86, xR: -2.7, mid: 0.8, tl: 0.08, tt: 0.08, r: 0.18, crease: 0.02, creaseY: 0.95, w: sp([[-2.7, 1.02], [-2.2, 1.36], [-1.6, 1.43], [-1.0, 1.35], [-0.6, 1.22], [0.3, 1.14], [1.7, 1.36], [2.35, 1.2], [2.86, 0.86]]),
        ys: sp([[-2.7, 1.06], [-1.65, 1.48], [-0.5, 1.22], [0.5, 1.11], [1.6, 1.45], [1.98, 1.39], [2.36, 1.14], [2.86, 0.66]]), yc: sp([[-2.7, 1.0], [-1.6, 1.24], [0, 1.16], [1.2, 1.02], [1.8, 0.94], [2.4, 0.76], [2.86, 0.62]]), b: sp([[-2.7, 0.56], [-2.3, 0.4], [0, 0.28], [2.3, 0.28], [2.86, 0.34]]),
        arches: [{ x: 1.7, y: 0.62, rx: 0.78, ry: 0.7, fl: 0.05, fw: 0.16 }, { x: -1.6, y: 0.36, rx: 0.72, ry: 0.4, fl: 0.03, fw: 0.2 }], front: { rx: 0.4, ry: 0.04, rw: 0.3, rb: 0.0 }, rear: { rx: 0.34, ry: 0.08, rw: 0.24, rb: 0.05 }, capB: 0.12, q: f => sstep(0.26, 0.54, f), nT: [5, 7, 11] };
      loft(pa, tr, A, d, D);
      // one-piece glass canopy with a painted spine
      const P = [[1.66, 0.94], [0.34, 1.62], [-0.5, 1.66], [-2.3, 1.12]], can = { prof: P, base: 0.9, w: sp([[-2.3, 0.2], [-1.4, 0.56], [-0.4, 0.82], [0.4, 0.84], [1.1, 0.68], [1.66, 0.36]]), tum: 0.3, tumC: 0.2, r: 0.16, crown: 0.05, pr: 0.42, bow: sp([[-2.3, 0], [0.3, 0], [1.66, 0.22]]) }, C = new Soup(); loft(C, tr, A, can, D); weld(C, 0.8); tr.add(C.geo0(), { c: 0x141c24, k: "glass" });
      livSkin(k, "y", [[0.42, -0.2], [-2.1, -0.09], [-2.1, 0.09], [0.42, 0.2]], [4, 8, 16][D], 2, 0.022, C); if (D) for (const [x, w] of [[-0.62, 0.78]]) tr.add(skin(k, "y", [[x, -w], [x - 0.07, -w], [x - 0.07, w], [x, w]], 1, 14, 0.016, C), { c: 0x0a0b0d });
      // light signature: nose blade, sill line, wheel-arch ticks, tail ring
      const n = [4, 8, 16][D]; tr.add(skin(k, "X", rect(-0.98, 0.98, 0.37, 0.52), n, 2, 0.014), { c: 0x08090a, k: "gloss" }); tr.add(skin(k, "X", rect(-0.94, 0.94, 0.487, 0.512), n, 1, 0.026), L); tr.add(skin(k, "y", [[2.52, 0.74], [2.08, 1.12], [2.045, 1.1], [2.49, 0.71]], n >> 1, 1, 0.014), { ...L, mir: true });
      tr.add(skin(k, "z", [[-0.78, 0.5], [0.8, 0.44], [0.8, 0.462], [-0.8, 0.524]], n, 1, 0.012), { ...L, mir: true }); tr.add(skin(k, "z", [[-0.95, 0.62], [-0.35, 0.56], [-0.5, 1.0], [-0.98, 1.14]], 4, 4, 0.012), { c: 0x08090a, k: "gloss", mir: true }); if (D) tr.add(skin(k, "z", [[-0.36, 0.57], [-0.34, 0.57], [-0.49, 1.0], [-0.515, 1.0]], 1, 4, 0.024), { ...L, mir: true });
      tr.add(skin(k, "N", rect(-0.92, 0.92, 0.66, 0.96), n, 3, 0.012), { c: 0x08090a, k: "gloss" }); k.tail.add(skin(k, "N", rect(-0.88, 0.88, 0.9, 0.93), n, 1, 0.026)); k.tail.add(skin(k, "N", rect(0.855, 0.885, 0.72, 0.9), 1, 3, 0.026), { mir: true }); k.tail.add(skin(k, "N", rect(-0.88, 0.88, 0.7, 0.722), n, 1, 0.026));
      // rear wheel covers read as separate panels, vents behind the front wheels
      if (D) { tr.add(skin(k, "z", [[-2.24, 0.83], [-0.98, 0.83], [-0.98, 0.845], [-2.24, 0.845]], 10, 1, 0.01), { c: 0x08090a, mir: true }); for (let i = 0; i < 3; i++) tr.add(skin(k, "y", [[1.46 - i*0.13, 0.98], [1.51 - i*0.13, 0.98], [1.47 - i*0.13, 1.22], [1.42 - i*0.13, 1.22]], 1, 3, 0.012), { c: 0x070708, mir: true }); }
      tr.add(cbox(0.6, 0.035, 2.4, 0.012, v => { v.x -= v.z*v.z*0.26*(v.x > 0 ? 1 : 0); }, D ? 1 : 0), { m: T(2.7, 0.27, 0), ...cb }); tr.add(cbox(1.8, 0.04, 0.18, 0.012, null, D), { m: T(0.0, 0.26, 1.18), ...cb, mir: true }); tr.add(cbox(0.7, 0.05, 1.5, 0.015, v => { if (v.x < 0) v.y += 0.22; }, D), { m: T(-2.46, 0.33, 0), ...cb }); for (const z of D ? [0.14, 0.42, 0.68] : [0.42]) tr.add(plate([[0.34, 0], [-0.4, 0.06], [-0.4, 0.3], [0.34, 0.08]], 0.02, 0.005, 0), { m: T(-2.42, 0.26, z), ...cb, mir: true });
      if (!k.look.wing) { const F = plate([[0.5, 0], [-0.52, 0], [-0.86, 0.6], [-0.6, 0.62]], 0.04, 0.012, D); addPaint(pa, A, F, T(-1.9, 1.3, 0.96, 0.2, 0, 0), true); foil(k, { x: -2.6, y: 1.84, len: 0.3, w: 2.14, kick: 0.2, sweep: -0.08 }, 3); k.tail.add(cbox(0.02, 0.022, 1.9, 0.004, null, 0), { m: T(-2.77, 1.865, 0) }); } else carWing(k, { x: -2.35, y: 1.98, len: 0.6, w: 2.3, h: 0.72, post: [0.7], px: 0.3 });
    },
  });
  Object.assign(WALT, {
    burnout: [{ x: -2.36, y: 2.16, len: 0.62, w: 2.2, h: 0.66, post: [0.6], px: 0.2 }, { x: -2.4, y: 1.86, len: 0.46, w: 2.2, h: 0.36, post: [0.8], px: 0.16 }],
    hauler: [{ x: -2.35, y: 2.62, len: 0.7, w: 2.3, h: 1.4, post: [0.5], px: 0.3 }, { x: -2.4, y: 1.9, len: 0.5, w: 1.6, h: 0.7, post: [0.5], px: 0.2 }],
    wagon: [{ x: -2.45, y: 2.42, len: 0.6, w: 2.1, h: 0.46, post: [0.6], px: 0.34 }, { x: -2.5, y: 2.12, len: 0.5, w: 2.0, h: 0.18, post: [0.7], px: 0.3 }],
    bigrig: [{ x: -1.75, y: 3.2, len: 0.9, w: 2.4, h: 2.35, post: [0.42], px: 0.4 }, { x: -0.95, y: 3.32, len: 0.7, w: 2.1, h: 0.44, post: [0.7], px: 0.42 }],
    ratrod: [{ x: -2.25, y: 2.3, len: 0.7, w: 2.1, h: 1.1, post: [0.42], px: 0.3 }, { x: -2.1, y: 1.8, len: 0.5, w: 1.5, h: 0.6, post: [0.42], px: 0.2 }],
  });
  // V8 with finned covers and open pipes. out: how far the pipes reach sideways, drop: how far they fall
  function v8(k, x, y, o = {}) {
    const { tr, D } = k, ano = ANO[k.s.id], z1 = o.out ?? 0.62;
    tr.add(cbox(0.92, 0.42, 0.44, 0.05, null, D), { m: T(x, y - 0.08, 0), c: 0x737a82, k: "alu" }); tr.add(cbox(0.88, 0.2, 0.26, 0.05, null, D), { m: T(x, y + 0.18, 0.27, 0.7), c: ano, k: "ano", mir: true }); tr.add(cbox(0.8, 0.12, 0.3, 0.03, null, D), { m: T(x, y + 0.24, 0), c: 0x2a2c30 });
    if (D) for (let i = 0; i < 4; i++) tr.add(cbox(0.07, 0.03, 0.2, 0.01, null, 0), { m: T(x - 0.3 + i*0.2, y + 0.27, 0.34, 0.7), c: 0xe8ecef, k: "bright", mir: true });
    if (!o.noPipes) for (let i = 0; i < 4; i++) { const px = x + 0.3 - i*0.2, e = o.end ? o.end(i) : [px - 0.3, y - 0.12, z1]; tr.add(bar(k, [[px, y + 0.06, 0.4], [px - 0.02, y + 0.04, 0.4 + (e[2] - 0.4)*0.55], e], 0.05, 6), { c: 0xdfe3e8, k: "bright", mir: true }); if (D) tr.add(new THREE.SphereGeometry(0.042, 6, 4), { m: T(e[0] - 0.004, e[1] - 0.002, e[2] + 0.012), c: 0x050506, mir: true }); }
    if (o.fan) { tr.add(cyl([x + 0.5, y, 0], [x + 0.54, y, 0], 0.24, D ? 14 : 8), { c: 0x17181b, k: "satin" }); if (D) tr.add(cyl([x + 0.46, y, 0], [x + 0.58, y, 0], 0.07, 8), { c: 0xdfe3e8, k: "bright" }); }
  }
  const CB = { c: 0xffffff, uv: "carbon", k: "carbon" }, BLK = { c: 0x08090a, k: "gloss" }, CHR = { c: 0xdfe3e8, k: "bright" };
  const noseX = (k, z, y) => skin(k, "X", rect(z - 0.005, z + 0.005, y - 0.005, y + 0.005), 1, 1, 0).attributes.position.getX(0);
  // splitter with support rods, side skirts, canards
  function aero(k, xF, w, y, o = {}) { const { tr, D } = k; tr.add(cbox(0.62, 0.04, w*2, 0.015, v => { v.x -= v.z*v.z*(o.bow ?? 0.12)*(v.x > 0 ? 1 : 0); }, D ? 1 : 0), { m: T(xF - 0.1, y, 0), ...(k.D ? CB : { c: 0x060607 }) }); if (D) tr.add(cyl([xF + 0.15 - (o.bow ?? 0.12)*w*w, y + 0.02, w*0.38], [noseX(k, w*0.38, y + 0.26), y + 0.26, w*0.38], 0.014, 5), { c: 0xc9ced4, k: "steel", mir: true });
    if (o.skirt) tr.add(cbox(o.skirt[1] - o.skirt[0], 0.06, 0.2, 0.015, null, D), { m: T((o.skirt[0] + o.skirt[1])/2, y, o.skirt[2]), ...(k.D ? CB : { c: 0x060607 }), mir: true });
    if (o.canard && D) for (let i = 0; i < 2; i++) tr.add(cbox(0.4, 0.025, 0.2, 0.008, v => { if (v.x > 0) v.z -= 0.09; v.y -= v.x*0.4; }), { m: T(o.canard[0], o.canard[1] + i*0.16, o.canard[2]), c: 0x131416, mir: true }); }
  const rivets = (k, a, n = 9) => { if (k.D < 2) return; for (let i = 0; i < n; i++) { const t = (0.12 + 0.76*i/(n - 1))*Math.PI, x = a.x + Math.cos(t)*(a.rx + 0.075), y = a.y + Math.sin(t)*(a.ry + 0.075); k.tr.add(skin(k, "z", rect(x - 0.018, x + 0.018, y - 0.018, y + 0.018), 1, 1, 0.012), { c: 0xb9bec4, k: "steel", mir: true }); } };
  // a mirror on its own arm: from = where the arm stands on the body, at = the middle of the mirror (left and right)
  function mirrorOn(k, from, at) { const { D, tr, pa, A } = k; tr.add(tube([from, [lerp(from[0], at[0], 0.4), at[1] - 0.05, lerp(from[2], at[2], 0.55)], at], 0.024, D ? 6 : 4, 5), { c: 0x14161a, k: "gloss", mir: true }); addPaint(pa, A, new THREE.SphereGeometry(1, D ? 14 : 8, D ? 9 : 5).scale(0.13, 0.075, 0.125), T(...at), true); }
  // a smooth hump behind a seat: round in front, long and thin to the back
  function hump(k, x, y, z, back, h, w) { const { D, pa, A } = k, g = new THREE.SphereGeometry(1, D ? 20 : 10, D ? 12 : 6), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const a = q.getX(i), s = a < 0 ? 1 + 0.3*a : 1; q.setXYZ(i, a*(a < 0 ? back : 0.16), q.getY(i)*h, q.getZ(i)*w*s); } g.computeVertexNormals(); addPaint(pa, A, g, T(x, y, z)); }
  function seat(k, x, y, z, s = 1, c = 0xd8231a) { const { tr, D } = k; tr.add(cbox(0.5*s, 0.12*s, 0.4*s, 0.05, null, D), { m: T(x, y, z, 0, 0, 0.1), c: 0x17181b, mir: true }); tr.add(cbox(0.13*s, 0.74*s, 0.4*s, 0.05, v => { if (v.y > 0.18) v.z *= 0.72; }, D), { m: T(x - 0.28*s, y + 0.34*s, z, 0, 0, 0.2), c: 0x17181b, mir: true }); if (D) for (const q of [-0.09, 0.09]) tr.add(cbox(0.02, 0.52*s, 0.05, 0.006, null, 0), { m: T(x - 0.19*s, y + 0.34*s, z + q, 0, 0, 0.2), c, mir: true }); }

  Object.assign(BUILD, {
    slide(k) {
      const { D, tr, pa, A } = k; k.bump = 0; k.twW = 0.5; k.chW = 0.5;
      const d = { xF: 2.7, xR: -2.56, mid: 0.9, tl: 0.04, tt: 0.04, r: 0.075, crease: 0.03, creaseY: 1.08, w: sp([[-2.56, 1.1], [-1.5, 1.16], [0, 1.1], [1.62, 1.16], [2.3, 1.12], [2.7, 1.02]]),
        ys: sp([[-2.56, 1.46], [-1.5, 1.45], [0, 1.4], [1.0, 1.37], [1.9, 1.33], [2.7, 1.13]]), yc: sp([[-2.56, 1.47], [0.6, 1.42], [1.9, 1.35], [2.7, 1.14]]), b: sp([[-2.56, 0.52], [-2.2, 0.42], [0, 0.32], [2.3, 0.34], [2.7, 0.36]]),
        arches: [{ x: 1.62, y: 0.58, rx: 0.8, ry: 0.68, fl: 0.21, fw: 0.13 }, { x: -1.5, y: 0.61, rx: 0.78, ry: 0.7, fl: 0.24, fw: 0.13 }], front: { rx: 0.08, ry: 0.05, rw: 0.06, rb: 0.02 }, rear: { rx: 0.06, ry: 0.04, rw: 0.05, rb: 0.03 }, capB: 0.05, q: f => sstep(0.6, 0.98, f), nT: [3, 5, 8] };
      loft(pa, tr, A, d, D); d.arches.forEach(a => rivets(k, a));
      const P = [[0.72, 1.4], [0.02, 1.98], [-1.0, 2.0], [-1.72, 1.46]], cab = { prof: P, base: 1.38, w: sp([[-1.72, 0.94], [-1, 1.0], [0, 1.02], [0.72, 0.98]]), tum: 0.3, tumC: 0.05, r: 0.07, crown: 0.03, pr: 0.1, bow: sp([[-1.72, -0.05], [-1, 0], [0, 0], [0.72, 0.12]]) };
      loft(pa, tr, A, cab, D); winTop(tr, cab, P[0], P[1], 0.1, 0.9, 0.95, 0.95, D); winTop(tr, cab, P[2], P[3], 0.12, 0.84, 0.9, 0.9, D); winSide(tr, cab, 1.52, 1.86, -0.46, 0.5, -0.46, 0.12, D); winSide(tr, cab, 1.52, 1.86, -1.4, -0.6, -1.08, -0.6, D);
      // pop-up lamps, giant intercooler mouth, hood vents
      addPaint(pa, A, cbox(0.3, 0.2, 0.42, 0.04, v => { if (v.x < 0 && v.y > 0) v.y = 0.02; }, D), T(2.28, 1.33, 0.76), true); tr.add(cbox(0.02, 0.15, 0.36, 0.02, null, D ? 1 : 0), { m: T(2.432, 1.35, 0.76), ...BLK, mir: true }); for (const z of [0.68, 0.84]) lamp(tr, 2.43, 1.35, z, 0.062, D);
      tr.add(skin(k, "X", [[-0.86, 0.42], [0.86, 0.42], [0.72, 0.84], [-0.72, 0.84]], 8, 3, 0.012), BLK); tr.add(skin(k, "X", rect(-0.62, 0.62, 0.48, 0.78), 6, 2, 0.026), { c: 0xb9bfc6, uv: "vent", k: "alu" }); tr.add(skin(k, "X", rect(0.86, 1.0, 0.86, 0.96), 1, 1, 0.014), { c: 0xff9a2a, k: "gloss", mir: true });
      if (D) { tr.add(skin(k, "y", [[1.72, 0.14], [1.2, 0.18], [1.2, 0.5], [1.72, 0.46]], 3, 2, 0.013), { c: 0x55585e, uv: "vent", mir: true }); for (const z of [0.5]) tr.add(cyl([2.5, 1.2, z], [2.5, 1.235, z], 0.03, 8), { ...CHR, mir: true }); tr.add(bar(k, [[2.72, 0.62, 0], [2.86, 0.62, 0.0], [2.88, 0.72, 0]], 0.03, 4), { c: 0xe0221b, k: "gloss" }); }
      aero(k, 2.76, 1.24, 0.3, { bow: 0.1, skirt: [-0.8, 0.86, 1.16], canard: [2.44, 0.62, 1.2] });
      addPaint(pa, A, cbox(0.16, 0.13, 0.22, 0.03, null, D), T(0.52, 1.52, 1.14), true);
      // tail: twin round lamps each side, diffuser, one fat pipe
      tr.add(skin(k, "N", rect(-1.0, 1.0, 1.0, 1.28), 6, 2, 0.012), BLK); for (const z of [0.6, 0.84]) k.tail.add(cyl([-2.63, 1.15, z], [-2.56, 1.15, z], 0.1, D ? 14 : 8), { mir: true }); if (D) tr.add(skin(k, "N", rect(-0.24, 0.24, 1.06, 1.23), 1, 1, 0.022), { c: 0xffffff, uv: "plate", k: "gloss" });
      tr.add(cbox(0.4, 0.05, 1.5, 0.015, v => { if (v.x < 0) v.y += 0.12; }, D), { m: T(-2.5, 0.36, 0), ...(k.D ? CB : { c: 0x060607 }) }); for (const z of D ? [0.2, 0.5] : [0.4]) tr.add(plate([[0.2, 0], [-0.24, 0.02], [-0.24, 0.24], [0.2, 0.1]], 0.02, 0.005, 0), { m: T(-2.5, 0.3, z), ...(k.D ? CB : { c: 0x060607 }), mir: true }); tr.add(cyl([-2.86, 0.6, 0.68], [-2.4, 0.52, 0.66], 0.1, D ? 14 : 7, 0.1, true), CHR); tr.add(new THREE.CircleGeometry(0.088, 12).rotateY(-Math.PI/2), { m: T(-2.82, 0.594, 0.68), c: 0x040404 });
      carWing(k, { x: -2.38, y: 2.1, len: 0.64, w: 2.3, h: 0.68, post: [0.62], px: 0.22 });
    },
    midnight(k) {      // square two-door: long hood, big mouth, four round tail lamps, tall wing
      const { D, tr, pa, A } = k; k.bump = 0; k.twW = 0.5; k.chW = 0.5;
      const d = { xF: 2.74, xR: -2.6, mid: 0.92, tl: 0.05, tt: 0.03, r: 0.07, crease: 0.035, creaseY: 1.06, w: sp([[-2.6, 1.12], [-1.5, 1.22], [-0.5, 1.12], [0.4, 1.11], [1.64, 1.22], [2.35, 1.15], [2.74, 1.04]]),
        ys: sp([[-2.6, 1.5], [-1.5, 1.52], [-0.4, 1.43], [0.8, 1.4], [1.7, 1.39], [2.3, 1.3], [2.74, 1.14]]), yc: sp([[-2.6, 1.52], [-1.5, 1.52], [0.6, 1.45], [1.8, 1.4], [2.74, 1.17]]), b: sp([[-2.6, 0.5], [-2.25, 0.4], [0, 0.32], [2.3, 0.32], [2.74, 0.36]]),
        arches: [{ x: 1.64, y: 0.6, rx: 0.8, ry: 0.7, fl: 0.16, fw: 0.2 }, { x: -1.5, y: 0.62, rx: 0.8, ry: 0.72, fl: 0.2, fw: 0.2 }], front: { rx: 0.1, ry: 0.05, rw: 0.08, rb: 0.02 }, rear: { rx: 0.06, ry: 0.04, rw: 0.05, rb: 0.03 }, capB: 0.07, q: f => sstep(0.5, 0.78, f), nT: [4, 6, 9],
        bump: (x, z) => 0.045*sstep(0.62, 0.5, Math.abs(z))*sstep(0.72, 0.95, x)*sstep(2.5, 1.9, x) };
      loft(pa, tr, A, d, D);
      const P = [[0.8, 1.42], [0.06, 2.02], [-1.06, 2.05], [-1.8, 1.52]], cab = { prof: P, base: 1.4, w: sp([[-1.8, 0.95], [-1.06, 1.02], [0, 1.04], [0.8, 0.98]]), tum: 0.32, tumC: 0.05, r: 0.075, crown: 0.03, pr: 0.12, bow: sp([[-1.8, -0.06], [-1.06, 0], [0, 0], [0.8, 0.14]]) };
      loft(pa, tr, A, cab, D); winTop(tr, cab, P[0], P[1], 0.09, 0.9, 0.95, 0.95, D); winTop(tr, cab, P[2], P[3], 0.12, 0.86, 0.9, 0.9, D); winSide(tr, cab, 1.55, 1.91, -0.5, 0.54, -0.5, 0.14, D); winSide(tr, cab, 1.55, 1.9, -1.44, -0.63, -1.12, -0.63, D);
      // slanted lamp units with two round lights, thin grille, deep mouth with the intercooler showing
      tr.add(skin(k, "X", [[0.5, 0.94], [0.99, 0.97], [1.0, 1.1], [0.54, 1.07]], 5, 2, 0.014), { ...BLK, mir: true }); for (const z of [0.64, 0.85]) { const y = 1.015 + (z - 0.64)*0.08; lamp(tr, noseX(k, z, y) + 0.004, y, z, z < 0.7 ? 0.05 : 0.058, D, 0.12); }
      tr.add(skin(k, "X", rect(-0.46, 0.46, 0.95, 1.05), 8, 1, 0.014), { c: 0xffffff, uv: "mesh", k: "gloss" }); tr.add(skin(k, "X", [[-0.66, 0.42], [0.66, 0.42], [0.58, 0.82], [-0.58, 0.82]], 8, 3, 0.012), BLK); tr.add(skin(k, "X", rect(-0.52, 0.52, 0.47, 0.76), 6, 2, 0.026), { c: 0xb9bfc6, uv: "vent", k: "alu" });
      tr.add(skin(k, "X", [[0.74, 0.46], [1.0, 0.48], [0.98, 0.74], [0.68, 0.78]], 3, 2, 0.013), { c: 0xffffff, uv: "mesh", k: "gloss", mir: true }); tr.add(skin(k, "X", rect(0.76, 0.94, 0.82, 0.88), 2, 1, 0.014), { c: 0xff9a2a, k: "gloss", mir: true });
      if (D) { for (const z of [0.36]) tr.add(skin(k, "y", [[1.9, z - 0.13], [1.42, z - 0.15], [1.42, z + 0.13], [1.86, z + 0.1]], 3, 2, 0.013), { c: 0x3a3d42, uv: "vent", mir: true }); for (let i = 0; i < 3; i++) tr.add(skin(k, "z", [[0.86 - i*0.1, 0.86], [0.92 - i*0.1, 0.86], [0.88 - i*0.1, 1.2], [0.82 - i*0.1, 1.2]], 1, 2, 0.012), { ...BLK, mir: true }); tr.add(bar(k, [[2.72, 0.6, 0.3], [2.88, 0.6, 0.3], [2.9, 0.7, 0.3]], 0.03, 4), { c: 0xe0221b, k: "gloss" }); }
      aero(k, 2.8, 1.28, 0.3, { bow: 0.1, skirt: [-0.8, 0.88, 1.2], canard: [2.46, 0.62, 1.24] });
      addPaint(pa, A, cbox(0.17, 0.14, 0.22, 0.03, null, D), T(0.56, 1.55, 1.16), true);
      // four round lamps: the outer pair bigger, each with a dark middle
      tr.add(skin(k, "N", rect(-1.04, 1.04, 1.04, 1.33), 8, 2, 0.012), BLK); for (const [z, r] of [[0.52, 0.098], [0.84, 0.124]]) { k.tail.add(cyl([-2.72, 1.185, z], [-2.62, 1.185, z], r, D ? 18 : 9), { mir: true }); if (D) { tr.add(cyl([-2.728, 1.185, z], [-2.7, 1.185, z], r*0.42, 12), { c: 0x1a0505, k: "gloss", mir: true }); tr.add(new THREE.TorusGeometry(r*1.08, 0.014, 5, 18).rotateY(Math.PI/2), { m: T(-2.71, 1.185, z), c: 0x55585e, k: "chrome", mir: true }); } }
      if (D) tr.add(skin(k, "N", rect(-0.24, 0.24, 0.74, 0.92), 1, 1, 0.022), { c: 0xffffff, uv: "plate", k: "gloss" });
      tr.add(cbox(0.42, 0.05, 1.6, 0.015, v => { if (v.x < 0) v.y += 0.13; }, D), { m: T(-2.52, 0.36, 0), ...(D ? CB : { c: 0x060607 }) }); for (const z of D ? [0.16, 0.42, 0.68] : [0.4]) tr.add(plate([[0.22, 0], [-0.28, 0.02], [-0.28, 0.26], [0.22, 0.1]], 0.02, 0.005, 0), { m: T(-2.52, 0.3, z), ...(D ? CB : { c: 0x060607 }), mir: true });
      tr.add(cyl([-2.92, 0.58, -0.8], [-2.4, 0.52, -0.78], 0.115, D ? 16 : 8, 0.115, true), CHR); tr.add(new THREE.CircleGeometry(0.1, 14).rotateY(-Math.PI/2), { m: T(-2.88, 0.576, -0.8), c: 0x040404 });
      carWing(k, { x: -2.4, y: 2.2, len: 0.62, w: 2.36, h: 0.74, post: [0.74], px: 0.2 }); if (!k.look.wing) foil(k, { x: -2.34, y: 1.9, len: 0.3, w: 1.5, kick: 0.25 }, 3);
    },
    viking(k) {        // teardrop hypercar: wraparound visor, long tail, very big swan-neck wing
      const { D, tr, pa, A } = k; k.bump = 0; k.twW = 0.4; k.chW = 0.5; const cb = D ? CB : { c: 0x0b0c0e };
      const d = { xF: 2.84, xR: -2.66, mid: 0.82, tl: 0.07, tt: 0.07, r: 0.15, crease: 0.02, creaseY: 1.0, w: sp([[-2.66, 1.22], [-2.1, 1.42], [-1.5, 1.48], [-0.95, 1.36], [-0.4, 1.17], [0.4, 1.14], [1.72, 1.4], [2.4, 1.24], [2.84, 0.94]]),
        ys: sp([[-2.66, 1.3], [-1.6, 1.5], [-0.7, 1.28], [0.5, 1.12], [1.6, 1.4], [2.0, 1.33], [2.4, 1.06], [2.84, 0.6]]), yc: sp([[-2.66, 1.18], [-1.4, 1.3], [0, 1.16], [1.2, 1.02], [1.8, 0.9], [2.4, 0.7], [2.84, 0.52]]), b: sp([[-2.66, 0.66], [-2.3, 0.44], [0, 0.3], [2.2, 0.3], [2.84, 0.33]]),
        arches: [{ x: 1.72, y: 0.6, rx: 0.78, ry: 0.68, fl: 0.05, fw: 0.18 }, { x: -1.52, y: 0.67, rx: 0.84, ry: 0.75, fl: 0.06, fw: 0.18 }], front: { rx: 0.42, ry: 0.06, rw: 0.38, rb: 0.0 }, rear: { rx: 0.16, ry: 0.05, rw: 0.12, rb: 0.04 }, capB: 0.1, q: f => sstep(0.3, 0.6, f), nT: [5, 7, 11] };
      loft(pa, tr, A, d, D);
      const P = [[1.62, 0.98], [0.42, 1.66], [-0.42, 1.74], [-2.4, 1.24]], cab = { prof: P, base: 0.96, w: sp([[-2.4, 0.34], [-1.4, 0.68], [-0.4, 0.95], [0.4, 0.97], [1.1, 0.82], [1.62, 0.56]]), tum: 0.3, tumC: 0.14, r: 0.12, crown: 0.05, pr: 0.42, bow: sp([[-2.4, 0], [0.3, 0], [1.62, 0.24]]) }, C = new Soup();
      loft(C, new Soup(), A, cab, D); loft(pa, tr, A, cab, D);
      // the visor: one dark band from door to door
      tr.add(skin(k, "z", [[-0.66, 1.22], [1.34, 1.04], [0.52, 1.56], [-0.34, 1.62]], [4, 8, 16][D], [2, 4, 8][D], D ? 0.02 : 0.045, C), { c: 0x12181e, k: "glass", mir: true }); tr.add(skin(k, "y", [[1.6, 0.3], [0.36, 0.6], [0.1, 0.93], [1.32, 0.68]], [4, 8, 16][D], [2, 4, 7][D], D ? 0.022 : 0.05, C), { c: 0x12181e, k: "glass", mir: true }); winTop(tr, cab, P[0], P[1], 0.05, 0.97, 1.0, 1.0, D, "glass", 0x12181e);
      // roof scoop, spine and engine louvres
      tr.add(cbox(0.4, 0.1, 0.34, 0.04, v => { if (v.x < 0) v.y = Math.min(v.y, -0.02); }, D), { m: T(-0.3, 1.8, 0), ...cb }); tr.add(cbox(0.02, 0.06, 0.26, 0.005, null, 0), { m: T(-0.095, 1.805, 0), c: 0x050505 }); addPaint(pa, A, plate([[-1.2, -0.02], [0.35, 0.0], [0.1, 0.08], [-0.9, 0.3], [-1.24, 0.34]], 0.035, 0.012, D), T(-1.12, 1.52, 0));
      if (D) for (let i = 0; i < 6; i++) { const x = -0.82 - i*0.2; tr.add(skin(k, "y", [[x, 0.1], [x - 0.09, 0.1], [x - 0.13, 0.5 - i*0.045], [x - 0.04, 0.52 - i*0.045]], 1, 4, 0.016), { ...BLK, mir: true }); }
      // big scooped side intake and air blade
      tr.add(skin(k, "z", [[-0.98, 0.56], [-0.22, 0.5], [-0.42, 1.06], [-0.98, 1.24]], 6, 5, 0.012), { ...BLK, mir: true }); if (D) tr.add(skin(k, "z", [[-0.94, 0.62], [-0.66, 0.6], [-0.72, 1.12], [-0.94, 1.18]], 2, 3, 0.02), { c: 0xffffff, uv: "mesh", k: "gloss", mir: true }); flat(k, plate([[-0.3, 0.44], [-0.14, 0.44], [-0.36, 1.08], [-0.62, 1.26], [-0.5, 1.04]], 0.035, 0.01, D), 0, T(0, 0, 1.25, 0.03, 0.12), true);
      // tall slim lamps, nose ducts, louvres over the front wheels
      tr.add(skin(k, "y", [[2.5, 0.58], [2.14, 0.82], [1.98, 1.12], [2.42, 0.86]], 7, 4, 0.014), { ...BLK, mir: true }); for (const z of [0.72, 0.86, 1.0]) tr.add(skin(k, "y", [[2.36 - (z - 0.72)*0.55, z - 0.045], [2.25 - (z - 0.72)*0.55, z - 0.045], [2.25 - (z - 0.72)*0.55, z + 0.03], [2.36 - (z - 0.72)*0.55, z + 0.03]], 2, 1, 0.026), { c: 0xf4f9ff, k: "lamp", mir: true });
      tr.add(skin(k, "X", [[0.2, 0.36], [0.94, 0.36], [0.84, 0.5], [0.26, 0.46]], 5, 1, 0.014), { c: 0xffffff, uv: "mesh", k: "gloss", mir: true }); if (D) for (let i = 0; i < 4; i++) tr.add(skin(k, "y", [[1.56 - i*0.12, 0.98], [1.62 - i*0.12, 0.98], [1.62 - i*0.12, 1.26], [1.56 - i*0.12, 1.26]], 1, 3, 0.012), { ...BLK, mir: true });
      // splitter, skirts, tall diffuser
      tr.add(cbox(0.7, 0.04, 2.66, 0.015, v => { v.x -= v.z*v.z*0.24*(v.x > 0 ? 1 : 0); }, D ? 1 : 0), { m: T(2.72, 0.27, 0), ...cb }); tr.add(cbox(0.36, 0.24, 0.03, 0.01, v => { if (v.x > 0 && v.y > 0) v.y = -0.02; }, D), { m: T(2.58, 0.4, 1.2), ...cb, mir: true }); tr.add(cbox(1.76, 0.05, 0.22, 0.015, null, D), { m: T(0.1, 0.27, 1.22), ...cb, mir: true });
      tr.add(cbox(0.8, 0.06, 1.8, 0.02, v => { if (v.x < 0) v.y += 0.3; }, D), { m: T(-2.46, 0.36, 0), ...cb }); for (const z of D ? [0.14, 0.42, 0.72] : [0.42]) tr.add(plate([[0.36, 0], [-0.48, 0.06], [-0.48, 0.42], [0.36, 0.08]], 0.025, 0.006, 0), { m: T(-2.42, 0.26, z), ...cb, mir: true });
      // tail: open mesh, hooked lamps, one wide pair of pipes
      tr.add(skin(k, "N", [[-1.0, 0.72], [1.0, 0.72], [1.06, 1.06], [-1.06, 1.06]], 14, 5, 0.02), { c: 0xffffff, uv: "mesh", k: "gloss" }); k.tail.add(skin(k, "N", rect(0.56, 1.12, 1.06, 1.1), 6, 1, 0.032), { mir: true }); k.tail.add(skin(k, "N", [[1.06, 0.8], [1.12, 0.8], [1.13, 1.07], [1.07, 1.07]], 1, 4, 0.032), { mir: true });
      for (const z of [0.14]) { tr.add(cyl([-2.88, 0.9, z], [-2.55, 0.9, z], 0.125, D ? 18 : 8, 0.125, true), { c: 0xb9a58f, k: "bright", mir: true }); tr.add(new THREE.CircleGeometry(0.112, 14).rotateY(-Math.PI/2), { m: T(-2.82, 0.9, z), c: 0x040404, mir: true }); }
      addPaint(pa, A, cbox(0.24, 0.1, 0.2, 0.04, v => { if (v.x < 0) v.y *= 0.6; }, D), T(0.94, 1.36, 1.2), true); tr.add(cbox(0.06, 0.03, 0.34, 0.01, null, 0), { m: T(0.9, 1.3, 1.02, -0.25), c: 0x121316, mir: true });
      carWing(k, { x: -2.42, y: 2.24, len: 0.7, w: 2.86, h: 0.0, post: [], px: 0.24 }); const wy = k.look.wing === 2 ? 2.24 : k.look.wing === 1 ? 2.38 : 2.24; for (const z of [0.5]) tr.add(plate([[0.62, 1.3], [0.86, 1.3], [0.62, wy + 0.1], [0.3, wy + 0.27], [-0.02, wy + 0.2], [0.0, wy + 0.08], [0.28, wy + 0.17], [0.46, wy + 0.02]], 0.045, 0.012, D), { m: T(-2.45, 0, z), ...cb, mir: true });
    },
    jesko(k) {         // LayerUp Prints Koenigsegg Jesko: Viking teardrop hypercar + coral-orange front lip & skirt trims
      BUILD.viking(k);
      const { D } = k;
      flat(k, cbox(0.16, 0.055, 2.68, 0.012, v => { v.x -= v.z*v.z*0.24; }, D ? 1 : 0), 2, T(2.98, 0.275, 0));
      flat(k, cbox(1.8, 0.06, 0.12, 0.012, null, D), 2, T(0.1, 0.28, 1.31), true);
    },
    chiron(k) {        // LayerUp Prints Bugatti Chiron: sculpted wide hypercar, coral horseshoe grille, C-line arch, full LED tailbar
      const { D, tr, pa, A } = k; k.bump = 0; k.twW = 0.4; k.chW = 0.5; const cb = D ? CB : { c: 0x0b0c0e };
      const d = { xF: 2.78, xR: -2.54, mid: 0.86, tl: 0.07, tt: 0.06, r: 0.14, crease: 0.025, creaseY: 1.04,
        w: sp([[-2.54, 1.24], [-1.52, 1.46], [-0.5, 1.24], [0.45, 1.2], [1.7, 1.36], [2.42, 1.22], [2.78, 0.98]]),
        ys: sp([[-2.54, 1.32], [-1.52, 1.48], [-0.45, 1.32], [0.55, 1.22], [1.7, 1.3], [2.35, 1.08], [2.78, 0.72]]),
        yc: sp([[-2.54, 1.28], [-1.4, 1.38], [0, 1.26], [1.25, 1.12], [2.2, 0.92], [2.78, 0.68]]),
        b: sp([[-2.54, 0.58], [-2.2, 0.4], [0, 0.3], [2.25, 0.3], [2.78, 0.34]]),
        arches: [{ x: 1.7, y: 0.61, rx: 0.8, ry: 0.7, fl: 0.07, fw: 0.18 }, { x: -1.52, y: 0.67, rx: 0.85, ry: 0.76, fl: 0.08, fw: 0.18 }],
        front: { rx: 0.32, ry: 0.07, rw: 0.28, rb: 0.02 }, rear: { rx: 0.12, ry: 0.05, rw: 0.1, rb: 0.03 }, capB: 0.09, q: f => sstep(0.28, 0.58, f), nT: [5, 7, 11] };
      loft(pa, tr, A, d, D);
      const P = [[1.48, 1.04], [0.34, 1.76], [-0.62, 1.78], [-2.36, 1.32]], cab = { prof: P, base: 1.02, w: sp([[-2.36, 0.76], [-1.2, 0.94], [-0.25, 1.02], [0.55, 0.98], [1.48, 0.72]]), tum: 0.28, tumC: 0.1, r: 0.12, crown: 0.055, pr: 0.28, bow: sp([[-2.36, 0], [0.3, 0], [1.48, 0.18]]) };
      loft(pa, tr, A, cab, D);
      winTop(tr, cab, P[0], P[1], 0.1, 0.92, 0.94, 0.92, D);
      winSide(tr, cab, 1.24, 1.62, -0.66, 0.64, -0.34, 0.22, D);
      // iconic Bugatti horseshoe grille with slim coral-orange rim + quad-LED slim headlights + side front intakes
      tr.add(skin(k, "X", rect(-0.24, 0.24, 0.36, 0.74), 6, 4, 0.016), { c: 0xffffff, uv: "mesh", k: "gloss" });
      flat(k, bar(k, [[2.8, 0.37, -0.22], [2.81, 0.65, -0.22], [2.79, 0.75, -0.1], [2.78, 0.77, 0], [2.79, 0.75, 0.1], [2.81, 0.65, 0.22], [2.8, 0.37, 0.22]], 0.024, 16), 2);
      tr.add(skin(k, "X", [[0.32, 0.38], [0.96, 0.38], [0.92, 0.58], [0.34, 0.58]], 5, 2, 0.015), { c: 0xffffff, uv: "mesh", k: "gloss", mir: true });
      tr.add(skin(k, "X", [[0.42, 0.68], [0.98, 0.68], [0.96, 0.8], [0.44, 0.78]], 5, 2, 0.018), { ...BLK, mir: true });
      for (let i = 0; i < 4; i++) tr.add(skin(k, "X", rect(0.48 + i*0.11, 0.56 + i*0.11, 0.71, 0.77), 1, 1, 0.03), { c: 0xf4f9ff, k: "lamp", mir: true });
      // sculpted side intake behind door (clean flush skin, no floating tubes!)
      tr.add(skin(k, "z", [[-0.94, 0.56], [-0.54, 0.56], [-0.62, 1.18], [-0.94, 1.24]], 4, 4, 0.014), { ...BLK, mir: true });
      // sleek flush carbon splitter & side skirts with thin coral edge trim + dark diffuser & quad exhausts + full-width LED tailbar
      tr.add(cbox(0.36, 0.035, 2.34, 0.012, v => { v.x -= v.z*v.z*0.16; }, D ? 1 : 0), { m: T(2.68, 0.285, 0), ...cb });
      flat(k, cbox(0.06, 0.025, 2.32, 0.008, v => { v.x -= v.z*v.z*0.16; }, 0), 2, T(2.85, 0.285, 0));
      tr.add(cbox(1.66, 0.04, 0.14, 0.012, null, D), { m: T(0.1, 0.285, 1.18), ...cb, mir: true });
      flat(k, cbox(1.64, 0.025, 0.04, 0.008, null, 0), 2, T(0.1, 0.285, 1.24), true);
      tr.add(skin(k, "N", rect(-1.14, 1.14, 0.74, 1.14), 12, 4, 0.016), { c: 0xffffff, uv: "mesh", k: "gloss" });
      k.tail.add(skin(k, "N", rect(-1.1, 1.1, 0.96, 1.03), 12, 1, 0.032));
      tr.add(cbox(0.58, 0.06, 1.76, 0.02, v => { if (v.x < 0) v.y += 0.22; }, D), { m: T(-2.42, 0.34, 0), ...cb });
      for (const z of [0.16, 0.38]) tr.add(cyl([-2.72, 0.56, z], [-2.42, 0.54, z], 0.072, D ? 12 : 6, 0.072, true), { ...CHR, mir: true });
      addPaint(pa, A, cbox(0.22, 0.1, 0.2, 0.04, null, D), T(0.84, 1.4, 1.16), true);
      // sleek low Bugatti active rear wing
      carWing(k, { x: -2.26, y: 1.62, len: 0.44, w: 2.1, h: 0.3, post: [0.6], px: 0.14 });
    },
    apollo(k) {        // Apollo Platinum: EXTREME razor-pointed V-nose track hypercar — narrow arrow nose (w=0.44), sunken hood trough, towering faceted fenders, 3D nostril bridge, shark-fin & triple exhaust
      k.noTower = k.noGuts = true; const { D, tr, pa, A } = k, cb = D ? CB : { c: 0x0b0c0e }, tHex = pickHex(k.look.trim), tCol = k.look.glow > 0 ? glowCol(k.look, 0x38e2ff) : (tHex ? parseInt(tHex.slice(1), 16) : 0x38e2ff), ICE = { c: k.look.glow > 0 ? tCol : 0x5eeeff, k: "lamp" }, GLW = { c: tCol, k: "strip" };
      const d = { xF: 3.18, xR: -2.66, mid: 0.76, tl: 0.03, tt: 0.03, r: 0.03, crease: 0.14, creaseY: 0.86,
        w: sp([[-2.66, 1.36], [-1.56, 1.5], [-0.46, 1.12], [0.58, 1.1], [1.76, 1.44], [2.48, 1.12], [3.18, 0.44]]),
        ys: sp([[-2.66, 1.24], [-1.56, 1.42], [-0.46, 1.1], [0.64, 0.96], [1.76, 1.27], [2.46, 0.93], [3.18, 0.4]]),
        yc: sp([[-2.66, 1.22], [-1.3, 1.24], [0.4, 1.02], [1.62, 0.76], [2.44, 0.54], [3.18, 0.36]]),
        b: sp([[-2.66, 0.54], [-2.2, 0.32], [0, 0.26], [2.35, 0.26], [3.18, 0.29]]),
        arches: [{ x: 1.76, y: 0.6, rx: 0.8, ry: 0.7, fl: 0.12, fw: 0.18 }, { x: -1.56, y: 0.68, rx: 0.86, ry: 0.76, fl: 0.14, fw: 0.18 }],
        front: { rx: 0.12, ry: 0.03, rw: 0.08, rb: 0.01 }, rear: { rx: 0.08, ry: 0.04, rw: 0.06, rb: 0.04 }, capB: 0.04, q: f => sstep(0.36, 0.68, f), nT: [5, 8, 12], bump: (x, z) => { const a = Math.abs(z), e = sstep(0.5, 0.78, a)*(1 - sstep(0.95, 1.35, a)); return e*(x > 0 ? 0.07*(1 - sstep(0.25, 0.7, Math.abs(x - 1.76))) : 0.13*(1 - sstep(0.3, 0.8, Math.abs(x + 1.56)))); } };
      loft(pa, tr, A, d, D);
      // 3D sculpted carbon hood bridge & jagged front fender vents
      tr.add(cbox(0.88, 0.08, 0.72, 0.02, v => { v.y -= v.x*0.18; }, D), { m: T(2.14, 0.76, 0), ...cb });
      tr.add(bar(k, [[2.56, 0.7, 0.36], [1.72, 0.88, 0.38]], 0.02, 4), { ...GLW, mir: true });
      for (let i = 0; i < 3; i++) tr.add(cbox(0.1, 0.04, 0.3, 0.008, null, 0), { m: T(1.98 - i*0.16, 1.335, 1.12, 0, 0, -0.15), ...cb, mir: true });
      // teardrop hypercar canopy + tall carbon roof snorkel + glowing-edged central shark-fin spine
      const P = [[1.52, 0.88], [0.28, 1.66], [-0.52, 1.68], [-2.36, 1.22]], cab = { prof: P, base: 0.86, w: sp([[-2.36, 0.44], [-1.1, 0.78], [-0.2, 0.86], [0.5, 0.82], [1.52, 0.46]]), tum: 0.42, tumC: 0.14, r: 0.06, crown: 0.04, pr: 0.16, bow: sp([[-2.36, 0], [0.3, 0], [1.52, 0.22]]) };
      loft(pa, tr, A, cab, D);
      winTop(tr, cab, P[0], P[1], 0.08, 0.92, 0.95, 0.92, D); winSide(tr, cab, 1.18, 1.54, -0.68, 0.78, -0.38, 0.42, D);
      tr.add(cbox(0.64, 0.18, 0.32, 0.04, v => { if (v.x < 0) v.y *= 0.38; }, D), { m: T(-0.2, 1.74, 0), ...cb });
      tr.add(cbox(0.03, 0.11, 0.24, 0.01, null, 0), { m: T(0.12, 1.75, 0), c: 0x050607 });
      tr.add(plate([[-0.92, 0], [0.7, 0], [0.48, 0.18], [-0.58, 0.56], [-1.02, 0.56]], 0.04, 0.01, D), { m: T(-1.38, 1.38, 0), ...cb });
      tr.add(bar(k, [[-0.68, 1.56, 0], [-1.96, 1.94, 0], [-2.38, 1.94, 0]], 0.02, 8), GLW);
      for (let i = 0; i < 4; i++) { tr.add(cbox(0.22, 0.03, 0.68 - i*0.08, 0.008, null, D), { m: T(-0.92 - i*0.28, 1.62 - i*0.08, 0, 0, 0, 0.34), ...cb }); tr.add(cbox(0.05, 0.02, 0.56 - i*0.07, 0.004, null, 0), { m: T(-0.96 - i*0.28, 1.61 - i*0.08, 0, 0, 0, 0.34), ...GLW }); }
      // razor double-blade ice-blue headlights + extreme carbon splitter & double dive planes
      tr.add(skin(k, "y", [[2.92, 0.28], [2.16, 0.98], [2.0, 1.14], [2.42, 0.92]], 8, 3, 0.016), { ...BLK, mir: true });
      tr.add(skin(k, "y", [[2.86, 0.34], [2.2, 0.96], [2.1, 1.06], [2.36, 0.88]], 8, 2, 0.032), { ...ICE, mir: true });
      tr.add(cbox(0.84, 0.04, 2.7, 0.014, v => { v.x -= v.z*v.z*0.26*(v.x > 0 ? 1 : 0); }, D ? 1 : 0), { m: T(2.82, 0.26, 0), ...cb });
      for (const [cy, cw] of [[0.38, 1.24], [0.58, 1.28]]) { tr.add(cbox(0.42, 0.22, 0.035, 0.01, v => { if (v.x > 0 && v.y > 0) v.y = -0.02; }, D), { m: T(2.62, cy, cw), ...cb, mir: true }); }
      tr.add(cbox(1.86, 0.045, 0.22, 0.012, null, D), { m: T(0.08, 0.26, 1.28), ...cb, mir: true });
      tr.add(cbox(0.68, 0.38, 0.16, 0.03, v => { if (v.x < 0) v.z -= 0.08; }, D), { m: T(-0.62, 0.9, 1.22), ...BLK, mir: true });
      tr.add(bar(k, [[-0.3, 0.62, 1.26], [-0.46, 1.18, 1.24]], 0.02, 4), { ...GLW, mir: true });
      addPaint(pa, A, cbox(0.22, 0.1, 0.2, 0.035, null, D), T(0.84, 1.2, 1.12), true);
      tr.add(skin(k, "N", rect(-1.18, 1.18, 0.72, 1.12), 12, 4, 0.016), { c: 0xffffff, uv: "mesh", k: "gloss" });
      k.tail.add(skin(k, "N", rect(-1.16, 1.16, 1.0, 1.08), 12, 1, 0.034));
      tr.add(cbox(0.68, 0.06, 1.88, 0.02, v => { if (v.x < 0) v.y += 0.26; }, D), { m: T(-2.48, 0.34, 0), ...cb });
      for (const z of D ? [0.16, 0.44, 0.72] : [0.44]) tr.add(plate([[0.34, 0], [-0.42, 0.06], [-0.42, 0.34], [0.34, 0.08]], 0.022, 0.006, 0), { m: T(-2.44, 0.26, z), ...cb, mir: true });
      for (const [py, pz] of [[0.86, 0], [0.68, -0.15], [0.68, 0.15]]) { tr.add(cyl([-2.88, py, pz], [-2.52, py, pz], 0.09, D ? 14 : 7, 0.095, true), CHR); tr.add(new THREE.CircleGeometry(0.075, 12).rotateY(-Math.PI/2), { m: T(-2.85, py, pz), ...GLW }); }
      carWing(k, { x: -2.36, y: 2.12, len: 0.66, w: 2.66, h: 0.86, post: [0.58], px: 0.26 });
      if (!k.look.wing) tr.add(bar(k, [[-2.7, 2.18, 1.34], [-2.02, 2.12, 1.34]], 0.024, 4), { ...GLW, mir: true });
    },
    spyker(k) {        // Spyker Platinum: Champagne-Titanium aviation exotic — swept stealth headlights, twin rear aviation nacelles, glowing amber jet-turbine side pods (cleanly ahead of rear tire!), oval gold grille & glowing gold skirts
      k.noTower = k.noGuts = true; const { D, tr, pa, A } = k, cb = D ? CB : { c: 0x0b0c0e }, tHex = pickHex(k.look.trim), tCol = k.look.glow > 0 ? glowCol(k.look, 0xffa62b) : (tHex ? parseInt(tHex.slice(1), 16) : 0xffa62b), ICE = { c: 0xfff0c8, k: "lamp" }, JET = { c: tCol, k: "strip" }, GLD = { c: 0xe8b84a, k: "chrome" };
      const d = { xF: 2.94, xR: -2.54, mid: 0.88, tl: 0.1, tt: 0.08, r: 0.19, crease: 0, creaseY: 1.04,
        w: sp([[-2.54, 1.18], [-1.52, 1.38], [-0.48, 1.2], [0.52, 1.18], [1.76, 1.32], [2.42, 1.18], [2.94, 0.96]]),
        ys: sp([[-2.54, 1.3], [-1.52, 1.44], [-0.45, 1.28], [0.55, 1.24], [1.76, 1.34], [2.38, 1.12], [2.94, 0.72]]),
        yc: sp([[-2.54, 1.26], [-1.4, 1.34], [0, 1.26], [1.25, 1.18], [2.25, 0.96], [2.94, 0.68]]),
        b: sp([[-2.54, 0.56], [-2.18, 0.36], [0, 0.28], [2.25, 0.28], [2.94, 0.32]]),
        arches: [{ x: 1.76, y: 0.57, rx: 0.75, ry: 0.66, fl: 0.06, fw: 0.17 }, { x: -1.52, y: 0.65, rx: 0.83, ry: 0.73, fl: 0.08, fw: 0.17 }],
        front: { rx: 0.4, ry: 0.1, rw: 0.34, rb: 0.04 }, rear: { rx: 0.18, ry: 0.07, rw: 0.16, rb: 0.04 }, capB: 0.1, q: f => sstep(0.24, 0.56, f), nT: [5, 8, 12] };
      loft(pa, tr, A, d, D);
      // long rounded aviation canopy + gold-rimmed roof jet scoop + twin sculpted rear aviation nacelles
      const P = [[1.26, 1.1], [0.16, 1.76], [-0.66, 1.78], [-2.28, 1.28]], cab = { prof: P, base: 1.06, w: sp([[-2.28, 0.66], [-1.1, 0.9], [-0.2, 0.96], [0.5, 0.92], [1.26, 0.72]]), tum: 0.32, tumC: 0.16, r: 0.16, crown: 0.08, pr: 0.34, bow: sp([[-2.28, 0], [0.2, 0], [1.26, 0.22]]) };
      loft(pa, tr, A, cab, D);
      winTop(tr, cab, P[0], P[1], 0.09, 0.92, 0.95, 0.92, D); winTop(tr, cab, P[2], P[3], 0.14, 0.82, 0.86, 0.84, D); winSide(tr, cab, 1.24, 1.62, -0.72, 0.56, -0.36, 0.18, D);
      tr.add(cbox(0.56, 0.18, 0.34, 0.05, v => { if (v.x < 0) v.y *= 0.35; }, D), { m: T(-0.3, 1.84, 0), ...GLD });
      tr.add(cbox(0.03, 0.11, 0.24, 0.01, null, 0), { m: T(-0.01, 1.85, 0), ...JET });
      // twin sculpted platinum fighter-jet rear nacelle buttresses with glowing amber edge
      addPaint(pa, A, plate([[0.72, 0], [-0.7, 0], [-0.96, 0.4], [-0.45, 0.5]], 0.07, 0.02, D), T(-1.66, 1.34, 0.72, 0.12), true);
      tr.add(bar(k, [[-1.06, 1.5, 0.76], [-2.32, 1.76, 0.8]], 0.024, 6), { ...JET, mir: true });
      // iconic Spyker wide oval front mesh grille with bright gold-chrome ring + hood NACA vents
      tr.add(skin(k, "X", [[-0.64, 0.36], [0.64, 0.36], [0.58, 0.68], [-0.58, 0.68]], 10, 4, 0.016), { c: 0xffffff, uv: "mesh", k: "gloss" });
      tr.add(bar(k, [[2.94, 0.37, -0.58], [2.95, 0.52, -0.64], [2.94, 0.67, -0.54], [2.93, 0.69, 0], [2.94, 0.67, 0.54], [2.95, 0.52, 0.64], [2.94, 0.37, 0.58], [2.94, 0.36, 0], [2.94, 0.37, -0.58]], 0.032, 24), GLD);
      if (D) for (const z of [0.42]) tr.add(skin(k, "y", [[2.16, z - 0.15], [1.62, z - 0.19], [1.62, z + 0.19], [2.16, z + 0.15]], 4, 3, 0.016), { c: 0x101216, uv: "mesh", mir: true });
      // swept angular stealth aviation headlights with warm-white LED cores
      tr.add(skin(k, "y", [[2.7, 0.56], [2.22, 0.96], [2.06, 1.04], [2.52, 0.54]], 8, 3, 0.016), { ...BLK, mir: true });
      tr.add(skin(k, "y", [[2.64, 0.6], [2.28, 0.92], [2.2, 0.96], [2.52, 0.59]], 6, 1, 0.028), { ...ICE, mir: true });
      // twin stacked Spyker jet-turbine side pods with glowing amber-gold turbine rings cleanly AHEAD of the rear tire!
      tr.add(cyl([-0.78, 1.18, 1.2], [-0.36, 1.2, 1.28], 0.145, D ? 18 : 8, 0.165, true), { ...GLD, mir: true });
      tr.add(new THREE.CircleGeometry(0.13, 14).rotateY(Math.PI/2), { m: T(-0.365, 1.2, 1.28), ...JET, mir: true });
      tr.add(new THREE.CircleGeometry(0.075, 12).rotateY(Math.PI/2), { m: T(-0.355, 1.2, 1.28), c: 0x100804, mir: true });
      tr.add(cyl([-0.76, 0.64, 1.2], [-0.34, 0.64, 1.28], 0.15, D ? 18 : 8, 0.17, true), { ...GLD, mir: true });
      tr.add(new THREE.CircleGeometry(0.135, 14).rotateY(Math.PI/2), { m: T(-0.345, 0.64, 1.28), ...JET, mir: true });
      tr.add(new THREE.CircleGeometry(0.08, 12).rotateY(Math.PI/2), { m: T(-0.335, 0.64, 1.28), c: 0x100804, mir: true });
      // gold-edged carbon splitter & side skirts + chrome mirrors
      tr.add(cbox(0.5, 0.04, 2.42, 0.012, v => { v.x -= v.z*v.z*0.18; }, D ? 1 : 0), { m: T(2.8, 0.27, 0), ...cb });
      tr.add(bar(k, [[3.02, 0.28, 0.08], [2.9, 0.28, 0.68], [2.62, 0.28, 1.16]], 0.022, 10), { ...JET, mir: true });
      tr.add(cbox(1.74, 0.045, 0.18, 0.012, null, D), { m: T(0.1, 0.27, 1.22), ...cb, mir: true });
      tr.add(bar(k, [[-0.68, 0.29, 1.31], [0.96, 0.29, 1.31]], 0.022, 4), { ...JET, mir: true });
      addPaint(pa, A, new THREE.SphereGeometry(0.11, 12, 8).scale(1.2, 0.75, 1.0), T(0.76, 1.4, 1.16), true);
      tr.add(cyl([0.74, 1.34, 1.0], [0.76, 1.39, 1.14], 0.018, 6), { ...GLD, mir: true });
      // aviation rear: mesh panel, quad glowing afterburner taillights, carbon diffuser, twin wide jet-cannon exhausts
      tr.add(skin(k, "N", rect(-1.12, 1.12, 0.72, 1.12), 10, 4, 0.016), { c: 0xffffff, uv: "mesh", k: "gloss" });
      for (const z of [0.58, 0.88]) k.tail.add(cyl([-2.62, 0.96, z], [-2.52, 0.96, z], 0.115, D ? 14 : 8), { mir: true });
      tr.add(cbox(0.6, 0.06, 1.76, 0.02, v => { if (v.x < 0) v.y += 0.22; }, D), { m: T(-2.42, 0.34, 0), ...cb });
      for (const z of [0.34]) { tr.add(cyl([-2.84, 0.58, z], [-2.42, 0.56, z], 0.125, D ? 16 : 7, 0.13, true), { ...GLD, mir: true }); tr.add(new THREE.CircleGeometry(0.1, 12).rotateY(-Math.PI/2), { m: T(-2.81, 0.58, z), ...JET, mir: true }); }
      if (k.look.wing) carWing(k, { x: -2.28, y: 1.94, len: 0.52, w: 2.28, h: 0.58, post: [0.6], px: 0.2 });
    },
    p918(k) {          // 918 Platinum: True Porsche 918 Spyder — smooth low sloping Porsche nose, flush rounded 918 headlights, curved wrap-around Spyder windshield, twin roll-hoops & TOP-EXIT twin pipes
      k.noTower = k.noGuts = true; k.bump = 0; const { D, tr, pa, A } = k, cb = D ? CB : { c: 0x0b0c0e }, tHex = pickHex(k.look.trim), tCol = k.look.glow > 0 ? glowCol(k.look, 0xc4ff1a) : (tHex ? parseInt(tHex.slice(1), 16) : 0xc4ff1a), LIME = { c: tCol, k: "strip" };
      const pit = (x, z) => x < 0.72 && x > -0.78 && Math.abs(z) < 0.82 ? -0.46 : 0;
      const d = { xF: 3.12, xR: -2.58, mid: 0.8, tl: 0.07, tt: 0.07, r: 0.16, crease: 0.02, creaseY: 0.94, capB: 0.08,
        w: sp([[-2.58, 1.24], [-1.52, 1.42], [-0.45, 1.18], [0.55, 1.16], [1.76, 1.34], [2.48, 1.22], [3.12, 0.96]]),
        ys: sp([[-2.58, 1.24], [-1.52, 1.38], [-0.45, 1.18], [0.55, 1.12], [1.76, 1.22], [2.48, 0.94], [3.12, 0.5]]),
        yc: sp([[-2.58, 1.22], [-1.35, 1.28], [0.45, 1.1], [1.76, 1.06], [2.48, 0.82], [3.12, 0.48]]),
        b: sp([[-2.58, 0.52], [-2.2, 0.34], [0, 0.27], [2.4, 0.27], [3.12, 0.3]]),
        arches: [{ x: 1.76, y: 0.57, rx: 0.76, ry: 0.67, fl: 0.07, fw: 0.17 }, { x: -1.52, y: 0.66, rx: 0.84, ry: 0.74, fl: 0.1, fw: 0.17 }],
        front: { rx: 0.4, ry: 0.08, rw: 0.32, rb: 0.02 }, rear: { rx: 0.16, ry: 0.06, rw: 0.12, rb: 0.04 },
        q: f => sstep(0.28, 0.62, f), cuts: [0.72, -0.78], topZ: [0.84, 0.8], nT: [5, 8, 12], bump: pit };
      loft(pa, tr, A, d, D);
      // open-top Spyder cockpit: carbon tub, dual racing bucket seats with Acid-Lime harnesses, dash, steering wheel
      tr.add(cbox(1.48, 0.04, 1.62, 0.01, null, 0), { m: T(-0.04, 0.7, 0), c: 0x101216 });
      seat(k, -0.26, 0.8, 0.4, 1.0, 0xc4ff1a);
      tr.add(cbox(0.18, 0.24, 1.56, 0.05, null, D), { m: T(0.6, 1.04, 0, 0, 0, 0.3), c: 0x15181f });
      if (D) tr.add(new THREE.TorusGeometry(0.15, 0.022, 6, 18).rotateY(Math.PI/2), { m: T(0.36, 1.12, 0.38, 0, 0, 0.35), c: 0x0d0f12 });
      // sleek curved wrap-around Porsche 918 Spyder windshield with silver-chrome A-pillar frame
      { const S1 = new Soup(), nz = D ? 14 : 6; grid(S1, 3, nz, (i, j) => { const t = i/3, q = j/nz*2 - 1; return [1.08 - t*0.64 - q*q*0.36*(1 - t*0.18), 1.08 + t*0.44 - q*q*0.07*t, q*(0.96 - t*0.12)]; }); weld(S1, 0.9); const g = S1.geo0(); tr.add(g, { c: 0x14202c, k: "glass" }); const g2 = g.clone(), id = [...g.index.array]; for (let i = 0; i < id.length; i += 3) { const t = id[i]; id[i] = id[i+1]; id[i+1] = t; } g2.setIndex(id); g2.computeVertexNormals(); tr.add(g2, { c: 0x14202c, k: "glass" }); }
      tr.add(bar(k, both([[0.72, 1.08, 0.96], [0.22, 1.48, 0.84], [0.42, 1.53, 0.42], [0.45, 1.54, 0]]), 0.032, 20), CHR);
      for (const z of [-0.42, 0.42]) {
        addPaint(pa, A, cbox(0.84, 0.34, 0.4, 0.08, v => { if (v.x < 0) { v.y *= 0.35; v.z *= 0.72; } }, D), T(-1.16, 1.4, z));
        tr.add(bar(k, [[-0.82, 1.14, z - 0.16], [-0.84, 1.54, z - 0.11], [-0.84, 1.62, z], [-0.84, 1.54, z + 0.11], [-0.82, 1.14, z + 0.16]], 0.036, 12), { c: 0x14161a, k: "gloss" });
      }
      // iconic top-exit twin chrome exhaust pipes behind the headrests!
      for (const z of [-0.24, 0.24]) {
        tr.add(cyl([-1.24, 1.32, z], [-1.36, 1.5, z], 0.11, D ? 16 : 8, 0.115, true), CHR);
        tr.add(new THREE.CircleGeometry(0.095, 14).rotateX(-Math.PI/2 + 0.55), { m: T(-1.35, 1.495, z), ...LIME });
      }
      tr.add(cbox(0.7, 0.04, 0.86, 0.01, null, 0), { m: T(-1.68, 1.3, 0), c: 0xffffff, uv: "mesh", k: "gloss" });
      // authentic rounded Porsche 918 Spyder headlights cleanly seated on the smooth front fenders
      roundLamp(k, 2.5, 0.86, 0.92, 0.2, 0.62, 0.26, { tall: 1.25 });
      tr.add(skin(k, "X", [[0.24, 0.32], [0.94, 0.32], [0.88, 0.52], [0.28, 0.5]], 6, 3, 0.016), { c: 0xffffff, uv: "mesh", k: "gloss", mir: true });
      tr.add(cbox(0.56, 0.42, 0.16, 0.03, v => { if (v.x < 0) v.z -= 0.08; }, D), { m: T(-0.62, 0.8, 1.2), ...BLK, mir: true });
      tr.add(cbox(0.54, 0.04, 2.42, 0.014, v => { v.x -= v.z*v.z*0.18; }, D ? 1 : 0), { m: T(2.98, 0.265, 0), ...cb });
      tr.add(cbox(1.76, 0.045, 0.18, 0.012, null, D), { m: T(0.1, 0.265, 1.22), ...cb, mir: true });
      mirrorOn(k, [0.76, 1.14, 1.06], [0.74, 1.28, 1.22]);
      tr.add(skin(k, "N", rect(-1.14, 1.14, 0.7, 1.06), 12, 4, 0.016), { c: 0xffffff, uv: "mesh", k: "gloss" });
      k.tail.add(skin(k, "N", rect(-1.12, 1.12, 0.96, 1.03), 12, 1, 0.034));
      tr.add(cbox(0.58, 0.06, 1.8, 0.02, v => { if (v.x < 0) v.y += 0.22; }, D), { m: T(-2.44, 0.34, 0), ...cb });
      for (const z of D ? [0.16, 0.44, 0.72] : [0.44]) tr.add(plate([[0.32, 0], [-0.38, 0.06], [-0.38, 0.3], [0.32, 0.08]], 0.022, 0.006, 0), { m: T(-2.4, 0.26, z), ...cb, mir: true });
      if (k.look.wing) { carWing(k, { x: -2.3, y: 1.66, len: 0.46, w: 2.22, h: 0.44, post: [0.58], px: 0.16 }); if (k.look.wing === 2) tr.add(bar(k, [[-2.52, 1.82, 1.18], [-2.08, 1.8, 1.18]], 0.02, 4), { ...LIME, mir: true }); }
    },
    tuatara(k) {       // Tuatara Platinum: True SSC Tuatara — ultra-low smooth pearl-white organic nose, sleek all-black fighter-jet bubble canopy, angular black-backed boomerang lamps & low swept rear fins
      k.noTower = k.noGuts = true; const { D, tr, pa, A } = k, cb = D ? CB : { c: 0x0b0c0e }, tHex = pickHex(k.look.trim), tCol = k.look.glow > 0 ? glowCol(k.look, 0xff3b1f) : (tHex ? parseInt(tHex.slice(1), 16) : 0xff3b1f), RED = { c: tCol, k: "strip" }, ICE = { c: 0xf6f9ff, k: "lamp" };
      const d = { xF: 3.24, xR: -2.7, mid: 0.72, tl: 0.04, tt: 0.04, r: 0.11, crease: 0.03, creaseY: 0.84,
        w: sp([[-2.7, 1.3], [-1.56, 1.42], [-0.46, 1.18], [0.56, 1.18], [1.78, 1.36], [2.56, 1.18], [3.24, 0.82]]),
        ys: sp([[-2.7, 1.18], [-1.56, 1.34], [-0.46, 1.1], [0.64, 1.06], [1.78, 1.2], [2.56, 0.86], [3.24, 0.44]]),
        yc: sp([[-2.7, 1.18], [-1.3, 1.2], [0.4, 1.06], [1.78, 1.04], [2.58, 0.78], [3.24, 0.42]]),
        b: sp([[-2.7, 0.5], [-2.2, 0.3], [0, 0.25], [2.35, 0.25], [3.24, 0.28]]),
        arches: [{ x: 1.78, y: 0.57, rx: 0.76, ry: 0.67, fl: 0.06, fw: 0.16 }, { x: -1.56, y: 0.66, rx: 0.84, ry: 0.74, fl: 0.09, fw: 0.16 }],
        front: { rx: 0.36, ry: 0.05, rw: 0.28, rb: 0.01 }, rear: { rx: 0.12, ry: 0.05, rw: 0.08, rb: 0.04 }, capB: 0.05, q: f => sstep(0.28, 0.6, f), nT: [5, 8, 12] };
      loft(pa, tr, A, d, D);
      // sleek low wide all-black fighter-jet teardrop bubble canopy
      const P = [[1.56, 1.02], [0.34, 1.58], [-0.54, 1.6], [-2.36, 1.2]], cab = { prof: P, base: 0.98, w: sp([[-2.36, 0.38], [-1.1, 0.78], [-0.2, 0.9], [0.5, 0.88], [1.56, 0.6]]), tum: 0.36, tumC: 0.2, r: 0.18, crown: 0.065, pr: 0.42, bow: sp([[-2.36, 0], [0.3, 0], [1.56, 0.28]]) }, C = new Soup();
      loft(C, tr, A, cab, D); weld(C, 0.8); tr.add(C.geo0(), { c: 0x0b1018, k: "glass" });
      // subtle sleek SSC Tuatara flying-buttress rear winglets
      addPaint(pa, A, plate([[0.68, 0], [-0.52, 0], [-0.74, 0.26], [-0.36, 0.28]], 0.045, 0.014, D), T(-2.06, 1.2, 1.02, 0.14), true);
      tr.add(bar(k, [[-1.46, 1.24, 1.04], [-2.48, 1.46, 1.08]], 0.016, 6), { ...RED, mir: true });
      // distinctive Tuatara black-backed angular boomerang headlights with crisp white DRL
      tr.add(skin(k, "y", [[2.92, 0.56], [2.28, 0.96], [2.12, 1.08], [2.7, 0.48]], 8, 3, 0.016), { ...BLK, mir: true });
      tr.add(skin(k, "y", [[2.86, 0.6], [2.32, 0.94], [2.24, 1.0], [2.72, 0.54]], 8, 1, 0.03), { ...ICE, mir: true });
      tr.add(skin(k, "X", [[-0.86, 0.27], [0.86, 0.27], [0.76, 0.44], [-0.76, 0.44]], 10, 2, 0.016), { c: 0xffffff, uv: "mesh", k: "gloss" });
      tr.add(cbox(0.46, 0.04, 2.26, 0.012, v => { v.x -= v.z*v.z*0.2*(v.x > 0 ? 1 : 0); }, D ? 1 : 0), { m: T(2.94, 0.255, 0), ...cb });
      tr.add(cbox(1.8, 0.045, 0.16, 0.012, null, D), { m: T(0.08, 0.255, 1.18), ...cb, mir: true });
      tr.add(cbox(0.62, 0.34, 0.14, 0.03, v => { if (v.x < 0) v.z -= 0.08; }, D), { m: T(-0.66, 0.82, 1.18), ...BLK, mir: true });
      tr.add(skin(k, "N", rect(-1.18, 1.18, 0.68, 1.08), 12, 4, 0.016), { c: 0xffffff, uv: "mesh", k: "gloss" });
      k.tail.add(skin(k, "N", [[0.3, 0.96], [1.14, 1.02], [1.14, 1.08], [0.3, 1.02]], 6, 1, 0.034), { mir: true });
      tr.add(cbox(0.64, 0.06, 1.84, 0.02, v => { if (v.x < 0) v.y += 0.24; }, D), { m: T(-2.52, 0.34, 0), ...cb });
      for (const z of [0.22]) { tr.add(cyl([-2.88, 0.7, z], [-2.54, 0.68, z], 0.095, D ? 14 : 7, 0.1, true), { ...CHR, mir: true }); tr.add(new THREE.CircleGeometry(0.08, 12).rotateY(-Math.PI/2), { m: T(-2.85, 0.7, z), ...RED, mir: true }); }
      if (k.look.wing) carWing(k, { x: -2.4, y: 1.94, len: 0.56, w: 2.38, h: 0.78, post: [0.6], px: 0.22 });
    },
    daytona(k) {       // Daytona SP3: True Ferrari Daytona SP3 — long low sensuous Rosso Corsa nose, subtle 1960s curved fenders, curved wrap-around targa windshield, cobalt-blue seats, horizontal LED eyebrows & straked rear
      k.noTower = k.noGuts = true; const { D, tr, pa, A } = k, cb = D ? CB : { c: 0x0b0c0e }, WHT = { c: 0xf8fbff, k: "lamp" };
      const pit = (x, z) => x < 0.68 && x > -0.78 && Math.abs(z) < 0.8 ? -0.46 : 0;
      const d = { xF: 3.16, xR: -2.6, mid: 0.8, tl: 0.07, tt: 0.06, r: 0.15, crease: 0.04, creaseY: 0.94, capB: 0.08,
        w: sp([[-2.6, 1.28], [-1.54, 1.46], [-0.46, 1.16], [0.54, 1.14], [1.76, 1.38], [2.5, 1.24], [3.16, 0.98]]),
        ys: sp([[-2.6, 1.26], [-1.54, 1.42], [-0.46, 1.18], [0.56, 1.12], [1.76, 1.24], [2.5, 0.96], [3.16, 0.56]]),
        yc: sp([[-2.6, 1.24], [-1.35, 1.3], [0.45, 1.06], [1.76, 1.04], [2.5, 0.84], [3.16, 0.52]]),
        b: sp([[-2.6, 0.52], [-2.2, 0.32], [0, 0.26], [2.4, 0.26], [3.16, 0.29]]),
        arches: [{ x: 1.76, y: 0.57, rx: 0.76, ry: 0.67, fl: 0.09, fw: 0.17 }, { x: -1.54, y: 0.66, rx: 0.84, ry: 0.74, fl: 0.12, fw: 0.17 }],
        front: { rx: 0.34, ry: 0.06, rw: 0.26, rb: 0.02 }, rear: { rx: 0.1, ry: 0.05, rw: 0.08, rb: 0.04 },
        q: f => sstep(0.3, 0.64, f), cuts: [0.68, -0.78], topZ: [0.82, 0.78], nT: [5, 8, 12], bump: pit };
      loft(pa, tr, A, d, D);
      // open-top Targa cockpit with COBALT-BLUE racing bucket seats!
      tr.add(cbox(1.42, 0.04, 1.58, 0.01, null, 0), { m: T(-0.06, 0.7, 0), c: 0x101216 });
      seat(k, -0.26, 0.8, 0.4, 1.0, 0x1868f0);
      tr.add(cbox(0.18, 0.24, 1.54, 0.05, null, D), { m: T(0.56, 1.04, 0, 0, 0, 0.3), c: 0x15181f });
      // curved panoramic fighter-jet wrap-around Ferrari SP3 windshield
      { const S1 = new Soup(), nz = D ? 14 : 6; grid(S1, 3, nz, (i, j) => { const t = i/3, q = j/nz*2 - 1; return [1.1 - t*0.68 - q*q*0.4*(1 - t*0.16), 1.06 + t*0.44 - q*q*0.07*t, q*(0.96 - t*0.12)]; }); weld(S1, 0.9); const g = S1.geo0(); tr.add(g, { c: 0x121c26, k: "glass" }); const g2 = g.clone(), id = [...g.index.array]; for (let i = 0; i < id.length; i += 3) { const t = id[i]; id[i] = id[i+1]; id[i+1] = t; } g2.setIndex(id); g2.computeVertexNormals(); tr.add(g2, { c: 0x121c26, k: "glass" }); }
      tr.add(bar(k, both([[0.7, 1.06, 0.96], [0.22, 1.46, 0.84], [0.42, 1.51, 0.42], [0.45, 1.52, 0]]), 0.028, 20), BLK);
      for (const z of [-0.46, 0.46]) addPaint(pa, A, cbox(0.95, 0.34, 0.44, 0.08, v => { if (v.x < 0) { v.y *= 0.35; v.z *= 0.72; } }, D), T(-1.22, 1.38, z));
      // overhanging Ferrari shark-nose + sharp horizontal white LED eyebrows + fender-mounted mirrors
      tr.add(skin(k, "X", [[-0.92, 0.3], [0.92, 0.3], [0.84, 0.54], [-0.84, 0.54]], 10, 3, 0.016), { c: 0xffffff, uv: "mesh", k: "gloss" });
      tr.add(skin(k, "X", [[0.42, 0.56], [1.04, 0.58], [1.04, 0.65], [0.42, 0.63]], 6, 1, 0.028), { ...BLK, mir: true });
      tr.add(skin(k, "X", [[0.44, 0.57], [1.02, 0.59], [1.02, 0.63], [0.44, 0.61]], 6, 1, 0.036), { ...WHT, mir: true });
      tr.add(cbox(0.54, 0.04, 2.48, 0.014, v => { v.x -= v.z*v.z*0.18; }, D ? 1 : 0), { m: T(3.0, 0.26, 0), ...cb });
      tr.add(cbox(1.8, 0.05, 0.2, 0.012, null, D), { m: T(0.1, 0.26, 1.24), ...cb, mir: true });
      addPaint(pa, A, cbox(0.24, 0.1, 0.18, 0.035, null, D), T(1.52, 1.28, 1.18), true);
      tr.add(skin(k, "N", rect(-1.18, 1.18, 0.68, 1.12), 12, 4, 0.016), BLK);
      for (let i = 0; i < 4; i++) flat(k, cbox(0.06, 0.028, 2.32, 0.008, null, 0), 0, T(-2.62, 0.72 + i*0.1, 0));
      k.tail.add(skin(k, "N", rect(-1.14, 1.14, 1.08, 1.14), 12, 1, 0.034));
      tr.add(cbox(0.56, 0.06, 1.82, 0.02, v => { if (v.x < 0) v.y += 0.22; }, D), { m: T(-2.46, 0.34, 0), ...cb });
      for (const z of [0.16]) { tr.add(cyl([-2.78, 0.56, z], [-2.46, 0.54, z], 0.085, D ? 12 : 6, 0.09, true), { ...CHR, mir: true }); tr.add(new THREE.CircleGeometry(0.072, 10).rotateY(-Math.PI/2), { m: T(-2.75, 0.56, z), c: 0x050506, mir: true }); }
      if (k.look.wing) carWing(k, { x: -2.32, y: 1.82, len: 0.5, w: 2.24, h: 0.6, post: [0.58], px: 0.18 });
    },
    thunder(k) {       // Thunder McCallister: Classic Cars 1 stock-car hero (#95) — curvy Coke-bottle fenders, sleek sloped crimson nose, confident curved smile, expressive Pixar blue eyes, swept ducktail & twin side pipes
      k.noTower = k.noGuts = true; const { D, tr, pa, A } = k, cb = D ? CB : { c: 0x0b0c0e };
      // curvy NASCAR stock-car body with pinched Coke-bottle waist, muscular haunches & sleek sloped aerodynamic nose
      const d = { xF: 3.12, xR: -2.58, mid: 0.90, tl: 0.06, tt: 0.06, r: 0.24, crease: 0.012, creaseY: 1.02, capB: 0.1,
        w: sp([[-2.58, 1.24], [-1.52, 1.38], [-0.46, 1.24], [0.56, 1.23], [1.74, 1.35], [2.56, 1.22], [3.12, 0.98]]),
        ys: sp([[-2.58, 1.34], [-1.52, 1.40], [-0.42, 1.30], [0.64, 1.28], [1.74, 1.24], [2.56, 1.02], [3.12, 0.64]]),
        yc: sp([[-2.58, 1.36], [-1.46, 1.42], [0.42, 1.30], [1.74, 1.26], [2.56, 1.04], [3.12, 0.66]]),
        b: sp([[-2.58, 0.44], [-2.18, 0.32], [0, 0.28], [2.42, 0.28], [3.12, 0.30]]),
        arches: [{ x: 1.72, y: 0.59, rx: 0.77, ry: 0.69, fl: 0.09, fw: 0.18 }, { x: -1.5, y: 0.63, rx: 0.81, ry: 0.72, fl: 0.11, fw: 0.18 }],
        front: { rx: 0.28, ry: 0.12, rw: 0.26, rb: 0.06 }, rear: { rx: 0.16, ry: 0.1, rw: 0.14, rb: 0.05 }, q: f => sstep(0.42, 0.84, f), nT: [5, 8, 12] };
      loft(pa, tr, A, d, D);
      // sleek swept fastback NASCAR greenhouse — rounded roof dome & smooth tapered rear glass
      const P = [[1.04, 1.29], [0.16, 1.86], [-0.96, 1.86], [-2.14, 1.36]], cab = { prof: P, base: 1.27, w: sp([[-2.14, 0.96], [-0.96, 1.08], [0.05, 1.10], [1.04, 1.00]]), tum: 0.26, tumC: 0.08, r: 0.18, crown: 0.075, pr: 0.24, bow: sp([[-2.14, -0.05], [-0.96, 0], [0.16, 0.02], [1.04, 0.16]]) };
      loft(pa, tr, A, cab, D);
      // sleek tinted-black side & rear windows (front windshield gets high-res Pixar Cars 1 painted eyes in CarKit.make!)
      winTop(tr, cab, P[0], P[1], 0.10, 0.84, 0.90, 0.90, D); winTop(tr, cab, P[2], P[3], 0.12, 0.84, 0.88, 0.88, D); winSide(tr, cab, 1.40, 1.74, -0.88, 0.56, -0.58, 0.16, D);
      // Cars 1 racing headlight stickers (crisp glossy decals — zero blinding bloom so the face stays super sharp!)
      tr.add(skin(k, "X", [[0.54, 0.56], [0.97, 0.62], [0.93, 0.74], [0.56, 0.69]], 6, 2, 0.016), { ...BLK, mir: true });
      tr.add(skin(k, "X", [[0.57, 0.58], [0.94, 0.64], [0.90, 0.72], [0.59, 0.67]], 6, 2, 0.022), { c: 0xeef3fa, k: "gloss", mir: true });
      tr.add(skin(k, "X", [[0.78, 0.61], [0.93, 0.64], [0.90, 0.71], [0.78, 0.69]], 4, 1, 0.026), { c: 0xffb81c, k: "gloss", mir: true });
      // classic Cars 1 expressive confident grin on the front bumper: wide upturned corners, dark interior mouth depth, curved pearly upper teeth & subtle smile crease
      tr.add(skin(k, "X", [[-0.68, 0.54], [-0.46, 0.42], [-0.22, 0.37], [0, 0.36], [0.22, 0.37], [0.46, 0.42], [0.68, 0.54], [0.44, 0.49], [0.20, 0.47], [0, 0.465], [-0.20, 0.47], [-0.44, 0.49]], 16, 4, 0.018), { c: 0x111318, k: "gloss" });
      tr.add(skin(k, "X", [[-0.58, 0.51], [-0.38, 0.44], [-0.18, 0.415], [0, 0.41], [0.18, 0.415], [0.38, 0.44], [0.58, 0.51], [0.38, 0.48], [0.18, 0.465], [0, 0.46], [-0.18, 0.465], [-0.38, 0.48]], 16, 2, 0.025), { c: 0xf8fafd, k: "gloss" });
      tr.add(skin(k, "X", [[-0.42, 0.365], [-0.20, 0.345], [0, 0.34], [0.20, 0.345], [0.42, 0.365], [0.20, 0.355], [0, 0.352], [-0.20, 0.355]], 10, 1, 0.015), { c: 0x181a20, k: "satin" });
      // sleek black chin splitter + twin NASCAR side-exit boom tubes
      tr.add(cbox(0.38, 0.036, 2.28, 0.012, v => { v.x -= v.z*v.z*0.16; }, D ? 1 : 0), { m: T(2.96, 0.27, 0), ...cb });
      for (const x of [-0.46, -0.22]) tr.add(cyl([x, 0.34, 1.25], [x, 0.34, 1.10], 0.056, 10), { ...CHR, mir: true });
      // iconic Cars 1 swept red ducktail lip spoiler (smoothly curved up from the rear deck)
      if (!k.look.wing) addPaint(pa, A, cbox(0.46, 0.32, 2.34, 0.04, v => { const t = (v.x + 0.23)/0.46; v.y = v.y*(0.35 + (1 - t)*0.75) + (1 - t)*0.18; v.x += v.z*v.z*0.035; }, D), T(-2.44, 1.44, 0));
      else carWing(k, { x: -2.32, y: 1.92, len: 0.54, w: 2.32, h: 0.58, post: [0.58], px: 0.18 });
      // clean Cars 1 rear face with sleek angled teardrop tail lamps (no bulky black rear slab)
      for (const z of [0.64, 0.90]) {
        tr.add(cyl([-2.58, 1.04, z], [-2.50, 1.04, z], 0.125, D ? 14 : 8), { ...BLK, mir: true });
        k.tail.add(cyl([-2.60, 1.04, z], [-2.52, 1.04, z], 0.105, D ? 14 : 8), { mir: true });
      }
      tr.add(skin(k, "N", rect(-0.96, 0.96, 0.44, 0.54), 8, 2, 0.014), cb);
    },
    gt3rs(k) {         // GT3 RS: True Porsche 992 911 GT3 RS — long low sloping 911 front hood (xF=3.16), sleek fastback roofline, round 911 lamps, hood NACA vents, fender gills & roof-level DRS wing
      k.noTower = k.noGuts = true; const { D, tr, pa, A } = k, cb = D ? CB : { c: 0x0b0c0e }, RED = { c: 0xe01e2b, k: "gloss" }, ICE = { c: 0xf4f9ff, k: "lamp" };
      const d = { xF: 3.16, xR: -2.54, mid: 0.84, tl: 0.06, tt: 0.06, r: 0.14, crease: 0.02, creaseY: 0.98, capB: 0.09,
        w: sp([[-2.54, 1.26], [-1.5, 1.4], [-0.46, 1.22], [0.54, 1.18], [1.78, 1.33], [2.52, 1.2], [3.16, 0.96]]),
        ys: sp([[-2.54, 1.26], [-1.5, 1.38], [-0.46, 1.22], [0.56, 1.18], [1.78, 1.24], [2.48, 0.94], [3.16, 0.48]]),
        yc: sp([[-2.54, 1.26], [-1.4, 1.34], [0, 1.2], [1.04, 1.14], [1.84, 1.04], [2.52, 0.8], [3.16, 0.46]]),
        b: sp([[-2.54, 0.52], [-2.18, 0.34], [0, 0.28], [2.45, 0.28], [3.16, 0.3]]),
        arches: [{ x: 1.78, y: 0.57, rx: 0.75, ry: 0.67, fl: 0.07, fw: 0.17 }, { x: -1.5, y: 0.66, rx: 0.83, ry: 0.75, fl: 0.11, fw: 0.17 }],
        front: { rx: 0.36, ry: 0.07, rw: 0.28, rb: 0.02 }, rear: { rx: 0.14, ry: 0.06, rw: 0.1, rb: 0.04 }, q: f => sstep(0.36, 0.84, f), nT: [5, 8, 12] };
      loft(pa, tr, A, d, D);
      // sleek, low, stretched 911 fastback greenhouse (set back for a long authentic 911 hood!)
      const P = [[1.02, 1.18], [0.12, 1.8], [-0.78, 1.78], [-2.42, 1.28]], cab = { prof: P, base: 1.16, w: sp([[-2.42, 0.92], [-1.1, 1.08], [-0.2, 1.1], [0.46, 1.05], [1.02, 0.96]]), tum: 0.24, tumC: 0.09, r: 0.14, crown: 0.055, pr: 0.28, bow: sp([[-2.42, 0], [0.12, 0], [1.02, 0.16]]) };
      loft(pa, tr, A, cab, D);
      winTop(tr, cab, P[0], P[1], 0.08, 0.92, 0.95, 0.92, D); winTop(tr, cab, P[2], P[3], 0.12, 0.84, 0.88, 0.86, D); winSide(tr, cab, 1.32, 1.7, -0.92, 0.56, -0.54, 0.14, D);
      for (const z of [-0.54, 0.54]) tr.add(cbox(0.56, 0.05, 0.025, 0.006, null, 0), { m: T(-0.32, 1.84, z), ...cb });
      // iconic round Porsche 911 headlights cleanly seated on the lower sloping fenders
      roundLamp(k, 2.52, 0.88, 0.92, 0.2, 0.6, 0.24, { tall: 1.15 });
      // flush twin dark hood NACA radiator vents + carbon fender louvers
      for (const z of [0.36]) tr.add(skin(k, "y", [[2.34, z - 0.18], [1.74, z - 0.22], [1.64, z + 0.18], [2.26, z + 0.14]], 6, 5, 0.016), { ...BLK, mir: true });
      for (let i = 0; i < 4; i++) tr.add(cbox(0.08, 0.025, 0.24, 0.006, null, 0), { m: T(2.0 - i*0.14, 1.24, 1.08), ...cb, mir: true });
      tr.add(skin(k, "X", [[-0.58, 0.34], [0.58, 0.34], [0.52, 0.5], [-0.52, 0.5]], 10, 4, 0.02), { c: 0xffffff, uv: "mesh", k: "gloss" });
      tr.add(skin(k, "X", [[0.66, 0.34], [0.96, 0.37], [0.92, 0.52], [0.62, 0.48]], 6, 4, 0.02), { ...BLK, mir: true });
      tr.add(cbox(0.52, 0.04, 2.4, 0.014, v => { v.x -= v.z*v.z*0.18; }, D ? 1 : 0), { m: T(3.04, 0.265, 0), ...cb });
      tr.add(cbox(1.76, 0.045, 0.18, 0.012, null, D), { m: T(0.14, 0.265, 1.22), ...cb, mir: true });
      mirrorOn(k, [0.66, 1.2, 1.06], [0.64, 1.36, 1.24]);
      tr.add(skin(k, "N", rect(-1.2, 1.2, 1.0, 1.1), 14, 1, 0.018), BLK); tr.add(skin(k, "N", [[-0.86, 0.56], [0.86, 0.56], [1.0, 0.76], [-1.0, 0.76]], 10, 3, 0.018), BLK);
      tr.add(skin(k, "N", rect(-0.3, 0.3, 0.82, 0.96), 4, 1, 0.018), { c: 0xe9edf2, k: "gloss" });
      k.tail.add(skin(k, "N", rect(-1.17, 1.17, 1.035, 1.07), 14, 1, 0.036));
      tr.add(cbox(0.56, 0.06, 1.76, 0.02, v => { if (v.x < 0) v.y += 0.22; }, D), { m: T(-2.38, 0.34, 0), ...cb });
      for (const z of [0.16]) { tr.add(cyl([-2.74, 0.54, z], [-2.4, 0.52, z], 0.08, D ? 12 : 6, 0.085, true), { ...CHR, mir: true }); tr.add(new THREE.CircleGeometry(0.068, 10).rotateY(-Math.PI/2), { m: T(-2.71, 0.54, z), c: 0x050506, mir: true }); }
      carWing(k, { x: -2.26, y: 2.02, len: 0.62, w: 2.52, h: 0.72, post: [0.58], px: 0.22 });
      if (!k.look.wing) flat(k, cbox(0.58, 0.03, 0.05, 0.008, null, 0), 1, T(-2.26, 2.06, 1.26), true);
    },
    // shared parts of the street cars: shell, cabin, glass, front, tail, wing. The numbers make the car
    street(k, o) {
      const { D, tr, pa, A, s } = k; k.bump = 0; k.twW = o.tw || 0.5; k.chW = 0.5; const fx = s.wx[0], rx = s.wx[1], CC = D ? CB : { c: 0x0b0c0e };
      const d = { mid: 0.88, tl: 0.05, tt: 0.04, r: 0.08, crease: 0.03, creaseY: 1.0, capB: 0.06, nT: [4, 6, 9], front: { rx: 0.1, ry: 0.05, rw: 0.08, rb: 0.02 }, rear: { rx: 0.06, ry: 0.04, rw: 0.05, rb: 0.03 }, q: f => sstep(0.55, 0.9, f), arches: [{ x: fx, y: s.wrF, rx: s.wrF + 0.2, ry: s.wrF + 0.1, fl: o.fl[0], fw: 0.17 }, { x: rx, y: s.wrR, rx: s.wrR + 0.19, ry: s.wrR + 0.1, fl: o.fl[1], fw: 0.17 }], ...o.d, w: sp(o.w), ys: sp(o.ys), yc: sp(o.yc), b: sp(o.b) };
      loft(pa, tr, A, d, D); if (o.riv) d.arches.forEach(a => rivets(k, a, 7));
      const P = o.P; let cab = null;
      if (P && P.length) { cab = { prof: P, tum: 0.32, tumC: 0.05, r: 0.08, crown: 0.035, pr: 0.12, ...o.c, w: sp(o.cw), bow: sp([[P[3][0], -0.05], [P[2][0], 0], [P[1][0], 0], [P[0][0], 0.15]]) }; loft(pa, tr, A, cab, D); winTop(tr, cab, P[0], P[1], 0.09, 0.9, 0.95, 0.95, D); if (!o.noBack) winTop(tr, cab, P[2], P[3], 0.12, 0.85, 0.9, 0.9, D); for (const g of o.win) winSide(tr, cab, ...g, D); }
      const xf = d.xF, xr = d.xR; if (!o.tall) aero(k, xf + 0.06, o.wide, 0.29, { bow: o.bow || 0.12, skirt: [rx + s.wrR + 0.16, fx - s.wrF - 0.18, o.sk], canard: !o.noCan && [xf - 0.28, 0.58, o.wide - 0.05] });
      if (cab) addPaint(pa, A, cbox(0.16, 0.12, 0.2, 0.03, null, D), T(P[0][0] - 0.24, P[0][1] + 0.12, cab.w(P[0][0]) + 0.16), true);
      // tail: diffuser and pipes
      if (!o.tall) tr.add(cbox(0.4, 0.05, 1.5, 0.015, v => { if (v.x < 0) v.y += 0.12; }, D), { m: T(xr + 0.08, 0.35, 0), ...CC }); for (const z of o.tall ? [] : D ? [0.16, 0.44, 0.7] : [0.42]) tr.add(plate([[0.2, 0], [-0.25, 0.02], [-0.25, 0.24], [0.2, 0.1]], 0.02, 0.005, 0), { m: T(xr + 0.08, 0.29, z), ...CC, mir: true });
      for (const [z, r, y] of o.pipes) { tr.add(cyl([xr - 0.27, y + 0.03, z], [xr + 0.2, y, z], r, D ? 14 : 7, r, true), CHR); tr.add(new THREE.CircleGeometry(r*0.88, 12).rotateY(-Math.PI/2), { m: T(xr - 0.23, y + 0.027, z), c: 0x040404 }); }
      if (D) { tr.add(skin(k, "N", rect(-0.22, 0.22, o.plY, o.plY + 0.16), 1, 1, 0.022), { c: 0xffffff, uv: "plate", k: "gloss" }); if (!o.tall) tr.add(bar(k, [[xf - 0.04, 0.56, -0.34], [xf + 0.12, 0.56, -0.34], [xf + 0.14, 0.66, -0.34]], 0.028, 4), { c: 0xe0221b, k: "gloss" }); }
      return cab;
    },
    turbo(k) {         // smooth 90s coupe: long round nose, bubble cabin, four round lamps, tall hoop wing
      const { D, tr } = k;
      BUILD.street(k, { d: { xF: 2.74, xR: -2.56, r: 0.17, crease: 0, mid: 0.8, tt: 0.08, tl: 0.08, capB: 0.1, front: { rx: 0.42, ry: 0.08, rw: 0.38, rb: 0.03 }, rear: { rx: 0.22, ry: 0.07, rw: 0.2, rb: 0.05 }, q: f => sstep(0.35, 0.72, f) }, w: [[-2.56, 1.14], [-1.5, 1.32], [-0.5, 1.13], [0.4, 1.12], [1.72, 1.28], [2.74, 1.02]], ys: [[-2.56, 1.34], [-1.5, 1.46], [-0.4, 1.26], [0.6, 1.2], [1.72, 1.32], [2.3, 1.12], [2.74, 0.84]], yc: [[-2.56, 1.34], [-1.4, 1.4], [0.5, 1.24], [1.6, 1.2], [2.3, 1.02], [2.74, 0.8]], b: [[-2.56, 0.52], [0, 0.3], [2.74, 0.33]], fl: [0.05, 0.07], wide: 1.3, bow: 0.22, sk: 1.2, tw: 0.42,
        P: [[1.02, 1.18], [0.12, 1.82], [-0.7, 1.85], [-2.02, 1.38]], cw: [[-2.02, 0.76], [-0.9, 0.98], [0, 1.01], [1.02, 0.9]], c: { base: 1.16, r: 0.13, pr: 0.38, crown: 0.06 }, win: [[1.42, 1.7, -0.74, 0.56, -0.52, 0.18]], pipes: [[-0.62, 0.15, 0.5]], plY: 0.68 });
      tr.add(skin(k, "y", [[2.42, 0.52], [2.06, 0.62], [2.04, 1.04], [2.3, 0.98]], 6, 5, 0.014), { ...BLK, mir: true }); for (const [x, z] of [[2.24, 0.66], [2.21, 0.8], [2.17, 0.93]]) tr.add(skin(k, "y", rect(x - 0.05, x + 0.05, z - 0.045, z + 0.045), 2, 2, 0.028), { c: 0xf4f9ff, k: "lamp", mir: true });
      tr.add(skin(k, "X", [[-0.46, 0.4], [0.46, 0.4], [0.36, 0.66], [-0.36, 0.66]], 10, 3, 0.014), BLK); tr.add(skin(k, "X", rect(-0.34, 0.34, 0.43, 0.62), 6, 2, 0.028), { c: 0xb9bfc6, uv: "vent", k: "alu" }); tr.add(skin(k, "X", [[0.56, 0.42], [0.92, 0.44], [0.86, 0.62], [0.54, 0.62]], 3, 2, 0.014), { c: 0xffffff, uv: "mesh", k: "gloss", mir: true });
      tr.add(skin(k, "z", [[-0.86, 0.66], [-0.6, 0.62], [-0.66, 1.02], [-0.86, 1.08]], 3, 4, 0.012), { ...BLK, mir: true });
      tr.add(skin(k, "N", [[0.36, 0.94], [1.0, 0.94], [0.98, 1.2], [0.36, 1.2]], 8, 3, 0.014), { ...BLK, mir: true }); for (const z of [0.5, 0.67, 0.84]) k.tail.add(cyl([-2.62, 1.07, z], [-2.44, 1.07, z], 0.078, D ? 18 : 8), { mir: true });
      // the hoop wing: tall curved legs into one long arch (or upgraded Sport/Big wing)
      if (!k.look.wing) { const wy = 2.12, arch = [[-1.96, 1.38, 1.02], [-2.2, 1.78, 1.04], [-2.36, wy - 0.05, 0.92], [-2.42, wy, 0.55], [-2.43, wy + 0.02, 0], [-2.42, wy, -0.55], [-2.36, wy - 0.05, -0.92], [-2.2, 1.78, -1.04], [-1.96, 1.38, -1.02]];
        flat(k, bar(k, arch, 0.06, 40), 0); foil(k, { x: -2.42, y: wy + 0.02, len: 0.5, w: 1.9, kick: 0.3, th: 0.06 }, 0); }
      else carWing(k, { x: -2.42, y: 2.14, len: 0.6, w: 2.2, h: 0.78, post: [0.66], px: 0.22 });
    },
    supra(k) {         // LayerUp Prints open-top 90s Supra convertible: obsidian, electric cyan aero & wing, coral nose/accents
      const { D, tr, pa, A } = k; k.bump = 0; k.twW = 0.42; k.chW = 0.48; k.noGuts = true;
      const pit = (x, z) => x < 0.74 && x > -0.82 && Math.abs(z) < 0.84 ? -0.52 : 0;
      const d = { xF: 2.74, xR: -2.56, mid: 0.8, tl: 0.08, tt: 0.08, r: 0.17, crease: 0, capB: 0.1,
        w: sp([[-2.56, 1.14], [-1.5, 1.32], [-0.5, 1.14], [0.4, 1.13], [1.72, 1.28], [2.74, 1.02]]),
        ys: sp([[-2.56, 1.34], [-1.5, 1.46], [-0.4, 1.26], [0.6, 1.22], [1.72, 1.32], [2.3, 1.12], [2.74, 0.84]]),
        yc: sp([[-2.56, 1.34], [-1.4, 1.4], [0.5, 1.24], [1.6, 1.2], [2.3, 1.02], [2.74, 0.8]]),
        b: sp([[-2.56, 0.52], [0, 0.3], [2.74, 0.33]]),
        arches: [{ x: 1.72, y: 0.6, rx: 0.8, ry: 0.7, fl: 0.06, fw: 0.17 }, { x: -1.5, y: 0.63, rx: 0.82, ry: 0.73, fl: 0.08, fw: 0.17 }],
        front: { rx: 0.42, ry: 0.08, rw: 0.38, rb: 0.03 }, rear: { rx: 0.22, ry: 0.07, rw: 0.2, rb: 0.05 },
        q: f => sstep(0.35, 0.72, f), cuts: [0.74, -0.82], topZ: [0.86, 0.82], nT: [4, 6, 9], bump: pit };
      loft(pa, tr, A, d, D);
      // open-top cockpit: floor, dual bucket seats, dash, steering wheel, coral shift knob
      tr.add(cbox(1.52, 0.04, 1.66, 0.01, null, 0), { m: T(-0.04, 0.74, 0), c: 0x101216 });
      seat(k, -0.26, 0.84, 0.42, 1.02);
      tr.add(cbox(0.18, 0.26, 1.62, 0.05, null, D), { m: T(0.62, 1.12, 0, 0, 0, 0.3), c: 0x15181f });
      if (D) { tr.add(new THREE.TorusGeometry(0.16, 0.022, 6, 18).rotateY(Math.PI/2), { m: T(0.36, 1.2, 0.4, 0, 0, 0.35), c: 0x0d0f12 }); tr.add(cyl([0.04, 0.82, 0], [0.06, 1.12, 0], 0.02, 6), { c: 0xc9ced4, k: "steel" }); tr.add(new THREE.SphereGeometry(0.052, 8, 6), { m: T(0.06, 1.16, 0), c: 0xff5a26, k: "gloss" }); }
      // raked wraparound convertible windshield & gloss-black A-pillar frame
      { const S1 = new Soup(), nz = D ? 12 : 5; grid(S1, 2, nz, (i, j) => { const t = i/2, q = j/nz*2 - 1; return [0.98 - t*0.44 - q*q*0.24*(1 - t*0.2), 1.22 + t*0.38 - q*q*0.05*t, q*(0.96 - t*0.09)]; }); weld(S1, 0.9); const g = S1.geo0(); tr.add(g, { c: 0x182532, k: "glass" }); const g2 = g.clone(), id = [...g.index.array]; for (let i = 0; i < id.length; i += 3) { const t = id[i]; id[i] = id[i+1]; id[i+1] = t; } g2.setIndex(id); g2.computeVertexNormals(); tr.add(g2, { c: 0x182532, k: "glass" }); }
      tr.add(bar(k, both([[0.74, 1.2, 0.97], [0.46, 1.58, 0.88], [0.58, 1.62, 0.42], [0.6, 1.63, 0]]), 0.028, 16), { c: 0x121418, k: "gloss" });
      // dual behind-seat roll hoops in electric cyan
      for (const z of [-0.42, 0.42]) flat(k, bar(k, [[-0.86, 1.18, z - 0.2], [-0.88, 1.62, z - 0.14], [-0.88, 1.72, z], [-0.88, 1.62, z + 0.14], [-0.86, 1.18, z + 0.2]], 0.042, 14), 1);
      // iconic MK4 Supra triple headlights, front intercooler, side vents, 3-pod taillights
      tr.add(skin(k, "y", [[2.42, 0.52], [2.06, 0.62], [2.04, 1.04], [2.3, 0.98]], 6, 5, 0.014), { ...BLK, mir: true }); for (const [x, z] of [[2.24, 0.66], [2.21, 0.8], [2.17, 0.93]]) tr.add(skin(k, "y", rect(x - 0.05, x + 0.05, z - 0.045, z + 0.045), 2, 2, 0.028), { c: 0xf4f9ff, k: "lamp", mir: true });
      tr.add(skin(k, "X", [[-0.46, 0.4], [0.46, 0.4], [0.36, 0.66], [-0.36, 0.66]], 10, 3, 0.014), BLK); tr.add(skin(k, "X", rect(-0.34, 0.34, 0.43, 0.62), 6, 2, 0.028), { c: 0xb9bfc6, uv: "vent", k: "alu" }); tr.add(skin(k, "X", [[0.56, 0.42], [0.92, 0.44], [0.86, 0.62], [0.54, 0.62]], 3, 2, 0.014), { c: 0xffffff, uv: "mesh", k: "gloss", mir: true });
      tr.add(skin(k, "z", [[-0.86, 0.66], [-0.6, 0.62], [-0.66, 1.02], [-0.86, 1.08]], 3, 4, 0.012), { ...BLK, mir: true });
      tr.add(skin(k, "N", [[0.36, 0.94], [1.0, 0.94], [0.98, 1.2], [0.36, 1.2]], 8, 3, 0.014), { ...BLK, mir: true }); for (const z of [0.5, 0.67, 0.84]) k.tail.add(cyl([-2.62, 1.07, z], [-2.44, 1.07, z], 0.078, D ? 18 : 8), { mir: true });
      // electric cyan front splitter lip & side skirts + rear diffuser & chrome exhaust
      flat(k, cbox(0.46, 0.07, 2.34, 0.02, v => { v.x -= v.z*v.z*0.16; }, D), 1, T(2.68, 0.31, 0));
      flat(k, cbox(1.94, 0.09, 0.18, 0.02, null, D), 1, T(0.12, 0.31, 1.16), true);
      addPaint(pa, A, cbox(0.16, 0.11, 0.2, 0.03, null, D), T(0.76, 1.32, 1.12), true);
      tr.add(cbox(0.4, 0.05, 1.5, 0.015, v => { if (v.x < 0) v.y += 0.12; }, D), { m: T(-2.48, 0.35, 0), ...(D ? CB : { c: 0x0b0c0e }) });
      tr.add(cyl([-2.82, 0.53, -0.62], [-2.36, 0.5, -0.62], 0.145, D ? 14 : 7, 0.145, true), CHR); tr.add(new THREE.CircleGeometry(0.125, 12).rotateY(-Math.PI/2), { m: T(-2.79, 0.528, -0.62), c: 0x040404 });
      if (D) tr.add(skin(k, "N", rect(-0.22, 0.22, 0.68, 0.84), 1, 1, 0.022), { c: 0xffffff, uv: "plate", k: "gloss" });
      // tall electric-cyan MK4 Supra hoop wing (or upgraded Sport/Big wing)
      if (!k.look.wing) { const wy = 2.08, arch = [[-1.96, 1.38, 1.02], [-2.2, 1.76, 1.04], [-2.36, wy - 0.05, 0.92], [-2.42, wy, 0.55], [-2.43, wy + 0.02, 0], [-2.42, wy, -0.55], [-2.36, wy - 0.05, -0.92], [-2.2, 1.76, -1.04], [-1.96, 1.38, -1.02]];
        flat(k, bar(k, arch, 0.06, 40), 1); foil(k, { x: -2.42, y: wy + 0.02, len: 0.5, w: 1.9, kick: 0.3, th: 0.06 }, 1); }
      else carWing(k, { x: -2.42, y: 2.1, len: 0.6, w: 2.2, h: 0.76, post: [0.66], px: 0.22 });
    },
    night(k) {         // long, low night-race car: shark fin, stacked yellow lamps, one wide tail light, big wing
      const { D, tr, pa, A } = k, cb = D ? CB : { c: 0x0b0c0e };
      BUILD.street(k, { d: { xF: 2.98, xR: -2.86, r: 0.16, crease: 0, mid: 0.72, tt: 0.07, front: { rx: 0.42, ry: 0.06, rw: 0.36, rb: 0 }, rear: { rx: 0.14, ry: 0.05, rw: 0.1, rb: 0.04 }, q: f => sstep(0.42, 0.72, f), capB: 0.1 }, w: [[-2.86, 1.32], [-1.62, 1.42], [-0.4, 1.24], [0.6, 1.22], [1.78, 1.4], [2.98, 1.1]], ys: [[-2.86, 1.2], [-1.62, 1.46], [-0.5, 1.0], [0.7, 0.94], [1.78, 1.36], [2.4, 1.06], [2.98, 0.58]], yc: [[-2.86, 1.04], [-1.2, 1.08], [0.6, 0.92], [1.8, 0.78], [2.98, 0.5]], b: [[-2.86, 0.52], [0, 0.29], [2.98, 0.32]], fl: [0.04, 0.05], wide: 1.4, bow: 0.18, sk: 1.32, tw: 0.4,
        P: [[1.36, 0.9], [0.4, 1.54], [-0.4, 1.6], [-2.4, 1.06]], cw: [[-2.4, 0.3], [-1.2, 0.52], [0, 0.72], [0.8, 0.68], [1.36, 0.46]], c: { base: 0.86, r: 0.16, pr: 0.4, crown: 0.06, tum: 0.36 }, noBack: 1, win: [[1.16, 1.46, -0.3, 0.66, -0.24, 0.3]], pipes: [[-0.2, 0.09, 0.62], [0.2, 0.09, 0.62]], plY: 0.5 });
      // shark fin and roof scoop
      addPaint(pa, A, plate([[-1.5, 0], [0.5, 0.3], [0.2, 0.42], [-1.1, 0.72], [-1.55, 0.72]], 0.04, 0.012, D), T(-1.12, 1.18, -0.02)); tr.add(cbox(0.4, 0.14, 0.32, 0.04, v => { if (v.x < 0) v.y = Math.min(v.y, -0.02); }, D), { m: T(-0.05, 1.68, 0), ...cb });
      // stacked night lamps on both fenders
      tr.add(skin(k, "y", [[2.76, 0.62], [2.26, 0.76], [2.2, 1.12], [2.62, 0.98]], 6, 5, 0.014), { ...BLK, mir: true }); for (const [x, z] of [[2.56, 0.76], [2.44, 0.86], [2.34, 0.98]]) tr.add(skin(k, "y", rect(x - 0.05, x + 0.06, z - 0.07, z + 0.07), 2, 2, 0.03), { c: 0xffe9a0, k: "lamp", mir: true });
      if (D) for (let i = 0; i < 5; i++) tr.add(skin(k, "y", rect(1.52 + i*0.11, 1.58 + i*0.11, 0.98, 1.24), 1, 3, 0.012), { ...BLK, mir: true }); tr.add(skin(k, "z", [[-0.96, 0.46], [-0.2, 0.46], [-0.4, 0.84], [-0.96, 0.96]], 5, 4, 0.012), { ...BLK, mir: true });
      tr.add(skin(k, "N", rect(-1.2, 1.2, 0.68, 1.0), 12, 3, 0.014), { c: 0xffffff, uv: "mesh", k: "gloss" }); k.tail.add(skin(k, "N", rect(0.94, 1.2, 0.74, 1.02), 2, 3, 0.03), { mir: true }); tr.add(cbox(0.3, 0.3, 0.03, 0.01, null, D), { m: T(2.8, 0.42, 1.26), ...cb, mir: true });
      carWing(k, { x: -2.72, y: 1.94, len: 0.66, w: 2.76, h: 0.8, post: [0.5], px: 0.24 });
    },
    copper(k) {        // own muscle fastback: copper paint, quad lamps, twin ram scoops, side pipes, ducktail
      const { D, tr, pa, A } = k;
      BUILD.street(k, { d: { xF: 2.92, xR: -2.7, r: 0.09, crease: 0.045, creaseY: 1.1, front: { rx: 0.08, ry: 0.05, rw: 0.08, rb: 0.02 } }, w: [[-2.7, 1.14], [-1.6, 1.32], [-0.5, 1.12], [0.6, 1.12], [1.86, 1.22], [2.92, 1.08]], ys: [[-2.7, 1.4], [-1.6, 1.5], [-0.3, 1.36], [1.0, 1.34], [2.92, 1.24]], yc: [[-2.7, 1.42], [-0.3, 1.4], [1.0, 1.4], [2.92, 1.28]], b: [[-2.7, 0.56], [0, 0.34], [2.92, 0.42]], fl: [0.08, 0.08], wide: 1.18, sk: 1.12,
        P: [[0.76, 1.38], [0.1, 1.94], [-0.8, 1.96], [-2.48, 1.44]], cw: [[-2.48, 0.86], [-0.8, 0.98], [0.76, 0.94]], c: { base: 1.35, r: 0.1, pr: 0.2 }, win: [[1.5, 1.82, -0.66, 0.5, -0.6, 0.12], [1.52, 1.78, -1.24, -0.78, -0.92, -0.72]], pipes: [], plY: 0.72 });
      for (const z of [0.34]) { addPaint(pa, A, cbox(0.9, 0.17, 0.34, 0.05, v => { if (v.x < 0) v.y *= 0.3; }, D), T(1.62, 1.44, z), true); tr.add(cbox(0.02, 0.11, 0.28, 0.01, null, 0), { m: T(2.075, 1.44, z), c: 0x050505, mir: true }); }
      for (const y of [0.36, 0.48]) { tr.add(cyl([-0.95, y, 1.2], [1.0, y, 1.2], 0.06, 14), { ...CHR, mir: true }); }
      tr.add(skin(k, "X", rect(-0.98, 0.98, 0.76, 1.12), 10, 4, 0.012), BLK); tr.add(skin(k, "X", rect(-0.07, 0.07, 0.74, 1.14), 2, 4, 0.04), { c: 0xd79a1e, k: "gloss" }); for (const z of [0.58, 0.83]) lamp(tr, noseX(k, z, 0.95) + 0.03, 0.95, z, 0.105, D, 0.05); tr.add(bar(k, [[2.7, 0.6, -1.08], [3.04, 0.6, -0.8], [3.06, 0.6, 0.8], [2.7, 0.6, 1.08]], 0.055, 12), CHR); tr.add(cbox(0.66, 0.42, 1.0, 0.04, null, D), { m: T(2.5, 0.5, 0), c: 0x24272c });
      if (!k.look.wing) foil(k, { x: -2.62, y: 1.52, len: 0.46, w: 2.2, kick: 0.7, th: 0.06 }, 0); else carWing(k, null); tr.add(skin(k, "N", rect(-1.04, 1.04, 0.96, 1.24), 8, 3, 0.012), BLK); for (const z of [0.36, 0.62, 0.88]) k.tail.add(skin(k, "N", rect(z - 0.1, z + 0.1, 1.0, 1.2), 2, 2, 0.024), { mir: true });
    },
    rboss(k) {        // rock crawler: cage outside the body, winch, light bars, snorkel, roof rack
      const { D, tr, pa, A } = k, bk = { c: 0x15171a, k: "satin" }, or = { c: 0xff7a1a, k: "gloss" }, LM = { c: 0xf4f9ff, k: "lamp" };
      BUILD.street(k, { d: { xF: 2.66, xR: -2.56, r: 0.07, crease: 0.04, creaseY: 1.42, mid: 1.35, tl: 0.08, tt: 0.08, front: { rx: 0.06, ry: 0.05, rw: 0.06, rb: 0.04 }, rear: { rx: 0.05, ry: 0.04, rw: 0.05, rb: 0.03 } }, w: [[-2.56, 1.06], [0, 1.1], [1.6, 1.04], [2.66, 0.9]], ys: [[-2.56, 1.98], [0.9, 1.96], [2.66, 1.84]], yc: [[-2.56, 2.0], [0.9, 2.02], [2.66, 1.92]], b: [[-2.56, 1.1], [0, 0.8], [2.66, 1.06]], fl: [0.24, 0.24], riv: 1, tall: 1, tw: 0.4,
        P: [[1.02, 2.0], [0.62, 2.76], [-1.5, 2.8], [-1.74, 1.98]], cw: [[-1.74, 0.98], [0.62, 1.0], [1.02, 0.96]], c: { base: 1.94, tum: 0.14, r: 0.07, pr: 0.05 }, win: [[2.12, 2.6, -0.28, 0.76, -0.28, 0.56], [2.12, 2.6, -1.52, -0.44, -1.44, -0.44]], pipes: [], plY: 1.3 });
      // outside cage and rock rails
      const tb = (p, n, r = 0.055) => tr.add(bar(k, p, r, n), { ...or, mir: true }); tb([[2.3, 1.98, 0.86], [1.12, 2.12, 1.1], [0.66, 2.9, 1.08], [-1.5, 2.94, 1.08], [-2.3, 2.06, 1.06]], 26); tb([[-0.36, 0.86, 1.2], [-0.36, 1.98, 1.16], [-0.38, 2.92, 1.08]], 8); for (const x of [0.6, -0.4, -1.45]) tr.add(cyl([x, 2.93, -1.08], [x, 2.93, 1.08], 0.05, 10), or); tb([[0.78, 0.72, 1.12], [0.5, 0.64, 1.42], [-0.5, 0.64, 1.42], [-0.74, 0.72, 1.12]], 16, 0.075);
      // roof: rack, boxes, light bar with round lamps
      tr.add(cbox(1.5, 0.05, 1.8, 0.02, null, D), { m: T(-0.62, 2.98, 0), ...bk }); tr.add(cbox(0.62, 0.34, 0.8, 0.05, null, D), { m: T(-0.42, 3.17, -0.42), c: 0x3c4148, k: "satin" }); for (const q of [-0.6, -0.24]) tr.add(cbox(0.64, 0.36, 0.06, 0.01, null, 0), { m: T(-0.42, 3.17, q), ...or }); for (const x of [-0.24, -0.56]) tr.add(cbox(0.26, 0.42, 0.34, 0.05, null, D), { m: T(x, 3.2, 0.5), c: 0xb5231a, k: "satin" }); spare(k, T(-1.28, 3.13, 0.05, -Math.PI/2, 0, 0, 0.52));
      tr.add(cbox(0.16, 0.17, 1.86, 0.04, null, D), { m: T(0.72, 3.06, 0), ...bk }); for (let i = 0; i < 12; i++) tr.add(cbox(0.03, 0.11, 0.115, 0.01, null, 0), { m: T(0.812, 3.06, -0.77 + i*0.14), ...LM });
      // front: grille, lamps, bull bar, winch
      tr.add(skin(k, "X", rect(-0.8, 0.8, 1.38, 1.8), 10, 4, 0.014), BLK); for (let i = 0; i < 7; i++) tr.add(cbox(0.04, 0.36, 0.06, 0.012, null, D), { m: T(noseX(k, 0, 1.6) + 0.03, 1.59, -0.33 + i*0.11), ...or }); for (const z of [0.6]) lamp(tr, noseX(k, z, 1.6) + 0.04, 1.6, z, 0.165, D, 0.03);
      tr.add(cbox(0.34, 0.26, 2.1, 0.05, null, D), { m: T(2.86, 1.14, 0), ...bk }); tr.add(bar(k, [[2.92, 1.2, -0.72], [3.1, 1.62, -0.62], [3.1, 1.78, -0.3], [3.1, 1.78, 0.3], [3.1, 1.62, 0.62], [2.92, 1.2, 0.72]], 0.055, 24), or); tr.add(cyl([3.04, 1.3, -0.26], [3.04, 1.3, 0.26], 0.115, 18), { c: 0xb9bfc6, k: "steel" }); for (const z of [0.3]) tr.add(cbox(0.2, 0.26, 0.09, 0.02, null, D), { m: T(3.04, 1.3, z), ...bk, mir: true }); tr.add(new THREE.TorusGeometry(0.09, 0.03, 8, 16, 4.6), { m: T(3.12, 1.04, 0, 0, Math.PI/2, 0), c: 0xe0221b, k: "gloss" }); for (const z of [0.86]) { tr.add(new THREE.TorusGeometry(0.075, 0.028, 8, 16).rotateY(Math.PI/2), { m: T(3.06, 1.1, z), c: 0xe0221b, k: "gloss", mir: true }); lamp(tr, 3.05, 1.98, 0.3, 0.12, D); }
      // snorkel, hood vents, back wheel, lamps
      tr.add(bar(k, [[1.5, 1.8, 1.02], [1.2, 1.98, 1.12], [1.02, 2.2, 1.14], [0.74, 2.84, 1.12], [0.72, 3.02, 1.12]], 0.07, 18), bk); tr.add(cbox(0.24, 0.17, 0.17, 0.04, null, D), { m: T(0.78, 3.08, 1.12), ...bk }); tr.add(cbox(0.6, 0.07, 0.7, 0.03, null, D), { m: T(1.72, 2.03, 0, 0, 0, -0.05), ...bk }); for (let i = 0; i < 4; i++) tr.add(cbox(0.05, 0.03, 0.56, 0.01, null, 0), { m: T(1.52 + i*0.13, 2.08 - i*0.007, 0), ...or });
      spare(k, T(-2.86, 1.86, 0, 0, -Math.PI/2, 0, 0.8)); tr.add(cbox(0.24, 0.22, 2.1, 0.04, null, D), { m: T(-2.66, 1.12, 0), ...bk }); carWing(k, null); k.tail.add(skin(k, "N", rect(0.8, 0.98, 1.5, 1.86), 2, 3, 0.024), { mir: true });
    },
    fang(k) {         // drag racer: long nose, blower through the hood, flames out of the pipes, parachutes, wheelie bars
      const { D, tr, pa, A } = k, gr = { c: 0x5dff3a, k: "gloss" }, st = { c: 0xc9ced4, k: "chrome" };
      BUILD.street(k, { d: { xF: 3.5, xR: -2.8, r: 0.15, crease: 0, mid: 0.8, tt: 0.08, tl: 0.07, capB: 0.08, front: { rx: 0.5, ry: 0.1, rw: 0.4, rb: 0.02 }, rear: { rx: 0.06, ry: 0.05, rw: 0.06, rb: 0.05 }, q: f => sstep(0.4, 0.75, f) }, w: [[-2.8, 1.22], [-1.6, 1.42], [-0.4, 1.12], [1.2, 1.04], [2.35, 1.12], [3.5, 0.86]], ys: [[-2.8, 1.82], [-1.62, 1.96], [-0.4, 1.5], [1.2, 1.2], [2.35, 1.0], [3.5, 0.62]], yc: [[-2.8, 1.84], [-1.4, 1.84], [0.4, 1.5], [2.0, 1.16], [3.5, 0.66]], b: [[-2.8, 0.62], [0, 0.26], [3.5, 0.3]], fl: [0.03, 0.05], wide: 1.12, bow: 0.3, sk: 1.12, tw: 0.4, noCan: 1,
        P: [[0.72, 1.44], [-0.1, 2.12], [-0.9, 2.16], [-2.2, 1.82]], cw: [[-2.2, 0.8], [-0.8, 0.84], [-0.1, 0.84], [0.72, 0.78]], c: { base: 1.42, r: 0.14, pr: 0.34, crown: 0.06 }, win: [[1.68, 2.0, -0.94, 0.24, -0.84, -0.06]], pipes: [], plY: 1.0 });
      // blower, scoop and fuel lines
      tr.add(cbox(1.1, 0.12, 0.86, 0.03, null, D), { m: T(1.46, 1.32, 0, 0, 0, -0.17), c: 0x0b0c0e, k: "satin" }); blower(k, 1.42, 1.38, 0, 1.24); for (const z of [0.34]) tr.add(cbox(0.86, 0.18, 0.24, 0.05, null, D), { m: T(1.46, 1.42, z, 0.5, 0, -0.1), ...gr, mir: true });
      // zoomie pipes with fire
      for (let i = 0; i < 4; i++) { const x = 1.78 - i*0.25, e = [x - 0.44, 1.62, 1.42]; tr.add(bar(k, [[x, 1.0, 1.0], [x - 0.06, 1.04, 1.24], e], 0.074, 10), { ...CHR, mir: true }); tr.add(new THREE.SphereGeometry(0.066, 10, 8), { m: T(e[0], e[1], e[2]), c: 0xff8a1f, k: "lamp", mir: true }); const cone = (r, h, c) => { const g = new THREE.ConeGeometry(r, h, D ? 14 : 7, 1); g.translate(0, h/2, 0); tr.add(g, { m: T(e[0], e[1] - 0.02, e[2], 0.3, 0, 0.62), c, k: "lamp", mir: true }); }; cone(0.085, 0.62 + (i % 2)*0.14, 0xff6a12); cone(0.05, 0.4, 0xffe08a); }
      // face: slanted eyes, open mouth with fangs
      tr.add(skin(k, "y", [[3.22, 0.34], [2.86, 0.56], [2.62, 0.96], [2.98, 0.8]], 6, 5, 0.016), { c: 0x9dff7a, k: "lamp", mir: true }); tr.add(skin(k, "y", [[3.06, 0.52], [2.96, 0.58], [2.84, 0.76], [2.96, 0.72]], 3, 3, 0.03), { ...BLK, mir: true }); tr.add(skin(k, "X", rect(-0.66, 0.66, 0.34, 0.54), 14, 3, 0.014), { c: 0x5a0a10, k: "gloss" }); for (const [z, h] of [[0.12, 0.1], [0.27, 0.1], [0.44, 0.24], [0.6, 0.1]]) tr.add(new THREE.ConeGeometry(h > 0.2 ? 0.065 : 0.05, h, 8), { m: T(noseX(k, z, 0.52) + 0.03, 0.55 - h/2, z, Math.PI), c: 0xffffff, k: "gloss", mir: true });
      // tall back spoiler, parachutes, wheelie bars
      if (!k.look.wing) { foil(k, { x: -2.86, y: 1.9, len: 0.72, w: 2.3, kick: 0.62, th: 0.06 }, 0); for (const z of [1.16]) addPaint(pa, A, plate([[-0.62, -0.5], [0.7, -0.24], [0.46, 0.1], [-0.6, 0.62]], 0.045, 0.016, D), T(-2.7, 1.96, z), true); } else carWing(k, null);
      for (const z of [0.3]) { tr.add(cyl([-2.8, 1.34, z], [-3.24, 1.34, z], 0.2, 18), { ...gr, mir: true }); tr.add(new THREE.SphereGeometry(0.2, 16, 10).scale(0.5, 1, 1), { m: T(-3.24, 1.34, z), c: 0xf4f5f7, k: "satin", mir: true }); tr.add(cyl([-2.6, 0.7, z], [-3.7, 0.3, z], 0.035, 8), { ...st, mir: true }); tr.add(cyl([-2.6, 0.42, z], [-3.7, 0.26, z], 0.035, 8), { ...st, mir: true }); tr.add(cyl([-3.7, 0.2, z - 0.05], [-3.7, 0.2, z + 0.05], 0.16, 18), { c: 0x17181a, k: "rubber", mir: true }); } tr.add(cyl([-3.7, 0.24, -0.3], [-3.7, 0.24, 0.3], 0.03, 8), st);
      k.tail.add(skin(k, "N", rect(0.7, 1.12, 1.52, 1.6), 5, 1, 0.024), { mir: true });
    },
    phantom(k) {       // stealth racer: folded glowing fins, thrusters, narrow eyes (all match chosen underglow color!)
      k.noTower = k.noGuts = true; const { D, tr, pa, A } = k, gc = glowCol(k.look, 0xb04bff), G = { c: gc, k: "lamp" }, CA = D ? CB : { c: 0x0b0c0e }, strip = (p, r = 0.022, n = 12) => tr.add(bar(k, p, r, n), { ...G, mir: true });
      BUILD.street(k, { d: { xF: 3.05, xR: -2.66, r: 0.05, crease: 0.1, creaseY: 0.82, mid: 0.82, tt: 0.05, capB: 0.05, front: { rx: 0.18, ry: 0.05, rw: 0.14, rb: 0.01 }, rear: { rx: 0.08, ry: 0.03, rw: 0.05, rb: 0.05 }, q: f => sstep(0.42, 0.74, f) }, w: [[-2.66, 1.32], [-1.6, 1.42], [-0.4, 1.18], [0.6, 1.14], [1.8, 1.38], [3.05, 0.66]], ys: [[-2.66, 1.22], [-1.6, 1.44], [-0.4, 1.12], [0.7, 1.0], [1.8, 1.28], [3.05, 0.54]], yc: [[-2.66, 1.24], [-1.2, 1.26], [0.6, 1.08], [1.8, 0.94], [3.05, 0.50]], b: [[-2.66, 0.54], [0, 0.28], [3.05, 0.32]], fl: [0.05, 0.06], wide: 1.36, bow: 0.3, sk: 1.32, tw: 0.4, noCan: 1,
        P: [[1.62, 0.96], [0.34, 1.64], [-0.36, 1.66], [-2.3, 1.24]], cw: [[-2.3, 0.4], [-0.5, 0.72], [0.4, 0.74], [1.62, 0.46]], c: { base: 0.94, r: 0.05, pr: 0.1, crown: 0.02, tum: 0.42 }, noBack: 1, win: [[1.2, 1.52, -0.7, 0.8, -0.4, 0.44]], pipes: [], plY: 0.62 });
      // folded tail fins, a low blade between them
      addPaint(pa, A, plate([[0.75, 0], [-0.7, 0], [-1.15, 0.92], [-0.72, 0.98]], 0.05, 0.016, D), T(-1.95, 1.26, 0.86, 0.5), true); strip([[-1.28, 1.3, 0.9], [-2.6, 2.08, 1.36]], 0.022, 4); if (!k.look.wing) foil(k, { x: -2.62, y: 1.5, len: 0.42, w: 1.9, kick: 0.5, th: 0.05 }, 3); else carWing(k, null);
      // louvres over the engine, side scoops
      for (let i = 0; i < 4; i++) tr.add(cbox(0.24, 0.03, 0.72 - i*0.09, 0.01, null, D), { m: T(-0.86 - i*0.3, 1.63 - i*0.075, 0, 0, 0, 0.42), ...CA }); tr.add(cbox(0.5, 0.26, 0.1, 0.03, v => { if (v.x < 0) v.z -= 0.08; }, D), { m: T(-0.62, 0.92, 1.2), c: 0x08090b, mir: true });
      // thrusters
      for (const z of [0.42]) { tr.add(cyl([-2.98, 0.9, z], [-2.5, 0.9, z], 0.21, D ? 8 : 6, 0.24, true), { c: 0x5a6068, k: "steel", mir: true }); tr.add(new THREE.CircleGeometry(0.18, 20).rotateY(-Math.PI/2), { m: T(-2.86, 0.9, z), ...G, mir: true }); tr.add(new THREE.CircleGeometry(0.09, 20).rotateY(-Math.PI/2), { m: T(-2.88, 0.9, z), c: 0xf4e6ff, k: "lamp", mir: true }); }
      // narrow eyes and light lines
      tr.add(skin(k, "y", [[2.78, 0.34], [2.2, 0.86], [2.1, 1.08], [2.3, 1.02]], 8, 4, 0.016), { ...BLK, mir: true }); tr.add(skin(k, "y", [[2.72, 0.42], [2.28, 0.84], [2.2, 1.0], [2.3, 0.96]], 8, 3, 0.03), { c: k.look.glow > 0 ? gc : 0xe7c6ff, k: "lamp", mir: true }); strip([[-0.72, 0.3, 1.34], [1.06, 0.3, 1.34]], 0.026, 2); strip([[3.12, 0.36, 0.1], [2.98, 0.36, 0.7], [2.62, 0.36, 1.1]], 0.022, 10);
      k.tail.add(skin(k, "N", rect(0.72, 1.24, 1.06, 1.12), 5, 1, 0.024), { mir: true });
    },
    dbug(k) {         // baja bug: round little shell, cut fenders, open engine and stinger pipe at the back
      const { D, tr, pa, A } = k, bk = { c: 0x17181b }, tb = (p, n, r = 0.05) => tr.add(bar(k, p, r, n), { ...bk, mir: true });
      BUILD.street(k, { d: { xF: 2.34, xR: -1.7, r: 0.2, crease: 0.03, creaseY: 1.2, mid: 1.05, tl: 0.1, tt: 0.09, capB: 0.1, front: { rx: 0.5, ry: 0.22, rw: 0.36, rb: 0.06 }, rear: { rx: 0.3, ry: 0.16, rw: 0.2, rb: 0.1 }, q: f => sstep(0.4, 0.95, f) }, w: [[-1.7, 0.66], [-1.2, 0.72], [-0.4, 0.96], [0.6, 1.02], [1.72, 1.2], [2.34, 0.84]], ys: [[-1.7, 1.5], [-0.8, 1.6], [0.6, 1.58], [1.5, 1.66], [1.95, 1.54], [2.34, 1.12]], yc: [[-1.7, 1.56], [-0.6, 1.66], [0.7, 1.66], [1.6, 1.62], [2.34, 1.12]], b: [[-1.7, 0.86], [-0.5, 0.66], [0.6, 0.66], [2.3, 0.86]], fl: [0.3, 0.02], tall: 1, tw: 0.46,
        P: [[0.84, 1.6], [0.36, 2.26], [-0.5, 2.34], [-1.72, 1.52]], cw: [[-1.72, 0.56], [-0.9, 0.8], [0.2, 0.94], [0.84, 0.86]], c: { base: 1.56, r: 0.2, pr: 0.5, crown: 0.1, tum: 0.24 }, win: [[1.74, 2.1, -0.24, 0.6, -0.24, 0.34], [1.74, 2.08, -1.06, -0.36, -0.8, -0.36]], pipes: [], plY: 1.1 });
      // round lamps on the front fenders, spot lamps on the hoop, number of bars in front
      for (const z of [0.74]) lamp(tr, noseX(k, z, 1.2) + 0.02, 1.24, z, 0.155, D, 0.2); tr.add(bar(k, both([[1.7, 0.78, 0.5], [2.62, 0.82, 0.5], [2.78, 1.0, 0.44], [2.78, 1.34, 0.36], [2.76, 1.4, 0]]), 0.055, 24), CHR); tr.add(bar(k, both([[2.78, 1.02, 0.44], [2.8, 1.02, 0]]), 0.045, 4), CHR); for (const z of [0.2]) lamp(tr, 2.84, 1.2, z, 0.12, D, 0, true, true);
      tr.add(plate([[-0.42, -0.36], [0.44, -0.42], [0.54, 0], [0.44, 0.42], [-0.42, 0.36]], 0.03, 0.01, D), { m: T(2.32, 0.78, 0, -Math.PI/2, -0.3, 0), c: 0xaab2bb, k: "alu" });
      // roof rack with spare wheel and light bar
      tb([[0.3, 2.12, 0.6], [0.28, 2.36, 0.7], [0.24, 2.52, 0.74], [-0.9, 2.54, 0.74], [-0.96, 2.3, 0.68], [-0.98, 1.86, 0.6]], 14, 0.035); for (const x of [0.22, -0.36, -0.94]) tr.add(cyl([x, 2.53, -0.74], [x, 2.53, 0.74], 0.032, 8), bk); spare(k, T(-0.42, 2.66, 0, -Math.PI/2, 0, 0, 0.62), true); tr.add(cbox(0.1, 0.1, 1.3, 0.03, null, D), { m: T(0.34, 2.56, 0), ...bk }); for (let i = 0; i < 4; i++) { const z = 0.16 + i*0.0 + (i >> 1)*0.34; if (i & 1) continue; tr.add(cyl([0.3, 2.66, z], [0.46, 2.66, z], 0.13, 16), { ...bk, mir: true }); tr.add(new THREE.CircleGeometry(0.112, 16).rotateY(Math.PI/2), { m: T(0.466, 2.66, z), c: 0xfff6e0, k: "lamp", mir: true }); }
      // side steps, open flat engine with fan housing, twin carbs and one big stinger pipe
      tb([[0.96, 0.78, 1.0], [0.72, 0.7, 1.28], [-0.36, 0.7, 1.28], [-0.52, 0.78, 1.0]], 12, 0.055);
      tr.add(cbox(0.62, 0.36, 0.9, 0.06, null, D), { m: T(-2.0, 1.02, 0), c: 0x767d85, k: "alu" }); for (const z of [0.6]) { tr.add(cbox(0.52, 0.28, 0.4, 0.05, null, D), { m: T(-2.02, 1.0, z), c: 0x9aa1a8, k: "alu", mir: true }); for (let i = 0; i < 5; i++) tr.add(cbox(0.56, 0.32, 0.02, 0.005, null, 0), { m: T(-2.02, 1.0, 0.46 + i*0.07), c: 0x5b6168, k: "alu", mir: true }); tr.add(cyl([-1.98, 1.22, 0.42], [-1.98, 1.5, 0.42], 0.06, 12, 0.11), { ...CHR, mir: true }); }
      tr.add(cyl([-1.84, 1.36, 0], [-2.2, 1.36, 0], 0.3, D ? 24 : 12), { c: ANO.dbug, k: "gloss" }); tr.add(cyl([-2.2, 1.36, 0], [-2.25, 1.36, 0], 0.22, D ? 20 : 10), { c: 0x101114 }); for (let i = 0; i < 6; i++) tr.add(cbox(0.03, 0.4, 0.045, 0.01, null, 0), { m: T(-2.26, 1.36, 0, i*Math.PI/6), c: 0xc3c9d0, k: "alu" });
      for (const x of [-1.86, -2.12]) tr.add(bar(k, [[x, 0.92, 0.78], [x - 0.1, 0.7, 0.7], [-2.4, 0.74, 0.3], [-2.5, 0.84, 0]], 0.045, 10), { ...CHR, mir: true }); tr.add(bar(k, [[-2.46, 0.8, 0], [-2.66, 1.0, 0.04], [-2.76, 1.5, 0.1], [-2.8, 1.96, 0.14]], 0.09, 16), CHR); tr.add(new THREE.CircleGeometry(0.08, 14).rotateX(-Math.PI/2), { m: T(-2.803, 1.99, 0.142), c: 0x050506 });
      tr.add(bar(k, both([[-1.5, 0.84, 0.72], [-2.7, 0.8, 0.72], [-2.82, 1.1, 0.7], [-2.6, 1.5, 0.66], [-1.72, 1.56, 0.62]]).slice(0, 5), 0.05, 20), { ...CHR, mir: true }); tr.add(cyl([-2.8, 1.06, -0.7], [-2.8, 1.06, 0.7], 0.045, 10), CHR);
      for (const z of [0.7]) k.tail.add(cyl([-2.6, 1.6, z], [-2.68, 1.6, z], 0.1, 16), { mir: true });
    },
    tcat(k) {         // side by side: two seats, tube cage with a roof, sharp plastic nose, long suspension
      const { D, tr, pa, A } = k, dk = { c: 0x17181b }, an = { c: ANO.tcat, k: "gloss" }; k.bump = 0; k.noGuts = true; k.chW = 0.56; k.twW = 0.56;
      const d = { xF: 2.5, xR: 0.8, mid: 1.1, tl: 0.06, tt: 0.05, r: 0.06, crease: 0.06, creaseY: 1.24, w: sp([[0.8, 0.86], [1.5, 0.76], [2.1, 0.62], [2.5, 0.42]]), ys: sp([[0.8, 1.6], [1.5, 1.5], [2.1, 1.3], [2.5, 1.04]]), yc: sp([[0.8, 1.68], [1.5, 1.6], [2.1, 1.36], [2.5, 1.06]]), b: sp([[0.8, 0.8], [2.0, 0.84], [2.5, 0.88]]), front: { rx: 0.16, ry: 0.06, rw: 0.12, rb: 0.03 }, rear: { rx: 0.02, ry: 0, rw: 0 }, nT: [2, 5, 8] }; loft(pa, tr, A, d, D);
      const e = { xF: -0.7, xR: -2.36, mid: 1.3, tl: 0.06, tt: 0.05, r: 0.08, crease: 0.05, creaseY: 1.4, w: sp([[-2.36, 0.62], [-1.5, 0.76], [-0.7, 0.86]]), ys: sp([[-2.36, 1.6], [-1.4, 1.62], [-0.7, 1.56]]), yc: sp([[-2.36, 1.58], [-0.7, 1.56]]), b: sp([[-2.36, 1.2], [-1.5, 1.0], [-0.7, 0.8]]), front: { rx: 0.02, ry: 0, rw: 0 }, rear: { rx: 0.12, ry: 0.06, rw: 0.1, rb: 0.04 }, nT: [2, 4, 7] }; loft(pa, tr, A, e, D);
      // fenders, doors, roof
      addPaint(pa, A, plate([[-0.98, 0.42], [-0.6, 0.86], [0.1, 0.98], [0.62, 0.72], [0.74, 0.84], [0.14, 1.12], [-0.68, 0.98], [-1.1, 0.46]], 0.42, 0.02, D), T(1.72, 0.76, 1.1), true); addPaint(pa, A, plate([[1.0, 0.42], [0.64, 0.86], [-0.1, 0.98], [-0.74, 0.76], [-0.78, 0.88], [-0.12, 1.12], [0.7, 0.98], [1.12, 0.46]], 0.42, 0.02, D), T(-1.66, 0.8, 1.1), true);
      addPaint(pa, A, plate([[-0.72, 0], [0.8, -0.02], [0.96, 0.4], [0.9, 0.72], [0.3, 0.66], [-0.2, 0.86], [-0.74, 0.92]], 0.06, 0.02, D), T(0, 0.8, 0.94), true); addPaint(pa, A, cbox(1.42, 0.07, 1.62, 0.03, v => { v.y += 0.05*(1 - (v.z/0.8)**2) - (v.x > 0 ? 0.04 : 0); v.z *= 1 - (v.x + 0.7)*0.07; }, D), T(-0.16, 2.66, 0));
      const R = 0.055, tb = (p, n, r = R) => tr.add(bar(k, p, r, n), { ...dk, mir: true }), hoop = (p, n) => tr.add(bar(k, both(p), R, n), dk);
      tb([[1.18, 1.5, 0.84], [0.62, 2.3, 0.8], [0.44, 2.56, 0.74], [-0.72, 2.6, 0.76], [-0.94, 2.4, 0.82], [-1.0, 1.5, 0.84], [-0.86, 0.8, 0.84]], 32); tb([[-0.9, 2.46, 0.8], [-1.6, 1.96, 0.74], [-2.26, 1.62, 0.6]], 8); hoop([[0.48, 2.54, 0.74], [0.5, 2.57, 0]], 6); hoop([[-0.8, 2.58, 0.76], [-0.82, 2.62, 0]], 6); tr.add(bar(k, [[-0.92, 2.44, 0.74], [-1.0, 1.6, -0.74]], 0.042, 3), dk); tb([[0.9, 0.78, 0.98], [0.6, 0.7, 1.14], [-0.5, 0.7, 1.14], [-0.8, 0.8, 0.98]], 12, 0.06);
      tr.add(cbox(1.6, 0.08, 1.7, 0.02, null, D), { m: T(0, 0.8, 0), ...dk }); for (const z of [0.4]) for (const q of [-z, z]) seat(k, -0.18, 1.1, q, 1.05, ANO.tcat); tr.add(cbox(0.24, 0.3, 1.5, 0.06, null, D), { m: T(0.92, 1.62, 0, 0, 0, 0.3), c: 0x101114 }); tr.add(new THREE.TorusGeometry(0.18, 0.028, 8, 22).rotateY(Math.PI/2), { m: T(0.62, 1.68, 0.4, 0, 0, 0.42), c: 0x0f1012 }); tr.add(cyl([0.64, 1.68, 0.4], [0.88, 1.58, 0.4], 0.028, 8), dk);
      // face: angry thin lamps, dark mouth, bumper; light bar on the roof
      tr.add(skin(k, "y", [[2.36, 0.24], [2.0, 0.5], [1.86, 0.62], [2.16, 0.44]], 6, 3, 0.02, pa), { ...BLK, mir: true }); for (const z of [0.36]) tr.add(cbox(0.05, 0.07, 0.36, 0.015, null, D), { m: T(2.47, 1.12, z, -0.32, 0.5, 0), c: 0xf4f9ff, k: "lamp", mir: true }); tr.add(cbox(0.08, 0.13, 0.56, 0.03, null, D), { m: T(2.52, 0.96, 0), ...BLK }); tr.add(bar(k, both([[1.9, 0.82, 0.5], [2.74, 0.86, 0.5], [2.86, 1.06, 0.42], [2.86, 1.1, 0]]), 0.055, 18), an); tr.add(bar(k, both([[2.7, 0.84, 0.48], [2.8, 0.82, 0]]), 0.045, 6), an);
      tr.add(cbox(0.13, 0.14, 1.36, 0.03, null, D), { m: T(0.58, 2.76, 0), ...dk }); for (let i = 0; i < 9; i++) tr.add(cbox(0.03, 0.09, 0.115, 0.01, null, 0), { m: T(0.655, 2.76, -0.56 + i*0.14), c: 0xf4f9ff, k: "lamp" });
      // back: spare wheel, radiator scoop, twin pipes, whip flag
      spare(k, T(-1.62, 1.84, 0, -Math.PI/2, 0, 0, 0.66)); for (const z of [0.24]) { tr.add(cyl([-2.66, 1.3, z], [-2.24, 1.3, z], 0.1, 16, 0.1, true), { ...CHR, mir: true }); tr.add(new THREE.CircleGeometry(0.09, 14).rotateY(-Math.PI/2), { m: T(-2.6, 1.3, z), c: 0x040404, mir: true }); } tr.add(bar(k, both([[-1.8, 0.96, 0.56], [-2.6, 1.0, 0.56], [-2.72, 1.12, 0.46], [-2.72, 1.14, 0]]), 0.05, 16), an);
      k.tail.add(cbox(0.05, 0.09, 0.36, 0.02, null, D), { m: T(-2.4, 1.5, 0.4), mir: true });
    },
    mdog(k) {         // mega mud truck: tall old pickup on tractor tyres, stacks, blower
      const { D, tr, pa, A } = k, rd = { c: 0xe23b2e, k: "gloss" }, dk = { c: 0x17181b };
      BUILD.street(k, { d: { xF: 2.6, xR: -2.66, r: 0.12, crease: 0.03, creaseY: 1.96, mid: 1.8, tl: 0.08, tt: 0.07, front: { rx: 0.1, ry: 0.07, rw: 0.08, rb: 0.04 }, rear: { rx: 0.05, ry: 0.03, rw: 0.04, rb: 0.03 }, q: f => sstep(0.5, 0.95, f), cuts: [-0.86, -2.54], topZ: [0.86, 0.9], bump: (x, z) => x < -0.86 && x > -2.54 && Math.abs(z) < 0.86 ? -0.46 : 0, arches: [{ x: 1.85, y: 1.26, rx: 0.98, ry: 0.74, fl: 0.1, fw: 0.16 }, { x: -1.75, y: 1.26, rx: 0.98, ry: 0.74, fl: 0.1, fw: 0.16 }] }, w: [[-2.66, 1.06], [-1, 1.1], [0.8, 1.1], [2.0, 1.06], [2.6, 0.98]], ys: [[-2.66, 2.36], [0.9, 2.38], [2.6, 2.24]], yc: [[-2.66, 2.36], [0.9, 2.42], [2.6, 2.3]], b: [[-2.66, 1.62], [0, 1.52], [2.6, 1.58]], fl: [0.05, 0.05], tall: 1, tw: 0.6,
        P: [[0.98, 2.4], [0.56, 3.06], [-0.6, 3.1], [-0.84, 2.38]], cw: [[-0.84, 0.98], [0.56, 0.98], [0.98, 0.94]], c: { base: 2.34, tum: 0.16, r: 0.12, pr: 0.12, crown: 0.05 }, win: [[2.5, 2.92, -0.6, 0.7, -0.52, 0.5]], pipes: [], plY: 1.72 });
      tr.add(cbox(1.6, 0.04, 1.7, 0.01, null, 0), { m: T(-1.7, 1.94, 0), ...dk });
      // face: chrome grille, round lamps, big bumper
      const gx = noseX(k, 0, 2.0); tr.add(cbox(0.08, 0.4, 1.62, 0.04, null, D), { m: T(gx + 0.02, 2.0, 0), ...CHR }); tr.add(cbox(0.08, 0.3, 1.0, 0.03, null, D), { m: T(gx + 0.04, 2.0, 0), ...BLK }); for (let i = 0; i < 4; i++) tr.add(cbox(0.03, 0.03, 0.98, 0.008, null, 0), { m: T(gx + 0.09, 1.9 + i*0.07, 0), ...CHR }); for (const z of [0.66]) lamp(tr, gx + 0.08, 2.0, z, 0.14, D);
      tr.add(cbox(0.24, 0.24, 2.16, 0.06, v => { v.x -= v.z*v.z*0.07; }, D), { m: T(2.78, 1.62, 0), ...CHR }); tr.add(bar(k, both([[2.84, 1.66, 0.56], [2.98, 2.0, 0.54], [2.96, 2.3, 0.46], [2.96, 2.34, 0]]), 0.05, 20), CHR); tr.add(cbox(0.22, 0.24, 2.1, 0.05, null, D), { m: T(-2.76, 1.62, 0), ...CHR });
      // frame rails, long shocks, side steps
      for (const z of [0.5]) { tr.add(cbox(5.0, 0.16, 0.12, 0.02, null, D), { m: T(0, 1.42, z), ...rd, mir: true }); for (const x of [1.85, -1.75]) { for (const q of [-0.34, 0.34]) { tr.add(cyl([x + q, 1.0, 0.72], [x + q*0.5, 1.84, 0.62], 0.055, 10), { c: 0xdfe3e8, k: "bright", mir: true }); tr.add(cyl([x + q*0.86, 1.24, 0.69], [x + q*0.56, 1.74, 0.63], 0.09, 10), { ...rd, mir: true }); } tr.add(cyl([x, 1.16, 0], [x, 1.16, 1.24], 0.13, 12), { ...dk, mir: true }); tr.add(new THREE.SphereGeometry(0.27, 16, 12), { m: T(x, 1.16, 0), ...rd }); } }
      tr.add(bar(k, [[0.84, 1.5, 0.9], [0.66, 1.24, 1.24], [-0.5, 1.24, 1.24], [-0.68, 1.5, 0.9]], 0.06, 14), { ...CHR, mir: true });
      // blower through the hood, exhaust stacks behind the cab, roof lamps, roll bar
      tr.add(cbox(0.96, 0.08, 0.72, 0.03, null, D), { m: T(1.66, 2.4, 0), ...dk }); blower(k, 1.66, 2.42, 0, 1.0);
      for (const z of [0.76]) { tr.add(cyl([-1.0, 1.96, z], [-1.0, 3.42, z], 0.1, D ? 18 : 9), { ...CHR, mir: true }); tr.add(cyl([-1.0, 3.4, z], [-1.12, 3.66, z], 0.1, D ? 18 : 9, 0.115, true), { ...CHR, mir: true }); for (let i = 0; i < 5; i++) tr.add(cbox(0.05, 0.035, 0.12, 0.01, null, 0), { m: T(-1.105, 2.6 + i*0.12, z), ...dk, mir: true }); }
      tr.add(bar(k, both([[-1.24, 1.98, 0.8], [-1.24, 3.0, 0.78], [-1.24, 3.24, 0.62], [-1.24, 3.26, 0]]), 0.06, 24), rd); tr.add(bar(k, [[-1.24, 3.16, 0.7], [-2.4, 2.02, 0.76]], 0.055, 4), { ...rd, mir: true }); for (const z of [0.18, 0.5]) { tr.add(cyl([-1.22, 3.4, z], [-1.04, 3.4, z], 0.13, 16), { ...dk, mir: true }); tr.add(new THREE.CircleGeometry(0.112, 16).rotateY(Math.PI/2), { m: T(-1.034, 3.4, z), c: 0xfff3d0, k: "lamp", mir: true }); }
      for (let i = -2; i <= 2; i++) tr.add(cbox(0.1, 0.05, 0.1, 0.02, null, D), { m: T(0.44, 3.13, i*0.32), c: 0xffa21f, k: "lamp" }); k.tail.add(skin(k, "N", rect(0.84, 1.0, 1.84, 2.2), 2, 3, 0.024), { mir: true });
    },
    gghost(k) {       // boxy 80s style rally hatch: square arches, lamp pod, roof scoop, huge back wing
      const { D, tr, pa, A } = k, dk = { c: 0x17181b }, YL = { c: 0xfff0b8, k: "lamp" };
      BUILD.street(k, { d: { xF: 2.86, xR: -2.6, r: 0.05, crease: 0.03, creaseY: 1.02, mid: 0.95, tl: 0.04, tt: 0.04, capB: 0.05, front: { rx: 0.06, ry: 0.05, rw: 0.05, rb: 0.02 }, rear: { rx: 0.04, ry: 0.03, rw: 0.04, rb: 0.03 }, q: f => sstep(0.6, 0.95, f) }, w: [[-2.6, 1.12], [-1.5, 1.24], [-0.5, 1.06], [0.6, 1.06], [1.66, 1.24], [2.86, 1.08]], ys: [[-2.6, 1.42], [0.8, 1.4], [2.86, 1.12]], yc: [[-2.6, 1.44], [0.8, 1.44], [2.86, 1.14]], b: [[-2.6, 0.5], [0, 0.4], [2.86, 0.38]], fl: [0.14, 0.14], wide: 1.2, bow: 0.05, sk: 1.18, tw: 0.44, noCan: 1,
        P: [[1.02, 1.42], [0.36, 2.06], [-1.4, 2.1], [-2.14, 1.42]], cw: [[-2.14, 0.96], [0.36, 0.98], [1.02, 0.96]], c: { base: 1.38, r: 0.06, pr: 0.05, crown: 0.02, tum: 0.22 }, win: [[1.52, 1.94, -0.4, 0.74, -0.4, 0.4], [1.52, 1.94, -1.5, -0.54, -1.24, -0.54]], pipes: [[-0.5, 0.1, 0.5], [-0.24, 0.1, 0.5]], plY: 0.74 });
      // grille, square lamps, four-lamp pod on the nose, hood scoops
      tr.add(skin(k, "X", rect(-0.96, 0.96, 0.76, 1.0), 10, 3, 0.012), BLK); for (const z of [0.72]) { tr.add(cbox(0.05, 0.19, 0.36, 0.03, null, D), { m: T(noseX(k, z, 0.88) + 0.03, 0.88, z), c: 0xdfe3e8, k: "bright", mir: true }); tr.add(cbox(0.03, 0.15, 0.31, 0.02, null, D), { m: T(noseX(k, z, 0.88) + 0.055, 0.88, z), c: 0xf4f9ff, k: "lamp", mir: true }); }
      for (const z of [0.2, 0.6]) { tr.add(cyl([2.62, 1.28, z], [2.88, 1.28, z], 0.15, D ? 20 : 10, 0.18), { ...dk, mir: true }); tr.add(new THREE.CircleGeometry(0.16, 20).rotateY(Math.PI/2), { m: T(2.886, 1.28, z), ...YL, mir: true }); } tr.add(cyl([2.7, 1.14, -0.7], [2.7, 1.14, 0.7], 0.035, 8), dk);
      for (const z of [0.42]) { addPaint(pa, A, cbox(0.5, 0.16, 0.42, 0.05, v => { if (v.x < 0) v.y *= 0.3; }, D), T(1.36, 1.44, z), true); tr.add(cbox(0.02, 0.09, 0.34, 0.02, null, D), { m: T(1.612, 1.45, z), c: 0x050505, mir: true }); }
      addPaint(pa, A, cbox(0.56, 0.2, 0.5, 0.06, v => { if (v.x < 0) v.y *= 0.4; }, D), T(-0.1, 2.16, 0)); tr.add(cbox(0.02, 0.12, 0.4, 0.02, null, D), { m: T(0.182, 2.17, 0), c: 0x050505 });
      // wide box arches with side intakes, louvres, mud flaps
      for (let i = 0; i < 5; i++) tr.add(skin(k, "z", [[-0.62 - i*0.09, 0.9], [-0.57 - i*0.09, 0.9], [-0.57 - i*0.09, 1.26], [-0.62 - i*0.09, 1.26]], 1, 3, 0.014), { c: 0x08090a, mir: true }); for (const [x, y] of [[0.8, 0.46], [-2.44, 0.46]]) tr.add(cbox(0.03, 0.5, 0.42, 0.01, null, 0), { m: T(x, y, 1.18, 0, 0, -0.12), c: 0xc81e17, k: "satin", mir: true });
      // two-storey wing standing on end plates
      foil(k, { x: -2.4, y: 2.2, len: 0.66, w: 2.3, kick: 0.4, th: 0.06 }, 0); foil(k, { x: -2.6, y: 1.72, len: 0.5, w: 2.2, kick: 0.4, th: 0.05 }, 3); addPaint(pa, A, plate([[-0.5, -0.9], [0.1, -0.94], [0.46, -0.1], [0.42, 0.12], [-0.5, 0.36]], 0.05, 0.016, D), T(-2.44, 2.24, 1.1), true);
      tr.add(plate([[-0.4, -0.36], [0.4, -0.42], [0.5, 0], [0.4, 0.42], [-0.4, 0.36]], 0.03, 0.01, D), { m: T(2.6, 0.38, 0, -Math.PI/2, -0.25, 0), c: 0xaab2bb, k: "alu" }); tr.add(cbox(0.16, 0.13, 0.22, 0.04, null, D), { m: T(0.78, 1.6, 1.14), ...dk, mir: true });
      tr.add(skin(k, "N", rect(-1.02, 1.02, 0.98, 1.28), 10, 2, 0.014), BLK); for (const z of [0.56, 0.84]) k.tail.add(cbox(0.05, 0.2, 0.23, 0.02, null, D), { m: T(-2.63, 1.13, z), mir: true });
      tr.add(cbox(0.14, 0.14, 2.0, 0.04, null, D), { m: T(-2.62, 0.56, 0), ...dk });
    },
    dhop(k) {         // beach buggy: open fibreglass tub, chrome hoop, bug eyes, engine out the back
      const { D, tr, pa, A } = k, dk = { c: 0x17181b }, sil = { c: 0x9aa1a8, k: "alu" }; k.bump = 0; k.noGuts = k.noTower = true; k.twW = 0.46; k.chW = 0.46;
      const d = { xF: 2.42, xR: -1.96, mid: 0.98, tl: 0.09, tt: 0.08, r: 0.16, crease: 0.04, creaseY: 1.1, capB: 0.1, w: sp([[-1.96, 0.62], [-1.3, 0.7], [-0.5, 0.92], [0.6, 0.98], [1.7, 1.2], [2.42, 0.78]]), ys: sp([[-1.96, 1.4], [-1.3, 1.52], [-0.3, 1.26], [0.6, 1.34], [1.6, 1.66], [2.0, 1.52], [2.46, 1.0]]), yc: sp([[-1.96, 1.36], [-1.2, 1.46], [0.7, 1.46], [1.6, 1.52], [2.42, 0.98]]), b: sp([[-1.96, 0.8], [-0.5, 0.6], [0.6, 0.6], [2.42, 0.76]]), arches: [{ x: 1.7, y: 0.72, rx: 0.9, ry: 0.8, fl: 0.34, fw: 0.2 }, { x: -1.4, y: 0.9, rx: 1.04, ry: 0.8, fl: 0.02, fw: 0.2 }], front: { rx: 0.42, ry: 0.16, rw: 0.32, rb: 0.05 }, rear: { rx: 0.2, ry: 0.1, rw: 0.16, rb: 0.06 }, q: f => sstep(0.4, 0.92, f), cuts: [0.52, -0.86], topZ: [0.74, 0.62], nT: [4, 6, 9], bump: (x, z) => x < 0.52 && x > -0.86 && Math.abs(z) < 0.74 ? -0.5 : 0 };
      loft(pa, tr, A, d, D); tr.add(cbox(1.34, 0.03, 1.44, 0.01, null, 0), { m: T(-0.17, 0.86, 0), ...dk }); seat(k, -0.24, 0.98, 0.36, 1.0, 0xf3ead6);
      tr.add(cbox(0.14, 0.2, 1.36, 0.05, null, D), { m: T(0.5, 1.36, 0, 0, 0, 0.3), ...dk }); tr.add(new THREE.TorusGeometry(0.18, 0.028, 8, 20).rotateY(Math.PI/2), { m: T(0.24, 1.44, 0.36, 0, 0, 0.35), c: 0x0f1012 }); tr.add(cyl([0.26, 1.44, 0.36], [0.5, 1.36, 0.36], 0.026, 8), dk);
      // screen in a chrome frame, two chrome hoops, side bars
      tr.add(cbox(0.02, 0.44, 1.4, 0.01, v => { v.x -= v.y*0.5; }, 0), { m: T(0.6, 1.68, 0), c: 0x9fc4d6, k: "glass" }); tr.add(bar(k, both([[0.72, 1.44, 0.72], [0.5, 1.9, 0.7], [0.48, 1.92, 0.6], [0.48, 1.92, 0]]), 0.03, 16), CHR);
      tr.add(bar(k, both([[-0.8, 1.1, 0.74], [-0.82, 2.0, 0.72], [-0.82, 2.18, 0.54], [-0.82, 2.2, 0]]), 0.06, 26), CHR); tr.add(bar(k, [[-0.82, 2.06, 0.64], [-1.56, 1.44, 0.6]], 0.05, 4), { ...CHR, mir: true }); tr.add(bar(k, [[0.9, 0.72, 0.98], [0.66, 0.62, 1.22], [-0.3, 0.62, 1.22], [-0.5, 0.72, 0.98]], 0.055, 12), { ...CHR, mir: true }); for (const z of [0.42]) { tr.add(cyl([-0.8, 2.32, z], [-0.64, 2.32, z], 0.12, 16), { ...dk, mir: true }); tr.add(new THREE.CircleGeometry(0.105, 16).rotateY(Math.PI/2), { m: T(-0.634, 2.32, z), c: 0xfff6e0, k: "lamp", mir: true }); }
      // bug eyes on the fenders, front hoop
      for (const z of [0.6]) { addPaint(pa, A, cyl([1.7, 1.6, z], [2.12, 1.62, z], 0.08, D ? 16 : 8, 0.17), null, true); lamp(tr, 2.13, 1.62, z, 0.15, D, 0); } tr.add(bar(k, both([[2.0, 0.72, 0.42], [2.72, 0.76, 0.42], [2.84, 1.02, 0.36], [2.82, 1.16, 0]]), 0.05, 20), CHR);
      // engine with fan, two fat upswept pipes
      tr.add(cbox(0.66, 0.36, 0.84, 0.06, null, D), { m: T(-2.2, 1.0, 0), ...sil }); for (let i = 0; i < 5; i++) tr.add(cbox(0.5, 0.3, 0.025, 0.005, null, 0), { m: T(-2.2, 1.0, 0.46 + i*0.07), c: 0x5b6168, k: "alu", mir: true }); tr.add(cyl([-2.04, 1.36, 0], [-2.42, 1.36, 0], 0.27, D ? 24 : 12), { c: ANO.dhop, k: "gloss" }); tr.add(cyl([-2.42, 1.36, 0], [-2.46, 1.36, 0], 0.2, 18), { c: 0x101114 }); for (let i = 0; i < 6; i++) tr.add(cbox(0.03, 0.36, 0.04, 0.01, null, 0), { m: T(-2.47, 1.36, 0, i*Math.PI/6), ...sil });
      tr.add(bar(k, [[-2.1, 0.9, 0.7], [-2.5, 0.84, 0.62], [-2.66, 1.1, 0.52], [-2.76, 1.76, 0.5]], 0.075, 16), { ...CHR, mir: true }); tr.add(new THREE.CircleGeometry(0.066, 14).rotateX(-Math.PI/2), { m: T(-2.76, 1.765, 0.5), c: 0x050506, mir: true }); k.tail.add(cbox(0.07, 0.15, 0.2, 0.03, null, D), { m: T(-1.98, 1.22, 0.48), mir: true });
    },
    falcon(k) {       // rally raid car: cabin far forward, huge round arches, roof scoop, lamp pod, spare wheels in the tail
      const { D, tr, pa, A } = k, dk = { c: 0x17181b }, an = { c: ANO.falcon, k: "gloss" };
      BUILD.street(k, { d: { xF: 2.62, xR: -2.5, mid: 1.35, r: 0.16, crease: 0.05, creaseY: 1.5, capB: 0.08, tl: 0.08, tt: 0.07, front: { rx: 0.34, ry: 0.16, rw: 0.26, rb: 0.05 }, rear: { rx: 0.2, ry: 0.1, rw: 0.16, rb: 0.05 }, q: f => sstep(0.4, 0.85, f), arches: [{ x: 1.72, y: 0.94, rx: 1.06, ry: 0.98, fl: 0.2, fw: 0.2 }, { x: -1.62, y: 0.94, rx: 1.06, ry: 0.98, fl: 0.22, fw: 0.2 }] },
        w: [[-2.5, 1.18], [-1.62, 1.34], [-0.6, 1.12], [0.5, 1.1], [1.72, 1.32], [2.62, 1.0]], ys: [[-2.5, 1.78], [-1.62, 2.06], [-0.5, 1.76], [0.6, 1.74], [1.7, 1.96], [2.2, 1.72], [2.62, 1.4]], yc: [[-2.5, 1.8], [-1.4, 1.96], [0.9, 1.78], [1.8, 1.62], [2.62, 1.3]], b: [[-2.5, 1.12], [-0.8, 0.72], [0.8, 0.72], [2.62, 0.98]], fl: [0.2, 0.22], tall: 1, tw: 0.5,
        P: [[1.42, 1.7], [0.56, 2.44], [-0.9, 2.48], [-2.3, 1.86]], cw: [[-2.3, 0.72], [-0.9, 0.98], [0.5, 1.0], [1.42, 0.92]], c: { base: 1.66, tum: 0.26, r: 0.12, pr: 0.2, crown: 0.05 }, win: [[1.88, 2.3, -0.34, 0.96, -0.3, 0.5], [1.9, 2.28, -1.3, -0.48, -1.0, -0.46]], pipes: [], noBack: 1, plY: 1.3 });
      // roof scoop, louvres down the back, small tail wing
      addPaint(pa, A, cbox(0.8, 0.24, 0.62, 0.07, v => { if (v.x < 0) v.y = v.y > 0 ? v.y*0.35 : v.y; }, D), T(-0.24, 2.56, 0)); tr.add(cbox(0.03, 0.15, 0.5, 0.02, null, D), { m: T(0.165, 2.58, 0), c: 0x050505 });
      for (let i = 0; i < 6; i++) tr.add(cbox(0.15, 0.035, 1.24 - i*0.06, 0.01, null, D ? 1 : 0), { m: T(-1.12 - i*0.2, 2.45 - i*0.09, 0, 0, 0, 0.12), c: 0x101114, k: "gloss" });
      if (!k.look.wing) { foil(k, { x: -2.5, y: 2.2, len: 0.46, w: 2.1, kick: 0.45, th: 0.05 }, 3); addPaint(pa, A, plate([[-0.34, -0.52], [0.26, -0.44], [0.24, 0.02], [-0.3, 0.22]], 0.045, 0.014, D), T(-2.44, 2.2, 0.98), true); } else carWing(k, null);
      // face: dark mouth, slim lamps, pod with four big lamps, skid plate
      tr.add(skin(k, "X", rect(-0.62, 0.62, 1.1, 1.3), 8, 2, 0.014), BLK); tr.add(skin(k, "X", rect(-0.56, 0.56, 1.13, 1.27), 6, 1, 0.024), { c: 0xffffff, uv: "mesh", k: "gloss" }); tr.add(skin(k, "y", [[2.5, 0.6], [2.2, 0.96], [2.06, 1.0], [2.36, 0.58]], 6, 2, 0.014), { ...BLK, mir: true }); tr.add(skin(k, "y", [[2.46, 0.63], [2.2, 0.93], [2.14, 0.94], [2.4, 0.62]], 6, 1, 0.028), { c: 0xf4f9ff, k: "lamp", mir: true });
      tr.add(cbox(0.2, 0.1, 1.5, 0.03, v => { v.x -= v.z*v.z*0.16; }, D), { m: T(2.42, 1.52, 0), ...dk }); for (const [z, x] of [[0.19, 2.56], [0.56, 2.5]]) { tr.add(cyl([x - 0.2, 1.62, z], [x, 1.62, z], 0.13, D ? 18 : 9, 0.17), { ...dk, mir: true }); tr.add(new THREE.CircleGeometry(0.15, 18).rotateY(Math.PI/2), { m: T(x + 0.006, 1.62, z), c: 0xfff0b8, k: "lamp", mir: true }); }
      tr.add(plate([[-0.5, -0.5], [0.42, -0.6], [0.56, 0], [0.42, 0.6], [-0.5, 0.5]], 0.035, 0.01, D), { m: T(2.4, 0.86, 0, -Math.PI/2, -0.42, 0), c: 0xaab2bb, k: "alu" }); for (const z of [0.5]) tr.add(new THREE.TorusGeometry(0.09, 0.03, 6, 14), { m: T(2.66, 1.0, z), ...an, mir: true });
      // doors: air intake behind them, sills, tall mirrors, mud flaps
      tr.add(skin(k, "z", [[-0.98, 1.1], [-0.62, 1.04], [-0.56, 1.5], [-0.92, 1.62]], 4, 4, 0.014), { c: 0x08090a, k: "gloss", mir: true }); for (let i = 0; i < 3; i++) flat(k, cbox(0.32, 0.03, 0.05, 0.008, null, 0), 1, T(-0.78, 1.2 + i*0.13, 1.17, 0, 0, 0.1), true); tr.add(cbox(1.5, 0.12, 0.2, 0.04, null, D), { m: T(0.04, 0.76, 1.12), ...dk, mir: true });
      for (const [x, y] of [[0.66, 0.74], [-2.66, 0.86]]) tr.add(cbox(0.03, 0.6, 0.54, 0.01, null, 0), { m: T(x, y, 1.28, 0, 0, -0.14), c: 0x1a1b1e, k: "rubber", mir: true });
      // tail: open frame with two spare wheels, side lamps, twin pipes
      tr.add(cbox(0.1, 0.62, 1.7, 0.05, null, D), { m: T(-2.5, 1.36, 0), c: 0x0c0d0f }); for (const z of [0.44]) spare(k, T(-2.62, 1.42, z, 0, -Math.PI/2, 0, 0.44)); spare(k, T(-2.62, 1.42, -0.44, 0, -Math.PI/2, 0, 0.44)); tr.add(bar(k, both([[-2.3, 0.96, 0.92], [-2.72, 0.98, 0.9], [-2.8, 1.06, 0.7], [-2.8, 1.06, 0]]), 0.05, 18), an);
      for (const y of [1.5, 1.68]) k.tail.add(cbox(0.06, 0.1, 0.2, 0.03, null, D), { m: T(-2.52, y, 1.04), mir: true }); for (const z of [0.14]) { tr.add(cyl([-2.84, 0.9, z], [-2.3, 0.94, z], 0.085, D ? 16 : 8, 0.085, true), { ...CHR, mir: true }); tr.add(new THREE.CircleGeometry(0.075, 14).rotateY(-Math.PI/2), { m: T(-2.76, 0.905, z), c: 0x040404, mir: true }); }
    },
    ridge(k) {        // boxy off-roader: flat glass, roof rack, snorkel, ladder, spare wheel on the back door
      const { D, tr, pa, A } = k, dk = { c: 0x17181b }, an = { c: ANO.ridge, k: "gloss" };
      BUILD.street(k, { d: { xF: 2.5, xR: -2.5, mid: 1.5, r: 0.08, crease: 0.03, creaseY: 1.7, capB: 0.05, tl: 0.05, tt: 0.05, front: { rx: 0.06, ry: 0.05, rw: 0.05, rb: 0.02 }, rear: { rx: 0.05, ry: 0.04, rw: 0.04, rb: 0.03 }, q: f => sstep(0.6, 0.95, f), arches: [{ x: 1.66, y: 1.04, rx: 0.98, ry: 0.96, fl: 0.02, fw: 0.14 }, { x: -1.6, y: 1.04, rx: 0.98, ry: 0.96, fl: 0.02, fw: 0.14 }] },
        w: [[-2.5, 1.16], [0, 1.18], [2.5, 1.12]], ys: [[-2.5, 2.06], [0.9, 2.04], [2.5, 1.96]], yc: [[-2.5, 2.06], [0.9, 2.08], [2.5, 1.99]], b: [[-2.5, 1.12], [0, 0.98], [2.5, 1.08]], fl: [0.02, 0.02], tall: 1, tw: 0.5,
        P: [[0.98, 2.04], [0.68, 2.86], [-2.28, 2.9], [-2.46, 2.04]], cw: [[-2.46, 1.06], [0, 1.08], [0.98, 1.06]], c: { base: 1.98, tum: 0.1, r: 0.09, pr: 0.05, crown: 0.03 }, win: [[2.18, 2.7, 0.02, 0.76, 0.02, 0.62], [2.18, 2.7, -1.0, -0.12, -1.0, -0.12], [2.18, 2.7, -2.24, -1.14, -2.16, -1.14]], pipes: [], plY: 1.2 });
      // black square arches over the wheels and steps between them
      for (const x of [1.66, -1.6]) { const o = [], n = D ? 16 : 7; for (const [q, m] of [[1.13, 1], [1.05, -1]]) for (let i = 0; i <= n; i++) { const a = 0.24 + (m > 0 ? i : n - i)/n*(Math.PI - 0.48); o.push([Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)), 0.86)*q, 0.98 + Math.pow(Math.sin(a), 0.86)*q]); } tr.add(plate(o, 0.34, 0.02, D), { m: T(x, 0, 1.32), ...dk, mir: true }); }
      tr.add(cbox(1.1, 0.09, 0.3, 0.03, null, D), { m: T(0.03, 0.9, 1.26), ...dk, mir: true }); tr.add(cyl([0.56, 0.86, 1.42], [-0.5, 0.86, 1.42], 0.045, 10), { ...CHR, mir: true });
      // face: black panel, round lamps, five slots; steel bumper with winch and lamps
      tr.add(skin(k, "X", rect(-0.98, 0.98, 1.44, 1.86), 8, 2, 0.014), BLK); const gx = noseX(k, 0, 1.64); for (const z of [0.74]) lamp(tr, gx + 0.04, 1.65, z, 0.17, D); for (let i = -2; i <= 2; i++) tr.add(cbox(0.03, 0.27, 0.08, 0.02, null, D), { m: T(gx + 0.03, 1.65, i*0.17), c: 0xdfe3e8, k: "bright" });
      tr.add(cbox(0.3, 0.24, 2.3, 0.06, v => { v.x -= Math.abs(v.z) > 0.8 ? 0.12 : 0; }, D), { m: T(2.7, 1.2, 0), ...dk }); tr.add(cyl([2.86, 1.22, -0.26], [2.86, 1.22, 0.26], 0.1, D ? 14 : 7), { c: 0x9aa1a8, k: "alu" }); for (const z of [0.6]) tr.add(new THREE.TorusGeometry(0.08, 0.028, 6, 14).rotateY(Math.PI/2), { m: T(2.88, 1.14, z), c: 0xe0221b, k: "gloss", mir: true });
      tr.add(bar(k, both([[2.8, 1.3, 0.5], [2.86, 1.7, 0.48], [2.84, 1.76, 0.4], [2.84, 1.76, 0]]), 0.045, 18), dk); for (const z of [0.24]) { tr.add(cyl([2.78, 1.9, z], [2.94, 1.9, z], 0.13, D ? 18 : 9), { ...dk, mir: true }); tr.add(new THREE.CircleGeometry(0.112, 16).rotateY(Math.PI/2), { m: T(2.946, 1.9, z), c: 0xfff0b8, k: "lamp", mir: true }); }
      // snorkel, hood latches, side ladder, door hinges
      tr.add(bar(k, [[1.5, 1.86, 1.2], [1.12, 1.96, 1.2], [0.88, 2.4, 1.16], [0.7, 2.94, 1.1]], 0.06, 14), dk); tr.add(cbox(0.2, 0.2, 0.16, 0.04, null, D), { m: T(0.74, 3.04, 1.1), ...dk }); for (let i = 0; i < 2; i++) for (const y of [1.56, 1.88]) tr.add(cbox(0.1, 0.05, 0.05, 0.01, null, 0), { m: T(0.78 - i*0.86, y, 1.2), ...dk, mir: true });
      for (const x of [-1.36, -1.72]) tr.add(cyl([x, 2.04, 1.2], [x, 2.98, 1.02], 0.026, 6), { ...dk, m: T(0, 0, 0, 0, 0, 0) }); for (let i = 0; i < 4; i++) tr.add(cyl([-1.36, 2.18 + i*0.21, 1.175 - i*0.04], [-1.72, 2.18 + i*0.21, 1.175 - i*0.04], 0.022, 6), dk);
      // roof rack with boxes and a light bar
      tr.add(bar(k, [[0.42, 3.0, 0], [0.42, 3.02, 0.86], [0.3, 3.03, 0.96], [-2.0, 3.05, 0.96], [-2.14, 3.05, 0.86], [-2.14, 3.05, 0]], 0.035, 30), { ...dk, mir: true }); for (let i = 0; i < 6; i++) tr.add(cbox(0.05, 0.03, 1.88, 0.01, null, 0), { m: T(0.2 - i*0.44, 3.0, 0), ...dk }); for (const x of [0.2, -0.9, -1.96]) tr.add(cyl([x, 2.84, 0.9], [x, 3.03, 0.94], 0.03, 6), { ...dk, mir: true });
      flat(k, cbox(0.86, 0.26, 0.7, 0.06, null, D), 1, T(-0.5, 3.16, 0.4)); flat(k, cbox(0.7, 0.2, 0.62, 0.06, null, D), 2, T(-0.52, 3.13, -0.42)); for (const z of [0.0, 0.22]) { tr.add(cbox(0.36, 0.42, 0.16, 0.05, null, D), { m: T(-1.66, 3.24, z + 0.3), c: 0xc81e17, k: "satin" }); }
      tr.add(cbox(0.12, 0.14, 1.6, 0.03, null, D), { m: T(0.5, 3.1, 0), ...dk }); for (let i = 0; i < 10; i++) tr.add(cbox(0.03, 0.09, 0.12, 0.01, null, 0), { m: T(0.57, 3.1, -0.63 + i*0.14), c: 0xf4f9ff, k: "lamp" });
      // back door: spare wheel, lamps, bumper
      spare(k, T(-2.7, 1.96, 0, 0, -Math.PI/2, 0, 0.72)); tr.add(cbox(0.24, 0.22, 2.24, 0.05, null, D), { m: T(-2.62, 1.12, 0), ...dk }); for (const y of [1.56, 1.8]) k.tail.add(cbox(0.06, 0.18, 0.15, 0.03, null, D), { m: T(-2.52, y, 1.0), mir: true }); for (const z of [0.84]) tr.add(new THREE.TorusGeometry(0.08, 0.028, 6, 14).rotateY(Math.PI/2), { m: T(-2.76, 1.08, z), c: 0xe0221b, k: "gloss", mir: true }); if (k.look.wing) carWing(k, null);
    },
    outlaw(k) {       // lifted fastback muscle car: scoop through the hood, bull bar, side pipes, cut tail with a cage
      const { D, tr, pa, A } = k, dk = { c: 0x17181b }, an = { c: ANO.outlaw, k: "gloss" };
      BUILD.street(k, { d: { xF: 2.78, xR: -2.5, mid: 1.55, r: 0.11, crease: 0.05, creaseY: 1.78, capB: 0.05, tl: 0.07, tt: 0.05, front: { rx: 0.1, ry: 0.06, rw: 0.08, rb: 0.03 }, rear: { rx: 0.09, ry: 0.05, rw: 0.08, rb: 0.03 }, q: f => sstep(0.5, 0.92, f), arches: [{ x: 1.68, y: 1.08, rx: 1.02, ry: 0.9, fl: 0.14, fw: 0.2 }, { x: -1.6, y: 1.14, rx: 1.08, ry: 0.92, fl: 0.18, fw: 0.2 }], bump: (x, z) => 0.05*sstep(0.6, 0.48, Math.abs(z))*sstep(0.8, 1.0, x)*sstep(2.7, 2.34, x) },
        w: [[-2.5, 1.1], [-1.5, 1.24], [-0.5, 1.12], [0.5, 1.1], [1.7, 1.18], [2.78, 1.04]], ys: [[-2.5, 2.04], [-1.55, 2.24], [-0.4, 2.0], [0.6, 1.98], [1.7, 2.06], [2.78, 1.86]], yc: [[-2.5, 2.06], [-1.4, 2.18], [0.6, 2.02], [1.7, 2.04], [2.78, 1.88]], b: [[-2.5, 1.34], [-0.5, 1.0], [0.6, 0.98], [2.78, 1.2]], fl: [0.14, 0.18], tall: 1, tw: 0.5,
        P: [[0.6, 2.0], [-0.12, 2.58], [-0.95, 2.62], [-2.24, 2.12]], cw: [[-2.24, 0.92], [-1, 0.98], [0, 1.0], [0.6, 0.94]], c: { base: 1.98, tum: 0.32, r: 0.1, pr: 0.2, crown: 0.045 }, win: [[2.12, 2.46, -0.5, 0.42, -0.48, 0.04], [2.14, 2.44, -1.26, -0.64, -0.98, -0.62]], pipes: [], plY: 1.56 });
      // hood scoop with a dark mouth, hood pins, louvres on the back glass
      addPaint(pa, A, cbox(1.0, 0.28, 0.68, 0.08, v => { if (v.x < 0.1 && v.y > 0) v.y *= lerp(0.15, 1, sstep(-0.5, 0.1, v.x)); if (v.y > 0) v.z *= 0.82; }, D), T(1.42, 2.2, 0)); tr.add(cbox(0.03, 0.14, 0.48, 0.01, null, 0), { m: T(1.915, 2.22, 0), c: 0x060607 }); for (const z of [0.6]) tr.add(cyl([2.3, 1.94, z], [2.3, 1.99, z], 0.035, 8), { ...CHR, mir: true }); for (let i = 0; i < 5; i++) tr.add(cbox(0.17, 0.025, 1.24, 0.008, null, D ? 1 : 0), { m: T(-1.24 - i*0.16, 2.6 - i*0.062, 0, 0, 0, 0.12), c: 0x101114, k: "gloss" });
      // face: one dark mouth, four round lamps, bull bar with two spot lamps, skid plate
      tr.add(skin(k, "X", rect(-0.94, 0.94, 1.42, 1.76), 10, 2, 0.012), BLK); tr.add(skin(k, "X", rect(-0.42, 0.42, 1.46, 1.72), 4, 1, 0.022), { c: 0xffffff, uv: "mesh", k: "gloss" }); for (const z of [0.56, 0.8]) lamp(tr, noseX(k, z, 1.59) + 0.02, 1.59, z, 0.11, D, 0.05);
      tr.add(bar(k, both([[2.4, 1.16, 0.62], [2.98, 1.2, 0.62], [3.06, 1.34, 0.6], [3.02, 1.8, 0.46], [3.0, 1.84, 0.36], [3.0, 1.84, 0]]), 0.055, 26), an); tr.add(bar(k, both([[2.98, 1.2, 0.6], [3.02, 1.18, 0]]), 0.05, 6), an); for (const z of [0.24]) { tr.add(cyl([2.98, 1.4, z], [3.14, 1.4, z], 0.16, D ? 20 : 10), { ...dk, mir: true }); tr.add(new THREE.CircleGeometry(0.14, 18).rotateY(Math.PI/2), { m: T(3.146, 1.4, z), c: 0xfff0b8, k: "lamp", mir: true }); }
      tr.add(plate([[-0.44, -0.44], [0.4, -0.54], [0.52, 0], [0.4, 0.54], [-0.44, 0.44]], 0.035, 0.01, D), { m: T(2.52, 1.0, 0, -Math.PI/2, -0.36, 0), c: 0xaab2bb, k: "alu" });
      // side pipes, rock bars, roof lamps
      tr.add(cyl([0.62, 1.0, 1.16], [-0.5, 1.0, 1.2], 0.08, D ? 14 : 7), { ...CHR, mir: true }); tr.add(cyl([-0.48, 1.0, 1.2], [-0.66, 1.0, 1.4], 0.08, D ? 14 : 7, 0.1, true), { ...CHR, mir: true }); tr.add(cyl([0.34, 1.0, 1.17], [-0.24, 1.0, 1.19], 0.105, D ? 14 : 7), { c: 0x3a3d42, k: "steel", mir: true });
      tr.add(cbox(0.13, 0.13, 1.3, 0.03, null, D), { m: T(-0.14, 2.74, 0), ...dk }); for (let i = 0; i < 8; i++) tr.add(cbox(0.03, 0.085, 0.12, 0.01, null, 0), { m: T(-0.065, 2.74, -0.525 + i*0.15), c: 0xf4f9ff, k: "lamp" });
      // cut tail: cage, spare wheel, lamps, ducktail
      tr.add(skin(k, "N", rect(-0.96, 0.96, 1.6, 1.9), 8, 2, 0.012), BLK); for (const z of [0.36, 0.58, 0.8]) k.tail.add(skin(k, "N", rect(z - 0.09, z + 0.09, 1.65, 1.85), 1, 1, 0.026), { mir: true }); tr.add(bar(k, both([[-2.2, 1.22, 0.76], [-2.76, 1.26, 0.74], [-2.84, 1.4, 0.6], [-2.84, 1.42, 0]]), 0.055, 18), an); if (!k.look.wing) addPaint(pa, A, cbox(0.46, 0.2, 2.08, 0.05, v => { v.y = v.y > 0 ? 0.02 + 0.18*sstep(0.18, -0.23, v.x) : v.y; }, D), T(-2.34, 2.1, 0)); else carWing(k, null);
      for (const [x, y] of [[-2.62, 1.0]]) tr.add(cbox(0.03, 0.5, 0.54, 0.01, null, 0), { m: T(x, y, 1.24, 0, 0, -0.12), c: 0x1a1b1e, k: "rubber", mir: true });
    },
    safari911(k) {     // Safari 911 Turbo: Lifted heritage Porsche 911 Dakar Safari Rally coupe — round 911 lamps, quad hood rally pods, roof rack with spare tire + LED bar, ducktail & mudflaps
      const { D, tr, pa, A } = k, dk = { c: 0x181a1f, k: "satin" }, LM = { c: 0xfff0b8, k: "lamp" };
      BUILD.street(k, { d: { xF: 2.86, xR: -2.54, mid: 1.44, r: 0.14, crease: 0.02, creaseY: 1.66, capB: 0.08, tl: 0.07, tt: 0.06, front: { rx: 0.28, ry: 0.1, rw: 0.22, rb: 0.04 }, rear: { rx: 0.14, ry: 0.06, rw: 0.12, rb: 0.04 }, q: f => sstep(0.36, 0.84, f), arches: [{ x: 1.68, y: 0.98, rx: 0.98, ry: 0.88, fl: 0.16, fw: 0.2 }, { x: -1.54, y: 1.0, rx: 1.0, ry: 0.9, fl: 0.18, fw: 0.2 }] },
        w: [[-2.54, 1.18], [-1.54, 1.3], [-0.4, 1.16], [0.55, 1.14], [1.68, 1.26], [2.86, 0.98]], ys: [[-2.54, 1.88], [-1.5, 1.98], [-0.4, 1.84], [0.6, 1.82], [1.68, 1.88], [2.86, 1.38]], yc: [[-2.54, 1.88], [-1.4, 1.94], [0.5, 1.82], [1.68, 1.72], [2.86, 1.34]], b: [[-2.54, 1.22], [-0.4, 0.94], [0.6, 0.94], [2.86, 1.12]], fl: [0.16, 0.18], tall: 1, tw: 0.48,
        P: [[0.84, 1.84], [0.12, 2.52], [-0.72, 2.52], [-2.24, 1.9]], cw: [[-2.24, 0.86], [-0.72, 0.98], [0.12, 0.98], [0.84, 0.92]], c: { base: 1.82, tum: 0.26, r: 0.12, pr: 0.22, crown: 0.06 }, win: [[1.98, 2.38, -0.78, 0.56, -0.58, 0.18]], pipes: [], plY: 1.44 });
      // classic 911 round headlights + QUAD HOOD RALLY POD LIGHTS + front bash skidplate + red recovery tow hooks!
      roundLamp(k, 2.32, 1.62, 0.84, 0.185, 0.56, 0.22, { tall: 1.15 });
      for (const z of [0.16, 0.44]) { tr.add(cyl([2.14, 1.72, z], [2.36, 1.72, z], 0.125, D ? 16 : 8), { ...dk, mir: true }); tr.add(new THREE.CircleGeometry(0.108, 14).rotateY(Math.PI/2), { m: T(2.366, 1.72, z), ...LM, mir: true }); }
      tr.add(plate([[-0.48, -0.44], [0.4, -0.54], [0.52, 0], [0.4, 0.54], [-0.48, 0.44]], 0.036, 0.01, D), { m: T(2.58, 0.96, 0, -Math.PI/2, -0.44, 0), c: 0xb4bcc6, k: "alu" });
      for (const z of [0.56]) tr.add(new THREE.TorusGeometry(0.068, 0.024, 6, 14).rotateY(Math.PI/2), { m: T(2.86, 1.16, z), c: 0xe01e2b, k: "gloss", mir: true });
      // roof cargo basket rack + roof LED lightbar + mounted spare knobby tire!
      tr.add(bar(k, [[0.18, 2.66, 0], [0.18, 2.66, 0.72], [0.06, 2.66, 0.78], [-1.04, 2.66, 0.78], [-1.14, 2.66, 0.72], [-1.14, 2.66, 0]], 0.032, 22), { ...dk, mir: true });
      for (const x of [0.02, -0.96]) tr.add(cyl([x, 2.50, 0.72], [x, 2.66, 0.74], 0.028, 6), { ...dk, mir: true });
      tr.add(cbox(0.12, 0.1, 1.32, 0.02, null, D), { m: T(0.24, 2.68, 0), ...dk }); for (let i = 0; i < 8; i++) tr.add(cbox(0.028, 0.07, 0.11, 0.01, null, 0), { m: T(0.305, 2.68, -0.49 + i*0.14), c: 0xf4f9ff, k: "lamp" });
      spare(k, T(-0.56, 2.74, 0, -Math.PI/2, 0, 0, 0.64));
      // heritage ducktail spoiler + mudflaps + full-width 911 rear light bar
      if (!k.look.wing) addPaint(pa, A, cbox(0.42, 0.24, 2.16, 0.04, v => { if (v.x > 0) v.y *= 0.25; }, D), T(-2.36, 1.98, 0));
      else carWing(k, null);
      for (const [x, y] of [[-2.42, 0.96]]) tr.add(cbox(0.03, 0.44, 0.48, 0.01, null, 0), { m: T(x, y, 1.18, 0, 0, -0.1), c: 0x15171b, k: "rubber", mir: true });
      tr.add(skin(k, "N", rect(-1.02, 1.02, 1.52, 1.78), 10, 2, 0.014), BLK); k.tail.add(skin(k, "N", rect(-0.98, 0.98, 1.62, 1.72), 10, 1, 0.028));
    },
    g63(k) {           // G63 6x6 Raid: Towering matte-black & bronze-gold 6-wheel armored desert SUV — stretched long pickup bed, rear dual axles pushed back, heavy bull bar with amber LEDs, raised snorkel, roof expedition rack + LED bar & 6 real spinning knobby wheels!
      const { D, tr, pa, A } = k, dk = { c: 0x15171b, k: "satin" }, bz = { c: 0xb88944, k: "ano" }, AMB = { c: 0xff9b1a, k: "lamp" }, LM = { c: 0xf4f9ff, k: "lamp" };
      BUILD.street(k, { d: { xF: 2.94, xR: -4.16, mid: 1.56, r: 0.07, crease: 0.05, creaseY: 1.84, capB: 0.06, tl: 0.08, tt: 0.06, front: { rx: 0.08, ry: 0.05, rw: 0.08, rb: 0.04 }, rear: { rx: 0.06, ry: 0.05, rw: 0.06, rb: 0.04 }, q: f => sstep(0.5, 0.9, f), arches: [{ x: 1.92, y: 1.02, rx: 1.02, ry: 0.94, fl: 0.22, fw: 0.22 }, { x: -1.48, y: 1.02, rx: 0.98, ry: 0.94, fl: 0.22, fw: 0.22 }, { x: -3.34, y: 1.02, rx: 0.98, ry: 0.94, fl: 0.22, fw: 0.22 }] },
        w: [[-4.16, 1.18], [-3.34, 1.24], [-1.48, 1.24], [0.5, 1.16], [1.92, 1.24], [2.94, 1.12]], ys: [[-4.16, 1.96], [-1.04, 2.02], [0.95, 2.04], [2.94, 1.96]], yc: [[-4.16, 1.94], [-1.04, 2.02], [0.95, 2.06], [2.94, 1.98]], b: [[-4.16, 1.26], [-0.5, 1.06], [0.85, 1.06], [2.94, 1.22]], fl: [0.22, 0.22], tall: 1, tw: 0.52,
        P: [[1.14, 2.04], [0.76, 2.94], [-0.88, 2.96], [-1.04, 2.02]], cw: [[-1.04, 1.04], [-0.88, 1.06], [0.76, 1.06], [1.14, 1.02]], c: { base: 2.0, tum: 0.14, r: 0.06, pr: 0.06, crown: 0.03 }, win: [[2.18, 2.78, 0.08, 0.84, 0.08, 0.64], [2.18, 2.78, -0.78, -0.06, -0.78, -0.06]], pipes: [], plY: 1.5 });
      // iconic boxy G-Class grille, round halo headlights, heavy matte-black bull bar with amber fog LEDs & aluminum bash plate
      tr.add(skin(k, "X", rect(-0.98, 0.98, 1.44, 1.88), 10, 3, 0.014), BLK); tr.add(skin(k, "X", rect(-0.54, 0.54, 1.5, 1.84), 6, 2, 0.024), { c: 0xffffff, uv: "mesh", k: "gloss" });
      for (const y of [1.58, 1.68, 1.78]) tr.add(cbox(0.03, 0.025, 1.04, 0.005, null, 0), { m: T(2.97, y, 0), ...bz });
      for (const z of [0.76]) lamp(tr, 2.97, 1.68, z, 0.145, D, 0.02);
      tr.add(cbox(0.32, 0.24, 2.3, 0.05, null, D), { m: T(3.02, 1.28, 0), ...dk });
      for (const z of [0.68, 0.84]) tr.add(cbox(0.04, 0.11, 0.12, 0.01, null, 0), { m: T(3.19, 1.28, z), ...AMB, mir: true });
      tr.add(bar(k, both([[3.06, 1.32, 0.62], [3.16, 1.88, 0.56], [3.16, 1.92, 0.42], [3.16, 1.92, 0]]), 0.048, 18), dk);
      tr.add(plate([[-0.5, -0.46], [0.42, -0.56], [0.54, 0], [0.42, 0.56], [-0.5, 0.46]], 0.038, 0.01, D), { m: T(2.76, 1.06, 0, -Math.PI/2, -0.42, 0), c: 0xaab2bc, k: "alu" });
      // raised A-pillar snorkel + roof expedition cargo rack + full-width white roof LED light bar + stretched long-bed roll-hoop & bed rails!
      tr.add(bar(k, [[1.62, 1.96, 1.18], [1.22, 2.04, 1.2], [0.96, 2.52, 1.14], [0.78, 2.98, 1.08]], 0.06, 14), dk); tr.add(cbox(0.2, 0.18, 0.16, 0.04, null, D), { m: T(0.84, 3.06, 1.08), ...dk });
      tr.add(bar(k, [[0.64, 3.06, 0], [0.64, 3.08, 0.92], [0.52, 3.08, 0.98], [-0.84, 3.08, 0.98], [-0.94, 3.08, 0.9], [-0.94, 3.08, 0]], 0.036, 24), { ...dk, mir: true });
      for (const x of [0.44, -0.2, -0.8]) tr.add(cyl([x, 2.94, 0.94], [x, 3.08, 0.96], 0.03, 6), { ...dk, mir: true });
      tr.add(cbox(0.14, 0.13, 1.78, 0.03, null, D), { m: T(0.76, 3.08, 0), ...dk }); for (let i = 0; i < 12; i++) tr.add(cbox(0.03, 0.085, 0.115, 0.01, null, 0), { m: T(0.84, 3.08, -0.77 + i*0.14), ...LM });
      tr.add(bar(k, [[-1.04, 2.94, 0.96], [-1.24, 2.9, 0.98], [-3.86, 2.02, 1.06]], 0.052, 14), { ...dk, mir: true });
      tr.add(cyl([-1.24, 2.9, -0.98], [-1.24, 2.9, 0.98], 0.048, 10), dk);
      tr.add(cbox(2.74, 0.06, 1.74, 0.02, null, D), { m: T(-2.6, 1.98, 0), ...dk });
      tr.add(cyl([-1.26, 2.1, 1.08], [-3.92, 2.08, 1.08], 0.036, 8), { ...bz, mir: true });
      tr.add(cbox(0.24, 0.2, 2.26, 0.04, null, D), { m: T(-4.2, 1.28, 0), ...dk });
      for (const y of [1.56, 1.8]) k.tail.add(cbox(0.06, 0.18, 0.16, 0.02, null, D), { m: T(-4.16, y, 0.98), mir: true });
      if (k.look.wing) carWing(k, null);
    },
    broncor(k) {       // Bronco R Desert: Widebody pearl-white, crimson-red & carbon-black Baja 1000 full-cab SUV — long full-length boxy cab, glowing round halo LED headlights, roof LED light bar, high-cut fenders exposing coil-overs & mudflaps!
      const { D, tr, pa, A } = k, dk = { c: 0x16181d, k: "satin" }, rd = { c: 0xd81e28, k: "gloss" }, LM = { c: 0xf4f9ff, k: "lamp" };
      BUILD.street(k, { d: { xF: 2.74, xR: -2.66, mid: 1.54, r: 0.08, crease: 0.05, creaseY: 1.82, capB: 0.06, tl: 0.08, tt: 0.06, front: { rx: 0.08, ry: 0.05, rw: 0.08, rb: 0.04 }, rear: { rx: 0.07, ry: 0.05, rw: 0.07, rb: 0.04 }, q: f => sstep(0.48, 0.88, f), arches: [{ x: 1.74, y: 1.04, rx: 1.14, ry: 1.06, fl: 0.24, fw: 0.22 }, { x: -1.62, y: 1.06, rx: 1.14, ry: 1.08, fl: 0.24, fw: 0.22 }] },
        w: [[-2.66, 1.16], [-1.62, 1.32], [0.1, 1.2], [1.74, 1.32], [2.74, 1.14]], ys: [[-2.66, 1.94], [-1.1, 2.02], [0.95, 2.02], [2.74, 1.92]], yc: [[-2.66, 1.9], [-1.1, 2.02], [0.95, 2.06], [2.74, 1.96]], b: [[-2.66, 1.32], [-0.4, 1.08], [0.9, 1.08], [2.74, 1.32]], fl: [0.24, 0.22], tall: 1, tw: 0.56,
        P: [[1.1, 2.04], [0.68, 2.86], [-2.34, 2.88], [-2.52, 2.02]], cw: [[-2.52, 1.04], [-2.34, 1.06], [0.68, 1.06], [1.1, 1.02]], c: { base: 2.0, tum: 0.14, r: 0.06, pr: 0.06, crown: 0.04 }, win: [[2.18, 2.74, -0.52, 0.64, -0.52, 0.44], [2.18, 2.74, -2.2, -0.7, -2.1, -0.7]], pipes: [], plY: 1.46 });
      // iconic Bronco R flat black grille with glowing white round halo LED headlights + LED crossbar, tubular Baja pre-runner bumper & aluminum skid plate
      tr.add(skin(k, "X", rect(-1.02, 1.02, 1.44, 1.86), 10, 3, 0.014), BLK); tr.add(skin(k, "X", rect(-0.56, 0.56, 1.5, 1.8), 6, 2, 0.024), { c: 0xffffff, uv: "mesh", k: "gloss" });
      for (const z of [0.76]) {
        const ring = new THREE.TorusGeometry(0.145, 0.028, 8, 20); ring.rotateY(Math.PI/2);
        tr.add(ring, { m: T(2.77, 1.66, z), ...LM, mir: true });
        tr.add(cbox(0.03, 0.04, 0.24, 0.01, null, 0), { m: T(2.77, 1.66, z - 0.18), ...LM, mir: true });
      }
      tr.add(bar(k, both([[2.76, 1.32, 0.88], [2.92, 1.42, 0.62], [2.96, 1.52, 0.34], [2.96, 1.52, 0]]), 0.046, 18), dk);
      tr.add(plate([[-0.56, -0.44], [0.46, -0.56], [0.58, 0], [0.46, 0.56], [-0.56, 0.44]], 0.04, 0.01, D), { m: T(2.6, 1.08, 0, -Math.PI/2, -0.46, 0), c: 0xb2bac4, k: "alu" });
      for (const z of [0.36]) tr.add(cbox(0.12, 0.06, 0.07, 0.01, null, 0), { m: T(2.9, 1.3, z), ...rd, mir: true });
      // roof LED light bar + roof scoop + vertical tailgate-mounted spare tire + mudflaps & taillights
      tr.add(cbox(0.14, 0.13, 1.72, 0.03, null, D), { m: T(0.72, 2.95, 0), ...dk }); for (let i = 0; i < 10; i++) tr.add(cbox(0.03, 0.085, 0.12, 0.01, null, 0), { m: T(0.8, 2.95, -0.68 + i*0.15), ...LM });
      tr.add(cbox(0.46, 0.14, 0.44, 0.04, null, D), { m: T(-0.22, 2.93, 0), ...rd });
      tr.add(cbox(0.24, 0.24, 0.24, 0.03, null, D), { m: T(-2.68, 2.06, 0), ...dk });
      spare(k, T(-2.96, 2.06, 0, 0, -Math.PI/2, 0, 0.82));
      tr.add(cbox(0.03, 0.48, 0.52, 0.01, null, 0), { m: T(-2.54, 1.02, 1.24, 0, 0, -0.1), c: 0x15171b, k: "rubber", mir: true });
      for (const y of [1.54, 1.78]) k.tail.add(cbox(0.06, 0.18, 0.16, 0.02, null, D), { m: T(-2.66, y, 0.96), mir: true });
      if (k.look.wing) carWing(k, null);
    },
    rubicon(k) {       // Rubicon 392 Trail: Clean lifted toxic-lime & matte-black Jeep Wrangler Rubicon 392 — unbroken front & rear sculpted fender flares, properly raked framed glass windshield, sunken open cabin strictly between the wheel arches, grounded seats, full roll cage, 7-slot grille, round halo LEDs, winch bumper & clean upright tailgate spare!
      const { D, tr, pa, A } = k, dk = { c: 0x15171b, k: "satin" }, lm = { c: 0x66db22, k: "gloss" }, rd = { c: 0xd81e28, k: "gloss" }, st = { c: 0x8a929c, k: "steel" }, gl = { c: 0x141b24, k: "glass" }, LM = { c: 0xf4f9ff, k: "lamp" }, AMB = { c: 0xffa61a, k: "lamp" };
      BUILD.street(k, { d: { xF: 2.68, xR: -2.68, mid: 1.46, r: 0.06, crease: 0.03, creaseY: 1.82, capB: 0.05, tl: 0.06, tt: 0.05, front: { rx: 0.06, ry: 0.04, rw: 0.06, rb: 0.04 }, rear: { rx: 0.05, ry: 0.04, rw: 0.05, rb: 0.04 }, q: f => sstep(0.45, 0.88, f), arches: [{ x: 1.76, y: 1.04, rx: 1.08, ry: 1.02, fl: 0.26, fw: 0.24 }, { x: -1.78, y: 1.04, rx: 1.08, ry: 1.02, fl: 0.26, fw: 0.24 }], bump: (x, z) => x < -0.54 && x > -1.76 && Math.abs(z) < 0.82 ? -0.62 : 0 },
        w: [[-2.68, 1.06], [-1.78, 1.08], [0.95, 1.06], [1.22, 0.94], [2.68, 0.88]], ys: [[-2.68, 1.94], [-0.66, 1.94], [-0.52, 1.28], [0.74, 1.28], [0.94, 1.96], [2.68, 1.9]], yc: [[-2.68, 1.9], [-0.66, 1.9], [-0.52, 1.24], [0.74, 1.24], [0.94, 2.0], [2.68, 1.92]], b: [[-2.68, 1.28], [-0.7, 1.04], [0.9, 1.04], [2.68, 1.28]], fl: [0.26, 0.26], tall: 1, tw: 0.48,
        P: [], cw: [], c: null, win: [], pipes: [], plY: 1.44 });
      // properly raked (+0.40 rad backward!) painted Jeep windshield frame (takes all Paint Jobs & Colors!) with flush dark glass inside + A-pillar mirrors!
      addPaint(pa, A, cyl([0.96, 1.96, -0.96], [0.96, 1.96, 0.96], 0.055, 8));
      addPaint(pa, A, cyl([0.96, 1.96, 0.96], [0.58, 2.86, 0.94], 0.058, 8), null, true);
      addPaint(pa, A, cyl([0.58, 2.86, -0.96], [0.58, 2.86, 0.96], 0.058, 8));
      tr.add(cbox(0.03, 0.86, 1.8, 0.01, null, 0), { m: T(0.77, 2.41, 0, 0, 0, 0.4), ...gl });
      tr.add(cbox(0.08, 0.17, 0.24, 0.02, null, D), { m: T(0.84, 2.18, 1.16), ...dk, mir: true });
      // iconic Jeep matte-black 7-slot grille + large glowing white round halo LED headlights + painted 392 hood scoop + hood latches
      tr.add(cbox(0.04, 0.48, 1.56, 0.02, null, D), { m: T(2.68, 1.66, 0), ...dk });
      for (let i = -3; i <= 3; i++) tr.add(cbox(0.03, 0.36, 0.082, 0.01, null, 0), { m: T(2.705, 1.66, i*0.132), c: 0x07080a, k: "satin" });
      for (const z of [0.64]) {
        const ring = new THREE.TorusGeometry(0.155, 0.032, 8, 22); ring.rotateY(Math.PI/2);
        tr.add(ring, { m: T(2.715, 1.66, z), ...LM, mir: true });
        tr.add(new THREE.CircleGeometry(0.125, 16).rotateY(Math.PI/2), { m: T(2.71, 1.66, z), c: 0x10141c, k: "glass", mir: true });
      }
      addPaint(pa, A, cbox(0.84, 0.11, 0.66, 0.035, null, D), T(1.74, 2.0, 0));
      tr.add(cbox(0.12, 0.08, 0.46, 0.015, null, 0), { m: T(2.14, 2.0, 0), ...dk });
      tr.add(cbox(0.16, 0.06, 0.06, 0.01, null, 0), { m: T(2.4, 1.92, 0.84), ...dk, mir: true });
      // amber fender corner DRL strips + rock-slider side rails (clean unbroken flares built directly by BUILD.street arches!)
      tr.add(cbox(0.05, 0.04, 0.24, 0.01, null, 0), { m: T(2.6, 1.72, 1.08), ...AMB, mir: true });
      tr.add(cyl([0.74, 1.02, 1.18], [-0.74, 1.02, 1.18], 0.055, 8), { ...dk, mir: true });
      // stubby matte-black steel winch bumper, angled bull hoop, steel winch drum, red tow hook, dual silver D-rings, amber cube fog LEDs & skid plate
      tr.add(cbox(0.34, 0.22, 2.04, 0.04, null, D), { m: T(2.82, 1.32, 0), ...dk });
      tr.add(bar(k, both([[2.88, 1.42, 0.52], [3.0, 1.72, 0.42], [3.0, 1.74, 0]]), 0.048, 16), dk);
      tr.add(cyl([2.86, 1.48, -0.28], [2.86, 1.48, 0.28], 0.095, 12), st);
      tr.add(cbox(0.12, 0.14, 0.09, 0.02, null, 0), { m: T(3.01, 1.3, 0), ...rd });
      for (const z of [0.44]) tr.add(new THREE.TorusGeometry(0.065, 0.022, 6, 12).rotateY(Math.PI/2), { m: T(3.01, 1.3, z), ...st, mir: true });
      for (const z of [0.76]) tr.add(cbox(0.04, 0.12, 0.15, 0.01, null, 0), { m: T(3.0, 1.32, z), ...AMB, mir: true });
      tr.add(plate([[-0.5, -0.42], [0.42, -0.52], [0.54, 0], [0.42, 0.52], [-0.5, 0.42]], 0.038, 0.01, D), { m: T(2.58, 1.06, 0, -Math.PI/2, -0.44, 0), c: 0xaab2bc, k: "alu" });
      // sunken dark cabin floor + full multi-bar Jeep roll cage + tubular X-brace half-doors + dashboard + steering wheel + grounded 4 lime/black seats!
      tr.add(cbox(2.26, 0.06, 1.68, 0.02, null, 0), { m: T(-0.46, 1.26, 0), ...dk });
      tr.add(bar(k, [[0.58, 2.86, 0.92], [-0.46, 2.88, 0.92], [-1.62, 2.86, 0.9], [-2.38, 1.96, 0.96]], 0.056, 16), { ...dk, mir: true });
      tr.add(cyl([0.58, 2.86, 0.44], [-1.62, 2.86, 0.44], 0.042, 8), { ...dk, mir: true });
      tr.add(cyl([-0.46, 2.88, 0.92], [-0.46, 1.3, 0.96], 0.052, 8), { ...dk, mir: true });
      tr.add(cyl([-1.58, 2.86, 0.9], [-1.58, 1.94, 0.96], 0.05, 8), { ...dk, mir: true });
      for (const x of [0.56, -0.46, -1.58]) tr.add(cyl([x, 2.87, -0.92], [x, 2.87, 0.92], 0.048, 8), dk);
      tr.add(bar(k, [[0.72, 1.88, 1.02], [-0.5, 1.88, 1.02], [-0.5, 1.32, 1.02], [0.72, 1.32, 1.02], [0.72, 1.88, 1.02]], 0.042, 12), { ...dk, mir: true });
      tr.add(cyl([0.66, 1.86, 1.02], [-0.44, 1.34, 1.02], 0.036, 6), { ...dk, mir: true });
      tr.add(cyl([0.66, 1.34, 1.02], [-0.44, 1.86, 1.02], 0.036, 6), { ...dk, mir: true });
      tr.add(cbox(0.42, 0.48, 1.88, 0.04, null, D), { m: T(0.7, 1.66, 0), ...dk });
      tr.add(new THREE.TorusGeometry(0.18, 0.028, 6, 16).rotateY(Math.PI/2), { m: T(0.42, 1.92, -0.44, 0, 0, 0.35), ...dk });
      for (const x of [0.06, -0.94]) for (const z of [0.42]) {
        tr.add(cbox(0.46, 0.14, 0.46, 0.03, null, D), { m: T(x, 1.35, z), ...dk, mir: true });
        tr.add(cbox(0.16, 0.66, 0.44, 0.04, null, D), { m: T(x - 0.18, 1.7, z, 0, 0, 0.2), ...dk, mir: true });
        tr.add(cbox(0.05, 0.52, 0.24, 0.02, null, 0), { m: T(x - 0.11, 1.71, z, 0, 0, 0.2), ...lm, mir: true });
        tr.add(cbox(0.13, 0.2, 0.26, 0.04, null, D), { m: T(x - 0.27, 2.11, z, 0, 0, 0.16), ...lm, mir: true });
      }
      // upright full-detail tailgate spare wheel mounted cleanly above rear bumper + steel rear bumper + protruding square Jeep corner taillights!
      tr.add(cbox(0.24, 0.24, 0.24, 0.03, null, D), { m: T(-2.7, 2.08, 0), ...dk });
      spare(k, T(-2.96, 2.08, 0, 0, -Math.PI/2, 0, 0.82));
      tr.add(cbox(0.24, 0.2, 2.14, 0.04, null, D), { m: T(-2.72, 1.28, 0), ...dk });
      k.tail.add(cbox(0.12, 0.3, 0.2, 0.025, null, D), { m: T(-2.7, 1.66, 1.04), mir: true });
      if (k.look.wing) carWing(k, null);
    },
    viper(k) {         // Viper V10 Drift: Authentic Gen-V Dodge Viper ACR Formula Drift silhouette — massive long sculpted clamshell hood, compact far-rearward double-bubble cockpit, wide crosshair grille, 6-vent Stryker hood, deep front fender side gills, twin chrome side-exit exhausts, upturned rear ducktail & towering ACR carbon wing!
      const { D, tr, pa, A } = k, cb = D ? CB : { c: 0x121418 }, dk = { c: 0x14161a, k: "satin" }, LM = { c: 0xf4f9ff, k: "lamp" };
      BUILD.street(k, { d: { xF: 3.22, xR: -2.56, mid: 0.76, r: 0.15, crease: 0.035, creaseY: 1.06, capB: 0.08, tl: 0.06, tt: 0.05, front: { rx: 0.44, ry: 0.1, rw: 0.34, rb: 0.02 }, rear: { rx: 0.16, ry: 0.06, rw: 0.14, rb: 0.04 }, q: f => sstep(0.35, 0.72, f), arches: [{ x: 1.92, y: 0.6, rx: 0.8, ry: 0.7, fl: 0.14, fw: 0.18 }, { x: -1.56, y: 0.68, rx: 0.88, ry: 0.76, fl: 0.18, fw: 0.22 }] },
        w: [[-2.56, 1.24], [-1.56, 1.44], [-0.45, 1.2], [0.65, 1.18], [1.92, 1.38], [2.7, 1.22], [3.22, 0.96]], ys: [[-2.56, 1.32], [-2.26, 1.26], [-1.56, 1.38], [-0.4, 1.18], [0.65, 1.2], [1.92, 1.26], [2.68, 1.0], [3.22, 0.58]], yc: [[-2.56, 1.3], [-2.2, 1.24], [-1.4, 1.26], [0.5, 1.2], [1.9, 1.1], [2.7, 0.92], [3.22, 0.54]], b: [[-2.56, 0.5], [-0.4, 0.27], [0.9, 0.27], [3.22, 0.3]], fl: [0.14, 0.18], wide: 1.36, bow: 0.26, sk: 1.26, tw: 0.42,
        P: [[0.24, 1.22], [-0.36, 1.84], [-1.18, 1.82], [-2.26, 1.28]], cw: [[-2.26, 0.82], [-1.18, 0.96], [-0.36, 0.96], [0.24, 0.9]], c: { base: 1.2, tum: 0.28, r: 0.11, pr: 0.18, crown: 0.055 }, win: [[1.34, 1.72, -1.16, 0.0, -0.92, -0.26]], pipes: [], plY: 0.7 });
      // iconic Gen-V Viper wide low crosshair grille + aggressive front ACR carbon splitter & twin dive planes (canards)
      tr.add(skin(k, "X", rect(-0.82, 0.82, 0.32, 0.64), 10, 2, 0.014), BLK); tr.add(skin(k, "X", rect(-0.76, 0.76, 0.36, 0.6), 6, 2, 0.022), { c: 0xffffff, uv: "mesh", k: "gloss" });
      tr.add(cbox(0.04, 0.3, 0.07, 0.01, null, 0), { m: T(3.22, 0.48, 0), ...cb }); tr.add(cbox(0.04, 0.055, 1.54, 0.01, null, 0), { m: T(3.22, 0.48, 0), ...cb });
      for (const y of [0.42, 0.58]) tr.add(cbox(0.36, 0.025, 0.2, 0.008, null, 0), { m: T(2.98, y, 1.2, 0.12, -0.3, -0.18), ...cb, mir: true });
      // sharp swept-back Viper teardrop LED headlights with glowing white outer DRL eyebrows!
      for (const z of [0.92]) {
        tr.add(cbox(0.56, 0.075, 0.28, 0.02, null, D), { m: T(2.68, 0.88, z, 0.08, -0.32, -0.3), ...dk, mir: true });
        tr.add(cbox(0.5, 0.04, 0.16, 0.01, null, 0), { m: T(2.71, 0.9, z + 0.03, 0.08, -0.32, -0.3), ...LM, mir: true });
      }
      // authentic Gen-V Viper 6-vent clamshell hood: center ram-air scoop + twin big side heat extractors + rear cowl vents + ACR front fender louvers!
      tr.add(cbox(0.62, 0.09, 0.38, 0.03, null, D), { m: T(2.2, 1.1, 0, 0, 0, -0.16), ...cb });
      for (const z of [0.54]) tr.add(cbox(0.74, 0.045, 0.26, 0.01, null, 0), { m: T(1.62, 1.16, z, 0, 0, -0.08), ...dk, mir: true });
      for (const z of [0.44]) tr.add(cbox(0.46, 0.035, 0.2, 0.01, null, 0), { m: T(0.84, 1.2, z, 0, 0, -0.03), ...dk, mir: true });
      for (let i = 0; i < 4; i++) tr.add(cbox(0.08, 0.03, 0.22, 0.005, null, 0), { m: T(1.76 + i*0.12, 1.27, 1.16), ...dk, mir: true });
      // signature Viper deep side fender heat-extractor gills behind front wheels + twin chrome side-exit exhaust pipes along rockers!
      tr.add(cbox(0.54, 0.44, 0.12, 0.03, null, D), { m: T(0.86, 0.84, 1.18, 0, 0.18, 0), ...dk, mir: true });
      tr.add(cbox(0.82, 0.2, 0.16, 0.03, null, D), { m: T(-0.28, 0.35, 1.24), ...cb, mir: true });
      for (const x of [-0.14, -0.36]) {
        tr.add(cyl([x, 0.35, 1.24], [x - 0.08, 0.35, 1.42], 0.068, D ? 12 : 6), { ...CHR, mir: true });
        tr.add(new THREE.CircleGeometry(0.056, 10).rotateY(Math.PI/2), { m: T(x - 0.08, 0.35, 1.425), c: 0x050506, mir: true });
      }
      // towering ACR extreme carbon GT rear wing + iconic curved Viper rear LED taillight slits!
      carWing(k, { x: -2.4, y: 2.02, len: 0.58, w: 2.44, h: 0.72, post: [0.7], px: 0.16 });
      tr.add(skin(k, "N", rect(-1.06, 1.06, 0.88, 1.18), 10, 2, 0.014), BLK);
      for (const z of [0.68]) k.tail.add(skin(k, "N", rect(z - 0.3, z + 0.3, 0.96, 1.1), 4, 1, 0.028), { mir: true });
    },
    hellcat(k) {       // Hellcat Widebody Drift: Toxic-purple & satin-black supercharged widebody Challenger drift monster — riveted widebody flares, quad glowing round halo LED headlights, giant chrome blower through the hood, front splitter with struts & tall carbon GT drift wing!
      const { D, tr, pa, A } = k, dk = { c: 0x14161a, k: "satin" }, gc = glowCol(k.look, 0x9b2cff), GL = { c: gc, k: "lamp" }, LM = { c: 0xf4f8ff, k: "lamp" };
      BUILD.street(k, { d: { xF: 2.94, xR: -2.68, mid: 0.98, r: 0.08, crease: 0.045, creaseY: 1.24, capB: 0.06, tl: 0.06, tt: 0.05, front: { rx: 0.08, ry: 0.05, rw: 0.08, rb: 0.02 }, rear: { rx: 0.06, ry: 0.05, rw: 0.06, rb: 0.03 }, q: f => sstep(0.45, 0.85, f), arches: [{ x: 1.82, y: 0.64, rx: 0.82, ry: 0.74, fl: 0.18, fw: 0.22 }, { x: -1.56, y: 0.7, rx: 0.88, ry: 0.8, fl: 0.2, fw: 0.22 }] },
        w: [[-2.68, 1.24], [-1.56, 1.38], [-0.35, 1.2], [0.75, 1.2], [1.82, 1.36], [2.94, 1.16]], ys: [[-2.68, 1.44], [-1.2, 1.46], [0.95, 1.42], [2.94, 1.24]], yc: [[-2.68, 1.44], [-1.2, 1.46], [0.95, 1.46], [2.94, 1.28]], b: [[-2.68, 0.56], [-0.4, 0.32], [0.85, 0.32], [2.94, 0.38]], fl: [0.18, 0.2], riv: 1, wide: 1.32, bow: 0.1, sk: 1.24, tw: 0.44,
        P: [[0.84, 1.44], [0.22, 2.1], [-1.06, 2.1], [-2.12, 1.46]], cw: [[-2.12, 0.94], [-1.06, 1.04], [0.22, 1.04], [0.84, 1.0]], c: { base: 1.42, tum: 0.2, r: 0.08, pr: 0.14, crown: 0.04 }, win: [[1.56, 1.98, -0.96, 0.54, -0.82, 0.26]], pipes: [[0.66, 0.075, 0.44], [-0.66, 0.075, 0.44]], plY: 0.78 });
      // iconic recessed Challenger black grille + glowing purple intercooler accent + QUAD glowing white round halo LED headlights!
      tr.add(skin(k, "X", rect(-1.08, 1.08, 0.86, 1.2), 10, 2, 0.014), BLK); tr.add(skin(k, "X", rect(-0.56, 0.56, 0.9, 1.16), 6, 2, 0.022), { c: 0xffffff, uv: "mesh", k: "gloss" });
      tr.add(cbox(0.03, 0.14, 0.96, 0.01, null, 0), { m: T(2.94, 1.02, 0), ...GL });
      for (const z of [0.72, 0.96]) {
        const ring = new THREE.TorusGeometry(0.115, 0.024, 8, 18); ring.rotateY(Math.PI/2);
        tr.add(ring, { m: T(2.97, 1.03, z), ...LM, mir: true });
      }
      // giant supercharger blower through the satin-black hood (color matches picked Trim / Paint / Main / Underglow!) + tall carbon GT drift wing + iconic Challenger full-width taillight bar!
      const PT = k.look.paint ? PAINTS[k.look.paint] : null, eHex = pickHex(k.look.trim) || (PT && PT.b) || pickHex(k.look.main), engCol = eHex ? parseInt(eHex.slice(1), 16) : (k.look.glow > 0 ? gc : ANO.hellcat);
      blower(k, 1.46, 1.46, 0, 0.88, engCol);
      carWing(k, { x: -2.48, y: 2.04, len: 0.56, w: 2.34, h: 0.64, post: [0.72], px: 0.16 });
      tr.add(skin(k, "N", rect(-1.08, 1.08, 1.02, 1.32), 10, 2, 0.014), BLK);
      for (const z of [0.58]) k.tail.add(skin(k, "N", rect(z - 0.36, z + 0.36, 1.08, 1.24), 4, 1, 0.028), { mir: true });
    },
    wedge(k) {         // 80s Countach-style retro wedge supercar: razor nose, steep glass, side scoops, louvres, wide wing
      const { D, tr, pa, A } = k; k.bump = 0; k.twW = 0.4; k.chW = 0.5; const cb = D ? CB : { c: 0x0b0c0e };
      const d = { xF: 2.86, xR: -2.56, mid: 0.76, tl: 0.04, tt: 0.04, r: 0.045, crease: 0.05, creaseY: 0.94,
        w: sp([[-2.56, 1.24], [-1.52, 1.44], [-0.45, 1.24], [0.55, 1.2], [1.7, 1.34], [2.4, 1.2], [2.86, 1.06]]),
        ys: sp([[-2.56, 1.26], [-1.52, 1.42], [-0.4, 1.18], [0.6, 1.1], [1.14, 1.14], [1.68, 1.28], [2.06, 1.18], [2.4, 0.9], [2.86, 0.52]]),   // the fenders rise over the tyres, the hood between them stays low
        yc: sp([[-2.56, 1.24], [-1.4, 1.26], [0.5, 1.08], [1.65, 0.92], [2.4, 0.68], [2.86, 0.48]]),
        b: sp([[-2.56, 0.54], [-2.2, 0.36], [0, 0.28], [2.3, 0.28], [2.86, 0.32]]),
        arches: [{ x: 1.7, y: 0.54, rx: 0.74, ry: 0.65, fl: 0.12, fw: 0.18 }, { x: -1.52, y: 0.62, rx: 0.82, ry: 0.72, fl: 0.14, fw: 0.18 }],
        front: { rx: 0.06, ry: 0.03, rw: 0.05, rb: 0.01 }, rear: { rx: 0.04, ry: 0.03, rw: 0.04, rb: 0.02 }, capB: 0.06, q: f => sstep(0.38, 0.58, f), nT: [5, 8, 12] };
      loft(pa, tr, A, d, D);
      const P = [[1.56, 0.92], [0.22, 1.62], [-0.58, 1.64], [-2.42, 1.24]], cab = { prof: P, base: 0.9, w: sp([[-2.42, 0.94], [-1.2, 1.02], [-0.3, 1.04], [0.5, 1.0], [1.56, 0.9]]), tum: 0.22, tumC: 0.06, r: 0.04, crown: 0.02, pr: 0.14, bow: sp([[-2.42, 0], [0.22, 0], [1.56, 0.06]]) };
      loft(pa, tr, A, cab, D);
      winTop(tr, cab, P[0], P[1], 0.07, 0.92, 0.94, 0.92, D);
      winSide(tr, cab, 1.16, 1.52, -0.58, 0.72, -0.32, 0.24, D);
      // rear engine deck louvres + boxy side air scoops behind doors
      if (D) { const y = x => lerp(P[2][1], P[3][1], (x - P[2][0])/(P[3][0] - P[2][0])); for (let i = 0; i < 6; i++) { const x = -0.82 - i*0.24; tr.add(cbox(0.16, 0.025, 1.44 - i*0.04, 0.006, null, 0), { m: T(x, y(x) + 0.05, 0, 0, 0, 0.12), c: 0x0e1014, k: "gloss" }); } }
      addPaint(pa, A, cbox(0.95, 0.34, 0.28, 0.03, v => { if (v.x > 0 && v.y > 0) v.y *= 0.4; }, D), T(-0.88, 1.24, 1.16), true);
      tr.add(cbox(0.04, 0.24, 0.22, 0.008, null, 0), { m: T(-0.39, 1.22, 1.16), c: 0x060709, mir: true });
      tr.add(skin(k, "z", [[-0.95, 0.52], [-0.32, 0.52], [-0.4, 0.96], [-0.95, 1.02]], 4, 3, 0.014), { ...BLK, mir: true });
      // pop-up headlight panels + front bumper rectangular lamps + carbon splitter + red tow hook
      if (D) for (const z of [0.68]) tr.add(skin(k, "y", [[2.38, z - 0.18], [1.96, z - 0.18], [1.96, z + 0.18], [2.38, z + 0.18]], 8, 8, 0.016), { c: 0x121418, mir: true });
      tr.add(skin(k, "X", rect(-0.96, 0.96, 0.36, 0.48), 8, 1, 0.014), BLK);
      for (const z of [0.68]) tr.add(skin(k, "X", rect(z - 0.2, z + 0.2, 0.38, 0.47), 2, 1, 0.026), { c: 0xfff5d6, k: "lamp", mir: true });
      tr.add(cbox(0.54, 0.04, 2.32, 0.012, null, D), { m: T(2.74, 0.27, 0), ...cb });
      tr.add(cbox(1.9, 0.05, 0.18, 0.012, null, D), { m: T(0.1, 0.27, 1.22), ...cb, mir: true });
      if (D) tr.add(bar(k, [[2.8, 0.42, -0.34], [2.98, 0.42, -0.34], [2.98, 0.5, -0.34]], 0.026, 4), { c: 0xe0221b, k: "gloss" });
      // wide angular rear panel, taillights, quad chrome exhausts, diffuser, and Countach rear wing
      tr.add(skin(k, "N", rect(-1.12, 1.12, 0.78, 1.12), 10, 3, 0.014), BLK);
      for (const z of [0.56, 0.88]) k.tail.add(skin(k, "N", rect(z - 0.14, z + 0.14, 0.84, 1.06), 2, 1, 0.028), { mir: true });
      tr.add(cbox(0.46, 0.05, 1.72, 0.015, v => { if (v.x < 0) v.y += 0.14; }, D), { m: T(-2.46, 0.34, 0), ...cb });
      for (const z of [0.24, 0.46]) tr.add(cyl([-2.78, 0.54, z], [-2.42, 0.52, z], 0.068, D ? 12 : 6, 0.068, true), { ...CHR, mir: true });
      addPaint(pa, A, cbox(0.18, 0.1, 0.2, 0.025, null, D), T(0.74, 1.18, 1.14), true);
      carWing(k, { x: -2.38, y: 1.98, len: 0.64, w: 2.52, h: 0.74, post: [0.68], px: 0.18 });
    },
    burnout(k) {
      const { D, tr, pa, A } = k; k.bump = 0; k.twW = 0.45; k.chW = 0.5;
      const d = { xF: 2.78, xR: -2.6, mid: 0.98, tl: 0.05, tt: 0.04, r: 0.08, crease: 0.045, creaseY: 1.2, w: sp([[-2.6, 1.18], [-1.45, 1.38], [-0.5, 1.12], [0.5, 1.1], [1.72, 1.28], [2.4, 1.18], [2.78, 1.02]]),
        ys: sp([[-2.6, 1.48], [-1.5, 1.76], [-0.5, 1.46], [0.6, 1.42], [1.72, 1.44], [2.4, 1.38], [2.78, 1.24]]), yc: sp([[-2.6, 1.5], [-1.5, 1.7], [0.6, 1.44], [2.4, 1.4], [2.78, 1.26]]), b: sp([[-2.6, 0.7], [-2.3, 0.58], [0, 0.4], [2.4, 0.42], [2.78, 0.48]]),
        arches: [{ x: 1.72, y: 0.6, rx: 0.82, ry: 0.7, fl: 0.09, fw: 0.2 }, { x: -1.45, y: 0.76, rx: 0.96, ry: 0.86, fl: 0.14, fw: 0.2 }], front: { rx: 0.14, ry: 0.05, rw: 0.14, rb: 0.03 }, rear: { rx: 0.08, ry: 0.05, rw: 0.06, rb: 0.03 }, capB: 0.14, q: f => sstep(0.55, 0.95, f), nT: [3, 5, 8] };
      loft(pa, tr, A, d, D);
      // chopped roof with a short rear deck
      const P = [[0.5, 1.44], [0.0, 1.9], [-1.0, 1.92], [-1.62, 1.62]], cab = { prof: P, base: 1.42, w: sp([[-1.62, 0.96], [-1, 1.0], [0, 1.02], [0.5, 0.98]]), tum: 0.36, tumC: 0.05, r: 0.08, crown: 0.04, pr: 0.1, bow: sp([[-1.62, -0.06], [-1, 0], [0, 0], [0.5, 0.14]]) };
      loft(pa, tr, A, cab, D); winTop(tr, cab, P[0], P[1], 0.12, 0.88, 0.95, 0.95, D); winTop(tr, cab, P[2], P[3], 0.14, 0.8, 0.88, 0.88, D); winSide(tr, cab, 1.55, 1.79, -0.56, 0.36, -0.56, 0.08, D); winSide(tr, cab, 1.58, 1.79, -1.24, -0.68, -1.08, -0.68, D);
      // the hood is cut open around the engine
      tr.add(skin(k, "y", [[1.98, -0.52], [0.74, -0.58], [0.74, 0.58], [1.98, 0.52]], 6, 6, 0.012), BLK); v8(k, 1.34, 1.42, { noPipes: 1 }); blower(k, 1.34, 1.72, 0, 1.12); for (let i = 0; i < 4; i++) { const x = 1.64 - i*0.2; tr.add(bar(k, [[x, 1.5, 0.42], [x - 0.02, 1.62, 0.6], [x - 0.12, 1.66, 0.76], [x - 0.32, 1.76, 0.9]], 0.052, 7), { ...CHR, mir: true }); if (D) tr.add(new THREE.SphereGeometry(0.045, 6, 4), { m: T(x - 0.324, 1.762, 0.903), c: 0x050506, mir: true }); }
      // split grille with hidden lamps, slim bumper
      for (const z of [0.5]) { tr.add(skin(k, "X", [[0.08, 0.86], [0.92, 0.88], [0.92, 1.08], [0.08, 1.1]], 5, 2, 0.012), { ...BLK, mir: true }); if (D) for (let i = 0; i < 4; i++) tr.add(skin(k, "X", rect(0.1, 0.9, 0.9 + i*0.05, 0.916 + i*0.05), 5, 1, 0.024), { c: 0xaab0b7, k: "bright", mir: true }); } lamp(tr, noseX(k, 0.72, 0.99) + 0.02, 0.99, 0.72, 0.092, D, 0.2);
      tr.add(cbox(0.1, 0.1, 2.0, 0.03, v => { v.x -= v.z*v.z*0.14; }, D), { m: T(3.0, 0.74, 0), ...CHR }); tr.add(cbox(0.34, 0.12, 2.06, 0.03, v => { v.x -= v.z*v.z*0.14; }, D), { m: T(2.84, 0.46, 0), c: 0x131416 });
      // tail: one wide light, chute pack and wheelie bar
      tr.add(skin(k, "N", rect(-1.02, 1.02, 1.06, 1.29), 8, 2, 0.012), BLK); k.tail.add(skin(k, "N", rect(0.24, 0.96, 1.11, 1.24), 4, 1, 0.026), { mir: true }); tr.add(cbox(0.1, 0.1, 2.2, 0.03, null, D), { m: T(-2.72, 0.88, 0), ...CHR }); tr.add(cyl([-2.96, 1.2, 0], [-2.62, 1.2, 0], 0.15, D ? 14 : 8), { c: 0x060607 }); tr.add(cyl([-2.98, 1.2, 0], [-2.95, 1.2, 0], 0.156, D ? 14 : 8), { c: 0xff5a1f, k: "gloss" });
      tr.add(bar(k, [[-2.2, 0.62, 0.22], [-2.8, 0.5, 0.2], [-3.05, 0.3, 0.18]], 0.032, 5), { c: 0xc9ced4, k: "steel", mir: true }); tr.add(cyl([-3.05, 0.15, 0.13], [-3.05, 0.15, 0.23], 0.13, D ? 14 : 8), { c: 0x1b1c1f, mir: true });
      addPaint(pa, A, cbox(0.13, 0.11, 0.2, 0.03, null, D), T(0.36, 1.56, 1.12), true); addPaint(pa, A, cbox(0.36, 0.12, 2.1, 0.04, v => { v.y = v.y > 0 ? 0.01 + 0.1*sstep(0.15, -0.18, v.x) : v.y; }, D), T(-2.46, 1.53, 0));
      carWing(k, null);
    },
    hauler(k) {
      const { D, tr, pa, A } = k; k.bump = 0; k.twW = 0.42; k.chW = 0.5; k.noGuts = true;
      const d = { xF: 2.66, xR: -0.88, mid: 0.9, tl: 0.06, tt: 0.06, r: 0.16, crease: 0.03, creaseY: 1.02, w: sp([[-0.88, 1.06], [0.4, 1.12], [1.1, 1.18], [1.72, 1.34], [2.3, 1.22], [2.66, 0.98]]),
        ys: sp([[-0.88, 1.3], [0.4, 1.28], [1.0, 1.3], [1.72, 1.42], [2.2, 1.32], [2.66, 1.02]]), yc: sp([[-0.88, 1.36], [0.5, 1.48], [1.2, 1.52], [2.1, 1.46], [2.66, 1.24]]), b: sp([[-0.88, 0.4], [0, 0.32], [2.2, 0.34], [2.66, 0.42]]),
        arches: [{ x: 1.72, y: 0.6, rx: 0.8, ry: 0.7, fl: 0.06, fw: 0.24 }], front: { rx: 0.34, ry: 0.12, rw: 0.26, rb: 0.03 }, rear: { rx: 0.03, ry: 0.0, rw: 0.02 }, capB: 0.1, q: f => sstep(0.46, 0.62, f)*(1 - 0.0*f), nT: [4, 7, 11] };
      loft(pa, tr, A, d, D);
      const P = [[0.66, 1.42], [0.16, 2.04], [-0.62, 2.08], [-0.86, 1.4]], cab = { prof: P, base: 1.3, w: sp([[-0.86, 0.98], [0, 1.02], [0.66, 0.94]]), tum: 0.26, tumC: 0.18, r: 0.2, crown: 0.07, pr: 0.22, bow: sp([[-0.86, -0.1], [-0.6, 0], [0.1, 0], [0.66, 0.16]]) };
      loft(pa, tr, A, cab, D); winTop(tr, cab, P[0], P[1], 0.16, 0.84, 0.92, 0.88, D); winTop(tr, cab, P[2], P[3], 0.28, 0.74, 0.7, 0.72, D); winSide(tr, cab, 1.52, 1.86, -0.54, 0.4, -0.46, 0.14, D);
      addPaint(pa, A, cbox(0.3, 0.035, 1.62, 0.012, v => { v.x -= v.z*v.z*0.14; v.y -= Math.max(0, v.x)*0.3; }, D), T(0.36, 2.0, 0));   // sun visor
      // narrow open bed with the engine in it
      addPaint(pa, A, cbox(1.66, 0.5, 0.06, 0.02, null, D), T(-1.72, 1.08, 0.62), true); addPaint(pa, A, cbox(0.06, 0.5, 1.28, 0.02, null, D), T(-2.54, 1.08, 0)); tr.add(cbox(1.6, 0.04, 1.2, 0.01, null, 0), { m: T(-1.7, 0.86, 0), c: 0x17181b }); tr.add(cyl([-2.54, 1.345, 0.62], [-0.9, 1.345, 0.62], 0.035, D ? 8 : 5), { ...CHR, mir: true }); tr.add(cyl([-2.54, 1.345, -0.62], [-2.54, 1.345, 0.62], 0.035, D ? 8 : 5), CHR);
      v8(k, -1.66, 1.4, { noPipes: 1 }); blower(k, -1.66, 1.68, 0, 1.05); tr.add(bar(k, [[-1.34, 1.46, 0.4], [-1.1, 1.5, 0.5], [-1.02, 1.8, 0.6], [-1.14, 2.42, 0.66]], 0.085, 12), { ...CHR, mir: true }); if (D) { tr.add(new THREE.CircleGeometry(0.075, 12).rotateX(-Math.PI/2), { m: T(-1.142, 2.428, 0.661, 0, 0, 0.18), c: 0x050506, mir: true }); for (let i = 0; i < 3; i++) tr.add(bar(k, [[-1.5 - i*0.2, 1.48, 0.4], [-1.46 - i*0.18, 1.5, 0.5], [-1.14, 1.5, 0.52]], 0.034, 5), { ...CHR, mir: true }); }
      tr.add(bar(k, both([[-0.98, 1.3, 0.56], [-1.0, 2.1, 0.54], [-1.0, 2.24, 0.4], [-1.0, 2.26, 0]]), 0.045, 18), { c: 0x1a1b1e }); 
      // face: rounded lamps in the fenders, toothy chrome grille
      tr.add(skin(k, "X", [[-0.52, 0.6], [0.52, 0.6], [0.44, 0.89], [-0.44, 0.89]], 8, 4, 0.014), BLK); if (D) for (let i = -4; i <= 4; i++) tr.add(skin(k, "X", rect(i*0.098 - 0.018, i*0.098 + 0.018, 0.63, 0.865), 1, 3, 0.04), CHR); else tr.add(skin(k, "X", rect(-0.42, 0.42, 0.63, 0.91), 2, 1, 0.03), { c: 0xffffff, uv: "vent", k: "alu" });
      { const z = 0.84, x = noseX(k, z, 0.9) + 0.07; tr.add(cyl([x - 0.4, 0.98, z], [x, 0.96, z], 0.13, D ? 16 : 8, 0.17), { ...CHR, mir: true }); lamp(tr, x - 0.005, 0.96, z, 0.145, D); } tr.add(cbox(0.12, 0.14, 2.2, 0.05, v => { v.x -= v.z*v.z*0.2; }, D), { m: T(2.9, 0.47, 0), ...CHR });
      if (D) { tr.add(cbox(0.8, 0.03, 0.04, 0.01, null, 0), { m: T(1.7, 1.55, 0), ...CHR }); tr.add(cbox(0.1, 0.16, 0.12, 0.04), { m: T(0.48, 1.66, 1.14), ...CHR, mir: true }); }
      tr.add(cbox(1.3, 0.09, 0.24, 0.03, null, D), { m: T(0.1, 0.34, 1.12), c: 0x17181b, mir: true }); tr.add(cbox(0.1, 0.1, 1.3, 0.03, null, D), { m: T(-2.6, 0.78, 0), ...CHR }); tr.add(cbox(1.6, 0.46, 0.02, 0.005, null, 0), { m: T(-1.7, 1.09, 0.583), c: 0x17181b, mir: true }); tr.add(cyl([-2.59, 1.1, 0.48], [-2.54, 1.1, 0.48], 0.115, D ? 14 : 8), { ...BLK, mir: true }); k.tail.add(cyl([-2.6, 1.1, 0.48], [-2.54, 1.1, 0.48], 0.085, D ? 14 : 8), { mir: true });
      carWing(k, null);
    },
    wagon(k) {
      const { D, tr, pa, A } = k; k.bump = 0; k.twW = 0.5; k.chW = 0.5;
      const d = { xF: 2.72, xR: -2.62, mid: 0.9, tl: 0.05, tt: 0.05, r: 0.1, crease: 0.03, creaseY: 1.1, w: sp([[-2.62, 1.08], [-1.58, 1.2], [0, 1.12], [1.66, 1.2], [2.35, 1.12], [2.72, 0.98]]),
        ys: sp([[-2.62, 1.42], [-1.5, 1.45], [0, 1.4], [1.0, 1.38], [1.9, 1.32], [2.72, 1.06]]), yc: sp([[-2.62, 1.44], [0.6, 1.42], [1.9, 1.36], [2.72, 1.08]]), b: sp([[-2.62, 0.5], [-2.2, 0.4], [0, 0.3], [2.3, 0.32], [2.72, 0.35]]),
        arches: [{ x: 1.66, y: 0.58, rx: 0.8, ry: 0.68, fl: 0.19, fw: 0.17 }, { x: -1.58, y: 0.6, rx: 0.78, ry: 0.7, fl: 0.2, fw: 0.17 }], front: { rx: 0.18, ry: 0.07, rw: 0.16, rb: 0.02 }, rear: { rx: 0.12, ry: 0.05, rw: 0.09, rb: 0.03 }, capB: 0.08, q: f => sstep(0.5, 0.95, f), nT: [3, 5, 8], bump: (x, z) => 0.035*sstep(0.66, 0.54, Math.abs(z))*sstep(0.8, 1.05, x)*sstep(2.5, 2.0, x) };
      loft(pa, tr, A, d, D); d.arches.forEach(a => rivets(k, a));
      const P = [[0.76, 1.4], [0.02, 1.98], [-2.1, 2.0], [-2.56, 1.44]], cab = { prof: P, base: 1.38, w: sp([[-2.56, 0.96], [-1.6, 1.02], [0, 1.03], [0.76, 0.98]]), tum: 0.28, tumC: 0.06, r: 0.09, crown: 0.035, pr: 0.14, bow: sp([[-2.56, -0.07], [-2.1, 0], [0, 0], [0.76, 0.14]]) };
      loft(pa, tr, A, cab, D); winTop(tr, cab, P[0], P[1], 0.1, 0.9, 0.95, 0.95, D); winTop(tr, cab, P[2], P[3], 0.14, 0.78, 0.9, 0.9, D); winSide(tr, cab, 1.53, 1.87, -0.44, 0.54, -0.44, 0.14, D); winSide(tr, cab, 1.53, 1.87, -1.3, -0.58, -1.3, -0.58, D); winSide(tr, cab, 1.53, 1.87, -2.32, -1.44, -2.08, -1.44, D);
      // roof rack with a gear box, a spare wheel and straps
      for (const z of [0.72]) { tr.add(bar(k, [[-0.1, 2.0, z], [-0.2, 2.13, z], [-1.95, 2.15, z], [-2.05, 2.02, z]], 0.028, 8), { c: 0x1a1b1e, k: "gloss", mir: true }); } for (const x of D ? [-0.45, -1.05, -1.65] : [-0.5, -1.6]) tr.add(cyl([x, 2.13, -0.72], [x, 2.13, 0.72], 0.028, D ? 7 : 4), { c: 0xb9bec4, k: "alu" });
      if (k.look.wing !== 1) { flat(k, cbox(1.1, 0.26, 0.66, 0.1, v => { if (v.x > 0) v.y *= 1 - v.x*0.7; }, D), 2, T(-0.72, 2.3, 0.3)); tr.add(cbox(1.13, 0.03, 0.69, 0.01, null, 0), { m: T(-0.72, 2.26, 0.3), c: 0x121316 }); if (D) for (const x of [-0.42, -1.02]) tr.add(cbox(0.06, 0.28, 0.68, 0.01, null, 0), { m: T(x, 2.3, 0.3), c: 0x1b1c1f }); } spare(k, new THREE.Matrix4().makeTranslation(-1.42, 2.27, -0.34).multiply(new THREE.Matrix4().makeRotationX(-Math.PI/2)).multiply(new THREE.Matrix4().makeScale(0.62, 0.62, 0.6)), true);
      // face
      tr.add(skin(k, "X", rect(-0.94, 0.94, 0.86, 1.0), 10, 2, 0.012), BLK); for (const z of [0.6, 0.82]) tr.add(skin(k, "X", rect(z - 0.09, z + 0.09, 0.885, 0.975), 2, 1, 0.028), { c: 0xfff6e0, k: "lamp", uv: "lens", mir: true }); tr.add(skin(k, "X", rect(-0.42, 0.42, 0.88, 0.98), 4, 1, 0.024), { c: 0xffffff, uv: "mesh", k: "gloss" }); tr.add(skin(k, "X", [[-0.8, 0.42], [0.8, 0.42], [0.66, 0.74], [-0.66, 0.74]], 8, 3, 0.012), { c: 0xffffff, uv: "mesh", k: "gloss" });
      aero(k, 2.76, 1.22, 0.29, { bow: 0.16, skirt: [-0.86, 0.9, 1.18], canard: [2.42, 0.6, 1.17] }); addPaint(pa, A, cbox(0.16, 0.13, 0.22, 0.03, null, D), T(0.56, 1.52, 1.15), true);
      // tail: tall lamps, lip on the roof, twin pipes
      k.tail.add(skin(k, "N", rect(0.78, 0.96, 0.86, 1.3), 2, 3, 0.02), { mir: true }); if (D) tr.add(skin(k, "N", rect(-0.24, 0.24, 0.96, 1.12), 1, 1, 0.02), { c: 0xffffff, uv: "plate", k: "gloss" }); if (!k.look.wing) addPaint(pa, A, cbox(0.42, 0.06, 1.66, 0.02, v => { v.y += Math.max(0, -v.x)*0.25; }, D), T(-2.24, 2.0, 0)); tr.add(cbox(0.34, 0.14, 1.5, 0.03, null, D), { m: T(-2.56, 0.44, 0), c: 0x17181b }); for (const z of [0.5, 0.7]) tr.add(cyl([-2.84, 0.46, -z], [-2.5, 0.46, -z], 0.075, D ? 12 : 6), { ...CHR }); if (D) for (const z of [0.5, 0.7]) tr.add(new THREE.CircleGeometry(0.06, 10).rotateY(-Math.PI/2), { m: T(-2.843, 0.46, -z), c: 0x040404 });
      carWing(k, null);
    },
    slayer(k) {
      const { D, tr, pa, A } = k; k.bump = 0; k.twW = 0.5; k.chW = 0.5;
      const d = { xF: 2.74, xR: -2.5, mid: 0.95, tl: 0.05, tt: 0.05, r: 0.1, crease: 0.04, creaseY: 1.12, w: sp([[-2.5, 1.2], [-1.55, 1.34], [-0.5, 1.12], [0.4, 1.1], [1.7, 1.3], [2.35, 1.16], [2.74, 0.96]]),
        ys: sp([[-2.5, 1.46], [-1.6, 1.64], [-0.4, 1.42], [0.6, 1.4], [1.7, 1.52], [2.3, 1.34], [2.74, 1.0]]), yc: sp([[-2.5, 1.44], [-1.5, 1.58], [0.5, 1.42], [1.3, 1.44], [2.1, 1.34], [2.74, 1.0]]), b: sp([[-2.5, 0.72], [-2.2, 0.6], [0, 0.32], [2.3, 0.34], [2.74, 0.38]]),
        arches: [{ x: 1.7, y: 0.66, rx: 0.88, ry: 0.76, fl: 0.24, fw: 0.14 }, { x: -1.55, y: 0.7, rx: 0.88, ry: 0.8, fl: 0.26, fw: 0.14 }], front: { rx: 0.22, ry: 0.08, rw: 0.2, rb: 0.02 }, rear: { rx: 0.08, ry: 0.05, rw: 0.06, rb: 0.03 }, capB: 0.08, q: f => sstep(0.55, 0.85, f), nT: [3, 6, 9] };
      loft(pa, tr, A, d, D); d.arches.forEach(a => rivets(k, a, 11));
      const P = [[0.72, 1.42], [0.06, 1.98], [-0.9, 2.0], [-1.95, 1.52]], cab = { prof: P, base: 1.4, w: sp([[-1.95, 0.9], [-0.9, 1.0], [0, 1.02], [0.72, 0.94]]), tum: 0.34, tumC: 0.08, r: 0.09, crown: 0.04, pr: 0.16, bow: sp([[-1.95, -0.05], [-0.9, 0], [0, 0], [0.72, 0.16]]) };
      loft(pa, tr, A, cab, D); winTop(tr, cab, P[0], P[1], 0.1, 0.9, 0.95, 0.95, D); winSide(tr, cab, 1.54, 1.86, -0.48, 0.5, -0.48, 0.14, D); winSide(tr, cab, 1.58, 1.84, -1.2, -0.62, -0.94, -0.62, D); winTop(tr, cab, P[2], P[3], 0.12, 0.84, 0.86, 0.84, D);
      if (D) for (let i = 0; i < 6; i++) { const f = 0.18 + i*0.115; tr.add(cbox(0.15, 0.024, 1.36 - i*0.03, 0.008, null, D === 2 ? 1 : 0), { m: T(lerp(P[2][0], P[3][0], f), lerp(P[2][1], P[3][1], f) + 0.1, 0, 0, 0, 0.1), c: 0x101114, k: "gloss" }); }
      // hood: big outlet with eight intake trumpets, roof scoop
      tr.add(skin(k, "y", [[1.72, -0.44], [0.98, -0.5], [0.98, 0.5], [1.72, 0.44]], 5, 5, 0.012), BLK); for (let i = 0; i < 4; i++) { const x = 1.08 + i*0.18; tr.add(cyl([x, 1.38, 0.13], [x, 1.64, 0.17], 0.045, D ? 10 : 5, 0.078), { ...CHR, mir: true }); if (D) tr.add(new THREE.CircleGeometry(0.07, 10).rotateX(-Math.PI/2 + 0.15), { m: T(x, 1.643, 0.171), c: 0x060607, mir: true }); }
      addPaint(pa, A, cbox(0.5, 0.16, 0.44, 0.05, v => { if (v.x < 0) { v.y = Math.min(v.y, -0.03); v.z *= 0.8; } }, D), T(-0.28, 2.08, 0)); tr.add(cbox(0.02, 0.1, 0.34, 0.006, null, 0), { m: T(-0.028, 2.085, 0), c: 0x050505 });
      if (D) { for (let i = 0; i < 5; i++) tr.add(skin(k, "y", [[1.4 + i*0.13, 0.98], [1.46 + i*0.13, 0.98], [1.46 + i*0.13, 1.34], [1.4 + i*0.13, 1.34]], 1, 4, 0.014), { c: 0x070708, mir: true }); for (let i = 0; i < 4; i++) tr.add(skin(k, "y", [[-1.36 - i*0.13, 1.04], [-1.3 - i*0.13, 1.04], [-1.3 - i*0.13, 1.4], [-1.36 - i*0.13, 1.4]], 1, 4, 0.014), { c: 0x070708, mir: true }); }
      // face: lamp pod, angry slit lights, huge mouth
      tr.add(skin(k, "X", [[-0.88, 0.42], [0.88, 0.42], [0.7, 0.8], [-0.7, 0.8]], 8, 3, 0.012), { c: 0xffffff, uv: "mesh", k: "gloss" }); tr.add(skin(k, "X", [[0.42, 0.84], [0.98, 0.94], [0.98, 1.06], [0.42, 0.9]], 4, 1, 0.014), { ...BLK, mir: true }); tr.add(skin(k, "X", [[0.48, 0.862], [0.96, 0.95], [0.96, 0.985], [0.5, 0.885]], 4, 1, 0.03), { c: 0xfff6e0, k: "lamp", mir: true }); for (const z of [0.16, 0.46]) lamp(tr, 2.86 - z*z*0.2, 0.62, z, 0.12, D, z*0.2, true, true);
      aero(k, 2.86, 1.42, 0.28, { bow: 0.2, skirt: [-0.72, 0.86, 1.2], canard: [2.42, 0.64, 1.24] }); addPaint(pa, A, cbox(0.16, 0.12, 0.22, 0.03, null, D), T(0.52, 1.54, 1.14), true);
      // side pipes with cages, open tail with radiator and fans, giant wing
      for (const y of [0.4, 0.54]) { tr.add(cyl([0.72, y, 1.17], [-0.5, y, 1.17], 0.066, D ? 12 : 6), { ...CHR, mir: true }); tr.add(cyl([-0.48, y, 1.17], [-0.66, y, 1.34], 0.066, D ? 12 : 6, 0.08), { c: 0xb9a58f, k: "bright", mir: true }); if (D) tr.add(new THREE.CircleGeometry(0.068, 10).rotateY(-Math.PI/4 - Math.PI/2 + 0.8), { m: T(-0.665, y, 1.345), c: 0x040404, mir: true }); } if (D) tr.add(cbox(0.8, 0.02, 0.02, 0.005, null, 0), { m: T(0.1, 0.47, 1.245), c: 0x222428, mir: true });
      tr.add(skin(k, "N", rect(-1.06, 1.06, 0.82, 1.3), 8, 3, 0.012), { c: 0xffffff, uv: "mesh", k: "gloss" }); if (D) for (const z of [0.3]) tr.add(new THREE.TorusGeometry(0.18, 0.025, 6, 18).rotateY(Math.PI/2), { m: T(-2.58, 1.02, z), c: ANO.slayer, k: "ano", mir: true }); k.tail.add(skin(k, "N", [[0.6, 1.2], [1.04, 1.12], [1.04, 1.2], [0.6, 1.27]], 3, 1, 0.026), { mir: true }); k.tail.add(skin(k, "N", rect(0.98, 1.04, 0.9, 1.12), 1, 2, 0.026), { mir: true });
      tr.add(cbox(0.6, 0.05, 1.7, 0.015, v => { if (v.x < 0) v.y += 0.2; }, D), { m: T(-2.46, 0.4, 0), ...(k.D ? CB : { c: 0x060607 }) }); for (const z of D ? [0.16, 0.44, 0.72] : [0.44]) tr.add(plate([[0.3, 0], [-0.38, 0.06], [-0.38, 0.34], [0.3, 0.08]], 0.022, 0.005, 0), { m: T(-2.44, 0.32, z), ...(k.D ? CB : { c: 0x060607 }), mir: true });
      carWing(k, { x: -2.62, y: 2.42, len: 0.86, w: 2.9, h: 1.0, post: [0.66], px: 0.36 });
    },
    roadster(k) {
      const { D, tr, pa, A } = k; k.bump = 0; k.twW = 0.48; k.chW = 0.46; k.noGuts = true;
      const pit = (x, z) => x < 0.52 && x > -0.78 && Math.abs(z) < 0.76 ? -0.5 : 0;
      const d = { xF: 2.36, xR: -2.18, mid: 0.82, tl: 0.07, tt: 0.07, r: 0.13, crease: 0.02, creaseY: 1.0, w: sp([[-2.18, 0.98], [-1.35, 1.12], [-0.2, 1.02], [0.5, 1.02], [1.45, 1.12], [2.0, 1.02], [2.36, 0.82]]),
        ys: sp([[-2.18, 1.22], [-1.35, 1.34], [-0.3, 1.22], [0.5, 1.22], [1.45, 1.31], [1.95, 1.18], [2.36, 0.92]]), yc: sp([[-2.18, 1.2], [-1.3, 1.32], [0.6, 1.28], [1.4, 1.26], [2.36, 0.88]]), b: sp([[-2.18, 0.5], [-1.9, 0.4], [0, 0.29], [2.0, 0.31], [2.36, 0.35]]),
        arches: [{ x: 1.45, y: 0.55, rx: 0.76, ry: 0.66, fl: 0.2, fw: 0.17 }, { x: -1.35, y: 0.58, rx: 0.76, ry: 0.67, fl: 0.21, fw: 0.17 }], front: { rx: 0.3, ry: 0.07, rw: 0.24, rb: 0.02 }, rear: { rx: 0.18, ry: 0.06, rw: 0.14, rb: 0.03 }, capB: 0.1, q: f => sstep(0.5, 0.9, f), cuts: [0.52, -0.78], topZ: [0.78, 0.75], nT: [4, 6, 9], bump: pit };
      loft(pa, tr, A, d, D); d.arches.forEach(a => rivets(k, a, 8)); tr.add(cbox(1.28, 0.03, 1.5, 0.01, null, 0), { m: T(-0.13, 0.77, 0), c: 0x121316 });
      seat(k, -0.22, 0.86, 0.36, 0.95); tr.add(cbox(0.14, 0.24, 1.46, 0.05, null, D), { m: T(0.46, 1.14, 0, 0, 0, 0.3), c: 0x17181b }); if (D) { tr.add(new THREE.TorusGeometry(0.15, 0.022, 6, 18).rotateY(Math.PI/2), { m: T(0.24, 1.22, 0.36, 0, 0, 0.35), c: 0x0f1012 }); tr.add(cyl([0.0, 0.85, 0], [0.02, 1.12, 0], 0.02, 6), { c: 0xc9ced4, k: "steel" }); tr.add(new THREE.SphereGeometry(0.05, 8, 6), { m: T(0.02, 1.15, 0), c: 0xff5a1f, k: "gloss" }); }
      // low screen, roll hoop with braces
      { const S1 = new Soup(), nz = D ? 10 : 4; grid(S1, 2, nz, (i, j) => { const t = i/2, q = j/nz*2 - 1; return [0.74 - t*0.3 - q*q*0.24*(1 - t*0.2), 1.24 + t*0.3 - q*q*0.05*t, q*(0.88 - t*0.08)]; }); weld(S1, 0.9); const g = S1.geo0(); tr.add(g, { c: 0x1d2a36, k: "glass" }); const g2 = g.clone(), id = [...g.index.array]; for (let i = 0; i < id.length; i += 3) { const t = id[i]; id[i] = id[i+1]; id[i+1] = t; } g2.setIndex(id); g2.computeVertexNormals(); tr.add(g2, { c: 0x1d2a36, k: "glass" }); }
      tr.add(bar(k, both([[0.5, 1.22, 0.9], [0.24, 1.5, 0.83], [0.42, 1.54, 0.4], [0.45, 1.55, 0]]), 0.022, 14), { c: 0x141518, k: "gloss" });
      flat(k, bar(k, both([[-0.86, 1.0, 0.72], [-0.88, 1.72, 0.7], [-0.88, 1.92, 0.52], [-0.88, 1.95, 0]]), 0.055, 26), 1); flat(k, bar(k, [[-0.88, 1.84, 0.62], [-1.5, 1.3, 0.62]], 0.045, 3), 1, null, true); if (D) { flat(k, bar(k, [[-0.88, 1.85, -0.6], [-0.86, 1.2, 0.68]], 0.04, 3), 1); tr.add(cbox(0.08, 0.12, 0.26, 0.04), { m: T(-0.82, 1.8, 0.36), c: 0x17181b, mir: true }); }
      // round eyes, small mouth, hood vent
      tr.add(skin(k, "X", [[-0.62, 0.44], [0.62, 0.44], [0.5, 0.72], [-0.5, 0.72]], 7, 3, 0.012), { c: 0xffffff, uv: "mesh", k: "gloss" }); { const z = 0.66, x = noseX(k, z, 0.8) - 0.02; addPaint(pa, A, cyl([x - 0.42, 0.98, z], [x, 0.94, z], 0.1, D ? 16 : 8, 0.165), null, true); lamp(tr, x + 0.0, 0.94, z, 0.135, D, 0.05); } tr.add(skin(k, "y", [[1.6, -0.34], [1.02, -0.4], [1.02, 0.4], [1.6, 0.34]], 4, 4, 0.012), { c: 0x55585e, uv: "vent" });
      aero(k, 2.42, 1.12, 0.28, { bow: 0.2, skirt: [-0.68, 0.76, 1.08], canard: [2.06, 0.56, 1.08] }); addPaint(pa, A, cbox(0.13, 0.12, 0.2, 0.03, null, D), T(0.56, 1.36, 1.02), true);
      for (const z of [0.6, 0.82]) tr.add(cyl([-2.235, 0.98, z], [-2.1, 0.98, z], 0.112, D ? 14 : 8), { ...BLK, mir: true }); for (const z of [0.6, 0.82]) k.tail.add(cyl([-2.25, 0.98, z], [-2.12, 0.98, z], 0.082, D ? 14 : 8), { mir: true }); if (D) tr.add(skin(k, "N", rect(-0.22, 0.22, 0.86, 1.02), 1, 1, 0.02), { c: 0xffffff, uv: "plate", k: "gloss" }); tr.add(cbox(0.4, 0.05, 1.3, 0.015, v => { if (v.x < 0) v.y += 0.14; }, D), { m: T(-2.16, 0.34, 0), ...(k.D ? CB : { c: 0x060607 }) }); for (const z of [0.1]) tr.add(cyl([-2.44, 0.56, z], [-2.1, 0.52, z], 0.075, D ? 12 : 6), { ...CHR, mir: true }); if (D) tr.add(new THREE.CircleGeometry(0.062, 10).rotateY(-Math.PI/2), { m: T(-2.443, 0.56, 0.1), c: 0x040404, mir: true });
      carWing(k, { x: -2.1, y: 2.06, len: 0.66, w: 2.3, h: 0.82, post: [0.5], px: 0.3 });
    },
    bigrig(k) {
      const { D, tr, pa, A } = k; k.bump = 0; k.twW = 0.4; k.chW = 0.42; k.noGuts = true;
      const d = { xF: 2.62, xR: -0.96, mid: 1.1, tl: 0.05, tt: 0.05, r: 0.13, crease: 0.03, creaseY: 1.3, w: sp([[-0.96, 1.16], [0.5, 1.16], [1.0, 1.14], [1.72, 1.36], [2.3, 1.26], [2.62, 1.08]]),
        ys: sp([[-0.96, 1.72], [0.6, 1.68], [1.1, 1.64], [1.72, 1.72], [2.25, 1.58], [2.62, 1.2]]), yc: sp([[-0.96, 1.9], [0.7, 2.02], [1.6, 1.98], [2.4, 1.9], [2.62, 1.84]]), b: sp([[-0.96, 0.62], [0, 0.42], [2.2, 0.42], [2.62, 0.48]]),
        arches: [{ x: 1.72, y: 0.74, rx: 0.92, ry: 0.82, fl: 0.08, fw: 0.2 }], front: { rx: 0.14, ry: 0.06, rw: 0.14, rb: 0.02 }, rear: { rx: 0.03, ry: 0.0, rw: 0.02 }, capB: 0.06, q: f => sstep(0.5, 0.66, f), nT: [4, 7, 11] };
      loft(pa, tr, A, d, D);
      const P = [[0.7, 1.9], [0.36, 2.86], [-0.68, 2.98], [-0.95, 1.8]], cab = { prof: P, base: 1.7, w: sp([[-0.95, 1.08], [0, 1.1], [0.7, 1.04]]), tum: 0.08, tumC: 0.05, r: 0.13, crown: 0.06, pr: 0.2, bow: sp([[-0.95, -0.04], [-0.6, 0], [0.3, 0.02], [0.7, 0.14]]) };
      loft(pa, tr, A, cab, D); winTop(tr, cab, P[0], P[1], 0.2, 0.84, 0.94, 0.92, D); if (D) tr.add(cbox(0.04, 0.62, 0.05, 0.01, null, 0), { m: T(0.7, 2.4, 0, 0, 0, 0.34), c: 0x121316 }); winSide(tr, cab, 2.1, 2.62, -0.24, 0.5, -0.24, 0.3, D); winTop(tr, cab, P[2], P[3], 0.2, 0.56, 0.6, 0.6, D);
      addPaint(pa, A, cbox(0.34, 0.04, 2.0, 0.015, v => { v.x -= v.z*v.z*0.08; v.y -= Math.max(0, v.x)*0.7; }, D), T(0.6, 2.84, 0)); for (const z of [0, 0.36, 0.72]) tr.add(cbox(0.14, 0.07, 0.12, 0.03, null, D ? 1 : 0), { m: T(0.2, 3.0 - z*0.03, z), c: 0xffa53a, k: "lamp", mir: z > 0 });
      // chrome: grille, bumper, stacks, tanks, steps, horns
      tr.add(skin(k, "X", rect(-0.62, 0.62, 0.86, 1.78), 5, 5, 0.012), BLK); if (D) for (let i = 0; i < 9; i++) tr.add(skin(k, "X", rect(-0.56, 0.56, 0.92 + i*0.095, 0.955 + i*0.095), 4, 1, 0.03), CHR); else tr.add(skin(k, "X", rect(-0.54, 0.54, 0.92, 1.74), 2, 3, 0.03), { c: 0xffffff, uv: "vent", k: "alu" }); if (D) for (const z of [0.62]) tr.add(cbox(0.06, 0.98, 0.05, 0.015), { m: T(2.68, 1.32, z), ...CHR, mir: true });
      tr.add(cbox(0.16, 0.34, 2.44, 0.06, v => { v.x -= v.z*v.z*0.1; }, D), { m: T(2.78, 0.6, 0), ...CHR }); for (const z of [0.38, 0.62]) lamp(tr, 2.87 - z*z*0.1, 0.6, z, 0.075, D); tr.add(skin(k, "X", rect(0.72, 1.0, 0.94, 1.18), 2, 2, 0.014), { ...BLK, mir: true }); tr.add(skin(k, "X", rect(0.75, 0.97, 0.97, 1.15), 2, 1, 0.03), { c: 0xfff6e0, k: "lamp", uv: "lens", mir: true });
      for (const z of [0.92]) { tr.add(cyl([-1.14, 0.86, z], [-1.14, 2.6, z], 0.1, D ? 14 : 7), { ...CHR, mir: true }); tr.add(cyl([-1.14, 1.3, z], [-1.14, 2.2, z], 0.135, D ? 14 : 7), { c: 0xaab0b7, k: "alu", mir: true }); tr.add(bar(k, [[-1.14, 2.6, z], [-1.14, 3.0, z], [-1.2, 3.2, z], [-1.38, 3.36, z]], 0.1, 8), { ...CHR, mir: true }); if (D) tr.add(new THREE.SphereGeometry(0.088, 8, 5), { m: T(-1.38, 3.36, z), c: 0x050506, mir: true }); }
      tr.add(cyl([0.72, 0.62, 1.02], [-0.52, 0.62, 1.02], 0.23, D ? 16 : 8), { ...CHR, mir: true }); if (D) { for (const x of [0.5, -0.3]) tr.add(cyl([x - 0.03, 0.62, 1.02], [x + 0.03, 0.62, 1.02], 0.24, 16), { c: 0x222428, mir: true }); tr.add(cyl([0.1, 3.0, 0.5], [0.5, 3.03, 0.5], 0.03, 8, 0.07), { ...CHR }); tr.add(cyl([0.1, 3.0, -0.5], [0.4, 3.03, -0.5], 0.03, 8, 0.07), { ...CHR }); tr.add(cbox(0.08, 0.42, 0.2, 0.03), { m: T(0.72, 2.36, 1.3), ...CHR, mir: true }); tr.add(cyl([0.62, 2.5, 1.06], [0.72, 2.5, 1.28], 0.02, 5), { ...CHR, mir: true }); tr.add(cyl([0.62, 2.22, 1.06], [0.72, 2.22, 1.28], 0.02, 5), { ...CHR, mir: true }); }
      // rear frame, deck plate, fifth wheel, tail
      tr.add(cbox(1.8, 0.2, 0.14, 0.02, null, D), { m: T(-1.82, 1.0, 0.36), c: 0x2a2d32, k: "satin", mir: true }); for (const x of D ? [-1.3, -1.9, -2.6] : [-2.6]) tr.add(cbox(0.12, 0.16, 0.8, 0.02, null, D), { m: T(x, 1.0, 0), c: 0x2a2d32 }); tr.add(cbox(0.6, 0.03, 0.96, 0.01, null, D ? 1 : 0), { m: T(-1.3, 1.12, 0), c: 0xaab2bb, k: "alu", uv: "carbon" }); tr.add(cyl([-1.9, 1.1, 0], [-1.9, 1.19, 0], 0.4, D ? 20 : 10), { c: 0x3a3d42, k: "steel" }); tr.add(cbox(0.44, 0.1, 0.12, 0.01, null, 0), { m: T(-2.24, 1.15, 0), c: 0x121316 });
      tr.add(cbox(0.08, 0.26, 1.3, 0.02, null, D), { m: T(-2.72, 0.96, 0), ...CHR }); k.tail.add(cbox(0.04, 0.12, 0.26, 0.02, null, D), { m: T(-2.775, 0.98, 0.44), mir: true }); if (D) { tr.add(cbox(0.02, 0.15, 0.42, 0.01), { m: T(-2.77, 0.97, 0), c: 0xffffff, uv: "plate", k: "gloss" }); for (const [q, c] of [[0.18, 0xe0221b], [0, 0x2a7fff], [-0.18, 0xf2c418]]) tr.add(bar(k, [[-1.0, 1.7, q], [-1.24, 1.42, q*1.5], [-1.4, 1.5, q*1.6], [-1.62, 1.14, q]], 0.022, 9), { c, k: "gloss" }); }
      carWing(k, null);
    },
    ratrod(k) {
      const { D, tr, pa, A } = k; k.bump = 0; k.noGuts = k.noTower = k.noBox = true; k.chW = 0.36; const st = { c: 0x4a4e55, k: "steel" };
      // tiny chopped cab
      const P = [[-0.02, 0.62], [-0.02, 1.42], [-0.16, 1.98], [-0.98, 2.02], [-1.12, 1.36], [-1.1, 0.62]], cab = { prof: P, base: 0.56, w: sp([[-1.12, 0.78], [-0.5, 0.82], [0, 0.74]]), tum: 0.0, tumC: 0.055, r: 0.13, crown: 0.05, pr: 0.13, bow: sp([[-1.12, -0.08], [-0.9, 0], [-0.2, 0], [0, 0.05]]) };
      loft(pa, tr, A, cab, D); winTop(tr, cab, P[1], P[2], 0.16, 0.8, 0.86, 0.86, D); winTop(tr, cab, P[3], P[4], 0.24, 0.74, 0.6, 0.6, D); winSide(tr, cab, 1.44, 1.82, -0.84, -0.26, -0.8, -0.3, D);
      // cowl, frame rails
      const d = { xF: 0.62, xR: -0.1, mid: 1.0, tl: 0.05, tt: 0.05, r: 0.12, w: sp([[-0.1, 0.74], [0.62, 0.56]]), ys: sp([[-0.1, 1.36], [0.62, 1.24]]), yc: sp([[-0.1, 1.42], [0.62, 1.3]]), b: sp([[-0.1, 0.62], [0.62, 0.66]]), front: { rx: 0.05, ry: 0.03, rw: 0.03 }, rear: { rx: 0.02, ry: 0, rw: 0 }, nT: [2, 4, 6] }; loft(pa, tr, A, d, D);
      flat(k, bar(k, [[2.36, 0.72, 0.26], [1.6, 0.6, 0.32], [-0.9, 0.58, 0.42], [-1.3, 0.92, 0.42], [-1.8, 0.98, 0.42], [-2.4, 0.82, 0.4]], 0.075, 18), 3, null, true); for (const x of [2.3, -2.36]) flat(k, bar(k, [[x, x > 0 ? 0.71 : 0.83, -0.36], [x, x > 0 ? 0.71 : 0.83, 0.36]], 0.06, 2), 3);
      // the engine sits out in the open
      v8(k, 1.14, 1.08, { fan: 1, end: i => [0.98 - i*0.2, 0.84 + i*0.0, 0.98] }); blower(k, 1.14, 1.38, 0, 1.0);
      // grille shell, stalk lamps, front axle
      addPaint(pa, A, plate([[-0.34, 0], [0.34, 0], [0.4, 0.24], [0.38, 0.74], [0.2, 0.9], [-0.2, 0.9], [-0.38, 0.74], [-0.4, 0.24]], 0.2, 0.03, D), T(1.98, 0.66, 0, 0, Math.PI/2, 0)); tr.add(plate([[-0.27, 0.08], [0.27, 0.08], [0.32, 0.26], [0.3, 0.7], [0.16, 0.81], [-0.16, 0.81], [-0.3, 0.7], [-0.32, 0.26]], 0.02, 0.004, D ? 1 : 0), { m: T(2.12, 0.66, 0, 0, Math.PI/2, 0), c: 0x0a0b0c }); if (D) for (let i = -3; i <= 3; i++) tr.add(cbox(0.03, 0.62 - Math.abs(i)*0.035, 0.02, 0.006, null, 0), { m: T(2.14, 1.1, i*0.08), ...CHR }); if (D) { tr.add(cyl([1.98, 1.56, 0], [1.98, 1.64, 0], 0.06, 10), CHR); tr.add(cyl([1.94, 1.66, 0], [2.02, 1.66, 0], 0.05, 10), CHR); }
      for (const z of [0.5]) { tr.add(cyl([2.0, 1.02, 0.36], [2.02, 1.12, z], 0.022, 5), { ...CHR, mir: true }); tr.add(cyl([1.86, 1.16, z], [2.1, 1.16, z], 0.07, D ? 14 : 8, 0.135), { ...CHR, mir: true }); lamp(tr, 2.09, 1.16, z, 0.115, D); }
      tr.add(cyl([2.0, 0.54, -0.86], [2.0, 0.54, 0.86], 0.045, D ? 8 : 5), CHR); tr.add(cyl([-1.5, 0.86, -0.7], [-1.5, 0.86, 0.7], 0.09, D ? 10 : 6), st); tr.add(new THREE.SphereGeometry(0.2, D ? 12 : 6, D ? 8 : 4), { m: T(-1.5, 0.86, 0), ...st }); if (D) tr.add(cyl([0.6, 0.7, 0], [-1.35, 0.84, 0], 0.05, 8), st);
      // short bed: painted sides, timber floor, round fuel drum, milk-can spare parts
      addPaint(pa, A, cbox(1.1, 0.34, 0.05, 0.015, null, D), T(-1.82, 1.32, 0.56), true); addPaint(pa, A, cbox(0.05, 0.34, 1.16, 0.015, null, D), T(-2.38, 1.32, 0)); for (let i = 0; i < (D ? 6 : 1); i++) tr.add(cbox(1.1, 0.03, D ? 0.165 : 1.08, 0.006, null, 0), { m: T(-1.82, 1.17, D ? -0.46 + i*0.184 : 0), c: [0x8a5a30, 0x7a4e2a, 0x946238][i % 3] });
      tr.add(cyl([-1.94, 1.42, -0.46], [-1.94, 1.42, 0.46], 0.22, D ? 16 : 8), { c: ANO.ratrod, k: "gloss" }); if (D) for (const z of [-0.26, 0.26]) tr.add(cyl([-1.94, 1.42, z - 0.025], [-1.94, 1.42, z + 0.025], 0.232, 16), { c: 0x060607 }); tr.add(cyl([-1.42, 1.18, 0.28], [-1.42, 1.56, 0.28], 0.13, D ? 12 : 6), { c: 0xaab0b7, k: "alu" });
      tr.add(cbox(1.06, 0.28, 0.02, 0.005, null, 0), { m: T(-1.82, 1.33, 0.526), c: 0x5a3a22, mir: true }); tr.add(cyl([-2.45, 1.3, 0.42], [-2.4, 1.3, 0.42], 0.1, D ? 12 : 8), { ...BLK, mir: true }); k.tail.add(cyl([-2.46, 1.3, 0.42], [-2.4, 1.3, 0.42], 0.075, D ? 12 : 8), { mir: true }); if (D) { tr.add(cbox(0.02, 0.14, 0.4, 0.01), { m: T(-2.42, 1.3, 0), c: 0xffffff, uv: "plate", k: "gloss" }); tr.add(cbox(0.1, 0.12, 0.05, 0.02), { m: T(-0.1, 1.56, 0.95), ...CHR, mir: true }); tr.add(cyl([-0.08, 1.46, 0.76], [-0.1, 1.54, 0.93], 0.014, 5), { ...CHR, mir: true }); }
      carWing(k, null);
    },
  });
  // paint sheet extents and where the graphics go
  const LAY = {
    sct: { x0: -3.6, x1: 3.5, zm: 1.62, y0: 0.7, y1: 2.65, yref: 1.95, zE: 1.35, style: "slash", num: [-0.1, 1.42, 0.62], roof: [-0.42, 0.95], hood: [1.86, 0.2, "GRIZZLY GRIP"], tail: [-2.95, 0.3], sides: [[-1.95, 1.8, 0.17, "TORQ"], [2.0, 1.42, 0.13, "OHMZILLA"], [0.9, 1.25, 0.0, ""]], doors: [-0.72, 0.62, 0.8], arches: [[1.45, 0.8, 1.0, 0.86], [-1.4, 0.8, 1.0, 0.86]], hoodL: [0.98, 2.35, 0.95] },
    rally: { x0: -3.4, x1: 3.2, zm: 1.36, y0: 0.3, y1: 2.15, yref: 1.45, zE: 1.05, style: "rally", num: [0.02, 0.95, 0.6], roof: [-0.78, 0.6], hood: [1.42, 0, ""], tail: [-2.6, 0], sides: [[-1.8, 1.32, 0.12, "VOLTIK"], [0.02, 0.5, 0.12, "GRIZZLY GRIP"], [1.42, 1.33, 0.09, "TORQ"]], doors: [-0.5, 0.78, 0.45], arches: [[1.4, 0.6, 0.77, 0.68], [-1.35, 0.6, 0.75, 0.68]], hoodL: [1.0, 2.05, 0.92] },
    monster: { x0: -3.6, x1: 3.2, zm: 1.36, y0: 2.0, y1: 3.75, yref: 3.0, zE: 1.0, style: "flame", num: [-0.02, 2.56, 0.6], roof: [-0.15, 0.62], hood: [2.05, 0.22, "MUDZILLA"], tail: [-2.8, 0.3, "MUDZILLA"], sides: [[-1.7, 2.86, 0.14, "TORQ"], [1.6, 2.86, 0.13, "OHMZILLA"]], doors: [-0.6, 0.66, 2.12], arches: [[1.55, 1.55, 1.16, 1.18], [-1.55, 1.55, 1.16, 1.18]], hoodL: [0.96, 2.4, 0.85] },
    stadium: { x0: -3.3, x1: 2.8, zm: 1.08, y0: 0.5, y1: 2.15, yref: 1.5, zE: 0.8, style: "bolt", num: [-0.12, 1.08, 0.5], roof: [-0.33, 0.6], hood: [0.92, 0.0, ""], tail: [-2.51, 0.17], sides: [[-1.6, 1.32, 0.2, "VOLTIK"], [1.25, 0.9, 0.12, "TORQ"]], doors: [-0.62, 0.42, 0.62], hoodL: [0.88, 2.2, 0.36] },
    buggy: { x0: -2.4, x1: 2.6, zm: 1.05, y0: 0.44, y1: 1.72, yref: 1.05, zE: 0.5, style: "shard", num: [0.15, 0.72, 0.32], roof: [0.1, 0.42], hood: [1.5, 0, ""], tail: [-1.05, 0.0], sides: [[-0.95, 1.2, 0.13, "VOLTIK"], [1.25, 0.72, 0.1, "APEX"]] },
    truggy: { x0: -2.9, x1: 3.1, zm: 1.2, y0: 0.56, y1: 2.15, yref: 1.4, zE: 0.6, style: "shard2", num: [0.15, 0.98, 0.38], roof: [0.12, 0.52], hood: [1.8, 0, ""], tail: [-1.3, 0.0], sides: [[-1.45, 1.1, 0.14, "TORQ"], [1.5, 0.95, 0.12, "APEX"]] },
    // sw: has flat colour swatches in the rear left corner of the sheet
    baja: { sw: 1, x0: -3.9, x1: 3.8, zm: 1.76, y0: 0.88, y1: 2.9, yref: 2.1, zE: 1.45, style: "dune", num: [-0.14, 1.5, 0.66], roof: [-0.2, 0.9], hood: [2.2, 0.2, "MUDZILLA"], tail: [-3.05, 0.2], sides: [[-1.95, 2.08, 0.15, "TORQ"], [1.42, 2.06, 0.12, "OHMZILLA"]], doors: [-0.72, 0.56, 0.98], arches: [[1.6, 0.92, 1.12, 1.02], [-1.65, 0.92, 1.12, 1.02]], hoodL: [1.02, 2.5, 1.0] },
    rail: { sw: 1, x0: -2.4, x1: 3.3, zm: 1.0, y0: 0.6, y1: 1.72, yref: 1.4, zE: 0.6, style: "shard2", num: [0.02, 1.1, 0.42], roof: [-0.05, 0.62], hood: [1.7, 0, ""], tail: [-1.3, 0], sides: [[0.86, 1.06, 0.14, "VOLTIK"], [1.95, 0.96, 0.11, "APEX"]] },
    muscle: { sw: 1, x0: -4.0, x1: 3.6, zm: 1.6, y0: 0.38, y1: 2.25, yref: 1.5, zE: 1.2, style: "hockey", num: [0.0, 1.0, 0.54], roof: [-0.5, 0.8], hood: [2.3, 0, ""], tail: [-2.36, 0], sides: [[-0.78, 0.72, 0.13, "TORQ"], [2.36, 0.72, 0.09, "OHMZILLA"]], doors: [-0.6, 0.62, 0.52], arches: [[1.6, 0.66, 0.86, 0.74], [-1.5, 0.72, 0.92, 0.86]], hoodL: [0.72, 2.5, 1.08] },
    hyper: { sw: 1, x0: -3.6, x1: 3.5, zm: 1.62, y0: 0.24, y1: 1.98, yref: 1.35, zE: 1.2, style: "blade", num: [0.18, 0.8, 0.5], roof: [-0.12, 0.62], hood: [2.2, 0, ""], tail: [-2.3, 0], sides: [[-1.55, 1.42, 0.0, "VOLTIK"], [1.7, 1.33, 0.08, "APEX"]], doors: [-0.3, 0.86, 0.4], arches: [[1.68, 0.6, 0.78, 0.68], [-1.5, 0.66, 0.82, 0.74]] },
    formula: { sw: 1, x0: -2.9, x1: 3.6, zm: 1.14, y0: 0.26, y1: 1.76, yref: 1.05, zE: 0.6, style: "gp", num: [0.1, 0.66, 0.34], roof: [1.42, 0.34], hood: [2.3, 0, ""], tail: [-2.0, 0], sides: [[-0.85, 0.66, 0.16, "VOLTIK"], [-1.2, 1.02, 0.1, "TORQ"], [1.35, 0.78, 0.1, "APEX"]] },
    layerup: { sw: 1, x0: -2.9, x1: 3.6, zm: 1.14, y0: 0.26, y1: 1.76, yref: 1.05, zE: 0.6, style: "xlayerup", num: [1.35, 0.64, 0.28], roof: [1.48, 0.3], hood: [2.3, 0, ""], tail: [-2.0, 0], sides: [[-0.12, 0.68, 0.105, "LAYERUPPRINTS.COM"]] },
    supra: { sw: 1, x0: -3.8, x1: 3.7, zm: 1.6, y0: 0.24, y1: 1.8, yref: 1.32, zE: 1.16, style: "xsupra", num: [1.65, 0.92, 0.28], roof: [-1.4, 0], hood: [2.1, 0, ""], tail: [-2.3, 0], sides: [[-0.08, 0.68, 0.115, "LAYERUPPRINTS.COM"]], doors: [-0.55, 0.66, 0.42], arches: [[1.72, 0.6, 0.80, 0.70], [-1.5, 0.63, 0.82, 0.73]] },
    jesko: { sw: 1, x0: -3.8, x1: 3.7, zm: 1.66, y0: 0.24, y1: 1.98, yref: 1.35, zE: 1.2, style: "xjesko", num: [1.45, 0.88, 0.26], roof: [-0.2, 0.0], hood: [2.2, 0, ""], tail: [-2.3, 0], sides: [[0.06, 0.68, 0.11, "LAYERUPPRINTS.COM"]], doors: [-0.3, 0.92, 0.36], arches: [[1.72, 0.6, 0.78, 0.68], [-1.52, 0.67, 0.84, 0.75]] },
    chiron: { sw: 1, x0: -3.8, x1: 3.7, zm: 1.64, y0: 0.24, y1: 1.98, yref: 1.35, zE: 1.22, style: "xchiron", num: [1.45, 0.88, 0.26], roof: [-0.2, 0.0], hood: [2.2, 0, ""], tail: [-2.3, 0], sides: [[0.24, 0.68, 0.088, "LAYERUPPRINTS.COM"]], doors: [-0.36, 0.74, 0.38], arches: [[1.7, 0.61, 0.8, 0.7], [-1.52, 0.67, 0.85, 0.76]] },
    apollo: { sw: 1, x0: -3.9, x1: 3.9, zm: 1.68, y0: 0.24, y1: 1.92, yref: 1.14, zE: 1.24, style: "xapollo", num: [1.4, 0, 0.26], roof: [-0.2, 0.0], hood: [2.2, 0, ""], tail: [-2.3, 0], sides: [], arches: [[1.76, 0.6, 0.8, 0.7], [-1.56, 0.68, 0.86, 0.76]] },
    spyker: { sw: 1, x0: -3.8, x1: 3.8, zm: 1.64, y0: 0.24, y1: 1.94, yref: 1.22, zE: 1.2, style: "xspyker", num: [1.4, 0, 0.26], roof: [-0.2, 0.0], hood: [2.2, 0, ""], tail: [-2.3, 0], sides: [], doors: [-0.36, 0.74, 0.4], arches: [[1.76, 0.57, 0.75, 0.66], [-1.52, 0.65, 0.83, 0.73]] },
    p918: { sw: 1, x0: -3.8, x1: 3.8, zm: 1.66, y0: 0.24, y1: 1.9, yref: 1.16, zE: 1.22, style: "xp918", num: [1.4, 0, 0.26], roof: [-1.4, 0.0], hood: [2.2, 0, ""], tail: [-2.3, 0], sides: [], doors: [-0.36, 0.68, 0.38], arches: [[1.76, 0.57, 0.76, 0.67], [-1.52, 0.66, 0.84, 0.74]] },
    tuatara: { sw: 1, x0: -3.9, x1: 4.0, zm: 1.68, y0: 0.24, y1: 1.9, yref: 1.18, zE: 1.24, style: "xtuatara", num: [1.4, 0, 0.26], roof: [-0.2, 0.0], hood: [2.2, 0, ""], tail: [-2.3, 0], sides: [], doors: [-0.34, 0.78, 0.38], arches: [[1.78, 0.57, 0.77, 0.68], [-1.56, 0.66, 0.85, 0.75]] },
    daytona: { sw: 1, x0: -3.9, x1: 3.9, zm: 1.68, y0: 0.24, y1: 1.9, yref: 1.2, zE: 1.24, style: "xdaytona", num: [1.4, 0, 0.26], roof: [-1.4, 0.0], hood: [2.2, 0, ""], tail: [-2.3, 0], sides: [], doors: [-0.34, 0.66, 0.38], arches: [[1.76, 0.57, 0.76, 0.67], [-1.54, 0.66, 0.84, 0.74]] },
    thunder: { sw: 1, x0: -3.8, x1: 3.8, zm: 1.66, y0: 0.24, y1: 1.98, yref: 1.32, zE: 1.22, style: "xthunder", num: [0.06, 0.84, 0.66], roof: [-0.36, 0.82], hood: [2.04, 0, ""], tail: [-2.3, 0], sides: [[0.0, 0.86, 0.0, ""]], doors: [-0.52, 0.66, 0.44], arches: [[1.72, 0.59, 0.77, 0.69], [-1.5, 0.63, 0.81, 0.72]] },
    gt3rs: { sw: 1, x0: -3.8, x1: 3.7, zm: 1.64, y0: 0.24, y1: 2.0, yref: 1.26, zE: 1.2, style: "xgt3rs", num: [1.4, 0, 0.26], roof: [-0.2, 0.0], hood: [2.2, 0, ""], tail: [-2.3, 0], sides: [[0.08, 0.66, 0.22, "RT3 SPORT"]], doors: [-0.42, 0.72, 0.4], arches: [[1.78, 0.57, 0.75, 0.67], [-1.5, 0.66, 0.83, 0.75]] },
    volt: { sw: 1, x0: -3.7, x1: 3.6, zm: 1.6, y0: 0.22, y1: 1.98, yref: 1.3, zE: 1.2, style: "pulse", num: [0.24, 0.8, 0.46], roof: [-0.2, 0.0], hood: [1.75, 0, ""], tail: [-2.3, 0], sides: [[-1.7, 1.08, 0.15, "VOLTIK"]], arches: [[1.7, 0.62, 0.78, 0.7], [-1.6, 0.36, 0.72, 0.4]] },
    night: { sw: 1, x0: -4, x1: 3.9, zm: 1.7, y0: 0.24, y1: 1.9, yref: 1.3, zE: 1.2, style: "halftone", kx: -0.45, num: [-0.1, 0.78, 0.44], roof: [2.35, 0.5], hood: [2.2, 0, ""], tail: [-2.3, 0], sides: [[-0.5, 0.42, 0.0, ""]], doors: [-0.3, 0.7, 0.4], arches: [[1.78, 0.58, 0.78, 0.6799999999999999], [-1.62, 0.64, 0.8300000000000001, 0.74]] },
    slide: { sw: 1, x0: -3.8, x1: 3.6, zm: 1.5, y0: 0.28, y1: 2.12, yref: 1.42, zE: 1.12, style: "halftone", num: [0.06, 0.88, 0.5], roof: [-0.48, 0.74], hood: [2.02, 0.17, "SIDEWAYS"], tail: [-2.2, 0], sides: [[-0.62, 0.5, 0.1, "VOLTIK"], [2.36, 0.98, 0.09, "TORQ"]], doors: [-0.52, 0.66, 0.44], arches: [[1.62, 0.58, 0.8, 0.68], [-1.5, 0.61, 0.78, 0.7]], hoodL: [0.8, 2.62, 0.96] },
    burnout: { sw: 1, x0: -3.8, x1: 3.7, zm: 1.62, y0: 0.38, y1: 2.05, yref: 1.46, zE: 1.15, style: "flame2", num: [-0.08, 0.94, 0.5], roof: [-0.5, 0.74], hood: [2.3, 0, ""], tail: [-2.2, 0], sides: [[-2.2, 1.0, 0.0, "TORQ"], [0.5, 0.56, 0.1, "OHMZILLA"]], doors: [-0.62, 0.5, 0.5], arches: [[1.72, 0.6, 0.82, 0.7], [-1.45, 0.76, 0.96, 0.86]] },
    hauler: { sw: 1, x0: -3.4, x1: 3.6, zm: 1.5, y0: 0.3, y1: 2.2, yref: 1.3, zE: 1.1, style: "scallop", num: [-0.08, 0.8, 0.48], roof: [-0.24, 0.62], hood: [1.9, 0, ""], tail: [-2.85, 0.2, "SMOKE"], sides: [[-1.7, 1.08, 0.2, "HAULER"], [0.62, 0.52, 0.08, "TORQ"]], doors: [-0.62, 0.52, 0.42], arches: [[1.72, 0.6, 0.8, 0.7]], hoodL: [0.72, 2.4, 0.62] },
    wagon: { sw: 1, x0: -3.9, x1: 3.6, zm: 1.5, y0: 0.26, y1: 2.12, yref: 1.42, zE: 1.15, style: "retro", num: [0.06, 0.88, 0.5], roof: [-0.3, 0.0], hood: [1.6, 0.24, "SIDEWAYS"], tail: [-3.1, 0], sides: [[-0.86, 0.5, 0.1, "OHMZILLA"], [2.38, 1.12, 0.08, "TORQ"]], doors: [-0.5, 0.68, 0.42], arches: [[1.66, 0.58, 0.8, 0.68], [-1.58, 0.6, 0.78, 0.7]], hoodL: [0.86, 2.6, 0.94] },
    slayer: { sw: 1, x0: -3.7, x1: 3.6, zm: 1.68, y0: 0.28, y1: 2.24, yref: 1.44, zE: 1.2, style: "shatter", num: [0.0, 0.98, 0.52], roof: [-0.62, 0.52], hood: [2.2, 0.2, "SLAYER"], tail: [-2.2, 0], sides: [[-2.2, 1.0, 0.0, ""], [0.5, 0.64, 0.0, ""]], doors: [-0.52, 0.6, 0.62], arches: [[1.7, 0.66, 0.88, 0.76], [-1.55, 0.7, 0.88, 0.8]] },
    roadster: { sw: 1, x0: -3.2, x1: 3.2, zm: 1.4, y0: 0.26, y1: 1.45, yref: 1.22, zE: 1.0, style: "dazzle", num: [-0.04, 0.78, 0.46], roof: [-0.9, 0], hood: [1.85, 0.2, "SLIP"], tail: [-1.3, 0], sides: [[-0.62, 0.42, 0.0, ""], [1.98, 0.8, 0.08, "TORQ"]], doors: [-0.5, 0.52, 0.42], arches: [[1.45, 0.55, 0.76, 0.66], [-1.35, 0.58, 0.76, 0.67]], hoodL: [0.92, 2.1, 0.86] },
    bigrig: { sw: 1, x0: -2.5, x1: 3.9, zm: 1.5, y0: 0.4, y1: 3.1, yref: 1.75, zE: 1.15, style: "rig", num: [-0.28, 1.36, 0.6], roof: [-0.3, 0.84], hood: [1.5, 0.28, "BIG RIG"], tail: [-1.9, 0], sides: [[0.96, 1.86, 0.0, "TORQ"], [0.6, 1.02, 0.12, "OHMZILLA"]], doors: [-0.72, 0.56, 0.72], arches: [[1.72, 0.74, 0.92, 0.82]], hoodL: [0.86, 2.56, 0.7] },
    ratrod: { sw: 1, x0: -2.9, x1: 2.7, zm: 1.0, y0: 0.5, y1: 2.12, yref: 1.4, zE: 0.8, style: "patina", num: [-0.44, 0.98, 0.4], roof: [-0.58, 0.6], hood: [0.3, 0, ""], tail: [-2.5, 0], sides: [[-1.8, 1.32, 0.17, "RATROD"], [0.32, 0.9, 0.0, "TORQ"]], doors: [-0.98, -0.1, 0.66] },
    midnight: { sw: 1, x0: -3.8, x1: 3.7, zm: 1.56, y0: 0.28, y1: 2.14, yref: 1.44, zE: 1.14, style: "midnight", num: [0.06, 0.86, 0.5], roof: [-0.5, 0.74], hood: [2.3, 0.15, "MIDNIGHT"], tail: [-2.2, 0], sides: [[-0.62, 0.5, 0.1, "VOLTIK"], [2.4, 0.98, 0.08, "TORQ"]], doors: [-0.55, 0.66, 0.44], arches: [[1.64, 0.6, 0.8, 0.7], [-1.5, 0.62, 0.8, 0.72]], hoodL: [0.84, 2.6, 0.98] },
    viking: { sw: 1, x0: -3.8, x1: 3.7, zm: 1.66, y0: 0.24, y1: 1.98, yref: 1.35, zE: 1.2, style: "viking", num: [0.36, 0.74, 0.44], roof: [-0.2, 0.56], hood: [2.2, 0, ""], tail: [-2.3, 0], sides: [[-1.75, 1.34, 0.0, ""]], doors: [-0.3, 0.92, 0.36], arches: [[1.72, 0.6, 0.78, 0.68], [-1.52, 0.67, 0.84, 0.75]] },
    turbo: { sw: 1, x0: -3.8, x1: 3.7, zm: 1.6, y0: 0.24, y1: 2.1, yref: 1.36, zE: 1.16, style: "xturbo", num: [0.02, 0.8, 0.44], roof: [-0.42, 0.62], hood: [2.1, 0.15, "TURBO"], tail: [-2.3, 0], sides: [[-0.62, 0.46, 0.09, "VOLTIK"]], doors: [-0.5, 0.66, 0.42], arches: [[1.72, 0.6, 0.80, 0.70], [-1.5, 0.63, 0.82, 0.73]] },
    copper: { sw: 1, x0: -3.9, x1: 3.8, zm: 1.6, y0: 0.24, y1: 2.1, yref: 1.42, zE: 1.16, style: "xcopper", num: [-0.05, 0.86, 0.42], roof: [-0.4, 0.0], hood: [2.2, 0, ""], tail: [-2.3, 0], sides: [], doors: [-0.62, 0.72, 0.46], arches: [[1.86, 0.64, 0.84, 0.74], [-1.6, 0.7, 0.89, 0.80]] },
    fang: { sw: 1, x0: -4.3, x1: 4.2, zm: 1.7, y0: 0.24, y1: 2.4, yref: 1.5, zE: 1.24, style: "fang", num: [0.12, 0, 0.44], roof: [-0.52, 0.4], hood: [2.6, 0, ""], tail: [-2.3, 0], sides: [[0.5, 0.66, 0.2, "NITRO FANG"]], doors: [-0.1, 1.2, 0.0], arches: [[2.35, 0.46, 0.66, 0.56], [-1.62, 0.94, 1.13, 1.04]] },
    rboss: { sw: 1, x0: -3.8, x1: 3.8, zm: 1.7, y0: 0.24, y1: 2.9, yref: 1.9, zE: 1.24, kx: -0.75, ky: 0.28, style: "rboss", num: [0.12, 0, 0.44], roof: [1.9, 0], hood: [2.0, 0, ""], tail: [-2.3, 0], sides: [[-0.1, 1.72, 0.13, "ROCK BOSS"]], doors: [-0.12, 1.3, 0.44], arches: [[1.8, 0.92, 1.12, 1.02], [-1.7, 0.92, 1.11, 1.02]] },
    phantom: { sw: 1, x0: -4, x1: 4, zm: 1.7, y0: 0.24, y1: 1.9, yref: 1.2, zE: 1.24, style: "phantom", num: [0.1, 0, 0.4], roof: [-0.4, 0], hood: [2.0, 0, ""], tail: [-2.3, 0], sides: [], doors: [-0.3, 0.8, 0.4], arches: [[1.8, 0.6, 0.8, 0.7], [-1.6, 0.68, 0.87, 0.78]] },
    dbug: { sw: 1, x0: -3.4, x1: 3.4, zm: 1.6, y0: 0.24, y1: 2.9, yref: 1.6, zE: 1.2, style: "dbug", num: [0.14, 1.2, 0.46], roof: [-0.3, 0], hood: [1.8, 0, ""], tail: [-2.3, 0], sides: [], doors: [-0.5, 0.8, 0.5], arches: [[1.72, 0.66, 0.86, 0.76], [-1.4, 0.88, 1.07, 0.98]] },
    tcat: { sw: 1, x0: -3.4, x1: 3.4, zm: 1.6, y0: 0.24, y1: 2.8, yref: 1.6, zE: 1.2, style: "tcat", num: [0.0, 1.2, 0.42], roof: [0.0, 0], hood: [1.8, 0, ""], tail: [-2.3, 0], sides: [], doors: [-0.6, 0.8, 0.5], arches: [[1.75, 0.8, 1.00, 0.90], [-1.65, 0.84, 1.03, 0.94]] },
    mdog: { sw: 1, x0: -3.6, x1: 3.6, zm: 1.6, y0: 0.24, y1: 3.6, yref: 2.4, zE: 1.2, style: "mdog", num: [0.1, 2.14, 0.46], roof: [0.2, 0], hood: [2.0, 0, ""], tail: [-2.3, 0], sides: [], doors: [-0.4, 0.9, 0.5], arches: [[1.85, 1.16, 1.36, 1.26], [-1.75, 1.16, 1.35, 1.26]] },
    gghost: { sw: 1, x0: -4.1, x1: 3.9, zm: 1.6, y0: 0.24, y1: 2.6, yref: 1.4, zE: 1.2, style: "gghost", num: [-0.02, 0.96, 0.5], roof: [-0.5, 0], hood: [1.9, 0, ""], tail: [-2.3, 0], sides: [], doors: [-0.4, 0.8, 0.5], arches: [[1.66, 0.64, 0.84, 0.74], [-1.5, 0.64, 0.83, 0.74]] },
    dhop: { sw: 1, x0: -3.6, x1: 3.6, zm: 1.6, y0: 0.24, y1: 2.4, yref: 1.4, zE: 1.2, kx: -1.2, style: "dhop", num: [0.22, 1.0, 0.4], roof: [-0.3, 0], hood: [1.8, 0, ""], tail: [-2.3, 0], sides: [], doors: [-0.5, 0.6, 0.5], arches: [[1.7, 0.7, 0.90, 0.80], [-1.4, 0.92, 1.11, 1.02]] },
    falcon: { sw: 1, x0: -3.6, x1: 3.6, zm: 1.7, y0: 0.24, y1: 2.9, yref: 1.7, zE: 1.3, style: "falcon", num: [-0.1, 1.24, 0.46], roof: [-0.2, 0], hood: [2.0, 0, ""], tail: [-2.3, 0], sides: [], doors: [-0.7, 0.8, 0.5], arches: [[1.72, 0.88, 1.08, 0.98], [-1.62, 0.88, 1.07, 0.98]] },
    ridge: { sw: 1, x0: -3.6, x1: 3.6, zm: 1.7, y0: 0.24, y1: 3.4, yref: 2.2, zE: 1.3, style: "ridge", num: [0.03, 1.5, 0.4], roof: [-0.8, 0], hood: [1.7, 0, ""], tail: [-2.3, 0], sides: [], doors: [-0.6, 0.7, 0.5], arches: [[1.66, 0.98, 1.18, 1.08], [-1.6, 0.98, 1.17, 1.08]] },
    outlaw: { sw: 1, x0: -3.6, x1: 3.6, zm: 1.7, y0: 0.24, y1: 3.0, yref: 1.8, zE: 1.3, style: "outlaw", num: [-0.1, 1.54, 0.46], roof: [-0.5, 0], hood: [1.8, 0, ""], tail: [-2.3, 0], sides: [], doors: [-0.7, 0.8, 0.5], arches: [[1.68, 0.92, 1.12, 1.02], [-1.6, 0.98, 1.17, 1.08]] },
    safari911: { sw: 1, x0: -3.6, x1: 3.6, zm: 1.68, y0: 0.24, y1: 2.8, yref: 1.8, zE: 1.26, style: "xsafari911", num: [0.02, 1.42, 0.44], roof: [-0.3, 0], hood: [1.8, 0, ""], tail: [-2.3, 0], sides: [], doors: [-0.5, 0.72, 0.5], arches: [[1.68, 0.98, 0.98, 0.88], [-1.54, 1.0, 1.0, 0.9]] },
    g63: { sw: 1, x0: -4.4, x1: 3.6, zm: 1.7, y0: 0.24, y1: 3.2, yref: 2.0, zE: 1.26, style: "xg63", num: [0.15, 1.6, 0.44], roof: [-0.08, 0], hood: [1.95, 0, ""], tail: [-3.7, 0], sides: [], doors: [-0.7, 0.85, 0.5], arches: [[1.92, 1.02, 1.02, 0.94], [-1.48, 1.02, 0.98, 0.94], [-3.34, 1.02, 0.98, 0.94]] },
    broncor: { sw: 1, x0: -3.6, x1: 3.6, zm: 1.72, y0: 0.24, y1: 3.1, yref: 1.9, zE: 1.28, style: "xbroncor", num: [0.08, 1.58, 0.44], roof: [-0.2, 0], hood: [1.85, 0, ""], tail: [-2.4, 0], sides: [], doors: [-0.6, 0.8, 0.5], arches: [[1.74, 1.04, 1.14, 1.06], [-1.62, 1.06, 1.14, 1.08]] },
    rubicon: { sw: 1, x0: -3.4, x1: 3.4, zm: 1.66, y0: 0.24, y1: 2.9, yref: 1.8, zE: 1.2, style: "xrubicon", num: [0.06, 1.54, 0.42], roof: [0.6, 0], hood: [1.8, 0, ""], tail: [-2.4, 0], sides: [], doors: [-0.5, 0.75, 0.5], arches: [[1.76, 1.04, 1.08, 1.02], [-1.78, 1.04, 1.08, 1.02]] },
    viper: { sw: 1, x0: -3.8, x1: 3.9, zm: 1.7, y0: 0.24, y1: 1.95, yref: 1.2, zE: 1.28, style: "xviper", num: [0.06, 0.78, 0.42], roof: [-0.75, 0], hood: [1.95, 0, ""], tail: [-2.35, 0], sides: [], doors: [-0.65, 0.55, 0.42], arches: [[1.92, 0.6, 0.8, 0.7], [-1.56, 0.68, 0.88, 0.76]] },
    hellcat: { sw: 1, x0: -3.8, x1: 3.8, zm: 1.68, y0: 0.24, y1: 2.2, yref: 1.38, zE: 1.26, style: "xhellcat", num: [0.06, 0.96, 0.44], roof: [-0.42, 0], hood: [2.1, 0, ""], tail: [-2.4, 0], sides: [], doors: [-0.5, 0.7, 0.46], arches: [[1.82, 0.64, 0.82, 0.74], [-1.56, 0.7, 0.88, 0.8]] },
    wedge: { sw: 1, x0: -3.8, x1: 3.8, zm: 1.62, y0: 0.24, y1: 1.88, yref: 1.24, zE: 1.22, style: "retro", num: [0.12, 0.76, 0.44], roof: [-0.15, 0.48], hood: [2.15, 0.14, "WEDGE"], tail: [-2.3, 0], sides: [[-1.6, 1.0, 0.09, "VOLTIK"]], doors: [-0.36, 0.72, 0.4], arches: [[1.7, 0.54, 0.74, 0.65], [-1.52, 0.62, 0.82, 0.72]] },
  };

  const WINGTXT = { falcon: "SAND FALCON", ridge: "RIDGE RUNNER", outlaw: "OUTLAW", safari911: "SAFARI 119", g63: "K63 6X6", broncor: "BRONTO R", rubicon: "RUBBLE V8", viper: "ANACONDA V10", hellcat: "WILDCAT", dhop: "DUNE HOPPER", dbug: "DUST BUG", tcat: "TRAIL CAT", mdog: "MUD DOG", gghost: "GHOST", phantom: "PHANTOM X", fang: "NITRO FANG", rboss: "ROCK BOSS", sct: "RC RUSH", buggy: "VOLTIK", truggy: "OHMZILLA", rally: "APEX FUEL", monster: "MUDZILLA", stadium: "GRIZZLY GRIP", layerup: "LAYERUPPRINTS.COM", supra: "LAYERUPPRINTS.COM", jesko: "LAYERUPPRINTS.COM", chiron: "LAYERUPPRINTS.COM", apollo: "APOGEE PLATINUM", spyker: "STRIKER PLATINUM", p918: "819 PLATINUM", tuatara: "TARANTULA", daytona: "DAYSTAR V12", thunder: "THUNDER 95", gt3rs: "RT3 SPORT", baja: "OHMZILLA", rail: "DUNE RAIL", muscle: "TORQ", hyper: "APEX FUEL", formula: "RC RUSH", volt: "JOLT X", night: "NIGHT 24", slide: "SIDEWAYS", burnout: "BURNOUT", hauler: "SMOKE", wagon: "WAGON", slayer: "SLAYER", roadster: "SLIP", bigrig: "BIG RIG", ratrod: "RAT ROD", midnight: "MIDNIGHT", viking: "VIKING", turbo: "TURBO", copper: "COPPER", wedge: "WEDGE" };
  // ---------- livery ----------
  // look: { wheels 0-3, body 0-3 (factory gloss, satin, metallic, carbon), wing 0-2, stripe 0-3 (factory, twin stripes, checker fade, lightning) }
  const rnd = i => { const v = Math.sin(i*127.1 + 11.7)*43758.5453; return v - Math.floor(v); }, NOLOOK = { wheels: 0, body: 0, wing: 0, stripe: 0, glow: 0, paint: 0, kit: 0 }, cleanLook = l => { const g = (n, m) => { const v = l && l[n] | 0; return v > 0 && v <= m ? v : 0; }; return l ? { wheels: g("wheels", 15), body: g("body", 5), wing: g("wing", 2), stripe: g("stripe", 6), glow: g("glow", 9), paint: g("paint", 30), kit: g("kit", 22), main: g("main", COLORS.length), trim: g("trim", COLORS.length) } : NOLOOK; };
  // the two colours a player picks. look.trim: stripe colour, look.main: body colour of the cars in OWN_BODY (0 = how the car came; the others use the colour itself as body). mate: a second shade that goes with a stripe colour
  const pickHex = n => n ? COLORS[n - 1] : null, mate = q => { const h = new THREE.Color(q).getHSL({}, THREE.SRGBColorSpace), l = h.l < 0.1 ? 0.36 : h.l > 0.42 ? h.l*0.66 : h.l + 0.24; return "#" + new THREE.Color().setHSL(h.h, h.s*0.95, l, THREE.SRGBColorSpace).getHexString(); };
  // ---------- prizes from the story bosses: paint jobs (look.paint) and body kits (look.kit), both numbered by chapter ----------
  // base, second and extra colour; null = keep the colour the player picked. light: dark letters go on it
  const PAINTS = [null,
    { }, { b: "#e8743b", s: "#4a2a5e", a: "#ffd27a" }, { b: "#8fc7ea", s: "#ffffff", a: "#1c5fa8", light: 1 }, { b: "#121318", s: "#ffffff", a: "#ff2fa0" }, { b: "#5b6f80", s: "#f4f6f7", a: "#c81e2b" }, { b: "#f5b800", s: "#15171c", a: "#15171c", light: 1 }, { b: "#0d0f1c", s: "#22e6ff", a: "#ff2fa0" }, { b: "#f6f4ee", s: "#15171c", a: "#d9a21b", light: 1 },
    { b: "#efe0bd", s: "#5a2d1a", a: "#e0531f", light: 1 }, { b: "#2b3442", s: "#ffe14a", a: "#8fb4e0" }, { b: "#4fb4e6", s: "#ffffff", a: "#0f4f9a" }, { b: "#d8232f", s: "#fff6e2", a: "#f2b61f" }, { b: "#101114", s: "#efeee6", a: "#7a1fd0" }, { b: "#3a3e44", s: "#24272c", a: "#e02d1b" }, { b: "#1c1030", s: "#7dff3a", a: "#c04bff" }, { b: "#0f7a4a", s: "#f0b429", a: "#c81e1e" }, { b: "#0b5a3c", s: "#f0c04a", a: "#ff4a3a" }, { b: "#160a3a", s: "#ffffff", a: "#ff5ad0" },
    { b: "#141517", s: "#e2b04a", a: "#c98f2c" }, { b: "#5a22e0", s: "#f1f3f6", a: "#15171c" }, { b: "#17141f", s: "#a04bff", a: "#d9b3ff" }, { b: "#151212", s: "#ff7a1a", a: "#ffd257" }, { b: "#ffd24a", s: "#fff3b0", a: "#15171c", light: 1 },      // 19-22 crates, 23 = 24K Gold Chrome
    { b: "#f6f7fa", s: "#c8102e", a: "#122b66", light: 1 }, { b: "#19d3f3", s: "#ff2fa0", a: "#ffe14a" }, { b: "#6cc5f0", s: "#ff6614", a: "#15171c", light: 1 }, { b: "#0b5e40", s: "#f5c542", a: "#101414" }, { b: "#0d101a", s: "#19e3ff", a: "#ff2fa0" }, { b: "#f6f2f5", s: "#f58fb8", a: "#2a1822", light: 1 }, { b: "#15171c", s: "#e01e2b", a: "#2a2e36" }];      // 24-30 custom dream liveries
  // draws one paint job over the plain colour. top: seen from above, otherwise a side. u runs tail (0) to nose (1), v goes 0-1 across the top or bottom to top on a side
  function drawPaint(c, n, top, A, base, sec, acc) {
    const W = A.x1 - A.x0, h0 = top ? -A.zm : A.y0, HH = top ? 2*A.zm : A.y1 - A.y0, X = u => A.x0 + u*W, Y = v => top ? h0 + v*HH : -(h0 + v*HH), sg = top ? 1 : -1;
    const P = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach(([u, v], i) => i ? c.lineTo(X(u), Y(v)) : c.moveTo(X(u), Y(v))); c.closePath(); c.fill(); }, dot = (u, v, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(X(u), Y(v), r, 0, 7); c.fill(); };
    const L = (pts, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = c.lineCap = "round"; c.beginPath(); pts.forEach(([u, v], i) => i ? c.lineTo(X(u), Y(v)) : c.moveTo(X(u), Y(v))); c.stroke(); }, bar = (a, b, col) => P([[a, 0], [b, 0], [b, 1], [a, 1]], col), row = (a, b, col) => P([[0, a], [1, a], [1, b], [0, b]], col);
    const star = (x, y, r, col, k = 5, q = 0.42) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < k*2; i++) { const a = i*Math.PI/k - Math.PI/2, d = i & 1 ? r*q : r; c.lineTo(x + Math.cos(a)*d, y + Math.sin(a)*d); } c.closePath(); c.fill(); };
    const bolt = (u, v, s, col) => { const q = top ? 0.6 : 1; P([[0.02, 0.5], [-0.05, 0.02], [0, 0.04], [-0.03, -0.5], [0.05, 0.12], [0.0, 0.1]].map(([a, b]) => [u + a*s, v + b*s*q]), col); };
    if (n === 1) { for (let i = 0; i < 90; i++) { const u = rnd(i), v = top ? (i & 1 ? rnd(i + 200)*0.2 : 1 - rnd(i + 200)*0.2) : rnd(i + 200)**2*0.75, r = 0.05 + rnd(i + 90)*0.16; dot(u, v, r, ["#5a3a1e", "#6e4826", "#452b15"][i % 3]); if (i % 3 === 0) L([[u, v], [u - 0.03 - rnd(i + 7)*0.05, v + (top ? 0 : 0.18)]], "#5a3a1e", r*0.5); } if (!top) row(-0.1, 0.14, "#4c3018"); }
    else if (n === 2) { if (top) { const g = c.createLinearGradient(X(0), 0, X(1), 0); g.addColorStop(0, "#4a2a6e"); g.addColorStop(.45, "#d8486a"); g.addColorStop(1, "#ffb347"); c.fillStyle = g; c.fillRect(-9, -9, 18, 18); dot(0.8, 0.5, HH*0.2, "#ffe39a"); } else { const g = c.createLinearGradient(0, Y(0), 0, Y(1)); g.addColorStop(0, "#ffb347"); g.addColorStop(.45, "#e8604a"); g.addColorStop(1, "#5a2f7a"); c.fillStyle = g; c.fillRect(-9, -9, 18, 18); dot(0.72, 0.42, HH*0.17, "#ffe39a"); P([[0, 0], [0, .42], [.1, .42], [.13, .28], [.22, .28], [.25, .5], [.36, .5], [.4, .24], [.55, .22], [.58, .36], [.64, .36], [.68, .2], [.85, .2], [.88, .3], [1, .3], [1, 0]], "#6b2a3a"); P([[0, 0], [0, .2], [.18, .16], [.3, .24], [.5, .12], [.75, .16], [1, .1], [1, 0]], "#3a1a2c"); } }
    else if (n === 3) { if (!top) { P([[0, 0], [0, .3], [.1, .62], [.2, .3], [.32, .72], [.45, .28], [.58, .58], [.7, .26], [.84, .5], [1, .2], [1, 0]], "#2f78b8"); for (const [u, v] of [[.1, .62], [.32, .72], [.58, .58], [.84, .5]]) P([[u, v], [u + .035, v - .13], [u + .012, v - .1], [u - .01, v - .15], [u - .035, v - .12]], "#ffffff"); row(-0.1, 0.1, "#ffffff"); } for (let i = 0; i < 70; i++) { const x = X(rnd(i + 3)), y = Y(rnd(i + 60)), r = 0.02 + rnd(i + 8)*0.05; if (i % 5) { c.fillStyle = "#fff"; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } else star(x, y, r*2.4, "#ffffff", 6, 0.3); } }
    else if (n === 4) { const col = ["#ff2f6d", "#ff8a1f", "#ffe14a", "#39e66b", "#22c8ff", "#a04bff"]; for (let i = 0; i < 30; i++) { const u = 0.02 + i*0.0325, m = 0.2 + 0.7*Math.abs(Math.sin(i*1.7)*Math.cos(i*0.6 + 1)), k = top ? 0.46*m : 0.75*m; for (let j = 0; j < k*18; j++) for (const s of top ? [-1, 1] : [1]) { const v = top ? 0.5 + s*(0.02 + j/18*0.98) : 0.06 + j/18; P([[u, v], [u + 0.024, v], [u + 0.024, v + s*0.036], [u, v + s*0.036]], col[Math.floor(i/5)]); } } }
    else if (n === 5) { if (top) { for (const s of [0, 1]) dot(0.86, s ? 0.78 : 0.22, 0.09, "#101317"); P([[.1, .5], [.3, .42], [.42, .5], [.3, .58]], "#44545f"); } else { P([[0, 0], [0, .3], [.4, .4], [.8, .42], [1, .5], [1, 0]], sec); P([[.72, .16], [.8, .34], [1.02, .46], [1.02, .1]], "#8c0f1a"); for (let i = 0; i < 7; i++) { const u = .745 + i*.038, a = .23 + i*.034; P([[u, a + .035], [u + .036, a + .06], [u + .02, a - .06]], "#ffffff"); P([[u + .01, .13 - i*.004], [u + .044, .13 - i*.004], [u + .028, .23]], "#ffffff"); } dot(.83, .6, .1, "#ffffff"); dot(.84, .6, .055, "#101317"); for (let i = 0; i < 4; i++) L([[.6 - i*.028, .36], [.59 - i*.028, .58]], "#2c3843", 0.04); } }
    else if (n === 6) { const q = 0.075; for (let i = -4; i < 18; i++) { const a = i*q*1.6; if (top) { P([[a, 0], [a + q*.8, 0], [a + q*.8 + .06, .2], [a + .06, .2]], sec); P([[a, 1], [a + q*.8, 1], [a + q*.8 + .06, .8], [a + .06, .8]], sec); } else P([[a, 0], [a + q*.8, 0], [a + q*.8 + .06, .36], [a + .06, .36]], sec); } if (top) { row(.2, .225, sec); row(.775, .8, sec); } else row(.36, .4, sec); }
    else if (n === 7) { for (let i = 0; i < 9; i++) { const v = top ? i/8 : i/11, w = i % 3 ? 0.016 : 0.04, col = i % 2 ? sec : acc; L([[0, v], [.25 + rnd(i)*.2, v], [.33 + rnd(i)*.2, v + (top && v > .5 ? -.1 : .1)], [1, v + (top && v > .5 ? -.1 : .1)]], col, w); } if (!top) { for (let i = 0; i < 16; i++) { const u = .02 + i*.028, h = .3 + rnd(i + 30)*.35; P([[u, .1], [u + .025, .1], [u + .025, h], [u, h]], "#191d38"); for (let j = 0; j < 5; j++) if (rnd(i*7 + j) > .4) dot(u + .012, .14 + j*.07, .022, j % 2 ? "#ffd76a" : sec); } } }
    else if (n === 8) { const q = 0.17; for (let i = 0; i < W/q; i++) for (let j = 0; j < HH/q; j++) { const t = cl(1.25 - i*q/W*2.1); if ((i + j) % 2 || t <= 0.05) continue; const z = q*Math.min(1, t); c.fillStyle = sec; c.fillRect(A.x0 + i*q + (q - z)/2, (top ? -A.zm : -A.y1) + j*q + (q - z)/2, z, z); } if (top) { row(.4, .6, acc); row(.44, .56, base); row(.47, .53, acc); } else { P([[.3, .2], [1, .34], [1, .46], [.3, .3]], acc); star(X(.62), Y(.6), .17, acc); } }
    else if (n === 9) { const col = ["#f2a51f", "#e0531f", "#b5261c", "#5a2d1a"]; col.forEach((q, i) => { if (top) { const a = .3 + i*.05; row(a, a + .05, q); row(1 - a - .05, 1 - a, q); } else { const o = i*.085; P([[0, .56 - o], [.4, .56 - o], [.62, .36 - o], [1, .36 - o], [1, .275 - o], [.6, .275 - o], [.38, .475 - o], [0, .475 - o]], q); } }); for (const u of top ? [.86, .92] : [.7, .77]) P([[u, .5], [u + .055, top ? .4 : .62], [u + .055, top ? .6 : .38]], "#5a2d1a"); }
    else if (n === 10) { for (let i = 0; i < 46; i++) dot(rnd(i + 1), top ? rnd(i + 70) : .5 + rnd(i + 70)*.55, .16 + rnd(i + 20)*.26, ["#3c4759", "#4d5a70", "#222a36", "#323c4c"][i % 4]); for (const [u, v, s] of top ? [[.2, .3, .8], [.55, .7, .9], [.82, .35, .7]] : [[.18, .34, .9], [.46, .3, .75], [.78, .32, .85]]) { bolt(u, v, s*1.18, "#ffffff"); bolt(u, v, s, sec); } }
    else if (n === 11) { const nx = 13, ny = top ? 5 : 4, pt = (i, j) => [(i + (rnd(i*17 + j*5) - .5)*.75)/nx, (j + (rnd(i*3 + j*29) - .5)*.7)/ny], col = ["#d9f3ff", "#8fd6f7", "#4fb4e6", "#2385c9", "#0f5fae", "#b7e8ff"]; for (let i = -1; i <= nx; i++) for (let j = -1; j <= ny; j++) { const a = pt(i, j), b = pt(i + 1, j), d = pt(i, j + 1), e = pt(i + 1, j + 1); P([a, b, d], col[Math.floor(rnd(i*31 + j*7 + 50)*6)]); P([b, e, d], col[Math.floor(rnd(i*13 + j*41 + 90)*6)]); L([a, b, d, a], "rgba(255,255,255,.55)", .012); } }
    else if (n === 12) { for (let i = 0; i < 10; i++) if (i % 2) bar(i/10, (i + 1)/10, sec); if (top) { row(.34, .66, "#2346a8"); for (let i = 0; i < 8; i++) star(X(.07 + i*.125), 0, .14, acc); } else { for (let i = 0; i < 12; i++) { const u = i/12; P([[u, .82], [u + 1/12, .82], [u + 1/12, .66], [u + 1/24, .56], [u, .66]], i % 2 ? acc : "#2346a8"); } row(-.1, .16, "#2346a8"); for (let i = 0; i < 9; i++) star(X(.06 + i*.11), Y(.09), .06, acc); } }
    else if (n === 13) { if (top) { L([[.04, .5], [.96, .5]], sec, .07); for (let i = 0; i < 13; i++) { const u = .08 + i*.07; L([[u, .43], [u, .57]], sec, .1); if (i > 1 && i < 10) for (const s of [-1, 1]) L([[u, .5 + s*.08], [u - .02, .5 + s*.26], [u - .06, .5 + s*.44]], sec, .055); } } else { L([[.05, .62], [.75, .62]], sec, .05); for (let i = 0; i < 8; i++) { const u = .16 + i*.066; L([[u, .62], [u + .025, .42], [u + .005, .2]], sec, .055); } c.fillStyle = sec; c.beginPath(); c.ellipse(X(.86), Y(.5), W*.06, HH*.19, 0, 0, 7); c.fill(); P([[.82, .38], [.91, .38], [.9, .22], [.83, .22]], sec); dot(.84, .52, .085, base); dot(.89, .52, .07, base); for (let i = 0; i < 3; i++) L([[.845 + i*.018, .34], [.845 + i*.018, .23]], base, .02); } }
    else if (n === 14) { const col = ["#3a3e44", "#30343a", "#464b52", "#282b30"]; for (let i = 0; i < 9; i++) { const u = i/8 - .1; P([[u, 0], [u + .16, 0], [u + .06, .55], [u - .04, .4]], col[i % 4]); P([[u - .04, .4], [u + .06, .55], [u + .15, 1], [u, 1]], col[(i + 2) % 4]); L([[u, 0], [u - .04, .4], [u, 1]], "rgba(0,0,0,.5)", .015); } if (top) { L([[.5, .3], [.96, .5], [.5, .7]], acc, .025); } else L([[0, .3], [.35, .3], [.42, .4], [1, .4]], acc, .028); }
    else if (n === 15) { for (let i = 0; i < 26; i++) dot(rnd(i + 5), rnd(i + 45), .04 + rnd(i + 9)*.09, i % 3 ? "#2c1a4a" : "#3d2368"); if (top) { row(.0, .2, sec); row(.8, 1, sec); for (let i = 0; i < 16; i++) for (const s of [0, 1]) { const l = .05 + rnd(i + s*40)*.16, u = (i + .5)/16; L([[u, s], [u, s ? .8 - l : .2 + l]], sec, .16); } } else { row(.78, 1.1, sec); for (let i = 0; i < 18; i++) { const u = (i + .5)/18, l = .06 + rnd(i + 11)*.38; L([[u, 1], [u, .76 - l]], sec, .13); dot(u, .75 - l, .085, sec); dot(u - .004, .77 - l, .025, "#eaffdc"); } } for (const u of top ? [.8] : [.8]) for (const s of top ? [.36, .64] : [.42]) { c.fillStyle = "#eaffdc"; c.beginPath(); c.ellipse(X(u), Y(s), .2, .12, top ? (s < .5 ? .5 : -.5) : -.4, 0, 7); c.fill(); dot(u + .008, s, .06, "#101114"); } }
    else if (n === 16) { const r = .16; for (let j = Math.ceil(HH/(r*.8)) + 1; j >= -1; j--) for (let i = -1; i < W/(r*1.7) + 1; i++) { const x = A.x0 + i*r*1.7 + (j & 1 ? r*.85 : 0), y = (top ? -A.zm : -A.y1) + j*r*.8, f = cl((x - A.x0)/W); c.fillStyle = new THREE.Color(f > .6 ? "#d8431f" : "#0f7a4a").lerp(new THREE.Color("#8fd03a"), rnd(i*7 + j*13)*.4).getStyle(); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = "rgba(240,180,41,.75)"; c.lineWidth = .018; c.stroke(); } if (!top) { P([[0, 0], [0, .14], [.5, .2], [1, .14], [1, 0]], sec); c.fillStyle = "#ffe14a"; c.beginPath(); c.ellipse(X(.88), Y(.56), .15, .085, -.3, 0, 7); c.fill(); P([[.876, .63], [.884, .63], [.884, .49], [.876, .49]], "#15171c"); } }
    else if (n === 17) { for (let i = 0; i < 34; i++) { let u = rnd(i + 2), v = Math.round(rnd(i + 32)*12)/12, d = rnd(i + 62) > .5 ? 1 : -1, l = .05 + rnd(i + 82)*.14, q = (rnd(i + 12) - .5)*.3; L([[u, v], [u + d*l, v], [u + d*(l + .04), v + q], [u + d*(l*1.6 + .04), v + q]], sec, .022); dot(u, v, .045, sec); dot(u, v, .02, base); dot(u + d*(l*1.6 + .04), v + q, .045, sec); } for (const [u, v] of top ? [[.3, .5], [.7, .5]] : [[.36, .34], [.7, .3]]) { const a = .3, b = .2; c.fillStyle = "#15171c"; c.fillRect(X(u) - a, Y(v) - b, a*2, b*2); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { c.fillStyle = "#d3d7dc"; c.fillRect(X(u) - a + .03 + i*.083, Y(v) + (s > 0 ? b : -b - .06), .04, .06); } dot(u - .055, v, .035, acc); } }
    else if (n === 18) { for (let i = 0; i < 12; i++) { const x = X(rnd(i + 4)), y = Y(rnd(i + 34)), r = .5 + rnd(i + 14)*.9, g = c.createRadialGradient(x, y, 0, x, y, r), q = ["255,70,190", "70,120,255", "150,60,255", "30,220,230"][i % 4]; g.addColorStop(0, `rgba(${q},.6)`); g.addColorStop(1, `rgba(${q},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r*2, r*2); } for (let i = 0; i < 170; i++) dot(rnd(i + 100), rnd(i + 400), .006 + rnd(i + 700)**4*.035, i % 6 ? "#ffffff" : "#ffe9a8"); for (let i = 0; i < 6; i++) star(X(rnd(i + 21)), Y(rnd(i + 51)), .09, "#ffffff", 4, .16); const x = X(top ? .3 : .34), y = Y(.55); c.fillStyle = "#ffb35a"; c.beginPath(); c.arc(x, y, .19, 0, 7); c.fill(); c.strokeStyle = "#ffe3b0"; c.lineWidth = .04; c.beginPath(); c.ellipse(x, y, .34, .08, -.35, 0, 7); c.stroke(); }
    else if (n === 19) {      // forged carbon: pressed chips that catch the light differently, with gold leaf in the seams
      const chip = (i, col, k) => { const x = X(rnd(i)), y = Y(rnd(i + 900)), a = rnd(i + 1800)*6.3, l = (0.1 + rnd(i + 2700)*0.2)*k, w = l*(0.22 + rnd(i + 3600)*0.3), C = Math.cos(a), S = Math.sin(a); c.fillStyle = col; c.beginPath(); [[-l, -w*0.6], [l*0.7, -w], [l, w*0.5], [-l*0.6, w]].forEach(([p, q], j) => { const u = x + p*C - q*S, v = y + p*S + q*C; j ? c.lineTo(u, v) : c.moveTo(u, v); }); c.closePath(); c.fill(); };
      const G = ["#1b1d20", "#25282c", "#31353a", "#101113", "#3d4248", "#1f2225"]; for (let i = 0; i < 420; i++) chip(i, G[i % 6], 1);
      for (let i = 0; i < 9; i++) { let u = rnd(i + 41)*1.1 - 0.1, v = rnd(i + 71); const p = [[u, v]]; for (let j = 0; j < 6; j++) p.push([u += 0.025 + rnd(i*9 + j)*0.05, v += (rnd(i*7 + j + 300) - 0.5)*0.24]); L(p, "#8a5f18", 0.028); L(p, sec, 0.015); }
      for (let i = 0; i < 40; i++) chip(i + 5000, i % 3 ? "#e2b04a" : "#a87522", 0.22);
      if (top) { for (const v of [0.3, 0.7]) row(v - 0.008, v + 0.008, sec); } else { row(-0.1, 0.1, "#0c0d0f"); row(0.1, 0.125, sec); }
    }
    else if (n === 21) {      // snake scales: dark six sided plates over a purple glow that is strongest at the back
      const g = c.createLinearGradient(X(0), 0, X(1), 0); g.addColorStop(0, "#b45cff"); g.addColorStop(0.5, "#6d1fd6"); g.addColorStop(1, "#2a1054"); c.fillStyle = g; c.fillRect(-9, -9, 18, 18);
      const r = 0.125, dx = r*1.5, dy = r*Math.sqrt(3); for (let i = -1; i < W/dx + 1; i++) for (let j = -1; j < HH/dy + 1; j++) {
        const x = A.x0 + i*dx, y = (top ? -A.zm : -A.y1) + j*dy + (i & 1 ? dy/2 : 0), t = cl((x - A.x0)/W), k = r*(0.8 + t*0.16), z = rnd(i*17 + j*31 + 400), h = c.createLinearGradient(x, y - k, x, y + k), q = 1 + z*0.5; h.addColorStop(0, `rgb(${58*q | 0},${48*q | 0},${84*q | 0})`); h.addColorStop(1, "#0d0a14"); c.fillStyle = h;
        c.beginPath(); for (let a = 0; a < 6; a++) c.lineTo(x + Math.cos(a*Math.PI/3)*k, y + Math.sin(a*Math.PI/3)*k); c.closePath(); c.fill(); }
      if (top) { for (const v of [0.34, 0.66]) row(v - 0.008, v + 0.008, sec); } else { row(-0.1, 0.1, "#0c0a12"); row(0.1, 0.125, sec); }
    }
    else if (n === 22) {      // black rock that cracked open: plates with lava between them, hottest low down and at the back
      const g = top ? c.createLinearGradient(X(0), 0, X(1), 0) : c.createLinearGradient(0, Y(0), 0, Y(1)); g.addColorStop(0, "#ffc02e"); g.addColorStop(0.35, "#ff6a12"); g.addColorStop(0.75, "#d42a08"); g.addColorStop(1, "#7a1206"); c.fillStyle = g; c.fillRect(-9, -9, 18, 18);
      const nx = 15, ny = top ? 7 : 5, pt = (i, j) => [(i + (rnd(i*19 + j*7 + 31) - 0.5)*0.8)/nx, (j + (rnd(i*5 + j*23 + 77) - 0.5)*0.8)/ny], G = ["#1d1918", "#262120", "#151212", "#2e2826", "#1a1615"];
      for (let i = -1; i <= nx; i++) for (let j = -1; j <= ny; j++) { const e = pt(i, j), q = [e, pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)], cut = rnd(i*11 + j*37) > 0.55, heat = top ? 1 - cl(e[0]) : 1 - cl(e[1]);
        for (const p of cut ? [[q[0], q[1], q[2]], [q[0], q[2], q[3]]] : [q]) { const mu = p.reduce((a, b) => a + b[0], 0)/p.length, mv = p.reduce((a, b) => a + b[1], 0)/p.length, k = 0.96 - heat*0.13; const s = p.map(([u, v]) => [mu + (u - mu)*k, mv + (v - mv)*k]); P(s, G[Math.floor(rnd(i*29 + j*3 + p.length)*5)]); L([s[0], s[1]], "rgba(255,190,140,.16)", 0.01); } }
      if (!top) row(-0.1, 0.09, "#100d0c");
    }
    else if (n === 20) { if (top) { for (const v of [0.36, 0.64]) row(v - 0.007, v + 0.007, sec); } else { row(-0.1, 0.12, "#101116"); row(0.12, 0.14, sec); } }      // the changing colour itself is in the material, see FLIP
    else if (n === 24) {      // Stars & Stripes (American Flag): bold red/white waving stripes + deep navy star field on nose/hood with crisp white 5-point stars!
      const stripes = 11; for (let i = 0; i < stripes; i++) row(i/stripes, (i + 1)/stripes, i % 2 === 0 ? "#c8102e" : "#f6f7fa");
      if (top) { P([[0.56, 0], [1, 0], [1, 1], [0.56, 1]], "#122b66"); for (let r = 0; r < 5; r++) for (let k = 0; k < 5; k++) star(X(0.61 + r*0.08), Y(0.12 + k*0.19 + (r & 1 ? 0.08 : 0)), 0.075, "#ffffff"); }
      else { P([[0.56, 0.42], [1, 0.42], [1, 1], [0.56, 1]], "#122b66"); for (let r = 0; r < 5; r++) for (let k = 0; k < 3; k++) star(X(0.61 + r*0.08), Y(0.54 + k*0.16 + (r & 1 ? 0.05 : 0)), 0.058, "#ffffff"); }
    }
    else if (n === 25) {      // Miami Vice: hot pink & electric cyan sunset fade + synthwave grid
      const g = top ? c.createLinearGradient(X(0), 0, X(1), 0) : c.createLinearGradient(0, Y(0), 0, Y(1)); g.addColorStop(0, "#120c2c"); g.addColorStop(0.35, "#ff2fa0"); g.addColorStop(0.72, "#19d3f3"); g.addColorStop(1, "#ffe14a"); c.fillStyle = g; c.fillRect(-9, -9, 18, 18);
      for (let i = 0; i < 8; i++) L([[i/7, 0], [i/7, 1]], "rgba(255,255,255,.28)", 0.018);
      if (top) { row(0.42, 0.46, "#ffffff"); row(0.54, 0.58, "#ffffff"); } else { row(-0.1, 0.14, "#120c2c"); row(0.14, 0.19, "#ff2fa0"); row(0.19, 0.23, "#19d3f3"); }
    }
    else if (n === 26) {      // Gulf Heritage: powder-blue & bold racing orange center stripe with dark pinstripe
      if (top) { row(0.38, 0.62, "#ff6614"); row(0.365, 0.38, "#15171c"); row(0.62, 0.635, "#15171c"); }
      else { row(-0.1, 0.24, "#ff6614"); row(0.24, 0.265, "#15171c"); }
    }
    else if (n === 27) {      // Emerald Gold: deep British/emerald racing green with 24K gold pinstripes
      const g = c.createLinearGradient(X(0), 0, X(1), 0); g.addColorStop(0, "#063b28"); g.addColorStop(0.5, "#0f8a5f"); g.addColorStop(1, "#084830"); c.fillStyle = g; c.fillRect(-9, -9, 18, 18);
      if (top) { row(0.45, 0.48, "#f5c542"); row(0.52, 0.55, "#f5c542"); } else { row(-0.1, 0.14, "#0d1210"); row(0.14, 0.18, "#f5c542"); row(0.56, 0.59, "#f5c542"); }
    }
    else if (n === 28) {      // Cyber Grid: obsidian black with glowing cyan & magenta Tron grid
      for (let i = 0; i <= 12; i++) L([[i/12, 0], [i/12, 1]], "rgba(25,227,255,.45)", 0.014);
      for (let j = 0; j <= 6; j++) L([[0, j/6], [1, j/6]], j % 2 ? "rgba(255,47,160,.45)" : "rgba(25,227,255,.55)", 0.016);
      if (top) { L([[0.1, 0.35], [0.95, 0.5], [0.1, 0.65]], "#19e3ff", 0.036); } else { row(-0.1, 0.12, "#07090e"); row(0.12, 0.16, "#19e3ff"); row(0.16, 0.185, "#ff2fa0"); }
    }
    else if (n === 29) {      // Sakura Drift: pearlescent white with pink cherry blossoms drifting across
      const g = c.createLinearGradient(X(0), 0, X(1), 0); g.addColorStop(0, "#ffe4f0"); g.addColorStop(0.5, "#ffffff"); g.addColorStop(1, "#ffd6e8"); c.fillStyle = g; c.fillRect(-9, -9, 18, 18);
      if (!top) { L([[0.05, 0.3], [0.35, 0.48], [0.68, 0.42], [0.92, 0.62]], "#3a222c", 0.035); L([[0.35, 0.48], [0.5, 0.72]], "#3a222c", 0.024); }
      for (let i = 0; i < 42; i++) { const u = rnd(i + 17), v = rnd(i + 83), r = 0.035 + rnd(i + 41)*0.055; dot(u, v, r, i % 3 ? "#f58fb8" : "#ff5aa0"); dot(u + 0.01, v, r*0.45, "#fff0f6"); }
      if (!top) row(-0.1, 0.12, "#24161e");
    }
    else if (n === 30) {      // Stealth Carbon: full forged carbon weave with sharp crimson motorsport accents
      const G = ["#181a1f", "#22252b", "#2d3138", "#101216"]; for (let i = 0; i < 360; i++) { const x = X(rnd(i + 3)), y = Y(rnd(i + 503)), a = rnd(i + 903)*6.3, l = 0.08 + rnd(i + 1203)*0.16; c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = G[i % 4]; c.fillRect(-l, -l*0.32, l*2, l*0.64); c.restore(); }
      if (top) { row(0.46, 0.54, "#e01e2b"); } else { row(-0.1, 0.12, "#0a0c10"); row(0.12, 0.16, "#e01e2b"); }
    }
  }
  // where things can be bolted on: heights and widths felt out on the light model, so one kit fits every car
  const kitSpots = s => memo("kitAt" + s.id, () => {
    const A = LAY[s.id], md = model(s, 0), mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), ms = [md.paint, md.trim].map(q => new THREE.Mesh(q, mat)), ray = new THREE.Raycaster(), hit = (o, d) => { ray.set(V(...o), V(...d)); const q = ray.intersectObjects(ms, false)[0]; return q ? q.point : null; };
    const down = x => { let y = 0; for (const z of [0, 0.12, -0.12]) { const p = hit([x, 9, z], [0, -1, 0]); if (p) y = Math.max(y, p.y); } return y || A.y1; };
    const rx = A.kx ?? (A.roof[0] || (A.x0 + A.x1)*0.5 - 0.3), hx = Math.max(rx + 1, Math.min(A.hood[0], s.wx[0] + 0.5)), sy = lerp(A.y0, A.yref, 0.62), sx = (s.wx[0] + s.wx[1])/2 - 0.1; let sz = 0; for (const x of [sx - 0.3, sx, sx + 0.3]) { const p = hit([x, sy, 9], [0, 0, -1]); if (p) sz = Math.max(sz, p.z); } sz = sz || A.zE;
    const front = y => { let x = -9; for (const z of [0, 0.25, 0.5]) { const p = hit([9, y, z], [-1, 0, 0]); if (p) x = Math.max(x, p.x); } return x > -9 ? x : s.wx[0] + 0.8; }, back = y => { let x = 9; for (const z of [0, 0.25, 0.5]) { const p = hit([-9, y, z], [1, 0, 0]); if (p) x = Math.min(x, p.x); } return x < 9 ? x : s.wx[1] - 0.8; };
    const ny = lerp(A.y0, A.yref, 0.3), by = lerp(A.y0, A.yref, 0.55), B = []; for (let i = 0; i <= 26; i++) { const y = 0.26 + i*0.07; let x = 9; for (const z of [0, 0.25, 0.5]) { const p = hit([-9, y, z], [1, 0, 0]); if (p) x = Math.min(x, p.x); } if (x < s.wx[1] + 0.5) B.push([y, x]); }
    // bk: how far back the car really reaches at a height. tail: its lowest solid spot at the back, so nothing hangs in the air under it
    const bk = y => B.length ? B.reduce((a, q) => Math.abs(q[0] - y) < Math.abs(a[0] - y) ? q : a)[1] : s.wx[1] - 0.8, lim = Math.min(bk(by), s.wx[1] - 0.4) + 0.45, tail = B.find(q => q[1] <= lim) || B[0] || [by, bk(by)], o = { rx, ry: down(rx) + (A.ky || 0), hx, hy: down(hx), sx, sy, sz, nx: Math.max(front(ny), front(ny - 0.18), front(ny + 0.12)), ny, bx: back(by), by, bk, tail, down, own: !!{ burnout: 1, fang: 1, slayer: 1, mdog: 1, monster: 1, ratrod: 1 }[s.id], w: Math.min(1.5, Math.max(s.wz[0], A.zE)), big: s.wrF > 1.1 ? 1.25 : s.wrF < 0.6 ? 0.9 : 1 }; return o; });
  function kitGeo(s, n) { return memo("kit" + s.id + "_" + n, () => {
    const K = kitSpots(s), S1 = new Soup(), g = K.big, dy = Math.max(0.3, K.tail[0]), dx = K.tail[1], { rx, ry, hx, hy, sx, sy, sz, nx, ny, bx, by, w, bk, down } = K, BLK = 0x17181b;
    const box = (a, b, d, x, y, z, c, k, o = {}) => S1.add(cbox(a, b, d, o.ch ?? 0.03), { m: T(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0), c, k, mir: o.mir }), rod = (p, q, r, c, k, r2, mir, seg = 10) => S1.add(cyl(p, q, r, seg, r2), { c, k, mir }), ball = (r, x, y, z, c, k, mir, sc) => S1.add(new THREE.SphereGeometry(r, 14, 10), { m: sc ? T(x, y, z).multiply(new THREE.Matrix4().makeScale(...sc)) : T(x, y, z), c, k, mir }), ring = (r, t, x, y, z, ax, ay, c, k, mir) => S1.add(new THREE.TorusGeometry(r, t, 8, 20), { m: T(x, y, z, ax, ay), c, k, mir });
    const slab = (pts, d, x, y, z, c, k, o = {}) => S1.add(plate(pts, d, 0.01), { m: T(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0), c, k, mir: o.mir }), hose = (pts, r, c, k, mir) => S1.add(tube(pts, r, 7, 14), { c, k, mir });
    if (n === 1) { box(0.14, 0.13, 1.1*g, rx + 0.35, ry + 0.1, 0, BLK); for (const z of [0.14, 0.4]) { rod([rx + 0.42, ry + 0.11, z*g], [rx + 0.46, ry + 0.11, z*g], 0.09, 0xfff3c0, "lamp", 0.09, true); } hose([[hx - 0.2, hy - 0.1, 0.5*g], [hx - 0.45, hy + 0.2, 0.56*g], [rx + 0.75, ry - 0.05, 0.58*g], [rx + 0.5, ry + 0.34, 0.58*g]], 0.065, BLK, "satin"); rod([rx + 0.5, ry + 0.34, 0.58*g], [rx + 0.5, ry + 0.48, 0.58*g], 0.1, BLK, "satin"); for (const e of [0, 1]) box(0.03, 0.42*g, 0.36, s.wx[e] - (e ? s.wrR : s.wrF) - 0.12, (e ? s.wrR : s.wrF)*0.85, s.wz[e], 0x7a4a22, "rubber", { mir: true }); rod([nx + 0.02, ny, -w*0.6], [nx + 0.02, ny, w*0.6], 0.07, 0x8d949c, "steel"); }
    else if (n === 2) { for (const z of [-0.5, 0.5]) rod([rx - 0.5, ry + 0.12, z*g], [rx + 0.5, ry + 0.12, z*g], 0.03, BLK, "steel"); for (let i = 0; i < 5; i++) rod([rx - 0.45 + i*0.22, ry + 0.12, -0.5*g], [rx - 0.45 + i*0.22, ry + 0.12, 0.5*g], 0.022, BLK, "steel"); for (const x of [-0.42, 0.42]) rod([rx + x, ry - 0.08, 0.46*g], [rx + x, ry + 0.12, 0.46*g], 0.025, BLK, "steel", 0.025, true); box(0.5, 0.26, 0.4, rx - 0.12, ry + 0.28, -0.22*g, 0x8a5a2c); box(0.52, 0.03, 0.42, rx - 0.12, ry + 0.3, -0.22*g, 0x3a2412); rod([rx - 0.38, ry + 0.26, 0.26*g], [rx + 0.4, ry + 0.26, 0.26*g], 0.13, 0x3c6b3a, "satin", 0.13, false, 14); for (const x of [-0.2, 0.2]) rod([rx + x - 0.02, ry + 0.26, 0.26*g], [rx + x + 0.02, ry + 0.26, 0.26*g], 0.138, 0xd9a21b, "satin", 0.138, false, 14); box(0.2, 0.34, 0.14, rx + 0.34, ry + 0.31, -0.24*g, 0xc4161c, "gloss"); }
    else if (n === 3) { const x = nx + 0.32, ww = w*1.12; for (let i = 0; i < 5; i++) { const a = -0.6 + i*0.3; box(0.05, 0.19*g, ww*2, x + (a*a)*0.28, ny + a*0.3*g + 0.02, 0, i ? 0xf5a51f : 0x8d949c, i ? "gloss" : "steel", { rz: a*0.95, ch: 0.01 }); } for (const z of [-0.98, -0.33, 0.33, 0.98]) box(0.14, 0.62*g, 0.05, x - 0.03, ny, z*ww, BLK); rod([nx - 0.15, ny, 0.4], [x, ny, 0.4], 0.055, 0x8d949c, "steel", 0.055, true); rod([rx, ry, 0.36], [rx, ry + 0.2, 0.36], 0.09, 0xff8a1f, "lamp"); }
    else if (n === 4) { box(0.42, 0.56*g, 1.24*g, rx - 0.05, ry + 0.28*g, 0, BLK, "satin", { ch: 0.05 }); for (const sd of [1, -1]) for (const z of [-0.32, 0.32]) { const x = rx - 0.05 + sd*0.215; rod([x, ry + 0.24*g, z*g], [x + sd*0.02, ry + 0.24*g, z*g], 0.2*g, 0x4a4e54, "steel", 0.2*g, false, 18); rod([x + sd*0.01, ry + 0.24*g, z*g], [x + sd*0.035, ry + 0.24*g, z*g], 0.15*g, sd > 0 ? 0x22c8ff : 0xff2fa0, "strip", 0.12*g, false, 18); ball(0.06*g, x + sd*0.03, ry + 0.24*g, z*g, BLK, "gloss"); rod([x, ry + 0.48*g, z*g], [x + sd*0.02, ry + 0.48*g, z*g], 0.055*g, 0xffe14a, "strip"); } rod([hx, hy + 0.1, 0.22], [hx + 0.42, hy + 0.14, 0.22], 0.03, 0xd9a21b, "chrome", 0.12, true, 14); rod([hx, hy - 0.04, 0.22], [hx, hy + 0.1, 0.22], 0.03, 0xd9a21b, "chrome", 0.03, true); }
    else if (n === 5) { for (const x of [-0.42, 0.42]) { rod([sx + x, sy + 0.04, sz - 0.08], [sx + x, sy + 0.1, sz + 0.42], 0.13*g, 0x24272c, "steel", 0.1*g, true, 14); ring(0.11*g, 0.03, sx + x, sy + 0.1, sz + 0.42, 0, 0, 0xd9a21b, "chrome", true); box(0.36, 0.16, 0.14, sx + x, sy - 0.08, sz + 0.06, 0x6b4220, "satin", { mir: true }); } rod([rx - 0.3, ry - 0.05, 0], [rx - 0.3, ry + 1.1, 0], 0.03, 0x6b4220); box(0.66, 0.42, 0.02, rx - 0.64, ry + 0.86, 0, 0x101114, "satin", { ch: 0.004 }); ball(0.1, rx - 0.64, ry + 0.9, 0, 0xf4f2ea, "gloss", false, [1, 1, 0.35]); box(0.1, 0.07, 0.05, rx - 0.64, ry + 0.8, 0, 0xf4f2ea); for (const a of [0.5, -0.5]) box(0.34, 0.035, 0.036, rx - 0.64, ry + 0.75, 0, 0xf4f2ea, "satin", { rz: a, ch: 0.005 }); for (const x of [-0.035, 0.035]) box(0.035, 0.04, 0.085, rx - 0.64 + x, ry + 0.905, 0, 0x101114, "satin", { ch: 0.004 }); }
    else if (n === 6) { const Y = 0xf5b800, x = nx + 0.3; box(0.05, 0.42*g, w*1.5, x - 0.2, ny + 0.08, 0, Y, "gloss"); box(0.5, 0.05, w*1.5, x + 0.04, ny - 0.12*g, 0, Y, "gloss", { rz: 0.12 }); for (const z of [-1, 1]) slab([[-0.24, -0.14], [0.3, -0.1], [0.05, 0.3], [-0.24, 0.3]], 0.04, x, ny, z*w*0.75, Y, "gloss"); for (let i = -3; i <= 3; i++) rod([x + 0.26, ny - 0.09*g, i*w*0.22], [x + 0.46, ny - 0.07*g, i*w*0.22], 0.05, 0xb9c0c6, "steel", 0.015); hose([[x - 0.2, ny + 0.2, w*0.5], [nx - 0.3, ny + 0.5, w*0.72], [hx - 0.5, hy + 0.12, w*0.72]], 0.05, Y, "gloss", true); rod([rx, ry - 0.02, 0], [rx, ry + 0.08, 0], 0.15, BLK, "satin", 0.15, false, 14); rod([rx, ry + 0.08, 0], [rx, ry + 0.28, 0], 0.11, 0xff8a1f, "strip", 0.09, false, 14); }
    else if (n === 7) { slab([[-0.3, -w*0.95], [0.12, -w*0.8], [0.24, 0], [0.12, w*0.95*0.84], [-0.3, w*0.95]], 0.035, nx, Math.max(0.2, ny - 0.16), 0, BLK, "carbon", { rx: Math.PI/2 }); for (const y of [0.05, 0.2]) slab([[0, 0], [0.34, 0.02], [0.02, 0.12]], 0.2, nx - 0.42, ny + y, w*0.72, BLK, "carbon", { mir: true, rx: -0.35 }); const l = (s.wx[0] - s.wx[1])*0.5; box(l, 0.05, 0.22, sx, Math.max(0.24, sy - 0.42), sz + 0.04, BLK, "carbon", { mir: true }); box(l*0.96, 0.025, 0.03, sx, Math.max(0.2, sy - 0.455), sz + 0.08, 0xff2fa0, "strip", { mir: true, ch: 0.005 }); box(0.44, 0.06, w*1.3, dx + 0.08, dy, 0, BLK, "carbon"); for (let i = -2; i <= 2; i++) box(0.4, 0.17, 0.025, dx + 0.02, dy - 0.06, i*w*0.24, BLK, "carbon", { ch: 0.005 }); box(0.02, 0.025, w*1.2, dx - 0.15, dy + 0.03, 0, 0x22e6ff, "strip", { ch: 0.004 }); box(0.4, 0.09, 0.34, hx - 0.1, hy + 0.05, 0, BLK, "carbon", { rz: -0.1 }); }
    else if (n === 8) { for (const z of [1]) { slab([[-0.55, 0], [0.75, 0], [0.1, 0.2], [-0.4, 0.62], [-0.78, 0.68]], 0.06, bx + 0.75, Math.max(by + 0.12, ry - 0.62), z*w*0.62, 0xd9a21b, "chrome", { mir: true, rx: -0.12 }); slab([[-0.4, 0.06], [0.5, 0.04], [0.02, 0.17], [-0.38, 0.48], [-0.6, 0.55]], 0.085, bx + 0.75, Math.max(by + 0.12, ry - 0.62), z*w*0.62, BLK, "gloss", { mir: true, rx: -0.12 }); } slab([[-0.75, 0], [0.55, 0], [-0.1, 0.16], [-0.75, 0.42]], 0.05, rx - 0.15, ry - 0.03, 0, 0xd9a21b, "chrome"); rod([hx + 0.1, hy, 0], [hx + 0.1, hy + 0.12, 0], 0.05, 0xd9a21b, "chrome"); ball(0.08, hx + 0.1, hy + 0.18, 0, 0xd9a21b, "chrome"); }
    else if (n === 9) { box(0.86, 0.2, 1.24*g, rx - 0.05, ry + 0.12, 0, 0x2a2420, "satin", { ch: 0.05 }); box(0.7, 0.02, 1.06*g, rx - 0.05, ry + 0.225, 0, 0xefe0bd, "gloss", { ch: 0.006 }); for (const z of [-0.29, 0.29]) { rod([rx - 0.02, ry + 0.23, z*g], [rx - 0.02, ry + 0.26, z*g], 0.22, 0x5a2d1a, "gloss", 0.22, false, 20); rod([rx - 0.02, ry + 0.26, z*g], [rx - 0.02, ry + 0.28, z*g], 0.13, 0xf4f2ea, "gloss", 0.13, false, 16); for (let i = 0; i < 3; i++) box(0.24, 0.03, 0.04, rx - 0.02, ry + 0.285, z*g, 0x5a2d1a, "satin", { ry: i*Math.PI/3, ch: 0.004 }); } for (let i = 0; i < 5; i++) box(0.09, 0.05, 0.13, rx - 0.44, ry + 0.24, (-0.4 + i*0.2)*g, i === 1 ? 0xc4161c : 0xb9c0c6, "alu"); for (const [i, c] of [0xf2a51f, 0xe0531f, 0xb5261c].entries()) hose([[rx - 0.5, ry + 0.1, 0.45*g - i*0.07], [bx + 0.5, by + 0.5, 0.5*g - i*0.07], [bx, by + 0.1, 0.5*g - i*0.07]], 0.03, c, "gloss", true); }
    else if (n === 10) { rod([rx - 0.3, ry - 0.05, 0.3], [rx - 0.3, ry + 0.95, 0.3], 0.04, 0xb9c0c6, "steel", 0.015); for (let i = 0; i < 4; i++) ring(0.1 - i*0.015, 0.02, rx - 0.3, ry + 0.4 + i*0.14, 0.3, Math.PI/2, 0, 0x8fd6ff, "strip"); ball(0.06, rx - 0.3, ry + 0.98, 0.3, 0xffe14a, "strip"); rod([rx + 0.05, ry, -0.26], [rx + 0.05, ry + 0.2, -0.26], 0.05, BLK, "steel"); S1.add(new THREE.SphereGeometry(0.34, 16, 8, 0, 7, 0, 1.1), { m: T(rx - 0.18, ry + 0.34, -0.26, 0, 0, -1.0), c: 0xe8ecef, k: "gloss" }); S1.add(new THREE.SphereGeometry(0.33, 16, 8, 0, 7, 0, 1.1), { m: T(rx - 0.18, ry + 0.34, -0.26, 0, 0, -1.0).multiply(new THREE.Matrix4().makeScale(1, -1, 1)).multiply(T(0, -0.36, 0)), c: 0xb9c0c6, k: "satin" }); rod([rx - 0.1, ry + 0.38, -0.26], [rx + 0.3, ry + 0.62, -0.26], 0.015, 0xc4161c, "gloss"); for (const y of [0, 0.22]) rod([hx + 0.3, hy + 0.06 + y, -w*0.5], [hx + 0.3, hy + 0.06 + y, w*0.5], 0.028, BLK, "steel"); for (const z of [0.2, 0.5]) rod([hx + 0.3, hy - 0.05, z*w], [hx + 0.3, hy + 0.28, z*w], 0.028, BLK, "steel", 0.028, true); box(0.05, 0.22, 0.24, hx + 0.36, hy + 0.17, w*0.3, 0xffe14a, "lamp", { mir: true }); }
    else if (n === 11) { hose([[rx + 0.1, ry - 0.05, 0.42*g], [rx + 0.14, ry + 0.1, 0.78*g], [rx + 0.2, ry + 0.42, 0.98*g], [rx + 0.36, ry + 0.66, 0.86*g]], 0.1, 0xe9dcc0, "gloss", true); ball(0.1, rx + 0.36, ry + 0.66, 0.86*g, 0x8a6a4a, "gloss", true, [1.4, 1.2, 1]); for (let i = 0; i < 34; i++) { const z = (rnd(i) - 0.5)*0.95*g, x = rx + (rnd(i + 40) - 0.5)*0.8; rod([x, ry - 0.06, z], [x - 0.16, ry + 0.16 + rnd(i + 9)*0.12, z*1.12], 0.1, i % 3 ? 0xf4f8fb : 0xcfe4f2, "rubber", 0.01, false, 6); } for (let i = -3; i <= 3; i++) if (i) rod([nx - 0.02, ny + 0.16, i*w*0.17], [nx + 0.07, ny - 0.1, i*w*0.17], 0.07, 0xffffff, "gloss", 0.008, false, 8); for (const z of [0.3]) { ball(0.14, hx + 0.1, hy + 0.06, z*g, 0xffffff, "gloss", true); ball(0.075, hx + 0.21, hy + 0.09, z*g, 0x1c5fa8, "gloss", true); } }
    else if (n === 12) { const c = [0xd8232f, 0xfff6e2]; for (let i = 0; i < 6; i++) rod([rx - 0.7 + i*0.24, ry + 0.24 + i*0.07, 0], [rx - 0.46 + i*0.24, ry + 0.31 + i*0.07, 0], 0.26 - i*0.012, c[i % 2], "gloss", 0.248 - i*0.012, false, 18); ring(0.2, 0.05, rx + 0.74, ry + 0.66, 0, 0, Math.PI/2, 0xf2b61f, "chrome"); ball(0.16, rx + 0.76, ry + 0.665, 0, 0x2346a8, "gloss"); ball(0.25, rx - 0.7, ry + 0.24, 0, 0xf2b61f, "gloss"); for (const x of [-0.35, 0.25]) box(0.12, 0.24, 0.56, rx + x, ry + 0.06, 0, 0x2346a8, "gloss"); hose([[rx - 0.85, ry + 0.38, 0], [rx - 0.95, ry + 0.56, 0], [rx - 0.84, ry + 0.7, 0]], 0.022, 0xe9e6df, "satin"); ball(0.06, rx - 0.84, ry + 0.72, 0, 0xffe14a, "strip"); for (let i = 0; i < 9; i++) ball(0.045, nx + 0.02, ny + 0.16 - Math.abs(i - 4)**2*0.008, (i - 4)*w*0.2, i % 2 ? 0xffe14a : 0xff4a3a, "strip"); }
    else if (n === 13) { const x = rx - 0.12; rod([x, ry - 0.05, 0], [x, ry + 1.25, 0], 0.045, 0x4a3524, "satin", 0.03); rod([x, ry + 1.05, -0.72*g], [x, ry + 1.05, 0.72*g], 0.025, 0x4a3524); const sail = plate([[-0.66, 0.92], [-0.7, 0.36], [-0.5, 0.44], [-0.36, 0.24], [-0.14, 0.36], [0.06, 0.2], [0.24, 0.38], [0.42, 0.26], [0.52, 0.42], [0.7, 0.34], [0.66, 0.92]], 0.015, 0.004); S1.add(sail, { m: T(x + 0.05, ry + 0.12, 0, 0, Math.PI/2, 0, g), c: 0xb9d8c8, k: "satin" }); hose([[nx - 0.4, ny + 0.2, 0], [nx + 0.2, ny + 0.34, 0], [nx + 0.72, ny + 0.6, 0]], 0.05, 0x4a3524, "satin"); ball(0.12, nx + 0.12, ny + 0.22, 0, 0xefeee6, "gloss", false, [1, 1.15, 0.9]); for (const z of [0.045]) ball(0.032, nx + 0.23, ny + 0.25, z, 0x7dff9a, "strip", true); for (const x2 of [-0.45, 0, 0.45]) { ring(0.13, 0.035, sx + x2, sy + 0.04, sz + 0.02, 0, 0, 0x4a3524, "satin", true); ball(0.1, sx + x2, sy + 0.04, sz + 0.01, 0x7dff9a, "strip", true, [1, 1, 0.3]); } rod([bx + 0.1, by + 0.1, 0.4], [bx + 0.1, by + 0.52, 0.4], 0.02, BLK, "steel", 0.02, true); box(0.13, 0.17, 0.13, bx + 0.1, by + 0.58, 0.4, 0x7dff9a, "strip", { mir: true }); }
    else if (n === 14) { box(0.8, 0.28*g, 0.3, sx, sy + 0.1, sz + 0.13, 0x30343a, "satin", { mir: true, ch: 0.04 }); for (const y of [0.03, 0.17]) for (const z of [0.07, 0.2]) { rod([sx + 0.38, sy + y, sz + z], [sx + 0.43, sy + y, sz + z], 0.055, 0x0a0b0d, "satin", 0.055, true, 12); rod([sx + 0.4, sy + y, sz + z], [sx + 0.52, sy + y, sz + z], 0.045, 0xc81e2b, "gloss", 0.005, true, 10); } rod([rx + 0.2, ry - 0.05, 0.3], [rx + 0.2, ry + 0.42, 0.3], 0.055, 0x464b52, "steel"); box(0.24, 0.13, 0.15, rx + 0.26, ry + 0.45, 0.3, 0x30343a); rod([rx + 0.37, ry + 0.45, 0.3], [rx + 0.4, ry + 0.45, 0.3], 0.05, 0xff3b2a, "strip"); rod([rx - 0.25, ry - 0.02, -0.2], [rx - 0.25, ry + 0.12, -0.2], 0.12, 0x24272c); S1.add(new THREE.SphereGeometry(0.28, 16, 8, 0, 7, 0, 1.2), { m: T(rx - 0.25, ry + 0.08, -0.2), c: 0x464b52, k: "satin" }); box(0.6, 0.07, 0.5, hx - 0.05, hy + 0.03, 0, 0x24272c, "satin", { rz: -0.06 }); for (const z of [0.12, 0.2]) rod([hx + 0.1, hy + 0.09, z], [hx + 0.5, hy + 0.07, z], 0.03, 0x15171c, "steel", 0.025, true); rod([bx - 0.02, by, 0.32], [bx - 0.3, by, 0.32], 0.12, 0x24272c, "steel", 0.15, true, 14); rod([bx - 0.28, by, 0.32], [bx - 0.31, by, 0.32], 0.11, 0xff8a1f, "strip", 0.11, true, 14); }
    else if (n === 15) { const y = ry + 0.2, r = 0.82*g; rod([rx, y - 0.13, 0], [rx, y, 0], r*0.5, 0x8d949c, "alu", r, false, 28); rod([rx, y, 0], [rx, y + 0.13, 0], r, 0xb9c0c6, "alu", r*0.5, false, 28); S1.add(new THREE.SphereGeometry(r*0.46, 18, 10, 0, 7, 0, 1.6), { m: T(rx, y + 0.1, 0), c: 0x7dff3a, k: "glass" }); ball(0.13, rx + 0.08, y + 0.26, 0, 0x8fe04a, "gloss", false, [1, 1.2, 1]); for (let i = 0; i < 12; i++) { const a = i*Math.PI/6; ball(0.055, rx + Math.cos(a)*r*0.86, y + 0.03, Math.sin(a)*r*0.86, [0x7dff3a, 0xc04bff, 0x22e6ff][i % 3], "strip"); } for (const z of [0.3]) { rod([hx, hy - 0.03, z], [hx + 0.1, hy + 0.36, z*1.3], 0.016, 0xb9c0c6, "steel", 0.016, true); ball(0.06, hx + 0.1, hy + 0.38, z*1.3, 0x7dff3a, "strip", true); } }
    else if (n === 16) { hose([[rx + 0.45, ry - 0.1, 0.3*g], [rx + 0.2, ry + 0.2, 0.42*g], [rx - 0.25, ry + 0.42, 0.5*g]], 0.07, 0xf0b429, "gloss", true); rod([rx - 0.25, ry + 0.42, 0.5*g], [rx - 0.5, ry + 0.48, 0.52*g], 0.07, 0xf0b429, "gloss", 0.005, true); for (let i = 0; i < 6; i++) { const t = i/5, x = lerp(rx + 0.3, bx + 0.35, t), y = i < 3 ? ry - 0.04 : lerp(ry, by + 0.4, (i - 2)/3), h = 0.32 - t*0.12; slab([[-0.18, 0], [0.16, 0], [-0.22, h]], 0.06, x, y, 0, 0xc81e1e, "gloss"); } slab([[0.25, 0], [-0.35, 0], [-1.05, 0.78], [-0.72, 0.36], [-0.6, 0.62], [-0.38, 0.32], [-0.2, 0.55], [0.0, 0.3]].map(([a, b]) => [a*g, b*g]), 0.035, sx - 0.1, sy + 0.2, sz + 0.02, 0xc81e1e, "gloss", { rx: 0.75, mir: true }); for (const z of [0.2]) { rod([nx - 0.02, ny + 0.2, z], [nx + 0.1, ny + 0.24, z], 0.09, 0x0f7a4a, "gloss", 0.06, true); ball(0.035, nx + 0.1, ny + 0.24, z, 0xff8a1f, "strip", true); } for (let i = -4; i <= 4; i++) if (i) rod([nx - 0.02, ny + 0.06, i*w*0.13], [nx + 0.08, ny - 0.14, i*w*0.13], 0.05, 0xfff6e2, "gloss", 0.005, false, 8); ball(0.13, hx + 0.1, hy + 0.05, 0.34*g, 0xffe14a, "strip", true, [1.2, 0.8, 0.7]); box(0.03, 0.17, 0.05, hx + 0.24, hy + 0.06, 0.34*g, 0x15171c, "gloss", { mir: true, ch: 0.005 }); }
    else if (n === 17) { rod([rx, ry - 0.04, 0], [rx, ry + 0.12, 0], 0.14, 0x464b52, "steel"); box(0.5, 0.42, 0.62*g, rx, ry + 0.32, 0, 0xb9c0c6, "alu", { ch: 0.07 }); box(0.05, 0.2, 0.5*g, rx + 0.24, ry + 0.36, 0, 0x101114, "gloss"); ball(0.075, rx + 0.27, ry + 0.37, 0.14*g, 0x22e6ff, "strip", true); for (let i = -2; i <= 2; i++) box(0.03, 0.05, 0.05, rx + 0.255, ry + 0.19, i*0.09, 0xff4a3a, "strip", { ch: 0.005 }); rod([rx, ry + 0.32, 0.3*g], [rx, ry + 0.32, 0.4*g], 0.1, 0xff8a1f, "gloss", 0.1, true, 14); rod([rx, ry + 0.52, 0], [rx, ry + 0.72, 0], 0.02, 0x8d949c, "steel"); ball(0.055, rx, ry + 0.74, 0, 0xff4a3a, "strip"); ball(0.13, sx - 0.1, sy + 0.22, sz + 0.08, 0xff8a1f, "gloss", true); hose([[sx - 0.1, sy + 0.22, sz + 0.1], [sx + 0.12, sy + 0.12, sz + 0.34], [sx + 0.5, sy + 0.16, sz + 0.28]], 0.06, 0xb9c0c6, "alu", true); for (const q of [0.35, -0.35]) box(0.24, 0.05, 0.07, sx + 0.62, sy + 0.16 + q*0.16, sz + 0.28, 0x464b52, "steel", { rz: q, mir: true }); }
    else if (n === 18) { const y = sy + 0.2, z = sz + 0.16; rod([sx - 0.75, y, z], [sx + 0.45, y, z], 0.19*g, 0xf4f6f7, "gloss", 0.19*g, true, 18); rod([sx + 0.45, y, z], [sx + 0.95, y, z], 0.19*g, 0xc81e2b, "gloss", 0.01, true, 18); for (const x of [-0.5, 0.2]) rod([sx + x, y, z], [sx + x + 0.08, y, z], 0.197*g, 0xd9a21b, "chrome", 0.197*g, true, 18); rod([sx - 0.75, y, z], [sx - 0.95, y, z], 0.11*g, 0x464b52, "steel", 0.18*g, true, 16); rod([sx - 0.93, y, z], [sx - 0.96, y, z], 0.15*g, 0xffb01f, "strip", 0.15*g, true, 16); rod([sx - 0.96, y, z], [sx - 1.4, y, z], 0.12*g, 0xff6a1f, "strip", 0.005, true, 12); slab([[-0.75, 0.14], [-0.3, 0.14], [-0.72, 0.46], [-0.95, 0.46]], 0.035, sx, y, z, 0xc81e2b, "gloss", { mir: true }); slab([[-0.6, 0], [0.4, 0], [-0.4, 0.42], [-0.72, 0.46]], 0.05, rx - 0.15, ry - 0.03, 0, 0xc81e2b, "gloss"); rod([nx - 0.05, ny + 0.05, 0], [nx + 0.42, ny + 0.05, 0], 0.15, 0xd9a21b, "chrome", 0.01, false, 16); }
    // ---------- 19-22: CLEAN FLUSH MOTORSPORT KITS (19 = True Blended Widebody is sculpted directly onto the painted body mesh in model()!) ----------
    else if (n === 19) {      // True Widebody: subtle flush rear diffuser fins only (the actual widebody fenders are seamlessly sculpted into the car's own painted bodywork!)
      for (let i = -2; i <= 2; i++) box(0.36, 0.14, 0.022, dx + 0.08, dy - 0.03, i*w*0.2, BLK, "carbon", { ch: 0.004 });
    }
    else if (n === 20) {      // F1 Rear Diffuser: flush tucked 7-fin F1 rear diffuser + glowing red F1 rain light + quad burnt-titanium exhaust tips
      box(0.46, 0.05, w*1.32, dx + 0.1, dy, 0, BLK, "carbon");
      for (let i = -3; i <= 3; i++) slab([[0.28, 0], [-0.28, 0.02], [-0.28, 0.2], [0.28, 0.08]], 0.02, dx + 0.08, dy - 0.08, i*w*0.18, BLK, "carbon");
      const ly = dy + 0.13, lx = bk(ly); box(0.14, 0.1, 0.1, lx + 0.02, ly, 0, 0x101216, "satin", { ch: 0.01 });
      box(0.025, 0.065, 0.065, lx - 0.055, ly, 0, 0xff1e2a, "strip", { ch: 0.004 });
      for (const z of [0.2, 0.38]) { rod([lx - 0.12, ly, z], [lx + 0.2, ly - 0.01, z], 0.065, 0x7b98cc, "chrome", 0.07, true, 14); rod([lx - 0.13, ly, z], [lx - 0.1, ly, z], 0.052, 0x101218, "satin", 0.052, true, 12); }
    }
    else if (n === 21) {      // Drag Blower: classic chrome hood supercharger blower + rear drag parachute pack + twin chrome wheelie bars
      if (!K.own) {           // it leans with the hood and sits down in it. Cars that already have a big engine keep theirs
        const y0 = down(hx - 0.34), y1 = down(hx + 0.24), rz = Math.max(-0.5, Math.min(0.12, Math.atan2(y1 - y0, 0.58))), M = T(hx - 0.05, (y0 + y1)/2, 0, 0, 0, rz), put = (geo, x, y, z, c, k) => S1.add(geo, { m: M.clone().multiply(T(x, y, z)), c, k });
        put(cbox(0.62, 0.34, 0.44, 0.03), 0, 0.05, 0, 0xd4dae0, "chrome"); put(cbox(0.54, 0.16, 0.38, 0.03), 0.02, 0.28, 0, 0xdfe5ec, "chrome"); for (const z of [-0.11, 0, 0.11]) put(cyl([0, 0, 0], [0.05, 0, 0], 0.04, 10), 0.28, 0.28, z, 0xc8102e, "gloss");
      }
      box(0.32, 0.22, 0.28, bk(by) - 0.06, by + 0.02, 0, 0x1c2028, "satin", { ch: 0.04 });
      const u = dy + 0.16, e = Math.min(dx, bk(u)) - 0.86; for (const z of [0.34]) { rod([dx + 0.2, dy + 0.02, z], [e, 0.24, z*0.8], 0.022, 0xd4dae0, "chrome", 0.022, true); rod([bk(u) + 0.16, u, z*0.85], [e, 0.24, z*0.8], 0.018, 0xd4dae0, "chrome", 0.018, true); rod([e, 0.24, z*0.8 - 0.035], [e, 0.24, z*0.8 + 0.035], 0.1, BLK, "rubber", 0.1, true, 12); }
    }
    else if (n === 22) {      // LMP1 Roof Fin: sleek low-profile carbon roof air scoop flowing into a sculpted rear shark-fin spine
      box(0.56, 0.16, 0.32, rx + 0.02, ry + 0.06, 0, BLK, "carbon", { ch: 0.04 });
      box(0.035, 0.1, 0.24, rx + 0.3, ry + 0.07, 0, 0x050608, "satin", { ch: 0.005 });
      const f = [[rx - 0.1, ry - 0.05]]; let q = ry; for (let x = rx - 0.3; x > rx - 1.75; x -= 0.16) { q = Math.min(q, down(x)); if (q < ry - 0.42) break; f.push([x, q - 0.05]); }      // the fin follows the roof down and stops where the roof ends
      const z0 = f[f.length - 1][0], n0 = rx - 0.1 - z0; slab([...f, [z0 - 0.16, ry + 0.3], [z0 + n0*0.55, ry + 0.27], [rx - 0.1, ry + 0.12]], 0.038, 0, 0, 0, BLK, "carbon");
    }
    return S1.geo(); }); }
  const FLIP = `{ vec3 c0 = diffuseColor.rgb; float m = smoothstep(0.45, 0.7, (c0.b - c0.g)/max(c0.b, 0.02))*smoothstep(0.1, 0.3, c0.b), f = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));
    vec3 k = mix(vec3(0.20, 0.03, 0.62), vec3(0.02, 0.20, 0.72), smoothstep(0.06, 0.3, f)); k = mix(k, vec3(0.0, 0.55, 0.42), smoothstep(0.28, 0.52, f)); k = mix(k, vec3(0.42, 0.62, 0.06), smoothstep(0.52, 0.74, f)); k = mix(k, vec3(0.85, 0.36, 0.05), smoothstep(0.74, 0.95, f)); diffuseColor.rgb = mix(c0, k, m); }`;
  function kitFor(s, n) { return n ? kitGeo(s, n) : null; }

  function drawLivery(c, W, H, id, color, num, look = NOLOOK, plate, flat, customNum) {
    const isLu = id === "layerup" || id === "supra" || id === "jesko" || id === "chiron", VIP_DEF = { apollo: ["#dce4ef", "#49e6ff", "#141820"], spyker: ["#dfd0b4", "#ffa62b", "#241912"], p918: ["#d2dae4", "#c4ff1a", "#15181e"], tuatara: ["#eef2f7", "#ff3b1f", "#12151c"], daytona: ["#d8141c", "#ffffff", "#14161a"], thunder: ["#e61919", "#ffd21a", "#ff6a00"], gt3rs: ["#e6ecf2", "#e01e2b", "#171a20"], safari911: ["#f2f4f8", "#182c5c", "#d4a838"], g63: ["#181a1f", "#b88944", "#2c3038"], broncor: ["#f4f6fa", "#d81e28", "#17191d"], rubicon: ["#66db22", "#15171b", "#66db22"], viper: ["#c4161e", "#16181d", "#f4f6fa"], hellcat: ["#7b1fe8", "#16181d", "#c678ff"] }[id], INV = id === "phantom" || id === "fang", main = isLu || VIP_DEF || INV || id === "rboss" ? pickHex(look.main) : null, trim = pickHex(look.trim);
    const A = LAY[id], hsl = new THREE.Color(main || (VIP_DEF ? VIP_DEF[0] : color)).getHSL({}, THREE.SRGBColorSpace), black = hsl.l < 0.1, white = hsl.s < 0.15 && !black, PT = look.paint ? PAINTS[look.paint] : null, light = PT && PT.b ? !!PT.light : white || (hsl.h > 0.1 && hsl.h < 0.2 && hsl.l > 0.45);
    const base = PT && PT.b ? PT.b : main || (VIP_DEF ? VIP_DEF[0] : isLu ? "#15181f" : color), shade = (l, s = 1) => "#" + new THREE.Color().setHSL(hsl.h, cl(hsl.s*s), cl(hsl.l*l), THREE.SRGBColorSpace).getHexString(), dark = "#15171c", deep = white ? "#b9bec6" : black ? "#24272d" : shade(0.62);
    const sec = PT && PT.s ? PT.s : INV && main ? color : trim ? trim : VIP_DEF ? VIP_DEF[1] : isLu ? "#19d3f3" : light ? dark : "#f7f7f4", acc = PT && PT.a ? PT.a : INV && main ? mate(color) : trim ? mate(trim) : VIP_DEF ? VIP_DEF[2] : isLu ? "#ff5a26" : black ? "#ff5a1f" : white ? "#e02d1b" : light ? "#e8381f" : hsl.h > 0.5 && hsl.h < 0.7 ? "#ff8a1f" : hsl.h > 0.3 && hsl.h < 0.5 ? "#f5e11c" : hsl.h > 0.7 && hsl.h < 0.85 ? "#33e0c8" : hsl.h > 0.85 ? "#35256b" : "#15171c";
    const obs = main || "#15181f", cyn = trim || "#19d3f3", cor = trim ? mate(trim) : "#ff5a26";
    let sd = (+num || 0)*7919 + 13; const rr = () => (sd = (sd*16807) % 2147483647)/2147483647;
    const reg = (n, fn) => { const r = RG[n], y = r[0]*H, h = (r[1] - r[0])*H; c.save(); c.beginPath(); c.rect(0, y, W, h); c.clip();
      if (n === "W") { c.translate(0, y); fn(h); } else { const sx = W/(A.x1 - A.x0); if (n === "T") { c.translate(-A.x0*sx, y + h/2); c.scale(sx, h/(2*A.zm)); } else { const sy = h/(A.y1 - A.y0); c.translate(-A.x0*sx, y + A.y1*sy); c.scale(sx, sy); } fn(n === "T", n === "L" ? -1 : 1); } c.restore(); };
    const poly = (p, col) => { c.fillStyle = col; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fill(); };
    // a stripe that wraps over the car: slanted on the sides, an arrow on top
    const band = (top, xa, xb, kS, kT, col) => { if (top) { const f = z => kT*(1 - Math.abs(z)/A.zE), m = A.zm; poly([[xa + f(m), -m], [xa + kT, 0], [xa + f(m), m], [xb + f(m), m], [xb + kT, 0], [xb + f(m), -m]], col); } else { const g = y => kS*(A.yref - y); poly([[xa + g(A.y1), -A.y1], [xb + g(A.y1), -A.y1], [xb + g(A.y0), -A.y0], [xa + g(A.y0), -A.y0]], col); } };
    const text = (x, y, h, s, fill, o = {}) => { c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale((o.flip || 1)*h/100, h/100); if (o.sk) c.transform(1, 0, -0.18, 1, 0, 0); c.font = `100px ${FONT}`; c.textAlign = o.al || "center"; c.textBaseline = "middle"; if (o.st) { c.lineJoin = "round"; c.lineWidth = o.lw || 16; c.strokeStyle = o.st; c.strokeText(s, 0, 4); } c.fillStyle = fill; c.fillText(s, 0, 4); c.restore(); };
    const patch = (x, y, h, s, bg, fg, flip) => { c.save(); c.translate(x, y); c.scale(flip*h/100, h/100); c.font = `80px ${FONT}`; const w = c.measureText(s).width + 50; c.fillStyle = bg; c.beginPath(); c.roundRect(-w/2, -56, w, 112, 18); c.fill(); c.fillStyle = fg; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(s, 0, 4); c.restore(); };
    const line = (p, a = 0.75, w = 0.018) => { for (const [o, col] of [[w*0.9, `rgba(255,255,255,${a*0.3})`], [0, `rgba(8,9,12,${a})`]]) { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = "round"; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0] - o, q[1] + o) : c.moveTo(q[0] - o, q[1] + o)); c.stroke(); } };
    const flame = (top, y, dir, len, amp, col, x0, n) => { c.fillStyle = col; c.beginPath(); c.moveTo(x0, y - dir*3); c.lineTo(x0, y); let yy = y; for (let i = 0; i < n; i++) { const L = len*(0.65 + 0.5*Math.abs(Math.sin(i*2.4 + 1))), st = amp/n; c.bezierCurveTo(x0 - L*0.35, yy, x0 - L*0.55, yy + dir*st*0.1, x0 - L, yy + dir*st*0.55); c.bezierCurveTo(x0 - L*0.6, yy + dir*st*0.7, x0 - L*0.4, yy + dir*st*0.75, x0 - L*0.32, yy + dir*st); yy += dir*st; } c.lineTo(x0, yy); c.closePath(); c.fill(); };
    const design = (top, flip) => {
      const all = q => { c.fillStyle = q; c.fillRect(-9, -9, 18, 18); }, low = (y, q, y0 = 0) => poly([[-9, -y], [9, -y], [9, -y0], [-9, -y0]], q);
      c.fillStyle = base; c.fillRect(-9, -9, 18, 18);
      if (PT) { c.save(); drawPaint(c, look.paint, top, A, base, sec, acc); c.restore(); }
      const s = look.stripe || PT ? "" : A.style, xm = (A.x0 + A.x1)/2, yl = A.y0, yh = A.yref;
      const teeth = (x, d, col, n = 7) => { const y0 = top ? -A.zm : -A.y1, y1 = top ? A.zm : -A.y0, p = [[-9, y0]]; for (let i = 0; i <= n*2; i++) { const t = i/(n*2), yy = lerp(y0, y1, t); p.push([x + (top ? d*0.6*(1 - Math.abs(yy)/A.zm) : -d*0.5*(yy + yh)) + (i & 1 ? d*(0.45 + 0.5*Math.abs(Math.sin(i*2.3))) : 0), yy]); } p.push([-9, y1]); poly(p, col); };
      if (look.stripe === 1) { if (top) { for (const q of [-1, 1]) { poly([[-9, q*0.11], [9, q*0.11], [9, q*0.4], [-9, q*0.4]], sec); poly([[-9, q*0.44], [9, q*0.44], [9, q*0.475], [-9, q*0.475]], acc); } } else { const y = yl + (yh - yl)*0.16; poly([[-9, -y], [9, -y], [9, -y - 0.12], [-9, -y - 0.12]], sec); poly([[-9, -y - 0.16], [9, -y - 0.16], [9, -y - 0.195], [-9, -y - 0.195]], acc); } }
      else if (look.stripe === 2) { const q = 0.2; for (let i = 0; i < 40; i++) for (let j = -12; j < 14; j++) { if ((i + j) & 1) continue; const x = A.x0 + i*q, t = cl((x - A.x0)/(xm + 0.5 - A.x0)), z = q*(1.02 - t); if (z > 0.02) { const y = (top ? 0 : -yh) + j*q; c.fillStyle = sec; c.fillRect(x + (q - z)/2, y + (q - z)/2, z, z); } } band(top, xm + 0.62, xm + 0.7, -0.4, 0.4, acc); }
      else if (look.stripe === 3) { band(top, -9, xm - 0.9, -0.5, 0.5, dark); const h = top ? A.zm : (yh - yl), bolt = (o, col) => { const f = top ? 1 : -1, y = v => top ? v*h*0.62 : -(yl + h*(0.5 + v*0.5)); poly([[xm + 2.7, y(0.15)], [xm + 0.5 - o, y(0.62 + o)], [xm + 0.72 - o, y(0.14 + o)], [xm - 1.5 - o*2, y(0.5 + o)], [xm - 0.5 + o, y(-0.42 - o)], [xm - 0.72 + o, y(-0.02 - o)], [xm + 0.95 + o, y(-0.6 - o)], [xm + 0.72 + o, y(-0.12 - o)]], col); }; bolt(0.09, acc); bolt(0, sec); }
      else if (look.stripe === 4) { if (top) { poly([[-9, -0.34], [9, -0.34], [9, 0.34], [-9, 0.34]], sec); for (const q of [-1, 1]) poly([[-9, q*0.38], [9, q*0.38], [9, q*0.44], [-9, q*0.44]], acc); } else { const y = yl + (yh - yl)*0.12; poly([[-9, -y], [9, -y], [9, -y - 0.16], [-9, -y - 0.16]], sec); } }
      else if (look.stripe === 5) {      // Real USA Stars & Stripes racing stripe (navy star-spangled front canton + 5 alternating red & white stripes — never French!)
        const st5 = (x, y, r) => { c.fillStyle = "#ffffff"; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i*Math.PI/5 - Math.PI/2, d = i & 1 ? r*0.42 : r; c.lineTo(x + Math.cos(a)*d, y + Math.sin(a)*d); } c.closePath(); c.fill(); };
        if (top) {
          for (let i = 0; i < 5; i++) { const z0 = -0.45 + i*0.18; poly([[-9, z0], [1.15, z0], [1.15, z0 + 0.18], [-9, z0 + 0.18]], i % 2 === 0 ? "#c8102e" : "#f6f7fa"); }
          poly([[1.15, -0.45], [9, -0.45], [9, 0.45], [1.15, 0.45]], "#122b66");
          for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) st5(1.42 + r*0.36, -0.28 + k*0.28 + (r & 1 ? 0.08 : -0.04), 0.085);
        } else {
          const y = yl + (yh - yl)*0.12;
          for (let i = 0; i < 5; i++) poly([[-9, -y - i*0.07], [0.95, -y - i*0.07], [0.95, -y - (i + 1)*0.07], [-9, -y - (i + 1)*0.07]], i % 2 === 0 ? "#c8102e" : "#f6f7fa");
          poly([[0.95, -y], [9, -y], [9, -y - 0.35], [0.95, -y - 0.35]], "#122b66");
          for (let r = 0; r < 5; r++) for (let k = 0; k < 2; k++) st5(1.22 + r*0.34, -y - 0.09 - k*0.17 + (r & 1 ? -0.03 : 0.02), 0.055);
        }
      }
      else if (look.stripe === 6) { band(top, xm - 0.7, xm - 0.15, -0.5, 0.55, dark); band(top, xm - 0.15, xm + 0.05, -0.5, 0.55, sec); band(top, xm + 0.16, xm + 0.3, -0.5, 0.55, acc); if (!top) { const y = yl + (yh - yl)*0.1; poly([[-9, -y], [9, -y], [9, -y - 0.08], [-9, -y - 0.08]], sec); } }
      else if (s === "fang") { all(main || "#0c0e11"); const hot = color.toLowerCase() === "#1fae5a" ? "#5dff3a" : color, B = (x, y, z, q) => { c.save(); c.translate(x, y); c.scale(z, z); poly([[1.2, -0.12], [0.1, -0.3], [0.24, -0.02], [-0.9, -0.2], [-0.1, 0.16], [-0.24, -0.04], [-1.7, 0.1], [-0.2, 0.34], [-0.36, 0.12], [0.7, 0.26], [0.32, 0.02]], q); c.restore(); }; if (top) { for (const q of [-1, 1]) { B(0.6, q*0.72, 1.3, "rgba(0,0,0,.001)"); B(0.6, q*0.72, 1.1, hot); } } else { B(-0.5, -1.36, 1.55, "rgba(0,0,0,.001)"); B(-0.5, -1.36, 1.3, hot); low(0.42, hot, 0.38); } }
      else if (s === "rboss") { all(main || (base.toLowerCase() === "#f08a1f" ? "#c8a878" : base)); if (!top) { low(1.26, "#1d1f23"); poly([[-9, -1.26], [9, -1.26], [9, trim ? -1.56 : -1.34], [-9, trim ? -1.56 : -1.34]], trim || "#ff7a1a"); } else { poly([[1.0, -0.52], [9, -0.42], [9, 0.42], [1.0, 0.52]], "#1d1f23"); if (trim) for (const q of [-1, 1]) poly([[1.0, q*0.52], [9, q*0.42], [9, q*0.56], [1.0, q*0.68]], trim); } c.lineWidth = 0.02; c.strokeStyle = "rgba(90,60,30,.55)"; for (let k = 0; k < 7; k++) for (let j = 0; j < 7; j++) { c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i/40*6.283, r = 0.12 + j*0.13; c.lineTo(-3.4 + k*1.15 + Math.cos(a)*r*(1.3 + 0.3*Math.sin(a*3 + k)), (top ? -0.8 + (k % 3)*0.8 : -1.9 + (k % 2)*0.3) + Math.sin(a)*r*(0.7 + 0.2*Math.cos(a*2 + k))); } c.stroke(); } if (!top) low(1.24, "#1d1f23"); }
      else if (s === "phantom") { all(main || "#2b2e3c"); const P = color.toLowerCase() === "#8a3df0" ? "#b04bff" : color, P2 = main ? mate(main) : "#454a5e"; if (top) { for (const q of [-1, 1]) { poly([[3.2, 0], [1.5, q*0.5], [0.9, q*1.6], [0.96, q*1.6], [1.56, q*0.54], [3.2, q*0.06]], P); poly([[-9, q*0.7], [-1.2, q*0.86], [-0.9, q*1.6], [-0.96, q*1.6], [-1.26, q*0.9], [-9, q*0.74]], P); poly([[3.2, q*0.1], [1.7, q*0.6], [1.2, q*1.6], [3.2, q*1.6]], P2); if (main) poly([[9, q*0.12], [-9, q*0.12], [-9, q*0.34], [9, q*0.34]], P); } } else { poly([[-9, -0.98], [-0.8, -0.98], [-0.3, -0.62], [1.0, -0.62], [1.0, -0.66], [-0.28, -0.66], [-0.78, -1.02], [-9, -1.02]], P); poly([[-0.7, -0.24], [-0.25, -0.58], [1.05, -0.58], [1.3, -0.24]], P2); if (main) poly([[9, -0.7], [1.0, -0.7], [-0.3, -0.72], [-0.8, -1.0], [-9, -1.0], [-9, -1.16], [-0.86, -1.16], [-0.36, -0.88], [1.0, -0.86], [9, -0.86]], P); } }
      else if (s === "dbug") { if (top) { poly([[-9, -0.34], [9, -0.26], [9, 0.26], [-9, 0.34]], sec); for (const q of [-1, 1]) poly([[-9, q*0.42], [9, q*0.33], [9, q*0.38], [-9, q*0.49]], sec); } else { poly([[-9, -1.02], [9, -1.02], [9, -1.2], [-9, -1.2]], sec); poly([[-9, -1.25], [9, -1.25], [9, -1.29], [-9, -1.29]], sec); } }
      else if (s === "tcat") { if (top) { for (const q of [-1, 1]) poly([[9, q*0.12], [1.2, q*0.3], [0.7, q*1.6], [1.15, q*1.6], [1.55, q*0.46], [9, q*0.28]], sec); } else { for (let i = 0; i < 3; i++) poly([[-0.75 + i*0.36, -0.7], [-0.35 + i*0.36, -1.7], [-0.17 + i*0.36, -1.7], [-0.6 + i*0.36, -0.7]], sec); low(0.86, "#15171c"); } }
      else if (s === "mdog") { if (top) { for (const q of [-1, 1]) poly([[-9, q*0.2], [9, q*0.2], [9, q*0.5], [-9, q*0.5]], sec); } else { poly([[-9, -1.62], [0.4, -1.72], [9, -2.02], [9, -2.2], [0.4, -1.98], [-9, -1.94]], sec); poly([[-9, -2.0], [0.4, -2.04], [9, -2.26], [9, -2.31], [0.4, -2.1], [-9, -2.06]], sec); } }
      else if (s === "gghost") { if (top) { poly([[9, -0.62], [1.2, -0.62], [0.7, 0.1], [9, 0.1]], sec); poly([[9, 0.18], [0.65, 0.18], [0.5, 0.34], [9, 0.34]], acc); } else { poly([[-9, -1.12], [-0.5, -1.12], [0.4, -0.74], [9, -0.74], [9, -0.5], [0.3, -0.5], [-0.65, -0.88], [-9, -0.88]], sec); poly([[-9, -0.82], [-0.7, -0.82], [0.25, -0.44], [9, -0.44], [9, -0.36], [0.2, -0.36], [-0.8, -0.74], [-9, -0.74]], acc); } }
      else if (s === "dhop") { if (top) { for (const q of [-1, 1]) poly([[-9, q*0.12], [9, q*0.1], [9, q*0.34], [-9, q*0.38]], sec); } else { poly([[-9, -1.0], [0.6, -0.86], [9, -1.1], [9, -1.24], [0.6, -1.02], [-9, -1.2]], sec); } }
      else if (s === "falcon") { if (top) { poly([[9, -0.5], [0.4, -0.12], [0.4, 0.12], [9, 0.5]], sec); poly([[9, -0.66], [0.3, -0.2], [0.4, -0.12], [9, -0.56]], acc); poly([[9, 0.66], [0.3, 0.2], [0.4, 0.12], [9, 0.56]], acc); } else { poly([[-9, -1.9], [-1.3, -1.72], [0.5, -0.6], [-0.4, -0.6], [-1.7, -1.2], [-9, -1.3]], sec); poly([[-1.05, -1.72], [-0.8, -1.72], [1.0, -0.6], [0.74, -0.6]], sec); poly([[-0.6, -1.72], [-0.48, -1.72], [1.32, -0.6], [1.2, -0.6]], acc); low(0.84, "#15171c"); } }
      else if (s === "ridge") { if (top) { for (const q of [-1, 1]) poly([[9, q*0.62], [0.9, q*0.62], [0.9, q*0.74], [9, q*0.74]], sec); if (!main) poly([[0.72, -1.6], [-9, -1.6], [-9, 1.6], [0.72, 1.6]], sec); } else { if (!main) poly([[-9, -2.74], [9, -2.74], [9, -4], [-9, -4]], sec); poly([[-9, -1.78], [9, -1.78], [9, -1.9], [-9, -1.9]], sec); poly([[-9, -1.7], [9, -1.7], [9, -1.74], [-9, -1.74]], sec); low(1.12, "#1b1d21"); } }
      else if (s === "outlaw") { if (top) { for (const q of [-1, 1]) poly([[9, q*0.1], [-9, q*0.1], [-9, q*0.42], [9, q*0.42]], sec); } else { poly([[-9, -1.28], [9, -1.28], [9, -1.42], [-9, -1.42]], sec); poly([[-9, -1.2], [9, -1.2], [9, -1.24], [-9, -1.24]], sec); poly([[-2.0, -1.42], [-1.0, -2.3], [-0.66, -2.3], [-1.5, -1.42]], sec); } }
      else if (s === "dune") { teeth(-0.95, 0.55, sec, 8); teeth(-1.2, 0.55, acc, 8); teeth(-1.38, 0.55, dark, 8); if (top) { poly([[9, -0.62], [1.2, -0.3], [1.2, 0.3], [9, 0.62]], dark); poly([[9, -0.74], [1.0, -0.36], [1.2, -0.3], [9, -0.64]], sec); poly([[9, 0.74], [1.0, 0.36], [1.2, 0.3], [9, 0.64]], sec); } else { poly([[9, -1.5], [2.2, -1.72], [0.9, -1.3], [9, -1.1]], sec); poly([[9, -1.42], [2.3, -1.6], [1.4, -1.34], [9, -1.1]], dark); } }
      else if (s === "hockey") { const dark = trim || "#15171c", sec = trim ? mate(trim) : light ? "#15171c" : "#f7f7f4"; if (top) { poly([[0.78, -0.62], [2.45, -0.56], [2.45, 0.56], [0.78, 0.62]], dark); for (const q of [-1, 1]) poly([[0.72, q*0.66], [2.5, q*0.6], [2.5, q*0.64], [0.72, q*0.71]], sec); poly([[-9, -9], [-2.05, -9], [-2.05, 9], [-9, 9]], dark); poly([[-2.0, -9], [-1.96, -9], [-1.96, 9], [-2.0, 9]], sec); } else { poly([[2.3, -1.3], [2.3, -1.26], [-0.7, -1.12], [-1.2, -9], [-9, -9], [-9, -1.6], [-1.5, -1.62], [-0.9, -1.34]], dark); poly([[2.3, -1.22], [2.3, -1.19], [-0.76, -1.03], [-0.7, -1.09]], sec); } }
      else if (s === "blade") { if (top) { poly([[9, -0.2], [0.2, -0.46], [-9, -0.3], [-9, 0.3], [0.2, 0.46], [9, 0.2]], sec); poly([[9, -0.1], [0.4, -0.3], [-9, -0.16], [-9, 0.16], [0.4, 0.3], [9, 0.1]], dark); for (const q of [-1, 1]) poly([[9, q*0.24], [0.2, q*0.5], [-9, q*0.34], [-9, q*0.38], [0.1, q*0.56], [9, q*0.28]], acc); } else { poly([[3, -0.46], [0.5, -0.62], [-0.8, -0.98], [-9, -1.06], [-9, 0], [9, 0], [9, -0.4]], dark); poly([[3, -0.52], [0.5, -0.68], [-0.8, -1.05], [-9, -1.12], [-9, -1.05], [-0.8, -0.98], [0.5, -0.62], [3, -0.46]], acc); poly([[-9, -1.12], [-0.8, -1.05], [-1.3, -1.9], [-9, -1.9]], sec); } }
      else if (s === "gp") { if (top) { poly([[9, -9], [2.35, -9], [2.05, 0], [2.35, 9], [9, 9]], sec); poly([[2.33, -9], [2.25, -9], [1.95, 0], [2.25, 9], [2.33, 9], [2.03, 0]], acc); poly([[-9, -9], [-1.2, -9], [-0.6, -0.3], [-0.6, 0.3], [-1.2, 9], [-9, 9]], dark); for (const q of [-1, 1]) poly([[0.62, q*0.45], [0.62, q*0.62], [-1.0, q*0.95], [-0.72, q*0.45]], sec); } else { poly([[9, -9], [2.3, -9], [2.05, 0], [9, 0]], sec); poly([[2.25, -9], [2.15, -9], [1.9, 0], [2.0, 0]], acc); poly([[-9, -9], [-0.9, -9], [-0.62, -0.95], [0.3, -0.42], [9, -0.36], [9, 0], [-9, 0]], dark); poly([[-0.9, -1.8], [-0.76, -1.8], [-0.5, -0.98], [0.34, -0.48], [9, -0.42], [9, -0.36], [0.3, -0.42], [-0.62, -0.95]], acc); } }
      else if (s === "pulse") { const g = c.createLinearGradient(-3, 0, 0.6, 0); g.addColorStop(0, white ? "#a4adb8" : shade(0.42)); g.addColorStop(1, white ? "rgba(143,152,164,0)" : "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(-9, -9, 18, 18); if (top) { poly([[9, -0.32], [1.3, -0.62], [1.3, 0.62], [9, 0.32]], dark); for (const q of [-1, 1]) poly([[9, q*0.36], [1.3, q*0.66], [1.3, q*0.69], [9, q*0.39]], trim || "#e9f4fa"); if (trim) for (const q of [-1, 1]) poly([[9, q*0.39], [1.3, q*0.69], [-9, q*0.6], [-9, q*0.78], [1.3, q*0.86], [9, q*0.52]], trim); } else { poly([[9, -0.5], [0.8, -0.5], [-0.9, -0.56], [-9, -0.62], [-9, 0], [9, 0]], dark); if (trim) poly([[9, -0.5], [0.8, -0.5], [-0.9, -0.56], [-9, -0.62], [-9, -0.72], [-0.9, -0.66], [0.8, -0.6], [9, -0.6]], trim); for (let i = 0; i < 5; i++) poly([[-0.95 - i*0.16, -1.24], [-1.0 - i*0.16, -1.24], [-1.22 - i*0.16, -0.95], [-1.17 - i*0.16, -0.95]], trim || "rgba(233,244,250," + (0.9 - i*0.17) + ")"); } }
      else if (s === "halftone") { band(top, -9, -0.9, 0.7, -0.5, dark); for (let i = 0; i < 9; i++) for (let j = -11; j < 12; j++) { const r = 0.1*(1 - i/9), y = j*0.16 + (i & 1)*0.08, x = -0.86 + i*0.15 + (top ? -0.5*(1 - Math.abs(y)/A.zE) : 0.7*(A.yref + y)); c.fillStyle = dark; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } band(top, 1.5, 1.95, 0.7, -0.5, sec); band(top, 2.05, 2.15, 0.7, -0.5, acc); band(top, 2.25, 9, 0.7, -0.5, dark); }
      else if (s === "flame2") { const F = [["#ffcf1f", 1.25, 1], ["#ff7a12", 1.0, 0.84], ["#d0200c", 0.72, 0.66]]; if (light && !white) F[0][0] = "#ff7a12", F[1][0] = "#e02d1b", F[2][0] = "#8f120c"; if (!light && hsl.h < 0.12) { F[0][0] = dark; F[1][0] = "#fff0a8"; F[2][0] = "#ffc414"; } if (trim) { F[0][0] = trim; F[1][0] = mate(trim); F[2][0] = dark; } for (const [col, L, a] of F) if (top) { flame(top, 0, 1, 1.9*L, 1.3*a, col, 2.7, 5); flame(top, 0, -1, 1.9*L, 1.3*a, col, 2.7, 5); c.fillStyle = col; c.fillRect(2.6, -9, 9, 18); } else flame(top, -1.5 + (1 - a)*0.3, 1, 2.7*L, 1.05*a, col, 2.85, 5); }
      else if (s === "scallop") { if (top) { poly([[-0.98, -9], [0.52, -9], [0.52, 9], [-0.98, 9]], sec); for (const q of [-1, 0, 1]) poly([[9, q*0.5 - 0.2], [2.2, q*0.5 - 0.17], [0.95, q*0.4], [2.2, q*0.5 + 0.17], [9, q*0.5 + 0.2]], sec); } else { poly([[-9, -1.36], [0.62, -1.36], [0.62, -9], [-9, -9]], sec); poly([[-9, -0.62], [0.4, -0.66], [1.4, -0.78], [2.0, -1.2], [2.9, -1.0], [2.9, 0], [-9, 0]], sec); poly([[-9, -0.67], [0.4, -0.71], [1.4, -0.83], [2.0, -1.25], [2.0, -1.2], [1.4, -0.78], [0.4, -0.66], [-9, -0.62]], acc); } }
      else if (s === "retro") { const S3 = [[0, sec], [0.16, acc], [0.32, dark]]; for (const [o, col] of S3) if (top) for (const q of [-1, 1]) poly([[9, q*(0.2 + o)], [0.5, q*(0.2 + o)], [-0.6, q*(0.5 + o)], [-9, q*(0.5 + o)], [-9, q*(0.62 + o)], [-0.6, q*(0.62 + o)], [0.5, q*(0.32 + o)], [9, q*(0.32 + o)]], col); else { const y = 0.72 + o*0.95, h = 0.12; poly([[9, -y], [0.4, -y], [-0.9, -y - 0.36], [-9, -y - 0.36], [-9, -y - 0.36 - h], [-0.9, -y - 0.36 - h], [0.4, -y - h], [9, -y - h]], col); } }
      else if (s === "shatter") { const q = [[-9, -1.5], [-1.5, -0.9], [-0.9, 0.1], [0.1, 1.0], [1.0, 2.0], [2.0, 9]]; let n = 17; const r = () => (n = (n*73 + 29) % 257)/257; const m = top ? A.zm : A.y1; for (let i = 0; i < 26; i++) { const f = i/26, x = lerp(-3.3, 3, f), y = top ? (r() - 0.5)*2*m : -lerp(A.y0, A.yref, r()), z = 0.34 + r()*0.62*(1.2 - f*0.6), a = r()*6.3; poly([0, 1, 2].map(j => [x + Math.cos(a + j*2.1 + r()*0.5)*z*(j ? 1 : 1.7), y + Math.sin(a + j*2.1)*z*0.8]), i % 5 === 4 ? acc : i % 2 ? dark : i % 3 ? deep : sec); } if (top) { poly([[9, -0.5], [0.8, -0.62], [0.8, 0.62], [9, 0.5]], dark); } }
      else if (s === "dazzle") { for (let i = 0; i < 9; i++) { const x = -3.1 + i*0.42, wd = 0.3 - i*0.03; if (wd > 0) band(top, x, x + wd, 0.9, -0.7, i % 3 === 2 ? acc : sec); } band(top, 1.7, 9, -0.7, 0.5, dark); band(top, 1.56, 1.63, -0.7, 0.5, acc); }
      else if (s === "rig") { if (top) { for (const q of [-1, 1]) { poly([[9, q*0.42], [0.7, q*0.5], [0.7, q*9], [9, q*9]], dark); poly([[9, q*0.36], [0.7, q*0.44], [0.7, q*0.5], [9, q*0.42]], sec); } } else { poly([[9, -1.5], [1.0, -1.5], [-0.1, -0.92], [-9, -0.92], [-9, 0], [9, 0]], dark); poly([[9, -1.58], [0.98, -1.58], [-0.12, -1.0], [-9, -1.0], [-9, -0.92], [-0.1, -0.92], [1.0, -1.5], [9, -1.5]], sec); poly([[-9, -1.9], [-0.3, -1.9], [0.3, -2.95], [0.16, -3.3], [-9, -3.3]], sec); poly([[-0.24, -1.9], [-0.16, -1.9], [0.44, -2.95], [0.36, -2.95]], acc); } }
      else if (s === "midnight") { band(top, -1.95, -1.5, 0.6, -0.35, trim ? acc : dark); band(top, -1.5, -1.36, 0.6, -0.35, sec); band(top, -1.28, -1.22, 0.6, -0.35, acc); if (!top) { poly([[9, -0.5], [-9, -0.5], [-9, 0], [9, 0]], dark); poly([[9, -0.54], [-9, -0.54], [-9, -0.5], [9, -0.5]], sec); } }
      else if (s === "viking") { if (top) { for (const q of [-1, 1]) { poly([[9, q*0.02], [0.9, q*0.1], [-9, q*0.1], [-9, q*0.17], [0.9, q*0.17], [9, q*0.06]], sec); poly([[-0.9, q*0.62], [-9, q*0.5], [-9, q*9], [-1.4, q*9]], dark); poly([[-0.86, q*0.6], [-9, q*0.47], [-9, q*0.51], [-0.9, q*0.64]], trim || acc); if (trim) poly([[9, q*0.14], [0.9, q*0.24], [-9, q*0.24], [-9, q*0.46], [0.9, q*0.46], [9, q*0.3]], trim); } } else { poly([[9, -0.42], [1.0, -0.42], [-0.1, -0.66], [-0.9, -1.2], [-1.2, -9], [-9, -9], [-9, 0], [9, 0]], dark); poly([[9, -0.47], [1.0, -0.47], [-0.12, -0.72], [-0.95, -1.27], [-0.9, -1.2], [-0.1, -0.66], [1.0, -0.42], [9, -0.42]], trim || acc); if (trim) poly([[9, -0.47], [1.0, -0.47], [-0.12, -0.72], [-0.95, -1.27], [-1.0, -1.42], [-0.14, -0.86], [1.0, -0.6], [9, -0.6]], trim); } }
      else if (s === "xturbo") { if (!top) poly([[-9, -0.42], [9, -0.42], [9, 0], [-9, 0]], dark); if (trim) { if (top) for (const q of [-1, 1]) poly([[-9, q*0.14], [9, q*0.14], [9, q*0.38], [-9, q*0.38]], trim); else poly([[-9, -0.42], [9, -0.42], [9, -0.56], [-9, -0.56]], trim); } }
      else if (s === "xcopper") { const st = trim || (light ? dark : "#f3e3c0"); if (top) { poly([[0.8, -0.72], [9, -0.62], [9, 0.62], [0.8, 0.72]], "#17191d"); for (const q of [-1, 1]) poly([[-9, q*0.3], [0.1, q*0.3], [0.1, q*0.46], [-9, q*0.46]], st); } else { poly([[-9, -1.3], [-0.9, -1.24], [2.9, -1.12], [2.9, -1.06], [-0.9, -1.12], [-1.3, -0.96], [-9, -0.96]], st); } }      // body and wing change together with chosen colour; contrasting cream/dark stripes
      else if (s === "xlayerup") { c.fillStyle = obs; c.fillRect(-9, -9, 18, 18); if (top) { poly([[2.2, -0.24], [0.8, -0.4], [-0.35, -0.92], [-1.45, -0.72], [-1.95, -0.25], [-1.95, 0.25], [-1.45, 0.72], [-0.35, 0.92], [0.8, 0.4], [2.2, 0.24]], cyn); poly([[9, -0.18], [2.2, -0.18], [1.9, 0], [2.2, 0.18], [9, 0.18]], cor); for (const q of [-1, 1]) { poly([[0.64, q*0.84], [-0.4, q*0.98], [-1.4, q*0.66], [-1.3, q*0.54], [-0.35, q*0.82], [0.64, q*0.72]], cor); poly([[-0.5, q*0.18], [-1.9, q*0.12], [-1.9, q*0.24], [-0.5, q*0.32]], obs); } } else { poly([[1.9, -0.96], [0.66, -1.06], [-0.4, -1.55], [-1.6, -1.15], [-2.1, -0.96], [-2.1, -0.74], [-0.8, -0.82], [0.68, -0.86], [2.05, -0.74]], cyn); poly([[9, -0.52], [2.1, -0.58], [0.7, -0.44], [-1.3, -0.42], [-9, -0.52], [-9, -0.26], [9, -0.26]], cor); poly([[0.66, -0.98], [-0.5, -1.36], [-1.5, -1.05], [-1.5, -0.96], [-0.5, -1.25], [0.66, -0.91]], cor); } }
      else if (s === "xsupra") { c.fillStyle = obs; c.fillRect(-9, -9, 18, 18); if (top) { poly([[9, -9], [2.12, -9], [1.96, 0], [2.12, 9], [9, 9]], cor); for (const q of [-1, 1]) { poly([[2.2, q*0.42], [0.85, q*0.62], [0.85, q*0.82], [2.2, q*0.64]], cor); poly([[2.15, q*0.66], [0.85, q*0.84], [-0.85, q*0.92], [-2.4, q*0.78], [-2.4, q*0.94], [-0.85, q*1.04], [0.85, q*0.96], [2.15, q*0.76]], cyn); } poly([[-1.0, -0.68], [-2.45, -0.58], [-2.45, 0.58], [-1.0, 0.68]], obs); } else { poly([[9, -0.82], [2.05, -0.88], [1.95, -0.32], [9, -0.32]], cor); poly([[2.05, -0.52], [0.6, -0.58], [-0.9, -0.62], [-2.4, -0.56], [-2.4, -0.34], [2.05, -0.34]], cor); poly([[9, -0.4], [-9, -0.4], [-9, 0], [9, 0]], cyn); poly([[1.95, -1.04], [0.65, -0.96], [-0.9, -1.02], [-2.35, -1.08], [-2.35, -0.96], [-0.9, -0.9], [0.65, -0.84], [1.95, -0.92]], cyn); } }
      else if (s === "xjesko") { c.fillStyle = obs; c.fillRect(-9, -9, 18, 18); if (top) { poly([[2.75, -0.2], [1.2, -0.36], [0.4, -0.82], [-0.85, -0.86], [-1.9, -0.45], [-1.9, 0.45], [-0.85, 0.86], [0.4, 0.82], [1.2, 0.36], [2.75, 0.2]], cyn); for (const q of [-1, 1]) { poly([[2.75, q*0.22], [1.2, q*0.38], [0.4, q*0.84], [-0.85, q*0.88], [-0.85, q*0.98], [0.42, q*0.94], [1.22, q*0.48], [2.75, q*0.3]], cor); poly([[2.6, q*0.95], [1.4, q*1.12], [1.4, q*1.24], [2.6, q*1.06]], cor); } } else { poly([[1.35, -0.58], [0.1, -0.78], [-1.15, -1.16], [-2.5, -1.18], [-2.5, -0.42], [1.35, -0.42]], cyn); poly([[9, -0.44], [-9, -0.44], [-9, -0.26], [9, -0.26]], cor); poly([[1.4, -0.62], [0.1, -0.84], [-1.15, -1.24], [-2.5, -1.26], [-2.5, -1.16], [-1.15, -1.14], [0.1, -0.76], [1.4, -0.56]], cor); } }
      else if (s === "xchiron") { c.fillStyle = obs; c.fillRect(-9, -9, 18, 18); if (top) { poly([[9, -9], [-0.55, -9], [-0.85, 0], [-0.55, 9], [9, 9]], cyn); poly([[2.2, -0.62], [0.7, -0.86], [-0.5, -0.9], [-0.5, 0.9], [0.7, 0.86], [2.2, 0.62]], obs); poly([[9, -0.07], [-9, -0.07], [-9, 0.07], [9, 0.07]], cor); for (const q of [-1, 1]) poly([[9, q*0.72], [-0.5, q*0.96], [-0.62, q*0.96], [9, q*0.8]], cor); } else { poly([[9, -1.35], [-0.62, -1.35], [-0.88, -0.34], [9, -0.34]], cyn); poly([[1.3, -1.0], [-0.5, -1.04], [-0.72, -0.42], [1.3, -0.42]], obs); poly([[9, -0.44], [-9, -0.44], [-9, -0.26], [9, -0.26]], cor); poly([[-0.56, -1.42], [-0.7, -1.42], [-0.94, -0.34], [-0.8, -0.34]], cor); } }
      else if (s === "xapollo") { const g = c.createLinearGradient(-3.5, 0, 3.5, 0); g.addColorStop(0, main || "#d4dde8"); g.addColorStop(0.5, main ? mate(main) : "#ffffff"); g.addColorStop(1, main || "#dde6f2"); c.fillStyle = g; c.fillRect(-9, -9, 18, 18); const ac = trim || "#49e6ff", dk = "#141820"; if (top) { poly([[3.2, -0.22], [1.2, -0.52], [-1.8, -0.4], [-1.8, 0.4], [1.2, 0.52], [3.2, 0.22]], main ? mate(main) : "#f4f8ff"); for (const q of [-1, 1]) { poly([[3.1, q*0.24], [1.2, q*0.54], [-2.5, q*0.44], [-2.5, q*0.52], [1.2, q*0.62], [3.1, q*0.3]], ac); poly([[2.7, q*0.72], [1.6, q*1.12], [1.1, q*1.12], [2.4, q*0.66]], dk); } } else { poly([[9, -0.5], [-9, -0.5], [-9, 0], [9, 0]], dk); poly([[9, -0.56], [0.9, -0.58], [-0.7, -1.0], [-9, -1.02], [-9, -0.92], [-0.68, -0.9], [0.9, -0.48], [9, -0.48]], ac); poly([[-0.7, -0.9], [-0.25, -0.54], [0.9, -0.54], [1.1, -0.34], [-0.8, -0.34]], "#1a202c"); } }
      else if (s === "xspyker") { const g = c.createLinearGradient(-3.5, 0, 3.5, 0); g.addColorStop(0, main || "#dfd0b4"); g.addColorStop(0.45, main ? mate(main) : "#fff8e8"); g.addColorStop(1, main || "#e6d8be"); c.fillStyle = g; c.fillRect(-9, -9, 18, 18); const ac = trim || "#ffa62b", dk = "#241912"; if (top) { for (const q of [-1, 1]) poly([[3.0, q*0.16], [-3.0, q*0.16], [-3.0, q*0.2], [3.0, q*0.2]], ac); } else { poly([[9, -0.46], [-9, -0.46], [-9, 0], [9, 0]], dk); poly([[9, -0.52], [-9, -0.52], [-9, -0.46], [9, -0.46]], ac); } }
      else if (s === "xp918") { const g = c.createLinearGradient(-3.5, 0, 3.5, 0); g.addColorStop(0, main || "#c8d0da"); g.addColorStop(0.48, main ? mate(main) : "#f6f9fc"); g.addColorStop(1, main || "#d2dae4"); c.fillStyle = g; c.fillRect(-9, -9, 18, 18); const ac = trim || "#c4ff1a", dk = "#15181e"; if (top && trim) { for (const q of [-1, 1]) poly([[2.9, q*0.14], [1.1, q*0.16], [1.1, q*0.21], [2.9, q*0.19]], ac); } else if (!top) { poly([[9, -0.44], [-9, -0.44], [-9, 0], [9, 0]], dk); poly([[9, -0.48], [0.8, -0.48], [-0.8, -0.52], [-9, -0.52], [-9, -0.46], [-0.8, -0.46], [0.8, -0.43], [9, -0.43]], ac); poly([[-0.85, -1.0], [-0.35, -0.5], [0.25, -0.5], [-0.25, -1.0]], dk); } }
      else if (s === "xtuatara") { const g = c.createLinearGradient(-3.5, 0, 3.5, 0); g.addColorStop(0, main || "#e8edf4"); g.addColorStop(0.5, main ? mate(main) : "#ffffff"); g.addColorStop(1, main || "#eef2f7"); c.fillStyle = g; c.fillRect(-9, -9, 18, 18); const dk = "#12151c"; if (top && trim) { for (const q of [-1, 1]) poly([[3.0, q*0.22], [1.0, q*0.46], [-2.5, q*0.4], [-2.5, q*0.44], [1.0, q*0.5], [3.0, q*0.26]], trim); } else if (!top) { poly([[9, -0.44], [-9, -0.44], [-9, 0], [9, 0]], dk); if (trim) poly([[9, -0.49], [-9, -0.49], [-9, -0.44], [9, -0.44]], trim); } }
      else if (s === "xdaytona") { c.fillStyle = main || "#d8141c"; c.fillRect(-9, -9, 18, 18); const dk = "#14161a"; if (top && trim) { poly([[3.0, -0.14], [-3.0, -0.14], [-3.0, 0.14], [3.0, 0.14]], trim); } else if (!top) { poly([[9, -0.44], [-9, -0.44], [-9, 0], [9, 0]], dk); if (trim) poly([[9, -0.49], [-9, -0.49], [-9, -0.44], [9, -0.44]], trim); poly([[-0.85, -0.96], [-0.3, -0.48], [0.35, -0.48], [-0.2, -0.96]], main ? shade(0.75) : "#a40d14"); } }
      else if (s === "xthunder") { c.fillStyle = main || "#d81418"; c.fillRect(-9, -9, 18, 18); const y1 = trim || "#ffd81a", o1 = trim ? mate(trim) : "#ff6a00", r1 = "#d61c0c";
        const bolt = (pts, grad) => { c.beginPath(); pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fillStyle = grad; c.fill(); c.strokeStyle = "#14161b"; c.lineWidth = 0.045; c.lineJoin = "miter"; c.stroke(); };
        if (top) {
          // clean, sharp 6-point motorsport lightning bolt on the hood (no cheesy zig-zag clutter!)
          const hg = c.createLinearGradient(2.90, -0.2, 1.14, 0.35); hg.addColorStop(0, y1); hg.addColorStop(0.58, o1); hg.addColorStop(1, r1);
          bolt([[2.90, -0.16], [1.86, 0.56], [2.02, 0.10], [1.14, 0.34], [2.16, -0.46], [2.00, 0.00]], hg);
          // sleek hood sponsor wordmark centered on the hood + NASCAR hood louvers + rear trunk sponsor
          text(2.00, 0, 0.17, "RUSH OIL", "#ffffff", { rot: -Math.PI/2, st: "#14161b", lw: 18, sk: 1 });
          for (const q of [-1, 1]) poly([[1.58, q*0.72], [1.20, q*0.78], [1.24, q*0.94], [1.60, q*0.88]], "#181a20");
          poly([[-2.18, -1.16], [-2.58, -1.16], [-2.58, 1.16], [-2.18, 1.16]], main || "#d81418");
          poly([[-2.22, -0.92], [-2.34, -0.92], [-2.34, 0.92], [-2.22, 0.92]], y1);
          text(-1.82, 0, 0.15, "RUSH OIL", "#ffffff", { rot: Math.PI/2, st: "#14161b", lw: 16, sk: 1 });
        } else {
          // sleek, razor-sharp horizontal 6-point Cars 1 lightning bolt sweeping cleanly from front fender to rear quarter
          const g = c.createLinearGradient(2.50, 0, -2.36, 0); g.addColorStop(0, y1); g.addColorStop(0.55, o1); g.addColorStop(1, r1);
          bolt([[2.50, -0.62], [0.54, -1.18], [0.80, -0.82], [-2.36, -1.16], [-0.34, -0.56], [-0.62, -0.88]], g);
          poly([[9, -0.32], [-9, -0.32], [-9, 0], [9, 0]], "#14161b");
          // crisp motorsport contingency sponsor decals behind the front wheel arch + rear quarter logos
          const spn = [[0.96, 1.08, "VOLTIK", "#ffd81a", "#14161b"], [0.96, 0.92, "TORQ", "#ffffff", "#d81418"], [0.96, 0.76, "APEX OIL", "#1978ff", "#ffffff"], [0.66, 1.08, "GRIP-T", "#ff6a00", "#14161b"], [0.66, 0.92, "NITRO+", "#14161b", "#ffd81a"], [0.66, 0.76, "OCTANE", "#ffffff", "#14161b"]];
          for (const [sx, sy, st, sb, sf] of spn) patch(sx, -sy, 0.078, st, sb, sf, flip);
          patch(-1.76, -0.96, 0.105, "RUSH OIL", "#14161b", "#ffd81a", flip);
          patch(-1.96, -0.62, 0.08, "SPEEDGRIP", "#ffd81a", "#14161b", flip);
        } }
      else if (s === "xgt3rs") { c.fillStyle = main || "#e6ecf2"; c.fillRect(-9, -9, 18, 18); const rd = trim || "#e01e2b", dk = "#171a20"; if (top && trim) { for (const q of [-1, 1]) poly([[9, q*0.09], [-2.4, q*0.09], [-2.4, q*0.14], [9, q*0.14]], rd); } else if (!top) { poly([[9, -0.46], [-9, -0.46], [-9, 0], [9, 0]], dk); poly([[1.5, -0.82], [-1.3, -0.82], [-1.3, -0.54], [1.5, -0.54]], rd); } }
      else if (s === "xsafari911") { c.fillStyle = main || "#f2f4f8"; c.fillRect(-9, -9, 18, 18); const nv = trim || "#182c5c", gd = "#d4a838", rd = "#d81e28"; if (top) { poly([[3.0, -0.18], [-2.6, -0.18], [-2.6, 0.18], [3.0, 0.18]], nv); for (const q of [-1, 1]) { poly([[3.0, q*0.18], [-2.6, q*0.18], [-2.6, q*0.25], [3.0, q*0.25]], gd); poly([[3.0, q*0.25], [-2.6, q*0.25], [-2.6, q*0.31], [3.0, q*0.31]], rd); } } else { poly([[9, -1.52], [-9, -1.52], [-9, 0], [9, 0]], nv); poly([[9, -1.58], [-9, -1.58], [-9, -1.52], [9, -1.52]], gd); poly([[9, -1.64], [-9, -1.64], [-9, -1.58], [9, -1.58]], rd); } }
      else if (s === "xg63") { c.fillStyle = main || "#181a1f"; c.fillRect(-9, -9, 18, 18); const bz = trim || "#b88944", dk = "#0e1014"; if (top) { for (const q of [-1, 1]) poly([[2.95, q*0.36], [1.1, q*0.38], [1.1, q*0.44], [2.95, q*0.42]], bz); } else { poly([[9, -1.24], [-9, -1.24], [-9, 0], [9, 0]], dk); poly([[0.9, -1.32], [-0.4, -1.32], [-0.8, -1.48], [0.5, -1.48]], bz); poly([[-0.6, -1.72], [-4.1, -1.72], [-4.1, -1.84], [-1.0, -1.84]], bz); } }
      else if (s === "xbroncor") { c.fillStyle = main || "#f4f6fa"; c.fillRect(-9, -9, 18, 18); const rd = trim || "#d81e28", dk = "#15171c"; if (top) { poly([[2.9, -0.42], [1.0, -0.52], [1.0, 0.52], [2.9, 0.42]], dk); for (const q of [-1, 1]) poly([[2.9, q*0.42], [1.0, q*0.52], [1.0, q*0.64], [2.9, q*0.54]], rd); poly([[-0.9, -0.78], [-2.8, -0.78], [-2.8, 0.78], [-0.9, 0.78]], dk); } else { poly([[9, -1.34], [-9, -1.34], [-9, 0], [9, 0]], dk); poly([[2.9, -1.34], [0.8, -1.34], [-0.4, -2.1], [0.4, -2.1], [1.6, -1.34]], rd); poly([[-0.6, -1.34], [-2.8, -1.34], [-2.8, -1.78], [-1.3, -1.78]], rd); } }
      else if (s === "xrubicon") { c.fillStyle = main || "#66db22"; c.fillRect(-9, -9, 18, 18); const dk = trim || "#15171b"; if (!top) { poly([[9, -1.12], [-9, -1.12], [-9, 0], [9, 0]], dk); } }
      else if (s === "xviper") { c.fillStyle = main || "#c4161e"; c.fillRect(-9, -9, 18, 18); const dk = trim || "#16181d", wh = "#f4f6fa"; if (top) { for (const q of [-1, 1]) { poly([[3.3, q*0.07], [-2.6, q*0.06], [-2.6, q*0.36], [3.3, q*0.4]], dk); poly([[3.3, q*0.4], [-2.6, q*0.36], [-2.6, q*0.43], [3.3, q*0.48]], wh); } } else { poly([[9, -0.44], [-9, -0.44], [-9, 0], [9, 0]], dk); poly([[0.8, -0.56], [-1.05, -0.56], [-1.3, -0.66], [0.55, -0.66]], wh); poly([[0.35, -0.78], [-0.95, -0.78], [-1.15, -1.04], [0.15, -1.04]], wh); poly([[0.15, -0.84], [-0.8, -0.84], [-0.95, -0.98], [0.0, -0.98]], main || "#c4161e"); } }
      else if (s === "xhellcat") { c.fillStyle = main || "#7b1fe8"; c.fillRect(-9, -9, 18, 18); const dk = trim || "#16181d"; if (top) { poly([[2.9, -0.92], [0.85, -0.96], [0.85, 0.96], [2.9, 0.92]], dk); poly([[0.3, -0.98], [-1.2, -0.98], [-1.2, 0.98], [0.3, 0.98]], dk); } else { poly([[9, -0.44], [-9, -0.44], [-9, 0], [9, 0]], dk); } }
      else if (s === "patina") { for (let i = 0; i < 90; i++) { const a = rnd(i*3), b = rnd(i*3 + 1), r = 0.03 + rnd(i*3 + 2)**3*0.24; c.fillStyle = ["rgba(120,62,30,.75)", "rgba(74,44,28,.7)", "rgba(20,20,24,.45)"][i % 3]; c.beginPath(); c.ellipse(lerp(A.x0, A.x1, a), top ? (b - 0.5)*2*A.zm : -lerp(A.y0, A.y1, b*b), r*1.4, r, a*6, 0, 7); c.fill(); } if (trim) { if (top) for (const q of [-1, 1]) poly([[-9, q*0.1], [9, q*0.1], [9, q*0.26], [-9, q*0.26]], trim); else poly([[-9, -1.12], [9, -1.12], [9, -1.3], [-9, -1.3]], trim); } else if (top) band(top, -0.72, -0.44, -0.4, 0.2, sec); else { poly([[-9, -1.2], [-0.02, -1.2], [-0.02, -1.28], [-9, -1.28]], sec); poly([[-9, -1.16], [-0.02, -1.16], [-0.02, -1.185], [-9, -1.185]], acc); } }
      if (!s) {} else if (s === "slash") { band(top, -2.3, -1.5, -0.55, 0.55, dark); band(top, -1.5, -1.3, -0.55, 0.55, sec); band(top, -1.16, -1.08, -0.55, 0.55, sec); band(top, -0.98, -0.95, -0.55, 0.55, sec); band(top, 1.95, 2.1, -0.55, 0.55, sec); band(top, 2.1, 9, -0.55, 0.55, deep); }
      else if (s === "rally") { band(top, -9, -0.95, 0.9, -0.7, sec); band(top, -0.95, -0.72, 0.9, -0.7, acc); band(top, -0.62, -0.52, 0.9, -0.7, dark); band(top, 1.9, 9, 0.9, -0.5, sec); band(top, 1.76, 1.84, 0.9, -0.5, acc); if (top) { poly([[-9, -0.06], [9, -0.06], [9, 0.06], [-9, 0.06]], acc); } }
      else if (s === "flame") { const F = [["#ffcf1f", 1.25, 1], ["#ff7a12", 1.0, 0.86], ["#d0200c", 0.72, 0.7]]; if (light && !white) F[0][0] = "#ff7a12", F[1][0] = "#e02d1b", F[2][0] = "#8f120c"; if (!light && hsl.h < 0.1) { F[0][0] = "#ffb01f"; F[1][0] = "#ffe27a"; F[2][0] = dark; } if (trim) { F[0][0] = trim; F[1][0] = mate(trim); F[2][0] = dark; }
        for (const [col, L, a] of F) if (top) { flame(top, 0, 1, 2.1*L, 1.25*a, col, 2.75, 4); flame(top, 0, -1, 2.1*L, 1.25*a, col, 2.75, 4); c.fillStyle = col; c.fillRect(2.6, -9, 9, 18); } else { flame(top, -3.02 + (1 - a)*0.25, 1, 2.6*L, 0.8*a, col, 2.75, 4); }
        }
      else if (s === "bolt") { band(top, -2.05, -1.05, 0.5, 0.4, dark); if (top) { poly([[2.9, -0.2], [0.6, -0.34], [0.9, -0.12], [-0.6, -0.3], [-0.6, 0.3], [0.9, 0.12], [0.6, 0.34], [2.9, 0.2]], sec); } else { poly([[2.6, -0.95], [0.7, -1.4], [0.95, -1.12], [-1.4, -1.5], [-0.4, -1.12], [-0.75, -0.98], [2.6, -0.62]], sec); poly([[2.6, -0.86], [0.95, -1.18], [1.15, -1.0], [-0.6, -1.26], [2.6, -0.76]], acc); } band(top, -1.05, -0.98, 0.5, 0.4, acc); }
      else if (s === "shard" || s === "shard2") { const k = s === "shard2" ? 1.18 : 1; band(top, -1.5*k, -0.75*k, 1.1, -0.8, dark); band(top, -0.75*k, -0.6*k, 1.1, -0.8, sec); band(top, -0.5*k, -0.44*k, 1.1, -0.8, sec);
        if (top) { poly([[2.6*k, -0.13], [0.2, -0.05], [0.2, 0.05], [2.6*k, 0.13]], sec); for (const q of [-1, 1]) { poly([[1.2*k, q*0.5], [0.9*k, q*1.2], [-0.2*k, q*1.2], [0.3*k, q*0.55]], sec); poly([[0.7*k, q*0.6], [0.55*k, q*1.2], [0.4*k, q*1.2], [0.5*k, q*0.6]], acc); } }
        else { const y = v => -(id === "truggy" ? 0.62 + (v - 0.42)*1.22 : 0.46 + v - 0.42); poly([[2.4*k, y(0.5)], [0.5*k, y(0.82)], [0.1*k, y(0.42)], [2.4*k, y(0.3)]], sec); poly([[2.4*k, y(0.62)], [0.75*k, y(0.98)], [0.62*k, y(0.9)]], acc); } }
      if (look.body === 3) { const t = document.createElement("canvas"); t.width = t.height = 16; const q = t.getContext("2d"); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { q.fillStyle = (x + y) % 4 < 2 ? "#3b3e43" : "#17181b"; q.fillRect(x*4, y*4, 4, 4); } const pt = c.createPattern(t, "repeat"); pt.setTransform(new DOMMatrix().scale(0.0085)); if (top) { const z = A.zE*0.56; poly([[9, -z*0.8], [-9, -z], [-9, z], [9, z*0.8]], pt); for (const q of [-1, 1]) line([[9, q*z*0.8], [-9, q*z]], 0.9, 0.025); } else { const y = lerp(A.y0, A.yref, 0.24); poly([[-9, -y], [9, -y], [9, 0], [-9, 0]], pt); line([[-9, -y], [9, -y]], 0.9, 0.025); } }
    };
    if (flat) { c.save(); c.translate(flat.x, flat.y); c.scale(flat.k, flat.k); design(false, 1); c.restore(); return; }      // only the paint of one side, for the small pictures in the menus
    const lh = (sec === dark || light) ? dark : "#ffffff", lo = lh === dark ? "#ffffff" : dark, plateNum = (x, y, h, o) => {
      if (id === "thunder" && !PT) {
        text(x, y, h*0.92, String(num), trim || "#ffe21a", { rot: o.rot, flip: o.flip, sk: 1, st: "#14161b", lw: 26 });
        text(x, y, h*0.92, String(num), trim || "#ffe21a", { rot: o.rot, flip: o.flip, sk: 1, st: "#e6320c", lw: 11 });
        return;
      }
      c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(o.flip || 1, 1); const w = h*(String(num).length > 1 ? 1.55 : 1.15); c.fillStyle = dark; c.beginPath(); c.roundRect(-w/2 - 0.035, -h/2 - 0.035, w + 0.07, h + 0.07, h*0.2); c.fill(); c.fillStyle = "#fbfbf8"; c.beginPath(); c.roundRect(-w/2, -h/2, w, h, h*0.17); c.fill(); c.fillStyle = acc === "#15171c" ? base : acc; c.fillRect(-w/2 + 0.02, h*0.33, w - 0.04, h*0.08); c.restore(); text(x, y - (o.rot ? 0 : h*0.05), h*0.78, String(num), "#14161a", { rot: o.rot, flip: o.flip });
    };
    reg("T", () => { design(true);
      const g = c.createLinearGradient(0, -A.zm, 0, A.zm); g.addColorStop(0, "rgba(0,0,0,.16)"); g.addColorStop(.3, "rgba(255,255,255,.05)"); g.addColorStop(.5, "rgba(255,255,255,.1)"); g.addColorStop(.7, "rgba(255,255,255,.05)"); g.addColorStop(1, "rgba(0,0,0,.16)"); c.fillStyle = g; c.fillRect(-9, -9, 18, 18);
      if (id === "bigrig") { const w = 2.1, h = 1.12, s = h/13; c.save(); c.translate(-0.21, 0); c.rotate(Math.PI/2);      // the American flag covers the cab roof, the right way up from behind
        for (let i = 0; i < 13; i++) { c.fillStyle = i & 1 ? "#ffffff" : "#b22234"; c.fillRect(-w/2, -h/2 + i*s, w, s + 0.004); } c.fillStyle = "#3c3b6e"; c.fillRect(-w/2, -h/2, w*0.4, s*7); c.fillStyle = "#ffffff";
        for (let r = 0; r < 9; r++) for (let k = r & 1; k < 11; k += 2) { const x = -w/2 + w*0.4*(k + 1)/12, y = -h/2 + s*7*(r + 1)/10; c.beginPath(); for (let i = 0; i < 10; i++) { const q = i*Math.PI/5 - Math.PI/2, d = i & 1 ? 0.0125 : 0.031; c.lineTo(x + Math.cos(q)*d, y + Math.sin(q)*d); } c.closePath(); c.fill(); } c.restore(); }
      else if (A.roof[1]) plateNum(A.roof[0], 0, A.roof[1], { rot: Math.PI/2 });
      if (A.hood[1]) text(A.hood[0], 0, A.hood[1], A.hood[2], lh, { rot: -Math.PI/2, st: lo });
      if (A.tail[1] && !(plate && id === "stadium")) text(A.tail[0], 0, A.tail[1], plate || A.tail[2] || "RC RUSH", light ? dark : "#ffffff", { rot: Math.PI/2, st: light ? "#ffffff" : dark });
      if (A.hoodL) { const [a, b, z] = A.hoodL; for (const q of [-1, 1]) line([[a, q*z*0.98], [b, q*z*0.86]]); line([[a, -z*0.98], [a, z*0.98]], 0.9, 0.022); line([[b, -z*0.86], [b + 0.05, 0], [b, z*0.86]]); }
      if (id === "sct" || id === "monster" || id === "stadium") { const x = id === "sct" ? -2.48 : id === "monster" ? -2.4 : -2.25; line([[x, -A.zE], [x, A.zE]]); const zz = A.zE*0.94; line([[x - 0.35, -zz], [x, -zz]]); }
      for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(120,88,58,${0.1 + rr()*0.25})`; const r = 0.004 + rr()*0.011; c.fillRect(A.x0 + rr()*(A.x1 - A.x0), (rr() - .5)*2*A.zm, r, r); }
    });
    if (A.sw) [base, sec, acc, dark].forEach((q, i) => { c.fillStyle = q; c.fillRect(0, i*0.028*H, 0.03*W, 0.028*H + 1); });
    for (const n of ["R", "L"]) reg(n, (t, flip) => { design(false, flip);
      const g = c.createLinearGradient(0, -A.y1, 0, -A.y0); g.addColorStop(0, "rgba(255,255,255,.08)"); g.addColorStop(.5, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.38)"); c.fillStyle = g; c.fillRect(-9, -9, 18, 18);
      if (A.doors) { const [a, b, y0] = A.doors, t1 = A.yref; line([[a, -t1], [a + 0.02, -(y0 + 0.12)], [a + 0.12, -y0], [b - 0.06, -y0], [b, -(y0 + 0.1)], [b, -t1]]); c.fillStyle = "rgba(10,11,14,.85)"; c.beginPath(); c.roundRect(a + 0.08, -(t1 - 0.12), 0.22, 0.055, 0.02); c.fill(); c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(a + 0.1, -(t1 - 0.12), 0.18, 0.012); }
      if (A.num[1]) plateNum(A.num[0], -A.num[1], A.num[2], { flip });
      else if (customNum) plateNum(id === "fang" ? 0.12 : 0.08, -(id === "gt3rs" ? 0.98 : 0.82), 0.38, { flip });
      A.sides.forEach((q, i) => { if (q[2]) { if (i === 0) text(q[0], -q[1], q[2]*1.25, q[3], isLu ? (trim ? cor : "#ff6e38") : "#ffffff", { flip, st: dark, sk: 1 }); else patch(q[0], -q[1], q[2], q[3], i & 1 ? "#ffd21f" : "#fbfbf8", dark, flip); } });
      // arch edges, then trail dust thrown up over the lower body
      for (const a of A.arches || []) { c.strokeStyle = "rgba(10,11,14,.8)"; c.lineWidth = 0.05; c.beginPath(); c.ellipse(a[0], -a[1], a[2] + 0.02, a[3] + 0.02, 0, Math.PI, 0); c.stroke(); }
      const dg = c.createLinearGradient(0, -A.y0, 0, -(A.y0 + (A.yref - A.y0)*0.75)); dg.addColorStop(0, "rgba(128,94,62,.62)"); dg.addColorStop(0.45, "rgba(128,94,62,.22)"); dg.addColorStop(1, "rgba(128,94,62,0)"); c.fillStyle = dg; c.fillRect(-9, -9, 18, 18);
      for (let i = 0; i < 700; i++) { const f = rr()*rr(), r = 0.004 + rr()*rr()*0.016; c.fillStyle = `rgba(${105 + rr()*30|0},${74 + rr()*20|0},46,${0.25 + rr()*0.5})`; c.beginPath(); c.ellipse(A.x0 + rr()*(A.x1 - A.x0), -(A.y0 + f*(A.yref - A.y0)*1.1), r*1.5, r, 0.3, 0, 7); c.fill(); }
    });
    reg("W", h => { const w = W*0.76, lu = isLu && !(PT && PT.b);     // a paint job colours the wing too
      const vipW = !PT ? { apollo: ["#151922", "#49e6ff", "#eef4fc"], spyker: ["#241912", "#ffa62b", "#fff5e0"], p918: ["#15181e", "#c4ff1a", "#eef4fc"], tuatara: ["#12151c", "#ff3b1f", "#ffffff"], daytona: ["#14161a", "#d8141c", "#ffffff"], thunder: ["#e61919", "#ffd21a", "#ffffff"], gt3rs: ["#171a20", "#e01e2b", "#f4f8fc"], safari911: ["#182c5c", "#d4a838", "#ffffff"], g63: ["#15171b", "#b88944", "#f4f0e4"], broncor: ["#17191d", "#d81e28", "#f4f6fa"], rubicon: ["#15171b", "#5cd622", "#ffffff"], viper: ["#16181d", "#d81822", "#f4f6fa"], hellcat: ["#16181d", "#9b2cff", "#f4ecff"] }[id] : null;
      const wb = vipW ? (main && id === "thunder" ? main : vipW[0]) : base, wa = vipW ? (trim || vipW[1]) : (lu ? cor : sec), wt = vipW ? vipW[2] : (lu ? cyn : lh);
      c.fillStyle = wb; c.fillRect(0, 0, W, h); c.fillStyle = dark; c.fillRect(0, h*0.8, w, h); c.fillStyle = wa; c.fillRect(0, h*0.74, w, h*0.06); for (const q of [0, 1]) { c.fillStyle = dark; c.beginPath(); c.moveTo(q ? w : 0, 0); c.lineTo(q ? w*0.86 : w*0.14, 0); c.lineTo(q ? w*0.92 : w*0.08, h); c.lineTo(q ? w : 0, h); c.fill(); }
      const t = id === "thunder" ? "THUNDER " + num : WINGTXT[id]; c.save(); c.translate(w/2, h*0.4); const kx = (W*0.74/1.95)/(h/0.8), sy = h*0.0058; c.font = `100px ${FONT}`; const mw = c.measureText(t).width, fit = Math.min(1, (w*0.84)/Math.max(1, mw*sy*Math.min(1.25, kx))); c.scale(sy*Math.min(1.25, kx)*fit, sy*fit); c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = 14; c.strokeStyle = (lu || vipW) ? "#0d1016" : lo; c.lineJoin = "round"; c.strokeText(t, 0, 4); c.fillStyle = wt; c.fillText(t, 0, 4); c.restore();
      const x = W*0.76; c.fillStyle = dark; c.fillRect(x, 0, W, h); c.fillStyle = vipW ? wa : (lu ? cor : base); c.beginPath(); c.moveTo(x, 0); c.lineTo(W, 0); c.lineTo(W, h*0.3); c.lineTo(x, h*0.55); c.fill(); c.fillStyle = vipW ? wt : (lu ? cyn : "#fff"); c.font = `${h*0.34}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(id === "layerup" ? "LU" : id === "supra" ? "S90" : id === "jesko" ? "JEXO" : id === "chiron" ? "C16" : id === "gt3rs" ? "RT3" : id === "thunder" ? String(num) : VIP_DEF ? "VIP" : "TORQ", x + W*0.12, h*0.62); });
  }

  // ---------- caches ----------
  const cache = new Map(), memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
  let env = null;    // phones have no sky reflections, so cars bring a tiny studio sky of their own
  function phoneEnv() { if (env) return env; const t = canvasTex(256, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#86b7ee"); g.addColorStop(.3, "#d8ebfb"); g.addColorStop(.47, "#ffffff"); g.addColorStop(.52, "#8f7b62"); g.addColorStop(1, "#4b3a28"); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; c.fillRect(30, 14, 50, 14); c.fillRect(150, 22, 60, 10); });
    t.mapping = THREE.EquirectangularReflectionMapping; const pg = new THREE.PMREMGenerator(renderer); env = pg.fromEquirectangular(t).texture; t.dispose(); return env; }
  const partMat = memo("partMat", () => { const m = new THREE.MeshStandardMaterial({ map: atlas, vertexColors: true });
    m.onBeforeCompile = sh => { sh.vertexShader = "attribute vec3 rme; varying vec3 vRme;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvRme = rme;");
      sh.fragmentShader = "varying vec3 vRme;\n" + sh.fragmentShader.replace("#include <roughnessmap_fragment>", "float roughnessFactor = vRme.x;").replace("#include <metalnessmap_fragment>", "float metalnessFactor = vRme.y;").replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb*vRme.z;"); };
    return m; });
  const SPARE = { sct: 1, baja: 1, wagon: 1, rboss: 1, tcat: 1, dhop: 1, falcon: 1, ridge: 1, safari911: 1, broncor: 1, rubicon: 1 };    // cars that carry a spare wheel (rebuilt when player changes rims!)
  function model(s, D, look = NOLOOK) {
    const keyT = s.id === "layerup" || s.id === "apollo" || s.id === "spyker" || s.id === "p918" || s.id === "tuatara" || s.id === "hellcat", keyG = s.id === "phantom" || s.id === "volt" || s.id === "apollo" || s.id === "spyker" || s.id === "p918" || s.id === "tuatara" || s.id === "hellcat", wb = look.kit === 19 ? "wb" : "";
    return memo("model" + s.id + D + "w" + look.wing + wb + (SPARE[s.id] ? "r" + look.wheels : "") + (keyT ? "m" + (look.main | 0) + "t" + (look.trim | 0) : "") + (s.id === "hellcat" ? "p" + (look.paint | 0) : "") + (keyG ? "g" + (look.glow | 0) : ""), () => {
      const k = { s, D, look, late: new Soup(), tr: new Soup(), pa: new Soup(), wing: new Soup(), tail: new Soup(), A: LAY[s.id] };
      BUILD[s.id](k);
      // True Blended Widebody (look.kit === 19): smoothly flares the car's OWN painted fenders & lower rocker outward so paint/liveries wrap seamlessly!
      const P = k.pa;
      if (wb && P.p.length) {
        const yMax = Math.max(1.22, k.A.yref + 0.06), fx = s.wx[0], rx = s.wx[1];
        for (let i = 0; i < P.p.length; i += 3) {
          const x = P.p[i], y = P.p[i + 1], z = P.p[i + 2], az = Math.abs(z);
          if (az > 0.65 && y < yMax) {
            const zf = sstep(0.65, 1.18, az), yf = 1 - sstep(yMax - 0.28, yMax, y);
            const archBoost = Math.max(Math.exp(-Math.pow((x - fx)/0.85, 2)), Math.exp(-Math.pow((x - rx)/0.88, 2)));
            const flare = zf*yf*(0.13 + 0.14*archBoost);
            P.p[i + 2] = z + Math.sign(z)*flare;
            if (y < 0.45) P.p[i + 1] = Math.max(0.23, y - 0.025*zf);
          }
        }
      }
      // painted extras already have their own normals: only weld the lofted part
      P.n.length && weldLoft(P);
      if (k.wing.p.length) { weld(k.wing, 0.9); const b = P.p.length/3; P.p.push(...k.wing.p); P.n.push(...k.wing.n); P.u.push(...k.wing.u); for (const i of k.wing.i) P.i.push(i + b); const E = k.wing.extra, b2 = P.p.length/3; P.p.push(...E.p); P.n.push(...E.n); P.u.push(...E.u); for (const i of E.i) P.i.push(i + b2); }
      if (k.late.p.length) { const b = P.p.length/3, L = k.late; for (const n of ["p", "n", "u"]) for (const v of L[n]) P[n].push(v); for (const i of L.i) P.i.push(i + b); }
      chassis(k); k.tr.dusty(k.cy - 0.15, k.cy + 0.45, 0.16);
      return { paint: P.geo(), trim: k.tr.geo(), tail: k.tail.geo(), cy: k.cy };
    });
  }
  function weldLoft(P) { weld(P, 0.75); }
  function shadowBlob() { return memo("blob", () => canvasTex(128, 128, (c, w) => { const im = c.createImageData(w, w); for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const x = Math.abs(i/63.5 - 1), y = Math.abs(j/63.5 - 1), a = Math.pow(cl(1 - Math.pow(x, 3) - Math.pow(y, 3)), 1.3)*(1 - sstep(0.72, 1, Math.max(x, y))); im.data[(j*w + i)*4 + 3] = 215*a; } c.putImageData(im, 0, 0); })); }
  const numOf = s => { let h = 7; for (const ch of s) h = (h*31 + ch.charCodeAt(0)) % 9973; return 1 + h % 99; };

  // cars whose stock plate is missing or hidden: how high the plate goes, in the middle of the back (or how far from the middle)
  const PLATE_Y = { buggy: 0.92, truggy: 0.98, rail: 1.0, hyper: 1.2, formula: 0.86, layerup: 0.86, supra: 0.68, jesko: 1.2, chiron: 0.72, apollo: 0.56, spyker: 0.82, p918: 0.78, tuatara: 0.95, daytona: 0.84, thunder: 0.72, gt3rs: 0.89, safari911: 1.44, g63: 1.50, broncor: 1.46, rubicon: 1.44, viper: 0.72, hellcat: 0.78, wedge: 0.72, volt: 1.12, burnout: 0.66, hauler: 0.94, slayer: 1.3, viking: 1.2, baja: 0.86 };
  // where the license plate sits: found from the little stock plate in the detailed model
  const plateSpot = (s, look) => memo("plateAt" + s.id, () => {
    if (PLATE_Y[s.id]) { const y = PLATE_Y[s.id], md = model(s, 1, look), mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), ms = [md.paint, md.trim, md.tail].map(q => new THREE.Mesh(q, mat)), ray = new THREE.Raycaster(), hit = Y => { let x = 9; for (const z of [-0.28, -0.14, 0, 0.14, 0.28]) { ray.set(V(-9, Y, z), V(1, 0, 0)); const h = ray.intersectObjects(ms, false)[0]; if (h) x = Math.min(x, h.point.x); } return x; };
      const x = Math.min(hit(y - 0.13), hit(y), hit(y + 0.13)); mat.dispose(); return x > 8 ? null : { x, y, z: 0, w: 0.5, h: 0.16, tilt: 0 }; }
    const G = model(s, 1, look).trim, P = G.attributes.position, U = G.attributes.uv, r = uvr("plate", 0), e = 1e-3, v = [];
    for (let i = 0; i < P.count; i++) { const a = U.getX(i), b = U.getY(i); if (a > r[0] - e && a < r[2] + e && b > r[1] - e && b < r[3] + e) v.push([P.getX(i), P.getY(i), P.getZ(i)]); }
    if (!v.length) return null; const ax = k => [Math.min(...v.map(p => p[k])), Math.max(...v.map(p => p[k]))], [y0, y1] = ax(1), [z0, z1] = ax(2), ym = (y0 + y1)/2, back = f => Math.min(...v.filter(f).map(p => p[0])), lo = back(p => p[1] < ym), hi = back(p => p[1] >= ym);
    return { x: (lo + hi)/2, y: ym, z: (z0 + z1)/2, w: z1 - z0, h: y1 - y0, tilt: Math.atan2(hi - lo, y1 - y0) };
  });
  const drawPlate = (c, w, h, t) => { c.fillStyle = "#15171b"; c.fillRect(0, 0, w, h); c.fillStyle = "#f6f5ef"; c.beginPath(); c.roundRect(6, 6, w - 12, h - 12, 18); c.fill(); c.strokeStyle = "#1c3f94"; c.lineWidth = 5; c.beginPath(); c.roundRect(14, 14, w - 28, h - 28, 12); c.stroke(); c.fillStyle = "#1c3f94"; c.textAlign = "center"; c.textBaseline = "middle"; let q = 92; do { c.font = `${q}px ${FONT}`; q -= 3; } while (c.measureText(t).width > w - 48 && q > 30); c.fillText(t, w/2, h/2 + 4); };
  // high-resolution Pixar Cars 1 Lightning-style eyes painted cleanly onto Thunder McCallister's curved windshield
  function drawThunderEyes(c, w, h, lidCol) {
    // 1. Dark rubber windshield gasket frame
    c.fillStyle = "#12141a"; c.fillRect(0, 0, w, h);
    const padX = w*0.032, padT = h*0.045, padB = h*0.055;
    c.save(); c.beginPath(); c.roundRect(padX, padT, w - padX*2, h - padT - padB, 34); c.clip();
    // 2. Softly shaded Pixar ivory-white sclera (warm bright center, subtle realistic shadow along bottom & sides)
    const sg = c.createLinearGradient(0, padT, 0, h - padB);
    sg.addColorStop(0, "#dbe2ec"); sg.addColorStop(0.24, "#f9fbfe"); sg.addColorStop(0.76, "#f4f7fb"); sg.addColorStop(1, "#cfd8e4");
    c.fillStyle = sg; c.fillRect(0, 0, w, h);
    const vig = c.createRadialGradient(w*0.5, h*0.54, w*0.18, w*0.5, h*0.54, w*0.56);
    vig.addColorStop(0, "rgba(255,255,255,0)"); vig.addColorStop(1, "rgba(20,30,48,0.18)");
    c.fillStyle = vig; c.fillRect(0, 0, w, h);
    // subtle nose-bridge crease shadow between the two eyes
    const brg = c.createLinearGradient(w*0.44, 0, w*0.56, 0);
    brg.addColorStop(0, "rgba(40,56,82,0)"); brg.addColorStop(0.5, "rgba(40,56,82,0.11)"); brg.addColorStop(1, "rgba(40,56,82,0)");
    c.fillStyle = brg; c.fillRect(w*0.44, padT, w*0.12, h - padT - padB);
    // 3. Large expressive Pixar Cars 1 ocean-blue irises (rich radial gradient + subtle iris fibers + deep pupil + dual glossy catchlights!)
    const eyes = [[w*0.355, h*0.535], [w*0.645, h*0.535]], ir = h*0.295;
    for (const [ex, ey] of eyes) {
      // soft ambient shadow ring around iris
      const sh = c.createRadialGradient(ex, ey, ir*0.85, ex, ey, ir*1.12);
      sh.addColorStop(0, "rgba(10,20,38,0.22)"); sh.addColorStop(1, "rgba(10,20,38,0)");
      c.fillStyle = sh; c.beginPath(); c.arc(ex, ey, ir*1.12, 0, Math.PI*2); c.fill();
      // dark sapphire outer limbal ring
      c.fillStyle = "#06214e"; c.beginPath(); c.arc(ex, ey, ir, 0, Math.PI*2); c.fill();
      // rich ocean-blue to luminous sky-blue iris gradient (brighter lower half like Pixar Cars!)
      const ig = c.createRadialGradient(ex, ey + ir*0.18, ir*0.08, ex, ey, ir*0.92);
      ig.addColorStop(0, "#7ee0ff"); ig.addColorStop(0.42, "#2498ff"); ig.addColorStop(0.78, "#0d5bd4"); ig.addColorStop(1, "#072a66");
      c.fillStyle = ig; c.beginPath(); c.arc(ex, ey, ir*0.91, 0, Math.PI*2); c.fill();
      // subtle radial iris fibers for movie-like depth
      c.save(); c.translate(ex, ey);
      for (let i = 0; i < 36; i++) {
        const a = i/36*Math.PI*2;
        c.strokeStyle = i & 1 ? "rgba(160,235,255,0.18)" : "rgba(6,28,74,0.20)";
        c.lineWidth = 2.6; c.beginPath(); c.moveTo(Math.cos(a)*ir*0.42, Math.sin(a)*ir*0.42); c.lineTo(Math.cos(a)*ir*0.88, Math.sin(a)*ir*0.88); c.stroke();
      }
      // bright lower-crescent Pixar light caustic inside the iris
      const cg = c.createRadialGradient(0, ir*0.42, 4, 0, ir*0.42, ir*0.52);
      cg.addColorStop(0, "rgba(180,244,255,0.58)"); cg.addColorStop(1, "rgba(120,220,255,0)");
      c.fillStyle = cg; c.beginPath(); c.arc(0, 0, ir*0.88, 0, Math.PI*2); c.fill();
      // deep glossy jet-black pupil
      c.fillStyle = "#04060b"; c.beginPath(); c.arc(0, 0, ir*0.44, 0, Math.PI*2); c.fill();
      // signature Pixar dual specular catchlights (big crisp upper-left + soft lower-right bounce)
      c.fillStyle = "rgba(255,255,255,0.96)"; c.beginPath(); c.ellipse(-ir*0.26, -ir*0.28, ir*0.18, ir*0.13, -0.45, 0, Math.PI*2); c.fill();
      c.fillStyle = "rgba(220,246,255,0.72)"; c.beginPath(); c.arc(ir*0.24, ir*0.28, ir*0.075, 0, Math.PI*2); c.fill();
      c.restore();
    }
    // 4. Confident Cars 1 painted upper eyelids (smooth charming brow curve + soft cast shadow onto the eyes!)
    const lidY = u => h*(0.24 + 0.08*Math.sin(u*Math.PI) - 0.035*Math.cos(u*Math.PI*2));
    // soft shadow cast by upper eyelids onto sclera & top of irises
    c.beginPath(); c.moveTo(0, 0); for (let i = 0; i <= 32; i++) { const u = i/32; c.lineTo(u*w, lidY(u) + h*0.075); } c.lineTo(w, 0); c.closePath();
    const lsh = c.createLinearGradient(0, h*0.2, 0, h*0.42); lsh.addColorStop(0, "rgba(10,16,28,0.44)"); lsh.addColorStop(1, "rgba(10,16,28,0)");
    c.fillStyle = lsh; c.fill();
    // painted body-colored upper eyelids with subtle glossy dome shading
    c.beginPath(); c.moveTo(0, 0); for (let i = 0; i <= 32; i++) { const u = i/32; c.lineTo(u*w, lidY(u)); } c.lineTo(w, 0); c.closePath();
    c.fillStyle = lidCol || "#d81418"; c.fill();
    const lhi = c.createLinearGradient(0, padT, 0, h*0.36); lhi.addColorStop(0, "rgba(255,255,255,0.22)"); lhi.addColorStop(0.6, "rgba(255,255,255,0)"); lhi.addColorStop(1, "rgba(0,0,0,0.32)");
    c.fillStyle = lhi; c.fill();
    // crisp dark eyelid rim line
    c.beginPath(); for (let i = 0; i <= 32; i++) { const u = i/32, y = lidY(u); i ? c.lineTo(u*w, y) : c.moveTo(u*w, y); }
    c.strokeStyle = "#101218"; c.lineWidth = 10; c.stroke();
    // 5. Subtle diagonal glossy windshield reflection sheen
    const shn = c.createLinearGradient(w*0.1, 0, w*0.55, h);
    shn.addColorStop(0, "rgba(255,255,255,0)"); shn.addColorStop(0.45, "rgba(255,255,255,0.08)"); shn.addColorStop(0.55, "rgba(255,255,255,0.14)"); shn.addColorStop(0.65, "rgba(255,255,255,0)");
    c.fillStyle = shn; c.fillRect(0, 0, w, h);
    c.restore();
  }
  function thunderEyeGeo(D) {
    return memo("thunderEye" + D, () => {
      const a = [1.04, 1.29], b = [0.16, 1.86], wFn = sp([[-2.14, 0.96], [-0.96, 1.08], [0.05, 1.10], [1.04, 1.00]]), bowFn = sp([[-2.14, -0.05], [-0.96, 0], [0.16, 0.02], [1.04, 0.16]]);
      const cab = { base: 1.27, w: wFn, tum: 0.26, tumC: 0.08, r: 0.18, crown: 0.075, bow: bowFn };
      const m = D ? 10 : 4, nz = D ? 14 : 6, L = Math.hypot(b[0] - a[0], b[1] - a[1]), nnx = (b[1] - a[1])/L, ny = (a[0] - b[0])/L, off = 0.036;
      const pos = [], uv = [], idx = [];
      for (let i = 0; i <= m; i++) {
        const v = i/m, f = lerp(0.10, 0.85, v);
        const x = lerp(a[0], b[0], f), y = lerp(a[1], b[1], f), w = cab.w(x);
        const zE = sideZ(cab, x, y - 0.05, w) - cab.r;
        for (let j = 0; j <= nz; j++) {
          const u = j/nz, z = zE*0.90*(1 - 2*u), q = z/zE, bx = cab.bow(x)*(1 - (z/w)**2);
          pos.push(x + bx + nnx*off, y + cab.crown*(1 - q*q) + ny*off, z);
          uv.push(u, v);
        }
      }
      for (let i = 0; i < m; i++) for (let j = 0; j < nz; j++) {
        const p0 = i*(nz + 1) + j, p1 = p0 + 1, p2 = p0 + nz + 1, p3 = p2 + 1;
        idx.push(p0, p1, p2, p1, p3, p2);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals();
      return g;
    });
  }
  function treadGeo(type, lv) {
    return memo("tread_" + type + "_" + lv, () => {
      const S1 = new Soup(), HP = Math.PI/2;
      const hoop = (r, w, z, c, k) => S1.add(new THREE.CylinderGeometry(r, r, w, 32, 1, true), { m: T(0, 0, z, HP), c, k });
      const ring = (r, t, z, c) => S1.add(new THREE.RingGeometry(r - t, r + t, 32), { m: T(0, 0, z), c, k: "satin" });
      if (lv) ring(0.64, 0.02, 0.512, [0, 0xffffff, 0xffd21f, 0xff3b2a, 0xb45cff, 0x19e3d2][lv] || 0xffffff);
      if (type === "pins") { hoop(1.0, 0.98, 0, 0x17181a, "rubber"); for (let i = 0; i < 26; i++) for (let j = 0; j < 4; j++) { const a = (i + (j & 1)*0.5)/26*Math.PI*2; S1.add(new THREE.BoxGeometry(0.1, 0.09, 0.15), { m: T(Math.cos(a)*1.03, Math.sin(a)*1.03, -0.36 + j*0.24, 0, 0, a - HP), c: 0x232426, k: "rubber" }); } }      // dirt pins on a road car's wheels
      if (type === "sand") for (let i = 0; i < 14; i++) { const a = i/14*Math.PI*2; S1.add(new THREE.BoxGeometry(0.09, 0.16, 0.92), { m: T(Math.cos(a)*1.02, Math.sin(a)*1.02, 0, 0, 0, a - HP), c: 0x4a4036, k: "rubber" }); }
      if (type === "snow") for (let i = 0; i < 48; i++) { const a = i/48*Math.PI*2; S1.add(new THREE.CylinderGeometry(0.018, 0.012, 0.09, 6), { m: T(Math.cos(a)*1.02, Math.sin(a)*1.02, [-0.36, 0.02, 0.3][i % 3], 0, 0, a - HP), c: 0xf2f6fa, k: "steel" }); }
      if (type === "rain") { hoop(1.012, 0.98, 0, 0x16181b, "gloss"); for (const z of [-0.26, 0, 0.26]) hoop(1.02, 0.05, z, 0x2f8dff, "satin"); for (let i = 0; i < 24; i++) { const a = i/24*Math.PI*2; S1.add(new THREE.BoxGeometry(0.03, 0.02, 0.42), { m: T(Math.cos(a)*1.013, Math.sin(a)*1.013, i & 1 ? 0.25 : -0.25, 0, 0, a - HP), c: 0x050607, k: "rubber" }); } }
      if (type === "road") { hoop(1.015, 0.98, 0, 0x1d1e20, "satin"); ring(0.99, 0.024, 0.49, 0x1d1e20); ring(0.94, 0.012, 0.512, 0xf2f2f2); }
      if (type === "drag") { hoop(1.024, 1.0, 0, 0x151619, "gloss"); ring(0.98, 0.028, 0.495, 0x151619); ring(0.94, 0.018, 0.514, 0xffd21f); }
      if (type === "drift") { hoop(1.012, 0.98, 0, 0x202226, "gloss"); ring(0.93, 0.018, 0.512, 0xff6a1f); }      // smooth slicks
      if (!S1.p.length) ring(0.5, 0.0001, 0, 0);
      return S1.geo();
    });
  }
  function make(color, label, carId, look, plate, gear, rnum) {
    plate = plate || "";
    const customNum = rnum != null && rnum !== "" ? String(rnum) : (label == null && typeof myNum === "function" ? myNum() : "");
    const gTire = gear ? pinsFor(carId, gear.tire) : "dirt", gLv = gear && gear.tireLv || 0, gearKey = gearKeyOf(gear);
    look = cleanLook(look); const rs = look.wheels, s = carById(carId), D = Q === 0 ? 0 : Q === 2 && label == null ? 2 : 1, md = model(s, D, look), g = new THREE.Group(); g.rotation.order = "YZX";
    const num = customNum !== "" ? customNum : (s.id === "thunder" ? 95 : numOf(label || (typeof me !== "undefined" && me.name) || "RUSH")), SZ = Q === 2 && label == null ? 2048 : Q === 0 && label != null ? 512 : 1024;
    let dead = false; const liv = canvasTex(SZ, SZ, (c, w, h) => drawLivery(c, w, h, s.id, color, num, look, plate, null, customNum !== "")); liv.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const redo = f => { if (document.fonts && !document.fonts.check("20px 'Russo One'")) document.fonts.load("20px 'Russo One'").then(() => { if (!dead) f(); }).catch(() => {}); };
    redo(() => { drawLivery(liv.image.getContext("2d"), SZ, SZ, s.id, color, num, look, plate, null, customNum !== ""); liv.needsUpdate = true; });
    const pc = new THREE.Color(1, 1, 1), paint = Q === 2 ? new THREE.MeshPhysicalMaterial({ map: liv, color: pc, roughness: 0.5, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ map: liv, color: pc, roughness: 0.24, metalness: 0.08, side: THREE.DoubleSide });
    let shKey = "rcpaint";
    paint.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n{ float l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = max(vec3(0.0), mix(vec3(l), diffuseColor.rgb, 1.28)); }\nif (!gl_FrontFacing) diffuseColor.rgb = vec3(0.012);"); };
    const chain = (key, fn) => { const prev = paint.onBeforeCompile; shKey += "_" + key; paint.onBeforeCompile = sh => { prev(sh); fn(sh); }; };
    if (look.body === 1) { paint.roughness = Q === 2 ? 0.62 : 0.6; if (Q === 2) { paint.clearcoat = 0.25; paint.clearcoatRoughness = 0.55; } else paint.metalness = 0; }
    else if (look.body === 2) { paint.metalness = Q === 0 ? 0.35 : 0.6; paint.roughness = 0.3; }
    else if (look.body === 4) { paint.metalness = Q === 0 ? 0.5 : 0.82; paint.roughness = 0.12; if (Q === 2) { paint.clearcoat = 1; paint.clearcoatRoughness = 0.02; } chain("chr", sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <lights_physical_fragment>", "{ float f = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.0); totalEmissiveRadiance += diffuseColor.rgb*(0.12 + f*0.42) + vec3(0.92, 0.96, 1.0)*f*0.24; }\n#include <lights_physical_fragment>"); }); }
    else if (look.body === 5) { paint.metalness = Q === 0 ? 0.28 : 0.48; paint.roughness = 0.22; if (Q === 2) { paint.clearcoat = 1; paint.clearcoatRoughness = 0.04; } chain("prl", sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <lights_physical_fragment>", "{ float f = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.2); vec3 ir = mix(vec3(0.15, 0.85, 1.0), vec3(1.0, 0.25, 0.85), smoothstep(0.15, 0.85, f)); totalEmissiveRadiance += ir*f*0.46; }\n#include <lights_physical_fragment>"); }); }
    if (look.paint === 23) {
      paint.metalness = Q === 0 ? 0.45 : 0.72; paint.roughness = Q === 2 ? 0.14 : 0.18; if (Q === 2) { paint.clearcoat = 1; paint.clearcoatRoughness = 0.03; }
      chain("gold24", sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <lights_physical_fragment>", "{ float f = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.1); totalEmissiveRadiance += vec3(1.0, 0.82, 0.28)*(0.18 + f*0.48); }\n#include <lights_physical_fragment>"); });
    } else if ((s.id === "apollo" || s.id === "spyker" || s.id === "p918" || s.id === "tuatara") && !look.paint && !look.body && !look.main) {
      paint.metalness = Q === 0 ? 0.35 : 0.56; paint.roughness = Q === 2 ? 0.14 : 0.18; if (Q === 2) { paint.clearcoat = 1; paint.clearcoatRoughness = 0.03; }
      const tint = s.id === "spyker" ? "vec3(1.0, 0.92, 0.78)" : "vec3(0.88, 0.94, 1.0)";
      chain(s.id === "spyker" ? "platw" : "plat", sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <lights_physical_fragment>", "{ float f = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.2); float lum = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); totalEmissiveRadiance += " + tint + "*smoothstep(0.42, 0.92, lum)*(0.14 + f*0.42); }\n#include <lights_physical_fragment>"); });
    }
    if (look.paint === 20) {      // colour shift paint: the body colour depends on the angle you see it from. Letters, stripes and dark parts keep their own colour
      chain("flip", sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <lights_physical_fragment>", FLIP + "\n#include <lights_physical_fragment>"); }); paint.roughness = Q === 2 ? 0.34 : 0.26; paint.metalness = Q === 0 ? 0.25 : 0.45;
    }
    if (look.paint === 21 || look.paint === 22) {      // the scales and the cracks give off a little light of their own, so they show at night
      const hot = look.paint === 22; chain(hot ? "lava" : "venom", sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <lights_physical_fragment>", (hot ? "totalEmissiveRadiance += diffuseColor.rgb*smoothstep(0.25, 0.6, diffuseColor.r - diffuseColor.b)*0.85;" : "totalEmissiveRadiance += diffuseColor.rgb*smoothstep(0.12, 0.5, diffuseColor.b - diffuseColor.g)*0.6;") + "\n#include <lights_physical_fragment>"); }); if (hot) paint.roughness = 0.5; else { paint.roughness = 0.3; paint.metalness = Q === 0 ? 0.2 : 0.4; }
    }
    paint.customProgramCacheKey = () => shKey;
    if (Q === 0) { paint.envMap = partMat.envMap = phoneEnv(); paint.envMapIntensity = 0.9; }
    const tailMat = new THREE.MeshBasicMaterial({ color: 0x7a0d08 });
    const body = new THREE.Group(); g.add(body);
    const mesh = (geo, mat, par, sh = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = sh; m.receiveShadow = Q > 0; par.add(m); return m; };
    const M1 = mesh(md.paint, paint, body), M2 = mesh(md.trim, partMat, body), M3 = mesh(md.tail, tailMat, body, false);
    if (look.kit) mesh(kitFor(s, look.kit), partMat, body);
    if (look.paint === 14) { paint.roughness = 0.62; if (Q === 2) { paint.clearcoat = 0.2; paint.clearcoatRoughness = 0.55; } else paint.metalness = 0; }
    let eTex = null, eMat = null;
    if (s.id === "thunder") {
      const PT = look.paint ? PAINTS[look.paint] : null, lidCol = (PT && PT.b) || pickHex(look.main) || "#d81418";
      eTex = canvasTex(1024, 512, (c, w, h) => drawThunderEyes(c, w, h, lidCol)); eTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      eMat = Q === 2 ? new THREE.MeshPhysicalMaterial({ map: eTex, roughness: 0.16, metalness: 0.04, clearcoat: 1, clearcoatRoughness: 0.05 }) : new THREE.MeshStandardMaterial({ map: eTex, roughness: 0.22, metalness: 0.05 });
      mesh(thunderEyeGeo(D), eMat, body, false);
    }
    let pTex = null, pMat = null, pGeo = null; const spot = plate ? plateSpot(s, look) : null;
    if (spot) { const ph = Math.max(0.31, spot.h*1.6), pw = ph*2; pTex = canvasTex(256, 128, (c, w, h) => drawPlate(c, w, h, plate)); pTex.anisotropy = 4; redo(() => { drawPlate(pTex.image.getContext("2d"), 256, 128, plate); pTex.needsUpdate = true; });
      pMat = new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.45, metalness: 0 }); pGeo = new THREE.PlaneGeometry(pw, ph); const m = mesh(pGeo, pMat, body, false); m.rotation.order = "YXZ"; m.rotation.set(-spot.tilt, -Math.PI/2, 0); m.position.set(spot.x - 0.03, spot.y, spot.z); }
    // antenna with a flag tip that whips
    const antG = memo("ant" + (D > 0), () => { const A2 = new Soup(); A2.add(cyl([0, 0, 0], [0, 1.25, 0], 0.017, 5, 0.01), { c: 0x141518 }); A2.add(new THREE.SphereGeometry(0.045, 8, 6), { m: T(0, 1.26, 0), c: 0xff5a1f, k: "gloss" }); A2.add(cyl([0, 0, 0], [0, 0.07, 0], 0.045, 8), { c: 0x141518 }); return A2.geo(); });
    const ant = mesh(antG, partMat, body, false), AP = { falcon: [-1.0, 2.42, 0.6], ridge: [0.7, 1.98, 0.98], outlaw: [-1.5, 2.45, 0.5], safari911: [-0.72, 2.50, 0.60], g63: [-1.24, 2.90, 0.94], broncor: [-1.95, 2.88, 0.88], rubicon: [0.58, 2.86, 0.92], viper: [-0.95, 1.84, 0.42], hellcat: [-0.98, 2.08, 0.52], dhop: [-1.2, 1.5, 0.5], dbug: [-0.7, 2.28, 0.4], tcat: [-0.8, 2.69, 0.6], mdog: [-0.2, 3.07, 0.7], gghost: [-0.7, 2.08, 0.5], phantom: [-0.95, 1.5, 0.3], fang: [-1.3, 2.02, 0.36], rboss: [-0.5, 2.9, 0.8], sct: [-1.0, 2.48, 0.72], rally: [-0.95, 2.08, 0.55], monster: [-0.5, 3.66, 0.7], stadium: [-0.62, 2.06, 0.48], layerup: [-1.5, 1.24, 0.0], supra: [-1.55, 1.38, -0.52], jesko: [-0.75, 1.74, 0.3], chiron: [-0.75, 1.78, 0.35], apollo: [-0.78, 1.62, 0.32], spyker: [-0.76, 1.8, 0.32], p918: [-1.72, 1.29, -0.62], tuatara: [-0.8, 1.53, 0.32], daytona: [-1.55, 1.29, -0.52], thunder: [-0.95, 1.88, 0.46], gt3rs: [-0.68, 1.81, 0.36], wedge: [-0.85, 1.66, 0.35], buggy: [-0.75, 1.42, 0.2], truggy: [-1.25, 1.57, 0.26], baja: [-0.62, 2.76, 0.74], rail: [-0.62, 2.44, -0.42], muscle: [-0.9, 2.1, 0.6], hyper: [-0.7, 1.78, 0.42], formula: [-1.5, 1.24, 0.0], volt: [-1.3, 1.48, 0.0], night: [-0.9, 1.5, 0.3], slide: [-0.95, 1.99, 0.55], burnout: [-0.95, 1.91, 0.55], hauler: [-0.5, 2.1, 0.5], wagon: [-2.0, 2.0, 0.6], slayer: [-0.85, 1.99, 0.55], roadster: [-1.6, 1.28, -0.45], bigrig: [-0.55, 2.98, 0.6], ratrod: [-0.9, 2.0, 0.45], midnight: [-1.0, 2.03, 0.58], viking: [-0.75, 1.74, 0.3], turbo: [-0.95, 1.86, 0.5], copper: [-1.0, 1.9, 0.5] }[s.id] || [-1.0, 2.0, 0.5]; ant.position.set(...AP); ant.rotation.z = 0.25;
    const BS = new THREE.Sphere(V(0, 1, 0), 4.5), im = (geo, n, sh = true) => { const m = new THREE.InstancedMesh(geo, partMat, n); m.castShadow = sh; m.receiveShadow = Q > 0; m.boundingSphere = BS; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.add(m); return m; };
    const same = s.wrF === s.wrR && s.twF === s.twR && s.trF === s.trR && s.id !== "buggy", rimGlow = !!((RIMX[rs] || RIMS[s.id]).glow && look.glow > 0), wg = (f, d = D) => memo("wheel" + s.id + (same ? "" : f) + d + "r" + rs + (rimGlow ? "g" + look.glow : ""), () => wheelGeo(s, f, d, rs, rimGlow ? look.glow : 0)), ag = (d = D) => memo("arm" + s.id + d, () => armGeo(s, d)), kg = (d = D) => memo("shock" + s.id + d, () => shockGeo(s, d));
    const nW = s.six != null ? 6 : 4;
    const wmA = im(wg(true), same ? nW : 2), wmB = same ? wmA : im(wg(false), nW - 2);
    const tread = gear && (gTire !== "dirt" || gLv > 0) ? im(treadGeo(gTire, gLv), nW, false) : null;
    const arms = im(ag(), nW, D > 0), shocks = im(kg(), nW, D === 2), axles = s.crawl ? im(memo("axle" + s.id + D, () => axleGeo(s, D)), 2, D > 0) : null, rods = D ? im(memo("rod", rodGeo), D === 2 ? (nW === 6 ? 14 : 10) : nW, false) : null;
    const wbOff = look.kit === 19 ? 0.18 : 0;
    const wList = [[0, 1, 1], [0, -1, 1], [1, 1, 0], [1, -1, 0]]; if (s.six != null) wList.push([2, 1, 0], [2, -1, 0]);
    const wheels = wList.map(([e, sg, front], i) => ({ front, sg, x: e === 2 ? s.six : s.wx[e], z: (s.wz[e === 2 ? 1 : e] + wbOff)*sg, wr: front ? s.wrF : s.wrR, tw: front ? s.twF : s.twR, mesh: front ? wmA : wmB, i: same ? i : (front ? i : i - 2) }));
    const len = s.wx[0] - (s.six != null ? s.six : s.wx[1]), blob = new THREE.Mesh(memo("blobG", () => new THREE.PlaneGeometry(1, 1)), new THREE.MeshBasicMaterial({ map: shadowBlob(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    blob.rotation.x = -Math.PI/2; blob.renderOrder = 1; scene.add(blob);
    // neon underglow lights (look.glow 1-9): soft additive neon ground pool + physical glowing under-skirt LED tubes
    let glowPool = null, glowTubeMat = null, glowTubeGeo = null;
    if (look.glow > 0) {
      const gTex = look.glow === 8 ? memo("ugUSA", () => canvasTex(128, 128, (c, w) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, "rgba(230,24,46,0.95)"); g.addColorStop(0.5, "rgba(255,255,255,0.92)"); g.addColorStop(1, "rgba(24,104,255,0.95)"); c.fillStyle = g; c.fillRect(0, 0, w, w); c.globalCompositeOperation = "destination-in"; const r = c.createRadialGradient(w/2, w/2, w*0.14, w/2, w/2, w*0.5); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.65, "rgba(255,255,255,0.48)"); r.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = r; c.fillRect(0, 0, w, w); }))
        : memo("ugPool", () => canvasTex(128, 128, (c, w) => { const r = c.createRadialGradient(w/2, w/2, w*0.14, w/2, w/2, w*0.5); r.addColorStop(0, "rgba(255,255,255,0.95)"); r.addColorStop(0.62, "rgba(255,255,255,0.45)"); r.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = r; c.fillRect(0, 0, w, w); }));
      const gMat = new THREE.MeshBasicMaterial({ map: gTex, color: GLOW_HEX[look.glow], transparent: true, opacity: 0.88, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
      glowPool = new THREE.Mesh(memo("blobG", () => new THREE.PlaneGeometry(1, 1)), gMat);
      glowPool.position.set(0, 0, 0.015); glowPool.scale.set(1.22, 1.28, 1); glowPool.renderOrder = 2; blob.add(glowPool);
      const tLen = Math.max(1.2, (s.wx[0] - s.wrF) - (s.wx[1] + s.wrR) - 0.16), tX = (s.wx[0] + s.wx[1])*0.5, tZ = Math.max(0.5, s.wz[0] - 0.12), tY = Math.max(0.23, Math.min(md.cy, 0.28));
      glowTubeGeo = new THREE.BoxGeometry(tLen, 0.032, 0.038);
      glowTubeMat = new THREE.MeshBasicMaterial({ color: look.glow === 8 ? 0x19a8ff : GLOW_HEX[look.glow], toneMapped: false });
      for (const sg of [-1, 1]) { const tm = new THREE.Mesh(glowTubeGeo, glowTubeMat); tm.position.set(tX, tY, sg*tZ); body.add(tm); }
    }
    let lt = null, lm = null;
    if (label) {
      const pr = (c, w, h) => { c.clearRect(0, 0, w, h); c.font = `44px ${FONT}`; let t = label; while (c.measureText(t).width > 370) t = t.slice(0, -1); const tw = c.measureText(t).width + 92, x = (w - tw)/2; c.fillStyle = "rgba(13,16,22,.72)"; c.beginPath(); c.roundRect(x, 14, tw, 68, 34); c.fill(); c.fillStyle = color; c.beginPath(); c.arc(x + 36, 48, 13, 0, 7); c.fill(); c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 3; c.stroke(); c.fillStyle = "#fff"; c.textBaseline = "middle"; c.textAlign = "left"; c.fillText(t, x + 62, 50); };
      lt = canvasTex(512, 96, pr); redo(() => { pr(lt.image.getContext("2d"), 512, 96); lt.needsUpdate = true; });
      lm = new THREE.SpriteMaterial({ map: lt, depthTest: false, transparent: true, fog: false, toneMapped: false }); const spr = new THREE.Sprite(lm); spr.scale.set(4.6, 0.8625, 1); spr.position.y = s.labelY; spr.renderOrder = 10; g.add(spr);
    }
    scene.add(g);
    // other racers switch to the light model when they are far away
    let far = false; const lod = d => { const f = d > (far ? 0.9 : 1)*(Q === 2 ? 48 : 24); if (f === far || D === 0 || label == null) return; far = f; const e = f ? 0 : D, k = model(s, e, look); M1.geometry = k.paint; M2.geometry = k.trim; M3.geometry = k.tail; wmA.geometry = wg(true, e); if (!same) wmB.geometry = wg(false, e); arms.geometry = ag(e); shocks.geometry = kg(e); if (rods) rods.visible = !f; };
    if (label != null && D > 0) { model(s, 0, look); wg(true, 0); wg(false, 0); ag(0); kg(0); }
    return { plate, rnum: customNum, gearKey, lift: gear && gear.springs ? springLift(s.id, gear.springs) : 0, tread, g, lod, lm, body, blob, glowPool, glowTubeMat, glowKind: look.glow, wheels, cy: md.cy, rearSteer: s.rearSteer || 0, shockH: s.shockH ?? 0.95, spin: 0, sus: 0, susV: 0, pitchA: 0, roll: 0, lastZ: null, lastVz: 0, lastAir: false, lastSpeed: 0,
      spec: s, arms, shocks, rods, axles, ant, tailMat, blobL: [len + 2.9, s.wz[0]*2 + 1.6], ax: 0, az: 0, avx: 0, avz: 0, brk: 0, rough: 0,
      dispose() { if (dead) return; dead = true; scene.remove(g); scene.remove(blob); blob.material.dispose(); if (glowPool) glowPool.material.dispose(); if (glowTubeMat) glowTubeMat.dispose(); if (glowTubeGeo) glowTubeGeo.dispose(); liv.dispose(); paint.dispose(); if (eMat) { eTex.dispose(); eMat.dispose(); } if (pMat) { pTex.dispose(); pMat.dispose(); pGeo.dispose(); } tailMat.dispose(); if (lt) { lt.dispose(); lm.dispose(); } for (const m of [wmA, wmB, tread, arms, shocks, rods, axles]) if (m) m.dispose(); } };
  }
  // the paint of one side as a picture, W by H. x, y: where the point under the front wheel goes, k: pixels per unit
  const sideCache = new Map();
  function sidePaint(id, color, look, W, H, x, y, k) {
    look = cleanLook(look);
    const key = id + "|" + color + "|" + JSON.stringify(look) + "|" + W + "x" + H;
    if (sideCache.has(key)) { const v = sideCache.get(key); sideCache.delete(key); sideCache.set(key, v); return v; }
    const t = document.createElement("canvas"); t.width = W; t.height = H;
    drawLivery(t.getContext("2d"), W, H, id, color, 1, look, "", { x: x - carById(id).wx[0]*k, y, k });
    const url = t.toDataURL();
    sideCache.set(key, url);
    if (sideCache.size > 60) sideCache.delete(sideCache.keys().next().value);
    return url;
  }
  return { sidePaint, make, model, kitFor, PAINTS, wheelGeo, treadGeo, partMat, cache, cleanLook };
})();
const gearKeyOf = g => g ? (g.tire || "dirt") + ":" + (g.tireLv || 0) + ":" + (g.springs || "") : "";
const pinsFor = (id, t) => (t || "dirt") === "dirt" && typeof homeTire === "function" && SHOP[id] && homeTire(id) !== "dirt" ? "pins" : t || "dirt";
function makeCar(color, label, carId, look, plate, gear, rnum) { return CarKit.make(color, label, carId, look, plate, gear, rnum); }

const poseTmp = (() => { const v = () => new THREE.Vector3(); return { a: v(), b: v(), c: v(), s: v(), q: new THREE.Quaternion(), q2: new THREE.Quaternion(), m: new THREE.Matrix4(), up: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) }; })();
// x,y in world px; z = height (units); pitch = slope angle; air = airborne
function poseCar(m, x, y, z, a, pitch, steer, speed, air, gh, dt, tumble) {
  const P = poseTmp, s = m.spec;
  if (m.lastZ == null) m.lastZ = z;
  const vz = dt > 0 ? (z - m.lastZ)/dt : 0; m.lastZ = z;
  if (m.lastAir && !air) { const hit = Math.min(5, Math.max(0, -m.lastVz)*0.28); m.susV -= hit; m.avx += hit*2.2; }        // landing squish
  m.lastAir = air; m.lastVz = vz;
  const susRest = air ? 0.22 : 0;                                                     // suspension droops in the air
  m.susV += (-(m.sus - susRest)*(m.k || 170) - m.susV*11)*dt; m.sus += m.susV*dt;
  m.sus = Math.max(-0.38, Math.min(0.3, m.sus));
  const acc = dt > 0 ? (speed - m.lastSpeed)/dt : 0; m.lastSpeed = speed; m.rough += (cl1(acc/1200) - m.rough)*Math.min(1, dt*6);
  const accL = m.accLong != null ? m.accLong : m.rough*1200, soft = s.wrR > 1 ? 1.7 : 1;
  m.pitchA += (Math.max(-0.085, Math.min(0.095, accL*0.0001*soft)) - m.pitchA)*Math.min(1, dt*8);   // squat on gas, dive on brakes
  const sp = Math.min(1, Math.abs(speed)/400);
  const rollWant = air ? 0 : (m.accLat != null ? Math.max(-0.13, Math.min(0.13, -m.accLat*0.00012*soft)) : -steer*sp*0.1);
  m.roll += (rollWant - m.roll)*Math.min(1, dt*8);                                     // body roll in corners
  const tb = tumble || 0, t = performance.now()*0.001, buzz = sp*(air ? 0 : 1);
  m.g.position.set(x*S, z + Math.abs(Math.sin(tb))*1.1, y*S);
  m.lod(camera.position.distanceTo(m.g.position));
  m.g.rotation.set(tb + (m.rollG || 0), -a, pitch + Math.sin(tb*0.5)*0.3);
  const rig = s.crawl && !tb && (Crawl.on || !s.crawl.only) ? Crawl.rig(m, x, y, z, a, pitch, air, dt) : null; if (rig) { m.g.position.y = rig.z; m.g.rotation.set(-rig.q, -a, rig.p); if (Crawl.on) { m.sus = m.susV = 0; } }
  // a full shell may only sink until it would touch the tyres
  let by = m.sus < 0 ? m.sus*0.62 : m.sus, ro = m.roll + Math.sin(t*23 + x*0.1)*0.006*buzz, pa = m.pitchA + Math.sin(t*31 + y*0.1)*0.004*buzz;
  if (s.drop) { ro = Math.max(-0.075, Math.min(0.075, ro)); pa = Math.max(-0.05, Math.min(0.05, pa)); by = Math.max(by, -s.drop + Math.abs(ro)*s.wz[0]*0.9 + Math.abs(pa)*s.wx[0]*0.8); }
  m.body.position.y = by + (m.lift || 0) + (s.crawl && (Crawl.on || !s.crawl.only) ? s.crawl.lift : 0) + Math.sin(t*35 + x)*0.012*buzz;
  m.body.rotation.set(ro, 0, pa); m.body.updateMatrix();
  // antenna: a light spring that lags behind the car
  m.avx += (-m.ax*150 - m.avx*5 - accL*0.02 + (Math.random() - .5)*60*buzz)*dt; m.avz += (-m.az*150 - m.avz*5 + (m.accLat || 0)*0.02 + (Math.random() - .5)*60*buzz)*dt;
  m.ax = Math.max(-0.7, Math.min(0.7, m.ax + m.avx*dt)); m.az = Math.max(-0.7, Math.min(0.7, m.az + m.avz*dt));
  m.ant.rotation.set(m.az, 0, 0.22 + sp*0.18 + m.ax);
  // tail lights
  const bw = m.brake != null ? +m.brake : (accL < -420 && speed > 30 ? 1 : 0); m.brk += (bw - m.brk)*Math.min(1, dt*18);
  if (LOW) m.tailMat.color.setRGB(0.35 + m.brk*0.65, 0.015 + m.brk*0.08, 0.01 + m.brk*0.04); else m.tailMat.color.setRGB(0.42 + m.brk*4.6, 0.012 + m.brk*0.2, 0.01 + m.brk*0.08);
  const wrM = m.wheels[2].wr; m.spin = (m.spin - (air ? speed*0.6 : speed)*S/wrM*dt) % (Math.PI*2000);
  const vis = s.visSteer || 0.48; let ri = 0;
  const stretch = (im, i, from, to, w) => { P.s.copy(from).sub(to); const l = P.s.length() || 1e-3; P.q.setFromUnitVectors(P.up, P.s.divideScalar(l)); P.c.copy(from).add(to).multiplyScalar(0.5); im.setMatrixAt(i, P.m.compose(P.c, P.q, P.s.set(w, l, w))); };
  if (m.axles) m.axles.count = rig ? 2 : 0;      // the Bronto R only wears its rock axles on rock tracks
  if (rig) crawlerLegs(m, rig, steer, stretch, vis, wrM); else m.wheels.forEach((w, i) => {
    const wr = w.wr, st = w.front ? -steer*vis : steer*vis*(m.rearSteer || 0), spin = m.spin*wrM/wr;
    P.q.setFromAxisAngle(P.up, st + (w.sg < 0 ? Math.PI : 0)); P.q2.setFromAxisAngle(P.z, spin*w.sg); P.q.multiply(P.q2);
    w.mesh.setMatrixAt(w.i, P.m.compose(P.a.set(w.x, wr, w.z), P.q, P.s.set(1, 1, 1))); w.st = st;
    if (m.tread) m.tread.setMatrixAt(i, P.m.compose(P.a.set(w.x, wr, w.z), P.q, P.s.set(wr, wr, w.tw)));
    const hub = Math.abs(w.z) - w.tw*0.36, dir = w.front ? -1 : 1;
    // lower arm, coil-over shock, driveshaft and links: chassis end moves with the body, hub end with the wheel
    P.a.set(w.x, m.cy + 0.02, w.sg*(s.armZ ?? 0.3)).applyMatrix4(m.body.matrix); P.b.set(w.x, wr*0.78, w.sg*hub); stretch(m.arms, i, P.a, P.b, 1);
    P.a.set(w.x + dir*0.13, s.wrR + m.shockH, w.sg*(s.shockZ ?? Math.min(0.55, s.wz[0]*0.5))).applyMatrix4(m.body.matrix); P.b.set(w.x + dir*0.1, wr*0.86, w.sg*(hub - 0.12)); stretch(m.shocks, i, P.a, P.b, Math.min(1, Math.max(0.52, P.a.distanceTo(P.b)*0.92)));
    if (m.rods) { P.a.set(w.x, wrM*0.98, w.sg*0.26).applyMatrix4(m.body.matrix); P.b.set(w.x, wr, w.sg*hub); stretch(m.rods, ri++, P.a, P.b, 1.15);
      if (m.rods.count > 4) { const uY = s.lp ? wr*1.05 : wrM*1.3, hY = s.lp ? wr*1.04 : wr*1.28; P.a.set(w.x - dir*0.12, uY, w.sg*0.24).applyMatrix4(m.body.matrix); P.b.set(w.x - dir*0.06, hY, w.sg*(hub - 0.02)); stretch(m.rods, ri++, P.a, P.b, 0.8);
        if (w.front) { P.a.set(w.x - 0.3 - steer*0, wr*0.98, w.sg*0.2 + steer*0.1).applyMatrix4(m.body.matrix); P.b.set(w.x - 0.24*Math.cos(st), wr*1.02, w.sg*hub + Math.sin(st)*0.24); stretch(m.rods, ri++, P.a, P.b, 0.8); } } }
  });
  for (const q of [m.wheels[0].mesh, m.wheels[2].mesh, m.tread, m.arms, m.shocks, m.rods, m.axles]) if (q) q.instanceMatrix.needsUpdate = true;
  // soft contact shadow on the ground, fades with height
  const hgt = Math.max(0, z - gh), k = 1 + hgt*0.12;
  m.blob.position.set(x*S, gh + 0.1, y*S); m.blob.rotation.set(-Math.PI/2, 0, -a);
  m.blob.material.opacity = Math.max(0, 0.9 - hgt*0.25); m.blob.scale.set(m.blobL[0]*k, m.blobL[1]*k, 1);
  if (m.glowPool) { m.glowPool.material.opacity = Math.max(0, 0.88 - hgt*0.32); if (m.glowKind === 9) { const h0 = (t*0.22) % 1; m.glowPool.material.color.setHSL(h0, 1, 0.56); if (m.glowTubeMat) m.glowTubeMat.color.setHSL(h0, 1, 0.58); } }
}
// a rock crawler: every axle is one stiff piece that goes up and down and twists. The body hangs on four long springs, links keep the axles in place
function crawlerLegs(m, R, steer, stretch, vis, wrM) {
  const P = poseTmp, s = m.spec; let ri = 0; const cl = s.crawl;
  for (let e = 0; e < 2; e++) if (m.axles) { const w = m.wheels[e*2]; P.q.setFromAxisAngle(P.x || (P.x = new THREE.Vector3(1, 0, 0)), -R.ax[e].f); if (e) P.q.multiply(P.q2.setFromAxisAngle(P.up, Math.PI)); m.axles.setMatrixAt(e, P.m.compose(P.a.set(w.x, w.wr + R.ax[e].u, 0), P.q, P.s.set(1, 1, 1))); }
  m.wheels.forEach((w, i) => {
    const A = R.ax[w.front ? 0 : 1], wr = w.wr, sf = Math.sin(A.f), cf = Math.cos(A.f), st = w.front ? -steer*vis : 0, cy = wr + A.u, on = (x, up, z, v) => v.set(w.x + x, cy + z*sf + up*cf, z*cf - up*sf), dir = w.front ? -1 : 1;      // on: a place on the axle
    P.q.setFromAxisAngle(P.x || (P.x = new THREE.Vector3(1, 0, 0)), -A.f); P.q.multiply(P.q2.setFromAxisAngle(P.up, st + (w.sg < 0 ? Math.PI : 0))); P.q.multiply(P.q2.setFromAxisAngle(P.z, m.spin*wrM/wr*w.sg));
    on(0, 0, w.z, P.a); w.mesh.setMatrixAt(w.i, P.m.compose(P.a, P.q, P.s.set(1, 1, 1))); w.st = st; w.py = P.a.y;
    if (m.tread) m.tread.setMatrixAt(i, P.m.compose(P.a, P.q, P.s.set(wr, wr, w.tw)));
    const hub = Math.abs(w.z) - w.tw*0.5;
    // lower link: from the axle to the middle of the chassis
    P.a.set(w.x*0.14, m.cy - 0.02, w.sg*0.34).applyMatrix4(m.body.matrix); on(dir*0.12, -0.05, w.sg*(hub - 0.12), P.b); stretch(m.arms, i, P.a, P.b, 0.62);
    // long coil-over: stands on the axle, leans to the middle
    P.a.set(w.x + dir*0.34, s.wrR + (cl.top0 || 1.12), w.sg*(s.shockZ ?? hub - 0.26)).applyMatrix4(m.body.matrix); on(dir*0.16, 0.12, w.sg*(hub - 0.08), P.b); stretch(m.shocks, i, P.a, P.b, 0.92);
    if (m.rods) { P.a.set(w.x*0.24, m.cy + 0.34, w.sg*0.30).applyMatrix4(m.body.matrix); on(dir*0.05, 0.28, w.sg*0.16, P.b); stretch(m.rods, ri++, P.a, P.b, 1.25);
      if (m.rods.count > 4) { if (w.sg > 0) { P.a.set(w.x*0.08, m.cy + 0.10, 0.16).applyMatrix4(m.body.matrix); on(dir*0.34, 0, w.front ? 0.16 : -0.16, P.b); stretch(m.rods, ri++, P.a, P.b, 2.1); } else { P.a.set(w.x + dir*0.24, m.cy + 0.30, 0.34).applyMatrix4(m.body.matrix); on(dir*0.18, 0.12, -hub*0.72, P.b); stretch(m.rods, ri++, P.a, P.b, 1.1); }
        if (w.front) { on(0.30, 0.02, w.sg*(hub - 0.05) + Math.sin(st)*0.1, P.a); on(0.30, 0.02, Math.sin(st)*0.1, P.b); stretch(m.rods, ri++, P.a, P.b, 1.1); } } }
  });
}
function cl1(v) { return Math.max(-1, Math.min(1, v)); }
