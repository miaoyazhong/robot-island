/* =============================================================
   ROBOT DREAM ISLAND
   A futuristic floating-robot island, built with HTML + CSS +
   JavaScript + Three.js.

   HOW TO PLAY
     - Press the ARROW KEYS (or WASD) to walk around the island.
     - Walk into a glowing energy crystal to collect it.
     - Collect every crystal to win!
     - Press R to restart.

   HOW THIS FILE IS ORGANISED
     [ CUSTOMIZE ] = safe, fun parts. Change numbers, colours and
                     positions here, then refresh the page.
     [ GAME CODE ] = the machinery. You can leave it alone, or
                     read it slowly when you are curious.

   Everything is built from simple shapes: boxes, spheres, cones,
   cylinders and chunky "low-poly" balls. No 3D models needed!

   The island is a floating mechanical platform. The energy core
   glows in the middle, robot helpers wait nearby, and glowing
   crystals are scattered around for you to collect.
   ============================================================= */


/* =============================================================
   [ CUSTOMIZE ] 1. SETTINGS
   Try changing one number at a time. Save, then refresh the page.
   ============================================================= */
const CONFIG = {
  islandRadius: 18,        // how wide the playable platform is
  groundHeight: 1,         // the height of the metal floor
  walkLimit: 16.5,         // how far from the middle you may walk
  moveSpeed: 0.13,         // walking speed (bigger = faster)
  playerFacesMoveDirection: true, // robot model looks where it walks (look only)
  crystalPickupDistance: 1.5, // how close you must be to grab a crystal
  crystalSpinSpeed: 0.03,  // how fast a crystal turns
  crystalBobHeight: 0.22,  // how much a crystal floats up and down
  crystalReward: 5,        // energy points for each crystal you collect
  vehicleMinHeight: 2.5,   // resting hover height above an island surface
  // --- Flight (seamless flying between islands) ---
  flightAccel: 22,         // how quickly the vehicle speeds up (units/sec^2)
  flightDecel: 16,         // how quickly it slows when no key is pressed
  flightMaxSpeed: 30,      // top forward/backward speed
  flightTurnSpeed: 2.2,    // how fast Left / Right turn it (radians per second)
  flightRiseSpeed: 14,     // how fast W / S climb / dive (units per second)
  flightMaxHeight: 140,    // highest you can fly above the ground
  flightBoundary: 320,     // how far from world centre you may fly
  trailCount: 40,          // how many engine trail particles to keep
  // --- Automatic landing ---
  autoLandMaxSpeed: 12,    // must be slower than this to auto-land
  autoLandMaxHeight: 14,   // must be lower than this (above surface) to auto-land
  autoLandDuration: 2.2,   // seconds for the automatic landing sequence
  cameraHeight: 11,        // how high the camera floats above you
  cameraDistance: 21,      // how far the camera sits behind you
  cameraSmoothness: 0.08,  // 0.01 = very smooth, 0.5 = snappy
  // --- Atmosphere (cinematic sky) ---
  particleCount: 180,      // how many floating glowing dust particles
  bloomStrength: 0.9,      // how strong the soft glow looks (0 = off)
  starCount: 320           // how many stars twinkle in the sky
};

/* Colours are written as "hex codes" that start with 0x.
   For example 0x00ffff is electric cyan, 0x9b5cff is purple.
   Search the web for "hex colour picker" to find your own! */
const COLORS = {
  space:       0x050a18,   // deep navy - the empty space around the island
  fog:         0x0a1024,   // far things fade into this colour
  platform:    0x1b2330,   // dark graphite metal floor
  platformDark:0x141a26,   // darker metal panels
  metal:       0x8a97a8,   // metallic silver
  metalDark:   0x4b5563,   // darker metal
  accent:      0x00e5ff,   // electric cyan - glowing energy lines
  accent2:     0x9b5cff,   // neon purple - second glow colour
  accentOrange:0xff8c2e,   // small warm accent
  core:        0x00f0ff,   // the energy core's bright glow
  coreInner:   0xffffff,
  crystal:     0x00e5ff,   // energy crystals (the things you collect)
  crystalGlow: 0x7ceeff,
  robot:       0xb9c4d4,   // robot bodies
  robotDark:   0x6b7788,
  screen:      0x34f5ff,   // holographic screens
  panel:       0x123a4d,   // dark glowing data panels
  eye:         0xffffff,   // glowing robot eyes
  star:        0xffffff,
  starBlue:    0xaacbff,   // some stars are a little blue
  starWarm:    0xffd9a8,   // some stars are a little warm
  nebulaA:     0x1d3a8f,   // soft blue nebula cloud
  nebulaB:     0x5a2a9e,   // soft purple nebula cloud
  nebulaC:     0x0f6b8f,   // soft teal nebula cloud
  planetA:     0x8a7bd8,   // purple planet
  planetB:     0x4fa8d8,   // blue planet
  planetC:     0xd87a9e,   // pink planet
  particle:    0x6ee7ff,   // floating glowing dust
  chestBody:   0x2a3a52,   // treasure chest body
  chestTrim:   0x8a97a8,   // chest metal trim
  chestGlow:   0x00e5ff,   // chest glowing detail (cyan)
  chestGlow2:  0x9b5cff,   // chest glowing detail (purple)
  chestInner:  0xfff0a8,   // warm glow inside an opened chest
  vehicle:     0x3b4a63,   // hovercraft body
  vehicleMetal:0x8a97a8,   // hovercraft trim
  engineGlow:  0x00e5ff    // hovercraft engine light (cyan)
};


/* =============================================================
   [ CUSTOMIZE ] 2. WHERE THINGS GO
   Each pair is an [x, z] spot on the platform, like graph
   coordinates:  x = left/right,  z = towards/away from you.
   The middle of the island is [0, 0].
   Add a new line to add a new building, robot or crystal!
   ============================================================= */
const START_SPOT = [0, 5];   // where the player begins

// Buildings are [x, z]. The central lab is added separately below.
const BUILDING_SPOTS = [
  [-11, -5], [12, -7], [-12, 8], [10, 8]
];

// Small glowing crystals = the things you collect (like coins).
// Each entry is [x, z, size]. Bigger size = a bigger, brighter crystal.
// (The colour is picked automatically to be cyan, blue or purple.)
const CRYSTAL_SPOTS = [
  [0, -9, 1.0], [8, -3, 0.8], [-8, -3, 1.2], [11, 5, 0.9],
  [-12, 3, 1.1], [0, 11, 0.8], [6, 2, 1.3], [-5, -8, 0.7],
  [13, -1, 0.9], [-14, -1, 1.0], [3, -14, 0.8], [-9, 13, 1.1]
];

// Which way the decorative robots and the two talking robots look, in
// radians. Their faces are modelled on the -Z side, but the camera sits on
// the +Z side, so half a turn (Math.PI) makes them face the player's view.
const ROBOT_FACING = Math.PI;

// Robots are [x, z]. Their heads turn slowly, eyes blink, antennae spin.
const ROBOT_SPOTS = [
  [-6, -7], [7, -10], [4, 8], [-8, 11], [-3, 1], [10, -1]
];

// Extra energy crystals on Research Island. Each entry is [x, z, size],
// given RELATIVE to the island's centre. The real world position is worked
// out by adding the island's x/z from ISLAND_LAYOUT below, so if you move
// an island, its crystals move with it automatically.
//
// Note: the research station sits at [0, -1] and is a 3.0 x 2.6 box, so
// avoid the box around x = -1.5..1.5 and z = -2.3..0.3 — a crystal there
// would be buried inside the building.
const RESEARCH_CRYSTAL_SPOTS = [
  [0, 3, 0.9], [3, -2, 1.1], [-3, -3, 0.8], [1.5, -5, 1.0]
];

// Extra energy crystals on Energy Island (also relative to its centre).
//
// KEEP THESE AWAY FROM THE CENTRE! The reactor in the middle of Energy
// Island is solid: it has a collision circle of radius 3.0 (see
// obstacles.push({ x: ex, z: ez, r: 3.0 }) in buildWorld). A crystal placed
// closer than 3.0 to the island centre sits inside that circle, so the
// player can never walk close enough to collect it — it just looks stuck
// in the reactor.
//
// The safe rule is: every crystal must be at least 3.0 + crystalPickupDistance
// (1.5) = 4.5 away from the centre, which also keeps it clear of the
// reactor's base (radius 3.0) and its floating shards (radius 3.4).
// These four are arranged in an arc ~6 units south of the reactor, so the
// north side (which holds the landing pad at [0, 4]) stays clear too.
const ENERGY_CRYSTAL_SPOTS = [
  [-6.0, 0.0, 1.0], [-3.0, -5.0, 0.9], [3.0, -5.0, 1.2], [6.0, -1.0, 0.8]
];

// Floating drones = [x, y, z]. They bob up and down in the air.
const DRONE_SPOTS = [
  [-13, 4.5, -11], [14, 5.5, 3], [3, 5, 13], [-4, 5.5, -13], [15, 4.5, 11]
];

// Holographic screens = [x, z]. Each one faces the middle of the island.
const HOLOGRAM_SPOTS = [
  [-4, -4], [5, -5], [-5, 5], [4, 6]
];

// [ Phase 2 ] Static night-time clocks = [x, z, time]. These are DECORATIVE
// props showing fixed late-night times — subtle clues that the creator is a
// night owl. The time is fictional and never changes (it is NOT a real
// clock). Entries with a string island name are placed relative to that
// island's centre at build time; entries with an empty name are Robot Island
// coordinates. See NIGHT_CLOCK_SPOTS in buildWorld().
const NIGHT_CLOCK_SPOTS = [
  [6, -6, '11:58 PM'],        // Robot Island — near the energy core
  [14, -2, '1:26 AM'],        // Robot Island — near the hovercraft
  [0, -5, '2:47 AM']          // Research Island (relative to its centre)
];

// Small floating rocks under and around the island = [x, y, z, size].
const FLOAT_ROCK_SPOTS = [
  [-6, -3.5, -6, 0.8], [7, -5, 4, 1.0], [-4, -6, 7, 0.7],
  [5, -2.5, -8, 0.6], [-9, -4.5, -9, 0.9], [9, -6.5, -5, 0.7]
];

// Treasure chests = [x, z, reward] or [x, z, reward, 'hidden'].
// The reward is how many energy points the player gets for opening it.
// A 'hidden' chest is a MYSTERY CHEST: the chest itself is invisible, but
// you can still walk up to that spot and press E to open it. A 💰 emoji is
// painted on the nearest building wall as the only clue (see
// addMysteryChestMark). Chest 2 sat inside the robot lab's wall, so it
// became the mystery chest.
const CHEST_SPOTS = [
  [-7, -10, 10],           // Chest 1: near the far side of the island
  [10, 10, 20, 'hidden'],  // Chest 2: mystery chest in the robot lab's wall
  [-3, 8, 30]              // Chest 3: near the energy core
];

// How wide the player is when bumping into things (added to every
// obstacle, so the body stops at the wall instead of the centre point).
const PLAYER_RADIUS = 0.4;

// Friendly robot NPCs you can talk to = [x, z, type].
//   type "guide"    = the Guide Robot, near the start (glowing cyan eyes)
//   type "research" = the Research Robot (has an antenna)
// The Guide Robot stays on Robot Island near the start. The Research Robot
// lives on Research Island (ISLAND_LAYOUT[1] = [100, 0]), next to its
// research station — so the player must travel there to meet them.
const NPC_SPOTS = [
  [2, 9, 'guide'],       // Guide Robot near where the player starts (Robot Island)
  [104, -1, 'research']  // Research Robot beside the station on Research Island
];

// The rideable hovercraft = [x, z]. It sits near the main laboratory.
const HOVERCRAFT_SPOT = [13, 6];

// [ Phase 3 ] The moving-box cluster = [x, z]. It sits just to the side of
// the hovercraft parking area, out of the way of the vehicle, the landing
// pad (11, 13) and the player's path, so it never blocks anything.
const MOVING_BOX_SPOT = [17, 4];

// [ CUSTOMIZE ] Two personal-memory props on Robot Island.
// The giant blue crystal unlocks "Blue Lover"; the broken radio unlocks
// "Not a Music Person". Both are kept clear of every other obstacle.
const GIANT_CRYSTAL_SPOT = [-15, -7];   // far-left corner, behind a building
const BROKEN_RADIO_SPOT = [-5, 14];     // near the start, beside the portal

// [ CUSTOMIZE ] The research display tank on Research Island (relative to the
// island's centre, like RESEARCH_CRYSTAL_SPOTS). It shows MY_WORK.
const WORK_TANK_SPOT = [-6.5, 3];

// [ CUSTOMIZE ] MY WORK — a real project of mine, shown in a popup with its
// photo. Put the photo in the images/ folder and write the text here.
const MY_WORK = {
  factId: 'research_work',          // the About Me card it unlocks
  eyebrow: 'MY RESEARCH WORK',
  title: 'Bionic Fish Tail',
  tags: 'CAD design · 3D-printed mold · Silicone casting · Simulation experiments',
  photo: 'images/bionic-fish-tail.jpg',
  photoAlt: 'A translucent silicone bionic fish tail on a purple mount, held in a blue-gloved hand',
  text: 'This is a bionic fish tail I made during my research. I designed it in CAD, ' +
        '3D-printed a mold from the design, and then cast the tail in soft, translucent ' +
        'silicone so it can bend and flex like a real fish\'s fin. The finished tail ' +
        'was used in simulation experiments that recreate how a fish tail moves. ' +
        'Taking an idea all the way from a model on my screen to a soft, real object ' +
        'I can hold in my hand is one of the parts of research I enjoy most: building ' +
        'things that sit between nature and engineering.'
};

// [ CUSTOMIZE ] Automatic landing pads = [x, z, radius], given RELATIVE to
// each island's centre. There is one pad per island, in the same order as
// ISLAND_LAYOUT (Robot, Research, Energy). The real world position is the
// island centre plus this offset, so moving an island moves its pad too.
// The radius is how wide the pad's landing zone is.
const LANDING_PADS = [
  [11, 13, 4.5],   // Robot Island
  [0, 4, 4.5],     // Research Island
  [0, 4, 4.5]      // Energy Island
];

// [ CUSTOMIZE ] The three floating islands in the world.
// Each island = [x, z, radius, name]. x/z is the island's centre, radius
// is how big its platform is, and name shows on screen when you arrive.
// Robot Island is the original main island at the world's origin. The other
// two sit far away in an interesting triangle, so the player can SEE them
// from a distance and fly across open sky to reach them.
const ISLAND_LAYOUT = [
  [0, 0, 18, 'Robot Island'],
  [100, 0, 12, 'Research Island'],
  [-100, 20, 12, 'Energy Island']
];

// Teleportation portals = [x, z, destinationIndex]. These are OPTIONAL
// shortcuts — you can also just fly to any island. destinationIndex points
// into ISLAND_LAYOUT (0 = Robot, 1 = Research, 2 = Energy).
// The first two are ON Robot Island; the last two sit on the other islands
// (their x/z are relative offsets from the island centre, added at build time).
const PORTAL_SPOTS = [
  [0, 15, 1],    // Robot Island -> Research Island
  [0, -15, 2],   // Robot Island -> Energy Island
  [0, 8, 0],     // Research Island (relative) -> back to Robot Island
  [0, 8, 0]      // Energy Island (relative) -> back to Robot Island
];

// [ CUSTOMIZE ] What each robot NPC says. Change the words here to write
// your own story! The "name" is shown at the top of the dialogue panel.
// The optional "fact" field names a PERSONAL_FACTS id to unlock the first
// time the player finishes talking to this NPC (see openDialogue).
const NPC_DIALOGUE = {
  guide: {
    name: 'Guide Robot',
    fact: 'cat_personality',
    lines: [
      'Wait... are you a cat or a robot?',
      'Actually, maybe you\'re a little bit of both!'
    ]
  },
  research: {
    name: 'Research Robot',
    fact: 'robot_lover',
    lines: [
      'The creator of this island really likes robots.',
      'Maybe that\'s why there are so many robots around here!'
    ]
  }
};

// [ CUSTOMIZE ] ABOUT ME — the facts about the creator.
// This ONE list drives the always-visible "About Me" panel on the left side
// of the screen (see renderAboutMePanel). It stays SEPARATE from the 7
// mission objectives and the energy system.
//
// Each trait is a small personal tag card. Until the player discovers it in
// the world, its card stays LOCKED (no text is revealed, only a hint about
// where to look). Once found, the card unlocks with its own illustration.
//
// Discovery triggers:
//   cat_personality  — Guide NPC dialogue
//   robot_lover      — Research NPC dialogue
//   blue_lover       — inspect the giant blue crystal (GIANT_CRYSTAL_SPOT)
//   night_owl        — NIGHT LOG, the first record in the data terminal
//   always_moving    — inspect the moving box AND visit another island
//   not_music_person — press the broken radio (BROKEN_RADIO_SPOT)
//   research_work    — inspect the display tank on Research Island (MY_WORK)
//
// To add a trait: append one object here. If it should be findable, call
// discoverPersonalFact('<id>') from a trigger. Nothing else needs changing.
//
//   id     - the stable key used by discoverPersonalFact(factId)
//   title  - the short heading shown in the panel
//   icon   - an emoji / glyph shown beside the title
//   short  - one short line, always shown in the compact row
//   desc   - the longer personal description (shown on hover / click)
//   hint   - where in the world this memory can be found (shown while locked)
//   theme  - the look of this trait's little tag card (CSS: .theme-<name>
//            in style.css — colours, gradient and its own decorations)
//   deco   - up to 3 tiny glyphs sprinkled on the card as decorations
//   special   - (optional) true = a highlighted, larger "featured" card
//   opensWork - (optional) true = once found, the card can open MY_WORK
const PERSONAL_FACTS = [
  { id: 'cat_personality',  title: 'Cat Personality', icon: '🐱',
    short: 'I really like cats.',
    desc:  'Even the main character of this world had to be a cat-shaped robot!',
    hint:  'Say hi to the Guide Robot on Robot Island.',
    theme: 'cat', deco: ['🐾','🐾','♡'] },
  { id: 'robot_lover',      title: 'Robot Lover',     icon: '🤖',
    short: 'Robots fascinate me.',
    desc:  'I love exploring how robots work. That is why there are so many of them around here.',
    hint:  'Visit the Research Robot on Research Island.',
    theme: 'robot', deco: ['⚙','⚙','◦'] },
  { id: 'blue_lover',       title: 'Blue Lover',      icon: '💙',
    short: 'Blue is my favorite color.',
    desc:  'That is probably why this whole world glows in blue.',
    hint:  'Look for something very big and very blue on Robot Island.',
    theme: 'blue', deco: ['✦','✧','✦'] },
  { id: 'night_owl',        title: 'Night Owl',       icon: '🌙',
    short: 'Late nights feel like home.',
    desc:  'Late nights are much more familiar to me than early mornings. Check the clocks around the island!',
    hint:  'Read the data terminal near the energy core.',
    theme: 'night', deco: ['★','✦','·'] },
  { id: 'always_moving',    title: 'Always Moving',   icon: '📦',
    short: 'I have moved homes many times.',
    desc:  'I enjoy discovering new places. Every new place brings a new beginning.',
    hint:  'Check the boxes near the hovercraft, then fly to another island.',
    theme: 'moving', deco: ['📦','🔑','🏠'] },
  { id: 'not_music_person', title: 'Not a Music Person', icon: '🎵',
    short: 'Music is not really my thing.',
    desc:  'I don\'t listen to much music, and singing isn\'t exactly my strongest skill.',
    hint:  'Somewhere near the start, an old radio is waiting.',
    theme: 'music', deco: ['♪','♫','♩'] },
  // A special card: one of my real works. Once found, the card gets a
  // "View my work" button that opens the MY_WORK popup again.
  { id: 'research_work',    title: 'My Research Work', icon: '🐟',
    short: 'I built a bionic fish tail.',
    desc:  'Designed in CAD, cast in soft silicone from a 3D-printed mold, made for simulation experiments.',
    hint:  'A glowing display tank waits on Research Island.',
    theme: 'research', deco: ['∘','○','∘'], special: true, opensWork: true }
];

// (Stars, planets and nebulae are generated automatically in
//  createAtmosphere(), so there is no list of star positions here.
//  If you want more or fewer stars, change CONFIG.starCount.)


/* =============================================================
   [ CUSTOMIZE ] 3. HOW THINGS LOOK
   Each "make" function builds one thing out of simple shapes.
   Want purple buildings? Change COLORS.accent2. Want a bigger
   player? Make the numbers in makePlayer() bigger.
   ============================================================= */

// A short helper so we do not have to write "new THREE.MeshLambert..."
// over and over again. flatShading gives the chunky low-poly look.
function material(color) {
  return new THREE.MeshLambertMaterial({ color: color, flatShading: true });
}

// A material that GLOWS. Emissive means it lights up on its own,
// like a neon sign, even in the dark.
function glowMaterial(color, intensity) {
  return new THREE.MeshLambertMaterial({
    color: color,
    emissive: color,
    emissiveIntensity: intensity === undefined ? 0.9 : intensity
  });
}

// ---------- The island and its floating parts ----------

// The whole mechanical platform: floor, underside layers and the
// glowing energy core in the middle.
function createRobotIsland() {
  const island = new THREE.Group();

  // The main metal floor (a chunky 10-sided disc).
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(CONFIG.islandRadius, CONFIG.islandRadius + 0.5, 0.9, 10),
    material(COLORS.platform)
  );
  floor.position.y = CONFIG.groundHeight - 0.45;
  floor.receiveShadow = true;
  floor.castShadow = true;
  island.add(floor);

  // A glowing edge ring around the outside of the platform.
  // (A torus is a ring, not a solid disc, so it does not cover the floor.)
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(CONFIG.islandRadius + 0.4, 0.18, 6, 10),
    glowMaterial(COLORS.accent, 0.9)
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = CONFIG.groundHeight - 0.02;
  island.add(rim);

  // A second glowing ring, drawn as a flat torus (a donut).
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(CONFIG.islandRadius - 2.2, 0.08, 6, 10),
    glowMaterial(COLORS.accent, 1.0)
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = CONFIG.groundHeight + 0.03;
  island.add(ring);

  // Floating mechanical layers hanging underneath the island.
  for (let i = 1; i <= 3; i++) {
    const underLayer = new THREE.Mesh(
      new THREE.CylinderGeometry(CONFIG.islandRadius - i * 2.4, CONFIG.islandRadius - i * 2.4, 0.5, 10),
      material(COLORS.platformDark)
    );
    underLayer.position.y = CONFIG.groundHeight - i * 2.2;
    underLayer.receiveShadow = true;
    island.add(underLayer);

    // A glowing line around each layer.
    const underRing = new THREE.Mesh(
      new THREE.TorusGeometry(CONFIG.islandRadius - i * 2.4, 0.06, 6, 10),
      glowMaterial(i === 2 ? COLORS.accent2 : COLORS.accent, 0.8)
    );
    underRing.rotation.x = Math.PI / 2;
    underRing.position.y = CONFIG.groundHeight - i * 2.2 + 0.26;
    island.add(underRing);
  }

  // Panel seams across the floor: thin glowing lines in a grid.
  for (let i = -3; i <= 3; i++) {
    const seam = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.02, CONFIG.islandRadius * 1.4),
      glowMaterial(COLORS.accent, 0.45)
    );
    seam.position.set(i * 4, CONFIG.groundHeight + 0.02, 0);
    island.add(seam);
  }

  island.add(createEnergyCore());
  return island;
}

// The glowing energy reactor in the very middle of the island.
function createEnergyCore() {
  const core = new THREE.Group();

  // A raised base.
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 3.0, 0.9, 8),
    material(COLORS.metalDark)
  );
  base.position.y = CONFIG.groundHeight + 0.35;
  base.receiveShadow = true;
  core.add(base);

  // The glowing crystal ball in the centre.
  const crystal = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.5, 0),
    glowMaterial(COLORS.core, 1.6)
  );
  crystal.position.y = CONFIG.groundHeight + 2.0;
  core.add(crystal);

  // A bright white spark in the very middle.
  const spark = new THREE.Mesh(
    new THREE.SphereGeometry(0.4, 8, 6),
    glowMaterial(COLORS.coreInner, 1.2)
  );
  spark.position.y = CONFIG.groundHeight + 1.9;
  core.add(spark);

  // A spinning energy ring around the crystal.
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.0, 0.1, 6, 16),
    glowMaterial(COLORS.accent, 1.0)
  );
  ring.position.y = CONFIG.groundHeight + 1.9;
  core.add(ring);

  // Four little posts around the base with glowing tips.
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2;
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 1.6, 6),
      material(COLORS.metal)
    );
    post.position.set(Math.cos(angle) * 2.3, CONFIG.groundHeight + 1.0, Math.sin(angle) * 2.3);
    core.add(post);

    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 6, 4),
      glowMaterial(COLORS.accent2, 1.0)
    );
    tip.position.set(Math.cos(angle) * 2.3, CONFIG.groundHeight + 1.85, Math.sin(angle) * 2.3);
    core.add(tip);
  }

  core.userData.ring = ring;
  return core;
}

// ---------- Additional floating islands (Stage 6) ----------

// A generic floating platform, used for the Research and Energy islands.
// It is smaller than Robot Island and has its own glowing style.
function createFloatingIsland(x, z, radius, style) {
  const island = new THREE.Group();

  // The main metal floor.
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius + 0.5, 0.9, 10),
    material(COLORS.platform)
  );
  floor.position.y = CONFIG.groundHeight - 0.45;
  floor.receiveShadow = true;
  floor.castShadow = true;
  island.add(floor);

  // A glowing edge ring. Purple for Energy Island, cyan otherwise.
  const rimColor = (style === 'energy') ? COLORS.accent2 : COLORS.accent;
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(radius + 0.35, 0.16, 6, 10),
    glowMaterial(rimColor, 0.9)
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = CONFIG.groundHeight - 0.02;
  island.add(rim);

  // One floating mechanical layer underneath.
  const underLayer = new THREE.Mesh(
    new THREE.CylinderGeometry(radius - 2, radius - 2, 0.5, 10),
    material(COLORS.platformDark)
  );
  underLayer.position.y = CONFIG.groundHeight - 2.2;
  island.add(underLayer);

  island.position.set(x, 0, z);
  return island;
}

// A small research station building (used on Research Island).
function makeResearchStation(x, z) {
  const station = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 2.4, 2.6),
    material(COLORS.platform)
  );
  body.position.y = CONFIG.groundHeight + 1.2;
  body.castShadow = true;
  station.add(body);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(1.8, 1.2, 6),
    material(COLORS.metalDark)
  );
  roof.position.y = CONFIG.groundHeight + 3.0;
  station.add(roof);

  // A glowing screen on the front.
  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.9, 0.12),
    glowMaterial(COLORS.screen, 1.1)
  );
  screen.position.set(0, CONFIG.groundHeight + 1.4, 1.32);
  station.add(screen);

  // A couple of antennas.
  for (const side of [-1, 1]) {
    const antenna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 1.6, 4),
      material(COLORS.metal)
    );
    antenna.position.set(side * 0.9, CONFIG.groundHeight + 3.2, 0);
    station.add(antenna);

    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 6, 4),
      glowMaterial(COLORS.accent2, 1.0)
    );
    tip.position.set(side * 0.9, CONFIG.groundHeight + 4.05, 0);
    station.add(tip);
  }

  station.position.set(x, 0, z);
  return station;
}

// A large mysterious energy reactor (used on Energy Island).
function makeEnergyReactor(x, z) {
  const reactor = new THREE.Group();

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 3.0, 1.0, 8),
    material(COLORS.metalDark)
  );
  base.position.y = CONFIG.groundHeight + 0.5;
  base.receiveShadow = true;
  reactor.add(base);

  // A big glowing core.
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.8, 0),
    glowMaterial(COLORS.accent2, 1.6)
  );
  core.position.y = CONFIG.groundHeight + 2.6;
  reactor.add(core);

  const inner = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 8, 6),
    glowMaterial(COLORS.coreInner, 1.2)
  );
  inner.position.y = CONFIG.groundHeight + 2.6;
  reactor.add(inner);

  // A spinning ring around the core.
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.4, 0.12, 6, 16),
    glowMaterial(COLORS.accent, 1.0)
  );
  ring.position.y = CONFIG.groundHeight + 2.6;
  reactor.add(ring);

  // Strange floating crystal shards around the reactor.
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    const shard = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.4, 0),
      glowMaterial(COLORS.accent2, 1.1)
    );
    shard.position.set(
      Math.cos(angle) * 3.4,
      CONFIG.groundHeight + 2.0 + Math.sin(i) * 0.6,
      Math.sin(angle) * 3.4
    );
    reactor.add(shard);
  }

  reactor.userData.ring = ring;
  reactor.position.set(x, 0, z);
  return reactor;
}

// A teleportation portal: a glowing ring on two posts with a swirl.
function makePortal(x, z) {
  const portal = new THREE.Group();

  // A base platform.
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.6, 0.3, 8),
    material(COLORS.metalDark)
  );
  base.position.y = CONFIG.groundHeight + 0.15;
  base.receiveShadow = true;
  portal.add(base);

  // Two side posts.
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.18, 2.4, 6),
      material(COLORS.metal)
    );
    post.position.set(side * 1.2, CONFIG.groundHeight + 1.2, 0);
    portal.add(post);

    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 6, 4),
      glowMaterial(COLORS.accent, 1.2)
    );
    tip.position.set(side * 1.2, CONFIG.groundHeight + 2.45, 0);
    portal.add(tip);
  }

  // The glowing ring (the actual "doorway").
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.1, 0.16, 6, 16),
    glowMaterial(COLORS.accent, 1.3)
  );
  ring.position.y = CONFIG.groundHeight + 1.5;
  portal.add(ring);

  // A swirling inner disc that slowly rotates.
  const swirl = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 20),
    glowMaterial(COLORS.screen, 1.0)
  );
  swirl.position.y = CONFIG.groundHeight + 1.5;
  portal.add(swirl);

  portal.position.set(x, 0, z);
  portal.userData.ring = ring;
  portal.userData.swirl = swirl;
  return portal;
}

// ---------- Futuristic buildings ----------

// An automatic landing pad. It is a flat circular platform with a glowing
// cyan ring around it, plus little marker lights. When the hovercraft
// approaches, the ring brightens and the game offers an automatic landing.
function makeLandingPad(x, z, radius) {
  const pad = new THREE.Group();

  // The flat landing surface (a thin dark disc).
  const surface = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius + 0.4, 0.25, 20),
    material(COLORS.platformDark)
  );
  surface.position.y = CONFIG.groundHeight + 0.12;
  surface.receiveShadow = true;
  pad.add(surface);

  // A glowing cyan ring marking the landing zone.
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius - 0.3, 0.18, 6, 20),
    glowMaterial(COLORS.accent, 0.7)
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = CONFIG.groundHeight + 0.28;
  pad.add(ring);

  // A smaller inner ring that spins, like a "target".
  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.45, 0.1, 6, 16),
    glowMaterial(COLORS.screen, 0.8)
  );
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.y = CONFIG.groundHeight + 0.3;
  pad.add(innerRing);

  // Four small marker lights around the edge.
  const markers = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 6, 4),
      glowMaterial(COLORS.accent, 0.8)
    );
    marker.position.set(
      Math.cos(a) * (radius - 0.3),
      CONFIG.groundHeight + 0.35,
      Math.sin(a) * (radius - 0.3)
    );
    pad.add(marker);
    markers.push(marker);
  }

  pad.position.set(x, 0, z);
  pad.userData.ring = ring;
  pad.userData.innerRing = innerRing;
  pad.userData.markers = markers;
  return pad;
}

// A tall communication tower with a blinking light on top.
function makeTower(x, z) {
  const tower = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 1.0, 9, 8),
    material(COLORS.metal)
  );
  body.position.y = CONFIG.groundHeight + 4.5;
  body.castShadow = true;
  tower.add(body);

  // Three glowing bands up the tower.
  for (let i = 0; i < 3; i++) {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.6 + i * 0.05, 0.1, 6, 12),
      glowMaterial(COLORS.accent, 0.9)
    );
    band.rotation.x = Math.PI / 2;
    band.position.y = CONFIG.groundHeight + 2 + i * 2;
    tower.add(band);
  }

  // The blinking light on top.
  const light = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 8, 6),
    glowMaterial(COLORS.accent2, 1.4)
  );
  light.position.y = CONFIG.groundHeight + 9.2;
  tower.add(light);

  tower.position.set(x, 0, z);
  tower.userData.light = light;
  return tower;
}

// A small robot laboratory: a rounded building with a glowing screen.
function makeRobotLab(x, z) {
  const lab = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 2.6, 3.6, 8),
    material(COLORS.platform)
  );
  body.position.y = CONFIG.groundHeight + 1.8;
  body.castShadow = true;
  lab.add(body);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(2.9, 1.4, 8),
    material(COLORS.metalDark)
  );
  roof.position.y = CONFIG.groundHeight + 4.3;
  roof.castShadow = true;
  lab.add(roof);

  // A glowing ring around the top.
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.65, 0.1, 6, 12),
    glowMaterial(COLORS.accent, 0.9)
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = CONFIG.groundHeight + 3.6;
  lab.add(ring);

  // A big glowing screen on the front.
  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 1.0, 0.12),
    glowMaterial(COLORS.screen, 1.1)
  );
  screen.position.set(0, CONFIG.groundHeight + 2.2, 2.61);
  lab.add(screen);

  lab.position.set(x, 0, z);
  return lab;
}

// A compact robotic factory with two little chimneys.
function makeFactory(x, z) {
  const factory = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 2.8, 3.6),
    material(COLORS.platformDark)
  );
  body.position.y = CONFIG.groundHeight + 1.4;
  body.castShadow = true;
  factory.add(body);

  for (const side of [-1, 1]) {
    const chimney = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.35, 1.6, 6),
      material(COLORS.metal)
    );
    chimney.position.set(side * 1.4, CONFIG.groundHeight + 3.4, 0);
    factory.add(chimney);

    // A little glow at each chimney top.
    const chimneyGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 6, 4),
      glowMaterial(COLORS.accentOrange, 1.0)
    );
    chimneyGlow.position.set(side * 1.4, CONFIG.groundHeight + 4.2, 0);
    factory.add(chimneyGlow);
  }

  // A glowing conveyor line along the front.
  const conveyor = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.15, 0.4),
    glowMaterial(COLORS.accent, 0.8)
  );
  conveyor.position.set(0, CONFIG.groundHeight + 0.5, 1.9);
  factory.add(conveyor);

  factory.position.set(x, 0, z);
  return factory;
}

// A radar / satellite station with a spinning dish.
function makeRadar(x, z) {
  const radar = new THREE.Group();

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.3, 1.6, 1.6, 6),
    material(COLORS.platform)
  );
  base.position.y = CONFIG.groundHeight + 0.8;
  base.castShadow = true;
  radar.add(base);

  const dish = new THREE.Mesh(
    new THREE.SphereGeometry(1.6, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
    material(COLORS.metal)
  );
  dish.position.y = CONFIG.groundHeight + 2.2;
  dish.castShadow = true;
  radar.add(dish);

  // A glowing dot in the middle of the dish.
  const dot = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 6, 4),
    glowMaterial(COLORS.accent, 1.0)
  );
  dot.position.y = CONFIG.groundHeight + 2.4;
  radar.add(dot);

  radar.position.set(x, 0, z);
  radar.userData.dish = dish;
  return radar;
}

// ---------- Robots and drones ----------

// A friendly robot helper. The head slowly turns and the eyes blink.
function makeRobot(x, z) {
  const robot = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 1.5, 0.8),
    material(COLORS.robot)
  );
  body.position.y = CONFIG.groundHeight + 1.35;
  body.castShadow = true;
  robot.add(body);

  const head = new THREE.Group();
  const headBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.8, 0.75),
    material(COLORS.robot)
  );
  head.add(headBox);
  head.position.y = CONFIG.groundHeight + 2.5;
  robot.add(head);

  // Two glowing eyes stored in a list so they can blink.
  const eyes = [];
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.22, 0.1),
      glowMaterial(COLORS.eye, 1.0)
    );
    eye.position.set(side * 0.24, 0.1, -0.38);
    head.add(eye);
    eyes.push(eye);
  }

  // A spinning antenna on top of the head.
  const antenna = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.5, 4),
    material(COLORS.metalDark)
  );
  antenna.position.y = 0.65;
  head.add(antenna);

  const antennaBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 6, 4),
    glowMaterial(COLORS.accent2, 1.0)
  );
  antennaBall.position.y = 0.9;
  head.add(antennaBall);

  // A glowing chest light.
  const chest = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, 0.3, 0.1),
    glowMaterial(COLORS.accent, 1.0)
  );
  chest.position.set(0, CONFIG.groundHeight + 1.5, -0.42);
  robot.add(chest);

  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 1.1, 0.22),
      material(COLORS.robotDark)
    );
    arm.position.set(side * 0.7, CONFIG.groundHeight + 1.35, 0);
    robot.add(arm);

    const leg = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 1.0, 0.35),
      material(COLORS.robotDark)
    );
    leg.position.set(side * 0.28, CONFIG.groundHeight + 0.5, 0);
    robot.add(leg);
  }

  robot.position.set(x, 0, z);
  robot.rotation.y = ROBOT_FACING;   // face the camera, not away from it
  robot.userData.head = head;
  robot.userData.eyes = eyes;
  return robot;
}

// A tiny floating drone that bobs up and down and spins its rotor.
function makeDrone(x, y, z) {
  const drone = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.4, 0.8),
    material(COLORS.robotDark)
  );
  drone.add(body);

  const eye = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 6, 4),
    glowMaterial(COLORS.accent, 1.0)
  );
  eye.position.z = -0.42;
  drone.add(eye);

  // Four little rotor arms and spinning blades.
  const blades = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 0.08, 0.08),
      material(COLORS.metal)
    );
    arm.position.set(side * 0.5, 0.18, 0);
    drone.add(arm);

    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.03, 0.06),
      material(COLORS.metalDark)
    );
    blade.position.set(side * 0.95, 0.28, 0);
    drone.add(blade);
    blades.push(blade);
  }

  drone.position.set(x, y, z);
  drone.userData.blades = blades;
  return drone;
}

// A holographic data screen that slowly fades its glow.
function makeHologram(x, z) {
  const hologram = new THREE.Group();

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 1.1, 0.12),
    glowMaterial(COLORS.screen, 1.0)
  );
  frame.position.y = CONFIG.groundHeight + 1.4;
  hologram.add(frame);

  // A thin vertical stand.
  const stand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 1.2, 4),
    material(COLORS.metalDark)
  );
  stand.position.y = CONFIG.groundHeight + 0.55;
  hologram.add(stand);

  // Face the screen towards the middle of the island.
  hologram.lookAt(0, CONFIG.groundHeight + 1.4, 0);
  hologram.position.set(x, 0, z);
  return hologram;
}

// A small floating rock under the island.
function makeFloatRock(x, y, z, size) {
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(size, 0),
    material(COLORS.metalDark)
  );
  rock.position.set(x, y, z);
  rock.rotation.set(0.3, x, 0.2);
  return rock;
}

// ---------- Night-time holographic clock (Phase 2) ----------
//
// A small decorative prop that shows a FIXED late-night time (e.g.
// "11:58 PM"). The time is fictional and never changes — it is a subtle
// environmental clue that the creator is a night owl. It does NOT use the
// player's real clock, and it is NOT interactive: it is pure set dressing.
//
// The time is drawn onto a tiny canvas texture so the digits are crisp,
// then wrapped in a glowing frame to match the holographic UI style.
function makeNightClock(x, z, timeText) {
  const clock = new THREE.Group();

  // Draw the time text onto a canvas, then use it as the screen texture.
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#04101a';            // dark screen background
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#34f5ff';            // holographic cyan text
  ctx.font = 'bold 30px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(timeText, canvas.width / 2, canvas.height / 2 + 1);

  const screenTexture = new THREE.CanvasTexture(canvas);
  screenTexture.minFilter = THREE.LinearFilter;

  // The glowing screen that shows the time.
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 0.55),
    new THREE.MeshBasicMaterial({ map: screenTexture, transparent: true })
  );
  screen.position.y = CONFIG.groundHeight + 1.5;
  clock.add(screen);

  // A slim dark frame around the screen.
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 0.7, 0.08),
    material(COLORS.metalDark)
  );
  frame.position.y = CONFIG.groundHeight + 1.5;
  clock.add(frame);

  // A thin glowing strip along the bottom, like a status light.
  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.06, 0.1),
    glowMaterial(COLORS.accent, 1.0)
  );
  strip.position.y = CONFIG.groundHeight + 1.12;
  clock.add(strip);

  // Face the screen towards the middle of the island (like the holograms).
  clock.lookAt(0, CONFIG.groundHeight + 1.5, 0);
  clock.position.set(x, 0, z);
  return clock;
}

// ---------- Test interactive object (Stage 1) ----------

// A small glowing control console. This is a temporary test object to
// check that the interaction system works. Later stages will replace
// it with real interactive things (chests, robots, panels...).
function makeTestConsole(x, z) {
  const console_ = new THREE.Group();

  // The lower body (the stand the screen sits on).
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.5, 0.7),
    material(COLORS.metalDark)
  );
  base.position.y = CONFIG.groundHeight + 0.25;
  console_.add(base);

  // A thin glowing strip around the base, like a status light.
  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.08, 0.8),
    glowMaterial(COLORS.accent, 1.2)
  );
  strip.position.y = CONFIG.groundHeight + 0.52;
  console_.add(strip);

  // The main screen (this is the part that lights up when you inspect it).
  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.7, 0.15),
    glowMaterial(COLORS.screen, 0.8)
  );
  screen.position.set(0, CONFIG.groundHeight + 0.9, -0.3);
  console_.add(screen);

  // Three little colourful buttons under the screen.
  const buttonColors = [COLORS.accent, COLORS.accent2, COLORS.accentOrange];
  for (let i = 0; i < 3; i++) {
    const button = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.07, 0.1, 10),
      glowMaterial(buttonColors[i], 1.0)
    );
    button.position.set(-0.28 + i * 0.28, CONFIG.groundHeight + 0.48, -0.42);
    console_.add(button);
  }

  // A little antenna on top, so it looks like it can talk to satellites.
  const antennaPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.6, 8),
    material(COLORS.metal)
  );
  antennaPole.position.set(0.3, CONFIG.groundHeight + 1.5, -0.3);
  console_.add(antennaPole);

  const antennaTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 12, 12),
    glowMaterial(COLORS.accentOrange, 1.4)
  );
  antennaTip.position.set(0.3, CONFIG.groundHeight + 1.82, -0.3);
  console_.add(antennaTip);

  console_.position.set(x, 0, z);

  // Remember the screen and the antenna tip so we can animate them.
  console_.userData.screen = screen;
  console_.userData.antennaTip = antennaTip;

  return console_;
}

// ---------- Friendly robot NPCs (Stage 4) ----------

// Build a friendly robot NPC the player can talk to.
//   type "guide"    = a round, cheerful robot with big glowing cyan eyes.
//   type "research" = a taller robot with a little holographic antenna.
function createRobotNPC(x, z, type) {
  const npc = new THREE.Group();

  if (type === 'guide') {
    // A short, round, friendly robot.
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.7, 1.1, 8),
      material(COLORS.robot)
    );
    body.position.y = CONFIG.groundHeight + 0.55;
    body.castShadow = true;
    npc.add(body);

    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 0.7, 0.8),
      material(COLORS.robot)
    );
    head.position.y = CONFIG.groundHeight + 1.5;
    npc.add(head);

    // Two big glowing cyan eyes.
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.15, 8, 6),
        glowMaterial(COLORS.accent, 1.3)
      );
      eye.position.set(side * 0.2, 0.1, -0.41);
      head.add(eye);
    }

    // A little chest light.
    const chestLight = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.25, 0.1),
      glowMaterial(COLORS.screen, 1.0)
    );
    chestLight.position.set(0, CONFIG.groundHeight + 0.9, -0.58);
    npc.add(chestLight);
  } else {
    // A taller, more detailed research robot: a rounded torso with a glowing
    // chest core, a round head with a wide visor, arm pods, and a floating
    // holographic ring above a thin antenna. Still low-poly and metallic to
    // match the rest of the world, just more polished than the old two boxes.

    // --- Torso: a rounded body with a slimmer waist ---
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.5, 1.0, 10),
      material(COLORS.robotDark)
    );
    body.position.y = CONFIG.groundHeight + 0.75;
    body.castShadow = true;
    body.receiveShadow = true;
    npc.add(body);

    // A chest plate on the front (slightly lighter).
    const chestPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.55, 0.12),
      material(COLORS.robot)
    );
    chestPlate.position.set(0, CONFIG.groundHeight + 0.75, -0.26);
    npc.add(chestPlate);

    // A glowing chest core (a small bright screen on the chest).
    const chestCore = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.28, 0.08),
      glowMaterial(COLORS.screen, 1.2)
    );
    chestCore.position.set(0, CONFIG.groundHeight + 0.75, -0.33);
    npc.add(chestCore);

    // Shoulder caps where the arms attach.
    for (const side of [-1, 1]) {
      const shoulder = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 10, 8),
        material(COLORS.metalDark)
      );
      shoulder.position.set(side * 0.5, CONFIG.groundHeight + 1.1, 0);
      npc.add(shoulder);

      // A little arm pod hanging down from each shoulder.
      const arm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.12, 0.55, 8),
        material(COLORS.robotDark)
      );
      arm.position.set(side * 0.5, CONFIG.groundHeight + 0.72, 0);
      npc.add(arm);

      // A glowing wrist ring at the bottom of each arm.
      const wrist = new THREE.Mesh(
        new THREE.TorusGeometry(0.11, 0.03, 6, 10),
        glowMaterial(COLORS.accent, 1.0)
      );
      wrist.rotation.x = Math.PI / 2;
      wrist.position.set(side * 0.5, CONFIG.groundHeight + 0.46, 0);
      npc.add(wrist);
    }

    // --- Neck: a short connector between the torso and the head ---
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.18, 0.22, 8),
      material(COLORS.metalDark)
    );
    neck.position.y = CONFIG.groundHeight + 1.4;
    npc.add(neck);

    // --- Head: a rounded dome instead of a plain box ---
    const head = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.42, 0.5, 10),
      material(COLORS.robot)
    );
    head.position.y = CONFIG.groundHeight + 1.75;
    head.castShadow = true;
    npc.add(head);

    // A wide glowing visor across the front of the head.
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.2, 0.12),
      glowMaterial(COLORS.accent2, 1.4)
    );
    visor.position.set(0, 0.05, -0.4);
    head.add(visor);

    // Two small glowing "ear" dots on the sides of the head.
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 8, 6),
        glowMaterial(COLORS.accent, 1.2)
      );
      ear.position.set(side * 0.4, 0.05, 0);
      head.add(ear);
    }

    // --- Antenna with a floating holographic ring ---
    const antenna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 0.55, 4),
      material(COLORS.metalDark)
    );
    antenna.position.y = 0.55;
    head.add(antenna);

    const holoBall = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.15, 0),
      glowMaterial(COLORS.screen, 1.4)
    );
    holoBall.position.y = 0.9;
    head.add(holoBall);

    // A thin glowing ring floating around the antenna tip.
    const holoRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.03, 6, 12),
      glowMaterial(COLORS.accent2, 1.0)
    );
    holoRing.rotation.x = Math.PI / 2;
    holoRing.position.y = 0.9;
    head.add(holoRing);

    // --- Legs: sturdier, with glowing feet ---
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.16, 0.75, 8),
        material(COLORS.robotDark)
      );
      leg.position.set(side * 0.26, CONFIG.groundHeight + 0.38, 0);
      npc.add(leg);

      // A foot pad with a little glow strip.
      const foot = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.12, 0.4),
        material(COLORS.metalDark)
      );
      foot.position.set(side * 0.26, CONFIG.groundHeight + 0.06, -0.06);
      npc.add(foot);

      const footGlow = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.04, 0.06),
        glowMaterial(COLORS.accent, 1.0)
      );
      footGlow.position.set(side * 0.26, CONFIG.groundHeight + 0.06, -0.28);
      npc.add(footGlow);
    }
  }

  npc.position.set(x, 0, z);
  npc.rotation.y = ROBOT_FACING;     // face the camera, not away from it
  // Remember the type so animateWorld can give each NPC a little idle bob.
  npc.userData.npcType = type;
  // The idle bob is npc.position.y = baseY + sin(...) * 0.12, so baseY is the
  // centre of the float. The research robot gets a slightly higher baseY so
  // its feet never dip below the ground while it floats up and down.
  npc.userData.baseY = (type === 'research') ? 0.15 : 0;
  return npc;
}

// ---------- Rideable hovercraft (Stage 5) ----------

// Build a compact futuristic hovercraft. It has a metallic body, glowing
// cyan engine lights, and a little antenna. It hovers in the air.
// Build the hovercraft. The group's position.y is the FLIGHT HEIGHT, and
// all parts are built around the group's origin so the flight code can set
// position.y directly (0 = resting on an island surface).
function makeHovercraft(x, z) {
  const hover = new THREE.Group();

  // The main body: a smooth, rounded shape made from a cylinder.
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.3, 0.6, 12),
    material(COLORS.vehicle)
  );
  body.position.y = 0;
  body.castShadow = true;
  hover.add(body);

  // A metallic dome on top (the cockpit).
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 10, 8),
    material(COLORS.vehicleMetal)
  );
  dome.position.y = 0.35;
  hover.add(dome);

  // A glowing cyan ring around the body.
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.08, 6, 16),
    glowMaterial(COLORS.engineGlow, 1.0)
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.05;
  hover.add(ring);

  // Four glowing engine lights under the body.
  const engines = [];
  for (const side of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const engine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.18, 0.2, 8),
      glowMaterial(COLORS.engineGlow, 1.3)
    );
    engine.position.set(side[0] * 0.7, -0.4, side[1] * 0.7);
    hover.add(engine);
    engines.push(engine);
  }

  // A small antenna with a glowing tip.
  const antenna = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.5, 4),
    material(COLORS.vehicleMetal)
  );
  antenna.position.y = 0.95;
  hover.add(antenna);

  const antennaTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 6, 4),
    glowMaterial(COLORS.accent2, 1.2)
  );
  antennaTip.position.y = 1.2;
  hover.add(antennaTip);

  // Park it just above the island surface, so it gently floats.
  hover.position.set(x, CONFIG.groundHeight + CONFIG.vehicleMinHeight, z);
  hover.userData.engines = engines;
  hover.userData.ring = ring;
  return hover;
}

// ---------- Moving boxes (Phase 3: Always Moving) ----------
//
// A small cluster of packed "moving boxes" parked near the hovercraft. They
// are decorative props that hint the creator is always ready to move to a
// new place. One box is interactive (the main box); inspecting it marks the
// clue as seen, and combined with visiting another island it unlocks the
// "always_moving" personal fact. They must NOT block the hovercraft, the
// landing area, or the player's path.
//
// The main interactive box is returned (with userData set) so buildWorld can
// register it; the decorative boxes are just added to the scene here.
function makeMovingBoxScene(x, z) {
  const group = new THREE.Group();

  // A single cargo box: a metallic crate with a glowing blue travel label.
  function cargoBox(bx, bz, size, labelColor) {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(size, size, size),
      material(COLORS.platformDark)
    );
    box.position.y = CONFIG.groundHeight + size / 2;
    box.castShadow = true;
    box.receiveShadow = true;
    group.add(box);

    // A thin glowing "destination label" on the front (no real place name —
    // it just glows blue to feel like a travel tag).
    const label = new THREE.Mesh(
      new THREE.BoxGeometry(size * 0.55, size * 0.28, 0.04),
      glowMaterial(labelColor, 0.9)
    );
    label.position.set(bx, CONFIG.groundHeight + size / 2, bz + size / 2 + 0.02);
    group.add(label);

    // A couple of slim metallic straps across the top, like packing tape.
    for (const s of [-1, 1]) {
      const strap = new THREE.Mesh(
        new THREE.BoxGeometry(size * 0.12, size + 0.02, size + 0.02),
        material(COLORS.metal)
      );
      strap.position.set(bx + s * size * 0.3, CONFIG.groundHeight + size / 2, bz);
      group.add(strap);
    }
    return box;
  }

  // The main interactive box (slightly bigger, in front).
  cargoBox(0, 0, 0.9, COLORS.accent);

  // Two smaller decorative boxes behind and beside it.
  cargoBox(-1.0, -0.4, 0.6, COLORS.accent2);
  cargoBox(0.9, -0.2, 0.6, COLORS.accent);

  // A small holographic "NEW HOME?" sign on a thin pole above the main box.
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.8, 6),
    material(COLORS.metalDark)
  );
  pole.position.set(0, CONFIG.groundHeight + 1.0, 0);
  group.add(pole);

  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.32, 0.08),
    glowMaterial(COLORS.accent, 1.1)
  );
  sign.position.set(0, CONFIG.groundHeight + 1.45, 0);
  group.add(sign);

  // A tiny glowing "keepsake" dot (a small memento on top of the main box).
  const keepsake = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 8, 6),
    glowMaterial(COLORS.accentOrange, 1.2)
  );
  keepsake.position.set(0.25, CONFIG.groundHeight + 0.95, 0.1);
  group.add(keepsake);

  group.position.set(x, 0, z);
  return group;
}

// ---------- Treasure chests (Stage 2) ----------

// A futuristic treasure chest. It has a hinged lid that can open, glowing
// trim, and a warm inner light that shows when it is opened.
function createTreasureChest(x, z, reward) {
  const chest = new THREE.Group();

  // The main body.
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.9, 1.0),
    material(COLORS.chestBody)
  );
  body.position.y = CONFIG.groundHeight + 0.45;
  body.castShadow = true;
  body.receiveShadow = true;
  chest.add(body);

  // A glowing strip around the bottom.
  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.12, 1.1),
    glowMaterial(COLORS.chestGlow, 0.9)
  );
  strip.position.y = CONFIG.groundHeight + 0.1;
  chest.add(strip);

  // The lid. It is stored in its own group so it can rotate around the
  // back edge (like a real hinge).
  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, CONFIG.groundHeight + 0.9, -0.5); // hinge at back
  const lid = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.5, 1.0),
    material(COLORS.chestTrim)
  );
  lid.position.set(0, 0.25, 0.5); // sit above the hinge point
  lid.castShadow = true;
  lidGroup.add(lid);

  // A purple glowing stripe across the lid.
  const lidStripe = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.1, 0.2),
    glowMaterial(COLORS.chestGlow2, 1.0)
  );
  lidStripe.position.set(0, 0.48, 0.5);
  lidGroup.add(lidStripe);
  chest.add(lidGroup);

  // A glowing dot on the front (the "lock").
  const lock = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 8, 6),
    glowMaterial(COLORS.chestGlow, 1.1)
  );
  lock.position.set(0, CONFIG.groundHeight + 0.55, 0.52);
  chest.add(lock);

  // The warm light that glows from inside once the chest is opened.
  const innerLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 8, 6),
    glowMaterial(COLORS.chestInner, 0.0)
  );
  innerLight.position.set(0, CONFIG.groundHeight + 0.6, 0);
  innerLight.visible = false;
  chest.add(innerLight);

  chest.position.set(x, 0, z);

  // Remember the important parts so the opening animation can move them.
  chest.userData.lidGroup = lidGroup;
  chest.userData.innerLight = innerLight;
  chest.userData.lock = lock;
  chest.userData.opened = false;
  chest.userData.opening = false;
  chest.userData.openProgress = 0; // 0 = closed, 1 = fully open
  chest.userData.reward = reward;
  return chest;
}

// Paint a 💰 emoji on the wall of the building nearest to a mystery chest,
// and move the (invisible) chest to just behind that painted spot, so the
// "Press E" prompt and the opening sparkles come from the picture.
// The buildings next to chests are the 8-sided robot lab (wall radius 2.6),
// so the picture is put on the flat wall face that points at the chest.
function addMysteryChestMark(chest) {
  // 1. Find the closest building.
  let lab = BUILDING_SPOTS[0];
  for (const spot of BUILDING_SPOTS) {
    if (Math.hypot(spot[0] - chest.position.x, spot[1] - chest.position.z) <
        Math.hypot(lab[0] - chest.position.x, lab[1] - chest.position.z)) {
      lab = spot;
    }
  }

  // 2. Pick the flat wall face that points towards the chest. An 8-sided
  //    cylinder has its corners at 0, 45, 90... degrees, so the middles of
  //    its faces are at 22.5 + n * 45 degrees.
  const step = Math.PI / 4;
  const toChest = Math.atan2(chest.position.x - lab[0], chest.position.z - lab[1]);
  const face = Math.PI / 8 + Math.round((toChest - Math.PI / 8) / step) * step;
  const wall = 2.6 * Math.cos(Math.PI / 8);   // distance to the flat face
  const dirX = Math.sin(face);
  const dirZ = Math.cos(face);

  // 3. Draw the emoji (with a soft blue glow behind it) on a canvas.
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const glow = ctx.createRadialGradient(128, 128, 20, 128, 128, 126);
  glow.addColorStop(0, 'rgba(120, 230, 255, 0.7)');
  glow.addColorStop(1, 'rgba(120, 230, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 256, 256);
  ctx.font = '185px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('💰', 128, 138);

  const picture = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2
    })
  );
  picture.position.set(
    lab[0] + dirX * (wall + 0.03),
    CONFIG.groundHeight + 1.0,
    lab[1] + dirZ * (wall + 0.03)
  );
  picture.rotation.y = face;   // face outwards, away from the building
  scene.add(picture);

  // 4. Move the invisible chest to just inside that wall face.
  chest.position.x = lab[0] + dirX * (wall - 0.2);
  chest.position.z = lab[1] + dirZ * (wall - 0.2);
  chest.userData.wallMark = picture;
}

// ---------- Cinematic sky: gradient, planets, nebulae, particles ----------

// A giant sky dome with a colour gradient from deep navy up top to
// a slightly lighter teal near the horizon. This gives the sky depth
// instead of one flat colour.
function makeSkyDome() {
  const geo = new THREE.SphereGeometry(240, 24, 12);
  const colors = [];
  const top = new THREE.Color(COLORS.space);
  const mid = new THREE.Color(0x0a1533);
  const bottom = new THREE.Color(0x12304a);

  // Colour each vertex of the dome: darker at the top, lighter at the bottom.
  const pos = geo.attributes.position;
  const y = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    y.set(pos.getX(i), pos.getY(i), pos.getZ(i)).normalize();
    const t = Math.max(0, Math.min(1, y.y * 0.5 + 0.5)); // 0 at bottom, 1 at top
    const c = new THREE.Color();
    if (t < 0.5) c.copy(bottom).lerp(mid, t * 2);
    else c.copy(mid).lerp(top, (t - 0.5) * 2);
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

  const dome = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })
  );
  return dome;
}

// A distant planet: a big glowing ball with a subtle coloured ring.
function makePlanet(x, y, z, size, color, ringColor) {
  const planet = new THREE.Group();

  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(size, 20, 16),
    new THREE.MeshLambertMaterial({ color: color, flatShading: true, fog: false })
  );
  planet.add(ball);

  // A soft glow ring around the planet (a tilted torus).
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(size * 1.5, size * 0.08, 6, 32),
    glowMaterial(ringColor, 0.7)
  );
  ring.rotation.x = Math.PI * 0.4;
  ring.rotation.z = 0.5;
  planet.add(ring);

  planet.position.set(x, y, z);
  return planet;
}

// A soft nebula cloud: a few large, see-through glowing blobs.
function makeNebula(x, y, z, color) {
  const nebula = new THREE.Group();
  const blobMat = new THREE.MeshBasicMaterial({
    color: color,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    fog: false
  });
  for (let i = 0; i < 5; i++) {
    const blob = new THREE.Mesh(new THREE.SphereGeometry(20 + i * 8, 8, 6), blobMat);
    blob.position.set((i - 2) * 14, (i % 3) * 10 - 8, (i % 2) * 12 - 6);
    blob.scale.set(1.6, 0.6, 0.8);
    nebula.add(blob);
  }
  nebula.position.set(x, y, z);
  return nebula;
}

// Floating glowing dust particles, drawn as one "Points" cloud.
// One Points object is much faster than many separate little spheres.
function makeParticles() {
  const count = CONFIG.particleCount;
  const positions = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    // Scatter them in a big bubble around the island.
    const r = 8 + Math.random() * 45;
    const a = Math.random() * Math.PI * 2;
    const h = (Math.random() - 0.3) * 30 + 4;
    positions[i * 3] = Math.cos(a) * r;
    positions[i * 3 + 1] = h;
    positions[i * 3 + 2] = Math.sin(a) * r;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  // A small round glow for each particle.
  const texture = makeGlowTexture();

  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    color: COLORS.particle,
    size: 0.5,
    map: texture,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));

  // Remember where each particle started so we can drift it gently.
  points.userData.basePositions = positions.slice();
  return points;
}

// A tiny soft white dot, used to make particles and lights look round.
function makeGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.6)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(canvas);
}

// The whole cinematic sky: gradient dome + stars + planets + nebulae.
function createAtmosphere() {
  const atmosphere = new THREE.Group();

  atmosphere.add(makeSkyDome());

  // A rich starfield: many tiny dots, some blue, some warm, some white.
  const starGroup = new THREE.Group();
  const starColors = [COLORS.star, COLORS.starBlue, COLORS.starWarm];
  for (let i = 0; i < CONFIG.starCount; i++) {
    const size = 0.1 + Math.random() * 0.35;
    const star = new THREE.Mesh(
      new THREE.SphereGeometry(size, 5, 3),
      glowMaterial(starColors[i % 3], 0.9)
    );
    // Spread them in a dome above the island.
    const a = Math.random() * Math.PI * 2;
    const up = 10 + Math.random() * 90;
    star.position.set(
      Math.cos(a) * (60 + Math.random() * 160),
      up,
      Math.sin(a) * (60 + Math.random() * 160)
    );
    starGroup.add(star);
  }
  atmosphere.add(starGroup);
  atmosphere.userData.stars = starGroup;

  // Distant planets.
  atmosphere.add(makePlanet(-170, 65, -190, 26, COLORS.planetA, COLORS.accent2));
  atmosphere.add(makePlanet(150, 45, -210, 18, COLORS.planetB, COLORS.accent));
  atmosphere.add(makePlanet(-60, 90, -230, 11, COLORS.planetC, COLORS.accentOrange));

  // Soft nebula clouds in the distance.
  atmosphere.add(makeNebula(-130, 55, -200, COLORS.nebulaA));
  atmosphere.add(makeNebula(120, 70, -220, COLORS.nebulaB));
  atmosphere.add(makeNebula(0, 40, -240, COLORS.nebulaC));

  return atmosphere;
}

// A collectable energy crystal. It can be cyan, blue or purple, and each
// one is a slightly different size so the island feels varied.
function makeCrystal(x, z, size) {
  const crystal = new THREE.Group();

  // Pick a colour that loops through cyan -> blue -> purple.
  const palette = [COLORS.crystal, COLORS.screen, COLORS.accent2];
  const color = palette[Math.abs(Math.round(x + z)) % palette.length];
  const s = size === undefined ? 1.0 : size;

  // Two cone-shaped crystals joined into a diamond shape.
  const top = new THREE.Mesh(
    new THREE.ConeGeometry(0.45 * s, 0.9 * s, 6),
    glowMaterial(color, 1.2)
  );
  top.position.y = 0.45 * s;
  crystal.add(top);

  const bottom = new THREE.Mesh(
    new THREE.ConeGeometry(0.45 * s, 0.9 * s, 6),
    glowMaterial(color, 1.2)
  );
  bottom.position.y = -0.45 * s;
  bottom.rotation.x = Math.PI;
  crystal.add(bottom);

  crystal.position.set(x, CONFIG.groundHeight + 1.2 * s, z);
  crystal.userData.baseY = crystal.position.y;
  crystal.userData.spinSpeed = CONFIG.crystalSpinSpeed + (Math.random() * 0.02 - 0.01);
  crystal.userData.bobPhase = Math.random() * Math.PI * 2;
  return crystal;
}

// ---------- Custom 3D models (Blender .glb) ----------
// `makeCrystal` builds a placeholder out of two cones. As soon as the custom
// GLB has downloaded, `useModel` swaps the LOOK of that crystal for the real
// model but keeps the exact same group: the group is what the game moves,
// spins, bobs up and down and hides when collected. That means a missing,
// broken or slow model can never break gameplay — you just keep the cones.
//
// All the model settings (path, scale, rotation, shadows, animations,
// collision) live in models/model-library.js → MODEL_CONFIG.

const modelSlots = [];        // groups waiting for their custom model

// Replace a placeholder group's look with a loaded model, once it is ready.
// `onApplied` (optional) runs when the model is actually in the scene — the
// player robot uses it to set up its animation mixer.
function useModel(group, modelName, options, onApplied) {
  if (!window.ModelLibrary) return;         // library not included → keep cones
  const slot = {
    group: group,
    name: modelName,
    options: options || {},
    onApplied: onApplied || null,
    applied: false
  };
  modelSlots.push(slot);
  // The download runs in the background, so the first frame is never delayed.
  ModelLibrary.load(modelName).then(function () {
    applyModelSlot(slot);
  });
}

function applyModelSlot(slot) {
  if (slot.applied) return;
  const group = slot.group;
  if (!group || !group.parent) return;      // that object left the world
  const instance = ModelLibrary.clone(slot.name, slot.options);
  if (!instance) return;                    // loading failed → keep the cones
  slot.applied = true;

  // Hide the primitive shapes, but keep the group alive: it holds the
  // crystal's position and drives its spin/bob.
  group.traverse(function (child) {
    if (child.isMesh) child.visible = false;
  });
  group.add(instance);
  group.userData.usesModel = true;
  console.log('[game] custom model "' + slot.name + '" is now showing.');
  if (slot.onApplied) slot.onApplied(instance);
}

// Create one collectable crystal and try to upgrade its look to the GLB.
function placeCrystal(x, z, size) {
  const crystal = makeCrystal(x, z, size);
  scene.add(crystal);
  crystals.push(crystal);
  // The cone crystal is ~1.8 units tall at size 1, so keep that proportion.
  const s = size === undefined ? 1 : size;
  useModel(crystal, 'crystal', { fitHeight: 1.7 * s });
  return crystal;
}

// ---------- Personal-memory props: giant blue crystal + broken radio ----------

// A GIANT blue crystal that reuses the same crystal model as the pickups,
// scaled up and tinted deep blue, floating above a glowing pedestal.
// It is NOT a pickup (it is not in the crystals list); it is interactive.
function makeGiantBlueCrystal(x, z) {
  const holder = new THREE.Group();

  // The glowing pedestal on the ground (does not move).
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(1.5, 1.8, 0.35, 8),
    material(COLORS.metalDark)
  );
  pedestal.position.y = CONFIG.groundHeight + 0.18;
  holder.add(pedestal);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.55, 0.07, 6, 24),
    glowMaterial(0x2f7bff, 1.4)
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = CONFIG.groundHeight + 0.38;
  holder.add(ring);

  // The crystal itself: big blue cones as a placeholder, swapped for the
  // real crystal model (same one as the small pickups) once it loads.
  const s = 3.0;
  const crystal = new THREE.Group();
  const blue = 0x2f7bff;
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.45 * s, 0.9 * s, 6), glowMaterial(blue, 1.1));
  top.position.y = 0.45 * s;
  crystal.add(top);
  const bottom = new THREE.Mesh(new THREE.ConeGeometry(0.45 * s, 0.9 * s, 6), glowMaterial(blue, 1.1));
  bottom.position.y = -0.45 * s;
  bottom.rotation.x = Math.PI;
  crystal.add(bottom);
  crystal.position.y = CONFIG.groundHeight + 3.4;
  holder.add(crystal);
  useModel(crystal, 'crystal', {
    fitHeight: 1.7 * s,
    tint: 0x3d7dff,
    glow: 0x1f5bff,
    glowIntensity: 0.9
  });

  // A soft blue light so the crystal colours the ground around it.
  const light = new THREE.PointLight(0x3d7dff, 1.4, 12);
  light.position.y = CONFIG.groundHeight + 3.4;
  holder.add(light);

  holder.position.set(x, 0, z);
  holder.userData.crystal = crystal;
  holder.userData.ring = ring;
  return holder;
}

// An old, broken radio on a little crate. Pressing it never plays music.
function makeBrokenRadio(x, z) {
  const radio = new THREE.Group();

  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.6, 0.9), material(0x6b5a45));
  crate.position.y = CONFIG.groundHeight + 0.3;
  radio.add(crate);

  // The radio body sits slightly crooked on the crate.
  const body = new THREE.Group();
  body.position.y = CONFIG.groundHeight + 0.6;
  body.rotation.z = 0.06;
  body.scale.setScalar(1.35);     // a little bigger so it is easy to spot
  radio.add(body);

  const box = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.6, 0.45), material(0x8a6f8f));
  box.position.y = 0.3;
  body.add(box);

  // Speaker grill (dark disc) and a tuning dial on the front.
  const grill = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 12), material(0x2a2238));
  grill.rotation.x = Math.PI / 2;
  grill.position.set(-0.22, 0.3, 0.24);
  body.add(grill);
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 10), material(COLORS.metal || 0x8a97a8));
  dial.rotation.x = Math.PI / 2;
  dial.position.set(0.25, 0.36, 0.24);
  body.add(dial);

  // The little "ON" light — it flickers but never really turns on.
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), glowMaterial(0xff4d6d, 0.6));
  led.position.set(0.25, 0.16, 0.24);
  body.add(led);

  // A bent antenna.
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 5), material(0xb8c2d0));
  antenna.position.set(0.35, 0.95, 0);
  antenna.rotation.z = -0.5;
  body.add(antenna);
  const antenna2 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.35, 5), material(0xb8c2d0));
  antenna2.position.set(0.66, 1.42, 0);
  antenna2.rotation.z = 0.9;
  body.add(antenna2);

  radio.position.set(x, 0, z);
  radio.rotation.y = 0.5;          // turned a little toward the start spot
  radio.userData.body = body;
  radio.userData.led = led;
  radio.userData.shake = 0;        // > 0 while it rattles after a press
  return radio;
}

// What the radio "says" each time it is pressed (it never plays music).
const BROKEN_RADIO_LINES = [
  '*click* ... *bzzzt* ... *krrrsh* ...\n\nNo music. Not even one note.\n\nFun fact: the creator isn\'t really a music person. I don\'t listen to much music, and singing isn\'t exactly my superpower. Maybe that\'s why this world has no soundtrack!',
  '*click click* ... *fzzzt* ...\n\nStill nothing. 0 TRACKS FOUND.',
  'You turn the dial all the way. *krrrsh* ... silence.',
  '*bonk* You tap it on the side. The little light blinks... then gives up.'
];
let brokenRadioPresses = 0;
let brokenRadio = null;
let giantBlueCrystal = null;

// Show a short message from a world prop in the existing dialogue panel
// (same pause behaviour as the NPCs and the moving box).
function showPropMessage(name, text) {
  dialogueName.textContent = name;
  dialogueText.textContent = text;
  dialoguePanel.classList.remove('hidden');
  dialogueOpen = true;
  hideInteractionPrompt();
}

function inspectGiantBlueCrystal() {
  showPropMessage('Giant Blue Crystal',
    'Of course the biggest crystal on the island is blue. Blue is my favorite color ' +
    '— I guess I didn\'t even try to hide it. That\'s why this whole world glows blue!');
  discoverPersonalFact('blue_lover');
}

function pressBrokenRadio() {
  // The first press reveals the memory; after that it cycles through
  // the "still broken" lines.
  const text = brokenRadioPresses === 0
    ? BROKEN_RADIO_LINES[0]
    : BROKEN_RADIO_LINES[1 + ((brokenRadioPresses - 1) % (BROKEN_RADIO_LINES.length - 1))];
  brokenRadioPresses++;
  if (brokenRadio) brokenRadio.userData.shake = 40;   // rattle for ~40 frames
  showPropMessage('Broken Radio', text);
  discoverPersonalFact('not_music_person');
}

// ---------- MY WORK: research display tank + showcase popup ----------

// A small glass display tank on a pedestal. Inside, a glowing holographic
// fish tail sways as if it were swimming, and tiny bubbles drift upward.
function makeWorkTank(x, z) {
  const tank = new THREE.Group();
  const g = CONFIG.groundHeight;

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.3, 0.7, 8), material(COLORS.metalDark));
  base.position.y = g + 0.35;
  tank.add(base);
  const trim = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.06, 6, 24), glowMaterial(0x7a5cff, 1.3));
  trim.rotation.x = Math.PI / 2;
  trim.position.y = g + 0.72;
  tank.add(trim);

  // The glass: a see-through cylinder with a faint blue tint.
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.95, 2.0, 16, 1, true),
    new THREE.MeshLambertMaterial({ color: 0x9fdcff, transparent: true, opacity: 0.22,
                                    side: THREE.DoubleSide, depthWrite: false })
  );
  glass.position.y = g + 1.75;
  tank.add(glass);
  // "Water" inside, a little more opaque.
  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 0.9, 1.7, 16),
    new THREE.MeshLambertMaterial({ color: 0x2f8cff, emissive: 0x0b3a7a, emissiveIntensity: 0.6,
                                    transparent: true, opacity: 0.25, depthWrite: false })
  );
  water.position.y = g + 1.6;
  tank.add(water);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.12, 16), glowMaterial(0x34f5ff, 0.9));
  lid.position.y = g + 2.8;
  tank.add(lid);

  // The holographic fish tail: a forked fin shape (like the real one) on a
  // small purple mount, swaying left and right.
  const finShape = new THREE.Shape();
  finShape.moveTo(-0.12, 0);
  finShape.lineTo(0.12, 0);
  finShape.quadraticCurveTo(0.22, 0.45, 0.62, 0.95);
  finShape.quadraticCurveTo(0.25, 0.8, 0, 0.72);
  finShape.quadraticCurveTo(-0.25, 0.8, -0.62, 0.95);
  finShape.quadraticCurveTo(-0.22, 0.45, -0.12, 0);
  const fin = new THREE.Mesh(
    new THREE.ShapeGeometry(finShape),
    new THREE.MeshLambertMaterial({ color: 0xcfefff, emissive: 0x6fd6ff, emissiveIntensity: 0.9,
                                    transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  const tail = new THREE.Group();
  const mount = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.18), glowMaterial(0x9b5cff, 0.9));
  tail.add(mount);
  fin.position.y = 0.06;
  tail.add(fin);
  tail.position.y = g + 1.05;
  tank.add(tail);

  // A few rising bubbles.
  const bubbles = [];
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.045 + (i % 3) * 0.015, 8, 6),
                             glowMaterial(0xbfeaff, 0.8));
    b.position.set(Math.cos(i * 2.1) * 0.55, g + 0.9 + i * 0.28, Math.sin(i * 2.1) * 0.55);
    tank.add(b);
    bubbles.push(b);
  }

  // A soft light so the tank glows on the island floor.
  const light = new THREE.PointLight(0x6fd6ff, 1.0, 8);
  light.position.y = g + 1.8;
  tank.add(light);

  tank.position.set(x, 0, z);
  tank.userData.tail = tail;
  tank.userData.bubbles = bubbles;
  tank.userData.trim = trim;
  return tank;
}

let workTank = null;
const workPanel = document.getElementById('work-panel');

// Open the MY WORK showcase popup (pauses play through controlMode).
function openWorkPanel() {
  if (!workPanel) return;
  if (dialogueOpen) closeDialogue();
  if (terminalOpen) closeTerminal();
  document.getElementById('work-eyebrow').textContent = MY_WORK.eyebrow;
  document.getElementById('work-title').textContent = MY_WORK.title;
  document.getElementById('work-tags').textContent = MY_WORK.tags;
  document.getElementById('work-text').textContent = MY_WORK.text;
  const photo = document.getElementById('work-photo');
  if (photo.getAttribute('src') !== MY_WORK.photo) photo.src = MY_WORK.photo;
  photo.alt = MY_WORK.photoAlt;
  workPanel.classList.remove('hidden');
  workOpen = true;
  hideInteractionPrompt();
}

function closeWorkPanel() {
  workOpen = false;
  if (workPanel) workPanel.classList.add('hidden');
}

// Pressing E at the tank: show the work, and unlock its About Me card.
function inspectWorkTank() {
  openWorkPanel();
  discoverPersonalFact(MY_WORK.factId);
}

// Per-frame animation for the two props (slow crystal spin, radio rattle).
function animateMemoryProps() {
  if (giantBlueCrystal) {
    const c = giantBlueCrystal.userData.crystal;
    c.rotation.y += 0.006;
    c.position.y = CONFIG.groundHeight + 3.4 + Math.sin(tick * 0.03) * 0.18;
    giantBlueCrystal.userData.ring.material.emissiveIntensity = 1.1 + Math.sin(tick * 0.05) * 0.4;
  }
  if (workTank) {
    const w = workTank.userData;
    // the tail sways like it is swimming; bubbles rise and loop
    w.tail.rotation.y = Math.sin(tick * 0.05) * 0.6;
    w.tail.rotation.z = Math.sin(tick * 0.05 + 1) * 0.08;
    w.bubbles.forEach(function (b, i) {
      b.position.y += 0.012 + (i % 3) * 0.004;
      if (b.position.y > CONFIG.groundHeight + 2.6) b.position.y = CONFIG.groundHeight + 0.9;
    });
    w.trim.material.emissiveIntensity = 1.0 + Math.sin(tick * 0.04) * 0.4;
  }
  if (brokenRadio) {
    const u = brokenRadio.userData;
    // the LED flickers weakly, as if it is trying very hard
    u.led.material.emissiveIntensity = (tick % 90 < 6) ? 1.6 : 0.4;
    if (u.shake > 0) {
      u.shake--;
      u.body.rotation.z = 0.06 + Math.sin(u.shake * 1.3) * 0.08 * (u.shake / 40);
      u.body.position.x = Math.sin(u.shake * 2.1) * 0.03;
    }
  }
}

// Add a BRAND-NEW custom model to the world (it replaces nothing).
// This is the easiest way to start using your own models:
//
//   spawnModel('tree', { x: 6, z: -4, collide: 1.2 });
//
// options: x, y, z (y defaults to the ground), scale, fitHeight, rotationDeg,
//          collide (true or a radius), interactive, label, distance, action.
function spawnModel(name, options) {
  const opt = options || {};
  const holder = new THREE.Group();
  holder.position.set(
    opt.x || 0,
    opt.y === undefined ? CONFIG.groundHeight : opt.y,
    opt.z || 0
  );
  holder.name = 'spawn:' + name;
  scene.add(holder);

  // A round obstacle so the player cannot walk through the model.
  if (opt.collide) {
    obstacles.push({
      x: holder.position.x,
      z: holder.position.z,
      r: opt.collide === true ? 1 : opt.collide
    });
  }

  // An optional "press E" interaction.
  if (opt.interactive) {
    const info = {
      object: holder,
      distance: opt.distance || 3,
      label: opt.label || 'inspect',
      available: true,
      action: opt.action || null
    };
    holder.userData.interactInfo = info;
    registerInteractable(info);
  }

  useModel(holder, name, opt);
  return holder;
}

// The player = boxes + spheres + a glowing visor.
// The face points towards -Z, which is "into the screen".
function makePlayer() {
  const player = new THREE.Group();

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.6), material(COLORS.robot));
  body.position.y = 1.45;
  body.castShadow = true;
  player.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), material(COLORS.robot));
  head.position.y = 2.35;
  head.castShadow = true;
  player.add(head);

  // A glowing visor across the face.
  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.16, 0.12),
    glowMaterial(COLORS.accent, 1.0)
  );
  visor.position.set(0, 2.4, -0.44);
  player.add(visor);

  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.8, 0.3), material(COLORS.robotDark));
    arm.position.set(side * 0.62, 1.45, 0);
    player.add(arm);
  }

  // A little antenna on top of the player's head.
  const antenna = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.4, 4),
    material(COLORS.metalDark)
  );
  antenna.position.y = 2.95;
  player.add(antenna);

  const antennaBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 6, 4),
    glowMaterial(COLORS.accent2, 1.0)
  );
  antennaBall.position.y = 3.15;
  player.add(antennaBall);

  // We keep the legs in a list so we can swing them when walking.
  const legs = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.9, 0.35), material(COLORS.robotDark));
    leg.position.set(side * 0.24, 0.45, 0);
    leg.castShadow = true;
    player.add(leg);
    legs.push(leg);
  }
  player.userData.legs = legs;

  player.position.set(START_SPOT[0], CONFIG.groundHeight, START_SPOT[1]);
  return player;
}

/* ---------- The animated player robot (models/robot.glb) ----------
   The robot is a rigged Blender model with three clips:

       Idle_Subtle  →  standing still   (loops)
       Walk         →  walking         (loops)
       Interact     →  pressing E      (plays once, then goes back)

   The model is only the LOOK of the player. Walking, collision, the camera,
   interaction detection and objective triggers all keep using
   `player.position` / `player.rotation`, so gameplay cannot break if the
   model is missing — the original box robot simply stays visible instead. */

const PLAYER_MODEL = 'robot';        // key in MODEL_CONFIG (models/model-library.js)

let playerMixer = null;              // built ONCE, never per frame
const playerActions = {};            // 'idle' | 'walk' | 'interact'
let playerAnimState = '';            // which clip is currently faded in
let playerModelReady = false;        // has the GLB replaced the box robot?
let playerMoving = false;            // is the player walking this frame?
let playerInteracting = false;       // is the one-shot interact clip playing?

const playerAnimClock = new THREE.Clock();

// Find a clip by name, ignoring case, spaces, underscores and dashes.
// The names inside the file may not be spelled the way we expect, so we try
// an exact match first and then a "contains" match.
function findPlayerClip(clips, wantedNames) {
  const normalise = function (text) {
    return String(text).toLowerCase().replace(/[^a-z0-9]/g, '');
  };
  const pool = clips.map(function (clip) {
    return { clip: clip, key: normalise(clip.name) };
  });
  const keys = wantedNames.map(normalise);

  for (const key of keys) {                       // 1. exact name
    const hit = pool.find(function (p) { return p.key === key; });
    if (hit) return hit.clip;
  }
  for (const key of keys) {                       // 2. partial name
    const hit = pool.find(function (p) { return p.key.indexOf(key) !== -1; });
    if (hit) return hit.clip;
  }
  return null;
}

// Crossfade to another clip so the robot never snaps between poses.
function fadeToPlayerAnim(state, fadeSeconds) {
  const next = playerActions[state];
  if (!next || playerAnimState === state) return;   // already showing it

  const prev = playerActions[playerAnimState];

  next.reset();
  next.enabled = true;
  next.setEffectiveTimeScale(1);
  next.setEffectiveWeight(1);
  next.play();

  // crossFadeTo blends the old clip out while the new one blends in.
  if (prev && prev !== next && fadeSeconds > 0) {
    prev.crossFadeTo(next, fadeSeconds, false);
  }
  playerAnimState = state;
}

// Play the interaction clip once. Called when an interaction actually fires
// (a real press of E on an object) — never just because the player is near.
function playPlayerInteract() {
  const action = playerActions.interact;
  if (!action) return;

  if (playerAnimState === 'interact') {   // re-trigger a fresh take
    action.reset();
    action.play();
    playerInteracting = true;
    return;
  }
  playerInteracting = true;
  fadeToPlayerAnim('interact', 0.12);
}

// Called once the GLB is really in the scene.
function setupPlayerAnimations(instance) {
  const clips = instance.userData.clips || [];
  if (clips.length === 0) {
    console.warn('[player] robot.glb has no animation clips — the robot will hold a pose.');
    playerModelReady = true;
    return;
  }
  console.log('[player] clips in robot.glb: ' +
    clips.map(function (c) { return '"' + c.name + '"'; }).join(', '));

  // Map the file's clips onto our three states.
  const idleClip = findPlayerClip(clips, ['idel subtle', 'idle subtle', 'idle', 'idel']) || clips[0];
  const walkClip = findPlayerClip(clips, ['walk1', 'walk', 'run']);
  const interactClip = findPlayerClip(clips, ['interact', 'interection', 'use']);

  playerMixer = new THREE.AnimationMixer(instance);

  playerActions.idle = playerMixer.clipAction(idleClip);
  playerActions.idle.setLoop(THREE.LoopRepeat, Infinity);

  if (walkClip) {
    playerActions.walk = playerMixer.clipAction(walkClip);
    playerActions.walk.setLoop(THREE.LoopRepeat, Infinity);
  } else {
    console.warn('[player] no walk clip found — walking will keep the idle clip.');
  }

  if (interactClip) {
    playerActions.interact = playerMixer.clipAction(interactClip);
    playerActions.interact.setLoop(THREE.LoopOnce, 1);
    playerActions.interact.clampWhenFinished = true;
  }

  // When the one-shot finishes, hand control back to idle/walk.
  playerMixer.addEventListener('finished', function (event) {
    if (event.action === playerActions.interact) {
      playerInteracting = false;
    }
  });

  playerModelReady = true;
  fadeToPlayerAnim('idle', 0);            // idle is the default state
  console.log('[player] ready — idle "' + idleClip.name + '", walk "' +
    (walkClip ? walkClip.name : 'none') + '", interact "' +
    (interactClip ? interactClip.name : 'none') + '"');
}

// Start loading the robot. The box robot stays on screen until it arrives.
function loadPlayerModel() {
  if (!window.ModelLibrary) {
    console.warn('[player] ModelLibrary not found — keeping the built-in robot.');
    return;
  }
  useModel(player, PLAYER_MODEL, {}, setupPlayerAnimations);
}

// Pick the right clip for this frame. Runs after movePlayer() every frame.
function updatePlayerAnimations() {
  if (!playerMixer) return;

  // Walking always wins over the one-shot "interact" clip. Without this,
  // walking away right after using something (e.g. stepping out of a
  // portal) slid the robot along in the interact pose ("drifting") until
  // that clip finished.
  if (playerInteracting && playerMoving) playerInteracting = false;

  // While the one-shot interaction plays (and we stand still), leave it alone.
  if (!playerInteracting) {
    fadeToPlayerAnim(playerMoving ? 'walk' : 'idle', 0.22);
  }

  // Clamp dt so a background tab can't make the animation jump.
  playerMixer.update(Math.min(playerAnimClock.getDelta(), 0.1));
}

// Put the robot back into a clean idle (used by restart).
function resetPlayerAnimations() {
  playerMoving = false;
  playerInteracting = false;
  if (!playerMixer) return;

  playerAnimState = '';
  for (const key in playerActions) playerActions[key].stop();
  fadeToPlayerAnim('idle', 0);
}


/* =============================================================
   [ GAME CODE ] 4. THINGS THE GAME REMEMBERS
   ============================================================= */
let score = 0;
let gameWon = false;
let tick = 0;                 // a simple counter that goes up every frame
let player;
let energyCore;
let atmosphere;
let particles;
const crystals = [];
const robots = [];
const drones = [];
const towers = [];
const radars = [];
const holograms = [];
const obstacles = [];         // places the player cannot walk through
const floatRocks = [];        // rocks that bob up and down
const keys = {};              // which keys are being held down right now
const interactables = [];     // objects the player can press E to interact with
let currentInteractable = null; // the nearest interactive object right now
let interactWasDown = false;  // remembers if E was already held, to avoid repeats
let energy = 0;               // energy points earned from opening chests
const chests = [];            // all the treasure chests in the world
const chestBursts = [];       // particle bursts that fade out after opening
const crystalBursts = [];     // particle bursts that pop when a crystal is collected
const npcs = [];              // friendly robot NPCs the player can talk to
let dialogueOpen = false;     // is the dialogue panel showing right now?
let workOpen = false;         // is the MY WORK showcase popup showing?
let activeNPC = null;         // the NPC whose dialogue is currently open
let terminalOpen = false;     // is the data terminal panel showing right now?
let hovercraft = null;        // the rideable hovercraft
let vehicleMode = false;      // is the player driving the hovercraft?
const portals = [];           // teleportation portals
const portalInfo = [];        // extra data for each portal (destination)
const islands = [];           // the three floating islands (for animations)
const energyReactors = [];    // energy reactors that spin their rings
const landingPads = [];       // automatic landing pads = {index, x, z, radius, group, ring}
let dataConsole = null;       // the interactive data console (for animation)
let currentIsland = 0;        // which island the player is standing on
let teleporting = false;      // is a teleport animation running right now?
let teleportFlash = 0;        // countdown for the teleport flash effect

// --- Flight state (seamless flying between islands) ---
const vehicleVelocity = new THREE.Vector3(); // current 3D speed of the vehicle
let forwardSpeed = 0;         // horizontal forward speed (separate from climb)
let flightHeading = 0;        // the vehicle's facing angle (radians)
let flightStatus = 'GROUNDED'; // 'GROUNDED', 'FLYING' or 'LANDING'
let landingIslandIndex = -1;   // which island we are landing on (-1 = none)
const engineTrail = [];        // glowing particles left behind by the engines
let engineTrailTimer = 0;      // small timer to space out trail particles
let lastFrameTime = performance.now(); // for delta-time (frame-rate independent) movement

// --- Automatic landing state ---
let autoLanding = false;       // is an automatic landing sequence running?
let autoLandingPad = null;     // the landing pad we are guiding toward
let autoLandingProgress = 0;   // 0..1, how far through the landing we are
let autoLandThenExit = false;  // step out automatically once this landing ends?
let landingAvailable = false;  // can the player start an auto-land right now?
let landingAvailablePad = null; // which pad is offering the landing
let controlHintTimer = null;   // timeout handle for auto-fading the control hint
let titleFadeTimer = null;     // timeout handle for fading out the game title

// --- Mission state (Final Stage) ---
// The seven objectives the player works through, in order. Each has:
//   id    - a short name used in code
//   text  - what the mission panel shows while this is the current objective
//   check - how we decide it is done (see updateMission() for details)
const MISSION_OBJECTIVES = [
  { id: 'energy20',   name: 'Power Up Robot Island', reward: null, text: 'Collect at least 20 energy points on Robot Island.' },
  { id: 'chest',      name: 'Open a Treasure Chest', reward: null, text: 'Find and open at least one treasure chest.' },
  { id: 'research',   name: 'Reach Research Island', reward: null, text: 'Visit the Research Island.' },
  { id: 'energy30',   name: 'Gather More Energy',    reward: null, text: 'Collect at least 30 more energy points.' },
  { id: 'unlockEnergy', name: 'Unlock Energy Island', reward: 'Energy Island unlocked', text: 'Unlock the Energy Island (reach 50 energy).' },
  { id: 'reachReactor', name: 'Reach the Reactor',   reward: null, text: 'Reach the central energy reactor on Energy Island.' },
  { id: 'activate',   name: 'Activate the Reactor',  reward: null, text: 'Activate the reactor to complete the mission.' }
];
const ENERGY_ISLAND_INDEX = 2;      // Energy Island is ISLAND_LAYOUT[2]
const ENERGY_ISLAND_UNLOCK_COST = 50; // energy required to unlock Energy Island
let missionObjective = 0;            // which objective (0..6) is current
let energyBaseline = 0;             // energy total when the current objective began
let energyIslandUnlocked = false;   // has the Energy Island been unlocked?
let missionComplete = false;        // has the whole mission been finished?
let reactorActivated = false;       // has the reactor been switched on?
let reactorPulse = 0;               // countdown for the reactor activation animation
let energyCollectedOnRobot = 0;     // energy earned while standing on Robot Island
let objectiveFadeTimer = null;      // timeout handle for fading the toast out
let objectiveQueueTimer = null;     // timeout handle for advancing the toast queue
let freeExplore = false;            // is the player in Free Explore mode?
let missionCompleteShown = false;   // has the mission-complete screen been shown yet?
let objectiveQueue = [];            // notifications waiting to be shown, in order
let objectiveShowing = false;       // is a notification currently on screen?
let energyIslandObjects = [];       // every visible thing on Energy Island (for hiding)
let visitedIslands = [false, false, false]; // one-time arrival tracking per island

// --- Personal Memory Journal state (Phase 1, separate from the mission) ---
// discoveredFacts is a Set of PERSONAL_FACTS ids the player has unlocked.
// It is deliberately NOT tied to energy or the mission objectives, and it
// has its own notification timer so it never touches the objective timers.
const discoveredFacts = new Set();
let aboutMeCollapsed = false;       // is the About Me panel folded into a tab?
let aboutMeHighlightTimer = null;   // timer for the "just found" row glow
let personalDiscoveryTimer = null;  // timer for the "memory discovered" toast

// Phase 3: has the player inspected the moving box near the hovercraft?
// Combined with visiting another island, this unlocks "always_moving".
let movingBoxInspected = false;

// One control mode is active at a time: 'player', 'vehicle' or 'dialogue'.
function controlMode() {
  if (isWelcomeOpen()) return 'dialogue';   // pause while reading the briefing
  if (isCompletionScreenOpen()) return 'dialogue';  // pause on the win screen
  if (dialogueOpen || terminalOpen || workOpen) return 'dialogue';
  if (vehicleMode) return 'vehicle';
  return 'player';
}

// Is the mission-complete screen currently showing (and blocking the game)?
function isCompletionScreenOpen() {
  return gameWon && !freeExplore;
}

// Is the welcome / mission briefing panel currently showing?
function isWelcomeOpen() {
  if (!welcomePanel) return false;
  return !welcomePanel.classList.contains('hidden') &&
         !welcomePanel.classList.contains('fading');
}

const scoreLabel = document.getElementById('score');
const totalLabel = document.getElementById('total');
const winPanel = document.getElementById('win');
const freeExploreBtn = document.getElementById('free-explore');
const interactPrompt = document.getElementById('interact-prompt');
const interactLabel = document.getElementById('interact-label');
const energyLabel = document.getElementById('energy');
const rewardToast = document.getElementById('reward-toast');
const dialoguePanel = document.getElementById('dialogue-panel');
const dialogueName = document.getElementById('dialogue-name');
const dialogueText = document.getElementById('dialogue-text');
const dialogueCloseBtn = document.getElementById('dialogue-close');
const islandBanner = document.getElementById('island-banner');
const terminalPanel = document.getElementById('terminal-panel');
const terminalTitle = document.getElementById('terminal-title');
const terminalText = document.getElementById('terminal-text');
const flightPanel = document.getElementById('flight-panel');
const flightStatusLabel = document.getElementById('flight-status');
const flightSpeedLabel = document.getElementById('flight-speed');
const flightIslandLabel = document.getElementById('flight-island');
const boundaryWarning = document.getElementById('boundary-warning');
const controlHint = document.getElementById('control-hint');
const landHint = document.getElementById('land-hint');
const landingIndicator = document.getElementById('landing-indicator');
const landingIndicatorText = document.getElementById('landing-indicator-text');
const titleCard = document.getElementById('title-card');
const objectivesPanel = document.getElementById('objectives-panel');
const objectivesToggle = document.getElementById('objectives-toggle');
const objectivesBody = document.getElementById('objectives-body');
const welcomePanel = document.getElementById('welcome-panel');
const welcomeStartBtn = document.getElementById('welcome-start');
const missionPanel = document.getElementById('mission-panel');
const missionObjectiveLabel = document.getElementById('mission-objective');
const missionEnergyLabel = document.getElementById('mission-energy');
const missionIslandLabel = document.getElementById('mission-island');
const missionProgressBar = document.getElementById('mission-progress-bar');
const missionProgressLabel = document.getElementById('mission-progress-label');
const objectiveToast = document.getElementById('objective-toast');
const objectiveToastName = document.getElementById('objective-toast-name');
const objectiveToastReward = document.getElementById('objective-toast-reward');

// Personal Memory Journal DOM elements (Phase 1).
const aboutMePanel = document.getElementById('about-me-panel');
const aboutMeToggle = document.getElementById('about-me-toggle');
const aboutMeList = document.getElementById('about-me-list');
const aboutMeCount = document.getElementById('about-me-count');
const aboutMeFinal = document.getElementById('about-me-final');
const personalDiscoveryToast = document.getElementById('personal-discovery-toast');
const personalDiscoveryToastLabel = document.getElementById('personal-discovery-toast-label');
const personalDiscoveryToastName = document.getElementById('personal-discovery-toast-name');


/* =============================================================
   [ GAME CODE ] 5. SET UP THE 3D WORLD
   A "scene" is the world, a "camera" is our eye, and the
   "renderer" draws the picture onto the page.
   ============================================================= */
const scene = new THREE.Scene();
scene.background = new THREE.Color(COLORS.space);   // fallback; the sky dome covers it
scene.fog = new THREE.Fog(COLORS.fog, 80, 380);     // distant islands fade softly into space

const camera = new THREE.PerspectiveCamera(
  60,                                       // field of view
  window.innerWidth / window.innerHeight,   // shape of the window
  0.1, 1000
);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;   // softer, film-like light
renderer.toneMappingExposure = 1.1;
document.getElementById('game').appendChild(renderer.domElement);
// Lets custom models (models/model-library.js) build their soft "studio"
// light (envLight) so your own characters look like they do in Blender.
if (window.ModelLibrary) ModelLibrary.setRenderer(renderer);

// A cool blue light from above, like moonlight, plus a soft fill light.
const moon = new THREE.DirectionalLight(0x9fb8ff, 0.9);
moon.position.set(25, 40, 20);
moon.castShadow = true;
moon.shadow.mapSize.set(1024, 1024);
moon.shadow.camera.left = -35;
moon.shadow.camera.right = 35;
moon.shadow.camera.top = 35;
moon.shadow.camera.bottom = -35;
moon.shadow.camera.far = 100;
scene.add(moon);
scene.add(new THREE.HemisphereLight(0x7f9fff, 0x14102a, 0.7));

// A soft purple rim light from behind, for a cinematic back-glow.
const rimLight = new THREE.DirectionalLight(0x9b5cff, 0.35);
rimLight.position.set(-20, 18, -25);
scene.add(rimLight);

// A warm point light that makes the centre of the island glow.
const coreLight = new THREE.PointLight(COLORS.core, 2.4, 28, 1.5);
coreLight.position.set(0, CONFIG.groundHeight + 2.4, 0);
scene.add(coreLight);


/* =============================================================
   [ GAME CODE ] 5b. SOFT BLOOM (glow) EFFECT
   A simple two-pass trick that makes bright glowing things bloom.
   We draw the scene twice into off-screen pictures, blur the bright
   parts, then add them back on top. If the browser cannot make the
   off-screen pictures, the game still works - it just has no bloom.
   ============================================================= */
let bloom = null;   // holds the bloom helper, or null if unavailable

function setupBloom() {
  try {
    const w = window.innerWidth;
    const h = window.innerHeight;

    // Two smaller off-screen pictures keep the blur fast.
    const rtA = new THREE.WebGLRenderTarget(w, h, {
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter
    });
    const rtB = new THREE.WebGLRenderTarget(w, h, {
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter
    });

    // A tiny scene that just draws a full-screen rectangle.
    const quadScene = new THREE.Scene();
    const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const blurMaterial = new THREE.ShaderMaterial({
      uniforms: {
        map: { value: null },
        strength: { value: CONFIG.bloomStrength }
      },
      vertexShader: [
        'varying vec2 vUv;',
        'void main() {',
        '  vUv = uv;',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform sampler2D map;',
        'uniform float strength;',
        'varying vec2 vUv;',
        'void main() {',
        '  vec2 px = 1.0 / vec2(1200.0, 800.0);', // blur width (cheap box blur)
        '  vec3 c = texture2D(map, vUv).rgb;',
        // Keep only the bright parts, then blur them a little.
        '  vec3 bloom = vec3(0.0);',
        '  for (int x = -2; x <= 2; x++)',
        '    for (int y = -2; y <= 2; y++)',
        '      bloom += max(texture2D(map, vUv + vec2(float(x), float(y)) * px).rgb - vec3(0.6), 0.0);',
        '  bloom /= 25.0;',
        '  gl_FragColor = vec4(c + bloom * strength, 1.0);',
        '}'
      ].join('\n')
    });

    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blurMaterial);
    quadScene.add(quad);

    bloom = {
      rtA: rtA,
      rtB: rtB,
      quadScene: quadScene,
      quadCamera: quadCamera,
      blurMaterial: blurMaterial,
      step: 0
    };
  } catch (e) {
    bloom = null;   // no bloom if anything goes wrong
  }
}

function renderWithBloom() {
  if (!bloom) {
    renderer.render(scene, camera);
    return;
  }

  // Pass 1: draw the scene into an off-screen picture.
  renderer.setRenderTarget(bloom.rtA);
  renderer.render(scene, camera);

  // Pass 2: brighten/blur and draw the result onto the screen.
  bloom.blurMaterial.uniforms.map.value = bloom.rtA.texture;
  bloom.blurMaterial.uniforms.strength.value = CONFIG.bloomStrength;
  renderer.setRenderTarget(null);
  renderer.render(bloom.quadScene, bloom.quadCamera);
}


/* =============================================================
   [ GAME CODE ] 6. BUILD THE ISLAND
   ============================================================= */
function buildWorld() {
  // The whole floating platform with its glowing energy core.
  const island = createRobotIsland();
  scene.add(island);

  // The energy core (so we can spin its ring in animateWorld).
  energyCore = island.children[island.children.length - 1];

  // Put the buildings in their spots. Each is solid, so the player
  // cannot walk through it. (The energy core stays in the very middle,
  // so the buildings sit around the outside.)
  // Each building type has a collision shape that matches its real size
  // (a single r = 2.4 circle used to be too small for the round lab and
  // missed the corners of the box-shaped factory).
  const builders = [makeTower, makeFactory, makeRadar, makeRobotLab];
  const buildingShapes = {
    makeTower:    { r: 1.1 },              // tower base radius 1.0
    makeFactory:  { hw: 2.2, hd: 1.8 },    // 4.4 x 3.6 box
    makeRadar:    { r: 1.7 },              // base 1.6 + dish 1.6
    makeRobotLab: { r: 2.65 }              // round wall radius 2.6
  };
  BUILDING_SPOTS.forEach(function (spot, i) {
    const fn = builders[i % builders.length];
    const building = fn(spot[0], spot[1]);
    scene.add(building);
    if (building.userData.light) towers.push(building);
    if (building.userData.dish) radars.push(building);
    obstacles.push(Object.assign({ x: spot[0], z: spot[1] }, buildingShapes[fn.name]));
  });

  // The glowing energy core in the very middle of Robot Island is solid
  // too (its base is 3.0 wide at the bottom).
  obstacles.push({ x: 0, z: 0, r: 2.9 });

  // The friendly robots (solid, so you can't walk through them).
  ROBOT_SPOTS.forEach(function (spot) {
    const robot = makeRobot(spot[0], spot[1]);
    scene.add(robot);
    robots.push(robot);
    obstacles.push({ x: spot[0], z: spot[1], r: 0.9 });
  });

  // Floating drones bobbing in the air (they float, so not solid).
  DRONE_SPOTS.forEach(function (spot) {
    const drone = makeDrone(spot[0], spot[1], spot[2]);
    scene.add(drone);
    drones.push(drone);
  });

  // Holographic screens (thin, so not solid).
  HOLOGRAM_SPOTS.forEach(function (spot) {
    const hologram = makeHologram(spot[0], spot[1]);
    scene.add(hologram);
    holograms.push(hologram);
  });

  // --- Phase 2: static night-time clocks (decorative, non-interactive) ---
  // The first two sit on Robot Island; the third (index 2) is placed on
  // Research Island relative to its centre, further down where rx/rz exist.
  NIGHT_CLOCK_SPOTS.forEach(function (spot, index) {
    if (index === 2) return;  // Research Island clock is placed below
    const clock = makeNightClock(spot[0], spot[1], spot[2]);
    scene.add(clock);
  });

  // --- Stage 4: two friendly robot NPCs you can talk to ---
  // Each one is registered with the interaction system, so pressing E
  // near them opens their dialogue panel.
  NPC_SPOTS.forEach(function (spot) {
    const npc = createRobotNPC(spot[0], spot[1], spot[2]);
    scene.add(npc);
    npcs.push(npc);

    const info = {
      object: npc,
      distance: 2.8,
      label: 'talk',
      available: true,
      action: function (i) { openDialogue(i); }
    };
    npc.userData.interactInfo = info;
    npc.userData.glowMeshes = collectGlowMeshes(npc);
    registerInteractable(info);
    // NPCs are solid so you can't walk through them.
    obstacles.push({ x: spot[0], z: spot[1], r: 1.0 });
  });

  // --- Stage 5: the rideable hovercraft ---
  // It is registered with the interaction system. Press E near it to
  // hop in and drive; press E again (while inside) to get out.
  hovercraft = makeHovercraft(HOVERCRAFT_SPOT[0], HOVERCRAFT_SPOT[1]);
  scene.add(hovercraft);
  const hoverInfo = {
    object: hovercraft,
    distance: 3.0,
    label: 'enter vehicle',
    available: true,
    action: function (i) { enterVehicle(i); }
  };
  hovercraft.userData.interactInfo = hoverInfo;
  hovercraft.userData.glowMeshes = collectGlowMeshes(hovercraft);
  registerInteractable(hoverInfo);

  // --- Phase 3: the moving-box cluster near the hovercraft parking area ---
  // A decorative group of packed boxes that hint the creator is always ready
  // to move. The cluster is interactive: inspecting it marks the clue seen.
  const movingBoxGroup = makeMovingBoxScene(MOVING_BOX_SPOT[0], MOVING_BOX_SPOT[1]);
  scene.add(movingBoxGroup);
  const movingBoxInfo = {
    object: movingBoxGroup,
    distance: 3.0,
    label: 'inspect moving box',
    available: true,
    action: function (i) {
      flashInteractable(i, 1.6);
      inspectMovingBox();
    }
  };
  movingBoxGroup.userData.interactInfo = movingBoxInfo;
  movingBoxGroup.userData.glowMeshes = collectGlowMeshes(movingBoxGroup);
  registerInteractable(movingBoxInfo);
  // The cluster is small and sits out of the way, but give it a soft
  // collision boundary so the player can't walk through the main box.
  obstacles.push({ x: MOVING_BOX_SPOT[0], z: MOVING_BOX_SPOT[1], r: 1.0 });

  // --- Personal memories: the giant blue crystal and the broken radio ---
  giantBlueCrystal = makeGiantBlueCrystal(GIANT_CRYSTAL_SPOT[0], GIANT_CRYSTAL_SPOT[1]);
  scene.add(giantBlueCrystal);
  const giantCrystalInfo = {
    object: giantBlueCrystal,
    distance: 3.6,
    label: 'inspect giant crystal',
    available: true,
    action: function (i) { flashInteractable(i, 2.2); inspectGiantBlueCrystal(); }
  };
  giantBlueCrystal.userData.interactInfo = giantCrystalInfo;
  giantBlueCrystal.userData.glowMeshes = collectGlowMeshes(giantBlueCrystal);
  registerInteractable(giantCrystalInfo);
  obstacles.push({ x: GIANT_CRYSTAL_SPOT[0], z: GIANT_CRYSTAL_SPOT[1], r: 1.8 });

  brokenRadio = makeBrokenRadio(BROKEN_RADIO_SPOT[0], BROKEN_RADIO_SPOT[1]);
  scene.add(brokenRadio);
  const radioInfo = {
    object: brokenRadio,
    distance: 2.6,
    label: 'press the radio',
    available: true,
    action: function (i) { flashInteractable(i, 1.4); pressBrokenRadio(); }
  };
  brokenRadio.userData.interactInfo = radioInfo;
  brokenRadio.userData.glowMeshes = collectGlowMeshes(brokenRadio);
  registerInteractable(radioInfo);
  obstacles.push({ x: BROKEN_RADIO_SPOT[0], z: BROKEN_RADIO_SPOT[1], r: 0.9 });

  // --- Stage 6: the two additional floating islands ---
  // Research Island (a small research station) and Energy Island (a
  // mysterious reactor island). Their real positions come from
  // ISLAND_LAYOUT, so all three islands live in the SAME world coordinate
  // system and can be flown between freely.
  islands.push(island);  // Robot Island is the first island (added above)

  // Research Island (ISLAND_LAYOUT[1]).
  const rx = ISLAND_LAYOUT[1][0];
  const rz = ISLAND_LAYOUT[1][1];
  const researchIsland = createFloatingIsland(rx, rz, 12, 'research');
  scene.add(researchIsland);
  islands.push(researchIsland);
  const researchStation = makeResearchStation(rx, rz - 1);
  scene.add(researchStation);
  obstacles.push({ x: rx, z: rz - 1, r: 2.4 });
  // Extra crystals on Research Island (relative to its centre).
  RESEARCH_CRYSTAL_SPOTS.forEach(function (spot) {
    placeCrystal(rx + spot[0], rz + spot[1], spot[2]);
  });
  // A static late-night clock on Research Island (decorative prop).
  const researchClock = NIGHT_CLOCK_SPOTS[2];
  scene.add(makeNightClock(rx + researchClock[0], rz + researchClock[1], researchClock[2]));

  // MY WORK: the research display tank with the holographic fish tail.
  workTank = makeWorkTank(rx + WORK_TANK_SPOT[0], rz + WORK_TANK_SPOT[1]);
  scene.add(workTank);
  const workTankInfo = {
    object: workTank,
    distance: 3.0,
    label: 'view my research work',
    available: true,
    action: function (i) { flashInteractable(i, 2.0); inspectWorkTank(); }
  };
  workTank.userData.interactInfo = workTankInfo;
  workTank.userData.glowMeshes = collectGlowMeshes(workTank);
  registerInteractable(workTankInfo);
  obstacles.push({ x: rx + WORK_TANK_SPOT[0], z: rz + WORK_TANK_SPOT[1], r: 1.4 });

  // Energy Island (ISLAND_LAYOUT[2]).
  // NOTE: Energy Island starts HIDDEN (invisible + inaccessible). It is only
  // revealed once the player reaches 50 energy and unlocks it. Every visible
  // piece is collected into energyIslandObjects so we can show/hide it as one.
  const ex = ISLAND_LAYOUT[2][0];
  const ez = ISLAND_LAYOUT[2][1];
  const energyIsland = createFloatingIsland(ex, ez, 12, 'energy');
  scene.add(energyIsland);
  islands.push(energyIsland);
  energyIslandObjects.push(energyIsland);
  const energyReactor = makeEnergyReactor(ex, ez);
  scene.add(energyReactor);
  energyReactors.push(energyReactor);
  energyIslandObjects.push(energyReactor);
  obstacles.push({ x: ex, z: ez, r: 3.0 });
  // The central reactor is interactive: once the player has reached it
  // (objective 7), pressing E activates it and completes the mission.
  const reactorInfo = {
    object: energyReactor,
    distance: 4.5,
    label: 'activate reactor',
    available: true,
    action: function (i) { tryActivateReactor(i); }
  };
  energyReactor.userData.interactInfo = reactorInfo;
  energyReactor.userData.glowMeshes = collectGlowMeshes(energyReactor);
  registerInteractable(reactorInfo);
  // Extra crystals on Energy Island (relative to its centre).
  ENERGY_CRYSTAL_SPOTS.forEach(function (spot) {
    energyIslandObjects.push(placeCrystal(ex + spot[0], ez + spot[1], spot[2]));
  });

  // --- Automatic landing pads (one per island) ---
  // Each pad is placed at the island centre plus its relative offset, and
  // stored with its island index so the flight system knows where to land.
  for (let i = 0; i < ISLAND_LAYOUT.length; i++) {
    const cx = ISLAND_LAYOUT[i][0];
    const cz = ISLAND_LAYOUT[i][1];
    const spot = LANDING_PADS[i];
    const px = cx + spot[0];
    const pz = cz + spot[1];
    const padGroup = makeLandingPad(px, pz, spot[2]);
    scene.add(padGroup);
    landingPads.push({
      index: i,
      x: px,
      z: pz,
      radius: spot[2],
      group: padGroup,
      ring: padGroup.userData.ring,
      innerRing: padGroup.userData.innerRing,
      markers: padGroup.userData.markers,
      highlighted: false
    });
    // Energy Island's pad is part of the hidden island until unlocked.
    if (i === ENERGY_ISLAND_INDEX) energyIslandObjects.push(padGroup);
  }

  // --- Stage 6: teleportation portals (kept as optional shortcuts) ---
  // The first two are on Robot Island at fixed spots. The last two are on
  // the other islands, placed relative to their centres.
  PORTAL_SPOTS.forEach(function (spot, index) {
    let px = spot[0];
    let pz = spot[1];
    if (index === 2) { px = rx + spot[0]; pz = rz + spot[1]; }
    if (index === 3) { px = ex + spot[0]; pz = ez + spot[1]; }

    const portal = makePortal(px, pz);
    scene.add(portal);
    portals.push(portal);
    // The portal that physically sits ON Energy Island is part of the hidden
    // island and is hidden along with it until unlocked.
    if (index === 3) energyIslandObjects.push(portal);

    const destIndex = spot[2];
    // The Energy Island portal starts LOCKED (available = false) until the
    // player reaches 50 energy and unlocks it. Every other portal is open.
    const isEnergyGate = (destIndex === ENERGY_ISLAND_INDEX);
    const info = {
      object: portal,
      distance: 3.0,
      label: isEnergyGate ? 'unlock Energy Island' : 'travel',
      available: !isEnergyGate,
      locked: isEnergyGate,
      action: function (i) { activatePortal(i); }
    };
    portal.userData.interactInfo = info;
    portal.userData.destination = destIndex;
    portal.userData.glowMeshes = collectGlowMeshes(portal);
    registerInteractable(info);
    // Portals are solid, so you can't walk through them.
    obstacles.push({ x: px, z: pz, r: 1.4 });
  });

  // Floating rocks around and under the island.
  FLOAT_ROCK_SPOTS.forEach(function (spot) {
    const rock = makeFloatRock(spot[0], spot[1], spot[2], spot[3]);
    scene.add(rock);
    floatRocks.push({ rock: rock, baseY: spot[1] });
  });

  // The cinematic sky: gradient dome, starfield, planets and nebulae.
  atmosphere = createAtmosphere();
  scene.add(atmosphere);

  // Floating glowing dust particles.
  particles = makeParticles();
  scene.add(particles);

  // The collectable energy crystals.
  CRYSTAL_SPOTS.forEach(function (spot) {
    placeCrystal(spot[0], spot[1], spot[2]);
  });

  // --- Stage 1: a temporary test object for the interaction system ---
  // It sits near the energy core so it is easy to find and try out.
  const testConsole = makeTestConsole(4, 0);
  scene.add(testConsole);
  dataConsole = testConsole;    // remember it so we can animate its screen
  registerInteractable({
    object: testConsole,
    distance: 3,                 // how close the player must stand
    label: 'inspect console',
    available: true,
    action: function (info) {
      // Open the fun data terminal and give the console a little flash.
      flashInteractable(info, 2.4);
      openTerminal();
    }
  });
  // Remember which parts glow, so the system can brighten them when near.
  testConsole.userData.glowMeshes = collectGlowMeshes(testConsole);
  // The console is solid (its stand is 1.2 x 0.8).
  obstacles.push({ x: 4, z: 0, hw: 0.6, hd: 0.45 });

  // --- Stage 2: three futuristic treasure chests ---
  // Each chest is registered with the interaction system. Its action
  // starts the opening animation; the reward is given when it finishes.
  CHEST_SPOTS.forEach(function (spot) {
    const chest = createTreasureChest(spot[0], spot[1], spot[2]);
    scene.add(chest);
    chests.push(chest);

    const info = {
      object: chest,
      distance: 2.2,
      label: 'open chest',
      available: true,
      action: function (i) { openTreasureChest(i); }
    };
    chest.userData.interactInfo = info;
    chest.userData.glowMeshes = collectGlowMeshes(chest);
    registerInteractable(info);

    if (spot[3] === 'hidden') {
      // Mystery chest: invisible, but still opens when you press E nearby.
      // (We hide the PARTS, not the group, because hidden groups are
      // skipped by the interaction system.) It sits inside a wall, so it
      // needs no collision of its own - the building already blocks you.
      chest.userData.hidden = true;
      chest.children.forEach(function (part) { part.visible = false; });
      info.label = 'open mystery chest';
      addMysteryChestMark(chest);
    } else {
      // Normal chests are solid (1.4 x 1.0 box).
      obstacles.push({ x: spot[0], z: spot[1], hw: 0.75, hd: 0.55 });
    }
  });

  // Finally, add the player.
  player = makePlayer();
  scene.add(player);

  // Try to swap the box robot for the animated Blender model. This runs in the
  // background; if it fails, the box robot simply stays.
  loadPlayerModel();

  totalLabel.textContent = crystals.length;
  updateEnergyDisplay();
}


/* =============================================================
   [ GAME CODE ] 7. KEYBOARD AND WALKING
   ============================================================= */
// Turn a keyboard event into one simple, lower-case name ('w', 'a', ' ',
// 'ArrowUp', 'Shift', ...). We read the PHYSICAL key (event.code) first, so
//  - Shift + A and plain A are the same key (no more "stuck" capital keys
//    that made the hovercraft spin in circles), and
//  - the game still works when a Chinese / other input method is switched on.
function keyName(event) {
  const code = event.code || '';
  if (/^Key[A-Z]$/.test(code)) return code.slice(3).toLowerCase();
  if (code === 'Space') return ' ';
  if (code === 'ShiftLeft' || code === 'ShiftRight') return 'Shift';
  if (code.indexOf('Arrow') === 0) return code;
  const key = event.key || '';
  return key.length === 1 ? key.toLowerCase() : key;
}

// Forget every held key. Used when the window loses focus (alt-tab, clicking
// outside, Cmd shortcuts on a Mac): the browser never sends the "key up" in
// those cases, so without this a key could stay "held" forever.
function releaseAllKeys() {
  for (const k in keys) keys[k] = false;
  interactWasDown = false;
}
window.addEventListener('blur', releaseAllKeys);
document.addEventListener('visibilitychange', releaseAllKeys);

window.addEventListener('keydown', function (event) {
  const name = keyName(event);
  keys[name] = true;
  // Stop the page scrolling, and stop Space from "pressing" whatever button
  // was clicked last (e.g. Free Explore) while you are flying.
  if (name.indexOf('Arrow') === 0 || name === ' ') event.preventDefault();
  if (name === 'r') restartGame();

  // Press E to interact. We only run the action once per key press:
  // if the E key is still held down from before, we do nothing.
  if (name === 'e') {
    if (!interactWasDown) {
      interactWasDown = true;
      if (isWelcomeOpen()) {
        // While the briefing is showing, E starts the mission.
        hideWelcome();
      } else if (isCompletionScreenOpen()) {
        // While the completion screen is up, E does nothing — use the buttons.
      } else if (workOpen) {
        // While the work showcase is open, E closes it.
        closeWorkPanel();
      } else if (terminalOpen) {
        // If the data terminal is open, pressing E closes it.
        closeTerminal();
      } else if (dialogueOpen) {
        // If a dialogue is open, pressing E closes it.
        closeDialogue();
      } else if (vehicleMode) {
        // If we are flying and a landing is available, E starts the
        // automatic landing. Otherwise E exits the hovercraft.
        if (autoLanding) {
          // Already landing: E cancels a pad landing. A "land and get out"
          // landing (started by E above an island) just carries on, so
          // pressing E a few times never undoes getting out.
          if (!autoLandThenExit) cancelAutoLanding();
        } else if (landingAvailable) {
          startAutoLanding();
        } else {
          exitVehicle();
        }
      } else {
        handleInteraction();
      }
    }
  }
  // Escape also closes the dialogue panel and the data terminal.
  if (name === 'Escape') {
    if (workOpen) closeWorkPanel();
    else if (terminalOpen) closeTerminal();
    else if (dialogueOpen) closeDialogue();
  }

  // Press H to show or hide the flight control hint bar.
  if (name === 'h') {
    toggleControlHint();
  }

  // Press O to show or hide the objectives panel.
  if (name === 'o') {
    toggleObjectives();
  }

  // Press M to collapse / expand the About Me panel (it never pauses play).
  if (name === 'm') {
    toggleAboutMePanel();
  }
});
window.addEventListener('keyup', function (event) {
  const name = keyName(event);
  keys[name] = false;
  if (name === ' ') event.preventDefault();
  if (name === 'e') interactWasDown = false;
  // On a Mac, letting go of Cmd swallows the "key up" of other keys.
  if (name === 'Meta') releaseAllKeys();
});

function movePlayer() {
  // Block walking only while the mission-complete screen is showing. In Free
  // Explore the player can keep moving normally.
  if (gameWon && !freeExplore) { playerMoving = false; return; }
  if (controlMode() !== 'player') { playerMoving = false; return; }   // only walk in player mode

  let dx = 0;
  let dz = 0;
  // Pure up / down / left / right: the keys always move along the same
  // screen directions (the camera never rotates), no turning involved.
  if (keys.ArrowUp    || keys.w) dz -= 1;  // up the screen (away from us)
  if (keys.ArrowDown  || keys.s) dz += 1;  // down the screen (towards us)
  if (keys.ArrowLeft  || keys.a) dx -= 1;  // left
  if (keys.ArrowRight || keys.d) dx += 1;  // right

  const walking = (dx !== 0 || dz !== 0);
  playerMoving = walking;          // the animation system reads this

  if (walking) {
    // This keeps diagonal walking the same speed as straight walking.
    const length = Math.sqrt(dx * dx + dz * dz);
    dx = dx / length;
    dz = dz / length;

    player.position.x += dx * CONFIG.moveSpeed;
    player.position.z += dz * CONFIG.moveSpeed;

    // The model looks the way it walks (only the picture turns - the
    // controls and the camera never rotate). Set CONFIG.playerFacesMoveDirection
    // to false to keep the robot always facing up the screen.
    if (CONFIG.playerFacesMoveDirection) {
      player.rotation.y = Math.atan2(-dx, -dz);
    }

    player.position.y = CONFIG.groundHeight;

    // The box robot bounces and swings its legs by hand. The custom model has
    // real walk animation, so it must stay planted on the ground instead.
    if (!playerModelReady) {
      player.position.y += Math.abs(Math.sin(tick * 0.25)) * 0.08;
      const swing = Math.sin(tick * 0.25) * 0.5;
      player.userData.legs[0].rotation.x = swing;
      player.userData.legs[1].rotation.x = -swing;
    }
  } else {
    player.position.y = CONFIG.groundHeight;
    if (!playerModelReady) {
      player.userData.legs[0].rotation.x = 0;
      player.userData.legs[1].rotation.x = 0;
    }
  }

  // Do not let the player walk off the island into space.
  // The boundary is measured from the centre of the CURRENT island, so
  // the player can walk around each island but not fall into space. Each
  // island's own radius is used, so smaller islands have a tighter edge.
  const islandCenterX = ISLAND_LAYOUT[currentIsland][0];
  const islandCenterZ = ISLAND_LAYOUT[currentIsland][1];
  const islandRadius = ISLAND_LAYOUT[currentIsland][2];
  const walkLimit = Math.min(CONFIG.walkLimit, islandRadius - 1.2);
  const fromMiddle = Math.hypot(
    player.position.x - islandCenterX,
    player.position.z - islandCenterZ
  );
  if (fromMiddle > walkLimit) {
    player.position.x = islandCenterX + (player.position.x - islandCenterX) / fromMiddle * walkLimit;
    player.position.z = islandCenterZ + (player.position.z - islandCenterZ) / fromMiddle * walkLimit;
  }

  // Buildings and robots are solid - stop just outside them when we bump in.
  pushPlayerOutOfObstacles();
}

// Every obstacle is either a circle { x, z, r } or a box { x, z, hw, hd }
// (hw / hd = half its width along x / half its depth along z). The player
// is a small circle of radius PLAYER_RADIUS, so we push them out until
// their edge only touches the obstacle. Two passes, so that being squeezed
// between two obstacles still ends up outside both.
function pushPlayerOutOfObstacles() {
  for (let pass = 0; pass < 2; pass++) {
    for (const thing of obstacles) {
      const px = player.position.x;
      const pz = player.position.z;
      if (thing.hw !== undefined) {
        // --- Box: find the closest point of the box to the player. ---
        const cx = Math.max(thing.x - thing.hw, Math.min(px, thing.x + thing.hw));
        const cz = Math.max(thing.z - thing.hd, Math.min(pz, thing.z + thing.hd));
        const dx = px - cx;
        const dz = pz - cz;
        const d = Math.hypot(dx, dz);
        if (d > 0 && d < PLAYER_RADIUS) {
          player.position.x = cx + dx / d * PLAYER_RADIUS;
          player.position.z = cz + dz / d * PLAYER_RADIUS;
        } else if (d === 0) {
          // The player's centre is inside the box: leave by the nearest side.
          const out = [
            [thing.x - thing.hw - PLAYER_RADIUS - px, 0],
            [thing.x + thing.hw + PLAYER_RADIUS - px, 0],
            [0, thing.z - thing.hd - PLAYER_RADIUS - pz],
            [0, thing.z + thing.hd + PLAYER_RADIUS - pz]
          ].sort(function (a, b) {
            return Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]);
          })[0];
          player.position.x += out[0];
          player.position.z += out[1];
        }
      } else {
        // --- Circle ---
        const r = thing.r + PLAYER_RADIUS;
        const d = Math.hypot(px - thing.x, pz - thing.z);
        if (d < r && d > 0) {
          player.position.x = thing.x + (px - thing.x) / d * r;
          player.position.z = thing.z + (pz - thing.z) / d * r;
        }
      }
    }
  }
}


/* =============================================================
   [ GAME CODE ] 7b. INTERACTION SYSTEM (Stage 1)
   Lets the player walk up to an object and press E to interact.

   How it works:
     1. registerInteractable() adds an object to the list.
     2. Each frame, findNearbyInteractable() checks which object
        is closest to the player (and close enough).
     3. The on-screen prompt "Press E" shows or hides.
     4. Pressing E once runs that object's action.

   Each interactive object is just a small bundle (an object) with:
     object    - its 3D object in the scene
     distance  - how close the player must be
     label     - what the prompt says (for example "inspect robot")
     action    - the function to run when E is pressed
     available - can it be interacted with right now?
   ============================================================= */
function registerInteractable(info) {
  interactables.push(info);
}

// Find the closest interactive object the player is near enough to use.
function findNearbyInteractable() {
  let closest = null;
  let closestDistance = Infinity;

  for (const info of interactables) {
    if (!info.available) continue;                 // skip unavailable ones
    if (!info.object.visible) continue;            // skip hidden ones
    const d = Math.hypot(
      player.position.x - info.object.position.x,
      player.position.z - info.object.position.z
    );
    if (d < info.distance && d < closestDistance) {
      closest = info;
      closestDistance = d;
    }
  }
  return closest;
}

// Show the "Press E" prompt with the object's label.
function showInteractionPrompt(info) {
  interactLabel.textContent = info.label;
  interactPrompt.classList.remove('hidden');
}

// Hide the prompt.
function hideInteractionPrompt() {
  interactPrompt.classList.add('hidden');
}

// Make an object glow a bit more (brighter emissive) when nearby.
function setInteractableGlow(info, on) {
  if (!info.object.userData.glowMeshes) return;
  for (const mesh of info.object.userData.glowMeshes) {
    if (on) {
      mesh.material.emissiveIntensity = 1.6;
    } else {
      mesh.material.emissiveIntensity = mesh.userData.originalGlow;
    }
  }
}

// Run the nearest object's action once (called from the keydown handler).
function handleInteraction() {
  if (dialogueOpen) return;    // don't interact while a dialogue is open
  if (workOpen) return;        // or while the work showcase is open
  if (terminalOpen) return;    // don't interact while the terminal is open
  if (vehicleMode) return;     // in vehicle mode, E is handled separately
  const info = findNearbyInteractable();
  if (info && info.action) {
    // A real interaction is happening (chest, NPC, terminal, portal…), so the
    // robot plays its "interact" animation once before returning to idle/walk.
    playPlayerInteract();
    info.action(info);
  }
}

// A helper: walk through an object and collect every glowing mesh inside
// it, so we can brighten or dim them all together when the player nears.
function collectGlowMeshes(object) {
  const meshes = [];
  object.traverse(function (child) {
    if (child.isMesh && child.material && child.material.emissiveIntensity !== undefined) {
      child.userData.originalGlow = child.material.emissiveIntensity;
      meshes.push(child);
    }
  });
  return meshes;
}

// A short bright flash to show that an interaction happened.
function flashInteractable(info, amount) {
  if (!info.object.userData.glowMeshes) return;
  for (const mesh of info.object.userData.glowMeshes) {
    mesh.material.emissiveIntensity = amount;
  }
}

// ---------- Data terminal (fun console interaction) ----------

// The personal records are shown FIRST, in order, the first time the
// player reads the terminal (see TERMINAL_INTRO). They live in their own
// list so we can guarantee they appear before any random message.
//
//   title  - the heading shown in the terminal (also hints it is a file)
//   text   - the record body
//   fact   - a PERSONAL_FACTS id to unlock the first time it is read
const TERMINAL_INTRO = [
  { title: 'NIGHT LOG — 02:47 AM',
    text: 'The world is quiet. The creator is still awake. Mornings are... a different story.',
    fact: 'night_owl' }
];

// A list of fun facts and friendly messages the console shows AFTER the two
// intro records. Press E on the console to open it, then press "Next" to
// cycle through these. Add your own lines to make the robot say whatever
// you like!
const TERMINAL_MESSAGES = [
  { text: 'Beep boop! I am the island data terminal. Nice to meet you!' },
  { text: 'Did you know? This island floats using 4 anti-gravity cores.' },
  { text: 'The energy core in the middle powers every robot here.' },
  { text: 'Robots love collecting crystals. Each one holds 5 energy.' },
  { text: 'Warning: the hovercraft is fast. Hold on tight!' },
  { text: 'The portals use quantum tunnels. Step through to travel!' },
  { text: 'Fun fact: robot eyes are just glowing screens that blink.' },
  { text: 'Tip: open the treasure chests for bonus energy.' },
  { text: 'The Research Robot is always watching the energy signal...' },
  { text: 'You are doing great, explorer! Keep collecting energy!' }
];

// How many records the player has read so far. It starts at 0, so the first
// terminal open shows TERMINAL_INTRO[0], the next shows TERMINAL_INTRO[1],
// and everything after that cycles through the random messages.
let terminalReadCount = 0;

// Which random message is shown right now (an index into TERMINAL_MESSAGES).
let terminalMessageIndex = 0;

// Show one record in the terminal panel. If it carries a personal fact,
// reading it unlocks that fact once (discoverPersonalFact is idempotent).
function showTerminalRecord(record) {
  terminalTitle.textContent = record.title || 'DATA TERMINAL';
  terminalText.textContent = record.text;
  if (record.fact) discoverPersonalFact(record.fact);
}

// Advance the terminal to the next record. The personal intro records always
// come first, in order; after that it cycles through random messages.
function showNextTerminalMessage() {
  // Still in the intro? Show the next personal record, in order.
  if (terminalReadCount < TERMINAL_INTRO.length) {
    showTerminalRecord(TERMINAL_INTRO[terminalReadCount]);
    terminalReadCount++;
    return;
  }

  // Past the intro: pick a random line, avoiding the one already on screen.
  let next;
  do {
    next = Math.floor(Math.random() * TERMINAL_MESSAGES.length);
  } while (next === terminalMessageIndex && TERMINAL_MESSAGES.length > 1);
  terminalMessageIndex = next;
  showTerminalRecord(TERMINAL_MESSAGES[next]);
}

// Open the data terminal panel. Pauses movement like a dialogue would.
function openTerminal() {
  if (dialogueOpen || vehicleMode) return;   // don't open while busy
  terminalOpen = true;
  terminalPanel.classList.remove('hidden');
  showNextTerminalMessage();
  hideInteractionPrompt();
}

// Close the data terminal panel and let the player move again.
function closeTerminal() {
  terminalOpen = false;
  terminalPanel.classList.add('hidden');
}

// ---------- Robot NPC dialogue (Stage 4) ----------

// Show an NPC's name and message in the dialogue panel.
function showNPCMessage(type) {
  const data = NPC_DIALOGUE[type];
  dialogueName.textContent = data.name;
  // Join all the lines into one message for now (simple and readable).
  dialogueText.textContent = data.lines.join(' ');
}

// Open the dialogue panel for an NPC. Pauses movement and interaction.
function openDialogue(info) {
  dialogueOpen = true;
  activeNPC = info;
  showNPCMessage(info.object.userData.npcType);
  dialoguePanel.classList.remove('hidden');
  hideInteractionPrompt();          // hide "Press E" while talking

  // Phase 1: if this NPC carries a personal fact, unlock it the first time
  // the player talks to them. discoverPersonalFact is idempotent, so talking
  // again never double-counts and never touches energy or the mission.
  const type = info.object.userData.npcType;
  const data = NPC_DIALOGUE[type];
  if (data && data.fact) discoverPersonalFact(data.fact);
}

// Close the dialogue panel and let the player move again.
function closeDialogue() {
  dialogueOpen = false;
  activeNPC = null;
  dialoguePanel.classList.add('hidden');
}

// ---------- About Me panel + personal memories ----------

// Safely unlock a personal fact. Idempotent: unlocking twice does nothing.
// This is fully separate from the mission — it never touches energy or
// objectives, and it uses its own notification timer.
function discoverPersonalFact(factId) {
  if (discoveredFacts.has(factId)) return;   // already discovered — ignore
  const fact = PERSONAL_FACTS.find(function (f) { return f.id === factId; });
  if (!fact) return;                          // unknown id — ignore silently

  discoveredFacts.add(factId);
  renderAboutMePanel(factId);                 // light up the matching row

  // The very last memory triggers a special closing notification instead of
  // the usual "memory discovered" toast (only fires once per run).
  if (discoveredFacts.size === PERSONAL_FACTS.length) {
    showJournalCompleteToast();
  } else {
    showPersonalDiscoveryToast(fact.title);
  }
}

// Build the About Me tag cards from PERSONAL_FACTS. A card stays LOCKED
// until the memory is discovered: it then shows its icon, title, short line,
// its own little illustration (theme + deco), and a longer description on
// hover / click. Locked cards show only a hint about where to look.
// justFoundId (optional) plays a short unlock animation on that card.
function renderAboutMePanel(justFoundId) {
  if (!aboutMeList) return;
  aboutMeList.innerHTML = '';
  PERSONAL_FACTS.forEach(function (fact, i) {
    const found = discoveredFacts.has(fact.id);

    const row = document.createElement('li');
    row.className = 'about-me-item ' +
                    (found ? 'found theme-' + (fact.theme || 'blue') : 'locked') +
                    (fact.special ? ' special' : '') +
                    (fact.id === justFoundId ? ' just-found' : '');
    row.tabIndex = 0;                          // focusable for keyboard users
    row.style.setProperty('--i', i);           // staggers the little animations

    // The card's own decorations (only once unlocked).
    if (found) {
      const deco = document.createElement('span');
      deco.className = 'about-me-deco';
      deco.setAttribute('aria-hidden', 'true');
      (fact.deco || []).slice(0, 3).forEach(function (glyph, n) {
        const bit = document.createElement('span');
        bit.className = 'd' + (n + 1);
        bit.textContent = glyph;
        deco.appendChild(bit);
      });
      row.appendChild(deco);
    }

    const icon = document.createElement('span');
    icon.className = 'about-me-icon';
    icon.textContent = found ? fact.icon : '🔒';
    icon.setAttribute('aria-hidden', 'true');
    row.appendChild(icon);

    const text = document.createElement('div');
    text.className = 'about-me-text';

    const title = document.createElement('p');
    title.className = 'about-me-title';
    title.textContent = found ? fact.title : 'Locked Memory';
    text.appendChild(title);

    const short = document.createElement('p');
    short.className = 'about-me-short';
    short.textContent = found ? (fact.short || '') : 'Explore to unlock…';
    text.appendChild(short);

    // The expanded detail (revealed on hover / focus / click).
    const more = document.createElement('div');
    more.className = 'about-me-more';
    const desc = document.createElement('p');
    if (found) {
      desc.className = 'about-me-desc';
      desc.textContent = fact.desc || '';
    } else {
      // Locked: never reveal the description, only where to look.
      desc.className = 'about-me-hint';
      desc.textContent = '✧ ' + (fact.hint || 'Keep exploring…');
    }
    more.appendChild(desc);
    // A featured work card can open its showcase popup again once found.
    if (found && fact.opensWork) {
      const view = document.createElement('button');
      view.type = 'button';
      view.className = 'about-me-view';
      view.textContent = 'View my work ▸';
      view.addEventListener('click', function (e) {
        e.stopPropagation();
        openWorkPanel();
      });
      more.appendChild(view);
    }
    text.appendChild(more);

    row.appendChild(text);
    // Click / tap pins the card open (useful on touch screens).
    row.addEventListener('click', function () { row.classList.toggle('open'); });
    aboutMeList.appendChild(row);
  });

  if (aboutMeCount) {
    aboutMeCount.textContent = discoveredFacts.size + ' / ' + PERSONAL_FACTS.length;
  }
  if (aboutMeFinal) {
    aboutMeFinal.classList.toggle('hidden', discoveredFacts.size !== PERSONAL_FACTS.length);
  }

  // A newly found memory gently glows for a moment, and the panel opens up
  // (if folded) so the player sees which part of me they just discovered.
  if (justFoundId) {
    if (aboutMeCollapsed) setAboutMeCollapsed(false);
    clearTimeout(aboutMeHighlightTimer);
    aboutMeHighlightTimer = setTimeout(function () {
      const lit = aboutMeList.querySelector('.just-found');
      if (lit) lit.classList.remove('just-found');
    }, 2600);
  }
}

// Fold the panel into a small tab, or open it again. It never pauses play.
function setAboutMeCollapsed(collapsed) {
  aboutMeCollapsed = collapsed;
  if (aboutMePanel) aboutMePanel.classList.toggle('collapsed', collapsed);
  if (aboutMeToggle) aboutMeToggle.setAttribute('aria-expanded', String(!collapsed));
}

function toggleAboutMePanel() {
  setAboutMeCollapsed(!aboutMeCollapsed);
}

// Show the compact, non-blocking "memory discovered" toast. It uses its own
// timer (personalDiscoveryTimer), never the objective notification timers.
function showPersonalDiscoveryToast(title) {
  if (!personalDiscoveryToast) return;
  personalDiscoveryToastLabel.textContent = 'MEMORY DISCOVERED';
  personalDiscoveryToastName.textContent = title || 'Memory';
  personalDiscoveryToast.classList.remove('hidden');
  personalDiscoveryToast.classList.remove('leaving');
  personalDiscoveryToast.classList.add('showing');

  clearTimeout(personalDiscoveryTimer);
  personalDiscoveryTimer = setTimeout(function () {
    personalDiscoveryToast.classList.add('leaving');
  }, 2100);
}

// Phase 4: a special closing notification when the very last memory is found.
// Still non-blocking and uses the same toast element + timer, just with a
// warmer, celebratory label.
function showJournalCompleteToast() {
  if (!personalDiscoveryToast) return;
  personalDiscoveryToastLabel.textContent = 'JOURNAL COMPLETE';
  personalDiscoveryToastName.textContent = 'All ' + PERSONAL_FACTS.length + ' memories found — that\'s me!';
  personalDiscoveryToast.classList.remove('hidden');
  personalDiscoveryToast.classList.remove('leaving');
  personalDiscoveryToast.classList.add('showing');

  clearTimeout(personalDiscoveryTimer);
  personalDiscoveryTimer = setTimeout(function () {
    personalDiscoveryToast.classList.add('leaving');
  }, 3200);   // a little longer so the player can read it
}

// Reset all personal discoveries (called only by restartGame). Free Explore
// does NOT call this, so discoveries survive into Free Explore.
function resetPersonalJournal() {
  discoveredFacts.clear();
  movingBoxInspected = false;   // the moving-box clue resets too
  clearTimeout(personalDiscoveryTimer);
  clearTimeout(aboutMeHighlightTimer);
  if (personalDiscoveryToast) {
    personalDiscoveryToast.classList.add('hidden');
    personalDiscoveryToast.classList.remove('showing', 'leaving');
  }
  renderAboutMePanel();
}

// ---------- Phase 3: Always Moving (moving box + island travel) ----------

// Unlock "always_moving" when BOTH of these are true:
//   1. the player inspected the moving box near the hovercraft, and
//   2. the player visited at least one island other than Robot Island.
// Call this after the box is inspected AND after a new island is arrived at,
// so it works no matter which of the two happens first.
function checkMovingMemoryDiscovery() {
  if (!movingBoxInspected) return;         // clue not seen yet
  if (discoveredFacts.has('always_moving')) return;  // already unlocked

  // Has the player visited any island other than Robot Island (index 0)?
  const visitedAnother = visitedIslands.some(function (v, i) { return i > 0 && v; });
  if (!visitedAnother) return;

  discoverPersonalFact('always_moving');
}

// Show the moving box's short message in the dialogue panel (reuses the
// existing dialogue UI and controlMode pause, without touching NPC_DIALOGUE).
function inspectMovingBox() {
  movingBoxInspected = true;
  dialogueName.textContent = 'Moving Box';
  dialogueText.textContent = 'Another move? Another new home? I guess the creator never gets tired of exploring new places! New place, new beginning.';
  dialoguePanel.classList.remove('hidden');
  dialogueOpen = true;
  hideInteractionPrompt();
  checkMovingMemoryDiscovery();
}

// ---------- Rideable hovercraft: full 3D flight (Stage 5 + flight) ----------

// Hop into the hovercraft. The player character is hidden, and control
// switches to vehicle mode. The flight HUD is shown.
function enterVehicle(info) {
  if (vehicleMode) return;                 // already inside
  if (dialogueOpen || terminalOpen) return; // don't enter while busy
  vehicleMode = true;
  player.visible = false;                  // hide the walking robot
  hovercraft.userData.interactInfo.available = false; // hide "enter" prompt
  hovercraft.userData.interactInfo.label = 'exit vehicle';

  // Start from a standstill and remember which island we are on.
  vehicleVelocity.set(0, 0, 0);
  forwardSpeed = 0;
  flightHeading = hovercraft.rotation.y;
  flightStatus = 'GROUNDED';
  landingIslandIndex = currentIsland;
  lastFrameTime = performance.now();      // reset the clock so dt doesn't spike

  // Reset the automatic landing state.
  autoLanding = false;
  autoLandingPad = null;
  autoLandingProgress = 0;
  landingAvailable = false;
  landingAvailablePad = null;
  hideLandingIndicator();
  highlightLandingPad(null, false);

  // Snap the camera behind the vehicle so the view doesn't jump wildly.
  snapCameraBehind(hovercraft);

  // Show the flight HUD and the control hint bar.
  flightPanel.classList.remove('hidden');
  fadeOutTitle();          // dismiss the title so it never overlaps the HUD
  showControlHint();
  updateFlightHUD();
}

// Get out of the hovercraft. The player reappears beside it, safely on the
// island it is resting on (or the nearest island surface).
//
// Safety rule (fixes "the hovercraft got stuck in the air / over the void
// and I could never get back in"): you can only step out above an island.
//  - Over open space: nothing happens, a message says to fly to an island.
//  - Over an island but still in the air: the hovercraft first lands by
//    itself right below you, then press E again to step out.
function exitVehicle() {
  if (!vehicleMode) return;

  const over = findLandingIsland();          // same "over an island" rule as landing
  const islandBelow = over ? over.index : -1;
  if (islandBelow < 0) {
    showRewardToast('No ground below! Fly over an island, then press E.');
    return;
  }
  const restY = CONFIG.groundHeight + CONFIG.vehicleMinHeight;
  if (hovercraft.position.y > restY + 0.6) {
    // Still in the air: land right here first (on the walkable part).
    // It steps you out by itself as soon as it touches down.
    const spot = clampToWalkArea(islandBelow, hovercraft.position.x, hovercraft.position.z, 1.0);
    startAutoLandingAt({ x: spot.x, z: spot.z, index: islandBelow, radius: 0 });
    autoLandThenExit = true;
    return;
  }

  vehicleMode = false;
  player.visible = true;

  // Park the hovercraft where the player can always walk back to it.
  const park = clampToWalkArea(islandBelow, hovercraft.position.x, hovercraft.position.z, 1.0);
  hovercraft.position.set(park.x, restY, park.z);
  hovercraft.rotation.set(0, flightHeading, 0);   // parked facing the way it flew
  vehicleVelocity.set(0, 0, 0);
  forwardSpeed = 0;

  // Which island are we on now? Update it so walking boundaries are right.
  currentIsland = islandBelow;

  // Put the player safely next to the hovercraft, on the ground (pulled a
  // little toward the middle if that spot would be past the island edge).
  const step = clampToWalkArea(currentIsland, park.x + 1.5, park.z, 0);
  player.position.set(step.x, CONFIG.groundHeight, step.z);
  player.rotation.y = 0;
  pushPlayerOutOfObstacles();

  hovercraft.userData.interactInfo.available = true;
  hovercraft.userData.interactInfo.label = 'enter vehicle';

  // Snap the camera behind the player again (no jump).
  snapCameraBehind(player);

  // Hide the flight HUD and reset flight status.
  flightPanel.classList.add('hidden');
  hideControlHint();
  hideLandHint();
  flightStatus = 'GROUNDED';
  landingIslandIndex = -1;

  // Reset the automatic landing state.
  autoLanding = false;
  autoLandingPad = null;
  autoLandingProgress = 0;
  landingAvailable = false;
  landingAvailablePad = null;
  hideLandingIndicator();
  highlightLandingPad(null, false);
}

// Snap the camera directly behind a target (used when entering/exiting,
// so the view never leaps wildly). The normal smooth follow takes over
// on the very next frame.
function snapCameraBehind(target) {
  const dx = Math.sin(target.rotation.y);
  const dz = Math.cos(target.rotation.y);
  camera.position.set(
    target.position.x + dx * CONFIG.cameraDistance,
    target.position.y + CONFIG.cameraHeight,
    target.position.z + dz * CONFIG.cameraDistance
  );
}

// The walkable circle of an island (same rule movePlayer uses).
function islandWalkLimit(index) {
  return Math.min(CONFIG.walkLimit, ISLAND_LAYOUT[index][2] - 1.2);
}

// Pull an (x, z) point back inside an island's walkable circle, keeping
// "margin" units away from the edge. Returns { x, z }.
function clampToWalkArea(index, x, z, margin) {
  const cx = ISLAND_LAYOUT[index][0];
  const cz = ISLAND_LAYOUT[index][1];
  const limit = Math.max(0, islandWalkLimit(index) - margin);
  const d = Math.hypot(x - cx, z - cz);
  if (d <= limit || d === 0) return { x: x, z: z };
  return { x: cx + (x - cx) / d * limit, z: cz + (z - cz) / d * limit };
}

// Find which island index a horizontal (x, z) position is on, by checking
// each island's centre and playable radius. Returns -1 if on none.
// A locked island (Energy Island before unlock) is never reported here, so
// the player cannot be detected as standing/landing on it while hidden.
function findIslandAt(x, z) {
  for (let i = 0; i < ISLAND_LAYOUT.length; i++) {
    if (!isIslandAccessible(i)) continue;
    const cx = ISLAND_LAYOUT[i][0];
    const cz = ISLAND_LAYOUT[i][1];
    const r = ISLAND_LAYOUT[i][2];
    if (Math.hypot(x - cx, z - cz) <= r) return i;
  }
  return -1;
}

// Find the island whose landing area the vehicle is currently over, and
// how far (horizontally) the vehicle is from that island's centre.
// Locked islands are ignored, so the vehicle cannot land on hidden Energy
// Island before it is unlocked.
function findLandingIsland() {
  for (let i = 0; i < ISLAND_LAYOUT.length; i++) {
    if (!isIslandAccessible(i)) continue;
    const cx = ISLAND_LAYOUT[i][0];
    const cz = ISLAND_LAYOUT[i][1];
    const r = ISLAND_LAYOUT[i][2];
    const d = Math.hypot(hovercraft.position.x - cx, hovercraft.position.z - cz);
    // "Over" the island = within its radius plus a little margin.
    if (d <= r + 1) return { index: i, distance: d, radius: r };
  }
  return null;
}

// Which island is nearest to a position (for the recovery system)? Locked
// islands are skipped, so recovery never places you on hidden Energy Island.
function nearestIslandIndex(x, z) {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < ISLAND_LAYOUT.length; i++) {
    if (!isIslandAccessible(i)) continue;
    const d = Math.hypot(x - ISLAND_LAYOUT[i][0], z - ISLAND_LAYOUT[i][1]);
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

// Find a landing pad whose zone the vehicle is currently inside, AND where
// the vehicle is slow and low enough that an automatic landing makes sense.
// Returns the pad, or null. This has strict guards so the landing never
// accidentally triggers while flying fast or far above the island.
function findLandingPadAvailable() {
  if (autoLanding) return null;           // already landing
  if (flightStatus === 'GROUNDED') return null;

  // Must be slow enough to safely start an automatic landing.
  const horizontalSpeed = Math.hypot(vehicleVelocity.x, vehicleVelocity.z);
  if (horizontalSpeed > CONFIG.autoLandMaxSpeed) return null;

  for (const pad of landingPads) {
    // Horizontal distance to the pad centre.
    const d = Math.hypot(
      hovercraft.position.x - pad.x,
      hovercraft.position.z - pad.z
    );
    if (d > pad.radius) continue;          // not inside the landing zone

    // Must be low enough to descend onto the pad (not high in the sky).
    const surfaceY = CONFIG.groundHeight + CONFIG.vehicleMinHeight;
    if (hovercraft.position.y > surfaceY + CONFIG.autoLandMaxHeight) continue;

    return pad;
  }
  return null;
}

// Start the automatic landing sequence: guide the vehicle down onto the pad.
function startAutoLanding() {
  if (!landingAvailable || !landingAvailablePad) return;
  startAutoLandingAt(landingAvailablePad);
}

// Land on any spot: a real landing pad, or { x, z, index } on an island.
function startAutoLandingAt(pad) {
  autoLandThenExit = false;
  autoLanding = true;
  autoLandingPad = pad;
  autoLandingProgress = 0;
  flightStatus = 'LANDING';
  landingIslandIndex = autoLandingPad.index;
  hideLandHint();
  // Snap the landing indicator to show we are now landing.
  showLandingIndicator('LANDING...');
  showRewardToast('Auto-landing to ' + ISLAND_LAYOUT[autoLandingPad.index][3]);
}

// Run one step of the automatic landing. Called from moveVehicle each frame
// while autoLanding is true. Returns true while still landing, false when done.
function updateAutoLanding(dt) {
  if (!autoLanding || !autoLandingPad) return false;

  const pad = autoLandingPad;
  const surfaceY = CONFIG.groundHeight + CONFIG.vehicleMinHeight;
  autoLandingProgress += dt / CONFIG.autoLandDuration;
  if (autoLandingProgress > 1) autoLandingProgress = 1;

  // The world position we are guiding the vehicle toward: directly above
  // the pad centre, at the resting height.
  const targetX = pad.x;
  const targetZ = pad.z;
  const targetY = surfaceY;

  // Smoothly glide toward the target (horizontal + vertical together).
  hovercraft.position.x += (targetX - hovercraft.position.x) * Math.min(1, dt * 3);
  hovercraft.position.z += (targetZ - hovercraft.position.z) * Math.min(1, dt * 3);
  hovercraft.position.y += (targetY - hovercraft.position.y) * Math.min(1, dt * 3);

  // Zero out the velocity while the autopilot takes over.
  vehicleVelocity.set(0, 0, 0);
  forwardSpeed = 0;

  // Level the vehicle out as it settles.
  hovercraft.rotation.x *= 0.8;
  hovercraft.rotation.z *= 0.8;

  // When we have reached the target, finish the landing.
  const arrived = (
    Math.abs(hovercraft.position.x - targetX) < 0.15 &&
    Math.abs(hovercraft.position.z - targetZ) < 0.15 &&
    Math.abs(hovercraft.position.y - targetY) < 0.1
  );
  if (arrived || autoLandingProgress >= 1) {
    // Snap exactly onto the resting spot and mark grounded.
    hovercraft.position.set(targetX, targetY, targetZ);
    vehicleVelocity.set(0, 0, 0);
    forwardSpeed = 0;
    hovercraft.rotation.x = 0;
    hovercraft.rotation.z = 0;
    autoLanding = false;
    autoLandingPad = null;
    autoLandingProgress = 0;
    landingAvailable = false;
    landingAvailablePad = null;
    flightStatus = 'GROUNDED';
    landingIslandIndex = pad.index;
    onArriveIsland(pad.index);
    hideLandingIndicator();
    if (autoLandThenExit) {
      autoLandThenExit = false;
      exitVehicle();            // the player asked to get out: do it now
      return false;
    }
    showRewardToast('Landed on ' + ISLAND_LAYOUT[pad.index][3] + '! Press E to exit.');
    return false;
  }

  return true;
}

// Show the landing indicator banner (used to show "LANDING..." while the
// autopilot is running) with a given message.
function showLandingIndicator(text) {
  if (landingIndicatorText) landingIndicatorText.textContent = text;
  if (landingIndicator) landingIndicator.classList.remove('hidden');
}

// Hide the landing indicator.
function hideLandingIndicator() {
  if (landingIndicator) landingIndicator.classList.add('hidden');
}

// Cancel an in-progress automatic landing, returning manual control.
function cancelAutoLanding() {
  if (!autoLanding) return;
  autoLandThenExit = false;
  autoLanding = false;
  autoLandingPad = null;
  autoLandingProgress = 0;
  landingAvailable = false;
  landingAvailablePad = null;
  flightStatus = 'FLYING';
  landingIslandIndex = -1;
  highlightLandingPad(null, false);
  hideLandingIndicator();
  showRewardToast('Landing cancelled.');
}

// Brighten one landing pad's ring and markers (and dim the others), to show
// which pad is ready to receive the vehicle. Pass null to dim every pad.
function highlightLandingPad(pad, on) {
  for (const p of landingPads) {
    const isActive = on && p === pad;
    p.highlighted = isActive;
    if (p.ring) p.ring.material.emissiveIntensity = isActive ? 1.8 : 0.7;
    if (p.innerRing) p.innerRing.material.emissiveIntensity = isActive ? 1.6 : 0.8;
    for (const m of p.markers) {
      m.material.emissiveIntensity = isActive ? 1.8 : 0.8;
    }
  }
}

// ---------- Flight control hint bar ----------

// Show the control hint bar and schedule it to fade out after 5 seconds.
function showControlHint() {
  if (!controlHint) return;
  controlHint.classList.remove('hidden');
  controlHint.classList.remove('fading');
  clearTimeout(controlHintTimer);
  controlHintTimer = setTimeout(function () {
    controlHint.classList.add('fading');
  }, 5000);
}

// Hide the control hint bar immediately (used on exit/restart).
function hideControlHint() {
  if (!controlHint) return;
  clearTimeout(controlHintTimer);
  controlHint.classList.add('hidden');
  controlHint.classList.remove('fading');
}

// Toggle the control hint bar (bound to the H key).
function toggleControlHint() {
  if (!controlHint) return;
  const hidden = controlHint.classList.contains('hidden') ||
                 controlHint.classList.contains('fading');
  if (hidden) showControlHint();
  else hideControlHint();
}

// Show a temporary "E — LAND" hint while near a suitable landing pad.
function showLandHint() {
  if (landHint) landHint.classList.remove('hidden');
}

// Hide the "E — LAND" hint.
function hideLandHint() {
  if (landHint) landHint.classList.add('hidden');
}

// ---------- Game title + collapsible objectives ----------

// Fade out the big game title once the game begins, so it never covers the
// flight HUD (which also lives in the top-left corner).
function fadeOutTitle() {
  if (titleCard) titleCard.classList.add('faded');
}

// Show the title again (used when the game restarts / returns to intro).
function showTitle() {
  if (titleCard) titleCard.classList.remove('faded');
}

// Toggle the collapsible objectives panel open/closed.
function toggleObjectives() {
  if (!objectivesPanel || !objectivesBody) return;
  const isOpen = objectivesPanel.classList.contains('open');
  if (isOpen) {
    objectivesPanel.classList.remove('open');
    objectivesBody.classList.add('hidden');
    objectivesToggle.setAttribute('aria-expanded', 'false');
  } else {
    objectivesPanel.classList.add('open');
    objectivesBody.classList.remove('hidden');
    objectivesToggle.setAttribute('aria-expanded', 'true');
  }
}

// Move a number toward 0 by at most "step" (never past 0).
function approachZero(value, step) {
  if (value > 0) return Math.max(0, value - step);
  if (value < 0) return Math.min(0, value + step);
  return 0;
}

// Fly the hovercraft in full 3D. This runs every frame while in vehicle
// mode and uses delta time so it feels the same on fast and slow computers.
function moveVehicle() {
  if (!vehicleMode) return;
  // Pause flight while the mission-complete screen is showing; Free Explore
  // keeps flying as normal.
  if (gameWon && !freeExplore) return;

  // --- 1. Work out delta time (seconds since the last frame) ---
  const now = performance.now();
  let dt = (now - lastFrameTime) / 1000;
  lastFrameTime = now;
  if (dt > 0.05) dt = 0.05;      // clamp so a big pause doesn't fling us away
  if (dt <= 0) dt = 0.001;

  // --- 1b. If an automatic landing is running, let the autopilot take
  //       over completely and skip the manual flight controls. ---
  if (autoLanding) {
    const stillLanding = updateAutoLanding(dt);
    if (stillLanding) {
      updateFlightHUD();
      return;
    }
    // Finished landing: fall through so the HUD updates below.
  }

  // --- 2. Read the keys ---
  //   Up / Down arrows   = fly forward / backward
  //   Left / Right (A/D) = turn the hovercraft (the camera turns with it)
  //   W / S              = climb / dive  (Space / Shift also work)
  let forward = 0;
  if (keys.ArrowUp) forward += 1;
  if (keys.ArrowDown) forward -= 1;

  let turn = 0;
  if (keys.ArrowLeft || keys.a) turn += 1;
  if (keys.ArrowRight || keys.d) turn -= 1;

  let rise = 0;
  if (keys.w || keys[' ']) rise += 1;            // climb
  if (keys.s || keys.Shift) rise -= 1;           // dive

  // --- 3. Turn (in radians per second, so it is the same on every computer) ---
  flightHeading += turn * CONFIG.flightTurnSpeed * dt;
  hovercraft.rotation.y = flightHeading;

  // --- 4. Forward / backward speed: speed up while a key is held, glide
  //       to a stop when nothing is pressed. Negative = flying backwards. ---
  if (forward !== 0) {
    forwardSpeed += forward * CONFIG.flightAccel * dt;
  } else {
    forwardSpeed = approachZero(forwardSpeed, CONFIG.flightDecel * dt);
  }
  const maxBack = CONFIG.flightMaxSpeed * 0.5;   // reversing is slower
  forwardSpeed = Math.max(-maxBack, Math.min(CONFIG.flightMaxSpeed, forwardSpeed));

  // --- 5. Climb / dive (smooth vertical movement) ---
  // You can always climb, from anywhere - also after stopping in mid-air.
  let vy = vehicleVelocity.y;
  if (rise !== 0) {
    vy += rise * CONFIG.flightRiseSpeed * dt * 4;
  } else {
    vy *= Math.max(0, 1 - 3 * dt);   // drift back to zero when not climbing
  }
  vy = Math.max(-CONFIG.flightRiseSpeed, Math.min(CONFIG.flightRiseSpeed, vy));

  // --- 6. Build the full 3D velocity from heading + vertical speed ---
  // Heading: rotation.y = 0 faces -Z, so forward = (-sin, -cos).
  const dirX = -Math.sin(flightHeading);
  const dirZ = -Math.cos(flightHeading);
  vehicleVelocity.set(dirX * forwardSpeed, vy, dirZ * forwardSpeed);

  // --- 7. Landing: if we are over an island and low, settle gently onto
  //       its surface instead of falling through. ---
  let groundedThisFrame = false;
  const over = findLandingIsland();
  if (over) {
    // The resting height just above THIS island's surface.
    const surfaceY = CONFIG.groundHeight + CONFIG.vehicleMinHeight;
    if (hovercraft.position.y <= surfaceY + 0.5 && rise <= 0) {
      // Snap down to the resting height and stop vertical movement.
      hovercraft.position.y = surfaceY;
      vehicleVelocity.y = 0;
      groundedThisFrame = true;
      flightStatus = 'GROUNDED';
      landingIslandIndex = over.index;
      onArriveIsland(over.index);
    } else if (hovercraft.position.y <= surfaceY + 6 && rise < 0) {
      // Descending toward the surface: mark us as "landing".
      flightStatus = 'LANDING';
      landingIslandIndex = over.index;
    }
  }

  // --- 8. Move the vehicle by the velocity (scaled by delta time) ---
  hovercraft.position.x += vehicleVelocity.x * dt;
  hovercraft.position.y += vehicleVelocity.y * dt;
  hovercraft.position.z += vehicleVelocity.z * dt;

  // --- 9. Flight boundaries: don't fly off into endless space ---
  const fromOrigin = Math.hypot(hovercraft.position.x, hovercraft.position.z);
  if (fromOrigin > CONFIG.flightBoundary) {
    // Gently push back inside and show a warning.
    const scale = CONFIG.flightBoundary / fromOrigin;
    hovercraft.position.x *= scale;
    hovercraft.position.z *= scale;
    boundaryWarning.classList.remove('hidden');
  } else {
    boundaryWarning.classList.add('hidden');
  }

  // --- 10. Height limits ---
  if (hovercraft.position.y < CONFIG.groundHeight + CONFIG.vehicleMinHeight - 0.5) {
    // Don't dip far below the lowest island surface while grounded.
    if (groundedThisFrame || findLandingIsland()) {
      hovercraft.position.y = CONFIG.groundHeight + CONFIG.vehicleMinHeight;
      vehicleVelocity.y = 0;
    }
  }
  if (hovercraft.position.y > CONFIG.flightMaxHeight) {
    hovercraft.position.y = CONFIG.flightMaxHeight;
    vehicleVelocity.y = 0;
  }

  // --- 11. Recovery: if the vehicle falls below the world, rescue it ---
  if (hovercraft.position.y < -30) {
    recoverVehicle();
    return;
  }

  // --- 12. Determine flight status and update the HUD ---
  if (!groundedThisFrame && hovercraft.position.y > CONFIG.groundHeight + CONFIG.vehicleMinHeight + 1) {
    flightStatus = 'FLYING';
    if (!findLandingIsland()) landingIslandIndex = -1;
  }

  // --- 13. Automatic landing availability ---
  // Check whether the vehicle is inside a landing zone (and slow/low enough).
  // If so, highlight the pad and show a compact "E — LAND" hint. Otherwise
  // clear it. The "LANDING..." banner is shown separately while the
  // autopilot is actually running.
  const padNow = findLandingPadAvailable();
  if (padNow && !autoLanding) {
    landingAvailable = true;
    landingAvailablePad = padNow;
    highlightLandingPad(padNow, true);
    showLandHint();
  } else {
    if (landingAvailable) {
      // We left the zone: clear the highlight and hide the hint.
      landingAvailable = false;
      landingAvailablePad = null;
    }
    hideLandHint();
    highlightLandingPad(null, false);
  }

  updateFlightHUD();
}

// Rescue the vehicle if it falls below the world: put it back at the
// centre of the nearest island, gently hovering.
function recoverVehicle() {
  const nearest = nearestIslandIndex(hovercraft.position.x, hovercraft.position.z);
  const cx = ISLAND_LAYOUT[nearest][0];
  const cz = ISLAND_LAYOUT[nearest][1];
  hovercraft.position.set(cx, CONFIG.groundHeight + CONFIG.vehicleMinHeight + 3, cz);
  vehicleVelocity.set(0, 0, 0);
  forwardSpeed = 0;
  flightHeading = 0;
  hovercraft.rotation.y = 0;
  showRewardToast('Recovered! You fell too far.');
}

// Update the compact flight HUD: status, speed, and current island.
function updateFlightHUD() {
  // Speed in "units" (rounded for a friendly readout).
  const speedNow = Math.round(vehicleVelocity.length());
  flightSpeedLabel.textContent = speedNow;

  // Status text and colour.
  let statusText = 'FLYING';
  if (flightStatus === 'GROUNDED') statusText = 'GROUNDED';
  else if (flightStatus === 'LANDING') statusText = 'LANDING';
  flightStatusLabel.textContent = statusText;
  if (flightStatus === 'LANDING') flightStatusLabel.classList.add('landing');
  else flightStatusLabel.classList.remove('landing');

  // Which island are we currently over / on?
  const onIsland = findIslandAt(hovercraft.position.x, hovercraft.position.z);
  if (onIsland >= 0) {
    flightIslandLabel.textContent = ISLAND_LAYOUT[onIsland][3];
  } else {
    // Flying in open sky between islands.
    const near = nearestIslandIndex(hovercraft.position.x, hovercraft.position.z);
    flightIslandLabel.textContent = '→ ' + ISLAND_LAYOUT[near][3];
  }
}

// ---------- Engine trail particles (flight visual) ----------

// Drop a small glowing puff behind the hovercraft's engines while flying,
// so it leaves a faint energy trail. Each puff is a tiny Points object.
function spawnEngineTrailPuff() {
  const count = 6;
  const positions = new Float32Array(count * 3);
  // The back of the vehicle = opposite of its facing direction.
  const bx = Math.sin(flightHeading);   // back direction x
  const bz = Math.cos(flightHeading);   // back direction z
  for (let i = 0; i < count; i++) {
    const spread = (Math.random() - 0.5) * 1.4;
    positions[i * 3]     = hovercraft.position.x + bx * 1.3 + spread;
    positions[i * 3 + 1] = hovercraft.position.y - 0.4 + (Math.random() - 0.5) * 0.5;
    positions[i * 3 + 2] = hovercraft.position.z + bz * 1.3 + spread;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    color: COLORS.engineGlow,
    size: 0.22,
    map: makeGlowTexture(),
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  points.userData.life = 0;
  scene.add(points);
  engineTrail.push(points);
  // Keep the trail list small so we don't slow the game down.
  while (engineTrail.length > CONFIG.trailCount) {
    const oldest = engineTrail.shift();
    scene.remove(oldest);
    oldest.geometry.dispose();
    oldest.material.dispose();
  }
}

// Fade out the engine trail puffs over time.
function updateEngineTrail() {
  // While flying, occasionally drop a new puff behind the vehicle.
  if (vehicleMode && vehicleVelocity.length() > 2) {
    engineTrailTimer += 1;
    if (engineTrailTimer >= 2) {   // every ~2 frames
      engineTrailTimer = 0;
      spawnEngineTrailPuff();
    }
  }

  for (let i = engineTrail.length - 1; i >= 0; i--) {
    const puff = engineTrail[i];
    puff.userData.life += 1;
    puff.material.opacity = Math.max(0, 0.8 - puff.userData.life / 20);
    if (puff.userData.life > 20) {
      scene.remove(puff);
      puff.geometry.dispose();
      puff.material.dispose();
      engineTrail.splice(i, 1);
    }
  }
}

// ---------- Teleportation portals (Stage 6) ----------

// Teleport the player to another island. Plays a short flash and shows
// the new island's name.
function teleportTo(destinationIndex) {
  if (teleporting) return;                 // already teleporting
  if (!isIslandAccessible(destinationIndex)) return;  // island is still locked
  teleporting = true;
  teleportFlash = 20;                      // a short flash effect (frames)

  const dest = ISLAND_LAYOUT[destinationIndex];
  const spawnX = dest[0];
  const spawnZ = dest[1] + (destinationIndex === 0 ? 0 : 6); // safe spawn spot

  // If the player is driving, force them out of the vehicle first.
  if (vehicleMode) {
    vehicleMode = false;
    player.visible = true;
    hovercraft.userData.interactInfo.available = true;
    hovercraft.userData.interactInfo.label = 'enter vehicle';
    // Reset flight state and hide the flight HUD (we are walking again).
    vehicleVelocity.set(0, 0, 0);
    forwardSpeed = 0;
    flightStatus = 'GROUNDED';
    landingIslandIndex = -1;
    flightPanel.classList.add('hidden');
    boundaryWarning.classList.add('hidden');
    hideControlHint();
    hideLandHint();
    hideLandingIndicator();
    autoLanding = false;
    autoLandingPad = null;
    landingAvailable = false;
    landingAvailablePad = null;
  }

  // Move the player to the new island's safe spawn point.
  player.position.set(spawnX, CONFIG.groundHeight, spawnZ);
  player.rotation.y = 0;
  onArriveIsland(destinationIndex);

  // Snap the camera behind the player at the new location.
  camera.position.set(
    spawnX,
    CONFIG.groundHeight + CONFIG.cameraHeight,
    spawnZ + CONFIG.cameraDistance
  );

  // Clear the teleport lock shortly after, so the player can portal again.
  setTimeout(function () {
    teleporting = false;
  }, 600);
}

// Show the island name banner in the middle of the screen.
function showIslandBanner(name) {
  islandBanner.textContent = name;
  islandBanner.classList.add('show');
  clearTimeout(islandBanner._timer);
  islandBanner._timer = setTimeout(function () {
    islandBanner.classList.remove('show');
  }, 1600);
}

// The portal's action: teleport to its destination island.
function activatePortal(info) {
  const dest = info.object.userData.destination;
  flashInteractable(info, 2.4);
  teleportTo(dest);
}

// ---------- Mission system (Final Stage) ----------

// Add to the shared energy total and note whether it was earned on Robot
// Island (objective 1 needs energy collected specifically on Robot Island).
function addEnergy(amount) {
  energy += amount;
  if (currentIsland === 0) energyCollectedOnRobot += amount;
  updateEnergyDisplay();
  updateMissionHUD();
  checkMissionProgress();
}

// Show the welcome / mission briefing panel.
function showWelcome() {
  if (!welcomePanel) return;
  welcomePanel.classList.remove('hidden');
  welcomePanel.classList.remove('fading');
}

// Hide the welcome panel (called when the player presses "Begin mission").
function hideWelcome() {
  if (!welcomePanel) return;
  welcomePanel.classList.add('fading');
  // Remove it from the layout entirely after the fade finishes.
  setTimeout(function () {
    welcomePanel.classList.add('hidden');
  }, 550);
}

// Update the mission panel: objective text, energy, island, and progress.
function updateMissionHUD() {
  if (!missionPanel) return;
  const obj = MISSION_OBJECTIVES[missionObjective];
  if (missionComplete) {
    missionObjectiveLabel.textContent = 'MISSION COMPLETE — the network is restored!';
  } else if (obj) {
    missionObjectiveLabel.textContent = obj.text;
  }
  if (missionEnergyLabel) missionEnergyLabel.textContent = energy;
  if (missionIslandLabel) {
    missionIslandLabel.textContent = ISLAND_LAYOUT[currentIsland][3];
  }
  // Progress = how many objectives are finished, out of 7.
  const done = missionComplete ? MISSION_OBJECTIVES.length : missionObjective;
  const pct = Math.round((done / MISSION_OBJECTIVES.length) * 100);
  if (missionProgressBar) missionProgressBar.style.width = pct + '%';
  if (missionProgressLabel) {
    missionProgressLabel.textContent = missionComplete
      ? 'Mission complete'
      : 'Objective ' + (missionObjective + 1) + ' / ' + MISSION_OBJECTIVES.length;
  }
}

// Advance to the next objective and queue a completion notification for the
// objective that was just finished. The actual objective conditions are
// unchanged — this only controls how the "done!" feedback is displayed.
function completeObjective(message) {
  // Queue a notification for the objective we are finishing right now.
  const finished = MISSION_OBJECTIVES[missionObjective];
  enqueueObjectiveNotification(finished, message);

  if (missionObjective < MISSION_OBJECTIVES.length - 1) {
    missionObjective += 1;
    energyBaseline = energy;   // measure the next objective from here
  } else {
    // The final objective is done: the whole mission is complete.
    missionComplete = true;
    finishMission();
  }
  updateMissionHUD();
}

// Queue a single objective-completion notification. If one is already on
// screen, the next waits its turn so they never overlap or stack up.
function enqueueObjectiveNotification(objective, message) {
  const name = objective ? objective.name : (message || 'Objective complete');
  const reward = objective ? objective.reward : null;
  objectiveQueue.push({ name: name, reward: reward, detail: message || '' });
  processObjectiveQueue();
}

// Show the next queued notification, then move to the following one when it
// fades out. This keeps notifications compact and non-blocking.
function processObjectiveQueue() {
  if (objectiveShowing) return;         // already showing one — wait our turn
  const item = objectiveQueue.shift();
  if (!item) return;                    // queue empty — nothing to show

  objectiveShowing = true;
  showObjectiveToast(item.name, item.reward, item.detail);

  // After the toast has faded out, advance to the next notification.
  clearTimeout(objectiveQueueTimer);
  objectiveQueueTimer = setTimeout(function () {
    objectiveShowing = false;
    processObjectiveQueue();            // pick up the next notification
  }, 2600);
}

// Display one compact, non-blocking notification near the top of the screen.
// It shows an "OBJECTIVE COMPLETE" label, the objective's name, and any
// reward. It never pauses the game and fades out automatically.
function showObjectiveToast(name, reward, detail) {
  if (!objectiveToast) return;
  objectiveToastName.textContent = name || 'Objective complete';
  if (objectiveToastReward) {
    if (reward) {
      objectiveToastReward.textContent = '★ ' + reward;
      objectiveToastReward.classList.remove('hidden');
    } else {
      objectiveToastReward.textContent = '';
      objectiveToastReward.classList.add('hidden');
    }
  }
  // Restart the fade-in / rise animation each time we show it.
  objectiveToast.classList.remove('hidden');
  objectiveToast.classList.remove('leaving');
  objectiveToast.classList.add('showing');
  // Begin the fade-out near the end of its visible lifetime.
  clearTimeout(objectiveFadeTimer);
  objectiveFadeTimer = setTimeout(function () {
    objectiveToast.classList.add('leaving');
  }, 2100);
}

// Hide the success notification immediately (used on restart).
function hideObjectiveToast() {
  if (!objectiveToast) return;
  clearTimeout(objectiveFadeTimer);
  clearTimeout(objectiveQueueTimer);
  objectiveToast.classList.add('hidden');
  objectiveToast.classList.remove('showing', 'leaving');
  objectiveShowing = false;
  objectiveQueue = [];
}

// Check every objective condition and advance when each is met.
function checkMissionProgress() {
  if (missionComplete) return;
  const id = MISSION_OBJECTIVES[missionObjective].id;

  switch (id) {
    case 'energy20':
      // Objective 1: 20 energy collected on Robot Island.
      if (energyCollectedOnRobot >= 20) {
        completeObjective('20 energy collected on Robot Island!');
      }
      break;

    case 'chest':
      // Objective 2: open at least one chest.
      if (chestsOpenedCount() >= 1) {
        completeObjective('You opened a treasure chest!');
      }
      break;

    case 'research':
      // Objective 3: visit Research Island (index 1). Completes on arrival,
      // whether the player teleported or flew there.
      if (visitedIslands[1]) {
        completeObjective('Welcome to Research Island!');
      }
      break;

    case 'energy30':
      // Objective 4: 30 more energy since this objective began.
      if (energy - energyBaseline >= 30) {
        completeObjective('30 more energy collected!');
      }
      break;

    case 'unlockEnergy':
      // Objective 5: unlock Energy Island (reach 50 total energy).
      if (energyIslandUnlocked || energy >= ENERGY_ISLAND_UNLOCK_COST) {
        unlockEnergyIsland();
      }
      break;

    case 'reachReactor':
      // Objective 6: stand near the central reactor on Energy Island.
      if (currentIsland === ENERGY_ISLAND_INDEX && isNearReactor()) {
        completeObjective('Reactor reached!');
      }
      break;

    case 'activate':
      // Objective 7: activate the reactor (handled by activateReactor()).
      break;
  }
}

// How many chests have been opened so far.
function chestsOpenedCount() {
  let n = 0;
  for (const chest of chests) {
    if (chest.userData.opened) n += 1;
  }
  return n;
}

// Is the player close enough to the central energy reactor on Energy Island?
function isNearReactor() {
  const ex = ISLAND_LAYOUT[ENERGY_ISLAND_INDEX][0];
  const ez = ISLAND_LAYOUT[ENERGY_ISLAND_INDEX][1];
  const d = Math.hypot(player.position.x - ex, player.position.z - ez);
  return d <= 4.5;
}

// ---------- Unified island arrival / visibility system ----------
// Both travel methods (portals and direct flight) share this logic, so an
// island's "arrival" behaves the same no matter how the player got there.

// Can the player access this island right now? Robot and Research are always
// open; Energy Island is locked until the player reaches 50 energy.
function isIslandAccessible(index) {
  if (index === ENERGY_ISLAND_INDEX) return energyIslandUnlocked;
  return true;
}

// Show or hide Energy Island's terrain, reactor, crystals, landing pad and
// portal, all in one go. Locked = hidden; unlocked = revealed.
function setEnergyIslandVisibility(visible) {
  for (const obj of energyIslandObjects) {
    obj.visible = visible;
  }
}

// The single place that records "the player is now on this island". It
// updates the current island, shows the island banner, and fires the
// island's one-time arrival event. Both portals and flight call this.
function onArriveIsland(index) {
  if (!isIslandAccessible(index)) return;   // never arrive on a locked island

  const firstVisit = !visitedIslands[index];
  currentIsland = index;

  if (firstVisit) {
    visitedIslands[index] = true;
    showIslandBanner(ISLAND_LAYOUT[index][3]);
    // Nudge the mission to notice the arrival (e.g. "Visit Research Island").
    checkMissionProgress();
    // Phase 3: arriving on a new island may complete the "always_moving"
    // discovery (if the moving box was already inspected).
    checkMovingMemoryDiscovery();
  }

  updateMissionHUD();
}

// Unlock Energy Island: enable its portal, play an animation, and update
// the mission. Energy is NOT deducted — reaching the threshold is enough.
function unlockEnergyIsland() {
  if (energyIslandUnlocked) return;
  energyIslandUnlocked = true;

  // Reveal Energy Island's terrain, reactor, crystals, pad and portal.
  setEnergyIslandVisibility(true);

  // Enable the portal(s) that lead to Energy Island and brighten the island.
  for (const info of interactables) {
    const obj = info.object;
    if (obj && obj.userData && obj.userData.destination === ENERGY_ISLAND_INDEX) {
      info.available = true;
    }
  }

  // Play a short unlock animation on Energy Island's rim / reactor.
  triggerUnlockAnimation();

  showIslandBanner('Energy Island discovered!');
  showRewardToast('Energy Island is now online.');
  completeObjective('Energy Island unlocked!');
}

// A short visual flourish: pulse the Energy Island reactor and its crystals.
function triggerUnlockAnimation() {
  const reactor = energyReactors[0];
  if (reactor && reactor.userData.ring) {
    reactor.userData.ring.material.emissiveIntensity = 2.4;
    setTimeout(function () {
      if (reactor.userData.ring) reactor.userData.ring.material.emissiveIntensity = 1.0;
    }, 900);
  }
  // Briefly brighten the island's glow.
  const island = islands[ENERGY_ISLAND_INDEX];
  if (island) {
    const rim = island.children.find(c => c.isMesh && c.geometry.type === 'TorusGeometry');
    if (rim) {
      rim.material.emissiveIntensity = 2.0;
      setTimeout(function () { rim.material.emissiveIntensity = 0.9; }, 900);
    }
  }
}

// Activate the central reactor (objective 7), then finish the mission.
function activateReactor() {
  if (reactorActivated || missionComplete) return;
  reactorActivated = true;
  reactorPulse = 90;   // frames of the activation animation

  // Queue the final objective notification, then show the completion screen.
  completeObjective('Reactor activated!');
}

// The reactor's interaction handler: only activate when the player is on
// the final objective, otherwise show a gentle "not yet" message.
function tryActivateReactor(info) {
  if (missionComplete) return;
  const currentId = MISSION_OBJECTIVES[missionObjective].id;
  if (currentId !== 'activate') {
    showRewardToast('The reactor is quiet... finish the other objectives first.');
    return;
  }
  flashInteractable(info, 3.0);
  activateReactor();
}

// Show the mission-complete screen and play the final energy flourish.
function finishMission() {
  if (!missionComplete) return;
  // Let the reactor pulse for a moment, then show the win panel.
  setTimeout(function () {
    // Only reveal the win panel if the mission is still complete (a restart
    // in the meantime would have reset missionComplete).
    if (!missionComplete || missionCompleteShown) return;
    missionCompleteShown = true;
    gameWon = true;
    winPanel.classList.remove('hidden');
  }, 1600);
}

// Enter Free Explore mode: close the completion screen and keep the world,
// progress and player position exactly as they are. The mission stays marked
// complete so it will not show the completion screen again.
function enterFreeExplore() {
  if (!missionComplete) return;
  freeExplore = true;
  gameWon = false;              // allow movement again
  winPanel.classList.add('hidden');   // close the completion screen
  updateMissionHUD();           // reflect "MISSION COMPLETE" in the panel
}

// Run every frame: detect island visits / reactor approach (objectives that
// don't depend on collecting energy), and animate the reactor activation.
function updateMission() {
  // The central reactor only offers the "activate" prompt once the player is
  // actually on the final stages (reach it, then activate it).
  const reactorInfo = energyReactors.length
    ? energyReactors[0].userData.interactInfo
    : null;
  if (reactorInfo) {
    const nearFinal = (missionObjective === 5 || missionObjective === 6);
    reactorInfo.available = nearFinal && !missionComplete;
    reactorInfo.label = (missionObjective === 6) ? 'activate reactor' : 'inspect reactor';
  }

  if (missionComplete) {
    // Keep the final reactor pulse glowing until the win panel shows.
    if (reactorPulse > 0) reactorPulse -= 1;
    return;
  }

  // Objective 3 (visit Research Island) and objective 6 (reach the reactor)
  // are positional — check them continuously, not only when energy changes.
  checkMissionProgress();

  // If the Energy Island is locked but the player has enough energy, unlock it.
  if (!energyIslandUnlocked && energy >= ENERGY_ISLAND_UNLOCK_COST &&
      MISSION_OBJECTIVES[missionObjective].id === 'unlockEnergy') {
    unlockEnergyIsland();
  }

  // Animate the reactor activation pulse.
  if (reactorPulse > 0) {
    reactorPulse -= 1;
    const reactor = energyReactors[0];
    if (reactor && reactor.userData.ring) {
      const pulse = 1.0 + Math.sin(reactorPulse * 0.4) * 1.4;
      reactor.userData.ring.material.emissiveIntensity = pulse;
    }
  }
}

// ---------- Treasure chest actions (Stage 2) ----------

// Show the current energy total in the HUD.
function updateEnergyDisplay() {
  energyLabel.textContent = energy;
}

// Give the player a chest's reward and show a short notification.
function giveChestReward(info) {
  addEnergy(info.object.userData.reward);
  showRewardToast('+' + info.object.userData.reward + ' energy!');
}

// Start opening a chest. This begins the lid animation and the glow.
function openTreasureChest(info) {
  const chest = info.object;
  if (chest.userData.opened) return;      // already open - do nothing
  if (chest.userData.opening) return;     // already animating

  chest.userData.opening = true;
  chest.userData.openProgress = 0;

  // Spawn a little burst of glowing particles right away.
  spawnChestBurst(chest);
}

// A small burst of glowing particles above the chest.
function spawnChestBurst(chest) {
  const count = 14;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = chest.position.x;
    positions[i * 3 + 1] = CONFIG.groundHeight + 1.2;
    positions[i * 3 + 2] = chest.position.z;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    color: COLORS.chestGlow,
    size: 0.35,
    map: makeGlowTexture(),
    transparent: true,
    opacity: 1,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  points.userData.velocities = [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const up = 2 + Math.random() * 4;
    points.userData.velocities.push({
      x: Math.cos(a) * (1 + Math.random() * 2),
      y: up,
      z: Math.sin(a) * (1 + Math.random() * 2)
    });
  }
  points.userData.life = 0;
  scene.add(points);
  chestBursts.push(points);
}

// A short notification that floats in the middle of the screen.
function showRewardToast(message) {
  rewardToast.textContent = message;
  rewardToast.classList.add('show');
  // Hide it again after a moment.
  clearTimeout(rewardToast._timer);
  rewardToast._timer = setTimeout(function () {
    rewardToast.classList.remove('show');
  }, 1400);
}

// Called every frame: finish opening any chests that are animating.
function updateChests() {
  for (const chest of chests) {
    if (!chest.userData.opening) continue;

    // Move the lid open a little more each frame.
    chest.userData.openProgress += 0.05;
    if (chest.userData.openProgress >= 1) {
      chest.userData.openProgress = 1;
      chest.userData.opening = false;
      chest.userData.opened = true;
      // The chest is now open: give the reward and disable the prompt.
      const info = chest.userData.interactInfo;
      info.available = false;
      giveChestReward(info);
    }

    // Rotate the lid up around its hinge (the back edge).
    const p = chest.userData.openProgress;
    chest.userData.lidGroup.rotation.x = -p * 1.9; // up to ~109 degrees

    // The inner light fades in and the lock dims as it opens.
    chest.userData.innerLight.visible = !chest.userData.hidden;
    chest.userData.innerLight.material.emissiveIntensity = p * 1.4;
    chest.userData.lock.material.emissiveIntensity = 1.1 - p * 1.0;
  }

  // Animate and fade out any chest particle bursts.
  for (let i = chestBursts.length - 1; i >= 0; i--) {
    const burst = chestBursts[i];
    burst.userData.life += 1;
    const pos = burst.geometry.attributes.position.array;
    for (let j = 0; j < pos.length; j += 3) {
      pos[j] += burst.userData.velocities[j / 3].x * 0.05;
      pos[j + 1] += burst.userData.velocities[j / 3].y * 0.05;
      pos[j + 2] += burst.userData.velocities[j / 3].z * 0.05;
      burst.userData.velocities[j / 3].y -= 0.04; // a little gravity
    }
    burst.geometry.attributes.position.needsUpdate = true;
    burst.material.opacity = Math.max(0, 1 - burst.userData.life / 40);
    if (burst.userData.life > 40) {
      scene.remove(burst);
      burst.geometry.dispose();
      burst.material.dispose();
      chestBursts.splice(i, 1);
    }
  }
}

// Called every frame: update the glow and the prompt.
function updateInteraction() {
  // While a dialogue or the data terminal is open, hide the prompt
  // and don't highlight anything.
  if (dialogueOpen || terminalOpen) {
    hideInteractionPrompt();
    return;
  }

  const info = findNearbyInteractable();

  // If the nearby object changed, restore the old one's glow.
  if (currentInteractable && currentInteractable !== info) {
    setInteractableGlow(currentInteractable, false);
  }
  currentInteractable = info;

  if (info) {
    setInteractableGlow(info, true);
    showInteractionPrompt(info);
  } else {
    hideInteractionPrompt();
  }
}


/* =============================================================
   [ GAME CODE ] 8. CAMERA, CRYSTALS AND SCORE
   ============================================================= */
function followWithCamera() {
  // While flying, the camera follows the hovercraft; otherwise the player.
  const target = vehicleMode ? hovercraft : player;

  // On foot the camera never rotates (simple up / down / left / right).
  // While flying it stays BEHIND the hovercraft and turns with it.
  const backX = vehicleMode ? Math.sin(flightHeading) : 0;
  const backZ = vehicleMode ? Math.cos(flightHeading) : 1;
  const wantedX = target.position.x + backX * CONFIG.cameraDistance;
  const wantedY = target.position.y + CONFIG.cameraHeight;
  const wantedZ = target.position.z + backZ * CONFIG.cameraDistance;

  const wanted = new THREE.Vector3(wantedX, wantedY, wantedZ);
  camera.position.lerp(wanted, CONFIG.cameraSmoothness); // move there gently
  camera.lookAt(target.position.x, target.position.y + 1.6, target.position.z);
}

function animateCrystals() {
  for (let i = 0; i < crystals.length; i++) {
    const crystal = crystals[i];
    if (!crystal.visible) continue;                 // skip collected crystals
    crystal.rotation.y += crystal.userData.spinSpeed;
    crystal.position.y = crystal.userData.baseY +
      Math.sin(tick * 0.06 + crystal.userData.bobPhase) * CONFIG.crystalBobHeight;
  }
}

// Walk close to a crystal to collect it: it disappears, adds energy,
// shows a "+5 Energy" toast, and pops a little burst of light.
function collectEnergyCrystal(crystal) {
  crystal.visible = false;                 // hide the crystal (collected!)
  addEnergy(CONFIG.crystalReward);         // add to the shared energy total
  showRewardToast('+' + CONFIG.crystalReward + ' Energy');
  spawnCrystalBurst(crystal);
}

function checkForCrystals() {
  for (const crystal of crystals) {
    if (!crystal.visible) continue;
    const d = Math.hypot(player.position.x - crystal.position.x,
                         player.position.z - crystal.position.z);
    if (d < CONFIG.crystalPickupDistance) {
      collectEnergyCrystal(crystal);
      score += 1;                          // count how many crystals are collected
      scoreLabel.textContent = score;
    }
  }
}

// A small pop of glowing particles where a crystal was collected.
function spawnCrystalBurst(crystal) {
  const count = 12;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = crystal.position.x;
    positions[i * 3 + 1] = crystal.position.y;
    positions[i * 3 + 2] = crystal.position.z;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    color: COLORS.crystalGlow,
    size: 0.3,
    map: makeGlowTexture(),
    transparent: true,
    opacity: 1,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  points.userData.velocities = [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const up = 1.5 + Math.random() * 3;
    points.userData.velocities.push({
      x: Math.cos(a) * (1 + Math.random() * 1.5),
      y: up,
      z: Math.sin(a) * (1 + Math.random() * 1.5)
    });
  }
  points.userData.life = 0;
  scene.add(points);
  crystalBursts.push(points);
}

// Fade out and remove any crystal collection particle bursts.
function updateCrystalBursts() {
  for (let i = crystalBursts.length - 1; i >= 0; i--) {
    const burst = crystalBursts[i];
    burst.userData.life += 1;
    const pos = burst.geometry.attributes.position.array;
    for (let j = 0; j < pos.length; j += 3) {
      pos[j] += burst.userData.velocities[j / 3].x * 0.05;
      pos[j + 1] += burst.userData.velocities[j / 3].y * 0.05;
      pos[j + 2] += burst.userData.velocities[j / 3].z * 0.05;
      burst.userData.velocities[j / 3].y -= 0.04; // a little gravity
    }
    burst.geometry.attributes.position.needsUpdate = true;
    burst.material.opacity = Math.max(0, 1 - burst.userData.life / 30);
    if (burst.userData.life > 30) {
      scene.remove(burst);
      burst.geometry.dispose();
      burst.material.dispose();
      crystalBursts.splice(i, 1);
    }
  }
}

function animateWorld() {
  // Spin the energy core's ring.
  if (energyCore && energyCore.userData.ring) {
    energyCore.userData.ring.rotation.z += 0.03;
  }

  // Robots slowly turn their heads and blink their eyes.
  for (const robot of robots) {
    robot.userData.head.rotation.y = Math.sin(tick * 0.015) * 0.7;
    const blink = (Math.sin(tick * 0.05) > 0.97) ? 0.1 : 1.0; // quick blink
    for (const eye of robot.userData.eyes) eye.scale.y = blink;
  }

  // Drones bob up and down and spin their rotors.
  for (const drone of drones) {
    drone.position.y = drone.userData.baseY + Math.sin(tick * 0.05 + drone.position.x) * 0.4;
    for (const blade of drone.userData.blades) blade.rotation.y += 0.6;
  }

  // NPCs gently bob up and down (a friendly idle animation).
  for (const npc of npcs) {
    npc.position.y = npc.userData.baseY + Math.sin(tick * 0.03 + npc.position.x) * 0.12;
  }

  // The hovercraft: hover bob, engine glow, and turning/climbing tilt.
  if (hovercraft) {
    // When parked (not driving), bob gently in place above the surface.
    if (!vehicleMode) {
      hovercraft.position.y = CONFIG.groundHeight + CONFIG.vehicleMinHeight +
        Math.sin(tick * 0.05) * 0.25;
      hovercraft.rotation.z *= 0.9;   // straighten back out while parked
      hovercraft.rotation.x *= 0.9;
    } else {
      // A gentle tilt: roll sideways when turning, nose up/down when
      // climbing or diving. This makes flight feel lively.
      // A gentle tilt: roll sideways when turning, nose up/down when
      // climbing or diving (look only).
      const turning = (keys.ArrowLeft || keys.a) ? 1 :
                      (keys.ArrowRight || keys.d) ? -1 : 0;
      const targetRoll = turning * 0.35;
      const targetPitch = vehicleVelocity.y / CONFIG.flightRiseSpeed * 0.18;
      hovercraft.rotation.z += (targetRoll - hovercraft.rotation.z) * 0.12;
      hovercraft.rotation.x += (targetPitch - hovercraft.rotation.x) * 0.12;
    }

    // Spin the ring and pulse the engine lights (brighter while flying).
    if (hovercraft.userData.ring) {
      hovercraft.userData.ring.rotation.z += 0.04;
    }
    const flying = vehicleMode && vehicleVelocity.length() > 1;
    for (const engine of hovercraft.userData.engines) {
      engine.material.emissiveIntensity = flying
        ? 1.6 + Math.sin(tick * 0.4) * 0.4
        : 1.0 + Math.sin(tick * 0.2) * 0.5;
    }
  }

  // Portals spin their rings and swirls.
  for (const portal of portals) {
    if (portal.userData.ring) portal.userData.ring.rotation.z += 0.05;
    if (portal.userData.swirl) portal.userData.swirl.rotation.z += 0.03;
  }

  // Landing pads: the inner "target" ring spins, and a highlighted pad
  // pulses its glow to show it is ready for an automatic landing.
  for (const pad of landingPads) {
    if (pad.innerRing) pad.innerRing.rotation.z -= 0.04;
    if (pad.highlighted) {
      const pulse = 1.4 + Math.sin(tick * 0.25) * 0.5;
      if (pad.ring) pad.ring.material.emissiveIntensity = pulse;
      for (const m of pad.markers) m.material.emissiveIntensity = pulse;
    }
  }

  // Energy reactors spin their rings.
  for (const reactor of energyReactors) {
    if (reactor.userData.ring) reactor.userData.ring.rotation.y += 0.04;
  }

  // Count down the teleport flash effect.
  if (teleportFlash > 0) {
    teleportFlash -= 1;
    islandBanner.style.opacity = teleportFlash / 20;
  }

  // Towers blink their lights.
  for (const tower of towers) {
    tower.userData.light.material.emissiveIntensity =
      (Math.sin(tick * 0.1) > 0) ? 1.6 : 0.2;
  }

  // Radar dishes slowly spin.
  for (const radar of radars) {
    radar.userData.dish.rotation.y += 0.02;
  }

  // Holograms pulse their glow.
  for (const hologram of holograms) {
    const screen = hologram.children[0];
    screen.material.emissiveIntensity = 0.7 + Math.sin(tick * 0.04) * 0.4;
  }

  // The data console's screen softly pulses and its antenna tip blinks.
  if (dataConsole) {
    if (dataConsole.userData.screen) {
      dataConsole.userData.screen.material.emissiveIntensity =
        0.8 + Math.sin(tick * 0.06) * 0.35;
    }
    if (dataConsole.userData.antennaTip) {
      dataConsole.userData.antennaTip.material.emissiveIntensity =
        (Math.sin(tick * 0.1) > 0) ? 1.6 : 0.3;
    }
  }

  // Floating rocks bob up and down.
  for (const item of floatRocks) {
    item.rock.position.y = item.baseY + Math.sin(tick * 0.03 + item.rock.position.x) * 0.25;
  }

  // Floating particles drift slowly upward and wrap back down.
  if (particles) {
    const pos = particles.geometry.attributes.position.array;
    const base = particles.userData.basePositions;
    for (let i = 0; i < pos.length; i += 3) {
      let y = base[i + 1] + Math.sin(tick * 0.02 + base[i]) * 1.5;
      pos[i + 1] = y;
      pos[i] = base[i] + Math.cos(tick * 0.015 + base[i + 2]) * 2;
    }
    particles.geometry.attributes.position.needsUpdate = true;
  }

  // Stars gently twinkle by pulsing their glow.
  if (atmosphere && atmosphere.userData.stars) {
    const stars = atmosphere.userData.stars.children;
    for (let i = 0; i < stars.length; i += 7) {
      // Only update a few stars each frame so it stays cheap.
      const s = stars[(i + Math.floor(tick * 0.1)) % stars.length];
      if (s.material) {
        s.material.emissiveIntensity = 0.7 + Math.sin(tick * 0.06 + i) * 0.5;
      }
    }
  }
}


/* =============================================================
   [ GAME CODE ] 9. START, RESTART AND THE GAME LOOP
   A "frame" is one fresh picture. This loop draws about 60
   pictures every second.
   ============================================================= */
function restartGame() {
  score = 0;
  gameWon = false;
  scoreLabel.textContent = score;
  winPanel.classList.add('hidden');
  for (const crystal of crystals) crystal.visible = true;

  // Close any open dialogue and let the player move again.
  closeDialogue();
  closeTerminal();

  // Exit the hovercraft and park it back at its spot.
  vehicleMode = false;
  player.visible = true;
  hovercraft.position.set(HOVERCRAFT_SPOT[0], CONFIG.groundHeight + CONFIG.vehicleMinHeight, HOVERCRAFT_SPOT[1]);
  hovercraft.rotation.set(0, 0, 0);
  hovercraft.userData.interactInfo.available = true;
  hovercraft.userData.interactInfo.label = 'enter vehicle';

  // Reset the flight state and hide the flight HUD.
  vehicleVelocity.set(0, 0, 0);
  forwardSpeed = 0;
  flightHeading = 0;
  flightStatus = 'GROUNDED';
  landingIslandIndex = -1;
  flightPanel.classList.add('hidden');
  boundaryWarning.classList.add('hidden');

  // Reset the automatic landing state.
  autoLanding = false;
  autoLandingPad = null;
  autoLandingProgress = 0;
  landingAvailable = false;
  landingAvailablePad = null;
  hideLandingIndicator();
  hideLandHint();
  hideControlHint();
  highlightLandingPad(null, false);
  // Clear any leftover engine trail.
  for (const puff of engineTrail) {
    scene.remove(puff);
    puff.geometry.dispose();
    puff.material.dispose();
  }
  engineTrail.length = 0;

  // Reset energy and close all the chests again.
  energy = 0;
  energyCollectedOnRobot = 0;
  updateEnergyDisplay();
  for (const chest of chests) {
    chest.userData.opened = false;
    chest.userData.opening = false;
    chest.userData.openProgress = 0;
    chest.userData.lidGroup.rotation.x = 0;
    chest.userData.innerLight.visible = false;
    chest.userData.lock.material.emissiveIntensity = 1.1;
    chest.userData.interactInfo.available = true;
  }

  // Reset the mission state back to the beginning.
  missionObjective = 0;
  energyBaseline = 0;
  energyIslandUnlocked = false;
  missionComplete = false;
  reactorActivated = false;
  reactorPulse = 0;
  energyCollectedOnRobot = 0;
  freeExplore = false;
  missionCompleteShown = false;

  // Reset the Personal Memory Journal (clear all discoveries). Free Explore
  // does NOT reset it — discoveries are meant to survive into Free Explore.
  resetPersonalJournal();

  // Reset the data terminal back to the start, so the personal NIGHT LOG
  // record appears first again on a fresh run (and the radio is "new" again).
  terminalReadCount = 0;
  terminalMessageIndex = 0;
  brokenRadioPresses = 0;
  closeWorkPanel();

  // Reset island arrival tracking: the player starts on Robot Island, so it
  // is already "visited"; the other two islands are unvisited.
  visitedIslands = [true, false, false];

  // Hide Energy Island again until it is re-unlocked.
  setEnergyIslandVisibility(false);

  // Re-lock the Energy Island portal(s).
  for (const info of interactables) {
    const obj = info.object;
    if (obj && obj.userData && obj.userData.destination === ENERGY_ISLAND_INDEX) {
      info.available = false;
    }
  }
  // Reset the reactor's glow and ring back to normal.
  if (energyReactors[0] && energyReactors[0].userData.ring) {
    energyReactors[0].userData.ring.material.emissiveIntensity = 1.0;
  }
  updateMissionHUD();
  hideObjectiveToast();

  player.position.set(START_SPOT[0], CONFIG.groundHeight, START_SPOT[1]);
  player.rotation.y = 0;
  currentIsland = 0;
  teleporting = false;
  teleportFlash = 0;
  resetPlayerAnimations();          // robot back to its idle pose
  camera.position.set(START_SPOT[0],
                      CONFIG.groundHeight + CONFIG.cameraHeight,
                      START_SPOT[1] + CONFIG.cameraDistance);

  // Show the title again briefly on restart, then fade it back out.
  showTitle();
  clearTimeout(titleFadeTimer);
  titleFadeTimer = setTimeout(fadeOutTitle, 3500);

  // Show the mission briefing / welcome panel so the player always knows
  // what to do next.
  showWelcome();
}

document.getElementById('restart').addEventListener('click', restartGame);
document.getElementById('dialogue-close').addEventListener('click', closeDialogue);
document.getElementById('terminal-close').addEventListener('click', closeTerminal);
document.getElementById('work-close').addEventListener('click', closeWorkPanel);
document.getElementById('terminal-next').addEventListener('click', showNextTerminalMessage);
document.getElementById('objectives-toggle').addEventListener('click', toggleObjectives);
if (welcomeStartBtn) welcomeStartBtn.addEventListener('click', hideWelcome);
if (freeExploreBtn) freeExploreBtn.addEventListener('click', enterFreeExplore);
if (aboutMeToggle) aboutMeToggle.addEventListener('click', toggleAboutMePanel);

// Build the About Me panel once at start. On small or short screens it
// starts folded into a tab so it never crowds the game.
renderAboutMePanel();
if (window.matchMedia('(max-width: 760px), (max-height: 560px)').matches) {
  setAboutMeCollapsed(true);
}

window.addEventListener('resize', function () {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (bloom) {
    bloom.rtA.setSize(window.innerWidth, window.innerHeight);
    bloom.rtB.setSize(window.innerWidth, window.innerHeight);
  }
});

function gameLoop() {
  requestAnimationFrame(gameLoop);   // ask the browser for the next frame
  tick += 1;
  movePlayer();
  moveVehicle();                      // fly the hovercraft (if inside)
  updatePlayerAnimations();           // pick idle / walk / interact for the robot
  followWithCamera();
  animateCrystals();
  animateMemoryProps();               // giant blue crystal + broken radio
  checkForCrystals();
  animateWorld();
  updateChests();                    // animate chests opening + particle bursts
  updateCrystalBursts();             // fade out crystal collection bursts
  updateEngineTrail();               // spawn + fade the hovercraft engine trail
  if (window.ModelLibrary) ModelLibrary.update();   // play custom model animations
  updateInteraction();               // update the "Press E" prompt and glow
  updateMission();                   // advance mission objectives + reactor anim
  renderWithBloom();                 // draw the picture (with soft glow)
}

setupBloom();
buildWorld();
restartGame();
gameLoop();

// The big title shows for a few seconds as the game loads, then fades out so
// it never blocks the flight HUD or the view of the world.
titleFadeTimer = setTimeout(fadeOutTitle, 3500);
