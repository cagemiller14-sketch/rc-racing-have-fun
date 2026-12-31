"use strict";
// Career home and the story "Backyard to Champion": characters, talking scenes, chapter maps, race cards, progress.
// Opens with openCareer(). Progress: Career.s.story = { seen: {scene: 1}, gifts: {id: 1}, tries: {event: times lost}, adj: {easy, normal, pro}, s2: 1 = chapters 9 to 18 are open, sea: 1 or 2 = the part of the story last played, news: 1 = tell about the new chapters once } and Career.s.done[event id].
// Chapters 9 to 18 and the pop-up stories are in js/stops.js.

const Story = (() => {
  // ---------- small pictures ----------
  const P = { play: "M6 4l14 8-14 8z", map: "M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14", garage: "M3 20V9l9-5 9 5v11M7 20v-8h10v8M7 16h10", cup: "M7 4h10v6a5 5 0 01-10 0zM7 6H3.5c0 3.5 1.3 5 3.8 5M17 6h3.5c0 3.5-1.3 5-3.8 5M12 15v3M8 20.5h8", drift: "M5 21c0-6 1.5-9.5 6-12M11.5 21c0-4.5 1.5-7.5 5-9.5M14 4l6 2.5-3.5 5.5", drag: "M13 2L4 14h7l-2 8 11-12h-7z", day: "M4 6h16v14H4zM4 10.5h16M8 3v4M16 3v4M9 15l2 2 4-4",
    race: "M5 21V4h14l-2.5 5L19 14H5M5 9h5V4M10 9v5M10 9h6.5", duel: "M4 5l7 7-7 7M20 5l-7 7 7 7", clock: "M12 6.5a7.5 7.5 0 100 15 7.5 7.5 0 000-15zM12 14V9.5M9.5 3h5M12 3v3.5", knock: "M12 3v10M7.5 8.5L12 13l4.5-4.5M4 17h16M7 21h10", jump: "M3 20h6l5-7v7h7M12 9c1.5-3 4-4.5 7.5-4.5M16.5 2.5l3.5 2-2 3.5",
    clear: "M12 7.5a4.5 4.5 0 100 9 4.5 4.5 0 000-9zM12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.7 1.7M17.3 17.3L19 19M5 19l1.7-1.7M17.3 6.7L19 5", rain: "M7 14a4.5 4.5 0 01.5-9 5.5 5.5 0 0110.3 1.7A3.7 3.7 0 0117.5 14zM8 17l-1 4M12.5 17l-1 4M17 17l-1 4", snow: "M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5", night: "M19.5 14.5A8 8 0 019.5 4.5a8 8 0 1010 10z",
    lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3", check: "M4.5 12.5l5 5L20 7", back: "M20 12H4M10 5.5L3.5 12l6.5 6.5", left: "M15.5 4.5L8 12l7.5 7.5", right: "M8.5 4.5L16 12l-7.5 7.5", tire: "M12 3a9 9 0 100 18 9 9 0 000-18zM12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM12 3v5.5M12 15.5V21M3 12h5.5M15.5 12H21" };
  const I = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n] || P.race}"/></svg>`;

  // ---------- the cast ----------
  // One drawing style for everybody: flat shapes, light from the left, one shade on the right, slanted plate behind.
  const CAST = {
    bolt: { name: "Grandma Bolt", role: "Hobby shop", col: "#1f9d8f" }, milo: { name: "Milo", role: "Mechanic", col: "#2f6fd6" },
    clover: { name: "Clover", role: "Outlaw RC Park champ", col: "#ff6a1f" }, cole: { name: "Cole", role: "Canyon speed king", col: "#d9892b" }, ivy: { name: "Ivy Frost", role: "Ice grip specialist", col: "#5aa7d8" }, max: { name: "Max Volume", role: "Stadium headliner", col: "#e0428f" },
    coral: { name: "Captain Coral", role: "Coastal circuit boss", col: "#e4584a" }, rivet: { name: "Rivet", role: "Track builder", col: "#e2b11f" }, nova: { name: "Neon Nova", role: "Drift legend", col: "#8d4cf0" }, comet: { name: "The Comet", role: "World Champion", col: "#ff6a1f" }, ...TOUR.cast,
  };
  const HELM = { ...TOUR.helm,
    bolt: { sh: "#242a34", sh2: "#161a21", st: "#1f9d8f", vis: "#38d9c8", suit: "#1b2028", suit2: "#11141a" },
    milo: { sh: "#1e3a6e", sh2: "#12254a", st: "#ff6a1f", vis: "#56ccf2", suit: "#1c283d", suit2: "#121a29" },
    clover: { sh: "#1a1e26", sh2: "#101318", st: "#ff5a1f", vis: "#19d3f3", suit: "#1a1e26", suit2: "#11141a" },
    cole: { sh: "#2e241c", sh2: "#1d1611", st: "#e89c2e", vis: "#ff9b38", suit: "#2b211a", suit2: "#1b1410" },
    ivy: { sh: "#e8f0f8", sh2: "#c2d2e0", st: "#38bdf8", vis: "#60a5fa", suit: "#212b38", suit2: "#151c26" },
    max: { sh: "#1c1f3a", sh2: "#111326", st: "#ff4fa3", vis: "#ffd23f", suit: "#1c1e33", suit2: "#121322" },
    coral: { sh: "#143540", sh2: "#0c222a", st: "#ff5a45", vis: "#38e8d8", suit: "#142930", suit2: "#0c1b20" },
    rivet: { sh: "#2c313a", sh2: "#1b1f26", st: "#f5c418", vis: "#ff7a1f", suit: "#252930", suit2: "#181b20" },
    nova: { sh: "#171428", sh2: "#0e0c1a", st: "#a855f7", vis: "#22d3ee", suit: "#181529", suit2: "#0f0d1b" },
    comet: { sh: "#f5f3ef", sh2: "#cfccc4", st: "#ff6a1f", vis: "#ffd23f", suit: "#f0eee9", suit2: "#c9c6be" },
  };
  function portrait(id, mood = "happy", cls = "") {
    const h = HELM[id] || HELM.clover, c = CAST[id] || CAST.clover;
    return `<svg class="pt ${cls}" viewBox="0 -30 240 292" aria-hidden="true"><path d="M44 0H240L196 262H0z" fill="${c.col}"/><path d="M150 0H176L132 262H106zM190 0h10l-44 262h-10z" fill="#fff" opacity=".14"/><path d="M26 262c2-46 32-62 72-68h44c40 6 70 22 72 68z" fill="${h.suit}"/><path d="M142 194c40 6 70 22 72 68h-58z" fill="${h.suit2}"/><path d="M96 194l24 68 24-68z" fill="#12151b"/><path d="M40 232l58-18 6 14-66 20zM200 232l-58-18-6 14 66 20z" fill="${h.st}"/><path d="M58 118C54 56 82 24 120 24s66 32 62 94c-1 34-14 60-32 66H90c-18-6-31-32-32-66z" fill="${h.sh}"/><path d="M130 25c36 4 55 36 52 93-1 34-14 60-32 66h-20c24-40 26-110 0-159z" fill="${h.sh2}"/><path d="M66 78q8-34 32-48 12-6 22-6-20 16-26 50zM108 26q14-6 30 2-14 18-18 46h-14q-2-28 2-48z" fill="${h.st}"/><path d="M62 92q58-24 116 0 4 40-14 50-44 14-88 0-18-10-14-50z" fill="#0d1016"/><path d="M120 82q30 0 58 10 4 40-14 50-22 7-44 7z" fill="#07090d"/><path d="M72 98q24-9 44-10l-24 48q-10 0-16-3-6-10-4-35z" fill="${h.vis}" opacity=".78"/><path d="M126 88l10 1-22 49-9-1z" fill="${h.vis}" opacity=".5"/><path d="M98 160h44v7H98zM102 172h36v6h-36z" fill="#23272d"/></svg>`;
  }

  // ---------- the chapters ----------
  // event: [name, type, weather, laps, how good the rivals are on Easy help, prize share, goal]
  const DRIFT_TRACKS = ["docks", "touge"];
  const CH = [
    { id: "c1", name: "Outlaw RC Park", title: "Pro dirt circuit", track: "farm", art: "farm", boss: "clover", bossCar: "monster", pay: 280, rec: [390, 400, 420, 440, 450, 470], names: ["Gravel Gus", "Apex Alex", "Torque", "Rumble"],
      ev: [["First Heat", "race", "", 2, 0.5, 1], ["Trackside Duel", "duel", "", 2, 0.9, 1], ["Wet Clay Run", "race", "rain", 3, 0.9, 1], ["Beat the Clock", "clock", "", 3, 1.1, 1], ["Elimination Heat", "knock", "", 4, 1.1, 1.1], ["Clover's Pro Run", "race", "", 3, 1.3, 1.6]] },
    { id: "c2", name: "Desert Canyon", title: "Red rock endurance", track: "desert", tracks: ["desert", "desert", "desert", "neon", "desert", "desert"], art: "desert", boss: "cole", bossCar: "baja", pay: 500, rec: [490, 500, 510, 520, 530, 550], names: ["Dune", "Baja Ben", "Mirage", "Sidewinder"],
      ev: [["Canyon Sprint", "race", "", 3, 1.2, 1], ["Red Rock Big Air", "jump", "", 3, 1.2, 1], ["High Noon Duel", "duel", "", 3, 1.35, 1], ["City Lights Sprint", "race", "night", 3, 1.4, 1], ["Canyon Knockout", "knock", "", 4, 1.45, 1.1], ["Cole's Canyon Final", "race", "", 4, 1.6, 1.6]] },
    { id: "c3", name: "Snowy Pines", title: "Sub-zero rally", track: "snow", tracks: ["snow", "snow", "snow", "snow", "touge", "snow"], art: "snow", boss: "ivy", bossCar: "rally", pay: 800, rec: [540, 550, 560, 570, 580, 600], names: ["Glacier", "Blizzard", "Spike", "Frostbite"],
      ev: [["Alpine Shakedown", "race", "snow", 3, 1.35, 1], ["Frozen Time Attack", "clock", "", 3, 1.35, 1], ["Ice Duel", "duel", "snow", 3, 1.45, 1], ["Snowbank Jumps", "jump", "", 3, 1.5, 1], ["Mountain Night Stage", "race", "night", 3, 1.55, 1.1], ["Ivy's Ice Final", "race", "snow", 4, 1.65, 1.6]] },
    { id: "c4", name: "Sunset Stadium", title: "Under the floodlights", track: "stadium", tracks: ["stadium", "stadium", "docks", "neon", "stadium", "stadium"], art: "stadium", boss: "max", bossCar: "stadium", pay: 1200, rec: [580, 590, 600, 610, 620, 640], names: ["Nitro", "Boost", "Apex", "Overdrive"],
      ev: [["Opening Heat", "race", "night", 3, 1.65, 1], ["Stadium Big Air", "jump", "", 3, 1.65, 1], ["Dockside Drift Show", "drift", "", 2, 1.75, 1], ["Lights-Out Knockout", "knock", "night", 4, 1.8, 1], ["Time Attack", "clock", "", 3, 1.85, 1.1], ["Max's Main Event", "race", "night", 4, 1.95, 1.6]] },
    { id: "c5", name: "Pirate Beach", title: "Coastal speedway", track: "beach", tracks: ["beach", "beach", "coast", "beach", "coast", "beach"], art: "beach", boss: "coral", bossCar: "rail", pay: 1650, rec: [600, 610, 620, 630, 640, 660], names: ["Riptide", "Breaker", "Tide", "Jetty"],
      ev: [["Low Tide Sprint", "race", "", 3, 1.75, 1], ["Coastline Clock", "clock", "", 3, 1.75, 1], ["Squall Run", "race", "rain", 3, 1.85, 1], ["Dune Launch", "jump", "", 3, 1.9, 1], ["Coastal Knockout", "knock", "", 4, 1.95, 1.1], ["Coral's Beach Final", "race", "", 4, 2.05, 1.6]] },
    { id: "c6", name: "Night Construction", title: "Steel & clay", track: "city", tracks: ["neon", "docks", "city", "city", "city", "city"], art: "city", boss: "rivet", bossCar: "muscle", pay: 2150, rec: [640, 650, 660, 670, 680, 700], names: ["Steel", "Grinder", "Spark", "Torque"],
      ev: [["Night Shift", "race", "night", 3, 1.9, 1], ["Crane Duel", "duel", "night", 3, 1.9, 1], ["Scaffold Leap", "jump", "", 3, 1.95, 1], ["Wet Concrete Knockout", "knock", "rain", 4, 2, 1], ["Midnight Clock", "clock", "night", 3, 2.05, 1.1], ["Rivet's Pro Heat", "race", "night", 4, 2.15, 1.6]] },
    { id: "c7", name: "Slide Street", title: "Sideways is faster", track: "touge", tracks: ["docks", "touge", "docks", "airfield", "touge", "docks"], art: "drift", boss: "nova", bossCar: "slide", pay: 2150, rec: [480, 490, 500, 510, 520, 540], names: ["Skid", "Turbo Tess", "Smokey", "Zigzag"],
      ev: [["Dock Slides", "drift", "", 2, 1.2, 1], ["Mountain Duel", "duel", "", 2, 1.3, 1], ["Harbour Night Drift", "drift", "night", 2, 1.3, 1], ["Runway Sprint", "race", "", 3, 1.4, 1], ["Rain on the Pass", "drift", "rain", 2, 1.4, 1.1], ["Neon Nova Final", "race", "night", 3, 1.5, 1.6]] },
    { id: "c8", name: "The Grand Final", title: "World Championship", track: "stadium", art: "final", boss: "comet", bossCar: "volt", final: true, pay: 8000, rec: [720], names: [], ev: [["The Grand Final", "race", "night", 5, 2.2, 1]] },
    ...TOUR.ch.map(c => ({ ...c, tour: true, rec: c.ev.map((_, i) => c.min + 15 + i*9) })),
  ];
  const tap = (keys, touch) => isTouch ? touch : keys;
  const SCENES = {
    hello: [["bolt", "happy", "Welcome to Bolt's RC Pit! Everybody calls me Grandma Bolt. Even the race stewards."], ["bolt", "smug", "See this Short Course truck? Tuned it myself. It's itching to rip some clay. With you on the trigger."], ["milo", "wow", "Oh, hi! I'm Milo. Chief wrench. I tune motors, swap tires, and only strip bolts on Tuesdays."], ["bolt", "happy", "Open heat starts now at Outlaw RC Park. Every world champ starts at the local dirt track. Ready?"]],
    "c1-1:pre": [["milo", "happy", () => tap("Hold W to pin the throttle. Steer with A and D. That's the whole job!", "Hold the gas button to pin the throttle. Steer with the two arrows. That's the whole job!")], ["milo", "smug", "Hit the big double straight so you stick the landing flat and carry speed."], ["bolt", "happy", "Smooth lines win heats. Go show the park what you've got."]],
    "c1-1:post": [["bolt", "happy", "Clean run! That prize money is yours — you get paid even when you don't win."], ["milo", "happy", "Hit the Garage and drop in a Sport motor. Instant punch off every corner."], ["milo", "smug", "I'll turn the wrenches. You bring the trophies."]],
    "c1-2:pre": [["clover", "smug", "Hey, rookie! I'm Clover. Outlaw RC Park is my home dirt."], ["clover", "happy", "Think your shop truck can keep up with a pro setup? Let's run it 1-on-1."], ["milo", "wow", "She holds the lap record here. Don't blink!"]],
    "c1-3:pre": [["milo", "wow", "Rain's rolling in! Wet clay gets slick fast.", "rain"], ["milo", "happy", "Rain King tires bite right through it — grab them in the Garage. Short on cash? Ease off the throttle before corners.", "rain"]],
    "c1-b:pre": [["clover", "smug", "Made it to the main event. Meet my Monster Truck — built to crush this dirt."], ["milo", "smug", "Big tires, huge torque. Keep your lines tight inside the berms!"], ["clover", "happy", "Lights out, rookie. Eat my rooster tail!"]],
    "c1-b:win": [["clover", "wow", "No way — you beat me on my own home track!"], ["clover", "happy", "Respect, driver. You've got real pace."], ["bolt", "happy", "Best driving I've seen in years. Take these upgraded shocks — softer landings, faster corners."], ["milo", "happy", "Next stop: Desert Canyon! Packing the sand paddles right now."]],
    "c1-b:lose": [["clover", "smug", "Still the champ of Outlaw RC Park! Bring a faster build next time."], ["bolt", "happy", "Super close. Upgrade one part in the Garage and you've got her."]],
    "c2:in": [["milo", "sad", "Bad news. All nine sandwiches are full of sand."], ["bolt", "happy", "Sand is soft and normal tires sink in. Here, take my old sand paddles. They're free."], ["milo", "happy", "Already put them on! You can swap tires in the Garage any time. Swapping costs nothing."]],
    "c2-2:pre": [["bolt", "happy", "This one is all about jumps. Fly far and land on your wheels."], ["bolt", "smug", "Land on your wheels. That's the whole secret. It took me thirty years to find out."]],
    "c2-3:pre": [["cole", "smug", "They call me... Cactus Cole."], ["milo", "wow", "Why?"], ["cole", "sad", "I sat on one."], ["cole", "smug", "...Twice."]],
    "c2-4:pre": [["milo", "wow", "Real street! No sand, no clay. Road slicks are the right tires for this."], ["milo", "happy", "Want to know a trick? In the Garage you can change your gears."], ["milo", "smug", "Long straight roads? Pick top speed. Lots of turns? Pick quick start."]],
    "c2-b:pre": [["cole", "smug", "The sun is high. The sand is hot. And I..."], ["milo", "sad", "He's been doing this for ten minutes."], ["cole", "smug", "...am fast."]],
    "c2-b:win": [["cole", "wow", "You... beat me."], ["cole", "happy", "Keep the road warm for me, kid."], ["milo", "wow", "What does that mean?"], ["cole", "sad", "No idea. It sounded good."]],
    "c2-b:lose": [["cole", "smug", "The desert... wins again."], ["milo", "happy", "He talks slowly, but he drives fast. Check your tires and try again!"]],
    "c3:in": [["milo", "sad", "My nose is frozen. My wrench is frozen. My sandwich is now a hammer."], ["bolt", "happy", "Snow is the slipperiest of all. Snow King tires have little spikes that bite into it. Get some in the Garage."], ["bolt", "smug", "Turn early, turn gently. And no licking the flagpole, Milo."], ["milo", "sad", "Thoo lathe."]],
    "c3-3:pre": [["ivy", "smug", "I'm Ivy Frost. I have never lost on snow. I have never smiled either."], ["milo", "wow", "Not even at puppies?"], ["ivy", "sad", "...Puppies are different."]],
    "c3-5:pre": [["bolt", "happy", "Does the steering feel lazy? A better servo turns the wheels faster."], ["milo", "happy", "The servo is the little motor that steers. I named ours Steve."]],
    "c3-b:pre": [["ivy", "smug", "Everybody slides here. I don't."], ["bolt", "smug", "She drinks hot cocoa before every race. With tiny marshmallows."], ["ivy", "wow", "Who told you that?"]],
    "c3-b:win": [["ivy", "wow", "I slid. I actually slid."], ["ivy", "happy", "That was... fun? Is this what fun feels like?"], ["milo", "wow", "She's smiling! Quick, somebody take a picture!"], ["bolt", "happy", "And the stadium just called. They want you under the big lights."]],
    "c3-b:lose": [["ivy", "smug", "As expected."], ["bolt", "happy", "Snow King tires on? Good parts in? Then it's only a matter of time."]],
    "c4:in": [["max", "happy", "WELCOME TO THE STADIUM! I'M MAX VOLUME!"], ["milo", "sad", "Why are you shouting?"], ["max", "wow", "I'M NOT! THIS IS MY QUIET VOICE!"], ["bolt", "happy", "Lots of people, lots of lights. Take a deep breath. It's still just dirt and a little car."]],
    "c4-3:pre": [["bolt", "happy", () => tap("Time you learned to drift. Hold Space in a turn and the back slides out. Let go and you get a boost.", "Time you learned to drift. Hold the Drift button in a turn and the back slides out. Let go and you get a boost.")], ["milo", "smug", "A longer slide means more points. I tested it on the shop floor. Sorry about the shop floor."]],
    "c4-b:pre": [["max", "smug", "TONIGHT! THE SHOP KID! AGAINST! ME!"], ["max", "happy", "I even brought my own cheering! HAAAAA!"], ["milo", "sad", "That's just you going haaaaa."]],
    "c4-b:win": [["max", "wow", "you won."], ["milo", "wow", "Did he just whisper?"], ["max", "happy", "I WAS SO SURPRISED I FORGOT TO SHOUT! THAT WAS AMAZING!"], ["bolt", "happy", "A whole stadium is cheering for you. How does it feel, racer?"]],
    "c4-b:lose": [["max", "happy", "WHAT A SHOW! COME BACK TOMORROW!"], ["milo", "smug", "Drift in the long turns. You'll come out faster than he does."]],
    "c5:in": [["coral", "happy", "Ahoy! I'm Captain Coral, ruler of this beach!"], ["milo", "smug", "Your eye patch was on the other side yesterday."], ["coral", "wow", "It... travels."], ["bolt", "happy", "The cars are faster out here. Save up for one of the super cars. And put your sand paddles on."]],
    "c5-3:pre": [["coral", "smug", "A storm is coming! Real captains love a storm!"], ["milo", "sad", "A wet street is slippery too. Rain King tires, please."]],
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
    "c8-b:lose": [["comet", "happy", "..."], ["milo", "smug", "I think that means: try again."]], ...TOUR.scenes,
  };
  const GIFTS = {      // given once, after a scene
    "c1-b": { part: "shocks" }, "c2": { tire: "sand" }, "c2-3": { tire: "road" }, "c6-b": { car: "slide" }, "c8-b": { car: "volt", drive: true },
  };

  // ---------- progress ----------
  const obj = o => o && typeof o === "object" && !Array.isArray(o) ? o : {};
  const S = () => { const s = Career.s.story; for (const k of ["seen", "gifts", "tries", "adj", "pace"]) s[k] = obj(s[k]); return s; };
  const MOVED = ["c2-4", "c3-5", "c4-3", "c4-4", "c5-3", "c5-5", "c6-1", "c6-2", "c9-2", "c9-5", "c10-1", "c10-5", "c11-3", "c12-1", "c12-5", "c13-1", "c13-4", "c14-1", "c14-b", "c17-4", "c18-3"];      // v84: from dirt to street and drift. Wins stay, old best laps don't
  const moveOnce = () => { const s = Career.s; if (s.story.mix) return; s.story.mix = 1; for (const id of MOVED) if (s.done[id]) { delete s.done[id].lap; delete s.done[id].score; } Career.save(); };
  const chapters = () => CH.filter(c => (c.tracks || [c.track]).some(t => TRACKS.some(q => q.id === t)));
  const part = n => chapters().filter(c => !!c.tour === (n === 2));      // 1: the way to the Grand Final, 2: Team Zero
  const eid = (c, i) => c.id + "-" + (i === c.ev.length - 1 ? "b" : i + 1);
  const rec = id => obj(Career.s.done[id]), played = id => rec(id).n > 0, won = id => !!rec(id).won, bossId = c => eid(c, c.ev.length - 1);
  const tourOpen = () => !!S().s2 || won("c8-b"), season = () => tourOpen() && S().sea === 2 ? 2 : 1;
  const chOpen = c => { if (c.tour && !tourOpen()) return false; const L = part(c.tour ? 2 : 1), k = L.indexOf(c); return k <= 0 || L.slice(0, k).every(q => won(bossId(q))); };
  const evOpen = (c, i) => { if (!chOpen(c)) return false; let left = 0; for (let k = 0; k < i; k++) if (!played(eid(c, k))) left++; return left <= 1; };      // in order, but one may be skipped
  function current() {                                            // where the story is now
    const L = part(season()), c = L.find(q => !won(bossId(q))); if (!c) return { c: L[L.length - 1], i: L[L.length - 1].ev.length - 1, end: true };
    let i = c.ev.findIndex((e, k) => !played(eid(c, k))); if (i < 0) i = c.ev.length - 1; return { c, i };
  }

  // ---------- one event ----------
  const HAS = t => t === "race" || t === "duel" || typeof EVENT_TYPES !== "undefined" && !!EVENT_TYPES[t];
  const RULE = { race: ["Race", "First over the line wins."], duel: ["Duel", "You against one rival."], clock: ["Beat the clock", "No rivals. Finish before the time runs out."], knock: ["Knockout", "Every lap, the last car is out. Don't be last."], jump: ["Big air", "Long, clean jumps score points."], drift: ["Drift", "Long, smooth slides score points."] };
  const WX = { clear: "Dry", rain: "Rain", snow: "Snowing", night: "Night" }, GROUND = { dirt: "dirt", sand: "sand", snow: "snow", slush: "snow", mud: "mud", wet: "a wet road", road: "road" };
  function carFor(c, i) {                                             // the slide chapter needs a slide car: yours if you are in one, or else your best one
    if (c.ev[i][1] !== "drift" && (c.tour || c.art !== "drift") || SHOP[Career.s.car].cls === "drift") return Career.s.car;
    const own = Object.keys(Career.s.cars).filter(id => SHOP[id].cls === "drift" && Career.exists(id)).sort((a, b) => Career.stats(b).rating - Career.stats(a).rating); return own[0] || Career.s.car;
  }
  // How hard a race is. Rivals are measured against the car you bring: 1 = one lap of your car with the Easy help and only the gas pressed, 0.95 = 5% faster than that.
  // 1. LEAD: every chapter the rivals get faster. 2. edge: a better car than the race asks for still helps, about half at first and less and less.
  // 3. pace: what the game has learned about this player. Steps are chosen so that somebody who keeps playing wins about AIM of the races. 4. After 2 lost tries at one race the rivals slow down a little more with every try, until you win it.
  const TOUR_HELP = { easy: 1, normal: 1.1, pro: 1.12 };          // how much slower a child drives than the Easy help with only the gas pressed
  const AIM = [0.82, 0.82, 0.82, 0.77, 0.77, 0.77, 0.77, 0.77, 0.77, 0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 0.65, 0.65, 0.65], num = v => Number.isFinite(+v) ? +v : 0, lim = (v, a, z) => Math.max(a, Math.min(z, v));
  const boss = (c, i) => i === c.ev.length - 1, no = c => Math.max(0, CH.indexOf(c)), aim = (c, i) => AIM[no(c)] - (boss(c, i) ? 0.08 : 0);
  const lead = (c, i) => 1.05 - 0.005*no(c) - 0.002*i - (boss(c, i) ? 0.006 : 0) + (c.id === "c1" && i < 2 ? 0.03 - 0.015*i : 0);
  const over = (c, i, car) => Career.stats(car).rating - (c.rec[i] || c.rec[0]), edge = d => d < 0 ? Math.max(-60, d) : 120*(1 - Math.exp(-d/240));
  const pace = () => { const s = S(), h = getAssist(); return lim(s.pace[h] == null ? 0.08*lim(num(s.adj[h]), -0.9, 0.8) : num(s.pace[h]), -0.28, 0.22); };      // s.adj: the same idea in older saves
  function skill(c, i) {      // everything except the car: driving help, what we learned, lost tries
    const h = getAssist(), lost = num(S().tries[eid(c, i)]), tr = c.tracks ? c.tracks[i] : c.track, slide = h !== "pro" && (TRACKS.find(t => t.id === tr) || {}).kind === "drift" ? (h === "easy" ? 1.18 : 1.13) : 1;      // on drift tracks the car slides by itself, and a fast car loses more time to that
    return TOUR_HELP[h]*slide*(1 - pace())*(1 + Math.min(0.08, 0.025*Math.max(0, lost - 1)));
  }
  const tourRef = (c, i, car) => Math.exp(0.00045*edge(over(c, i, car)))*skill(c, i);
  function tough(ev) {      // the word on the race card
    const c = ev.chap, i = ev.idx, d = over(c, i, ev.car), p = aim(c, i) + (d < 0 ? Math.max(-60, d)/200 : 0.1*(1 - Math.exp(-d/240))) + Math.min(0.12, 0.05*Math.max(0, num(S().tries[ev.id]) - 1)) - lim(0.95 - Career.fits(ev.car, Career.ground(ev.track, ev.wx)).v, 0, 0.4);      // the wrong tires or springs count too
    return p > 0.76 ? ["Easy", "d1"] : p > 0.61 ? ["Medium", "d2"] : p > 0.49 ? ["Hard", "d3"] : ["Very hard", "d4"];
  }
  // goals without rivals: the car counts too. t: seconds on Easy with only the gas pressed in a car of rating `at`
  const goalTime = (t, at, c, i, car) => Math.round(t*Math.exp(-0.00052*lim(Career.stats(car).rating - at, -150, 500))*lead(c, i)*tourRef(c, i, car)*(1 - slidGain())*2)/2;
  const goalJump = (p, at, c, i, car) => { const d = Career.stats(car).rating - at; return Math.round(p*(1 + 0.0004*lim(d - edge(over(c, i, car)), -100, 300))*(0.86 + 0.006*no(c))/lim(skill(c, i), 0.85, 1.2)/50)*50; };
  // [seconds or points on Easy with only the gas pressed, with a car just good enough for the stop]. Measured with t/goals.py: measure again when a stop, a track or the cars change
  const TOUR_GOAL = { "c9-3": 48.6, "c10-2": 1592, "c10-4": 37.3, "c11-2": 35.3, "c11-4": 837, "c12-2": 1689, "c12-4": 51.6, "c13-2": 1380, "c13-3": 50.8, "c14-3": 831, "c15-2": 54.1, "c17-2": 1560, "c17-3": 52.9, "c18-4": 65.4 };
  // the kind of track, on every race card: so you know which car to bring
  function surf(id) { const t = TRACKS.find(q => q.id === id) || {}, k = t.kind === "drift" ? "drift" : t.theme && THEMES[t.theme].paved ? "street" : "dirt"; return { k, name: { dirt: "Dirt", street: "Street", drift: "Drift" }[k] }; }
  // rivals bring cars that belong there: low cars on a street, slide cars on a drift track
  function onTrack(list, track) { const t = TRACKS.find(q => q.id === track) || {}, all = list.filter(Career.exists); if (!t.theme || !THEMES[t.theme].paved) return all; const L = [...new Set([...(t.kind === "drift" ? [] : all.filter(id => homeSprings(id) === "low")), ...(t.kind === "drift" ? ["slide", "roadster", "wagon", "burnout"] : ["muscle", "night", "turbo", "copper"])])].filter(Career.exists); return L.length > 1 ? L : all; }
  function buildTour(c, i) {
    const e = c.ev[i], id = eid(c, i), last = boss(c, i), x = e[6] || {}, type = HAS(e[1]) ? e[1] : "race", track = c.tracks ? c.tracks[i] : c.track, car = carFor(c, i), ref = tourRef(c, i, car), r0 = lead(c, i), k = part(2).indexOf(c), wx = typeof setWeather === "function" && e[2] || "clear";
    const rivals = [], n = type === "duel" ? 1 : type === "knock" ? 5 : last ? 5 : 4, twin = c.mirror && Career.s.cars[car];
    if (!/clock|jump|drift/.test(type)) for (let q = 0; q < n; q++) { const b = last && !q, list = onTrack(c.cars, track); rivals.push({ name: b ? CAST[c.boss].name : c.names[(q + i) % c.names.length], who: b ? c.boss : undefined, boss: b, color: b ? CAST[c.boss].col : BOT_COLORS[(q*2 + i) % BOT_COLORS.length], car: twin ? car : b ? Career.exists(c.bossCar) ? c.bossCar : "rally" : list[(q + i) % list.length], look: b ? { paint: k + 9, kit: k + 9 } : undefined, skill: Math.min(2.4, 1.7 + 0.07*k), ratio: r0 + q*0.025 }); }
    const g = TOUR_GOAL[id], goal = type === "clock" && g ? goalTime(g, c.rec[i], c, i, car) : type === "jump" && g ? goalJump(g, c.rec[i], c, i, car) : type === "drift" && typeof driftGoal === "function" ? driftGoal(track, e[3], 0.5 - 0.05*Math.max(0, 15 - no(c)) + 0.05*i - (skill(c, i)/(getAssist() === "easy" ? 1.18 : getAssist() === "normal" ? 1.13 : 1) - 1)*0.9) : 0;
    return { id, name: e[0], track, rev: !!c.rev, storm: !!x.storm, laps: e[3], type, wx, prize: Math.round(c.pay*e[5]/10)*10, first: last ? c.bonus || Math.round(c.pay*1.2/50)*50 : 0, car, rivals, goal, adv: ref, min: type === "drift" ? 0 : c.min, boss: last, story: true, chap: c, idx: i, rec: c.rec[i], done: r => finished(c, i, r), back: () => openStory(c, i) };
  }
  function build(c, i) {
    if (c.tour) return buildTour(c, i);
    const e = c.ev[i], id = eid(c, i), last = boss(c, i), want = c.tracks ? c.tracks[i] : c.track, here = t => TRACKS.some(q => q.id === t);
    const track = here(want) ? want : (c.tracks || []).find(here) || c.track, type = HAS(e[1]) ? e[1] : "race", wx = typeof setWeather === "function" && e[2] || "clear", car = carFor(c, i), r0 = lead(c, i), k = Math.min(2, 0.9 + 0.15*no(c)), cars = ["buggy", "rally", "stadium", "truggy", "sct"];
    let rivals = [];
    if (c.final) rivals = [{ who: "comet", car: "volt" }, ...part(1).filter(q => !q.final).reverse().map(q => ({ who: q.boss, car: q.bossCar }))].slice(0, 7).map((r, n) => ({ name: CAST[r.who].name, who: r.who, color: CAST[r.who].col, car: Career.exists(r.car) ? r.car : "rally", skill: k, ratio: r0 + n*0.014, boss: n === 0 }));
    else {
      if (last || type === "duel" && i === 2) rivals.push({ name: CAST[c.boss].name, who: c.boss, color: CAST[c.boss].col, car: Career.exists(c.bossCar) ? c.bossCar : "rally", skill: k, ratio: r0, boss: last });
      const n = type === "duel" ? 1 : type === "knock" ? 4 : id === "c1-1" ? 2 : 3;
      for (let q = rivals.length; q < n; q++) rivals.push({ name: c.names[(q + i) % c.names.length], color: BOT_COLORS[(q*2 + i) % BOT_COLORS.length], car: (list => list[(q + i) % list.length])(c.art === "drift" ? ["slide", "roadster", "wagon"].filter(Career.exists).concat(cars).slice(0, 3) : onTrack(cars, track)), skill: k, ratio: r0 + q*0.025 });
    }
    const goal = goalFor(type, c, i, track, car); if (/clock|jump|drift/.test(type)) rivals = [];
    const prize = Math.round(c.pay*e[5]/10)*10, laps = e[3];
    return { id, name: e[0], track, laps, type, wx, prize, first: last ? Math.round(c.pay*(c.final ? 0.5 : 1.2)/50)*50 : 0, car, rivals, goal, adv: tourRef(c, i, car), boss: last, story: true, chap: c, idx: i, rec: c.rec[i] || c.rec[0], done: r => finished(c, i, r), back: () => openStory(c, i) };
  }
  // seconds for "clock" (gold; bronze is 12% slower), points for "jump" and "drift". Measured: 3 laps with a car of rating 393 on Easy, only holding gas
  const T0 = { farm: 48, desert: 37.8, snow: 36, stadium: 42.4, beach: 55, city: 43.7 }, J0 = { farm: 1065, desert: 1370, snow: 795, stadium: 1350, beach: 1300, city: 830 };
  function goalFor(type, c, i, track, car) {
    const laps = c.ev[i][3]/3;
    if (type === "clock") return T0[track] ? goalTime(T0[track]*laps, 393, c, i, car) : 0;
    if (type === "jump") return J0[track] ? goalJump(J0[track]*laps, 393, c, i, car) : 0;
    if (type === "drift") return typeof driftGoal === "function" ? driftGoal(track, c.ev[i][3], lim(-0.13 + 0.02*i + pace()*1.5 + (getAssist() === "easy" ? 0 : -0.06), -0.22, 0.5)) : 0;
    return 0;
  }
  // every result, also after "Try again": the rivals learn how fast you are. A win makes them a little faster, a loss slower, and a big win or loss counts more. The next try starts with the new numbers
  on("career", d => {
    if (d.why !== "result" || !d.res.ev.story) return; const r = d.res, ev = r.ev, s = S(), p = aim(ev.chap, ev.idx), top = ev.rivals[0], run = typeof EV !== "undefined" && EV.ev === ev && EV.ref;
    const by = run && top && top.ratio && r.time > 0 && ev.type !== "knock" ? 1 - r.time/(run*top.ratio*ev.laps + 1.6) : ev.type === "clock" && ev.goal && r.time > 0 ? 1 - r.time/ev.goal : /jump|drift/.test(ev.type) && ev.goal && r.score >= 0 ? lim(0.25*(r.score/ev.goal - 1), -0.1, 0.1) : 0;      // 0.03: you were 3% faster than the best rival
    s.pace[getAssist()] = +lim(pace() + (r.won ? 0.025*(1 - p) + lim((by - 0.06)*0.4, 0, 0.03) : -0.03*p + lim((by + 0.03)*0.5, -0.04, 0)), -0.28, 0.22).toFixed(4);
    if (r.won) delete s.tries[ev.id]; else s.tries[ev.id] = num(s.tries[ev.id]) + 1;
    Career.save(); const n = build(ev.chap, ev.idx); ev.rivals = n.rivals; ev.goal = n.goal; ev.adv = n.adv;
  });
  // without js/leagues.js + js/events.js there is no pay-out screen: go on by ourselves
  on("career", d => { if (d.why === "result" && d.res.ev.story && typeof careerResults !== "function") { const e = d.res.ev; setTimeout(() => { if (Career.ev === e) Career.next(); }, 3200); } });

  function gift(id) {
    const g = GIFTS[id], s = S(); if (!g || s.gifts[id]) return "";
    if (g.car) {
      if (!Career.exists(g.car)) return "";                          // not in the game yet: ask again later
      s.gifts[id] = 1; const name = carById(g.car).name;
      if (Career.has(g.car)) { const half = SHOP[g.car].price/4; Career.earn(half); return "You already have the " + name + ", so you got " + money(half); }
      Career.giveCar(g.car); if (g.drive) { Career.s.car = g.car; if (typeof me !== "undefined" && !Career.ev) { me.car = g.car; me.color = Career.mine(g.car).color; me.look = { ...Career.mine(g.car).look }; lsSet("rc_car", g.car); lsSet("rc_color", me.color); if (typeof recolorMine === "function") recolorMine(); } Career.save(); } return "New car: " + name;
    }
    s.gifts[id] = 1; const car = Career.s.car, c = Career.mine();
    if (g.tire) { const had = c.tires.includes(g.tire); if (!had) c.tires.push(g.tire); c.tire = g.tire; Career.setQuick(true, car); return had ? "" : "New: " + TIRE_TYPES[g.tire].name; }
    const lv = c.parts[g.part] + 1, p = partById(g.part); if (lv > 3) { Career.earn(250); return "You got " + money(250); }
    c.parts[g.part] = lv; delete c.fit[g.part]; Career.setQuick(true, car); return "New part: " + p.lv[lv] + " " + p.name.toLowerCase();
  }
  let resume = null;                                              // what to go on with when the player comes back from the garage
  function finished(c, i, r) {                                     // "Continue" on the pay-out screen. "Garage" there does the same and then opens the garage: talk when they come back
    show("menu", false); setTimeout(() => { if (PANELS.some(p => p !== "career" && p !== "story" && $(p) && $(p).classList.contains("show")) || state !== "menu") resume = () => after1(c, i, r); else after1(c, i, r); }, 0);
  }
  function after1(c, i, r) {
    const id = eid(c, i), s = S(), boss = i === c.ev.length - 1, no = chapters().indexOf(c) + 1, prize = boss && r && r.won && REWARDS[no] && !s.seen["ho:" + no] ? (s.seen["ho:" + no] = 1, Career.reward(no), REWARDS[no]) : null; if (r && r.first && id === "c8-b") { s.sea = 2; Career.save(); }
    const go = () => { const n = current(); if (r && r.first && boss) { if (n.end || c.final) openHome(); else openStory(n.c, n.i); } else openStory(c, n.c === c ? n.i : i); }; if (!r) return go();
    const key2 = boss ? id + (r.won ? ":win" : ":lose") : id + ":post";
    if (boss && !r.won) { SCENES[key2] && s.tries[id] <= 2 ? talk(SCENES[key2], c, go) : go(); }
    else once(key2, c, () => { const g = r.won || !boss ? gift(id) : ""; if (g) note(g); prize ? handOver(no, go) : go(); });
  }
  function once(k, c, then) { const s = S(), L = SCENES[k]; if (!L || s.seen[k]) return then(); s.seen[k] = 1; Career.save(); const wet = typeof setWeather === "function", lines = L.filter(l => !l[3] || wet); lines.length ? talk(lines, c, then) : then(); }

  // ---------- screens ----------
  const add = (id, label, html) => { const d = document.createElement("div"); d.id = id; d.className = "overlay panel"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", label); d.innerHTML = html; document.body.appendChild(d); d.addEventListener("keydown", e => { if (e.key !== "Escape" && e.target.closest("button,input")) e.stopPropagation(); }); return d; };
  const home = add("career", "Career", `<div class="sheet"></div><span class="cash plate"></span><div class="mycar"></div>`), map = add("story", "Story map", `<div class="sheet"></div>`), say = add("talk", "Story", "");
  PANELS.push("career", "story");
  let view = "", chap = null, sel = 0, room = null;                 // view: "home", "map", "card"
  // show the career car behind the home screen instead of the Quick Race car
  function showroom(on, use) {
    if (on) { if (!room) room = { car: me.car, color: me.color, look: me.look }; const id = use || (Career.exists(Career.s.car) ? Career.s.car : "sct"), m = Career.mine(id); const same = me.car === id && me.color === m.color && JSON.stringify(me.look) === JSON.stringify(m.look); if (!same) { me.car = id; me.color = m.color; me.look = { ...m.look }; recolorMine(); } }
    else if (room) { const r = room; room = null; if (me.car !== r.car || me.color !== r.color || me.look !== r.look) { me.car = r.car; me.color = r.color; me.look = r.look; recolorMine(); } }
  }
  function close() { show("career", false); show("story", false); view = ""; showBox = null; showroom(false); }
  function toMenu() { resume = null; close(); show("menu", true); const b = $("bCareer"); if (b) b.focus({ preventScroll: true }); }
  const leave = fn => () => { close(); fn(); };
  const toGarage = (f, id) => { resume = f; close(); id ? openGarage(id) : openGarage(); };
  const bind = (root, m) => { for (const q in m) for (const b of root.querySelectorAll(q)) b.onclick = m[q]; };
  function note(t) { const d = document.createElement("div"); d.className = "stnote"; d.setAttribute("role", "status"); d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 3600); }

  function openHome() {
    if (state !== "menu") leaveAll(); if (resume) { const f = resume; resume = null; show("menu", false); return f(); }
    if (won("c6-b")) gift("c6-b"); if (won("c8-b")) gift("c8-b");      // presents that were not in the game yet
    if (S().news) { const s = S(); s.sea = 2; s.seen.hello = 1; delete s.news; Career.save(); view = "home"; showBox = null; showroom(true); renderHome(); show("menu", false); show("story", false); show("career", true); return talk(SCENES.news, null, openHome); }
    show("menu", false); show("story", false); view = "home"; showBox = null; showroom(true); renderHome(); show("career", true);
    once("hello", null, () => { const b = home.querySelector(".btn.hot"); if (b) b.focus({ preventScroll: true }); });
  }
  function renderHome() {
    const n = current(), ev = build(n.c, n.i), L = chapters(), car = carById(Career.s.car), st = Career.stats(Career.s.car), doors = [["map", "Story map", "Chapter " + (L.indexOf(n.c) + 1) + " of " + L.length, () => openStory()]];
    if (typeof openGarage === "function") doors.push(["garage", "Garage", "Parts, cars, colors", leave(() => openGarage())]);
    if (typeof openLeagues === "function") doors.push(["cup", "Leagues", "Win cups", leave(() => openLeagues())]);
    if (typeof openDrift === "function") doors.push(["drift", "Drift", "Slide for points", leave(() => openDrift())]);
    if (typeof openDrag === "function") doors.push(["drag", "Drag Strip", "66, 132 and 330 feet", leave(() => openDrag(true))]);
    if (typeof openDaily === "function") doors.push(["day", "Daily challenge", "New every day", leave(() => openDaily())]);
    const box = home.querySelector(".sheet");
    box.innerHTML = `<div class="hd"><h2>Career</h2><label class="team"><span>Team name</span><input type="text" id="teamName" maxlength="18" autocomplete="off" spellcheck="false" enterkeyhint="done"></label></div>
      <button class="btn hot nextup">${portrait(n.c.boss, "smug", "bg")}<span><small>${n.end ? "You are the champion. Race it again:" : "Next race"}</small><b>${esc(ev.name)}</b><em>${esc(n.c.name)}, ${RULE[ev.type][0].toLowerCase()}</em></span></button>
      <div class="doors">${doors.map((d, i) => `<button class="mode" data-d="${i}">${I(d[0])}<span><b>${d[1]}</b><small>${d[2]}</small></span></button>`).join("")}</div>
      <div class="acts"><button class="btn quiet bk">${I("back")}Main menu</button></div>`;
    const inp = $("teamName"); inp.value = Career.s.team;
    inp.onchange = () => { const v = inp.value.replace(/\s+/g, " ").trim().slice(0, 18); Career.s.team = !v || (typeof nameBad === "function" ? nameBad(v) : RUDE.test(v.replace(/[\s._\-*]/g, ""))) ? "Team Rush" : v; inp.value = Career.s.team; Career.save(); };
    inp.onkeydown = e => { if (e.key === "Enter") inp.blur(); e.stopPropagation(); };
    bind(box, { ".nextup": () => openCard(n.c, n.i), ".bk": toMenu }); for (const b of box.querySelectorAll("[data-d]")) b.onclick = doors[+b.dataset.d][3];
    home.querySelector(".mycar").innerHTML = `<b>${esc(car.name)}</b><span>Rating <strong>${st.rating}</strong></span>`; cash();
  }
  function cash() { for (const r of [home, map]) for (const c of r.querySelectorAll(".cash")) c.textContent = money(Career.s.money); }
  on("career", d => { if (d.why !== "save") return; cash(); if (view === "home") { showroom(true); const m = home.querySelector(".mycar strong"); if (m) m.textContent = Career.stats(Career.s.car).rating; } });

  // ---------- the chapter map ----------
  const NODES = { wide: [[0.09, 0.64], [0.245, 0.30], [0.40, 0.66], [0.555, 0.30], [0.715, 0.66], [0.89, 0.42]], tall: [[0.27, 0.87], [0.73, 0.75], [0.27, 0.605], [0.73, 0.46], [0.27, 0.315], [0.66, 0.145]] };
  const ART = {
    farm: { land: "#476a38", dark: "#3b592e", light: "#567d44", road: "#946136", edge: "#6b4322", things: ["tree", "tyres", "flags", "lamp", "stand", "cones"] },
    desert: { land: "#d9b076", dark: "#c99c60", light: "#e5c390", road: "#a85f39", edge: "#874626", things: ["cactus", "mesa", "rock", "cactus", "rock", "bush2"] },
    snow: { land: "#dfe8ef", dark: "#cbd8e3", light: "#f3f7fa", road: "#7a5638", edge: "#b4c6d4", things: ["pine", "pine", "pine", "cabin", "rock2", "snowman"] },
    stadium: { land: "#5b3f5e", dark: "#4b3350", light: "#6d4c6c", road: "#b07f4d", edge: "#7d5633", things: ["lamp", "stand", "flags", "tyres", "lamp", "stand"] },
    beach: { land: "#ecd29a", dark: "#dcbd7e", light: "#f6e3b8", road: "#b98b52", edge: "#97703c", sea: "#2f9fb0", things: ["palm", "palm", "ship", "brolly", "rock", "chest"] },
    city: { land: "#2c3340", dark: "#232936", light: "#374050", road: "#6b5a49", edge: "#4a3e33", things: ["crane", "cones", "digger", "house", "cones", "lamp"] },
    drift: { land: "#28243c", dark: "#1f1c30", light: "#342f4e", road: "#4a4a58", edge: "#ff4fd8", things: ["boxes", "tyres", "lamp", "boxes", "cones", "house"] },
    ...TOUR.art,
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
    if (state !== "menu") leaveAll(); if (c && chOpen(c) && S().sea !== (c.tour ? 2 : 1)) { S().sea = c.tour ? 2 : 1; Career.save(); } const n = current(); chap = c && chOpen(c) ? c : n.c; sel = i ?? (chap === n.c ? n.i : 0);
    show("menu", false); show("career", false); view = "map"; renderMap(); show("story", true); focusNode();
    once(chap.id + ":in", chap, () => { const g = gift(chap.id); if (g) note(g); focusNode(); });
  }
  const focusNode = () => setTimeout(() => { const b = map.querySelector(".go1") || map.querySelector(".nd.open"); if (b && view === "map" && !say.classList.contains("show")) b.focus({ preventScroll: true }); }, 40);
  function renderMap() {
    const all = chapters(), L = part(chap.tour ? 2 : 1), n = current(), box = map.querySelector(".sheet"), here = n.c === chap && !n.end, beaten = won(bossId(chap)); map.classList.remove("card");
    box.innerHTML = `<header><button class="ib bk" aria-label="Back">${I("back")}</button><div class="ttl"><h2>${esc(chap.name)}</h2><p>${esc(chap.title)}</p></div>${tourOpen() ? `<div class="seas" role="group" aria-label="Part of the story">${[1, 2].map(q => `<button data-s="${q}" class="${(chap.tour ? 2 : 1) === q ? "on" : ""}" aria-pressed="${(chap.tour ? 2 : 1) === q}">${q === 1 ? "1–8" : "9–18"}</button>`).join("")}</div>` : ""}<nav aria-label="Chapters">${L.map((c, i) => `<button class="pip${c === chap ? " on" : ""}${won(bossId(c)) ? " won" : ""}" data-c="${i}" ${chOpen(c) ? "" : "disabled"} aria-label="${chOpen(c) ? esc(c.name) : "Closed"}" title="${chOpen(c) ? esc(c.name) : "Beat the boss before this one"}">${chOpen(c) ? c.final || c.id === "c18" ? I("cup") : all.indexOf(c) + 1 : I("lock")}</button>`).join("")}</nav><span class="cash plate"></span></header>
      <div class="field"></div>
      <footer><div class="who">${portrait(chap.boss, beaten ? "happy" : "smug")}<p><b>${esc(CAST[chap.boss].name)}</b><span>${beaten ? "Beaten! You can race here again any time." : esc(CAST[chap.boss].role)}</span></p></div>${typeof openGarage === "function" ? `<button class="btn gar">${I("garage")}Garage</button>` : ""}${here ? `<button class="btn hot go1">Next: ${esc(chap.ev[n.i][0])}</button>` : beaten && !n.end ? `<button class="btn hot go1 fwd">Go to ${esc(n.c.name)}</button>` : ""}</footer>`;
    bind(box, { ".bk": openHome, ".gar": () => toGarage(() => openStory(chap)), ".go1": () => here ? openCard(chap, n.i) : openStory(n.c, n.i) });
    for (const b of box.querySelectorAll(".pip")) b.onclick = () => openStory(L[+b.dataset.c]);
    for (const b of box.querySelectorAll(".seas button")) b.onclick = () => { S().sea = +b.dataset.s; Career.save(); openStory(); };
    cash(); drawField();
  }
  function drawField() {
    const f = map.querySelector(".field"); if (!f || view !== "map") return; const n = current(), L = chapters(), chNum = L.indexOf(chap) + 1, trk = TRACKS.find(t => t.id === chap.track) || TRACKS[0], acc = CAST[chap.boss].col || "#ff6a1f";
    f.style.setProperty("--acc", acc);
    f.style.background = "";
    const cleared = chap.ev.filter((_, i) => won(eid(chap, i))).length;
    const total = chap.ev.length;
    const segs = chap.ev.map((_, i) => {
      const id = eid(chap, i), w1 = won(id), next = n.c === chap && n.i === i && !n.end;
      return `<i class="${w1 ? "done" : next ? "cur" : ""}"></i>`;
    }).join("");
    const banner = `<div class="f1-banner"><div class="f1-meta"><span class="f1-tag">ROUND ${chNum < 10 ? "0" + chNum : chNum}</span><span class="f1-sub">${esc(trk.name)}<small>NITRO CHAMPIONSHIP MAP</small></span></div><div class="f1-prog"><div class="f1-segs">${segs}</div><span class="f1-cnt">${cleared}/${total} CLEARED</span></div></div>`;

    // S-curve F1/street-racing road waypoints (snakes 1->2->3 across top, hairpin right, 4->5->6 across bottom)
    const snakeOrder = total <= 3 ? chap.ev.map((_, i) => i) : [0, 1, 2, 5, 4, 3].filter(i => i < total);
    const roadSvg = total === 1
      ? `<svg class="map-road" viewBox="0 0 1200 320" preserveAspectRatio="none" aria-hidden="true">
          <path class="road-curb" d="M 60 160 H 1140"/>
          <path class="road-asphalt" d="M 60 160 H 1140"/>
          <path class="road-dash" d="M 60 160 H 1140"/>
          <path class="road-glow" d="M 60 160 H 600"/>
        </svg>`
      : (() => {
          // Full S-curve path connecting (180,130)->(600,130)->(1020,130) -> hairpin (1155,270) -> (1020,410)->(600,410)->(180,410)
          const full = "M 60 130 L 1020 130 C 1165 130, 1165 410, 1020 410 L 140 410";
          const openMax = chap.ev.reduce((m, _, i) => evOpen(chap, i) ? i : m, 0);
          const pct = Math.max(0.08, Math.min(1, (openMax + 0.5) / total));
          return `<svg class="map-road" viewBox="0 0 1200 540" preserveAspectRatio="none" aria-hidden="true">
            <path class="road-curb" d="${full}"/>
            <path class="road-asphalt" d="${full}"/>
            <path class="road-dash" d="${full}"/>
            <path class="road-glow" d="${full}" pathLength="100" stroke-dasharray="${(pct * 100).toFixed(1)} 100"/>
            <g class="road-check" transform="translate(86,102)"><rect width="12" height="56" fill="#fff"/><rect y="0" width="6" height="14" fill="#111"/><rect x="6" y="14" width="6" height="14" fill="#111"/><rect y="28" width="6" height="14" fill="#111"/><rect x="6" y="42" width="6" height="14" fill="#111"/></g>
          </svg>`;
        })();

    const makeCard = (i) => {
      const e = chap.ev[i], id = eid(chap, i), o = evOpen(chap, i), boss = i === total - 1, d = rec(id), w1 = won(id), next = n.c === chap && n.i === i && !n.end, t = HAS(e[1]) ? e[1] : "race", wx = e[2] || "clear", prize = Math.round(chap.pay * e[5]);
      const bTxt = esc(String(d.best)), kind = (typeof EVENT_TYPES !== "undefined" && EVENT_TYPES[t] && EVENT_TYPES[t].name) || (RULE[t] && RULE[t][0]) || "Race";
      const badge = w1 ? `<span class="st won">${I("check")}P1</span>` : next ? `<span class="st nxt">NEXT ▶</span>` : played(id) ? `<span class="st best">${bTxt}${ordinal(d.best)}</span>` : !o ? `<span class="st lk">${I("lock")}</span>` : `<span class="st op">OPEN</span>`;
      const sf = surf(chap.tracks ? chap.tracks[i] : chap.track), stopNum = boss ? "BOSS" : "0" + (i + 1);
      const heat = boss ? "MAIN EVENT" : "STOP 0" + (i + 1);
      return `<button class="nd ${o ? "open" : "shut"}${boss ? " boss" : ""}${w1 ? " won" : played(id) ? " tried" : ""}${next ? " next" : ""}" data-i="${i}" style="--ord:${i}" ${o ? "" : "disabled"} aria-label="${esc(e[0])}, ${o ? w1 ? "won" : played(id) ? "best place " + bTxt : "open" : "closed"}">
        <span class="pin">${stopNum}</span>
        <div class="nd-top"><em class="heat">${heat}</em><span class="surf ${sf.k}">${sf.name}</span>${wx !== "clear" ? `<span class="wx">${I(wx)}${esc(WX[wx])}</span>` : ""}${badge}</div>
        <div class="nd-mid"><i class="nd-ic">${boss ? portrait(chap.boss, w1 ? "happy" : "smug") : o ? I(t) : I("lock")}</i><div class="nd-txt"><b>${esc(e[0])}</b><small>${esc(kind)} · ${e[3]} laps</small></div></div>
        <div class="nd-bot"><span class="pz">${money(Math.round(prize*Career.cutOf(id)/5)*5)}</span>${boss && !w1 ? `<span class="btag">BOSS SHOWDOWN</span>` : ""}</div>
      </button>`;
    };

    const cards = snakeOrder.map(makeCard).join("");
    f.innerHTML = `<div class="circuit-bg" aria-hidden="true">${trackSvg(trk)}</div>${banner}<div class="map-stage${total === 1 ? " single" : ""}">${roadSvg}<div class="evgrid${total === 1 ? " single" : ""}">${cards}</div></div>`;
    for (const b of f.querySelectorAll(".nd")) b.onclick = () => openCard(chap, +b.dataset.i);
  }
  let rsRaf = 0; addEventListener("resize", () => { if (view !== "map" || rsRaf) return; rsRaf = requestAnimationFrame(() => { rsRaf = 0; if (view === "map") drawField(); }); });

  // ---------- the race card ----------
  function openCard(c, i) {
    moveOnce();
    if (state !== "menu") leaveAll(); chap = c; sel = i; const from = view === "home" ? "home" : "map"; show("menu", false); show("career", false); view = "card"; map.dataset.from = from; renderCard(); show("story", true);
    setTimeout(() => { const b = map.querySelector(".run"); if (b) b.focus({ preventScroll: true }); }, 40);
  }
  function tireHint(ev) {
    const own = Career.s.cars[ev.car]; if (ev.type === "drift") return own.tire === "drift" ? { t: "Drift King", d: "Best for drifting." } : own.tires.includes("drift") ? { t: TIRE_TYPES[own.tire].name, d: "Drift King tires slide further.", b: "Put them on", f: () => { Career.buyTire(ev.car, "drift"); renderCard(); } } : { t: TIRE_TYPES[own.tire].name, d: "Drift King tires slide further. " + money(TIRE_TYPES.drift.price) + " in the Garage." };
    const g = Career.ground(ev.track, ev.wx), car = Career.s.cars[ev.car], sp = bestSprings(car.springSets, !!ROUGH[g]);
    if (ROUGH[g] && car.springs === "low") return sp !== "low" ? { t: "Low springs", d: "Too low for " + GROUND[g] + ". It will scrape.", b: "Tall ones on", f: () => { Career.fitSprings(ev.car, sp); renderCard(); } } : { t: "Low springs", d: "This car is too low for " + GROUND[g] + ". Tall springs are " + money(springPrice(ev.car)) + " in the Garage, or take a dirt car." };
    const best = Object.keys(TIRE_TYPES).sort((a, b) => TIRE_TYPES[b].on[g] - TIRE_TYPES[a].on[g])[0], T1 = TIRE_TYPES[best], now = TIRE_TYPES[car.tire];
    if (car.tire === best) return { t: now.name, d: "Just right for " + GROUND[g] + "." };
    if (car.tires.includes(best)) return { t: now.name, d: T1.name + " are better on " + GROUND[g] + ".", b: "Put them on", f: () => { Career.buyTire(ev.car, best); renderCard(); } };
    if (T1.on[g] - now.on[g] < 0.04) return { t: now.name, d: "Fine for " + GROUND[g] + "." };
    return { t: now.name, d: T1.name + " grip better on " + GROUND[g] + ". " + money(tirePrice(ev.car, best)) + " in the Garage." };
  }
  // your own cars that belong on this track, the best one first. The car you are in is always in the list
  const fitKind = id => ({ dirt: "dirt", drift: "drift" })[SHOP[id].cls] || (homeSprings(id) === "low" ? "street" : "dirt");
  function carPicks(ev) {
    const k = surf(ev.track).k, rate = id => Career.stats(id).rating, all = Object.keys(SHOP).filter(Career.exists), fit = all.filter(id => Career.has(id) && fitKind(id) === k).sort((a, b) => rate(b) - rate(a)), next = all.filter(id => !Career.has(id) && fitKind(id) === k && SHOP[id].price > 0 && !SHOP[id].crate && !SHOP[id].vip).sort((a, b) => SHOP[a].price - SHOP[b].price)[0];
    return { k, fit, list: fit.includes(ev.car) ? fit : [ev.car, ...fit], next };
  }
  function pickCar(id) {
    if (!Career.has(id)) return; Career.s.car = id; Career.save();
    const at = map.querySelector(".picks ul"), x = at ? at.scrollLeft : 0, y = map.querySelector(".info").scrollTop; renderCard(); const ul = map.querySelector(".picks ul"), b = ul && ul.querySelector(".on"); map.querySelector(".info").scrollTop = y; if (ul) { ul.scrollLeft = x; } if (b) b.focus({ preventScroll: true });
  }
  function picksHtml(ev) {
    const P = carPicks(ev), nm = surf(ev.track).name.toLowerCase();
    return `<div class="picks"><h3>Pick your car<small>${P.fit.length ? `Your ${nm} cars` : `You have no ${nm} car yet`}</small></h3><ul>${P.list.map(id => `<li><button type="button" class="pk${id === ev.car ? " on" : ""}" data-car="${id}" aria-pressed="${id === ev.car}"><i style="color:${esc(Career.s.cars[id].color || "#fff")}">${CAR_SVG(id, Career.s.cars[id])}</i><span>${esc(carById(id).name)}</span><b>${Career.stats(id).rating}</b>${id === P.fit[0] && P.fit.length > 1 ? "<em>Best</em>" : ""}</button></li>`).join("")}${!P.fit.length && P.next ? `<li><button type="button" class="pk get" data-get="${P.next}"><i>${CAR_SVG(P.next)}</i><span>${esc(carById(P.next).name)}</span><b>${money(SHOP[P.next].price)}</b><em>Garage</em></button></li>` : ""}</ul></div>`;
  }
  function renderCard() {
    const ev = build(chap, sel), id = ev.id, d = rec(id), track = TRACKS.find(t => t.id === ev.track), st = Career.stats(ev.car), th = tireHint(ev), RT = typeof EVENT_TYPES !== "undefined" && EVENT_TYPES[ev.type] || {}, low = ev.rec - st.rating, hard = tough(ev), pct = v => Math.max(4, Math.min(100, (v - 250)/11)), box = map.querySelector(".sheet");
    const no = chapters().indexOf(chap) + 1, W = REWARDS[no], prizes = W ? [...(W.part ? [W.name] : []), W.paint + " paint", W.kit + " body kit"] : [], shut = ev.min > st.rating, story = STOPS[id];
    const goal = ev.goal ? ev.type === "clock" ? `Finish in <b>${fmt(ev.goal)}</b>` : `Get <b>${ev.goal.toLocaleString("en-US")}</b> points` : "";
    map.classList.add("card");
    box.innerHTML = `<header><button class="ib bk" aria-label="Back">${I("back")}</button><div class="ttl"><h2>${esc(ev.name)}</h2><p>${esc(track.name)}${ev.rev ? ", backwards" : ""}</p></div>${story ? `<button class="btn tale" aria-label="Story">${icon("book")}Story</button>` : ""}<span class="cash plate"></span></header>
      <div class="cd"><section class="shape" style="--land:${ART[chap.art].land};--dk:${ART[chap.art].dark}"><div class="trk">${trackSvg(track)}</div><div class="win"><p class="carname"><b>${esc(carById(ev.car).name)}</b><small>Drag to turn it</small></p></div><ul><li class="surf ${surf(ev.track).k}">${surf(ev.track).name}</li><li>${I("race")}${ev.laps} laps</li><li>${I(ev.wx)}${ev.storm ? "Storm" : WX[ev.wx]}</li><li class="diff ${hard[1]}">${icon("flag")}${hard[0]}</li></ul></section>
      <section class="info"><div class="rule">${I(ev.type)}<p><b>${esc(RT.name || RULE[ev.type][0])}</b><span>${esc(RT.how || RULE[ev.type][1])}</span></p></div>
        ${picksHtml(ev)}
        ${goal ? `<p class="goal">${goal}</p>` : `<ul class="riv">${ev.rivals.map(r => `<li class="${r.boss ? "boss" : ""}">${r.who ? portrait(r.who, "smug") : `<i style="color:${r.color}">${CAR_SVG(r.car)}</i>`}<span>${esc(r.name)}</span></li>`).join("")}</ul>`}
        <dl><div class="pz"><dt>Prize</dt><dd>${money(Math.round(ev.prize*Career.cutOf(id)/5)*5)}${ev.first && !d.won ? `<small>plus ${money(ev.first)} for beating ${esc(CAST[chap.boss].name)}</small>` : d.won ? `<small>You won this one already</small>` : ""}${ev.boss && prizes.length ? `<small class="gets">${d.won ? "You have" : "You also win"}: ${esc(prizes.join(", "))}</small>` : ""}</dd></div>
        <div class="rt"><dt>Your car</dt><dd><b class="${shut || low > 25 ? "low" : ""}">${st.rating}</b><span class="bar"><i style="width:${pct(st.rating)}%"></i><u style="left:${pct(ev.rec)}%"></u></span><small>${esc(carById(ev.car).name)}. ${shut ? "Too slow for this race: you need <strong>" + ev.min + "</strong>. Put new parts on, or take a better car." : low > 60 ? "This will be hard. New parts will help." : low > 25 ? "One more part would help." : "Good for this race."} <em>Aim for ${ev.rec}</em></small></dd></div>
        <div class="ti"><dt>Tires</dt><dd>${esc(th.t)}<small>${esc(th.d)}</small>${th.b ? `<button class="btn sm swap">${th.b}</button>` : ""}</dd></div></dl></section></div>
      <footer><button class="btn quiet bk">Back</button>${typeof openGarage === "function" ? `<button class="btn gar">${I("garage")}Garage</button>` : ""}${shut ? `<button class="btn hot run" disabled>${icon("lock")}Rating ${ev.min}</button>` : `<button class="btn hot run">Race</button>`}</footer>`;
    bind(box, { ".bk": back, ".gar": () => toGarage(() => openCard(chap, sel)), ".swap": th.f, ".run": () => run(chap, sel), ".pk[data-car]": e => pickCar(e.currentTarget.dataset.car), ".get": e => toGarage(() => openCard(chap, sel), e.currentTarget.dataset.get), ".tale": () => tell(id, ev) }); cash();
    showroom(true, ev.car); const win = showBox = box.querySelector(".win"); let px = 0, py = 0;      // the panel is a window: the real car stands behind it
    win.onpointerdown = e => { px = e.clientX; py = e.clientY; win.setPointerCapture(e.pointerId); turner(true); }; win.onpointermove = e => { if (!win.hasPointerCapture(e.pointerId)) return; turner(true, e.clientX - px, e.clientY - py); px = e.clientX; py = e.clientY; }; win.onpointerup = win.onpointercancel = () => turner(false);
    const row = box.querySelector(".picks ul"), at = row && row.querySelector(".on"); if (at) row.scrollLeft = at.offsetLeft - row.offsetLeft - 60; if (row) row.onwheel = e => { if (row.scrollWidth > row.clientWidth && !e.deltaX) { row.scrollLeft += e.deltaY; e.preventDefault(); } };
    if (story && !S().seen["s:" + id]) tell(id, ev);
  }
  function back() { if (view === "card") { map.dataset.from === "home" ? openHome() : openStory(chap, sel); } else if (view === "map") openHome(); else if (view === "home") toMenu(); }
  // the pop-up with the story of a stop. Opens by itself the first time
  const pop = document.createElement("div"); pop.id = "tale"; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-modal", "true"); pop.hidden = true; document.body.appendChild(pop); let popEnd = null;
  function popUp(html, then) { pop.innerHTML = `<div class="tl">${html}</div>`; pop.hidden = false; home.inert = map.inert = true; popEnd = then; const b = pop.querySelector(".btn.hot"); setTimeout(() => { if (!pop.hidden && b) b.focus({ preventScroll: true }); }, 40); }
  function popShut() { if (pop.hidden) return; const f = popEnd; popEnd = null; pop.hidden = true; pop.innerHTML = ""; home.inert = map.inert = false; if (f) f(); }
  function tell(id, ev) {
    const [who, txt] = STOPS[id], c = CAST[who], s = S(); if (!s.seen["s:" + id]) { s.seen["s:" + id] = 1; Career.save(); }
    pop.setAttribute("aria-label", ev.name); pop.style.setProperty("--c", c.col);
    popUp(`${portrait(who, "happy")}<div><small>${ev.boss ? "Boss race" : "Stop " + (ev.idx + 1)}</small><h3>${esc(ev.name)}</h3><p>${esc(txt)}</p><em>${esc(c.name)}</em><button class="btn hot ok">Got it</button></div>`, () => { const b = map.querySelector(".run:not(:disabled)") || map.querySelector(".gar"); if (b && view === "card") b.focus({ preventScroll: true }); });
    pop.querySelector(".ok").onclick = popShut;
  }
  // what the boss hands over
  function handOver(no, then) {
    const w = REWARDS[no], car = Career.s.car, p = w.part && partById(w.part), swatch = `<i class="hs" style="--no:${no}">${CAR_SVG(car)}</i>`; pop.setAttribute("aria-label", "You won"); pop.style.setProperty("--c", "#ffc93c");
    popUp(`<div class="ho"><small>Chapter ${no} is yours</small><h3>You won ${w.part ? "three" : "two"} things!</h3><ul>${p ? `<li>${icon("gear")}<span><b>${esc(w.name)}</b>Makes the ${esc((p.short || p.name).toLowerCase())} better on every car you own</span></li>` : ""}<li>${icon("flag")}<span><b>${esc(w.paint)}</b>New paint job</span></li><li>${icon("car")}<span><b>${esc(w.kit)}</b>New body kit</span></li></ul><div class="acts"><button class="btn hot wear">Put them on my ${esc(carById(car).name)}</button><button class="btn ok">Later</button></div></div>`, then);
    pop.querySelector(".ok").onclick = popShut; pop.querySelector(".wear").onclick = () => { Career.wear(car, "paint", no); Career.wear(car, "kit", no); popShut(); };
  }
  pop.addEventListener("keydown", e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); popShut(); } else if (e.target.closest("button")) e.stopPropagation(); });
  function run(c, i) { if (lines || view !== "card") return; once(eid(c, i) + ":pre", c, () => { close(); Career.start(build(c, i)); }); }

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
  addEventListener("keydown", e => { if (e.key !== "Escape" || e.defaultPrevented) return; if (!pop.hidden) { e.preventDefault(); e.stopImmediatePropagation(); popShut(); } else if (lines) { e.preventDefault(); e.stopImmediatePropagation(); endTalk(); } else if (PANELS.some(p => p !== "career" && p !== "story" && $(p)?.classList.contains("show"))) return; else if (view) { e.preventDefault(); e.stopImmediatePropagation(); if (document.activeElement && document.activeElement.id === "teamName") document.activeElement.blur(); else back(); } });

  // ---------- main menu button ----------
  const btn = $("bCareer");
  if (btn) btn.onclick = () => { if ($("bPublic").disabled || !readName()) return; initAudio(); openHome(); };
  return { CH, CAST, SCENES, TOUR_GOAL, part, season, tell, handOver, tourOpen, open: openHome, openStory, openCard, talk, portrait, current, chapters, build, tough, lead, pace, gift, eid, played, won, shut() { lines = after = null; say.classList.remove("show"); for (const p of [home, map]) p.inert = false; popEnd = null; if (!pop.hidden) popShut(); close(); }, get view() { return view; } };
})();
function openCareer() { Story.open(); }
