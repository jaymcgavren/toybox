// emoji-toy: The canvas, the big and small emoji and the bits on it, taps, and the parades, showers
// and rings.
"use strict";

// ==================================================================
//  THINGS ON THE SCREEN
// ==================================================================
const canvas = document.getElementById("c");
const ctx = canvas.getContext("2d");
let W = 0;
let H = 0;
let shortSide = 0;
let DPR = 1;
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 1.5); // sharper than this costs a lot of drawing
  W = window.innerWidth;
  H = window.innerHeight;
  shortSide = Math.min(W, H);
  canvas.width = Math.round(W * DPR);
  canvas.height = Math.round(H * DPR);
}
window.addEventListener("resize", resize);
resize();

const bigs = [];
const smalls = [];
// eslint-disable-next-line prefer-const -- main.js replaces it every frame
let bits = [];
let newestBatch = 0; // the number of the latest batch
// eslint-disable-next-line prefer-const -- main.js sets it
let maker = null; // whichever emoji is moving now: what it makes joins its batch
const background = [20, 20, 40];
let backgroundTarget = [40, 24, 70];

function spring(t) {
  return t <= 0 ? 0 : 1 - Math.exp(-t * 7) * Math.cos(t * 16);
}

// A big emoji, the kind a tap pops out. Every field any shared code reads or writes is listed here; the
// ones an act keeps for itself alone are listed with that act. Fields worked out now are in the same
// order as before, so the random numbers come out the same.
function makeBig(i, x, y, idle, group, now) {
  return {
    // What it is
    index: i, // where its emoji is in ALL
    act: undefined, // its entry in ACTS, for an animal, person or thing that acts like itself
    kind: undefined, // what an act that covers many emoji makes of this one, like "sun" or "hammer"
    self: undefined, // the index it started as, for acts that turn into something else for a while
    // Where it is and how it moves
    x,
    y,
    x0: x, // where it popped; some moves go round or swing from here
    y0: y,
    vx: 0, // speed in pixels a second
    vy: 0,
    size: Math.min(shortSide * BIG, MAX_PIXELS / DPR) * rand(0.9, 1), // in pixels
    born: now, // seconds, from clock()
    life: rand(LIFE[0], LIFE[1]), // seconds it stays
    rotation: 0, // radians
    move: moveOf(group), // its way of moving: a name in MOVES, a group move like "hop", or "act"
    group, // its group in GROUPS: color, move and voice
    voice: undefined, // a voice of its own, like an instrument's, in place of its act's or its group's
    phase: rand(0, TAU), // a random start, so swings and bobs don't all line up
    direction: Math.random() < 0.5 ? -1 : 1, // -1 or 1: which way its move goes
    ground: 0, // the floor of a hop
    end: 0, // when it started to leave; 0 while it stays
    batch: newestBatch, // the batch it belongs to; old batches leave (see clearOld())
    loud: idle ? IDLE_LEVEL : 1, // how loud its sounds are
    t0: now, // when its move or adjective started
    pitch: 0, // notes added to its sounds
    left: undefined, // how much of a food is left after bites, from 1 down; it's drawn that much smaller
    adjective: Math.random() < ADJECTIVE_SHARE ? adjectiveFor(i) : null, // its entry in ADJECTIVES, or null
    // How a move in MOVES or a group move is going
    moveScaleX: undefined, // stretch across, from the move
    moveScaleY: undefined, // stretch up and down
    moveSize: undefined, // grow or shrink
    tick: undefined, // the last step ticks() saw
    cx: undefined, // the middle of an orbit or drain
    cy: undefined,
    startRadius: undefined, // how far out a drain started
    angle: undefined, // where it is round an orbit or eight
    ropeLength: undefined, // the pendulum's rope
    swing: undefined, // how far the pendulum swings
    high: undefined, // how high a spring jumps
    hop: undefined, // how hard a skip bounces back up; it bounces less each time
    rise: undefined, // how fast a balloon rises
    reach: undefined, // how far a boomerang goes
    caught: undefined, // the boomerang came back
    rest: undefined, // seconds a magnet waits before it drifts
    dust: undefined, // dust puffs left to make
    smoke: undefined, // rocket smoke left to make
    edge: undefined, // the screen edge a peek hides behind: 0 left, 1 right, 2 top, 3 bottom
    peekX: undefined, // where a peek looks out
    peekY: undefined,
    hideX: undefined, // where it hides
    hideY: undefined,
    lean: undefined, // how far a peek leans out
    jumpedCycle: undefined, // the last cycle a spring or other jump made its puff
    landedCycle: undefined, // the last cycle a spring landing made its sound
    // How an act is going (see does())
    mode: undefined, // what it's doing, a name the act's step switches on
    modeAt: undefined, // when the mode began
    modeNumber: undefined, // which mode in all this is, for once(): modeAt can move, but this doesn't
    count: undefined, // for counts(), things done this mode
    done: undefined, // for once(): names of the things done already
    x1: undefined, // where the mode began
    y1: undefined,
    wait: undefined, // seconds an act waits before it starts
    face: undefined, // -1 or 1: which way it looks
    turn: undefined, // the way it looks, easing toward face
    head: undefined, // true for a face seen from the front, which is never flipped
    flip: undefined, // -1 for a person whose emoji already faces right
    lift: undefined, // how high it is off its place, in pixels, as in a jump
    dx: undefined, // a shift sideways that its place doesn't move with
    scaleX: undefined, // squash and stretch
    scaleY: undefined,
    top: undefined, // drawn over the others, like a hat on a head
    under: undefined, // drawn under the others, like a mouse behind a bigger emoji
    asleep: undefined, // sleeping, so it stays where it is (see asleep())
    to: undefined, // a place it's heading for
    toAt: undefined, // when wander() picked that place
    // Kept by several acts
    friend: undefined, // the dog or cat it's playing with, or the ape's friend
    pal: undefined, // another of its kind it plays with
    leader: undefined, // the one it follows in a line
    line: undefined, // the ones following it
    brood: undefined, // its chicks, ducklings, piglets or the like
    over: undefined, // what it's jumping over
    hand: undefined, // the resting hand it's going to or sitting on
    onHand: undefined, // true while it sits on a hand
    ball: undefined, // a ball it plays with
    balls: undefined,
    tree: undefined, // a tree it climbs or stands by
    apple: undefined, // a fruit it brought
    banana: undefined,
    cheese: undefined,
    carrots: undefined,
    flowers: undefined, // flowers it brought
    flower: undefined, // the flower it's going to
    aim: undefined, // the thing aimAt() keeps it going to
    leaf: undefined,
    pile: undefined, // a pile of leaves
    pileAt: undefined, // where the pile is
    meal: undefined, // what it's eating
    snack: undefined, // a person's snack
    list: undefined, // the others it gives a star or a gift to, one by one
    thing: undefined, // what a person holds up or signs about
    car: undefined, // a car it works on or chases
    cars: undefined, // the cars of a train
    fast: undefined, // how fast a vehicle goes, compared with the rest
    flips: undefined, // how many flips so far
    center: undefined, // the middle of a loop it flies
    spin: undefined, // how fast it turns
    hidAt: undefined, // when it last hid
    swishAt: undefined, // when it last made its swish
    popAt: undefined, // when it last popped one out, or when it popped
    ate: undefined, // how many it has eaten
    cloud: undefined, // the rain cloud over a rainy one
    // What its adjective is doing (see ADJECTIVES)
    adjectiveX: undefined, // a shift the adjective adds
    adjectiveY: undefined,
    adjectiveRotation: undefined,
    adjectiveScale: undefined,
    adjectiveAlpha: undefined,
    adjectiveTick: undefined, // the last step beats() saw
    adjectiveNext: undefined, // when every() fires next
    held: undefined, // a hungry, shy or frozen one holding still: where, since when and how
    landed: undefined, // the last flap a flying one landed on
    flew: undefined, // a flying one has taken off
    hid: undefined, // a shy one has hidden
    froze: undefined, // a frozen one has frozen
    thawAt: undefined, // when a frozen one thaws
    grrAt: undefined, // when a grumpy one last grumbled
    // Being played with (see PLAYING WITH WHAT'S THERE)
    lastX: undefined, // where it was last frame
    lastY: undefined,
    smoothedVx: undefined, // how fast it's going, smoothed
    smoothedVy: undefined,
    pokeAt: undefined, // when it was last poked, so it wobbles
    joltAt: undefined, // when something jolted it
    wetAt: undefined, // when it last got wet
    bumpAt: undefined, // when it last bumped another
    glide: undefined, // a slide after a bump or a throw: { vx, vy, spin }
    whirl: undefined, // a spin left over from a throw
    grab: undefined, // the touch carrying it
    thrown: undefined, // when it was thrown
    puff: undefined, // how far it's blown up: 1 is its own size
    puffCount: undefined, // the last twinkle step while blowing up
    pfft: undefined, // it's going down with a 💨
    hopAt: undefined, // when it last hopped for joy
    lookAt: undefined, // when it last turned to look at a newcomer
    lookDir: undefined, // -1 or 1: which way it looked
    sniffed: undefined, // the id of the hand it last sniffed
    merge: undefined, // the twin it's going into
    growFrom: undefined, // its size before it took in a twin
    growAt: undefined, // when it took in a twin
  };
}

function popBig(x, y, i, idle) {
  const group = groupOf(i);
  const now = performance.now() / 1000;
  const emoji = makeBig(i, x, y, idle, group, now);
  if (emoji.adjective) {
    emoji.size *= emoji.adjective.size || 1;
    emoji.pitch = emoji.adjective.pitch || 0;
    emoji.adjectiveRotation = 0;
    emoji.adjectiveY = 0;
    emoji.adjectiveX = 0;
    emoji.adjectiveAlpha = 1;
    emoji.adjectiveScale = 1;
  }
  if (emoji.move === "hop") {
    emoji.direction = x < W / 2 ? 1 : -1;
    emoji.ground = y;
    emoji.vy = -shortSide * 1.4;
    emoji.vx = emoji.direction * shortSide * 0.28;
  }
  if (emoji.move === "bounce") {
    emoji.vy = -shortSide * 0.9;
    emoji.vx = rand(-0.2, 0.2) * shortSide;
  }
  if (emoji.move === "zoom") {
    emoji.direction = x < W / 2 ? 1 : -1;
  }
  if (SLEEPERS.has(i) && !actOf[i]) {
    // 💤 just breathes where it is
    emoji.move = "pulse";
    emoji.asleep = true;
  }
  if (MUSIC_THINGS.has(i)) {
    emoji.voice = "kalimba";
  }
  emoji.act = actOf[i];
  if (emoji.act) {
    emoji.move = "act";
    emoji.life = rand(ACT_LIFE[0], ACT_LIFE[1]);
    emoji.loud = idle ? IDLE_LEVEL : 1;
    emoji.face = Math.random() < 0.5 ? -1 : 1;
    emoji.turn = emoji.face;
    emoji.lift = 0;
    emoji.dx = 0;
    emoji.scaleY = 1;
    emoji.scaleX = 1;
    emoji.wait = 0.8;
    emoji.head =
      "🐶🐱🐰🐸".indexOf(ALL[i].glyph) >= 0 ||
      emoji.act.front === true ||
      (emoji.act.front || "").indexOf(ALL[i].glyph) >= 0; // just a face, seen from the front
    emoji.flip = ALL[i].glyph.indexOf("\u27A1") >= 0 ? -1 : 1; // a person with an arrow already faces right
    does(emoji, "hello");
    emoji.act.start(emoji);
    if (emoji.act.name !== "monkey") {
      lastActor = emoji;
    }
  } else if (MOVES[emoji.move]) {
    emoji.moveSize = 1;
    emoji.moveScaleY = 1;
    emoji.moveScaleX = 1;
    emoji.tick = 0;
    emoji.loud = idle ? IDLE_LEVEL : 1;
    if (MOVES[emoji.move].start) {
      MOVES[emoji.move].start(emoji, emoji.size);
    }
  }
  if (emoji.adjective) {
    emoji.life *= emoji.adjective.speed || 1;
    if (emoji.adjective.start) {
      emoji.adjective.start(emoji);
    }
  }
  lookAt(emoji, now);
  bigs.push(emoji);
  backgroundTarget = group.background;
  return emoji;
}
// A small emoji: a neighbor that bursts out with a tap, one in a parade, or a thing an animal brings. Every
// field is listed here, with the acts that keep one for themselves.
function makeSmall(i, x, y, vx, vy, life, size) {
  return {
    index: i, // where its emoji is in ALL
    x,
    y,
    vx, // speed in pixels a second
    vy,
    size: size || shortSide * SMALL * rand(0.8, 1.15), // in pixels
    born: performance.now() / 1000, // seconds
    life, // seconds it stays
    rotation: rand(-0.3, 0.3), // radians
    spin: rand(-1.5, 1.5), // how fast it turns
    drag: 1.6, // how fast it slows down
    fall: 0, // how fast it falls
    show: null, // its place in a parade, shower or ring
    batch: maker ? maker.batch : newestBatch, // the batch it belongs to: its maker's, or the latest
    leaveAt: undefined, // when it will have faded away, once its batch is old
    gone: undefined, // pushed out to make room
    scaleX: undefined, // squash and stretch
    scaleY: undefined,
    pokeAt: undefined, // when it was last poked, so it wobbles
    // A thing an animal brings (see bring())
    owner: undefined, // the big emoji it belongs to, and leaves with
    tagOf: undefined, // the big emoji it's a tag() of, like a cloud over it
    step: undefined, // its own step each frame, in place of drifting
    also: undefined, // more to do each frame, after its step
    lift: undefined, // how high it is off its place, in pixels
    left: undefined, // how much is left, from 1 down to 0 as it's eaten
    heldBy: undefined, // the big emoji carrying it
    toss: undefined, // where it's being tossed: { x0, y0, x, y, at, duration, height, roll }
    to: undefined, // where it's going, or the emoji a 💕 goes to
    direction: undefined, // -1 or 1: which way it goes
    angle: undefined, // its place round its owner
    center: undefined, // the middle of a plane's loop
    slot: undefined, // a fish's place in a school: { angle, radius }
    laid: undefined, // an egg: when it was laid
    stage: undefined, // an egg: 0 whole, 1 cracked, 2 hatched
    grown: undefined, // a bud or a seed has grown
    crumb: undefined, // a crumb it dropped, for a bird
    hit: undefined, // a ball has hit its goal
    passed: undefined, // a traffic light a car has passed
    waits: undefined, // a lamb waiting for the others
    seen: undefined, // a footprint the detective has seen
    sniffed: undefined, // a flower the skunk has sniffed
    onNose: undefined, // a ball on a seal's nose
    riding: undefined, // a rider on a horse
    spinning: undefined, // a cake on the cook's turntable
    safe: undefined, // a cat the firefighter has saved
    snow: undefined, // a snowflake, not a raindrop
  };
}

function popSmall(x, y, i, vx, vy, life, size) {
  const small = makeSmall(i, x, y, vx, vy, life, size);
  // Made by one that's already leaving.
  if (small.batch < newestBatch - OLD_BATCHES) {
    small.leaveAt = small.born + LEAVE;
  }
  smalls.push(small);
  while (smalls.length > MAX_SMALL_EMOJI) {
    smalls.shift().gone = true;
  }
  return small;
}
// One sparkle, puff or drop, drawn as the small emoji nearest its color (see bitEmoji).
function dot(x, y, vx, vy, life, radius, color) {
  bits.push({ x, y, vx, vy, life, age: 0, radius, color });
}
function sparkle(x, y, color, count) {
  count = Math.ceil(count / 2); // half as many as asked for, to save drawing
  for (let k = 0; k < count; k++) {
    const angle = rand(0, TAU);
    const speed = shortSide * rand(0.3, 0.8);
    dot(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, rand(0.4, 0.8), shortSide * rand(0.006, 0.012), color);
  }
  if (bits.length > MAX_BITS) {
    bits.splice(0, bits.length - MAX_BITS);
  }
}
// A sparkle, a puff or a drop is drawn as a small emoji: the colored
// circle nearest its color, or ✨ for white and pale colors. A bit can
// also be given an emoji of its own in place of a color, from BIT, for
// what it really is: a wave behind a boat, dust behind a car.
const BIT = {
  wave: "🌊",
  drop: "💧",
  dust: "💨",
  snow: "❄️",
  sweat: "💦",
  cloud: "☁️",
  fire: "🔥",
  track: "🛤️",
};
const CIRCLES = {
  red: "\uD83D\uDD34",
  orange: "\uD83D\uDFE0",
  yellow: "\uD83D\uDFE1",
  green: "\uD83D\uDFE2",
  blue: "\uD83D\uDD35",
  purple: "\uD83D\uDFE3",
  brown: "\uD83D\uDFE4",
  black: "\u26AB",
}; // 🔴 🟠 🟡 🟢 🔵 🟣 🟤 ⚫
const bitEmojiMemo = {};
function bitEmoji(color) {
  // [index in ALL, size compared with the dot]; index -1 if none can be drawn
  if (bitEmojiMemo[color]) {
    return bitEmojiMemo[color];
  }
  if (color && color[0] !== "#") {
    // an emoji of its own
    return (bitEmojiMemo[color] = [emojiIndex(color), 3]);
  }
  const match = /^#([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(color || "");
  let glyph = "\u2728";
  let hex;
  if (match) {
    if (match[1].length === 3) {
      hex = match[1].replace(/./g, "$&$&");
    } else {
      hex = match[1];
    }
    const red = parseInt(hex.slice(0, 2), 16);
    const green = parseInt(hex.slice(2, 4), 16);
    const blue = parseInt(hex.slice(4, 6), 16);
    const low = Math.min(red, green, blue);
    const high = Math.max(red, green, blue);
    const span = high - low;
    if (span < 40 || low >= 160) {
      // grey, white or pale
      glyph = high < 110 ? CIRCLES.black : "\u2728";
    } else {
      let hue;
      if (high === red) {
        hue = (green - blue) / span;
      } else if (high === green) {
        hue = 2 + (blue - red) / span;
      } else {
        hue = 4 + (red - green) / span;
      }
      hue *= 60;
      if (hue < 0) {
        hue += 360;
      }
      if (hue < 15 || hue >= 330) {
        glyph = CIRCLES.red;
      } else if (hue < 42) {
        if (high < 215) {
          glyph = CIRCLES.brown;
        } else {
          glyph = CIRCLES.orange;
        }
      } else if (hue < 70) {
        if (high < 170) {
          glyph = CIRCLES.brown;
        } else {
          glyph = CIRCLES.yellow;
        }
      } else if (hue < 165) {
        glyph = CIRCLES.green;
      } else if (hue < 250) {
        glyph = CIRCLES.blue;
      } else {
        glyph = CIRCLES.purple;
      }
    }
  }
  let i = emojiIndex(glyph);
  if (i < 0 && glyph !== "\u2728") {
    glyph = "\u2728";
    i = emojiIndex(glyph);
  }
  return (bitEmojiMemo[color] = [i, glyph === "\u2728" ? 2.8 : 2.2]);
}

// Only the newest batches stay, so the screen is easy to follow.
// One that's being played with joins the newest batch, along with what it
// carries and brought, so it stays.
function renew(emoji) {
  emoji.batch = newestBatch;
  smalls.forEach((small) => {
    if ((small.heldBy === emoji || small.owner === emoji || small.tagOf === emoji) && !small.leaveAt) {
      small.batch = newestBatch;
    }
  });
}
function clearOld() {
  const now = clock();
  // Not one a finger is holding.
  bigs.forEach((emoji) => {
    if (emoji.grab) {
      renew(emoji);
    }
  });
  bigs.forEach((emoji) => {
    if (emoji.batch < newestBatch - OLD_BATCHES && !emoji.end) {
      emoji.end = now;
    }
  });
  smalls.forEach((small) => {
    if (small.batch < newestBatch - OLD_BATCHES && !small.leaveAt) {
      small.leaveAt = now + LEAVE;
    }
  });
}

// ---- A tap ----
let taps = 0;
let showTurn = 0;
function tapAt(x, y, idle) {
  newestBatch++;
  clearOld();
  const i = Math.random() < ACT_SHARE ? nextActor() : next();
  const family = ALL[i].family;
  const group = groupOf(i);
  const big = popBig(x, y, i, idle);
  const count = randInt(FRIENDS[0], FRIENDS[1]);
  const startAngle = rand(0, TAU);
  for (let k = 0; k < count; k++) {
    const index = draw(family, false);
    if (index < 0) {
      break;
    }
    const angle = startAngle + (k / count) * TAU + rand(-0.3, 0.3);
    const speed = shortSide * rand(0.7, 1.1);
    popSmall(x, y, index, Math.cos(angle) * speed, Math.sin(angle) * speed, rand(2.2, 3));
  }
  sparkle(x, y, group.dot, 12);
  const loud = idle ? IDLE_LEVEL : 1;
  const step = stepAt(y);
  const pan = panAt(x);
  function hear() {
    sound(voiceOf(big), step + big.pitch, loud, pan, 0);
    for (let k = 0; k < 3; k++) {
      sound("twinkle", randInt(3, 9), FRIEND_LEVEL * loud, pan, 0.06 + k * 0.05, true);
    }
  }
  if (!idle && audioContext && !audioOn()) {
    waiting = { go: hear, at: performance.now() };
    wakeAudio();
  } else {
    hear();
  }
  if (!idle) {
    taps++;
    if (taps % SHOW_EVERY === 0) {
      SHOWS[showTurn++ % SHOWS.length](x, y);
    }
  }
}

// ---- Parades, showers and rings: many at once from one family ----
function familyRun(count) {
  let family = pickFamily();
  for (let tries = 0; tries < 4 && FAMILIES[family].items.length < 6; tries++) {
    family = pickFamily();
  }
  const out = [];
  for (let k = 0; k < count; k++) {
    const index = draw(family, false);
    out.push(index >= 0 ? index : next());
  }
  return out;
}
const SHOWS = [
  function parade() {
    // a line of one family marching across
    const list = familyRun(randInt(5, 7));
    const direction = Math.random() < 0.5 ? 1 : -1;
    const y = rand(0.3, 0.7) * H;
    const gap = shortSide * 0.2;
    const speed = shortSide * 0.32;
    list.forEach((j, k) => {
      const startX = direction > 0 ? -gap * (k + 1) : W + gap * (k + 1);
      const small = popSmall(startX, y, j, direction * speed, 0, 60, shortSide * 0.19);
      small.drag = 0;
      small.spin = 0;
      small.rotation = 0;
      small.show = { kind: "parade", position: k, y };
    });
    for (let k = 0; k < 6; k++) {
      sound(groupOf(list[0]).voice, [0, 2, 4, 5, 7, 9][k], 0.5, -direction * 0.5, k * 0.16, true);
    }
  },
  function shower() {
    // a family rains down from the top
    const list = familyRun(randInt(8, 11));
    list.forEach((j, k) => {
      const small = popSmall(
        rand(0.05, 0.95) * W,
        -shortSide * 0.15 - k * shortSide * 0.11,
        j,
        0,
        shortSide * rand(0.25, 0.45),
        9,
        shortSide * rand(0.13, 0.18)
      );
      small.drag = 0;
      small.show = { kind: "shower" };
    });
    for (let k = 0; k < 8; k++) {
      sound("twinkle", 9 - k, 0.5, rand(-0.6, 0.6), k * 0.09, true);
    }
  },
  function ring(x, y) {
    // a family whirls out in a ring from the tap
    const list = familyRun(8);
    const cx = clamp(x, shortSide * 0.3, W - shortSide * 0.3);
    const cy = clamp(y, shortSide * 0.3, H - shortSide * 0.3);
    list.forEach((j, k) => {
      const small = popSmall(cx, cy, j, 0, 0, 4.5, shortSide * 0.16);
      small.drag = 0;
      small.show = { kind: "ring", angle: (k / list.length) * TAU, cx, cy };
    });
    for (let k = 0; k < 5; k++) {
      sound(groupOf(list[0]).voice, [9, 7, 4, 2, 0][k], 0.45, 0, k * 0.12, true);
    }
  },
];
