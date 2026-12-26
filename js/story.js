"use strict";
// Career home and the story "Backyard to Champion": characters, talking scenes, chapter maps, race cards, progress.
// Opens with openCareer(). Progress: Career.s.story = { seen: {scene: 1}, gifts: {id: 1}, tries: {event: times lost}, adj: {easy, normal, pro} } and Career.s.done[event id].

const Story = (() => {
  // ---------- small pictures ----------
  const P = { play: "M6 4l14 8-14 8z", map: "M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14", garage: "M3 20V9l9-5 9 5v11M7 20v-8h10v8M7 16h10", cup: "M7 4h10v6a5 5 0 01-10 0zM7 6H3.5c0 3.5 1.3 5 3.8 5M17 6h3.5c0 3.5-1.3 5-3.8 5M12 15v3M8 20.5h8", drift: "M5 21c0-6 1.5-9.5 6-12M11.5 21c0-4.5 1.5-7.5 5-9.5M14 4l6 2.5-3.5 5.5", day: "M4 6h16v14H4zM4 10.5h16M8 3v4M16 3v4M9 15l2 2 4-4",
    race: "M5 21V4h14l-2.5 5L19 14H5M5 9h5V4M10 9v5M10 9h6.5", duel: "M4 5l7 7-7 7M20 5l-7 7 7 7", clock: "M12 6.5a7.5 7.5 0 100 15 7.5 7.5 0 000-15zM12 14V9.5M9.5 3h5M12 3v3.5", knock: "M12 3v10M7.5 8.5L12 13l4.5-4.5M4 17h16M7 21h10", jump: "M3 20h6l5-7v7h7M12 9c1.5-3 4-4.5 7.5-4.5M16.5 2.5l3.5 2-2 3.5",
    clear: "M12 7.5a4.5 4.5 0 100 9 4.5 4.5 0 000-9zM12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.7 1.7M17.3 17.3L19 19M5 19l1.7-1.7M17.3 6.7L19 5", rain: "M7 14a4.5 4.5 0 01.5-9 5.5 5.5 0 0110.3 1.7A3.7 3.7 0 0117.5 14zM8 17l-1 4M12.5 17l-1 4M17 17l-1 4", snow: "M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5", night: "M19.5 14.5A8 8 0 019.5 4.5a8 8 0 1010 10z",
    lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3", check: "M4.5 12.5l5 5L20 7", back: "M20 12H4M10 5.5L3.5 12l6.5 6.5", left: "M15.5 4.5L8 12l7.5 7.5", right: "M8.5 4.5L16 12l-7.5 7.5", tire: "M12 3a9 9 0 100 18 9 9 0 000-18zM12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM12 3v5.5M12 15.5V21M3 12h5.5M15.5 12H21" };
  const I = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n] || P.race}"/></svg>`;

  // ---------- the cast ----------
  // One drawing style for everybody: flat shapes, light from the left, one shade on the right, slanted plate behind.
  const CAST = {
    bolt: { name: "Grandma Bolt", role: "Hobby shop", col: "#1f9d8f" }, milo: { name: "Milo", role: "Mechanic", col: "#2f6fd6" },
    clover: { name: "Clover", role: "Queen of the farm", col: "#4c9a3a" }, cole: { name: "Cactus Cole", role: "Fastest in the canyon", col: "#d9892b" }, ivy: { name: "Ivy Frost", role: "Never slides", col: "#5aa7d8" }, max: { name: "Max Volume", role: "Loudest in the stadium", col: "#e0428f" },
    coral: { name: "Captain Coral", role: "Ruler of the beach", col: "#e4584a" }, rivet: { name: "Rivet", role: "He built the track", col: "#e2b11f" }, nova: { name: "Neon Nova", role: "Always sideways", col: "#8d4cf0" }, comet: { name: "The Comet", role: "Champion", col: "#ff6a1f" },
  };
  const FACE = {
    bolt: { skin: "#c48a62", shade: "#a26c49", lip: "#8f4a3c", brow: "#d9dade", iris: "#4a3320", age: 1,
      back: `<circle cx="120" cy="34" r="27" fill="#e4e5e9"/><path d="M138 14a27 27 0 01-6 45z" fill="#bfc2cb"/><path d="M104 28q16-12 33 2M102 40q18-10 36 0" stroke="#bfc2cb" stroke-width="3.5" fill="none"/><path d="M66 106C58 58 88 42 120 42s62 16 54 64l-6 30H72z" fill="#cfd1d8"/><path d="M82 8l12 9 34 27-6 8-36-31z" fill="#8b9099"/><path d="M58-8l22 15 8 9-6 8-10-6-18-19z" fill="#ff6a1f"/>`,
      body: `<path d="M26 262c2-44 30-62 70-70h48c40 8 68 26 70 70z" fill="#f2c14b"/><path d="M144 192c40 8 68 26 70 70h-58z" fill="#d79f2b"/><path d="M76 200l18-7 8 27h36l8-27 18 7 6 62H70z" fill="#1f9d8f"/><path d="M138 220l8-27 18 7 6 62h-30z" fill="#167a6f"/><path d="M98 232h44v22H98z" fill="#167a6f"/><path d="M108 226l5-10 5 10v18h-10z" fill="#ff6a1f"/><path d="M124 220h6v24h-6z" fill="#d6d9de"/>`,
      front: `<path d="M77 100C74 62 98 50 120 50s46 12 43 50c-6-18-20-27-43-27s-37 9-43 27z" fill="#ecedf0"/><path d="M134 52c20 5 32 20 29 48-4-13-13-21-27-25z" fill="#cfd1d8"/>`,
      hat: `<path d="M72 74q48-22 96 0l-1 10q-47-20-94 0z" fill="#3a2a22"/><g><circle cx="99" cy="68" r="17" fill="#ff6a1f"/><circle cx="141" cy="68" r="17" fill="#d9500c"/><circle cx="99" cy="68" r="11.5" fill="#243a48"/><circle cx="141" cy="68" r="11.5" fill="#1c2f3b"/><path d="M92 71l9-11 5 1-11 13zM134 71l9-11 5 1-11 13z" fill="#9fd4e6"/></g>` },
    milo: { skin: "#f0bd94", shade: "#d3956c", lip: "#b05a4a", brow: "#8a3f16", iris: "#3f6b3a", freckles: "#c98155", gap: 1,
      back: `<path d="M70 100c-8-30 6-54 50-54s58 24 50 54l-4 26H74z" fill="#a34d1c"/>`,
      body: `<path d="M30 262c2-42 30-60 68-68h44c38 8 66 26 68 68z" fill="#e8622a"/><path d="M142 194c38 8 66 26 68 68h-54z" fill="#bd4714"/><path d="M84 198q36 34 72 0l8 14q-44 38-88 0z" fill="#bd4714"/><path d="M104 224v24M136 224v24" stroke="#f5f3ef" stroke-width="4" stroke-linecap="round"/>`,
      front: `<path d="M74 96q2-12 8-18l8 10 8-12 10 11 12-12 11 12 11-11 8 12 8-9q7 7 8 17l2-26q-20-20-48-20t-48 20z" fill="#c4622a"/><path d="M140 50q20 6 26 20l-2 26q-1-10-8-17l-8 9-8-12z" fill="#a34d1c"/>`,
      hat: `<path d="M68 74c0-34 24-50 52-50s52 16 52 50q-50-18-104 0z" fill="#2f6fd6"/><path d="M134 26c22 5 38 20 38 48q-14-5-28-7 2-24-10-41z" fill="#2253a8"/><path d="M92 66q28-9 56 0l-2-14q-26-8-52 0z" fill="#1b2433"/><circle cx="120" cy="25" r="5" fill="#2253a8"/><path d="M160 88l24-22 5 5-23 24z" fill="#f2c14b"/><path d="M184 66l8-3-3 8z" fill="#3a2a22"/>` },
    clover: { skin: "#e6ab7c", shade: "#c58757", lip: "#a8453c", brow: "#6d2418", iris: "#3c7a34", freckles: "#bf7a4d", lash: 1,
      back: `<path d="M70 104c-6-34 16-58 50-58s56 24 50 58l-6 34H76z" fill="#7d2b1c"/><path d="M72 128c-18 10-20 30-12 46 6 14 4 26-2 40h20c8-14 10-28 4-42-4-14-2-28 4-38zM168 128c18 10 20 30 12 46-6 14-4 26 2 40h-20c-8-14-10-28-4-42 4-14 2-28-4-38z" fill="#9a3a26"/><path d="M58 154l24 6M56 176l28 2M182 154l-24 6M184 176l-28 2" stroke="#7d2b1c" stroke-width="4"/><path d="M58 200h22v9H58zM160 200h22v9h-22z" fill="#f2c14b"/>`,
      body: `<path d="M30 262c2-42 30-60 68-68h44c38 8 66 26 68 68z" fill="#4c9a3a"/><path d="M142 194c38 8 66 26 68 68h-54z" fill="#37762a"/><path d="M46 226h148M38 246h164M64 206v56M176 206v56" stroke="#8fd07c" stroke-width="4" opacity=".55"/><path d="M84 199l14-5 8 26h28l8-26 14 5 6 63H78z" fill="#3b63a8"/><path d="M134 220l8-26 14 5 6 63h-26z" fill="#2c4c84"/><circle cx="92" cy="222" r="5" fill="#f2c14b"/><circle cx="148" cy="222" r="5" fill="#f2c14b"/>`,
      front: `<path d="M76 102c-2-30 14-46 44-46s46 16 44 46c-8-16-18-24-30-26-4 8-30 14-58 26z" fill="#9a3a26"/>`,
      hat: `<path d="M34 76q86-42 172 0-10 16-86 10-76 6-86-10z" fill="#e7bd5c"/><path d="M120 55q50 0 86 21-10 16-86 10z" fill="#c9983a"/><path d="M80 64c0-32 14-46 40-46s40 14 40 46q-40-14-80 0z" fill="#f0cd75"/><path d="M130 19c20 4 30 18 30 45q-12-4-24-6 2-24-6-39z" fill="#d3a546"/><path d="M80 66q40-15 80 0l-1-11q-39-14-78 0z" fill="#b5402c"/>`, over: `<path d="M134 147q26 2 40-16" stroke="#e7bd5c" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M170 134l12-14 2 10z" fill="#c9983a"/>` },
    cole: { skin: "#b97a4e", shade: "#955a34", lip: "#7a3c2a", brow: "#2f1d14", iris: "#2f1d14", long: 1, noeyes: 1,
      back: `<path d="M74 96c0-32 18-46 46-46s46 14 46 46v26H74z" fill="#2f1d14"/>`,
      body: `<path d="M28 262c2-44 30-62 70-68h44c40 6 68 24 70 68z" fill="#6b4a33"/><path d="M142 194c40 6 68 24 70 68h-56z" fill="#4f3524"/><path d="M92 194l28 68h8l24-68z" fill="#efe2cb"/><path d="M78 188q42 20 84 0l8 16-50 44-50-44z" fill="#c4372c"/><path d="M124 197q22-2 38-9l8 16-42 37z" fill="#98261e"/><g fill="#fff" opacity=".8"><circle cx="96" cy="208" r="3"/><circle cx="116" cy="218" r="3"/><circle cx="138" cy="210" r="3"/><circle cx="122" cy="234" r="3"/></g>`,
      front: `<path d="M76 88h10v36l-10-6zM154 88h10v30l-10 6z" fill="#2f1d14"/>`,
      hat: `<path d="M22 66q12 14 40 10 58-10 116 0 28 4 40-10-4 26-34 28-64-12-128 0-30-2-34-28z" fill="#8a5a34"/><path d="M178 76q28 4 40-10-4 26-34 28-30-6-60-6l-2-17q30 0 56 5z" fill="#69411f"/><path d="M76 74c-2-32 8-54 24-54 8 0 12 6 20 6s12-6 20-6c16 0 26 22 24 54q-44-9-88 0z" fill="#a36d42"/><path d="M140 20c16 0 26 22 24 54q-10-2-20-3 4-30-10-48z" fill="#80502a"/><path d="M76 74q44-10 88 0l-1-11q-43-9-86 0z" fill="#2f1d14"/>`,
      over: `<path d="M80 100h80v5q-2 20-20 20-15 0-18-14h-4q-3 14-18 14-18 0-20-20z" fill="#15181c"/><path d="M88 104h18l-13 16q-7-4-7-13zM130 104h18l-13 16q-6-4-6-13z" fill="#4b5a69"/><path d="M92 146q14-14 28-5 14-9 28 5-14 9-28 3-14 6-28-3z" fill="#2f1d14"/>` },
    ivy: { skin: "#f6d9c6", shade: "#dbb09a", lip: "#b8606a", brow: "#1b2130", iris: "#3a7fb0", lash: 1, lid: 1,
      back: `<path d="M64 158C54 84 72 40 120 40s66 44 56 118q-10 8-24 6H88q-14 2-24-6z" fill="#1d2433"/>`,
      body: `<path d="M28 262c2-42 30-60 70-68h44c40 8 68 26 70 68z" fill="#eef3f7"/><path d="M142 194c40 8 68 26 70 68h-56z" fill="#c3d2de"/><path d="M118 222h6v40h-6z" fill="#c3d2de"/><path d="M76 176q44 22 88 0 14 14 6 34-50 24-100 0-8-20 6-34z" fill="#5aa7d8"/><path d="M130 187q20-3 34-11 14 14 6 34-18 9-38 11z" fill="#3f86b5"/><path d="M84 208l-10 48h30l6-42z" fill="#76bde8"/><path d="M76 246h26M74 254h27" stroke="#fff" stroke-width="3" opacity=".8"/>`,
      front: `<path d="M74 112C70 66 92 48 120 48s50 18 46 64l-6-22H82z" fill="#273046"/><path d="M82 90V68q38-22 76 0v22q-38-10-76 0z" fill="#273046"/><path d="M96 92V57l14-5v37zM150 60q18 16 16 52l-6-22z" fill="#7fd0f5"/>`,
      hat: `<path d="M66 104C62 54 88 30 120 30s58 24 54 74" fill="none" stroke="#5aa7d8" stroke-width="8"/><ellipse cx="68" cy="112" rx="15" ry="21" fill="#fff"/><ellipse cx="172" cy="112" rx="15" ry="21" fill="#d5e2ec"/>` },
    max: { skin: "#7d4d35", shade: "#5f3724", lip: "#e58a8a", brow: "#26150f", iris: "#26150f", teeth: 1,
      back: `<path d="M92 60C78 30 82 4 92-12l12 14 12-22 13 20 15-16 4 24 14-2c0 20-6 38-14 52z" fill="#ff4fa3"/><path d="M129-2l15-16 4 24 14-2c0 20-6 38-14 52h-22z" fill="#d42c7e"/>`,
      body: `<path d="M28 262c2-44 30-60 70-66h44c40 6 68 22 70 66z" fill="#2a2e58"/><path d="M142 196c40 6 68 22 70 66h-56z" fill="#1c1f40"/><path d="M80 176l22 26 18 60-52-54q0-20 12-32z" fill="#ffd23f"/><path d="M160 176l-22 26-18 60 52-54q0-20-12-32z" fill="#d8a81e"/><path d="M58 224l5 10 11 1-8 8 2 11-10-5-10 5 2-11-8-8 11-1z" fill="#ff4fa3"/>`,
      front: `<path d="M78 92q-1-26 16-36h52q17 10 16 36l-9-20-33-8-33 8z" fill="#26150f" opacity=".85"/><path d="M92 62q28-22 56 0l-6 12q-22-10-44 0z" fill="#ff4fa3"/>`,
      hat: `<path d="M70 104C66 56 90 34 120 34s54 22 50 70" fill="none" stroke="#f5f3ef" stroke-width="7"/><path d="M60 92h16v42H60q-8-20 0-42z" fill="#ffd23f"/><path d="M180 92h-16v42h16q8-20 0-42z" fill="#d8a81e"/>`, over: `<path d="M68 130q4 30 34 30" fill="none" stroke="#f5f3ef" stroke-width="4"/><ellipse cx="103" cy="160" rx="8" ry="5" fill="#15181c"/>` },
    coral: { skin: "#a9683f", shade: "#874c2a", lip: "#d4584f", brow: "#0f4a55", iris: "#2a6a4a", lash: 1, teeth: 1, patch: 1,
      back: `<path d="M56 160c-16-14-14-34-4-44-10-20 4-42 20-46h96c16 4 30 26 20 46 10 10 12 30-4 44 6 18-10 32-24 28H80c-14 4-30-10-24-28z" fill="#17818f"/><path d="M168 70c16 4 30 26 20 46 10 10 12 30-4 44 6 18-10 32-24 28h-20l16-100z" fill="#0f6470"/><path d="M62 128q-8 10 0 20M66 156q-6 10 4 20M178 128q8 10 0 20M174 156q6 10-4 20" stroke="#35a9b8" stroke-width="4" fill="none" stroke-linecap="round"/>`,
      body: `<path d="M28 262c2-42 30-60 70-68h44c40 8 68 26 70 68z" fill="#f5f3ef"/><path d="M50 214q70 26 140 0M36 232q84 26 168 0" stroke="#2b4a8c" stroke-width="9" fill="none"/><path d="M28 262c2-42 24-58 58-66l14 66zM212 262c-2-42-24-58-58-66l-14 66z" fill="#7a2438"/><path d="M212 262c-2-42-24-58-58-66l-14 66z" fill="#5c1829"/><path d="M86 196l14 66M154 196l-14 66" stroke="#f2c14b" stroke-width="5"/>`,
      front: `<path d="M74 108c-4-26 2-38 10-42h72c8 4 14 16 10 42-4-14-8-20-16-22-20-4-40-4-60 0-8 2-12 8-16 22z" fill="#1f97a6"/>`,
      hat: `<path d="M22 60C36 30 74 6 120 6s84 24 98 54c-4 12-14 18-24 18-46-18-102-18-148 0-10 0-20-6-24-18z" fill="#d1453a"/><path d="M130 6c42 3 75 26 88 54-4 12-14 18-24 18-22-9-46-13-70-13z" fill="#a52f27"/><path d="M22 60C36 30 74 6 120 6s84 24 98 54" fill="none" stroke="#f2c14b" stroke-width="6"/><g fill="#f5f3ef"><circle cx="120" cy="36" r="12"/><path d="M113 44h14v9h-14z"/><path d="M96 26l48 28-3 5-48-28zM144 26L96 54l3 5 48-28z" opacity=".9"/></g><circle cx="115.5" cy="36" r="3" fill="#a52f27"/><circle cx="124.5" cy="36" r="3" fill="#a52f27"/>`,
      over: `<circle cx="75" cy="138" r="7" fill="none" stroke="#f2c14b" stroke-width="4"/>` },
    rivet: { skin: "#eeb48c", shade: "#cf8d65", lip: "#a04a3e", brow: "#5a3118", iris: "#4b6a86", wide: 1,
      back: `<path d="M68 100c0-34 20-50 52-50s52 16 52 50v30H68z" fill="#6f3f20"/>`,
      body: `<path d="M12 262c2-48 34-64 82-70h52c48 6 80 22 82 70z" fill="#4a5058"/><path d="M146 192c48 6 80 22 82 70h-66z" fill="#363b42"/><path d="M58 200l34-8 28 70H50zM182 200l-34-8-28 70h70z" fill="#ff7a1f"/><path d="M182 200l-34-8-28 70h70z" fill="#d9590b"/><path d="M56 224h48l7 16H52zM184 224h-48l-7 16h59z" fill="#e8ff5a"/>`,
      front: ``,
      hat: `<path d="M58 82q62-22 124 0l2 9q-64-17-128 0z" fill="#c9970f"/><path d="M68 76c0-38 20-56 52-56s52 18 52 56q-52-15-104 0z" fill="#ffd12e"/><path d="M134 21c26 5 38 23 38 55q-14-4-28-6 2-30-10-49z" fill="#dda714"/><path d="M110 20q10-4 20 0l3 48q-13-2-26 0z" fill="#fff" opacity=".35"/><circle cx="120" cy="54" r="9" fill="#ff6a1f"/>`,
      beard: `<path d="M70 112c0 14 6 20 16 20 8 0 12-10 34-10s26 10 34 10c10 0 16-6 16-20 10 40-4 88-50 92-46-4-60-52-50-92z" fill="#7d4826"/><path d="M170 112c10 40-4 88-50 92 26-14 36-40 34-72 10 0 16-6 16-20z" fill="#5f3418"/><path d="M92 168q8 14 14 22M120 172v24M148 168q-8 14-14 22" stroke="#5f3418" stroke-width="4" fill="none" stroke-linecap="round"/>` },
    nova: { skin: "#e3b795", shade: "#c08f70", lip: "#a64a8a", brow: "#4a1f86", iris: "#8d4cf0", noeyes: 1, lash: 1,
      back: `<path d="M66 150C52 90 74 38 124 38c40 0 58 34 50 84l-10 30z" fill="#4a1f86"/>`,
      body: `<path d="M28 262c2-44 30-62 70-68h44c40 6 68 24 70 68z" fill="#1c1a2a"/><path d="M142 194c40 6 68 24 70 68h-56z" fill="#12101d"/><path d="M80 184l24 14 16 64H76l-16-56zM160 184l-24 14-16 64h44l16-56z" fill="#2b2740"/><path d="M80 184l24 14 16 64M160 184l-24 14-16 64" stroke="#35f0e0" stroke-width="4" fill="none"/><path d="M44 226l22-8M40 242l28-10M196 226l-22-8M200 242l-28-10" stroke="#ff4fd8" stroke-width="4"/>`,
      front: `<path d="M160 50C130 28 78 40 70 84c-6 34-18 48-28 58 26 0 40-16 46-40 4-14 40-10 78-30z" fill="#a45cff"/><path d="M160 50C130 28 78 40 70 84c10-14 40-14 96-22z" fill="#c493ff"/><path d="M88 102c4-14 40-10 78-30l-2-10c-36 16-70 10-82 28-6 20-16 40-40 52 26 0 40-16 46-40z" fill="#35f0e0"/>`,
      hat: ``, over: `<path d="M78 98q42-10 84 0l-3 20q-16 8-34 1h-10q-18 7-34-1z" fill="#ff4fd8"/><path d="M122 94q22 0 40 4l-3 20q-16 8-34 1h-3z" fill="#c42fb0"/><path d="M88 101l20-3-12 20q-8 0-10-2zM130 97l12 1-10 20-6-1z" fill="#ffd0f6" opacity=".8"/>` },
    comet: { helmet: 1, skin: "#222", shade: "#111",
      back: ``, body: `<path d="M26 262c2-46 32-62 72-68h44c40 6 70 22 72 68z" fill="#f5f3ef"/><path d="M142 194c40 6 70 22 72 68h-58z" fill="#cfccc4"/><path d="M96 194l24 68 24-68z" fill="#23272d"/><path d="M40 232l58-18 6 14-66 20zM200 232l-58-18-6 14 66 20z" fill="#ff6a1f"/>`, front: ``,
      hat: `<path d="M58 118C54 56 82 24 120 24s66 32 62 94c-1 34-14 60-32 66H90c-18-6-31-32-32-66z" fill="#f5f3ef"/><path d="M130 25c36 4 55 36 52 93-1 34-14 60-32 66h-20c24-40 26-110 0-159z" fill="#cbc8c0"/><path d="M66 78q8-34 32-48 12-6 22-6-20 16-26 50zM108 26q14-6 30 2-14 18-18 46h-14q-2-28 2-48z" fill="#ff6a1f"/><path d="M62 92q58-24 116 0 4 40-14 50-44 14-88 0-18-10-14-50z" fill="#12151a"/><path d="M120 82q30 0 58 10 4 40-14 50-22 7-44 7z" fill="#0a0c0f"/><path d="M72 98q24-9 44-10l-24 48q-10 0-16-3-6-10-4-35z" fill="#3a4f63"/><path d="M126 88l10 1-22 49-9-1z" fill="#3a4f63"/><path d="M98 160h44v7H98zM102 172h36v6h-36z" fill="#23272d"/>` },
  };
  let uid = 0;
  function portrait(id, mood = "happy", cls = "") {
    const f = FACE[id], c = CAST[id], k = "sf" + (++uid), jaw = f.long ? 176 : f.wide ? 170 : 166, w = f.wide ? 47 : f.long ? 40 : 43, x0 = 120 - w, x1 = 120 + w;
    const head = `M${x0} 98C${x0} 62 ${x0 + 19} 46 120 46S${x1} 62 ${x1} 98V120C${x1} ${jaw - 18} ${x1 - 19} ${jaw} 120 ${jaw}S${x0} ${jaw - 18} ${x0} 120Z`;
    const smug = mood === "smug", wow = mood === "wow", sad = mood === "sad", lidY = f.lid && !wow || smug ? 5 : 0;
    const eye = (x, s) => f.patch && s > 0 ? `<path d="M${x - 17} 98q17-9 34 0 2 26-17 30-19-4-17-30z" fill="#15181c"/><path d="M${x + 14} 100L${x1 + 1} 84M${x - 15} 100L${x0 + 2} 82" stroke="#15181c" stroke-width="4"/>`
      : `<ellipse cx="${x}" cy="110" rx="${wow ? 12 : 11}" ry="${wow ? 14 : 12}" fill="#fff"/><circle cx="${x + 1.5}" cy="${111 + (sad ? 2 : 0)}" r="${wow ? 6 : 7.5}" fill="${f.iris}"/><circle cx="${x + 1.5}" cy="${111 + (sad ? 2 : 0)}" r="3.6" fill="#100c0a"/><circle cx="${x + 4}" cy="107.5" r="2.6" fill="#fff"/>` +
        (lidY ? `<path d="M${x - 13} 96h26v${8 + lidY}q-13-3-26 0z" fill="${s > 0 ? f.shade : f.skin}"/>` : "") + `<path d="M${x - 12} ${106 - (wow ? 5 : 0) + (lidY ? 3 : 0)}q12-${lidY ? 3 : 13} 24 0" stroke="#2a1a14" stroke-width="3.6" fill="none" stroke-linecap="round"/>` + (f.lash ? `<path d="M${x + s*11} ${105 + (lidY ? 2 : 0)}l${s*6}-4" stroke="#2a1a14" stroke-width="3.4" stroke-linecap="round"/>` : "");
    const by = wow ? 84 : 91, brow = (x, s) => `<path d="M${x - s*13} ${by + (sad ? -4 : smug ? 4 : 1)}q${s*12}-${sad ? 1 : 6} ${s*25} ${sad ? 7 : smug ? -7 : 1}" stroke="${f.brow}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
    const my = f.long ? 156 : f.beard ? 146 : 144, mouth = wow ? `<ellipse cx="120" cy="${my + 2}" rx="8.5" ry="10" fill="#4a1a18"/><path d="M114 ${my + 8}q6-5 12 0-6 6-12 0z" fill="#d9695f"/>`
      : sad ? `<path d="M107 ${my + 6}q13-11 26 0" stroke="#5a241c" stroke-width="4.5" fill="none" stroke-linecap="round"/>`
      : smug ? `<path d="M106 ${my + 2}q16 7 28-6" stroke="#5a241c" stroke-width="4.5" fill="none" stroke-linecap="round"/>`
      : `<path d="M102 ${my - 5}q18 6 36 0-2 21-18 21t-18-21z" fill="#4a1a18"/><path d="M104 ${my - 4}q16 5 32 0l-1.5 6q-14 4-29 0z" fill="#fff"/>${f.gap ? `<path d="M118 ${my - 2}h4v5.5h-4z" fill="#4a1a18"/>` : ""}<path d="M111 ${my + 12}q9-7 18 0-9 7-18 0z" fill="#d9695f"/>`;
    const face = f.helmet ? "" : `<path d="M100 150h40v40q-20 18-40 0z" fill="${f.shade}"/><ellipse cx="${x0}" cy="113" rx="9" ry="13" fill="${f.skin}"/><ellipse cx="${x1}" cy="113" rx="9" ry="13" fill="${f.shade}"/><path d="${head}" fill="${f.skin}"/><clipPath id="${k}"><path d="${head}"/></clipPath><g clip-path="url(#${k})"><path d="M146 40q16 50 4 88-6 24-34 40l60 6V40z" fill="${f.shade}"/><ellipse cx="90" cy="134" rx="13" ry="8" fill="#e0533a" opacity=".2"/><ellipse cx="148" cy="134" rx="12" ry="8" fill="#e0533a" opacity=".2"/></g>` +
      (f.freckles ? `<g fill="${f.freckles}"><circle cx="88" cy="128" r="2"/><circle cx="95" cy="132" r="2"/><circle cx="87" cy="136" r="2"/><circle cx="145" cy="132" r="2"/><circle cx="152" cy="128" r="2"/><circle cx="153" cy="136" r="2"/></g>` : "") + (f.age ? `<path d="M84 126q4 5 10 5M156 126q-4 5-10 5M97 141q-4 5-3 11M143 141q4 5 3 11" stroke="${f.shade}" stroke-width="3" fill="none" stroke-linecap="round"/>` : "") +
      (f.beard || "") + (f.noeyes ? "" : eye(101, -1) + eye(139, 1)) + brow(101, -1) + (f.patch ? "" : brow(139, 1)) + `<path d="M119 114q-9 14-4 17 6 3 11-1" stroke="${f.shade === "#5f3724" ? "#4a2818" : f.shade}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` + mouth;
    return `<svg class="pt ${cls}" viewBox="0 -30 240 292" aria-hidden="true"><path d="M44 0H240L196 262H0z" fill="${c.col}"/><path d="M150 0H176L132 262H106zM190 0h10l-44 262h-10z" fill="#fff" opacity=".13"/>${f.back}${f.body}${face}${f.front}${f.hat}${f.over || ""}</svg>`;
  }

  // ---------- the chapters ----------
  // event: [name, type, weather, laps, how good the rivals are on Easy help, prize share, goal]
  const DRIFT_TRACKS = ["docks", "touge", "airfield"];
  const CH = [
    { id: "c1", name: "Farm Field", title: "Backyard beginnings", track: "farm", art: "farm", boss: "clover", bossCar: "monster", pay: 420, rec: [390, 400, 420, 440, 450, 470], names: ["Muddy Pete", "Daisy", "Turnip", "Haystack"],
      ev: [["First Drive", "race", "", 2, 0.5, 1], ["The Barn Duel", "duel", "", 2, 0.9, 1], ["Puddle Party", "race", "rain", 3, 0.9, 1], ["Beat the Rooster", "clock", "", 3, 1.1, 1], ["Last One Out", "knock", "", 4, 1.1, 1.1], ["Clover and Big Bessie", "race", "", 3, 1.3, 1.6]] },
    { id: "c2", name: "Desert Canyon", title: "Sand in your sandwich", track: "desert", art: "desert", boss: "cole", bossCar: "baja", pay: 750, rec: [490, 500, 510, 520, 530, 550], names: ["Sandy", "Lizard Lou", "Mirage", "Pebble Paul"],
      ev: [["Hot Sand", "race", "", 3, 1.2, 1], ["Big Air Afternoon", "jump", "", 3, 1.2, 1], ["High Noon", "duel", "", 3, 1.35, 1], ["Stars Over the Canyon", "race", "night", 3, 1.4, 1], ["Rattle and Roll", "knock", "", 4, 1.45, 1.1], ["Cactus Cole", "race", "", 4, 1.6, 1.6]] },
    { id: "c3", name: "Snowy Pines", title: "Cold noses, warm motors", track: "snow", art: "snow", boss: "ivy", bossCar: "rally", pay: 1200, rec: [540, 550, 560, 570, 580, 600], names: ["Snowball", "Mitten", "Yeti Betty", "Icicle Mike"],
      ev: [["First Snow", "race", "snow", 3, 1.35, 1], ["Before the Cocoa Gets Cold", "clock", "", 3, 1.35, 1], ["Ice Duel", "duel", "snow", 3, 1.45, 1], ["Snow Angels", "jump", "", 3, 1.5, 1], ["Lantern Run", "race", "night", 3, 1.55, 1.1], ["Ivy Frost", "race", "snow", 4, 1.65, 1.6]] },
    { id: "c4", name: "Sunset Stadium", title: "Under the big lights", track: "stadium", art: "stadium", boss: "max", bossCar: "stadium", pay: 1800, rec: [580, 590, 600, 610, 620, 640], names: ["Echo", "Popcorn", "Row Z Rita", "Foam Finger"],
      ev: [["Opening Night", "race", "night", 3, 1.65, 1], ["Crowd Pleaser", "jump", "", 3, 1.65, 1], ["Soundcheck", "duel", "", 3, 1.75, 1], ["Five Go In", "knock", "night", 4, 1.8, 1], ["Beat the Buzzer", "clock", "", 3, 1.85, 1.1], ["Max Volume", "race", "night", 4, 1.95, 1.6]] },
    { id: "c5", name: "Pirate Beach", title: "The captain's patch", track: "beach", art: "beach", boss: "coral", bossCar: "rail", pay: 2500, rec: [600, 610, 620, 630, 640, 660], names: ["Barnacle", "Salty Sam", "Shelly", "Mango"],
      ev: [["Low Tide", "race", "", 3, 1.75, 1], ["Treasure Timer", "clock", "", 3, 1.75, 1], ["Storm's Coming", "race", "rain", 3, 1.85, 1], ["Walk the Plank", "jump", "", 3, 1.9, 1], ["Man Overboard", "knock", "", 4, 1.95, 1.1], ["Captain Coral", "race", "", 4, 2.05, 1.6]] },
    { id: "c6", name: "Night Construction", title: "Hard hats on", track: "city", art: "city", boss: "rivet", bossCar: "muscle", pay: 3200, rec: [640, 650, 660, 670, 680, 700], names: ["Bulldozer Beth", "Washer", "Conetta", "Nuts"],
      ev: [["Night Shift", "race", "night", 3, 1.9, 1], ["Crane Duel", "duel", "night", 3, 1.9, 1], ["Lunch Break Leap", "jump", "", 3, 1.95, 1], ["Wet Cement", "knock", "rain", 4, 2, 1], ["Overtime", "clock", "night", 3, 2.05, 1.1], ["Rivet the Builder", "race", "night", 4, 2.15, 1.6]] },
    { id: "c7", name: "Slide Street", title: "Sideways is the new forward", track: "touge", tracks: ["docks", "touge", "docks", "airfield", "touge", "airfield"], art: "drift", boss: "nova", bossCar: "slide", pay: 3200, rec: [480, 490, 500, 510, 520, 540], names: ["Skid", "Turbo Tess", "Smokey", "Zigzag"],
      ev: [["Dock Slides", "drift", "", 2, 1.2, 1], ["Mountain Duel", "duel", "", 2, 1.3, 1], ["Forklift Shuffle", "drift", "night", 2, 1.3, 1], ["Runway Race", "race", "", 3, 1.4, 1], ["Rain on the Pass", "drift", "rain", 2, 1.4, 1.1], ["Neon Nova", "race", "night", 3, 1.5, 1.6]] },
    { id: "c8", name: "The Grand Final", title: "Everybody is here", track: "stadium", art: "final", boss: "comet", bossCar: "volt", final: true, pay: 12000, rec: [720], names: [], ev: [["The Grand Final", "race", "night", 5, 2.2, 1]] },
  ];
  const tap = (keys, touch) => isTouch ? touch : keys;
  const SCENES = {
    hello: [["bolt", "happy", "Well, look who's here! Welcome to Bolt's Hobby Shop. Everybody calls me Grandma Bolt. Even my dentist."], ["bolt", "smug", "See this old truck? It sat on my shelf for nine years. It told me it wants to race. With you."], ["milo", "wow", "Trucks can't talk! Oh, hi. I'm Milo. I fix things. Sometimes I break them first."], ["bolt", "happy", "There's a race on the farm behind my house. Every champion starts in a backyard. Ready?"]],
    "c1-1:pre": [["milo", "happy", () => tap("Hold W to go. Steer with A and D. That's the whole job!", "Hold the gas button to go. Steer with the two arrows. That's the whole job!")], ["milo", "smug", "And keep it straight on the big jump. Then you fly like a chicken."], ["bolt", "sad", "Chickens don't fly, Milo."], ["milo", "happy", "Exactly. So keep it straight."]],
    "c1-1:post": [["bolt", "happy", "Not bad at all! That prize money is yours. You get paid even when you lose."], ["milo", "happy", "Spend it in the Garage. A Sport motor is a great first part. Your truck speeds up faster."], ["milo", "smug", "I'll do the hard bit. You do the clicking."]],
    "c1-2:pre": [["clover", "smug", "Hey, shop kid! I'm Clover. That's my field you're driving on."], ["clover", "sad", "And that's my cow you're scaring."], ["milo", "wow", "She raced us to the gate. The cow won."]],
    "c1-3:pre": [["milo", "wow", "It's raining! Wet ground is slippery, so everybody slides.", "rain"], ["milo", "happy", "Rain tires grip better, and the Garage sells them. No money yet? Let go of the gas before turns. That's free.", "rain"]],
    "c1-b:pre": [["clover", "smug", "So you made it to me. This is my truck, Big Bessie."], ["milo", "sad", "I thought Big Bessie was the cow."], ["clover", "happy", "The cow is Little Bessie. Now eat my mud, shop kid!"]],
    "c1-b:win": [["clover", "wow", "You beat Big Bessie! Nobody beats Big Bessie!"], ["clover", "happy", "Good race. Shake hands? Sorry about the mud."], ["bolt", "happy", "Best driving I've seen in years. Take these new shocks. They make landings softer."], ["milo", "happy", "Next stop: the desert! I packed nine sandwiches."]],
    "c1-b:lose": [["clover", "smug", "Still the queen of this field! Come back any time."], ["bolt", "happy", "That was close. One new part and you've got her. You got paid, so go spend it."]],
    "c2:in": [["milo", "sad", "Bad news. All nine sandwiches are full of sand."], ["bolt", "happy", "Sand is soft and normal tires sink in. Here, take my old sand paddles. They're free."], ["milo", "happy", "Already put them on! You can swap tires in the Garage any time. Swapping costs nothing."]],
    "c2-2:pre": [["bolt", "happy", "This one is all about jumps. Fly far and land on your wheels."], ["bolt", "smug", "Land on your wheels. That's the whole secret. It took me thirty years to find out."]],
    "c2-3:pre": [["cole", "smug", "They call me... Cactus Cole."], ["milo", "wow", "Why?"], ["cole", "sad", "I sat on one."], ["cole", "smug", "...Twice."]],
    "c2-4:pre": [["milo", "happy", "Want to know a trick? In the Garage you can change your gears."], ["milo", "smug", "Long straight roads? Pick top speed. Lots of turns? Pick quick start."]],
    "c2-b:pre": [["cole", "smug", "The sun is high. The sand is hot. And I..."], ["milo", "sad", "He's been doing this for ten minutes."], ["cole", "smug", "...am fast."]],
    "c2-b:win": [["cole", "wow", "You... beat me."], ["cole", "happy", "Keep the road warm for me, kid."], ["milo", "wow", "What does that mean?"], ["cole", "sad", "No idea. It sounded good."]],
    "c2-b:lose": [["cole", "smug", "The desert... wins again."], ["milo", "happy", "He talks slowly, but he drives fast. Check your tires and try again!"]],
    "c3:in": [["milo", "sad", "My nose is frozen. My wrench is frozen. My sandwich is now a hammer."], ["bolt", "happy", "Snow is the slipperiest of all. Snow studs have little spikes that bite into it. Get some in the Garage."], ["bolt", "smug", "Turn early, turn gently. And no licking the flagpole, Milo."], ["milo", "sad", "Thoo lathe."]],
    "c3-3:pre": [["ivy", "smug", "I'm Ivy Frost. I have never lost on snow. I have never smiled either."], ["milo", "wow", "Not even at puppies?"], ["ivy", "sad", "...Puppies are different."]],
    "c3-5:pre": [["bolt", "happy", "Does the steering feel lazy? A better servo turns the wheels faster."], ["milo", "happy", "The servo is the little motor that steers. I named ours Steve."]],
    "c3-b:pre": [["ivy", "smug", "Everybody slides here. I don't."], ["bolt", "smug", "She drinks hot cocoa before every race. With tiny marshmallows."], ["ivy", "wow", "Who told you that?"]],
    "c3-b:win": [["ivy", "wow", "I slid. I actually slid."], ["ivy", "happy", "That was... fun? Is this what fun feels like?"], ["milo", "wow", "She's smiling! Quick, somebody take a picture!"], ["bolt", "happy", "And the stadium just called. They want you under the big lights."]],
    "c3-b:lose": [["ivy", "smug", "As expected."], ["bolt", "happy", "Snow studs on? Good parts in? Then it's only a matter of time."]],
    "c4:in": [["max", "happy", "WELCOME TO THE STADIUM! I'M MAX VOLUME!"], ["milo", "sad", "Why are you shouting?"], ["max", "wow", "I'M NOT! THIS IS MY QUIET VOICE!"], ["bolt", "happy", "Lots of people, lots of lights. Take a deep breath. It's still just dirt and a little car."]],
    "c4-3:pre": [["bolt", "happy", () => tap("Time you learned to drift. Hold Space in a turn and the back slides out. Let go and you get a boost.", "Time you learned to drift. Hold the Drift button in a turn and the back slides out. Let go and you get a boost.")], ["milo", "smug", "A longer slide means a bigger boost. I tested it on the shop floor. Sorry about the shop floor."]],
    "c4-b:pre": [["max", "smug", "TONIGHT! THE SHOP KID! AGAINST! ME!"], ["max", "happy", "I even brought my own cheering! HAAAAA!"], ["milo", "sad", "That's just you going haaaaa."]],
    "c4-b:win": [["max", "wow", "you won."], ["milo", "wow", "Did he just whisper?"], ["max", "happy", "I WAS SO SURPRISED I FORGOT TO SHOUT! THAT WAS AMAZING!"], ["bolt", "happy", "A whole stadium is cheering for you. How does it feel, racer?"]],
    "c4-b:lose": [["max", "happy", "WHAT A SHOW! COME BACK TOMORROW!"], ["milo", "smug", "Drift in the long turns. You'll come out faster than he does."]],
    "c5:in": [["coral", "happy", "Ahoy! I'm Captain Coral, ruler of this beach!"], ["milo", "smug", "Your eye patch was on the other side yesterday."], ["coral", "wow", "It... travels."], ["bolt", "happy", "The cars are faster out here. Save up for one of the super cars. And put your sand paddles on."]],
    "c5-3:pre": [["coral", "smug", "A storm is coming! Real captains love a storm!"], ["milo", "sad", "Wet sand counts as wet. Rain tires, please."]],
    "c5-b:pre": [["coral", "smug", "If I win, you clean my boat. If you win... ha! That won't happen."], ["milo", "wow", "How big is the boat?"], ["coral", "happy", "Very."]],
    "c5-b:win": [["coral", "wow", "Sunk! On my own beach!"], ["coral", "happy", "A captain keeps her word. What did I promise you?"], ["milo", "sad", "Nothing."], ["coral", "happy", "Then here is nothing! And a hug. Arrr."]],
    "c5-b:lose": [["coral", "happy", "The bucket and the mop are over there!"], ["bolt", "happy", "Never mind the boat. Fix up your car and sink her next time."]],
    "c6:in": [["rivet", "happy", "Careful, little driver. Hard hats on. This is a building site."], ["milo", "wow", "What are you building?"], ["rivet", "smug", "A race track. What else would anybody build?"]],
    "c6-3:pre": [["milo", "wow", "We're jumping over his lunch?"], ["rivet", "happy", "It's a big lunch. Jump far."]],
    "c6-b:pre": [["rivet", "smug", "I built this track with these two hands. I know every nail."], ["bolt", "happy", "He's strong, but he goes wide in turns. That's your moment. Go past on the inside."]],
    "c6-b:win": [["rivet", "wow", "Ho ho! Beaten on my own track!"], ["rivet", "happy", "I have a small car at home. It loves to slide, but I don't fit in it. It's yours now."], ["milo", "wow", "You TRIED to get in? It's this big!"]],
    "c6-b:lose": [["rivet", "happy", "Good try! Mind the wet paint on your way out."], ["milo", "happy", "Let's go and look at the Garage. I have ideas."]],
    "c7:in": [["nova", "smug", "Grip is for glue. Here we slide."], ["bolt", "happy", () => tap("On these roads your car slides by itself when you turn. Keep turning to keep sliding. Hold Space to slide even more.", "On these roads your car slides by itself when you turn. Keep turning to keep sliding. Hold Drift to slide even more.")], ["milo", "sad", "So now sideways is good? Nobody tells me anything."]],
    "c7-b:pre": [["nova", "smug", "Neon Nova. I've been sideways since I was four."], ["milo", "wow", "How do you get through doors?"], ["nova", "happy", "With style."]],
    "c7-b:win": [["nova", "wow", "You out-slid me. Me!"], ["nova", "happy", "Respect. Hey, a letter came for you. It's glowing a bit."]],
    "c7-b:lose": [["nova", "smug", "Smooth. But not smooth enough."], ["bolt", "happy", "Start the slide before the turn, not in it. You'll get her."]],
    "c8:in": [["milo", "wow", "It's an invitation! The Grand Final! Against EVERYBODY!"], ["bolt", "smug", "And against The Comet, the old champion. Nobody has ever seen the face inside that helmet."], ["milo", "smug", "Grandma Bolt, why are you holding a helmet?"], ["bolt", "wow", "This? This is a... soup pot."]],
    "c8-b:pre": [["comet", "happy", "..."], ["milo", "wow", "The Comet never talks."], ["clover", "happy", "Go on, shop kid! Beat them all!"], ["max", "happy", "BEAT THEM ALL! EXCEPT ME!"]],
    "c8-b:win": [["comet", "happy", "Phew! It's hot in here."], ["milo", "wow", "I know that voice. GRANDMA BOLT?!"], ["bolt", "happy", "Champion for thirty years. I was waiting for somebody good enough to beat me."], ["bolt", "happy", () => "Every champion needs a champion's car. Take mine. You earned it, " + Career.s.team + "."], ["milo", "sad", "So we never had a soup pot?"]],
    "c8-b:lose": [["comet", "happy", "..."], ["milo", "smug", "I think that means: try again."]],
  };
  const GIFTS = {      // given once, after a scene
    "c1-b": { part: "shocks" }, "c2": { tire: "sand" }, "c6-b": { car: "slide" }, "c8-b": { car: "volt", drive: true },
  };

  // ---------- progress ----------
  const obj = o => o && typeof o === "object" && !Array.isArray(o) ? o : {};
  const S = () => { const s = Career.s.story; for (const k of ["seen", "gifts", "tries", "adj"]) s[k] = obj(s[k]); return s; };
  const chapters = () => CH.filter(c => (c.tracks || [c.track]).some(t => TRACKS.some(q => q.id === t)));
  const eid = (c, i) => c.id + "-" + (i === c.ev.length - 1 ? "b" : i + 1);
  const rec = id => obj(Career.s.done[id]), played = id => rec(id).n > 0, won = id => !!rec(id).won, bossId = c => eid(c, c.ev.length - 1);
  const chOpen = c => { const L = chapters(), k = L.indexOf(c); return k <= 0 || L.slice(0, k).every(q => won(bossId(q))); };
  const evOpen = (c, i) => { if (!chOpen(c)) return false; let left = 0; for (let k = 0; k < i; k++) if (!played(eid(c, k))) left++; return left <= 1; };      // in order, but one may be skipped
  function current() {                                            // where the story is now
    const L = chapters(), c = L.find(q => !won(bossId(q))); if (!c) return { c: L[L.length - 1], i: L[L.length - 1].ev.length - 1, end: true };
    let i = c.ev.findIndex((e, k) => !played(eid(c, k))); if (i < 0) i = c.ev.length - 1; return { c, i };
  }

  // ---------- one event ----------
  const HELP = { easy: 0, normal: -1, pro: -1.1 };                 // measured: holding W on Easy drives like skill 1.5, a child steering on Normal like 0.5
  const HAS = t => t === "race" || t === "duel" || typeof EVENT_TYPES !== "undefined" && !!EVENT_TYPES[t];
  const RULE = { race: ["Race", "First over the line wins."], duel: ["Duel", "You against one rival."], clock: ["Beat the clock", "No rivals. Finish before the time runs out."], knock: ["Knockout", "Every lap, the last car is out. Don't be last."], jump: ["Big air", "Long, clean jumps score points."], drift: ["Drift", "Long, smooth slides score points."] };
  const WX = { clear: "Dry", rain: "Rain", snow: "Snowing", night: "Night" }, GROUND = { dirt: "dirt", sand: "sand", snow: "snow", wet: "wet ground", road: "road" };
  function carFor(c) {                                             // the slide chapter needs a slide car: yours if you are in one, or else your best one
    if (c.art !== "drift" || SHOP[Career.s.car].cls === "drift") return Career.s.car;
    const own = Object.keys(Career.s.cars).filter(id => SHOP[id].cls === "drift" && Career.exists(id)).sort((a, b) => Career.stats(b).rating - Career.stats(a).rating); return own[0] || Career.s.car;
  }
  function level(c, i) {                                           // rival skill for this player: driving help, their car, how it has been going, and tries at this event
    const s = S(), h = getAssist(), n = v => Number.isFinite(+v) ? +v : 0;
    let base = c.ev[i][4]; if (c.final) { const L = chapters(), p = L[L.length - 2]; base = Math.min(base, p ? p.ev[p.ev.length - 1][4] + 0.05 : base); }
    const slow = Math.max(0, Math.min(0.5, 0.002*((c.rec[i] || c.rec[0]) - Career.stats(carFor(c)).rating)));      // just bought a new car without parts? they wait a little
    return base + HELP[h] - slow + Math.max(-0.9, Math.min(0.8, n(s.adj[h]))) - Math.min(1, 0.2*n(s.tries[eid(c, i)]));
  }
  function build(c, i) {
    const e = c.ev[i], id = eid(c, i), boss = i === c.ev.length - 1, want = c.tracks ? c.tracks[i] : c.track, here = t => TRACKS.some(q => q.id === t);
    const track = here(want) ? want : (c.tracks || []).find(here) || c.track, type = HAS(e[1]) ? e[1] : "race", wx = typeof setWeather === "function" && e[2] || "clear", k = level(c, i), cars = ["buggy", "rally", "stadium", "truggy", "sct"];
    let rivals = [];
    if (c.final) rivals = [{ who: "comet", car: "volt" }, ...chapters().filter(q => !q.final).reverse().map(q => ({ who: q.boss, car: q.bossCar }))].slice(0, 7).map((r, n) => ({ name: CAST[r.who].name, who: r.who, color: CAST[r.who].col, car: Career.exists(r.car) ? r.car : "rally", skill: k - n*0.12, boss: n === 0 }));
    else {
      if (boss || type === "duel" && i === 2) rivals.push({ name: CAST[c.boss].name, who: c.boss, color: CAST[c.boss].col, car: Career.exists(c.bossCar) ? c.bossCar : "rally", skill: k, boss });
      const n = type === "duel" ? 1 : type === "knock" ? 4 : id === "c1-1" ? 2 : 3;
      for (let q = rivals.length; q < n; q++) rivals.push({ name: c.names[(q + i) % c.names.length], color: BOT_COLORS[(q*2 + i) % BOT_COLORS.length], car: (list => list[(q + i) % list.length])(c.art === "drift" ? ["slide", "roadster", "wagon"].filter(Career.exists).concat(cars).slice(0, 3) : cars), skill: k - q*0.22 });
    }
    const goal = goalFor(type, c, i, track); if (/clock|jump|drift/.test(type)) rivals = [];
    const prize = Math.round(c.pay*e[5]/10)*10, laps = e[3];
    return { id, name: e[0], track, laps, type, wx, prize, first: boss ? Math.round(c.pay*(c.final ? 0.5 : 1.2)/50)*50 : 0, car: carFor(c), rivals, goal, boss, story: true, chap: c, idx: i, rec: c.rec[i] || c.rec[0], done: r => finished(c, i, r), back: () => openStory(c, i) };
  }
  // seconds for "clock" (gold; bronze is 12% slower), points for "jump" and "drift". Measured: 3 laps with a car of rating 393 on Easy, only holding gas
  const T0 = { farm: 48, desert: 37.8, snow: 36, stadium: 42.4, beach: 55, city: 43.7 }, J0 = { farm: 1065, desert: 1370, snow: 795, stadium: 1425, beach: 1900, city: 830 };
  function goalFor(type, c, i, track) {
    const laps = c.ev[i][3]/3, r = (c.rec[i] || 400) - 393, off = level(c, i) - c.ev[i][4], easy = 1 - off*(off < 0 ? 0.17 : 0.05);      // off: 0 on Easy, about -1 on Normal
    if (type === "clock") return T0[track] ? Math.round(T0[track]*laps*Math.exp(-0.00052*r)*easy*2)/2 : 0;
    if (type === "jump") return J0[track] ? Math.round(J0[track]*laps*(1 + 0.0005*r)*0.86/Math.max(0.9, Math.sqrt(easy))/50)*50 : 0;
    if (type === "drift") return typeof driftGoal === "function" ? driftGoal(track, c.ev[i][3], Math.max(-0.22, -0.13 + 0.02*i + off*0.06)) : 0;
    return 0;
  }

  // rivals slower than the slowest bots, for children who are just starting on Normal
  on("career", d => { if (d.why !== "start" || !d.ev.story) return; d.ev.rivals.forEach((r, i) => { const o = others.get("bot" + i); if (o && r.skill < 0) o.pace = Math.max(0.7, 1 + r.skill*0.22); }); });
  // every result, also after "Try again": rivals get a little faster when you win and slower when you lose. The next try starts with the new numbers
  on("career", d => {
    if (d.why !== "result" || !d.res.ev.story) return; const r = d.res, ev = r.ev, s = S(), h = getAssist(), a = Number.isFinite(+s.adj[h]) ? +s.adj[h] : 0, podium = r.place <= (r.of > 3 ? 2 : 1);
    s.adj[h] = +Math.max(-0.9, Math.min(0.8, a + (r.won ? 0.06 : podium ? -0.05 : -0.14))).toFixed(2); if (r.won) delete s.tries[ev.id]; else s.tries[ev.id] = (+s.tries[ev.id] || 0) + 1;
    Career.save(); const n = build(ev.chap, ev.idx); ev.rivals = n.rivals; ev.goal = n.goal;
  });
  // without js/leagues.js + js/events.js there is no pay-out screen: go on by ourselves
  on("career", d => { if (d.why === "result" && d.res.ev.story && typeof careerResults !== "function") { const e = d.res.ev; setTimeout(() => { if (Career.ev === e) Career.next(); }, 3200); } });

  function gift(id) {
    const g = GIFTS[id], s = S(); if (!g || s.gifts[id]) return "";
    if (g.car) {
      if (!Career.exists(g.car)) return "";                          // not in the game yet: ask again later
      s.gifts[id] = 1; const was = Career.s.car, name = carById(g.car).name;
      if (Career.has(g.car)) { Career.earn(SHOP[g.car].price); return "You already have the " + name + ", so you got " + money(SHOP[g.car].price); }
      Career.earn(SHOP[g.car].price); Career.buyCar(g.car); if (!g.drive) { Career.s.car = was; Career.save(); } return "New car: " + name;
    }
    s.gifts[id] = 1; const car = Career.s.car;
    if (g.tire) { if (Career.mine().tires.includes(g.tire)) { Career.buyTire(car, g.tire); return ""; } Career.earn(TIRE_TYPES[g.tire].price); Career.buyTire(car, g.tire); return "New: " + TIRE_TYPES[g.tire].name; }
    const lv = Career.mine().parts[g.part] + 1, p = partById(g.part); if (lv > 2) { Career.earn(400); return "You got " + money(400); }
    Career.earn(Career.partPrice(car, g.part, lv)); Career.buyPart(car, g.part); return "New part: " + p.lv[lv] + " " + p.name.toLowerCase();
  }
  let resume = null;                                              // what to go on with when the player comes back from the garage
  function finished(c, i, r) {                                     // "Continue" on the pay-out screen. "Garage" there does the same and then opens the garage: talk when they come back
    show("menu", false); setTimeout(() => { if (PANELS.some(p => p !== "career" && p !== "story" && $(p) && $(p).classList.contains("show")) || state !== "menu") resume = () => after1(c, i, r); else after1(c, i, r); }, 0);
  }
  function after1(c, i, r) {
    const id = eid(c, i), s = S(), boss = i === c.ev.length - 1;
    const go = () => { const n = current(); if (r && r.first && boss) { if (n.end) openHome(); else openStory(n.c, n.i); } else openStory(c, n.c === c ? n.i : i); }; if (!r) return go();
    const key2 = boss ? id + (r.won ? ":win" : ":lose") : id + ":post";
    if (boss && !r.won) { SCENES[key2] && s.tries[id] <= 2 ? talk(SCENES[key2], c, go) : go(); }
    else once(key2, c, () => { const g = r.won || !boss ? gift(id) : ""; if (g) note(g); go(); });
  }
  function once(k, c, then) { const s = S(), L = SCENES[k]; if (!L || s.seen[k]) return then(); s.seen[k] = 1; Career.save(); const wet = typeof setWeather === "function", lines = L.filter(l => !l[3] || wet); lines.length ? talk(lines, c, then) : then(); }

  // ---------- screens ----------
  const add = (id, label, html) => { const d = document.createElement("div"); d.id = id; d.className = "overlay panel"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", label); d.innerHTML = html; document.body.appendChild(d); d.addEventListener("keydown", e => { if (e.key !== "Escape" && e.target.closest("button,input")) e.stopPropagation(); }); return d; };
  const home = add("career", "Career", `<div class="sheet"></div><span class="cash plate"></span><div class="mycar"></div>`), map = add("story", "Story map", `<div class="sheet"></div>`), say = add("talk", "Story", "");
  PANELS.push("career", "story");
  let view = "", chap = null, sel = 0, room = null;                 // view: "home", "map", "card"
  // show the career car behind the home screen instead of the Quick Race car
  function showroom(on) {
    if (on) { if (!room) room = { car: me.car, color: me.color, look: me.look }; const id = Career.exists(Career.s.car) ? Career.s.car : "sct", m = Career.mine(); const same = me.car === id && me.color === m.color && JSON.stringify(me.look) === JSON.stringify(m.look); if (!same) { me.car = id; me.color = m.color; me.look = { ...m.look }; recolorMine(); } }
    else if (room) { const r = room; room = null; if (me.car !== r.car || me.color !== r.color || me.look !== r.look) { me.car = r.car; me.color = r.color; me.look = r.look; recolorMine(); } }
  }
  function close() { show("career", false); show("story", false); view = ""; showroom(false); }
  function toMenu() { resume = null; close(); show("menu", true); const b = $("bCareer"); if (b) b.focus({ preventScroll: true }); }
  const leave = fn => () => { close(); fn(); };
  const toGarage = f => { resume = f; close(); openGarage(); };
  const bind = (root, m) => { for (const q in m) for (const b of root.querySelectorAll(q)) b.onclick = m[q]; };
  function note(t) { const d = document.createElement("div"); d.className = "stnote"; d.setAttribute("role", "status"); d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 3600); }

  function openHome() {
    if (state !== "menu") leaveAll(); if (resume) { const f = resume; resume = null; show("menu", false); return f(); }
    if (won("c6-b")) gift("c6-b"); if (won("c8-b")) gift("c8-b");      // presents that were not in the game yet
    show("menu", false); show("story", false); view = "home"; showroom(true); renderHome(); show("career", true);
    once("hello", null, () => { const b = home.querySelector(".btn.hot"); if (b) b.focus({ preventScroll: true }); });
  }
  function renderHome() {
    const n = current(), ev = build(n.c, n.i), L = chapters(), car = carById(Career.s.car), st = Career.stats(Career.s.car), doors = [["map", "Story map", "Chapter " + (L.indexOf(n.c) + 1) + " of " + L.length, () => openStory()]];
    if (typeof openGarage === "function") doors.push(["garage", "Garage", "Parts, cars, colors", leave(() => openGarage())]);
    if (typeof openLeagues === "function") doors.push(["cup", "Leagues", "Win cups", leave(() => openLeagues())]);
    if (typeof openDrift === "function") doors.push(["drift", "Drift", "Slide for points", leave(() => openDrift())]);
    if (typeof openDaily === "function") doors.push(["day", "Daily challenge", "New every day", leave(() => openDaily())]);
    const box = home.querySelector(".sheet");
    box.innerHTML = `<div class="hd"><h2>Career</h2><label class="team"><span>Team name</span><input type="text" id="teamName" maxlength="18" autocomplete="off" spellcheck="false" enterkeyhint="done"></label></div>
      <button class="btn hot nextup">${portrait(n.c.boss, "smug", "bg")}<span><small>${n.end ? "You are the champion. Race it again:" : "Next race"}</small><b>${esc(ev.name)}</b><em>${esc(n.c.name)}, ${RULE[ev.type][0].toLowerCase()}</em></span></button>
      <div class="doors">${doors.map((d, i) => `<button class="mode" data-d="${i}">${I(d[0])}<span><b>${d[1]}</b><small>${d[2]}</small></span></button>`).join("")}</div>
      <div class="acts"><button class="btn quiet bk">${I("back")}Main menu</button></div>`;
    const inp = $("teamName"); inp.value = Career.s.team;
    inp.onchange = () => { const v = inp.value.replace(/\s+/g, " ").trim().slice(0, 18); Career.s.team = !v || RUDE.test(v.replace(/[\s._\-*]/g, "")) ? "Team Rush" : v; inp.value = Career.s.team; Career.save(); };
    inp.onkeydown = e => { if (e.key === "Enter") inp.blur(); e.stopPropagation(); };
    bind(box, { ".nextup": () => openCard(n.c, n.i), ".bk": toMenu }); for (const b of box.querySelectorAll("[data-d]")) b.onclick = doors[+b.dataset.d][3];
    home.querySelector(".mycar").innerHTML = `<b>${esc(car.name)}</b><span>Rating <strong>${st.rating}</strong></span>`; cash();
  }
  function cash() { for (const r of [home, map]) for (const c of r.querySelectorAll(".cash")) c.textContent = money(Career.s.money); }
  on("career", d => { if (d.why !== "save") return; cash(); if (view === "home") { showroom(true); const m = home.querySelector(".mycar strong"); if (m) m.textContent = Career.stats(Career.s.car).rating; } });

  // ---------- the chapter map ----------
  const NODES = { wide: [[0.09, 0.64], [0.245, 0.30], [0.40, 0.66], [0.555, 0.30], [0.715, 0.66], [0.89, 0.42]], tall: [[0.27, 0.87], [0.73, 0.75], [0.27, 0.605], [0.73, 0.46], [0.27, 0.315], [0.66, 0.145]] };
  const ART = {
    farm: { land: "#5f8f3c", dark: "#527f33", light: "#6fa147", road: "#8d6038", edge: "#6d4826", things: ["tree", "tree", "hay", "bush", "barn", "fence"] },
    desert: { land: "#d9b076", dark: "#c99c60", light: "#e5c390", road: "#a85f39", edge: "#874626", things: ["cactus", "mesa", "rock", "cactus", "rock", "bush2"] },
    snow: { land: "#dfe8ef", dark: "#cbd8e3", light: "#f3f7fa", road: "#7a5638", edge: "#b4c6d4", things: ["pine", "pine", "pine", "cabin", "rock2", "snowman"] },
    stadium: { land: "#5b3f5e", dark: "#4b3350", light: "#6d4c6c", road: "#b07f4d", edge: "#7d5633", things: ["lamp", "stand", "flags", "tyres", "lamp", "stand"] },
    beach: { land: "#ecd29a", dark: "#dcbd7e", light: "#f6e3b8", road: "#b98b52", edge: "#97703c", sea: "#2f9fb0", things: ["palm", "palm", "ship", "brolly", "rock", "chest"] },
    city: { land: "#2c3340", dark: "#232936", light: "#374050", road: "#6b5a49", edge: "#4a3e33", things: ["crane", "cones", "digger", "house", "cones", "lamp"] },
    drift: { land: "#28243c", dark: "#1f1c30", light: "#342f4e", road: "#4a4a58", edge: "#ff4fd8", things: ["boxes", "tyres", "lamp", "boxes", "cones", "house"] },
    final: { land: "#4a2f45", dark: "#3b2538", light: "#5e3d57", road: "#b07f4d", edge: "#7d5633", things: ["stand", "lamp", "flags", "stand", "lamp", "flags"] },
  };
  const SPR = {      // small scenery, standing on 0,0. flat, lit from the left
    tree: `<ellipse cx="6" cy="0" rx="24" ry="6" fill="#000" opacity=".16"/><path d="M-4-16h8V0h-8z" fill="#6b4526"/><circle cx="0" cy="-34" r="23" fill="#3f7a2f"/><path d="M8-56a23 23 0 01-6 45 30 30 0 006-45z" fill="#2f6024"/><circle cx="-8" cy="-41" r="9" fill="#5a9a42"/>`,
    bush: `<ellipse cx="3" cy="0" rx="21" ry="5" fill="#000" opacity=".15"/><path d="M-20 0c-4-14 8-20 14-16 4-10 20-8 22 2 8 0 9 10 4 14z" fill="#3f7a2f"/><path d="M4-20c10-2 14 6 12 8 8 0 9 8 4 12H8c4-6 2-14-4-20z" fill="#2f6024"/>`,
    hay: `<ellipse cx="4" cy="0" rx="26" ry="6" fill="#000" opacity=".16"/><path d="M-20-24h32v24h-32z" fill="#d6a83c"/><circle cx="12" cy="-12" r="12" fill="#f0cd6b"/><circle cx="12" cy="-12" r="7" fill="none" stroke="#c4942c" stroke-width="2"/><path d="M-12-24v24M-2-24v24" stroke="#b58625" stroke-width="2"/>`,
    barn: `<path d="M-40 0h92l10 8h-92z" fill="#000" opacity=".14"/><path d="M-38-34L-16-58 6-34V0h-44z" fill="#b8382a"/><path d="M6-34h42V0H6z" fill="#8f2a1f"/><path d="M-42-32L-16-62h42L52-32H6L-16-55-38-30z" fill="#4a3a34"/><path d="M-26-22h20V0h-20z" fill="#f0e6d8"/><path d="M-26-22L-6 0M-6-22L-26 0" stroke="#b8382a" stroke-width="3"/>`,
    fence: `<path d="M-34-18v18M-12-18v18M10-18v18M32-18v18" stroke="#e8dcc4" stroke-width="5"/><path d="M-38-13h76M-38-5h76" stroke="#e8dcc4" stroke-width="3.5"/>`,
    cactus: `<ellipse cx="5" cy="0" rx="18" ry="5" fill="#000" opacity=".16"/><path d="M-6 0v-46a6 6 0 0112 0V0zM-20-18v-14a4 4 0 018 0v8h8v9h-12q-4 0-4-3zM22-26v-12a4 4 0 00-8 0v7H4v9h14q4 0 4-4z" fill="#4c8a45"/><path d="M1-51a6 6 0 015 5V0H1zM22-26v-12a4 4 0 00-4-4v18H4v2h14q4 0 4-4z" fill="#37692f"/><circle cx="0" cy="-53" r="4" fill="#f0719a"/>`,
    mesa: `<path d="M-60 0h136l8 8H-50z" fill="#000" opacity=".13"/><path d="M-58 0l14-50h14l6-10h46l8 14h12L62 0z" fill="#c4683c"/><path d="M12-60h10l8 14h12L62 0H20z" fill="#9c4c2a"/><path d="M-48-34h92l3 10h-98z" fill="#e08c58" opacity=".6"/>`,
    rock: `<ellipse cx="3" cy="0" rx="23" ry="5" fill="#000" opacity=".15"/><path d="M-22 0l5-16 12-8 14 3 11 21z" fill="#b48a62"/><path d="M-5-24l14 3L20 0H4z" fill="#8f6a48"/>`,
    rock2: `<ellipse cx="3" cy="0" rx="23" ry="5" fill="#567" opacity=".25"/><path d="M-22 0l5-16 12-8 14 3 11 21z" fill="#93a2af"/><path d="M-19-10l2-6 12-8 14 3 4 8-12-3-8 5z" fill="#fff"/>`,
    bush2: `<path d="M-14 0q-2-14 4-18M-4 0q0-18 6-22M6 0q4-12 12-16M-10 0q-8-6-12-6" stroke="#8a8a45" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    pine: `<ellipse cx="6" cy="0" rx="20" ry="5" fill="#567" opacity=".25"/><path d="M-3-8h6v8h-6z" fill="#5a3c26"/><path d="M0-66L-14-40h7L-20-22h9L-24-6h48L11-22h9L7-40h7z" fill="#2f6350"/><path d="M0-66l14 26H7l13 18h-9L24-6H4z" fill="#22493b"/><path d="M0-66l-9 17 6-2 4 3 8-1zM-13-31l-7 9h7l6-3 5 2z" fill="#fff"/>`,
    cabin: `<path d="M-36 0h84l8 7h-84z" fill="#456" opacity=".2"/><path d="M-34-26L-12-48 10-26V0h-44z" fill="#8a5a36"/><path d="M10-26h34V0H10z" fill="#6b4326"/><path d="M-40-24l28-30h40l22 28H12L-12-47-36-22z" fill="#fff"/><path d="M-20-18h16v18h-16z" fill="#4a2c18"/><path d="M20-19h14v11H20z" fill="#ffd76b"/><path d="M26-66h8v16h-8z" fill="#7a8894"/>`,
    snowman: `<ellipse cx="4" cy="0" rx="18" ry="5" fill="#567" opacity=".25"/><circle cx="0" cy="-12" r="13" fill="#fff"/><circle cx="0" cy="-32" r="9.5" fill="#fff"/><path d="M4-41a9.5 9.5 0 010 18 13 13 0 013 23 13 13 0 00-3-22z" fill="#c9d8e4"/><path d="M0-33l13 3-13 2z" fill="#ff8a1f"/><circle cx="-4" cy="-35" r="1.6" fill="#222"/><circle cx="3" cy="-35" r="1.6" fill="#222"/><path d="M-9-24h18v4H-9z" fill="#d1453a"/><path d="M-9-41H9v-3H6v-9H-6v9h-3z" fill="#2a3340"/>`,
    lamp: `<path d="M-40 0L-4-74h16L44 0z" fill="#ffe6a0" opacity=".13"/><path d="M-2-70h5V0h-5z" fill="#8b93a0"/><path d="M-13-84h27v15h-27z" fill="#3a4048"/><path d="M-10-81h9v9h-9zM2-81h9v9H2z" fill="#fff0b8"/>`,
    stand: `<path d="M-54 0h112l6 7H-46z" fill="#000" opacity=".2"/><path d="M-54 0v-14h20v-12h20v-12h20v-12h20v50z" fill="#8a7f9c" transform="translate(12 0)"/><path d="M38 0v-52h14V0z" fill="#5f5672"/><g><circle cx="-30" cy="-19" r="4.5" fill="#ff6a1f"/><circle cx="-16" cy="-31" r="4.5" fill="#ffc93c"/><circle cx="-10" cy="-31" r="4.5" fill="#5aa7d8"/><circle cx="4" cy="-43" r="4.5" fill="#45dc86"/><circle cx="24" cy="-55" r="4.5" fill="#f05aa8"/><circle cx="13" cy="-43" r="4.5" fill="#fff"/><circle cx="33" cy="-55" r="4.5" fill="#ff6a1f"/></g>`,
    flags: `<path d="M-22-42V0M0-52V0M22-42V0" stroke="#d6d9de" stroke-width="3"/><path d="M-22-42l16 5-16 7z" fill="#ff6a1f"/><path d="M0-52l18 6-18 8z" fill="#ffc93c"/><path d="M22-42l16 5-16 7z" fill="#45dc86"/>`,
    tyres: `<ellipse cx="2" cy="2" rx="30" ry="6" fill="#000" opacity=".2"/><g fill="#23262c"><ellipse cx="-14" cy="-5" rx="14" ry="7"/><ellipse cx="14" cy="-5" rx="14" ry="7"/><ellipse cx="0" cy="-16" rx="14" ry="7"/></g><g fill="#d1453a"><ellipse cx="-14" cy="-6.5" rx="8" ry="3.5"/><ellipse cx="0" cy="-17.5" rx="8" ry="3.5"/></g><ellipse cx="14" cy="-6.5" rx="8" ry="3.5" fill="#f5f3ef"/>`,
    palm: `<ellipse cx="6" cy="0" rx="22" ry="5" fill="#000" opacity=".15"/><path d="M-4 0q8-28 2-54h7q6 28 1 54z" fill="#9a6b3c"/><path d="M1-54q-26-14-36 8 16-10 36-4 -20 4-22 22 14-14 24-18 14 4 20 20 2-18-16-24 18-4 30 8-4-22-32-14 6-10 0-18-8 6-4 20z" fill="#3b8a4a"/><path d="M3-52q22-10 34 8-14-10-30-4 14 6 16 24-10-14-20-20z" fill="#286636"/><circle cx="0" cy="-48" r="4" fill="#6b4022"/>`,
    ship: `<path d="M-46-10h92l-12 20h-66z" fill="#7a4526"/><path d="M4-10h42l-12 20H4z" fill="#5a3018"/><path d="M-3-78h5v68h-5z" fill="#5a3018"/><path d="M-32-66Q-4-58 30-66q-6 22 0 44-32-8-62 0 8-22 0-44z" fill="#f5f0e2"/><circle cx="-1" cy="-46" r="8" fill="#23262c"/><path d="M2-80l20 6-20 7z" fill="#23262c"/>`,
    brolly: `<ellipse cx="8" cy="0" rx="24" ry="5" fill="#000" opacity=".13"/><path d="M-1-40h3V0h-3z" fill="#eee"/><path d="M-28-32Q0-66 28-32z" fill="#e4584a"/><path d="M-10-32Q-6-52 0-49q8 3 10 17zM-28-32" fill="#fff"/>`,
    chest: `<ellipse cx="3" cy="0" rx="24" ry="5" fill="#000" opacity=".15"/><path d="M-20-16h40V0h-40z" fill="#8a5528"/><path d="M-20-18q0-14 20-14t20 14z" fill="#a66a35"/><path d="M-22-19h44v5h-44z" fill="#f2c14b"/><path d="M-4-19h8v10h-8z" fill="#ffe08a"/>`,
    crane: `<path d="M-6-104h10V0H-6z" fill="#f2b51f"/><path d="M-6-104h10L-6-84 4-64-6-44 4-24-6-4" stroke="#8a6410" stroke-width="2.5" fill="none"/><path d="M-30-112H66v8h-96z" fill="#f2b51f"/><path d="M-30-112h16v20h-16z" fill="#69707b"/><path d="M52-104v44" stroke="#c9ced6" stroke-width="2"/><path d="M42-60h20v12H42z" fill="#d1604a"/>`,
    cones: `<g><path d="M-20 0h18l-6-24h-6zM2 0h18l-6-24H8z" fill="#ff6a1f"/><path d="M-17-9h12l-1.5-6h-9zM5-9h12l-1.5-6h-9z" fill="#fff"/><path d="M-23-3h24v4h-24zM-1-3h24v4H-1z" fill="#c9480c"/></g>`,
    digger: `<path d="M-30-10h52V2h-52z" fill="#23262c"/><circle cx="-24" cy="-4" r="7" fill="#4a505a"/><circle cx="16" cy="-4" r="7" fill="#4a505a"/><path d="M-26-32H8l10 22h-44z" fill="#f2b51f"/><path d="M-10-50H8v20h-18z" fill="#d99c12"/><path d="M-6-46H5v12H-6z" fill="#a9dcf0"/><path d="M12-26l22-26 16 26" stroke="#d99c12" stroke-width="7" fill="none"/><path d="M42-28h16l-2 14-14-2z" fill="#69707b"/>`,
    house: `<path d="M-24-86h48V0h-48z" fill="#4a5468"/><path d="M8-86h16V0H8z" fill="#3a4253"/><g fill="#ffd76b"><path d="M-17-78h8v9h-8zM-4-78h8v9h-8zM-17-60h8v9h-8zM-4-42h8v9h-8zM-17-24h8v9h-8zM12-60h7v9h-7zM12-24h7v9h-7z"/></g>`,
    boxes: `<path d="M-40-22h48V0h-48z" fill="#d1604a"/><path d="M8-22h26V0H8z" fill="#a3422f"/><path d="M-24-46h46v24h-46z" fill="#2f86b5"/><path d="M22-46h20v24H22z" fill="#1f6288"/><path d="M-32-22V0M-22-22V0M-12-22V0M-2-22V0M-14-46v24M-4-46v24M6-46v24M14-46v24" stroke="#000" stroke-width="2" opacity=".2"/>`,
  };
  const curve = p => { let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`; for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c; d += `C${(b[0] + (c[0] - a[0])/6).toFixed(1)} ${(b[1] + (c[1] - a[1])/6).toFixed(1)} ${(c[0] - (e[0] - b[0])/6).toFixed(1)} ${(c[1] - (e[1] - b[1])/6).toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`; } return d; };
  function scenery(c, w, h) {                                        // the picture under the race buttons, drawn for the exact space there is
    const a = ART[c.art], tall = h > w, n = c.ev.length, base = tall ? NODES.tall : NODES.wide, pos = n === 1 ? [[0.5, tall ? 0.42 : 0.5]] : base;
    let seed = c.id.charCodeAt(1)*7919; const R = () => (seed = (seed*16807) % 2147483647)/2147483647;
    const pts = pos.map(p => [p[0]*w, p[1]*h]), all = tall ? [[pts[0][0] - w*0.1, h + 40], ...pts, [w*0.95, -40]] : [[-50, h*(n === 1 ? 0.6 : 0.86)], ...pts, [w + 50, h*0.3]], d = curve(all), k = Math.max(0.6, Math.min(1.25, Math.min(w, h*1.7)/900));
    // points along the road, to keep the scenery off it
    const road = []; for (let i = 0; i < all.length - 1; i++) for (let t = 0; t < 1; t += 0.05) { const q = [all[i - 1] || all[i], all[i], all[i + 1], all[i + 2] || all[i + 1]], f = j => q[1][j] + 0.5*t*(q[2][j] - q[0][j] + t*(2*q[0][j] - 5*q[1][j] + 4*q[2][j] - q[3][j] + t*(3*(q[1][j] - q[2][j]) + q[3][j] - q[0][j]))); road.push([f(0), f(1)]); }
    let hills = ""; for (let i = 0; i < 9; i++) { const x = R()*w, y = R()*h, r = (60 + R()*130)*k; hills += `<ellipse cx="${x | 0}" cy="${y | 0}" rx="${r*1.7 | 0}" ry="${r*0.55 | 0}" fill="${i % 2 ? a.dark : a.light}" opacity=".7"/>`; }
    const sea = a.sea ? (tall ? `<path d="M0 0H${w}V${h*0.07}Q${w*0.7} ${h*0.03} ${w*0.45} ${h*0.08}T0 ${h*0.1}z" fill="${a.sea}"/>` : `<path d="M0 0H${w}V${h*0.1}Q${w*0.8} ${h*0.2} ${w*0.62} ${h*0.13}T${w*0.3} ${h*0.13}T0 ${h*0.2}z" fill="${a.sea}"/><path d="M0 ${h*0.2}Q${w*0.15} ${h*0.06} ${w*0.3} ${h*0.13}T${w*0.62} ${h*0.13}T${w} ${h*0.1}" fill="none" stroke="#fff" stroke-width="5" opacity=".6"/>`) : "";
    const put = []; let guard = 0; const want = Math.round(Math.max(9, Math.min(30, w*h/26000/k)));
    while (put.length < want && guard++ < 900) { const t = a.things[put.length % a.things.length], big = /mesa|barn|cabin|stand|crane|ship|house|digger/.test(t), x = R()*w, y = h*0.1 + R()*h*0.92; if (road.some(p => Math.hypot(p[0] - x, (p[1] - y + 14*k)*1.15) < (big ? 88 : 62)*k + 12) || pts.some(p => Math.abs(p[0] - x) < 92*Math.max(k, 0.8) && y > p[1] - 50 && y < p[1] + (big ? 170 : 128)*Math.max(k, 0.8)) || put.some(q => Math.hypot(q.x - x, (q.y - y)*1.5) < (big || q.big ? 110 : 62)*k)) continue; if (t === "ship" && y > h*0.22) { if (guard % 40) continue; } put.push({ t, x, y, big }); }
    put.sort((p, q) => p.y - q.y);
    const at = n === 1 ? 1 : c.ev.reduce((m, e, i) => evOpen(c, i) ? i : m, -1);
    const reach = at < 0 ? "" : curve(all.slice(0, Math.min(at + 2, all.length))), rw = 34*k;
    return { pos, tall, svg: `<svg class="land" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><rect width="${w}" height="${h}" fill="${a.land}"/>${hills}${sea}<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${d}" stroke="${a.edge}" stroke-width="${rw + 9*k}"/><path d="${d}" stroke="${a.road}" stroke-width="${rw}"/><path d="${d}" stroke="#fff" stroke-width="${3.5*k}" stroke-dasharray="${11*k} ${15*k}" opacity=".32"/>${reach ? `<path d="${reach}" stroke="#ff6a1f" stroke-width="${7*k}" stroke-dasharray="${15*k} ${13*k}"/>` : ""}</g>${put.map(p => `<g transform="translate(${p.x | 0} ${p.y | 0}) scale(${(k*(0.95 + R()*0.25)).toFixed(2)})">${SPR[p.t]}</g>`).join("")}</svg>` };
  }
  function openStory(c, i) {
    if (state !== "menu") leaveAll(); const n = current(); chap = c && chOpen(c) ? c : n.c; sel = i ?? (chap === n.c ? n.i : 0);
    show("menu", false); show("career", false); view = "map"; renderMap(); show("story", true); focusNode();
    once(chap.id + ":in", chap, () => { const g = gift(chap.id); if (g) note(g); focusNode(); });
  }
  const focusNode = () => setTimeout(() => { const b = map.querySelector(".go1") || map.querySelector(".nd.open"); if (b && view === "map" && !say.classList.contains("show")) b.focus({ preventScroll: true }); }, 40);
  function renderMap() {
    const L = chapters(), k = L.indexOf(chap), n = current(), box = map.querySelector(".sheet"), here = n.c === chap && !n.end, beaten = won(bossId(chap)); map.classList.remove("card");
    box.innerHTML = `<header><button class="ib bk" aria-label="Back">${I("back")}</button><div class="ttl"><h2>${esc(chap.name)}</h2><p>${esc(chap.title)}</p></div><nav aria-label="Chapters">${L.map((c, i) => `<button class="pip${c === chap ? " on" : ""}${won(bossId(c)) ? " won" : ""}" data-c="${i}" ${chOpen(c) ? "" : "disabled"} aria-label="${chOpen(c) ? esc(c.name) : "Closed"}" title="${chOpen(c) ? esc(c.name) : "Beat the boss before this one"}">${chOpen(c) ? c.final ? I("cup") : i + 1 : I("lock")}</button>`).join("")}</nav><span class="cash plate"></span></header>
      <div class="field"></div>
      <footer><div class="who">${portrait(chap.boss, beaten ? "happy" : "smug")}<p><b>${esc(CAST[chap.boss].name)}</b><span>${beaten ? "Beaten! You can race here again any time." : esc(CAST[chap.boss].role)}</span></p></div>${typeof openGarage === "function" ? `<button class="btn gar">${I("garage")}Garage</button>` : ""}${here ? `<button class="btn hot go1">Next: ${esc(chap.ev[n.i][0])}</button>` : beaten && !n.end ? `<button class="btn hot go1 fwd">Go to ${esc(n.c.name)}</button>` : ""}</footer>`;
    bind(box, { ".bk": openHome, ".gar": () => toGarage(() => openStory(chap)), ".go1": () => here ? openCard(chap, n.i) : openStory(n.c, n.i) });
    for (const b of box.querySelectorAll(".pip")) b.onclick = () => openStory(L[+b.dataset.c]);
    cash(); drawField();
  }
  function drawField() {
    const f = map.querySelector(".field"); if (!f || view !== "map") return; const w = f.clientWidth || innerWidth, h = f.clientHeight || innerHeight - 150, z = scenery(chap, w, h), n = current();
    f.style.background = ART[chap.art].land;
    f.innerHTML = z.svg + chap.ev.map((e, i) => { const id = eid(chap, i), o = evOpen(chap, i), boss = i === chap.ev.length - 1, d = rec(id), w1 = won(id), next = n.c === chap && n.i === i && !n.end, t = HAS(e[1]) ? e[1] : "race";
      return `<button class="nd ${o ? "open" : "shut"}${boss ? " boss" : ""}${w1 ? " won" : played(id) ? " tried" : ""}${next ? " next" : ""}" data-i="${i}" ${o ? "" : "disabled"} style="left:${z.pos[i][0]*100}%;top:${z.pos[i][1]*100}%" aria-label="${esc(e[0])}, ${o ? w1 ? "won" : played(id) ? "best place " + d.best : "open" : "closed"}"><i>${boss ? portrait(chap.boss, w1 ? "happy" : "smug") : o ? I(t) : I("lock")}${w1 ? `<u>${I("check")}</u>` : played(id) ? `<u>${d.best}${ordinal(d.best).toLowerCase()}</u>` : ""}</i><span>${esc(e[0])}</span></button>`; }).join("");
    for (const b of f.querySelectorAll(".nd")) b.onclick = () => openCard(chap, +b.dataset.i);
  }
  addEventListener("resize", () => { if (view === "map") drawField(); });

  // ---------- the race card ----------
  function openCard(c, i) {
    if (state !== "menu") leaveAll(); chap = c; sel = i; const from = view === "home" ? "home" : "map"; show("menu", false); show("career", false); view = "card"; map.dataset.from = from; renderCard(); show("story", true);
    setTimeout(() => { const b = map.querySelector(".run"); if (b) b.focus({ preventScroll: true }); }, 40);
  }
  function tireHint(ev) {
    const own = Career.s.cars[ev.car]; if (ev.type === "drift") return own.tire === "drift" ? { t: "Drift tires", d: "Best for drifting." } : own.tires.includes("drift") ? { t: TIRE_TYPES[own.tire].name, d: "Drift tires slide further.", b: "Put them on", f: () => { Career.buyTire(ev.car, "drift"); renderCard(); } } : { t: TIRE_TYPES[own.tire].name, d: "Drift tires slide further. " + money(TIRE_TYPES.drift.price) + " in the Garage." };
    const g = Career.ground(ev.track, ev.wx), car = Career.s.cars[ev.car], best = Object.keys(TIRE_TYPES).sort((a, b) => TIRE_TYPES[b].on[g] - TIRE_TYPES[a].on[g])[0], T1 = TIRE_TYPES[best], now = TIRE_TYPES[car.tire];
    if (car.tire === best) return { t: now.name, d: "Just right for " + GROUND[g] + "." };
    if (car.tires.includes(best)) return { t: now.name, d: T1.name + " are better on " + GROUND[g] + ".", b: "Put them on", f: () => { Career.buyTire(ev.car, best); renderCard(); } };
    if (T1.on[g] - now.on[g] < 0.04) return { t: now.name, d: "Fine for " + GROUND[g] + "." };
    return { t: now.name, d: T1.name + " grip better on " + GROUND[g] + ". " + money(T1.price) + " in the Garage." };
  }
  function renderCard() {
    const ev = build(chap, sel), id = ev.id, d = rec(id), track = TRACKS.find(t => t.id === ev.track), st = Career.stats(ev.car), th = tireHint(ev), RT = typeof EVENT_TYPES !== "undefined" && EVENT_TYPES[ev.type] || {}, low = ev.rec - st.rating, pct = v => Math.max(4, Math.min(100, (v - 250)/6.5)), box = map.querySelector(".sheet");
    const goal = ev.goal ? ev.type === "clock" ? `Finish in <b>${fmt(ev.goal)}</b>` : `Get <b>${ev.goal.toLocaleString("en-US")}</b> points` : "";
    map.classList.add("card");
    box.innerHTML = `<header><button class="ib bk" aria-label="Back">${I("back")}</button><div class="ttl"><h2>${esc(ev.name)}</h2><p>${esc(track.name)}</p></div><span class="cash plate"></span></header>
      <div class="cd"><section class="shape" style="--land:${ART[chap.art].land};--dk:${ART[chap.art].dark}">${trackSvg(track)}<ul><li>${I("race")}${ev.laps} laps</li><li>${I(ev.wx)}${WX[ev.wx]}</li></ul></section>
      <section class="info"><div class="rule">${I(ev.type)}<p><b>${esc(RT.name || RULE[ev.type][0])}</b><span>${esc(RT.how || RULE[ev.type][1])}</span></p></div>
        ${goal ? `<p class="goal">${goal}</p>` : `<ul class="riv">${ev.rivals.map(r => `<li class="${r.boss ? "boss" : ""}">${r.who ? portrait(r.who, "smug") : `<i style="color:${r.color}">${CAR_SVG(r.car)}</i>`}<span>${esc(r.name)}</span></li>`).join("")}</ul>`}
        <dl><div class="pz"><dt>Prize</dt><dd>${money(d.won ? ev.prize/2 : ev.prize)}${ev.first && !d.won ? `<small>plus ${money(ev.first)} for beating ${esc(CAST[chap.boss].name)}</small>` : d.won ? `<small>You won this one already</small>` : ""}</dd></div>
        <div class="rt"><dt>Your car</dt><dd><b class="${low > 25 ? "low" : ""}">${st.rating}</b><span class="bar"><i style="width:${pct(st.rating)}%"></i><u style="left:${pct(ev.rec)}%"></u></span><small>${esc(carById(ev.car).name)}. ${low > 60 ? "This will be hard. New parts will help." : low > 25 ? "One more part would help." : "Good for this race."} <em>Aim for ${ev.rec}</em></small></dd></div>
        <div class="ti"><dt>Tires</dt><dd>${esc(th.t)}<small>${esc(th.d)}</small>${th.b ? `<button class="btn sm swap">${th.b}</button>` : ""}</dd></div></dl></section></div>
      <footer><button class="btn quiet bk">Back</button>${typeof openGarage === "function" ? `<button class="btn gar">${I("garage")}Garage</button>` : ""}<button class="btn hot run">Race</button></footer>`;
    bind(box, { ".bk": back, ".gar": () => toGarage(() => openCard(chap, sel)), ".swap": th.f, ".run": () => run(chap, sel) }); cash();
  }
  function back() { if (view === "card") { map.dataset.from === "home" ? openHome() : openStory(chap, sel); } else if (view === "map") openHome(); else if (view === "home") toMenu(); }
  function run(c, i) { once(eid(c, i) + ":pre", c, () => { close(); Career.start(build(c, i)); }); }

  // ---------- talking ----------
  let lines = null, at = 0, after = null, talkBack = null;
  function talk(L, c, then) {
    lines = L; at = 0; after = then; talkBack = document.activeElement; if (state === "menu") show("menu", false);
    say.style.setProperty("--land", c ? ART[c.art].land : "#1f9d8f"); for (const p of [home, map]) p.inert = true; line(); say.classList.add("show");
  }
  function line() {
    const [who, mood, t] = lines[at], c = CAST[who], last = at === lines.length - 1, prev = at && lines[at - 1][0] !== who ? lines[at - 1][0] : "", side = ["bolt", "comet"].includes(who) || lines.find(l => l[0] !== who && l[0] !== "bolt") && lines[0][0] === who ? "l" : lines[0][0] === who ? "l" : "r";
    say.innerHTML = `<div class="stage ${side}">${prev ? `<div class="ot">${portrait(prev, lines[at - 1][1])}</div>` : ""}<div class="sp">${portrait(who, mood)}</div></div><div class="box ${side}" style="--c:${c.col}"><b class="nm">${esc(c.name)}</b><p aria-live="polite">${esc(typeof t === "function" ? t() : t)}</p><div class="ctl"><span class="dots">${lines.map((l, i) => `<i class="${i <= at ? "on" : ""}"></i>`).join("")}</span>${lines.length > 1 && !last ? `<button class="btn quiet skip">Skip</button>` : ""}<button class="btn hot nx">${last ? "OK" : "Next"}</button></div></div>`;
    say.querySelector(".nx").onclick = e => { e.stopPropagation(); step(); }; const s = say.querySelector(".skip"); if (s) s.onclick = e => { e.stopPropagation(); endTalk(); };
    setTimeout(() => { const b = say.querySelector(".nx"); if (b) b.focus({ preventScroll: true }); }, 20);
  }
  function step() { if (!lines) return; if (++at < lines.length) { emit("ui", { kind: "click" }); line(); } else endTalk(); }
  function endTalk() { if (!lines) return; const f = after; lines = after = null; say.classList.remove("show"); for (const p of [home, map]) p.inert = false; if (talkBack && talkBack.offsetParent) talkBack.focus({ preventScroll: true }); if (f) f(); }
  say.addEventListener("click", step);
  addEventListener("keydown", e => { if (lines && !e.repeat && (e.key === "Enter" || e.key === " ") && !say.contains(document.activeElement)) { e.preventDefault(); step(); } });      // when the button could not take the focus yet
  addEventListener("keydown", e => { if (e.key !== "Escape" || e.defaultPrevented) return; if (lines) endTalk(); else if ($("setup").classList.contains("show")) return; else if (view) { if (document.activeElement && document.activeElement.id === "teamName") document.activeElement.blur(); else back(); } });

  // ---------- main menu button ----------
  const btn = $("bCareer");
  if (btn) btn.onclick = () => { if ($("bPublic").disabled || !readName()) return; initAudio(); openHome(); };
  return { CH, CAST, SCENES, open: openHome, openStory, openCard, talk, portrait, current, chapters, build, level, gift, eid, played, won, get view() { return view; } };
})();
function openCareer() { Story.open(); }
