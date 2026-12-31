"use strict";
// Main menu, panels, settings and the lap record board.
// ---------- pictures: cars from the side, tracks from above ----------
const CAR_SVG = (() => {                                                // [body, window, wing, front wheel x r, rear wheel x r, axle y]
  const D = {
    covered: ["M5 38L9 13Q12 9 17 14L31 17Q42 12 53 15L70 21L88 24Q92 25 93 28L97 38L91 36L85 39L78 36L71 39L63 36L55 39L47 36L39 39L31 36L23 39L14 36z", "", "", 0, 0, 0, 0, 0],      // under a cloth
    sct: ["M7 29l1-9 13-2 10-7h19l14 8 17 3 7 4-1 5z", "M32 13h15l9 6H27z", "M4 14l3-3h12v3z", 72, 8, 21, 8, 32],
    buggy: ["M9 29l1-6 16-4 12-4 14 1 15 7 18 3 5 3z", "M45 17l6 1 9 5H47z", "M3 9l2-3h15v4zM10 10l3 11h3l-1-11z", 76, 7, 21, 9, 31],
    truggy: ["M5 28l1-7 17-3 14-6 16 1 14 8 22 4 5 3z", "M42 14l9 1 10 6H45z", "M1 7l2-3h18v4zM10 8l3 11h3l-1-11z", 76, 10, 20, 10, 31],
    monster: ["M7 20l-1-9 22-1 4-8h19l9 9 24 2 4 4-1 3z", "M35 4h14l6 7H32z", "M34 2l1-3h14v3z", 74, 13, 22, 13, 30],
    rally: ["M7 30l1-13 7-7h26l14 7 22 3 10 4v6z", "M17 12h11v6H13zM31 12h9l10 6H31z", "M6 10l1-4h12v3z", 73, 7, 21, 7, 33],
    stadium: ["M8 28l1-8 19-1 5-7h16l11 8 20 3 8 4-1 1z", "M35 14h13l7 6H32z", "M3 10l2-3h15v3zM11 10l2 9h3l-1-9z", 74, 9, 21, 9, 32],
    baja: ["M2.4 21.6L2.4 14.1L27.2 14.8L30.5 14.8L35.1 6.6L52.6 7L64.3 15.4L75 14.1L86.6 16.6L94.2 22.2L93.2 26L63.5 29.8L30.5 29.8zM45.4 5.8L55.2 5.8L55.2 3.5L45.4 3.5z", "M36.8 14.8L38.8 9L51.3 9L58.9 14.8z", "M4.9 14.1L15.7 8.5L28.5 4.1L30.5 6.6L17.3 11L9.1 14.1z", 73.4, 9.5, 19.8, 9.5, 0],
    rail: ["M17.3 31L36.8 32.2L66.8 32.2L92.4 31L91.9 28.5L66 23.2L52 22.9L36.8 21zM34.6 11L56.1 11L56.1 9.1L34.6 9.1z", "", "M34.6 9.8L37.1 9.8L37.1 22.2L34.6 22.2zM53.9 9.8L56.2 9.8L67.6 24.1L65.2 24.1zM35.5 11L35.5 13.5L18.9 26L15.7 26zM12.4 27.2L8.2 27.2L5.8 16.6L8.7 16.6z", 79.2, 7.1, 24.7, 10, 0],
    muscle: ["M3.3 34.1L2.4 20.4L12.4 19.8L31.8 14.5L46 14.9L58.5 22.2L84.9 22.9L91.9 24.8L91.9 34.8z", "M22.2 20.4L32.1 16.6L36.8 16.6L36.8 21zM38.8 21L38.8 16.6L46.7 16.6L54.6 21z", "M63.5 22.2L65.2 18.5L77.5 18.5L77.5 22.2z", 73.4, 6.9, 22.2, 7.9, 0],
    hyper: ["M5.8 36L4.9 25.4L22.2 22.2L38.8 18.5L52 19.1L66.8 26.6L75 23.8L83.3 27.2L94 34.8L94 37.5L10.7 37.5z", "M37.1 25.4L41.2 20.8L51.1 20.8L59.4 26z", "M5.8 15.4L5.8 13.5L16.5 14.5L16.5 15.8L13.2 16L18.1 22.9L14 23.5L9.9 16z", 74.7, 6.3, 22.2, 6.9, 0],
    formula: ["M14 34.8L14 29.1L33.8 20L40.4 20L42.4 26.6L58.5 27.2L79.2 29.8L96.5 34.8L96.5 37.2L17.3 37.2zM43.7 27.2L43.7 22.9L47.3 21.6L50.6 22.9L51.3 27.2z", "M47.3 23.2L47.3 25L51.3 25L50.6 23.2z", "M6.6 21.6L7.4 17.9L16.5 20.4L16.5 22.2L14 22.2L15.7 29.8L12.4 29.8L10.7 22.2zM88.2 39.1L88.2 34.8L98.2 37.9L98.2 39.1z", 79.2, 6.7, 20.6, 7.1, 0],
    layerup: ["M14 34.8L14 29.1L33.8 20L40.4 20L42.4 26.6L58.5 27.2L79.2 29.8L96.5 34.8L96.5 37.2L17.3 37.2zM43.7 27.2L43.7 22.9L47.3 21.6L50.6 22.9L51.3 27.2z", "M47.3 23.2L47.3 25L51.3 25L50.6 23.2z", "M6.6 21.6L7.4 17.9L16.5 20.4L16.5 22.2L14 22.2L15.7 29.8L12.4 29.8L10.7 22.2zM88.2 39.1L88.2 34.8L98.2 37.9L98.2 39.1z", 79.2, 6.7, 20.6, 7.1, 0],
    supra: ["M4.4 35.4L4 22.6L16 20.4L30 22.2L54 22.4L73 22.2L86 25.4L93.6 32.6L93.6 37z", "", "M3 22L4.4 11.6L16 10.8L16 13L8.4 13.6L8 21.6zM29 22.2L30.8 16.4L34.5 16.4L36.5 22.2L34.2 22.2L33 18.2L31.8 18.2L31.2 22.2zM54.5 22.4L48.5 16.2L46.6 17L51.8 22.4z", 75.6, 6.6, 22.6, 7, 0],
    jesko: ["M3.6 36L3 24.6L8 24.6L22 21.6L40 18.4L54 19.6L72 27.2L78 23.2L84.6 25.6L95.4 35.2L95.4 37.6L8 37.6z", "M37.6 25L43 20.6L54 21L69 27.6z", "M0.6 10.6L16 13L16 14.8L11.6 14.9L17.6 23L13.2 23.6L7.6 14.4L0.6 13z", 75.4, 6.6, 22, 7.2, 0],
    phantom: ["M16.1 36.2L16.1 26.1L28.8 23.7L43.2 21.3L52.1 21.6L67.4 28.8L75.6 29.5L84.6 34.8L84.6 37.4z", "M39.6 26.1L43.2 22.8L51.6 23.0L58.3 26.6z", "M33.6 25.4L16.2 26.1L10.8 15.6L16.0 14.6z M12.2 32.0L12.2 28.4L18.0 28.4L18.0 32.0z", 69.6, 7.2, 28.8, 8.2, 0],
    fang: ["M15.6 36.2L15.6 19.4L26.4 16.8L38.4 15.3L48.0 15.8L57.6 22.8L63.6 26.4L77.4 28.3L86.4 30.9L91.2 33.8L91.2 37.4z", "M34.8 21.6L38.4 17.5L47.8 17.7L54.2 22.4z", "M9.6 26.6L9.6 9.8L22.8 17.6L22.8 24.2z M61.2 25.4L61.2 18.0L72.0 18.0L72.0 26.6z M18.0 31.4L3.6 37.4L3.6 39.8L18.0 34.4z M61.2 29.0L58.2 29.0L51.6 17.6L53.4 15.8z M67.2 29.0L64.2 29.0L57.6 17.6L59.4 15.8z", 77.4, 5.5, 29.8, 11.2, 0],
    dbug: ["M28.2 29.7L28.8 22.5L36.0 15.9L43.2 12.7L52.8 13.1L59.3 20.6L67.2 22.3L75.6 26.1L77.4 29.7z", "M37.2 19.6L39.6 15.8L44.9 15.1L44.9 19.6z M46.3 19.6L46.3 14.8L52.1 15.1L56.4 19.6z", "M18.0 30.9L18.0 21.9L27.0 21.3L27.0 30.9z M16.8 23.7L16.8 15.3L19.2 15.3L19.2 23.7z M37.2 10.5L37.2 8.6L54.6 8.6L54.6 10.5z M78.6 30.9L82.2 29.7L82.2 23.1L80.4 23.1z", 69.8, 7.9, 32.4, 10.6, 0],
    tcat: ["M20.4 26.1L21.6 20.6L37.2 20.1L40.8 19.6L52.8 22.5L60.0 20.6L68.4 21.3L79.2 27.5L78.0 30.2L58.8 30.9L40.8 30.9z M38.4 9.8L38.4 7.6L56.4 7.9L56.4 10.0z", "", "M62.6 21.3L54.5 9.5L56.4 9.3L64.8 21.3z M37.2 21.3L38.2 9.3L40.1 9.3L39.1 21.3z M38.4 11.1L22.2 21.3L24.6 21.3L38.9 12.9z M18.0 19.6L28.8 16.5L38.4 18.9L38.4 17.2L28.8 14.8L17.4 18.2z M61.2 18.4L70.2 16.0L80.4 19.9L81.0 18.4L70.2 14.3L61.2 16.7z", 70.2, 9.6, 29.4, 10.1, 0],
    mdog: ["M20.8 23.5L20.8 15.5L39.5 15.3L42.6 7.6L54.9 8.1L59.4 14.8L76.6 16.3L76.6 23.8z", "M42.6 14.0L43.5 9.5L53.5 9.5L56.2 14.0z", "M37.3 15.1L37.3 3.4L39.5 3.4L39.5 15.1z M62.8 15.1L62.8 11.4L70.2 11.9L70.2 15.5z M77.1 24.6L77.1 16.1L79.7 16.1L79.7 24.6z", 68.6, 12.3, 30.4, 12.3, 0],
    gghost: ["M24.0 33.9L24.0 23.2L26.4 22.5L32.9 15.3L53.5 15.8L61.2 23.2L78.0 26.3L78.0 35.5L30.0 35.5z", "M31.2 22.3L34.8 17.2L42.7 17.2L42.7 22.3z M44.4 22.3L44.4 17.2L53.0 17.2L57.8 22.3z", "M18.7 23.7L18.7 9.3L30.0 12.2L29.4 15.3L25.8 23.7z M76.8 26.8L76.8 22.7L80.4 22.7L80.4 26.8z", 69.1, 7.7, 31.2, 7.7, 0],
    dhop: ["M25.7 30.9L26.4 23.7L33.6 21.9L38.4 24.9L55.8 24.2L64.8 21.1L72.0 21.5L78.6 28.5L78.0 31.4L56.4 33.3L43.2 33.3z", "", "M58.1 23.7L54.7 17.2L55.7 17.0L59.5 23.5z M38.6 24.9L38.6 13.9L40.1 13.9L40.1 24.9z M39.4 15.3L30.0 22.5L31.8 22.7L39.6 17.0z M16.8 29.7L15.0 19.1L16.8 19.1L18.6 29.1z M19.8 30.3L19.8 21.3L25.8 21.3L25.8 30.3z M78.0 31.5L83.5 28.7L83.3 26.3L82.1 26.6L81.8 28.3L78.0 30.2z", 69.6, 8.4, 32.4, 11.0, 0],
    falcon: ["M19.2 27.3L19.2 18.9L29.8 15.8L38.4 10.5L55.9 11.0L67.2 17.2L75.6 19.9L80.6 23.9L80.4 28.5L58.8 31.9L39.6 31.9z", "M45.1 17.9L45.6 12.9L55.2 12.9L60.7 17.9z M33.6 17.7L37.2 13.1L43.7 13.1L43.7 17.7z", "M15.6 20.1L15.6 11.7L22.8 14.1L22.8 18.9z M42.0 10.7L51.1 10.7L51.1 8.3L45.6 8.6z M77.5 23.0L77.5 19.1L80.6 19.1L80.6 23.0z", 69.8, 10.6, 29.8, 10.6, 0],
    safari911: ["M16 27L16 17L28 15L42 10L54 10.5L66 17.5L84 21L86 27L58 30L35 30z", "M39 16L43 12L53 12.2L61 17z", "M36 9.5L56 9.5L56 7.5L36 7.5z M41 7.5L51 7.5L51 5.5L41 5.5z M15 17L24 14L24 17z", 71, 10.2, 29, 10.4, 0],
    g63: ["M8 26L8 16L36 16L38 6L64 6L68 15L86 16L86 26L56 28L36 28z", "M40 14L41 8L51 8L51 14z M53 14L53 8L63 8L65 14z", "M37 6L65 6L65 4L37 4z M12 16L22 9L36 9L36 16z M85 24L89 24L89 15L86 15z", 74, 10, 22, 10, 0],
    broncor: ["M12 26L14 16L36 16L40 7L64 7L68 15L86 16L86 26L56 28L36 28z", "M42 15L44 9L62 9L65 15z", "M60 7L67 7L67 4.5L60 4.5z M18 16L28 9L38 9L38 16z M22 15A5 5 0 1 0 32 15A5 5 0 1 0 22 15z", 73, 10.6, 26, 10.8, 0],
    rubicon: ["M14 26L14 16L62 16L64 7L69 7L70 15L86 16L86 26L56 28L36 28z", "M22 16L22 7L64 7L64 9L24 9L24 16z", "M8 14L14 14L14 25L8 25z M42 16L42 8L45 8L45 16z", 73, 11, 26, 11, 0],
    viper: ["M12 29L12 19L24 18L36 12L52 12L64 18L88 23L90 29L60 31L34 31z", "M35 18L38 13.5L51 13.5L60 18z", "M10 12L24 12L24 14L10 14z M16 14L19 14L19 19L16 19z", 74, 8.2, 26, 8.8, 0],
    hellcat: ["M11 28L11 17L24 16L36 10L56 10L66 16L88 18L89 28L58 30L34 30z", "M36 16L39 11.5L55 11.5L63 16z", "M69 12L80 12L80 16L69 16z M10 11L24 11L24 13L10 13z", 74, 8.8, 25, 9.2, 0],
    ridge: ["M19.2 27.1L19.2 15.9L21.6 5.7L57.4 6.2L61.0 15.8L79.2 16.7L79.2 27.5L49.2 28.7z", "M49.4 14.3L49.4 8.1L57.4 8.1L57.4 14.3z M37.2 14.3L37.2 8.1L47.8 8.1L47.8 14.3z M22.8 14.3L22.8 8.1L35.5 8.1L35.5 14.3z", "M23.4 4.6L23.4 3.7L55.2 3.7L55.2 4.6z M37.8 3.8L37.8 1.1L48.0 1.1L48.0 3.8z M13.8 24.9L13.8 9.1L18.6 9.1L18.6 24.9z M79.8 27.5L79.8 24.4L83.5 24.4L83.5 27.5z M59.8 15.3L61.2 15.3L58.8 3.3L57.1 3.3z", 69.1, 11.8, 30.0, 11.8, 0],
    outlaw: ["M19.2 24.2L19.2 14.1L22.8 14.6L37.8 9.1L47.8 9.5L56.4 16.3L69.6 15.5L82.6 17.9L82.6 26.1L56.4 28.7L43.2 28.5z", "M43.2 15.1L43.4 11.0L49.7 11.0L54.2 15.1z M34.1 14.8L37.4 11.2L41.8 11.2L41.8 14.8z", "M60.6 15.9L66.0 12.4L72.2 12.4L72.2 15.9z M80.4 27.3L85.8 26.1L86.2 18.4L84.7 18.4L84.5 24.7L80.4 25.6z", 69.4, 11.0, 30.0, 11.8, 0],
    rboss: ["M18.5 30.2L18.5 17.2L28.1 17.0L31.2 7.4L56.6 7.9L61.7 17.0L81.1 18.7L81.1 29.0z", "M31.7 15.8L33.8 9.8L43.7 9.8L43.7 15.8z M46.1 15.8L46.1 9.8L55.7 10.0L58.3 15.8z", "M31.2 6.2L31.2 2.6L59.3 2.6L59.3 6.2z M11.3 26.6L11.3 11.0L17.8 11.0L17.8 26.6z M80.4 29.6L80.4 25.4L85.8 20.0L87.0 20.6L85.8 29.6z", 70.8, 11, 28.8, 11, 0],
    chiron: ["M4.4 36L3.8 23.6L17 22.4L34 17.6L53 18.2L72 25.4L86 27.6L94.6 34.4L94.6 37.6L10 37.6z", "M35.5 23.6L40.5 19.6L53 20L65.5 25.4z", "M5.4 17.8L16.5 18.6L16.5 20.4L12.8 20.4L14.5 23.8L11.2 23.8L9.6 20.4L5.4 19.8z", 75.2, 6.6, 22, 7.2, 0],
    apollo: ["M4 36L3.5 24.4L16 21.8L37 18.2L52 18.8L70 26.2L84 26.8L96 34.6L96 37.6L9 37.6z", "M36 24.4L41 20L52 20.4L66 26.2z", "M1.2 11.4L16.5 13.4L16.5 15.2L11.8 15.4L17.4 23.4L13.2 23.8L7.6 15L1.2 13.8z M18 22.2L22 15.6L35 18.2L35 20.4z", 76, 6.6, 21.4, 7.2, 0],
    spyker: ["M4.4 36L4 23.8L18 22L36 18L54 18.6L72 25.2L86 27.2L94.4 34.2L94.4 37.4L10 37.4z", "M35.6 23.8L40.8 19.8L53.6 20.2L66 25.2z", "M28 29.8L36 29.8L36 32.4L28 32.4z", 75, 6.6, 22, 7.1, 0],
    p918: ["M4.4 35.8L4 23.8L18 21.8L34 22.8L56 23L73 24.4L86 26.8L94.6 34.2L94.6 37.4L10 37.4z", "", "M28 22.6L32 16.4L39 17L42 22.6z M54 23L48 16.4L46 17.4L51.4 23z M5 18.2L16 19L16 20.8L12 20.8L14 24L10.8 24L9 20.8L5 20z", 75.4, 6.6, 22, 7.2, 0],
    tuatara: ["M3.5 36L3 24.4L16 21.8L36 18.4L53 19L72 25.8L86 27.6L96 34.8L96 37.6L9 37.6z", "M35 24.2L40 20L52 20.4L67 25.8z", "M12 22.8L15 15L26 17.8L25 22.4z", 76.2, 6.6, 21.4, 7.2, 0],
    daytona: ["M4 35.8L3.6 24L18 22L34 22.8L56 23L74 24.4L87 26.8L95 34.4L95 37.4L10 37.4z", "", "M27 22.6L32 16.8L40 17.4L43 22.6z M55 23L49 16.6L47 17.6L52 23z", 75.6, 6.6, 21.8, 7.2, 0],
    thunder: ["M4.2 35.6L3.6 22.6L16 21.2L30 15.6L49 15.8L62 22.8L84 24.4L93 27.2L93 36.2z", "M28 21.6L33 17.4L48 17.6L58 22.6z", "M3.2 22.2L3.2 18.4L13 21.2z", 74.6, 6.8, 22.6, 7.2, 0],
    gt3rs: ["M4.4 36L4 23.6L18 22L34 16.2L50 16.4L64 23.4L85 25.8L94 34L94 37.4L10 37.4z", "M31 22.4L36 17.8L49 18L59 23.2z", "M2 10.6L17 12.6L17 14.6L12 14.8L17.4 22.8L13.2 23.4L7.8 14.2L2 13z", 74.8, 6.6, 22, 7.2, 0],
    volt: ["M4.1 36L1.6 28.5L18.9 22.2L38.8 20L52.6 20.5L66.8 26L75 23.2L84.9 26.6L94.8 33.5L94.8 37.5L10.7 37.5z", "M22.2 23.2L38.8 21L52 21.4L65.2 26.6L37.1 26z", "M20.6 22.9L4.9 16.6L-0 16.6L7.4 26z", 75, 6.5, 20.6, 6.5, 0],
    night: ["M2.6 36L2.6 25.4L10 22.4L24 20.6L38 17.6L48 18L62 25.6L74 22.6L84 25.2L97 34.6L97 37.6L6 37.6z", "M36 23.4L42 19.6L49 20.2L60 25.8L38 25.8z", "M0 10.4L15 12.4L15 14.6L10.6 14.7L13.6 22.4L9.4 23L5.4 14.4L0 13.4zM17 21.6L20 14.6L34 17.8L34 20z", 76.4, 6.4, 20.4, 7, 0],
    slide: ["M4.9 35.4L4.1 22.2L15.7 21.6L28 15.4L43.7 15L56.9 23.2L86.6 24.8L91.6 27.2L92.4 36.6z", "M23.1 21.6L29.7 17L36.3 16.8L36.3 22.2zM38.4 22.2L38.4 16.8L43.7 16.9L52.9 22.8z", "M1.6 16L2.4 12.3L14 14.8L14 16.2L10.7 16.2L14 22.2L9.9 22.2L6.6 16.2z", 73.7, 6.3, 22.2, 6.5, 0],
    burnout: ["M3.3 34.8L2.4 22.2L14 21.6L30.5 16.6L45.4 16.6L56.9 22.9L86.6 23.2L92.4 24.8L92.4 35.4z", "M25.6 21L31.3 18.2L37.9 18.1L37.9 21.6zM40.1 21.6L40.1 18.1L45 18.2L53.3 22z", "M63.5 23.5L63.5 19.8L66 15.4L76.7 14.8L77.5 23.5z", 74.2, 6.5, 23.1, 8.4, 0],
    hauler: ["M5.8 31.6L5.8 24.8L33.8 24.8L34.6 16L38.8 14.5L48.6 14.5L58.5 22.2L83.3 22.9L91.6 26.6L91.6 36.6L35.5 36.6z", "M37.9 22.2L39.6 16.6L47.8 16.6L54.4 22.2z", "M14 24.8L14.8 17.9L27.2 17.9L28 24.8z", 74.2, 6.5, 20.6, 8.6, 0],
    wagon: ["M4.1 36L2.4 23.5L8.2 16L45.4 15.4L57.7 23.2L84.9 24.8L92.4 27.9L92.4 37z", "M8.2 22.9L12.4 17.5L23.9 17.2L23.9 22.9zM25.9 22.9L25.9 17.2L35.8 17.2L35.8 22.9zM37.8 22.9L37.8 17.2L45 17.4L53.6 22.9z", "M14.8 14.5L14 11L38.8 10.8L46.2 14.5z", 74.2, 6.3, 21.4, 6.5, 0],
    slayer: ["M4.1 36.6L3.3 22.9L20.6 21.6L32.1 16.6L45.4 16.2L58.5 23.5L73.4 22.2L86.6 25.4L94 31L95.7 37.9z", "M26.4 21.6L33 18.2L37.9 18.1L37.9 22.2zM40.1 22.2L40.1 18.1L45.4 18.2L54.4 22.9z", "M-2.5 12.3L-1.7 6.6L12.4 9.8L12.4 12.3L9.1 12.3L14 22.2L9.1 22.2L3.3 12.3z", 74.2, 6.7, 21.4, 7.3, 0],
    roadster: ["M10.7 36L9.9 25.4L27.2 24.1L32.1 25.4L54.4 25.4L71.8 24.8L81.7 26.6L87.4 30.4L87.4 37z", "", "M7.4 16L7.4 12.9L18.1 14.8L18.1 16.2L14.8 16.2L17.3 26L14 26L11.5 16.2zM28.8 25.4L30.5 18.5L34.6 18.5L37.1 25.4L34.6 25.4L33 20.4L31.8 20.4L31.3 25.4zM56.1 26L50.3 20.4L48.6 21L53.6 26z", 70.9, 6.1, 24.7, 6.3, 0],
    bigrig: ["M4.1 33.5L4.1 28.5L31.3 27.9L32.1 5.4L37.1 3.5L48.6 4.8L56.1 6.6L59.4 16L84.9 17.9L90.7 21L91.6 36L33.8 36z", "M44.5 15.4L44.5 7.9L53.6 8.2L56.9 15.4z", "M26.4 28.5L26.4 1L30.2 1L30.2 28.5z", 75, 7.6, 20.6, 9.7, 0],
    ratrod: ["M7.4 32.2L7.4 25.4L29.7 24.8L30.5 16.6L33.8 15.4L44.5 15.4L46.2 24.1L52 24.8L52 33.5zM79.2 34.1L79.2 22.9L83.3 22.9L84.1 34.1zM50.3 34.8L83.3 34.8L83.3 32.2L50.3 32.2z", "M33 22.2L33.8 17.5L42.9 17.5L43.7 22.2z", "M55.2 32.2L56.1 22.2L60.2 16.6L70.1 16.6L73.4 22.2L75 32.2z", 79.2, 6.9, 22.2, 9.2, 0],
    midnight: ["M4 35.4L3.6 21.8L17 21.4L29 14.6L48.4 14.4L60.6 22.4L86 23.8L92.4 27L93.2 36.6z", "M23.6 21L30.4 16.4L36.8 16.2L36.8 21.6zM39 21.6L39 16.2L47.6 16.2L56.6 22z", "M2.2 11.6L14.6 13.8L14.6 15.6L11.4 15.4L15 22.2L10.8 22.2L7 15L2.2 14z", 74, 6.6, 22.2, 6.8, 0],
    viking: ["M3.6 36L3 24.6L8 24.6L22 21.6L40 18.4L54 19.6L72 27.2L78 23.2L84.6 25.6L95.4 35.2L95.4 37.6L8 37.6z", "M37.6 25L43 20.6L54 21L69 27.6z", "M0.6 10.6L16 13L16 14.8L11.6 14.9L17.6 23L13.2 23.6L7.6 14.4L0.6 13z", 75.4, 6.6, 22, 7.2, 0],
    turbo: ["M4.4 35.4L4 22.6L16 20.4L31 15.2L42 15.4L55 22.4L73 22.2L86 25.4L93.6 32.6L93.6 37z", "M33.4 21.4L37 17L44 17.2L53.6 22z", "M3 22L4.4 11.6L16 10.8L16 13L8.4 13.6L8 21.6z", 75.6, 6.6, 22.6, 7, 0],
    copper: ["M2 35.6L1.6 21.4L13 20.4L32 13.8L46 13.8L56 21.4L70 21.6L70 18.8L78 18.8L79 22L95.8 23.6L96 36.4z", "M31 20.6L38 16L45 16L53 21z", "", 78, 7, 21.6, 7.8, 0],
    wedge: ["M3.4 36L2.6 25.4L16 24.4L38 18.4L51 18.6L74 26.8L95.6 32.8L96 37.2L8 37.2z", "M36 24.6L40 20.4L50 20.6L64 26.4z", "M3.2 15.8L4 12.6L15.4 14L15.4 15.8L12 16L16 24.4L11.8 24.4L8.2 16z", 76, 6.2, 22, 7.1, 0],
  };
  let clip = 0;
  return (id, own) => { const [b, w, g, fx, fr, rx, rr, y] = D[id] || D.sct, wh = (x, r, cy = y || 41 - r) => `<circle cx="${x}" cy="${cy}" r="${r + 1.6}" fill="#101215"/><circle cx="${x}" cy="${cy}" r="${r}" fill="currentColor"/><circle cx="${x}" cy="${cy}" r="${r*0.52}" fill="#101215"/>`;
    if (own && D[id] && typeof CarKit !== "undefined") {      // own: { color, look } = the picture wears the real paint: paint job, main color and stripes
      const S = 3, wx = carById(id).wx, k = (fx - rx)/(wx[0] - wx[1]), n = "cp" + ++clip, img = CarKit.sidePaint(id, own.color, own.look, 99*S, 47*S, (fx + 1)*S, ((y ? y + fr : 41) + 4)*S, k*S);
      return `<svg class="own" viewBox="-1 -3 99 47" style="color:#c9ced6" fill="currentColor" aria-hidden="true"><clipPath id="${n}"><path d="${g}"/><path d="${b}"/></clipPath><image href="${img}" x="-1" y="-3" width="99" height="47" preserveAspectRatio="none" clip-path="url(#${n})"/><path d="${g}${b}" fill="#fff" fill-opacity=".13" stroke="#fff" stroke-opacity=".5" stroke-width=".9" stroke-linejoin="round"/><path d="${w}" fill="#101215"/>${wh(fx, fr)}${wh(rx, rr)}</svg>`;
    }
    return `<svg viewBox="-1 -3 99 47" fill="currentColor" aria-hidden="true"><path d="${g}"/><path d="${b}"/><path d="${w}" fill="#101215"/>${wh(fx, fr)}${wh(rx, rr)}</svg>`; };
})();
const trackSvg = (() => {
  const cache = new Map();
  return def => {
    if (cache.has(def.id)) return cache.get(def.id);
    const P = def.ctrl, n = P.length, xs = P.map(p => p[0]), ys = P.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), k = 100/Math.max(Math.max(...xs) - x0, (Math.max(...ys) - y0)*1.25), f = (x, y) => ((x - x0)*k).toFixed(1) + " " + ((y - y0)*k).toFixed(1);
    let d = "M" + f(...P[0]); for (let i = 0; i < n; i++) { const a = P[(i-1+n)%n], b = P[i], c = P[(i+1)%n], e = P[(i+2)%n]; d += "C" + f(b[0] + (c[0]-a[0])/6, b[1] + (c[1]-a[1])/6) + " " + f(c[0] - (e[0]-b[0])/6, c[1] - (e[1]-b[1])/6) + " " + f(...c); }
    const svg = `<svg viewBox="-4 -4 ${((Math.max(...xs) - x0)*k + 8).toFixed(0)} ${((Math.max(...ys) - y0)*k + 8).toFixed(0)}" aria-hidden="true"><path d="${d}z"/></svg>`;
    cache.set(def.id, svg); return svg;
  };
})();

// ---------- car, color, track ----------
const sw = $("swatches");
const COLOR_NAMES = ["Red", "Blue", "Yellow", "Green", "Purple", "Pink", "Orange", "White", "Black", "Electric Cyan", "Acid Lime", "Crimson", "24K Gold", "Platinum", "Midnight Navy", "Emerald", "Rose Gold", "Mint Ice"];
me.color = lsGet("rc_color") || COLORS[(Math.random()*FIRST_COLORS)|0];
if (!COLORS.includes(me.color)) me.color = COLORS[0];
function recolorMine() { if (myMesh) { myMesh.dispose(); myMesh = null; } if (ghostMesh) { ghostMesh.dispose(); ghostMesh = null; } }
me.car = lsGet("rc_car") || "sct"; if (!CARS.some(c => c.id === me.car)) me.car = "sct";
applyCarPhysics();
const FULL = () => ({ parts: Object.fromEntries(PARTS.map(p => [p.id, PART_MAX])), gear: 0.75, tire: "dirt", springs: "tall" });      // a full bar = the best car with the best parts
function carStats(id) {                                                 // 0..1 compared with the other cars, from the real physics numbers
  const P = c => ({ ...TIRE_BASE, ...c.phys }), get = { Speed: p => p.vMax/(p.zip || 1), Grip: p => (p.mu + p.muOff*0.35)/(1 + ((p.zip || 1) - 1)*0.5), Handling: p => (p.mu/(1 + ((p.zip || 1) - 1)*0.5) + (p.rearSteer || 0)*0.1)/(p.I*Math.sqrt(p.h)) };
  const own = typeof Career !== "undefined" && Career.quick(id) !== "basic" && Career.mine(id), mine = P(carById(id)), out = {}, gnd = typeof Career !== "undefined" && typeof WX !== "undefined" ? Career.ground(TRACK.id, WX) : null; if (own) Career.tune(mine, { ...own, parts: Career.worn(own) }, gnd, id); else if (gnd) Career.stock(mine, id, gnd);      // with the parts that are on
  for (const k in get) { const all = CARS.map(c => get[k](P(c))), lo = Math.min(...all), hi = typeof Career === "undefined" ? Math.max(...all) : Math.max(...CARS.map(c => get[k](Career.tune(P(c), FULL(), null)))); out[k] = Math.max(0.05, Math.min(1, 0.3 + 0.7*(hi > lo ? (get[k](mine) - lo)/(hi - lo) : 0.5))); }
  return out;
}
$("cStats").innerHTML = ["Speed", "Grip", "Handling"].map(k => `<div><dt>${k}</dt><dd><i></i></dd></div>`).join("");
CARS.forEach(c => {
  const b = document.createElement("button"); b.type = "button"; b.className = "car"; b.dataset.id = c.id; b.title = c.name; b.setAttribute("aria-label", c.name); b.innerHTML = CAR_SVG(c.id);
  b.onclick = () => { me.car = c.id; lsSet("rc_car", c.id); if (typeof Career !== "undefined" && Career.has(c.id)) { Career.s.car = c.id; Career.save(); } applyCarPhysics(); recolorMine(); renderCarPicker(); };
  $("carPick").appendChild(b);
});
// which parts are on: Basic, one of the three setups, or your own mix from the garage
const CRAWLERS = ["rboss", "rubicon", "broncor"], carGroup = id => CRAWLERS.includes(id) ? "crawl" : (typeof SHOP !== "undefined" && SHOP[id] && SHOP[id].cls) || "dirt";      // the group a car is listed under
const PART_PICKS = { basic: "Basic", drift: "Drift", dirt: "Dirt", street: "Street", drag: "Drag", mine: "My mix" };
function renderParts(msg) {
  if (typeof Career === "undefined") return; const id = me.car, has = Career.has(id), now = Career.quick(id), box = $("mParts"), f = box.contains(document.activeElement) && document.activeElement.dataset.p;
  box.innerHTML = "<b>Parts</b>" + Object.keys(PART_PICKS).filter(k => k === "mine" ? has && Career.kindOf(id) === "mine" : has || k === "basic").map(k => `<button type="button" data-p="${k}" class="${k === now ? "on" : ""}" aria-pressed="${k === now}">${PART_PICKS[k]}</button>`).join("");
  box.parentElement.classList.toggle("say", !!msg); $("mPartsNote").textContent = msg || (!has ? "Buy this car in Career to change its parts." : now === "basic" ? "The parts every car starts with." : "These parts work in every race, online too.");
  if (f) { const b = box.querySelector(`[data-p="${f}"]`); if (b) b.focus({ preventScroll: true }); }
}
$("mParts").onclick = e => {
  const k = e.target.dataset.p, id = me.car; if (!k) return;
  if (SETUPS[k]) { const t = SETUPS[k].tire, need = Career.setUpNeeds(id, k); if (need) return renderParts("You need " + (need === "tires" ? TIRE_TYPES[t].name.toLowerCase() : "tall springs") + ". " + money(need === "tires" ? tirePrice(id, t) : springPrice(id)) + " in the Garage."); Career.setUp(id, k); } else Career.setQuick(k === "mine", id);
  applyCarPhysics(); recolorMine(); renderCarPicker();
};
// the first cars are free for everyone; the cooler ones (tier 2 and 3, or buy: 1) show up here once they are bought in the career
const carOpen = c => !(c.tier > 1 || c.buy) || (typeof Career !== "undefined" && Career.has(c.id));
function renderCrawlers() {      // the two rock crawlers always show in the car menu, also before you own them
  const box = $("crawlPick"); if (!box || typeof Career === "undefined" || typeof SHOP === "undefined") return;
  box.innerHTML = CRAWLERS.map(id => { const own = Career.has(id), m = own && Career.mine(id), on = me.car === id; return `<button type="button" class="cwc${on ? " on" : ""}" data-id="${id}" aria-pressed="${on}" ${own ? `style="--mine:${seeColor(m.color)}"` : ""}>${CAR_SVG(id, own ? { color: m.color, look: m.look } : null)}<span><b>${esc(carById(id).name)}</b><small>${on ? "Driving" : own ? "Yours" : id === "rboss" ? "Borrow it free on rock tracks" : "See it in the Garage"}</small></span></button>`; }).join("");
}
function renderCarPicker() {
  if (typeof Career !== "undefined" && !Career.ev && !Crawl.loan && !carOpen(carById(me.car))) { me.car = "sct"; applyCarPhysics(); recolorMine(); }
  if (typeof Career !== "undefined" && !Career.ev && Career.has(me.car)) {
    const m = Career.mine(me.car), nextLook = { ...m.look };
    if (JSON.stringify(me.look || null) !== JSON.stringify(nextLook) || me.color !== m.color) { me.look = nextLook; me.color = m.color; recolorMine(); }      // a car you own always wears its garage colors
  } else if (typeof Career !== "undefined" && !Career.ev && me.look) { me.look = null; recolorMine(); }
  let shown = 0; CARS.forEach((c, i) => { const b = $("carPick").children[i], o = carOpen(c) && !CRAWLERS.includes(c.id); b.hidden = !o; if (o) shown++; }); renderCrawlers(); $("carPick").style.setProperty("--n", shown > 6 ? Math.min(10, Math.ceil(shown/Math.ceil(shown/10))) : 6);
  const c = carById(me.car), st = carStats(me.car);
  for (const b of $("carPick").children) { const on = b.dataset.id === me.car; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); const w = on ? me.color + JSON.stringify(me.look || 0) : ""; if ((b.dataset.w || "") !== w) { b.dataset.w = w; b.innerHTML = CAR_SVG(b.dataset.id, on && { color: me.color, look: me.look }); } }
  renderParts(); $("carPick").style.setProperty("--mine", c.fixedColor ? "#19d3f3" : seeColor(me.color));
  $("swatches").hidden = !!c.fixedColor; [...$("swatches").children].forEach((b, i) => { b.classList.toggle("on", COLORS[i] === me.color); b.setAttribute("aria-pressed", COLORS[i] === me.color); });
  $("cName").textContent = c.name; const bad = typeof Career !== "undefined" && typeof WX !== "undefined" ? Career.fits(me.car, Career.ground(TRACK.id, WX), Career.quick(me.car) === "basic").say : ""; $("cDesc").textContent = bad || c.desc; $("cDesc").classList.toggle("bad", !!bad);
  [...$("cStats").querySelectorAll("i")].forEach((e, i) => e.style.transform = "scaleX(" + Object.values(st)[i].toFixed(2) + ")");
  renderQuickBar(); if ($("cpShow")) carView();
}
function renderQuickBar() {
  const box = $("mQuick"); if (!box || typeof Career === "undefined") return;
  const id = me.car, own = Career.has(id) ? Career.mine(id) : null;
  const r = Career.stats(id).rating;
  let info = `<span>Rating <b>${r}</b></span>`;
  if (own) {
    const lvSum = PARTS.reduce((a, p) => a + (own.parts[p.id] || 0), 0), lvMax = PARTS.length * PART_MAX;
    const tName = TIRE_TYPES[own.tire]?.name || "Dirt pins";
    const pName = CRATE_PAINT[own.look?.paint] ? CRATE_PAINT[own.look.paint].name : own.look?.paint && REWARDS[own.look.paint] ? REWARDS[own.look.paint].paint : "Stock paint";
    const kName = own.look?.kit && REWARDS[own.look.kit] ? REWARDS[own.look.kit].kit : "Stock kit";
    info += `<span>Parts <b>${lvSum >= lvMax ? "MAX" : lvSum + "/" + lvMax}</b></span><span>Tires <b>${esc(tName)}</b></span><span>Paint <b>${esc(pName)}</b></span><span>Kit <b>${esc(kName)}</b></span>`;
  } else {
    info += `<span>Not owned yet · ${SHOP[id]?.crate ? `Only by luck in the <b>${CRATES[SHOP[id].crate].name}</b>` : `<b>${money(SHOP[id]?.price || 0)}</b> in Garage`}</span>`;
  }
  const go = opts => () => { if (typeof Prize3 !== "undefined") Prize3.hide($("cpShow")); if (typeof openGarage === "function") openGarage(id, () => { show("menu", true); recolorMine(); applyCarPhysics(); renderCarPicker(); }, opts); };
  box.innerHTML = `<div class="mq-info">${info}</div><div class="mq-btns">
    <button type="button" data-q="parts"><b>Parts</b><small>Motor, Battery, Gears &amp; more</small></button>
    <button type="button" data-q="tires"><b>Tires</b><small>Drag Slicks, Drift, Rain &amp; Snow</small></button>
    <button type="button" data-q="paint"><b>Paint</b><small>Boss paint jobs &amp; colors</small></button>
    <button type="button" data-q="kit"><b>Kit &amp; Looks</b><small>Body kits, Wheels, Wing &amp; Plate</small></button>
  </div>`;
  const map = { parts: { tab: "parts" }, tires: { tab: "parts", part: "tires" }, paint: { tab: "looks", look: "paint" }, kit: { tab: "looks", look: "kit" } };
  for (const b of box.querySelectorAll("[data-q]")) b.onclick = go(map[b.dataset.q]);
  if ($("dockCar")) $("dockCar").textContent = carById(id).name;
  if ($("dockCarSub")) $("dockCarSub").textContent = Career.fits(id, Career.ground(TRACK.id, typeof WX !== "undefined" ? WX : "clear"), Career.quick(id) === "basic").say || "Rating " + r + (own && TIRE_TYPES[own.tire] ? " · " + TIRE_TYPES[own.tire].name : "");
}
PANELS.push("carPanel", "trackPanel", "wxPanel");
// on a phone held upright the list covers the car, so the car you pick is shown in 3D on top of the list
function carView() { if (typeof Prize3 === "undefined") return; const cv = $("cpShow"); if ($("carPanel").classList.contains("show") && getComputedStyle(cv).display !== "none") { Prize3.show(cv, me.car); const row = $("carPick"), on = row.querySelector(".on"); if (on && row.scrollWidth > row.clientWidth) row.scrollLeft = on.offsetLeft - row.offsetLeft - (row.clientWidth - on.offsetWidth)/2; } else Prize3.hide(cv); }
let carViewT = 0;
addEventListener("resize", () => { clearTimeout(carViewT); carViewT = setTimeout(carView, 60); }); addEventListener("load", () => { if (typeof Prize3 !== "undefined" && $("cpShow")) Prize3.hand($("cpShow")); });
if ($("bPickCar")) $("bPickCar").onclick = () => { show("carPanel", true); carView(); };
if ($("bPickTrack")) $("bPickTrack").onclick = () => show("trackPanel", true);
if ($("bPickWx")) $("bPickWx").onclick = () => { renderLapPickers(); show("wxPanel", true); };
if ($("bDockCust")) $("bDockCust").onclick = () => { if (typeof openGarage === "function") openGarage(me.car, () => { show("menu", true); recolorMine(); applyCarPhysics(); renderCarPicker(); }, { tab: "parts" }); };
if ($("bCarClose")) $("bCarClose").onclick = () => { if (typeof Prize3 !== "undefined") Prize3.hide($("cpShow")); show("carPanel", false); };
if ($("bTrackClose")) $("bTrackClose").onclick = () => show("trackPanel", false);
if ($("bWxClose")) $("bWxClose").onclick = () => show("wxPanel", false);
$("wxPanel")?.addEventListener("click", e => { if (e.target.closest(".wxPick button")) setTimeout(() => { updateDockWx(); show("wxPanel", false); }, 40); });
function updateDockWx() {
  const names = { clear: ["Clear", "Summer · Dry"], rain: ["Rain", "Wet grip"], snow: ["Snow", "Winter · Slippery"], night: ["Night", "Under floodlights"] };
  const cur = names[typeof WX !== "undefined" ? WX : "clear"] || names.clear;
  if ($("dockWx")) $("dockWx").textContent = cur[0];
  if ($("dockWxSub")) $("dockWxSub").textContent = cur[1];
}
COLORS.forEach((c, i) => {
  const d = document.createElement("button"); d.type = "button"; d.className = "sw" + (c === me.color ? " on" : ""); d.style.background = c; d.title = COLOR_NAMES[i] || "Color"; d.setAttribute("aria-label", COLOR_NAMES[i] || "Color");
  d.setAttribute("aria-pressed", c === me.color);
  d.onclick = () => { if (carById(me.car).fixedColor) return; me.color = c; lsSet("rc_color", c); if (typeof Career !== "undefined" && !Career.ev && Career.has(me.car)) { Career.mine(me.car).color = c; Career.save(); } [...sw.children].forEach(x => { x.classList.toggle("on", x === d); x.setAttribute("aria-pressed", x === d); }); recolorMine(); renderCarPicker(); };
  sw.appendChild(d);
});
renderCarPicker();
const trackKind = t => t.kind === "crawl" ? "Rock crawl" : t.kind === "drag" ? "Drag race" : t.kind === "drift" ? "Drift" : t.theme === "snow" ? "Snow race" : THEMES[t.theme].paved ? "Street race" : "Dirt race";      // what it says under each track name
const LAP_OPTS = [1, 2, 3, 5, 7, 10];
function activeLaps() { return Crawl.on ? (!isPublic && roomLaps > 0 ? Math.min(roomLaps, 3) : 1) : !isPublic && roomLaps > 0 ? roomLaps : TRACK.kind === "drag" || Crawl.on ? 1 : THEMES[TRACK.theme].paved && !TRACK.kind ? 5 : 3; }
function pickLaps(n) {
  if (channel && !solo && (!isHost() || isPublic)) return;
  roomLaps = LAP_OPTS.includes(n) ? n : 3;
  renderLapPickers(); updateLobby();
  if (channel && !solo) hello(false);
}
function renderLapPickers() {
  const canPick = !channel || solo || (isHost() && !isPublic), cur = activeLaps();
  for (const id of ["lLapPick", "lbLapPick", "mLapPick"]) {
    const box = $(id); if (!box) continue;
    if (box.children.length !== LAP_OPTS.length) {
      box.innerHTML = "";
      for (const n of LAP_OPTS) {
        const b = document.createElement("button"); b.type = "button"; b.className = "lapb"; b.textContent = n + (n === 1 ? " lap" : " laps");
        b.onclick = () => pickLaps(n); box.appendChild(b);
      }
    }
    LAP_OPTS.forEach((n, i) => { const b = box.children[i], on = n === cur; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); b.disabled = !canPick && !on; });
  }
  if ($("lLapNote")) $("lLapNote").textContent = canPick ? "Laps" : "Laps (the host picks)";
  if ($("lbLapNote")) $("lbLapNote").textContent = canPick ? "Laps" : "Laps (the host picks)";
}
let lbTab = "room", lbTrackCat = "all", lbCarCat = "all";
const TRACK_GROUPS = [["crawl", "Rock crawl", "Climb over rocks, logs and tires"], ["dirt", "Dirt", "Jumps, mud and sand"], ["street", "Street", "Fast paved tracks"], ["drift", "Drift", "Slide for points"], ["drag", "Drag", "Straight line, full speed"]];
const trackCat = t => t.kind === "crawl" ? "crawl" : t.kind === "drag" ? "drag" : t.kind === "drift" ? "drift" : THEMES[t.theme].paved ? "street" : "dirt";
function setLbTab(tab) {
  lbTab = isPublic || tab === "car" ? "car" : "room";
  if ($("lbPaneRoom")) $("lbPaneRoom").hidden = lbTab !== "room";
  if ($("lbPaneCar")) $("lbPaneCar").hidden = lbTab !== "car";
  document.querySelectorAll(".lb-tab").forEach(b => {
    b.hidden = isPublic && b.dataset.lbtab === "room";
    const on = b.dataset.lbtab === lbTab; b.classList.toggle("on", on); b.setAttribute("aria-selected", on ? "true" : "false");
  });
  if (lbTab === "car") renderLobbyCarPanel(); else { if (typeof Prize3 !== "undefined" && $("lbCar3")) Prize3.hide($("lbCar3")); renderTrackPickers(); renderLapPickers(); }
}
let popFocusFrom = null;
function savePopFocus() { if (!popFocusFrom && document.activeElement && document.activeElement !== document.body) popFocusFrom = document.activeElement; }
function restorePopFocus() { const el = popFocusFrom; popFocusFrom = null; if (el && el.isConnected && el.offsetParent) el.focus({ preventScroll: true }); }
function toggleLobbyDrop(force, tab) {
  const bar = $("lobbyBar"), drop = $("lbDrop"), tog = $("lbToggle"); if (!bar || !drop) return;
  const wasOpen = bar.classList.contains("open");
  const open = typeof force === "boolean" ? force : (tab && wasOpen && lbTab !== tab ? true : !wasOpen);
  bar.classList.toggle("open", open); drop.hidden = !open;
  if (tog) tog.setAttribute("aria-expanded", open ? "true" : "false");
  if (open) setLbTab(tab || lbTab);
  else { if (typeof Prize3 !== "undefined" && $("lbCar3")) Prize3.hide($("lbCar3")); if (wasOpen && tog && tog.offsetParent) tog.focus({ preventScroll: true }); }
}
function pickLobbyCar(id) {
  if (!CARS.some(c => c.id === id)) return;
  me.car = id; lsSet("rc_car", id);
  if (typeof Career !== "undefined" && !Career.ev && Career.has(id)) {
    const m = Career.mine(id); Career.s.car = id; me.color = m.color; me.look = { ...m.look }; Career.save();
  } else { me.look = null; }
  recolorMine(); applyCarPhysics(); renderCarPicker(); renderLobbyCarPanel(); updateLobby();
  if (channel && !solo) hello(false);
}
function renderCarTiresInto(sBox, tBox, spBox, cBox) {
  const hasC = typeof Career !== "undefined" && Career.has(me.car), mine = hasC ? Career.mine(me.car) : null;
  if (sBox && typeof SETUPS !== "undefined") {
    sBox.innerHTML = "";
    for (const [k, v] of Object.entries(SETUPS)) {
      const on = hasC && Career.setupIs(me.car, k);
      const b = document.createElement("button"); b.type = "button"; b.className = "lapb" + (on ? " on" : ""); b.setAttribute("aria-pressed", String(on));
      b.textContent = v.name.replace(" racing", "");
      b.disabled = !hasC;
      b.onclick = () => { if (!hasC) return; if (!Career.setUp(me.car, k)) { const need = Career.setUpNeeds(me.car, k); flash(need ? "Buy " + need + " in Garage first" : "Ready", 1400); } applyCarPhysics(); recolorMine(); renderLobbyCarPanel(); };
      sBox.appendChild(b);
    }
  }
  if (tBox && typeof TIRE_TYPES !== "undefined") {
    tBox.innerHTML = "";
    const list = mine ? mine.tires : [];
    for (const k of list) {
      const t = TIRE_TYPES[k]; if (!t) continue;
      const on = mine.tire === k;
      const b = document.createElement("button"); b.type = "button"; b.className = "lapb" + (on ? " on" : ""); b.setAttribute("aria-pressed", String(on));
      b.textContent = t.name;
      b.onclick = () => { Career.buyTire(me.car, k); applyCarPhysics(); recolorMine(); renderLobbyCarPanel(); };
      tBox.appendChild(b);
    }
    if (!list.length) tBox.innerHTML = '<span class="hint">Stock tires</span>';
  }
  if (spBox && typeof SPRINGS !== "undefined") {
    spBox.innerHTML = "";
    const list = mine ? mine.springSets : [];
    for (const k of list) {
      const sp = SPRINGS[k]; if (!sp) continue;
      const on = mine.springs === k;
      const b = document.createElement("button"); b.type = "button"; b.className = "lapb" + (on ? " on" : ""); b.setAttribute("aria-pressed", String(on));
      b.textContent = sp.name.replace(" springs", "");
      b.onclick = () => { Career.fitSprings(me.car, k); applyCarPhysics(); recolorMine(); renderLobbyCarPanel(); };
      spBox.appendChild(b);
    }
    if (!list.length) spBox.innerHTML = '<span class="hint">Stock springs</span>';
  }
  if (cBox) {
    cBox.innerHTML = "";
    const owned = CARS.filter(c => typeof Career === "undefined" ? true : Career.has(c.id));
    for (const c of owned) {
      const cls = carGroup(c.id);
      const on = c.id === me.car;
      const b = document.createElement("button"); b.type = "button"; b.className = "lb-car" + (on ? " on" : ""); b.setAttribute("aria-pressed", String(on));
      b.hidden = lbCarCat !== "all" && cls !== lbCarCat;
      const own = typeof Career !== "undefined" && Career.has(c.id) ? Career.mine(c.id) : null;
      b.innerHTML = CAR_SVG(c.id, own ? { color: own.color, look: own.look } : null) + "<span>" + esc(c.name) + "</span>";
      b.onclick = () => pickLobbyCar(c.id);
      cBox.appendChild(b);
    }
    if (lbCarCat === "crawl" && !owned.some(c => CRAWLERS.includes(c.id))) cBox.insertAdjacentHTML("beforeend", '<span class="hint">No rock crawler yet. On rock tracks you borrow a Rock Boss for free.</span>');
  }
}
function renderLobbyCarPanel() {
  renderCarTiresInto($("lbSetupPick"), $("lbTirePick"), $("lbSpringPick"), $("lbCarPick"));
  renderCarTiresInto($("lSetupPick"), $("lTirePick"), $("lSpringPick"), $("lCarPick"));
  const pitOpen = $("pitPop") && !$("pitPop").hidden;
  if (pitOpen) {
    renderCarTiresInto($("pitSetupPick"), $("pitTirePick"), $("pitSpringPick"), $("pitCarPick"));
    if ($("pitPicked")) $("pitPicked").textContent = carById(me.car).name;
    if (typeof Prize3 !== "undefined" && $("pitCar3")) Prize3.show($("pitCar3"), me.car);
  } else if ($("lobbyBar") && $("lobbyBar").classList.contains("open") && lbTab === "car" && typeof Prize3 !== "undefined" && $("lbCar3")) {
    Prize3.show($("lbCar3"), me.car);
  }
  if ($("lCarName")) $("lCarName").textContent = carById(me.car).name;
}
if ($("lbCar3")) addEventListener("load", () => { if (typeof Prize3 !== "undefined" && $("lbCar3")) Prize3.hand($("lbCar3")); });
if ($("lCarToggle")) $("lCarToggle").onclick = () => {
  const box = $("lCarBox"), btn = $("lCarToggle"); if (!box) return;
  const open = box.hidden; box.hidden = !open; btn.classList.toggle("open", open); btn.setAttribute("aria-expanded", open ? "true" : "false");
  if (open) renderLobbyCarPanel();
};
if ($("lCarFilt")) $("lCarFilt").addEventListener("click", e => {
  const b = e.target.closest(".lb-fp"); if (!b) return;
  lbCarCat = b.dataset.cf || "all";
  document.querySelectorAll("#lbCarFilt .lb-fp, #lCarFilt .lb-fp, #pitCarFilt .lb-fp").forEach(x => { const on = x.dataset.cf === lbCarCat; x.classList.toggle("on", on); x.setAttribute("aria-pressed", String(on)); });
  renderLobbyCarPanel();
});
document.querySelectorAll(".lb-tab").forEach(b => { b.onclick = () => setLbTab(b.dataset.lbtab); });
if ($("lbTrackFilt")) $("lbTrackFilt").addEventListener("click", e => {
  const b = e.target.closest(".lb-fp"); if (!b) return;
  lbTrackCat = b.dataset.tf || "all";
  $("lbTrackFilt").querySelectorAll(".lb-fp").forEach(x => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", String(on)); });
  renderTrackPickers();
});
if ($("lbCarFilt")) $("lbCarFilt").addEventListener("click", e => {
  const b = e.target.closest(".lb-fp"); if (!b) return;
  lbCarCat = b.dataset.cf || "all";
  document.querySelectorAll("#lbCarFilt .lb-fp, #lCarFilt .lb-fp, #pitCarFilt .lb-fp").forEach(x => { const on = x.dataset.cf === lbCarCat; x.classList.toggle("on", on); x.setAttribute("aria-pressed", String(on)); });
  renderLobbyCarPanel();
});
if ($("lbToggle")) $("lbToggle").onclick = () => toggleLobbyDrop();
if ($("lbCarBtn")) $("lbCarBtn").onclick = () => {
  if (isPublic && autoPhase === "vote" && autoLeft > 0) openVoteUI();
  else if (isPublic && autoPhase === "pit" && autoLeft > 0) openPitStop();
  else toggleLobbyDrop(undefined, "car");
};
if ($("lbInvite")) $("lbInvite").onclick = () => { toggleLobbyDrop(false); if ($("bInvite")) $("bInvite").click(); };
if ($("lbDropInvite")) $("lbDropInvite").onclick = () => { toggleLobbyDrop(false); if ($("bInvite")) $("bInvite").click(); };
let lbCopyTimer = 0;
if ($("lbDropCopy")) $("lbDropCopy").onclick = async () => {
  const link = location.origin + location.pathname + "?room=" + roomCode;
  try { await navigator.clipboard.writeText(link); $("lbDropCopy").textContent = "Copied!"; } catch { prompt("Copy this link:", link); }
  clearTimeout(lbCopyTimer); lbCopyTimer = setTimeout(() => { if ($("lbDropCopy")) $("lbDropCopy").textContent = "Copy link"; }, 1600);
};
function renderTrackPickers() {
  const canPick = !channel || solo || (isHost() && !isPublic);
  for (const id of ["trackPick", "lTrackPick", "lbTrackPick"]) {
    const box = $(id); if (!box) continue;
    if (box.querySelectorAll(".trk").length !== TRACKS.length) {
      box.innerHTML = "";
      TRACKS.forEach((t, k) => { const b = document.createElement("button"); b.type = "button"; b.className = "trk"; b.innerHTML = trackSvg(t) + "<span>" + esc(t.name) + "<em>" + trackKind(t) + "</em></span>"; b.onclick = () => { pickTrack(k); if (id === "trackPick") show("trackPanel", false); }; box.appendChild(b); });
      if (id === "trackPick") {      // the big track list: one heading for each kind of track
        const all = [...box.children]; TRACK_GROUPS.forEach(([k, name, say], n) => { const h = document.createElement("h3"); h.className = "trk-h"; h.innerHTML = name + "<small>" + say + "</small>"; h.style.order = n*2; box.appendChild(h); all.forEach((b, i) => { if (trackCat(TRACKS[i]) === k) b.style.order = n*2 + 1; }); });
      }
    }
    [...box.querySelectorAll(".trk")].forEach((b, k) => {
      b.classList.toggle("on", k === curTrack); b.setAttribute("aria-pressed", k === curTrack); b.disabled = !canPick && k !== curTrack;
      if (id === "lbTrackPick") b.hidden = lbTrackCat !== "all" && trackCat(TRACKS[k]) !== lbTrackCat;
    });
  }
  const tr = TRACKS[curTrack];
  if (tr) {
    if ($("dockTrack")) $("dockTrack").textContent = tr.name;
    if ($("dockTrackSub")) $("dockTrackSub").textContent = trackKind(tr);
  }
  updateDockWx();
  renderWeatherPicker();
  $("lTrackNote").textContent = canPick ? "Track" : "Track (the host picks)";
  if ($("lbTrackNote")) $("lbTrackNote").textContent = canPick ? "Track" : "Track (the host picks)";
}

// ---------- room texts ----------
function updateLobby() {
  const host = isHost(), laps = activeLaps();
  $("lCode").textContent = roomCode; if ($("lbCode")) $("lbCode").textContent = roomCode; renderTrackPickers(); renderLapPickers();
  $("lPlayers").innerHTML = members.map((m, i) => `<li class="${m.id === myId ? "me" : ""}"><span class="dot" style="background:${safeColor(m.color)}"></span>${esc(m.name)}<span class="pcar">${esc(carById(m.car || "sct").name)}</span>${i === 0 ? '<span class="tag">Host</span>' : ""}</li>`).join("") + Watch.names().map(n => `<li class="wt"><span class="dot"></span>${esc(n)}<span class="pcar">Watching</span></li>`).join("");
  if ($("lCarName")) $("lCarName").textContent = carById(me.car).name;
  $("lbText").textContent = solo ? "Free drive · " + laps + (laps === 1 ? " lap" : " laps") : isPublic ? publicText() : channel && !online() ? "Reconnecting…" : "Room " + roomCode + " · " + members.length + (members.length === 1 ? " player" : " players") + (Watch.count() ? " · " + Watch.count() + " watching" : "") + " · " + laps + (laps === 1 ? " lap" : " laps") + (host ? "" : " · Waiting");
  $("lbTrack").innerHTML = trackSvg(TRACK) + "Race Setup"; $("lbTrack").disabled = false; $("lbTrack").title = "Change track, laps, weather & invite friends";
  if ($("lbCarBtn")) { $("lbCarBtn").textContent = "Change Car (" + carById(me.car).name + ")"; $("lbCarBtn").style.display = isPublic ? "none" : ""; }
  $("lbStart").style.display = host && !isPublic ? "" : "none"; $("lbTrack").style.display = isPublic ? "none" : "";
  if ($("lbInvite")) $("lbInvite").style.display = !solo && !isPublic ? "" : "none";
  if ($("lbInvRow")) $("lbInvRow").style.display = !solo && !isPublic ? "" : "none";
  if ($("lbToggle")) $("lbToggle").style.pointerEvents = isPublic ? "none" : "";
  if (isPublic && lbTab === "room") setLbTab("car");
  $("bLobbyStart").style.display = host ? "" : "none"; $("bLobbyStart").textContent = members.length > 1 ? "Start race" : "Start alone"; $("bLobbyStart").classList.toggle("hot", members.length > 1); $("bDrive").classList.toggle("hot", members.length < 2);
  $("lNote").textContent = typedCode && members.length === 1 ? "Nobody else is in this room yet. If your friend is waiting, check the code." : "";
}
function publicText() {
  const n = members.length, seats = n + " of " + PUBLIC_MAX + " players";
  if (!online()) return "Reconnecting…";
  if (n < 2) return "Nobody else is racing online yet. Drive around!";
  if (autoPhase === "vote" && autoLeft >= 0) return seats + " · Vote next track & weather (" + autoLeft + "s)";
  if (autoLeft >= 0) {
    const tr = TRACKS[nextTrack];
    return tr ? seats + " · Next: " + tr.name + " (" + trackKind(tr) + ") in " + autoLeft + "s" : seats + ". Next race in " + autoLeft + "s";
  }
  return seats + ". Race on, you are in the next one";
}
// ---------- between-races Phase 1: Track & Weather Vote (public rooms) ----------
function voteEl() {
  let el = $("votePop");
  if (!el) {
    document.body.insertAdjacentHTML("beforeend",
      '<div id="votePop" role="dialog" aria-modal="true" aria-label="Vote for next track and weather" hidden>' +
        '<div class="pit-head">' +
          '<div><span class="pit-eyebrow">NEXT RACE VOTE · MOST VOTES WINS</span><b>Vote Track, Weather &amp; Laps</b></div>' +
          '<div class="pit-head-r"><span id="voteTimer" class="pit-timer">15s</span><button id="voteClose" class="btn sm" type="button">Back to track</button></div>' +
        '</div>' +
        '<div class="lb-sec"><span class="lb-lbl">1. Vote Track</span><div class="vote-tracks" id="voteTracks"></div></div>' +
        '<div class="lb-sec"><span class="lb-lbl">2. Vote Weather</span><div class="vote-wx" id="voteWx"></div></div>' +
        '<div class="lb-sec"><span class="lb-lbl">3. Vote Laps</span><div class="vote-wx" id="voteLaps"></div></div>' +
        '<div class="pit-foot"><span id="voteStatus" aria-live="polite">Tap track, weather &amp; laps to vote!</span><small>Change Car screen opens right after voting</small></div>' +
      '</div>');
    el = $("votePop");
    el.addEventListener("keydown", e => { if (e.key !== "Escape" && e.target.closest("button,input")) e.stopPropagation(); });
    $("voteClose").onclick = () => { voteDismissed = true; closeVoteUI(); };
  }
  return el;
}
function openVoteUI() {
  voteDismissed = false;
  show("results", false);
  if (state === "race" && me.finished) toFree();
  updateVoteUI(true);
}
let voteSig = "";
function closeVoteUI() {
  voteSig = "";
  const el = $("votePop"); if (el && !el.hidden) { el.hidden = true; restorePopFocus(); }
}
function updateVoteUI(forceOpen = false) {
  const active = isPublic && autoPhase === "vote" && autoLeft > 0 && state !== "countdown" && state !== "menu" && !(state === "race" && !me.finished) && voteTracks.length > 0;
  if (!active) { closeVoteUI(); return; }
  const resOpen = $("results") && $("results").classList.contains("show");
  if (!forceOpen && (voteDismissed || (resOpen && autoLeft > 12))) return;
  if (resOpen) show("results", false);
  const el = voteEl();
  const tm = $("voteTimer"); tm.textContent = autoLeft + "s"; tm.classList.toggle("urg", autoLeft <= 4);
  const sig = voteTracks.join() + "|" + myVoteT + "|" + myVoteW + "|" + myVoteL + "|" + JSON.stringify(voteCountsT) + "|" + JSON.stringify(voteCountsW) + "|" + JSON.stringify(voteCountsL);
  if (sig !== voteSig || el.hidden) {
    voteSig = sig;
    const tBox = $("voteTracks"); tBox.innerHTML = "";
    for (const idx of voteTracks) {
      const tr = TRACKS[idx]; if (!tr) continue;
      const cnt = voteCountsT[idx] || 0;
      const b = document.createElement("button"); b.type = "button"; b.className = "vote-card" + (myVoteT === idx ? " on" : ""); b.setAttribute("aria-pressed", String(myVoteT === idx));
      b.innerHTML = '<div class="vote-svg">' + trackSvg(tr) + '</div><b>' + esc(tr.name) + '</b><em>' + esc(trackKind(tr)) + '</em><span class="vote-cnt">' + cnt + (cnt === 1 ? " vote" : " votes") + '</span>';
      b.onclick = () => castVote(idx, myVoteW, myVoteL);
      tBox.appendChild(b);
    }
    const wBox = $("voteWx"); wBox.innerHTML = "";
    const WX_META = [["clear", "☀️ Clear"], ["rain", "🌧️ Rain"], ["snow", "❄️ Snow"], ["night", "🌙 Night"]];
    for (const [wk, label] of WX_META) {
      const cnt = voteCountsW[wk] || 0;
      const b = document.createElement("button"); b.type = "button"; b.className = "vote-wbtn" + (myVoteW === wk ? " on" : ""); b.setAttribute("aria-pressed", String(myVoteW === wk));
      b.innerHTML = '<span>' + label + '</span><em>' + cnt + '</em>';
      b.onclick = () => castVote(myVoteT, wk, myVoteL);
      wBox.appendChild(b);
    }
    const lBox = $("voteLaps"); lBox.innerHTML = "";
    for (const lp of VOTE_LAPS) {
      const cnt = voteCountsL[lp] || 0;
      const b = document.createElement("button"); b.type = "button"; b.className = "vote-wbtn" + (myVoteL === lp ? " on" : ""); b.setAttribute("aria-pressed", String(myVoteL === lp));
      b.innerHTML = '<span>🏁 ' + lp + (lp === 1 ? ' Lap' : ' Laps') + '</span><em>' + cnt + '</em>';
      b.onclick = () => castVote(myVoteT, myVoteW, lp);
      lBox.appendChild(b);
    }
    const st = $("voteStatus");
    if (myVoteT >= 0 && myVoteW && myVoteL) st.textContent = "All voted! Waiting for other racers…";
    else if (myVoteT >= 0 || myVoteW || myVoteL) st.textContent = "Vote counted! Pick track, weather & laps (most votes wins)";
    else st.textContent = "Tap track, weather & laps to vote!";
  }
  const wasHidden = el.hidden;
  el.hidden = false;
  if (wasHidden) { savePopFocus(); const f = $("voteTracks").querySelector("button") || $("voteClose"); if (f) f.focus({ preventScroll: true }); }
}
// ---------- between-races Phase 2: 30s track preview & bigger car picker (public rooms) ----------
let pitTrackSeen = -1;
function pitEl() {
  let el = $("pitPop");
  if (!el) {
    document.body.insertAdjacentHTML("beforeend",
      '<div id="pitPop" role="dialog" aria-modal="true" aria-label="Pick car for next race" hidden>' +
        '<div class="pit-head">' +
          '<div><span class="pit-eyebrow">BETWEEN RACES · CHANGE CAR &amp; SETUP</span><b id="pitTitle">Next Race Pit Stop</b></div>' +
          '<div class="pit-head-r"><span id="pitTimer" class="pit-timer">30s</span><button id="pitClose" class="btn sm hot" type="button">Done · Back to Track</button></div>' +
        '</div>' +
        '<div class="pit-top">' +
          '<div class="pit-track" id="pitTrackCard">' +
            '<div class="pit-svg" id="pitTrackSvg"></div>' +
            '<div class="pit-tinfo"><b id="pitTrackName">Track</b><div class="pit-tags"><span id="pitTrackKind"></span><span id="pitTrackWx"></span><span id="pitTrackLaps"></span></div><small id="pitTrackTip"></small></div>' +
          '</div>' +
          '<div class="pit-stage"><canvas id="pitCar3" class="pit-car3"></canvas><span class="lb-car3-tip">Drag to spin 3D car</span></div>' +
        '</div>' +
        '<div class="pit-body">' +
          '<div class="lb-sec"><div class="lb-sec-h"><span class="lb-lbl">Your cars</span>' +
            '<div class="lb-filt" id="pitCarFilt" role="group" aria-label="Filter cars">' +
              '<button type="button" class="lb-fp on" data-cf="all" aria-pressed="true">All</button>' +
              '<button type="button" class="lb-fp" data-cf="dirt" aria-pressed="false">Dirt</button>' +
              '<button type="button" class="lb-fp" data-cf="super" aria-pressed="false">Super</button>' +
              '<button type="button" class="lb-fp" data-cf="drift" aria-pressed="false">Drift</button>' +
              '<button type="button" class="lb-fp" data-cf="crawl" aria-pressed="false">Crawl</button>' +
            '</div>' +
          '</div><div class="lb-cars pit-cars" id="pitCarPick"></div></div>' +
          '<div class="pit-tune">' +
            '<div class="lb-sec"><span class="lb-lbl">Quick setup</span><div class="lapPick" id="pitSetupPick"></div></div>' +
            '<div class="lb-sec"><span class="lb-lbl">Tires</span><div class="lapPick" id="pitTirePick"></div></div>' +
            '<div class="lb-sec"><span class="lb-lbl">Springs</span><div class="lapPick" id="pitSpringPick"></div></div>' +
          '</div>' +
        '</div>' +
        '<div class="pit-foot"><span>Locked in: <b id="pitPicked"></b></span><button id="pitDone" class="btn sm hot" type="button">Done · Back to Race Track</button></div>' +
      '</div>');
    el = $("pitPop");
    el.addEventListener("keydown", e => { if (e.key !== "Escape" && e.target.closest("button,input")) e.stopPropagation(); });
    if (typeof Prize3 !== "undefined" && $("pitCar3")) Prize3.hand($("pitCar3"));
    const donePit = () => { pitDismissed = true; closePitStop(); if (state === "race" && me.finished) toFree(); };
    $("pitClose").onclick = donePit;
    $("pitDone").onclick = donePit;
    $("pitCarFilt").addEventListener("click", e => {
      const b = e.target.closest(".lb-fp"); if (!b) return;
      lbCarCat = b.dataset.cf || "all";
      document.querySelectorAll("#lbCarFilt .lb-fp, #lCarFilt .lb-fp, #pitCarFilt .lb-fp").forEach(x => { const on = x.dataset.cf === lbCarCat; x.classList.toggle("on", on); x.setAttribute("aria-pressed", String(on)); });
      renderLobbyCarPanel();
    });
  }
  return el;
}
function openPitStop() {
  pitDismissed = false;
  show("results", false);
  if (state === "race" && me.finished) toFree();
  updatePitStop(true);
}
function closePitStop() {
  pitTrackSeen = -1;
  if (typeof Prize3 !== "undefined" && $("pitCar3")) Prize3.hide($("pitCar3"));
  const el = $("pitPop"); if (el && !el.hidden) { el.hidden = true; restorePopFocus(); }
}
function updatePitStop(forceOpen = false) {
  const active = isPublic && autoPhase === "pit" && autoLeft > 0 && state !== "countdown" && state !== "menu" && !(state === "race" && !me.finished);
  if (!active) { closePitStop(); return; }
  const resOpen = $("results") && $("results").classList.contains("show");
  if (!forceOpen && pitDismissed) return;
  if (resOpen) show("results", false);
  const el = pitEl(), tkIdx = TRACKS[nextTrack] ? nextTrack : curTrack, tr = TRACKS[tkIdx] || TRACK;
  const cat = trackCat(tr), rec = cat === "street" || cat === "drag" ? "super" : cat;
  const wxN = { clear: "Clear", rain: "Rain", snow: "Snow", night: "Night" }[nextWx || WX] || "Clear";
  const tip = cat === "crawl" ? "Rock crawl — only for Rock Boss, Rubble V8 Trail and Bronto R Desert. Don't have one? You borrow a Rock Boss!" : cat === "dirt" ? "Dirt track — pick a Dirt car or Dirt tires!" : cat === "drift" ? "Drift track — pick a Drift car!" : cat === "drag" ? "Drag strip — pick your fastest straight-line car!" : "Paved street — pick a Road car or Hypercar!";
  if (pitTrackSeen !== tkIdx) {
    pitTrackSeen = tkIdx;
    lbCarCat = rec;
    document.querySelectorAll("#lbCarFilt .lb-fp, #lCarFilt .lb-fp, #pitCarFilt .lb-fp").forEach(x => { const on = x.dataset.cf === lbCarCat; x.classList.toggle("on", on); x.setAttribute("aria-pressed", String(on)); });
    $("pitTrackSvg").innerHTML = trackSvg(tr);
    $("pitTrackName").textContent = tr.name;
    $("pitTrackKind").textContent = trackKind(tr);
    $("pitTrackWx").textContent = wxN;
    const lps = tr.kind === "drag" ? 1 : (nextLaps > 0 ? nextLaps : tr.kind === "crawl" ? 1 : (THEMES[tr.theme].paved && !tr.kind ? 5 : 3));
    if ($("pitTrackLaps")) $("pitTrackLaps").textContent = lps + (lps === 1 ? " Lap" : " Laps");
    $("pitTrackTip").textContent = tip;
  }
  const tm = $("pitTimer"); tm.textContent = autoLeft + "s"; tm.classList.toggle("urg", autoLeft <= 5);
  $("pitPicked").textContent = carById(me.car).name;
  const wasHidden = el.hidden;
  el.hidden = false;
  if (wasHidden || forceOpen) renderLobbyCarPanel();
  if (wasHidden) { savePopFocus(); const f = $("pitClose") || $("pitDone"); if (f) f.focus({ preventScroll: true }); }
}

// ---------- settings ----------
const SETUP_UI = [["grip", "Tire grip", "Hard", "Soft"], ["steer", "Steering", "Gentle", "Sharp"], ["susp", "Suspension", "Stiff", "Soft"], ["gear", "Gearing", "Punchy", "Top speed"], ["bal", "Weight", "Front", "Rear"]];
const fillRange = e => e.style.setProperty("--v", (e.value - e.min)/(e.max - e.min)*100 + "%");
// the rivals are matched to the sliders at the start of a race, so they stay put until it is over
const setupShut = () => state !== "menu" && (!!botLevel || !!Career.ev);
function renderSetup() {
  const box = $("setupRows"); box.innerHTML = ""; $("bSetupReset").disabled = setupShut(); $("bSetupReset").textContent = setupShut() ? "Locked in a race" : "Reset";
  for (const [k, label, lo, hi] of SETUP_UI) {
    const row = document.createElement("div"); row.className = "srow";
    row.innerHTML = "<b>" + label + "</b><span>" + lo + "</span><input type=range min=0 max=100 value=" + Math.round(setup[k]*100) + " aria-label='" + label + ", from " + lo + " to " + hi + "'><span>" + hi + "</span>";
    const r = row.querySelector("input"); fillRange(r); r.disabled = setupShut();
    r.oninput = () => { fillRange(r); setup[k] = r.value/100; lsSet("rc_setup", JSON.stringify(setup)); applyCarPhysics(); };
    box.appendChild(row);
  }
}
const ASSISTS = [["easy", "Easy", "Helps you steer and brake"], ["normal", "Normal", "You steer. Gentle corner speed help and guides you back if you go off"], ["pro", "Pro", "Real RC simulation"]];
function getAssist() { return typeof assist === "string" ? assist : lsGet("rc_assist") || (isTouch ? "easy" : "normal"); }
function renderAssist() {
  for (const box of document.querySelectorAll(".assistPick")) {
    box.classList.add("seg"); box.innerHTML = "";
    for (const [v, t, d] of ASSISTS) { const b = document.createElement("button"); b.type = "button"; const on = v === getAssist(); b.className = on ? "on" : ""; b.setAttribute("aria-pressed", on); b.innerHTML = t + "<small>" + d + "</small>"; b.onclick = () => { if (typeof setAssist === "function") setAssist(v); else lsSet("rc_assist", v); const i = [...box.children].indexOf(b); renderAssist(); box.children[i].focus({ preventScroll: true }); }; box.appendChild(b); }
  }
}
function renderGfx() {
  const cur = lsGet("rc_quality") ?? "auto", box = $("gfxPick"), busy = state !== "menu"; box.innerHTML = "";
  for (const [v, t] of [["auto", "Auto"], ["0", "Low"], ["1", "Medium"], ["2", "High"]]) { const b = document.createElement("button"); b.type = "button"; const on = v === cur; b.className = on ? "on" : ""; b.setAttribute("aria-pressed", on); b.textContent = t; b.disabled = busy && !on; b.onclick = () => { if (!on) setQuality(v === "auto" ? v : +v); }; box.appendChild(b); }
  $("gfxHint").textContent = busy ? "You can change this from the main menu." : "Pick Low if the game feels slow. Changing this reloads the game.";
}
function renderCalm() {
  const box = $("calmPick"); if (!box) return;
  const on = typeof calmMode !== "undefined" && calmMode;
  box.innerHTML = "";
  for (const [v, t] of [["0", "Off"], ["1", "On"]]) {
    const b = document.createElement("button"); b.type = "button"; const active = (v === "1") === on;
    b.className = active ? "on" : ""; b.setAttribute("aria-pressed", String(active)); b.textContent = t;
    b.onclick = () => { if (typeof setCalm === "function") setCalm(v === "1"); renderCalm(); const i = v === "1" ? 1 : 0; box.children[i]?.focus({ preventScroll: true }); };
    box.appendChild(b);
  }
}
function renderPad() {
  const box = $("padPick"); if (!box) return;
  box.innerHTML = "";
  for (const [v, t] of [[false, "Off"], [true, "On"]]) {
    const b = document.createElement("button"); b.type = "button"; b.className = v === padUse ? "on" : ""; b.textContent = t; b.setAttribute("aria-pressed", v === padUse);
    b.onclick = () => { setPadUse(v); renderPad(); box.children[v ? 1 : 0]?.focus({ preventScroll: true }); };
    box.append(b);
  }
}
const openSettings = () => { renderSetup(); renderAssist(); renderGfx(); renderCalm(); renderPad(); showVolume(); const mv = $("bMoveSave"); if (mv) mv.disabled = state !== "menu"; show("setup", true); };
$("bSetup").onclick = $("bGameSet").onclick = openSettings;
$("bSetupDone").onclick = () => show("setup", false);
$("bSetupReset").onclick = () => { setup = { ...SETUP_DEF }; lsSet("rc_setup", JSON.stringify(setup)); applyCarPhysics(); renderSetup(); };
$("bBoard").onclick = () => showBoard();
$("bBoardBack").onclick = () => showBoard("laps");
$("bBoardClose").onclick = () => show("board", false);
$("bHelp").onclick = () => show("help", true);
$("bHelpClose").onclick = () => show("help", false);

// ---------- starting and joining ----------
$("name").value = lsGet("rc_name") || "";
const qp = new URLSearchParams(location.search).get("room"), inviteCode = qp && /^[A-Za-z]{4}$/.test(qp) ? qp.toUpperCase() : "";
let autoInviteDone = false;
function tryAutoInvite() {
  if (!inviteCode || autoInviteDone || state !== "menu" || document.body.classList.contains("must-login")) return;
  if (!$("name").value.trim() && typeof Account !== "undefined" && Account.name) {
    const nm = Account.name.slice(0, 12); $("name").value = nm; lsSet("rc_name", nm); firstRun(false);
  }
  if (!$("name").value.trim()) return;
  autoInviteDone = true;
  $("joinCode").value = inviteCode;
  goOnline(inviteCode, true);
}
if (inviteCode) $("joinCode").value = inviteCode;
$("menu").classList.toggle("first", !$("name").value); $("menu").classList.toggle("invited", !!inviteCode);      // first visit: only a name and one big button
function firstRun(on) { $("menu").classList.toggle("first", on); $("nameLbl").textContent = on ? "What is your driver name?" : "Driver name"; menuOffAt = -1e9; }
firstRun(!$("name").value);
if (inviteCode) { $("bGoT").textContent = "Join room " + inviteCode; setTimeout(tryAutoInvite, 350); }
$("bGo").onclick = () => { if (state !== "menu") return; if (inviteCode) { $("joinCode").value = inviteCode; $("bJoin").click(); } else if (readName()) { initAudio(); solo = true; makeBots(Levels.first("bots")); hostStart(); } };
$("bMore").onclick = () => { firstRun(false); $("name").focus(); };
if (!isTouch && !$("name").value) $("name").focus();
$("name").addEventListener("keydown", e => { if (e.key !== "Enter") return; if ($("bGo").offsetParent) $("bGo").click(); else { $("name").blur(); $("bPublic").focus(); } });
$("name").addEventListener("change", () => { const n = $("name").value.trim().slice(0, 12); if (n) lsSet("rc_name", n); });
function readName() {
  const n = $("name").value.trim().slice(0, 12);
  if (!n) { $("menuErr").textContent = "Type your name first."; $("name").focus(); return null; }
  lsSet("rc_name", n); me.name = n; $("menuErr").textContent = ""; return n;
}
function lockMenu(on) { for (const id of ["bGo", "bPublic", "bCreate", "bJoin", "bWatch", "bSolo", "bBots", "bDrag", "bCrawl", "bCareer", "bAccount", "bFriends", "name", "joinCode"]) { const el = $(id); if (el) el.disabled = on; } $("menuErr").classList.toggle("busy", on); }
async function goOnline(code, typed) {
  if (!readName()) return;
  lockMenu(true); $("menuErr").textContent = "Connecting…";
  try {
    solo = false; typedCode = !!typed; await joinRoom(code);
    $("menuErr").textContent = "";
    history.replaceState(null, "", "?room=" + code);
    placeCar(Math.max(0, members.findIndex(m => m.id === myId)) % MAX_PLAYERS); camH = me.a; camPos.set(0, 0, 0);
    show("menu", false); show("lobby", true); state = "free"; updateLobby();
  } catch (e) { leaveRoom(); $("menuErr").textContent = e.message || "Couldn't connect. Try again."; }
  finally { lockMenu(false); }
}
$("bPublic").onclick = () => { if (state !== "menu") return; initAudio(); goPublic(); };
$("bCreate").onclick = () => { if (state !== "menu") return; initAudio(); goOnline(newCode()); };
$("bJoin").onclick = () => {
  if (state !== "menu") return;
  initAudio(); const c = $("joinCode").value.trim().toUpperCase();
  if (!/^[A-Z]{4}$/.test(c)) { $("menuErr").textContent = "Room codes are 4 letters."; $("joinCode").focus(); return; }
  goOnline(c, true);
};
$("joinCode").addEventListener("keydown", e => { if (e.key === "Enter") $("bJoin").click(); });
$("bSolo").onclick = () => { if (state !== "menu" || !readName()) return; initAudio(); solo = true; botLevel = null; for (const id of [...others.keys()]) if (others.get(id).bot) others.delete(id); show("menu", false); hostStart(); };
// Rock Crawl: pick the course and the crawler, then race bots or crawl alone
function crawlMenu() {
  if (!$("crawlMenu")) {
    addPanel("crawlMenu", "Rock Crawl", `<h2>Rock Crawl</h2><p class="hint">Go slow and pick your way. On steep rock, tap the gas: too much and the tires spin. Log steps are lower on one side.</p><h3>Track</h3><div class="trow" id="rkcTracks"></div><h3>Rock crawlers</h3><div class="cwcs" id="rkcCars"></div><p class="hint" id="rkcSay" role="status"></p><div class="acts"><button type="button" class="btn hot" id="rkcBots">Race bots</button><button type="button" class="btn" id="rkcSolo">Crawl alone</button><button type="button" class="btn" id="rkcBack">Back</button></div>`);
    $("rkcBack").onclick = () => show("crawlMenu", false);
    $("rkcBots").onclick = () => { show("crawlMenu", false); $("bBots").click(); };
    $("rkcSolo").onclick = () => { show("crawlMenu", false); $("bSolo").click(); };
    $("rkcCars").onclick = e => { const b = e.target.closest(".cwc"); if (b) pickCrawler(b.dataset.id); };
  }
  if (TRACK.kind !== "crawl") pickTrack(TRACKS.findIndex(t => t.kind === "crawl"));
  const have = CRAWLERS.filter(id => Career.has(id)); if (have.length && !have.includes(me.car)) pickCrawler(have[0], true);
  drawCrawlMenu(); show("crawlMenu", true);
}
function drawCrawlMenu() {
  const box = $("rkcTracks"); if (!box) return; box.innerHTML = "";
  TRACKS.forEach((t, k) => { if (t.kind !== "crawl") return; const b = document.createElement("button"); b.type = "button"; b.className = "trk" + (k === curTrack ? " on" : ""); b.setAttribute("aria-pressed", k === curTrack); b.innerHTML = trackSvg(t) + "<span>" + esc(t.name) + "<em>Rock crawl</em></span>"; b.onclick = () => { pickTrack(k); drawCrawlMenu(); }; box.appendChild(b); });
  renderCrawlers(); $("rkcCars").innerHTML = $("crawlPick").innerHTML;
  $("rkcSay").textContent = CRAWLERS.includes(me.car) ? "You drive your " + carById(me.car).name + "." : "You borrow a Rock Boss for free on this track.";
}
function pickCrawler(id, quiet) {
  if (Career.has(id)) { me.car = id; lsSet("rc_car", id); Career.s.car = id; Career.save(); applyCarPhysics(); recolorMine(); renderCarPicker(); drawCrawlMenu(); return; }
  if (quiet) return;
  if (id === "rboss") { show("carPanel", false); if ($("crawlMenu") && $("crawlMenu").classList.contains("show")) drawCrawlMenu(); else crawlMenu(); return; }
  show("carPanel", false); show("crawlMenu", false); openGarage(id, () => { show("menu", true); recolorMine(); applyCarPhysics(); renderCarPicker(); });
}
$("crawlPick").onclick = e => { const b = e.target.closest(".cwc"); if (b) pickCrawler(b.dataset.id); };
$("bCrawl").onclick = () => { if (state !== "menu" || !readName()) return; initAudio(); crawlMenu(); };
$("bBots").onclick = () => { if (state !== "menu" || !readName()) return; renderAssist(); Levels.drawBots(); show("botMenu", true); };
$("bBotsBack").onclick = () => show("botMenu", false);
for (const lv of ["easy", "medium", "hard"]) $("bot_" + lv).onclick = () => { if (state !== "menu") return; if (!Levels.ok("bots", lv)) return Levels.drawBots(); initAudio(); solo = true; makeBots(lv); show("botMenu", false); show("menu", false); hostStart(); };
$("bLobbyStart").onclick = () => { if (state === "countdown" || state === "race") return; hostStart(); };
$("bDrive").onclick = () => { show("lobby", false); toFree(); };
let bCopyTimer = 0;
$("bCopy").onclick = async () => {
  const link = location.origin + location.pathname + "?room=" + roomCode;
  try { await navigator.clipboard.writeText(link); $("bCopy").innerHTML = icon("check") + "Copied"; } catch { prompt("Copy this link:", link); }
  clearTimeout(bCopyTimer); bCopyTimer = setTimeout(() => $("bCopy").innerHTML = icon("copy") + "Copy invite link", 1600);
};
$("bCopy").innerHTML = icon("copy") + "Copy invite link";
function leaveAll() {
  if (typeof Career !== "undefined") Career.stop();
  leaveRoom(); closeLobby(); isPublic = false; solo = false; state = "menu"; botLevel = null;
  history.replaceState(null, "", location.pathname); $("menu").classList.remove("invited"); firstRun(false);
  setPlayingUI(false); if (typeof closeVoteUI === "function") closeVoteUI(); if (typeof closePitStop === "function") closePitStop(); for (const p of PANELS) show(p, false); toggleLobbyDrop(false); show("lobbyBar", false); show("menu", true); placeCar(0); camPos.set(0, 0, 0); renderTrackPickers();
}
$("bLeave").onclick = $("bLobbyLeave").onclick = leaveAll;
$("bRestart").onclick = () => { if (practicing()) hostStart(); };
// Esc closes a panel, popup, or lobby dropdown. Space and arrows on a focused button belong to the button, not to the car.
addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  if ($("votePop") && !$("votePop").hidden) { voteDismissed = true; closeVoteUI(); e.stopImmediatePropagation(); return; }
  if ($("pitPop") && !$("pitPop").hidden) { pitDismissed = true; closePitStop(); e.stopImmediatePropagation(); return; }
  for (const p of ["report", "moveSave", "account", "getApp", "carPanel", "trackPanel", "wxPanel", "botMenu", "setup", "board", "help"]) {
    if (p === "account" && document.body.classList.contains("must-login")) continue;
    if ($(p)?.classList.contains("show")) {
      if (p === "carPanel" && typeof Prize3 !== "undefined") Prize3.hide($("cpShow"));
      show(p, false); e.stopImmediatePropagation(); return;
    }
  }
  if ($("lobbyBar")?.classList.contains("open")) { toggleLobbyDrop(false); e.stopImmediatePropagation(); }
});
for (const id of ["carPanel", "trackPanel", "wxPanel", "botMenu", "setup", "board", "help"]) {
  $(id)?.addEventListener("click", e => {
    if (e.target !== $(id)) return;
    if (id === "carPanel" && typeof Prize3 !== "undefined") Prize3.hide($("cpShow"));
    show(id, false);
  });
}
for (const id of ["menu", "lbDrop", ...PANELS]) $(id)?.addEventListener("keydown", e => { if (e.key !== "Escape" && e.target.closest("button,input")) e.stopPropagation(); });
$("topbtns").addEventListener("click", e => { const b = e.target.closest("button"); if (b && e.detail) b.blur(); });
$("lobbyBar").addEventListener("click", e => { const b = e.target.closest("button"); if (b && e.detail) b.blur(); });

// Where the free space for the car is on the menu, as a fraction of the screen from its centre (x right, y down, -0.5..0.5).
const menuOff = { x: 0, y: 0 };
function menuCarOffset() {
  const now = performance.now(); if (now - menuOffAt < 500) return menuOff; menuOffAt = now;
  if (!W || !H) return menuOff;
  if (!$("menu").classList.contains("show") && !PANELS.some(p => $(p)?.classList.contains("show"))) { menuOff.x = menuOff.y = 0; return menuOff; }
  const R = q => document.querySelector(q).getBoundingClientRect(), portrait = getComputedStyle(document.querySelector(".col")).display === "contents";
  const panel = PANELS.find(p => $(p)?.classList.contains("show")), inMenu = $("menu").classList.contains("show");
  const shEl = panel ? document.querySelector("#" + panel + " .sheet") : null;
  let x0 = shEl ? shEl.getBoundingClientRect().right : portrait ? 0 : R(".col").right, y0 = inMenu ? (portrait ? R(".brand").bottom : 0) : 0, y1 = inMenu ? (portrait ? Math.min(R(".showdock").top, R(".modes").top) : R(".showdock").top) : H;
  if (x0 > W*0.8) x0 = 0;
  menuOff.x = (x0 + W)/2/W - 0.5; menuOff.y = Math.max(-0.4, Math.min(0.4, (y0 + y1)/2/H - 0.5)); return menuOff;
}

// ---------- leaderboard ----------
// Laps: the best lap on every track, and the ten best players of one track (rc_lap_top). Money, wins and jumps come from the saves of players with an account (rc_board in the database).
const BOARDS = { laps: ["Fastest laps", "The fastest driver on every track, and your own best. Tap a track to see its top 10."], money: ["Money", "Who has the most money right now."], wins: ["Wins", "Who has won the most career races."], jumps: ["Jumps", "Who has done the most jumps in career races."] };
let boardAsk = 0;
const lapText = ms => { const c = Math.floor(ms/10); return Math.floor(c/6000) + ":" + String(Math.floor(c/100) % 60).padStart(2, "0") + "." + String(c % 100).padStart(2, "0"); };      // hundredths, so you see it when you beat your time by a little
// the weather of a lap and how far the car was built up. Older times don't know their weather
const LAP_WX = { clear: ["Clear", '<circle cx="8" cy="8" r="3.2" fill="currentColor"/><path d="M8 .8v2.4M8 12.8v2.4M.8 8h2.4M12.8 8h2.4M2.9 2.9l1.7 1.7M11.4 11.4l1.7 1.7M13.1 2.9l-1.7 1.7M4.6 11.4l-1.7 1.7"/>'], rain: ["Rain", '<path d="M4.3 9.2a3 3 0 0 1 .2-6 4 4 0 0 1 7.4 1 2.6 2.6 0 0 1-.3 5z" fill="currentColor"/><path d="M5 11.6l-1 2.8M8.4 11.6l-1 2.8M11.8 11.6l-1 2.8"/>'], snow: ["Snow", '<path d="M8 1v14M2 4.5l12 7M14 4.5l-12 7M6.2 2.2L8 4l1.8-1.8M6.2 13.8L8 12l1.8 1.8"/>'], night: ["Night", '<path d="M13.6 10.2A6.2 6.2 0 0 1 5.8 2.4a6.2 6.2 0 1 0 7.8 7.8z" fill="currentColor"/>'] }, LAP_UP = ["Basic parts", "Upgraded", "Maxed out"];
const lapInfo = r => { const w = Object.hasOwn(LAP_WX, r.wx || "") && LAP_WX[r.wx], u = LAP_UP[r.up ?? -1]; return w || u ? `<small class="li">${w ? `<span><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">${w[1]}</svg>${w[0]}</span>` : ""}${u ? `<span class="u${r.up}">${u}</span>` : ""}</small>` : ""; };
const BOARD_TRACKS = () => TRACKS.flatMap(t => t.id === "drag" ? [{ id: "drag66", name: "Drag Race, 66 Feet" }, { id: "drag132", name: "Drag Race, 132 Feet" }, { id: "drag330", name: "Drag Race, 330 Feet" }, { id: "drag", name: "Drag Strip, Full Laps" }] : [t]);      // a drag run and a whole lap can't share one list
const boardName = s => { const t = String(s || "").trim().slice(0, 16); return !t || (typeof nameBad === "function" ? nameBad(t) : RUDE.test(t.replace(/[\s._\-*]/g, ""))) ? "Racer" : t; };
async function showBoard(tab = "laps", tid = null) {
  const ask = ++boardAsk, box = $("bTable"), tr = tid && BOARD_TRACKS().find(t => t.id === tid), late = () => ask !== boardAsk || !$("board").classList.contains("show");
  show("board", true); $("bBoardBack").hidden = !tr; $("bTitle").textContent = tr ? tr.name : "Leaderboard"; $("bHint").textContent = tr ? "The 10 fastest drivers." : BOARDS[tab][1];
  $("bTabs").innerHTML = Object.keys(BOARDS).map(k => `<button type="button" data-k="${k}" class="${k === tab ? "on" : ""}" aria-pressed="${k === tab}">${BOARDS[k][0]}</button>`).join("");
  for (const b of $("bTabs").children) b.onclick = () => { showBoard(b.dataset.k); $("bTabs").querySelector(".on").focus({ preventScroll: true }); };
  box.className = "res" + (tab === "laps" && !tr ? " trks" : ""); box.innerHTML = "<tr><td>Loading…</td></tr>"; $("board").querySelector(".sheet").scrollTop = 0;
  const line = (i, name, mid, end, mine, info = "") => `<tr class="${i === 0 ? "first " : ""}${mine ? "me" : ""}"><td class="p">${i + 1}</td><td class="n">${esc(name)}${info}</td>${mid}<td class="t">${end}</td></tr>`;
  try {
    if (tr) {
      await Laps.flush(); const { data: d, error } = await getSb().rpc("rc_lap_top", { p_token: Account.token || null, p_track: tid });
      if (error || !d) throw error || new Error("empty"); if (late()) return;
      const row = (r, mine) => line(r.place - 1, boardName(r.name), `<td class="c">${CAR_SVG(carById(r.car).id)}</td>`, lapText(r.ms), mine, lapInfo(r)), rows = d.top || [];
      box.innerHTML = rows.length ? rows.map(r => row(r, r.me)).join("") + (d.me && !rows.some(r => r.me) ? row(d.me, true) : "") : "<tr><td>No times yet. Race here to set the first record!</td></tr>";
      return;
    }
    if (tab === "laps") await Laps.flush();
    const { data: d, error } = await getSb().rpc("rc_board", { p_token: Account.token || null });
    if (error || !d) throw error || new Error("empty"); if (late()) return;
    if (tab === "laps") {
      const by = Object.fromEntries((d.laps || []).map(r => [r.track, r]));
      box.innerHTML = BOARD_TRACKS().map(t => { const r = by[t.id], n = r && boardName(r.name), my = Laps.ms(t.id); return `<tr class="${r && r.me ? "me" : ""}"><td class="n"><button type="button" data-t="${t.id}">${esc(t.name)}</button><small>${r ? r.me ? esc(n) + ", that is you!" : esc(n) + (my ? ". Your best: " + lapText(my) : "") : "No time yet"}</small>${r ? lapInfo(r) : ""}</td><td class="c">${r ? CAR_SVG(carById(r.car).id) : ""}</td><td class="t">${r ? lapText(r.ms) : "–"}</td></tr>`; }).join("");
      for (const b of box.querySelectorAll("button")) b.closest("tr").onclick = () => { showBoard("laps", b.dataset.t); $("bBoardBack").focus({ preventScroll: true }); };
      return;
    }
    const val = n => tab === "money" ? money(n) : Math.round(n).toLocaleString("en-US"), rows = d[tab] || [], m = d.me;
    box.innerHTML = rows.length ? rows.map((r, i) => line(i, boardName(r.name), "", val(r.n), r.me)).join("") + (m && !rows.some(r => r.me) ? line(m["p" + tab] - 1, boardName(m.name), "", val(m[tab]), true) : "") : "<tr><td>Nobody is on this list yet.</td></tr>";
    $("bHint").textContent = BOARDS[tab][1] + (Account.name ? "" : " Log in to get on this list.");
  } catch { if (!late()) box.innerHTML = "<tr><td>Could not load the leaderboard right now. Try again later.</td></tr>"; }
}
