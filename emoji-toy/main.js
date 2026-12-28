// emoji-toy: Playing with what's there, moving and drawing everything, the main loop and the input.
// This file starts it all, so it loads last.
//
// Contents, in order: Playing with what's there; Looking at a newcomer; Bumping into each other;
// Carried by a finger, and thrown; Blown up like a balloon; Twins merge; Resting hands; Moving;
// Drawing; The main loop; Input.
"use strict";

// ==================================================================
//  PLAYING WITH WHAT'S THERE
//  A tap on an emoji already on the screen plays with it, instead of
//  popping a new one. A tap on empty space still pops a new one.
// ==================================================================
function seenAt(emoji) {
  // where emoji is drawn, which can be off its x and y while it hops or leans
  let x = emoji.x;
  let y = emoji.y;
  if (emoji.act) {
    x += emoji.dx || 0;
    y += (1 - (emoji.scaleY ?? 1)) * emoji.size * 0.45 - (emoji.lift || 0);
  }
  if (emoji.adjective) {
    x += emoji.adjectiveX;
    y += emoji.adjectiveY;
  }
  return { x, y };
}
function reachOf(emoji) {
  // how far from its middle a finger still touches it
  return (
    emoji.size *
    0.42 *
    (MOVES[emoji.move] ? Math.abs(emoji.moveSize) : 1) *
    (emoji.adjective ? emoji.adjectiveScale : 1) *
    (emoji.puff || 1)
  );
}
function bigAt(x, y) {
  // the emoji on top at this spot, if any, in the order they're drawn
  const order = bigs
    .filter((other) => {
      return other.under;
    })
    .concat(
      bigs.filter((other) => {
        return !other.under && !other.top;
      }),
      bigs.filter((other) => {
        return other.top;
      })
    );
  for (let k = order.length - 1; k >= 0; k--) {
    const emoji = order[k];
    const seen = seenAt(emoji);
    if (!emoji.end && Math.hypot(seen.x - x, seen.y - y) < reachOf(emoji)) {
      return emoji;
    }
  }
  return null;
}
// A tap on it: it wobbles, hops, says its sound and gets on with what
// it's doing. Playing with it keeps it about a little longer. Food takes a
// bite instead of wobbling (see takeBite()).
function play(emoji) {
  const t = clock();
  const step = stepAt(emoji.y) + (emoji.pitch || 0);
  const pan = panAt(emoji.x);
  const food = EDIBLE.has(emoji.index);
  emoji.hopAt = t;
  emoji.loud = 1;
  emoji.life = Math.max(emoji.life, t - emoji.born + 3);
  renew(emoji);
  if (food) {
    takeBite(emoji);
  } else {
    emoji.pokeAt = t;
  }
  if (emoji.act && emoji.act.tapped) {
    emoji.act.tapped(emoji); // a ball bounces off
  }
  // done saying hello sooner
  if (emoji.act && emoji.mode === "hello") {
    emoji.modeAt -= 0.5;
  }
  function hear() {
    if (food) {
      sound(biteVoice(emoji), step, BITE_LOUD * 2, pan, 0);
      return;
    }
    sound(voiceOf(emoji), step, 1, pan, 0);
    sound("twinkle", randInt(4, 9), FRIEND_LEVEL, pan, 0.06, true);
  }
  if (audioContext && !audioOn()) {
    waiting = { go: hear, at: performance.now() };
    wakeAudio();
  } else {
    hear();
  }
}
function voiceOf(emoji) {
  // its own voice, as an instrument has, or its act's, or its group's
  return emoji.voice || (emoji.act ? emoji.act.voice : emoji.group.voice);
}
function curious(emoji) {
  // animals and people come to a resting hand; plants, flowers and things keep away
  const family = FAMILIES[ALL[emoji.index].family];
  const first = ALL[family.items[0]].glyph;
  return (
    family.group === "people-body" ||
    (family.group === "animals-nature" && first !== "\uD83D\uDC90" && first !== "\uD83C\uDF31")
  ); // not 💐 or 🌱
}

// ---- Asleep ----
// Sleepy and sleeping emoji stay where they are. They breathe and nod in place, but don't wander off,
// get knocked along or get up to look. A child can still pick one up, carry it and throw it.
const SLEEPERS = new Set(["😴", "😪", "🥱", "🛌", "💤"].flatMap((glyph) => versionsOf[bare(glyph)] || []));
function asleep(emoji) {
  return !!emoji.asleep || emoji.adjective === ADJECTIVES.sleepy;
}

// ---- Looking at a newcomer ----
// When an emoji pops, the others of its group turn to see it and give
// a little hop, the nearest first.
function lookAt(emoji, t) {
  bigs.forEach((other) => {
    if (other.end || other.group !== emoji.group || other.grab || asleep(other)) {
      return;
    }
    const dx = emoji.x - other.x;
    const distance = Math.hypot(dx, emoji.y - other.y);
    other.hopAt = t + 0.1 + (distance / shortSide) * 0.15;
    other.lookAt = other.hopAt;
    other.lookDir = dx > 0 ? 1 : -1;
    if (other.act && Math.abs(dx) > shortSide * 0.02) {
      other.face = other.lookDir;
    }
  });
}

// ---- Bumping into each other ----
// Moving emoji also moves the points its move or act goes by, so it carries
// on from its new place instead of springing back.
const ANCHORS = [
  ["x0", "y0"],
  ["x1", "y1"],
  ["cx", "cy"],
  ["peekX", "peekY"],
  ["hideX", "hideY"],
];
function shove(emoji, dx, dy) {
  emoji.x += dx;
  emoji.y += dy;
  ANCHORS.forEach((anchor) => {
    if (emoji[anchor[0]] !== undefined) {
      emoji[anchor[0]] += dx;
      emoji[anchor[1]] += dy;
    }
  });
  if (emoji.move === "hop") {
    emoji.ground += dy;
  }
  if (emoji.held) {
    emoji.held.x += dx;
    emoji.held.y += dy;
  }
}
function track(emoji, dt) {
  // how fast it's going, smoothed, from where it was last frame
  if (emoji.lastX !== undefined && dt > 0) {
    const blend = Math.min(1, dt * 12);
    const top = shortSide * 4;
    emoji.smoothedVx += (clamp((emoji.x - emoji.lastX) / dt, -top, top) - emoji.smoothedVx) * blend;
    emoji.smoothedVy += (clamp((emoji.y - emoji.lastY) / dt, -top, top) - emoji.smoothedVy) * blend;
  } else {
    emoji.smoothedVy = 0;
    emoji.smoothedVx = 0;
  }
  emoji.lastX = emoji.x;
  emoji.lastY = emoji.y;
}
// Knocked along by a bump (or a throw), slowing down, off the edges.
function glide(emoji, dt, size) {
  const motion = emoji.glide;
  const radius = size * 0.45;
  const decay = Math.exp(-2.2 * dt);
  let hit = false;
  shove(emoji, motion.vx * dt, motion.vy * dt);
  emoji.whirl = (emoji.whirl || 0) + motion.spin * dt;
  if ((emoji.x < radius && motion.vx < 0) || (emoji.x > W - radius && motion.vx > 0)) {
    motion.vx = -motion.vx * 0.6;
    hit = true;
  }
  if ((emoji.y < radius && motion.vy < 0) || (emoji.y > H - radius && motion.vy > 0)) {
    motion.vy = -motion.vy * 0.6;
    hit = true;
  }
  const shoveDx = clamp(emoji.x, radius, W - radius) - emoji.x;
  const shoveDy = clamp(emoji.y, radius, H - radius) - emoji.y;
  shove(emoji, shoveDx, shoveDy);
  if (hit && Math.hypot(motion.vx, motion.vy) > shortSide * 0.3) {
    emoji.pokeAt = clock();
    sound(voiceOf(emoji), stepAt(emoji.y) + (emoji.pitch || 0), 0.3 * emoji.loud, panAt(emoji.x), 0, true);
  }
  motion.vx *= decay;
  motion.vy *= decay;
  motion.spin *= decay;
  if (Math.hypot(motion.vx, motion.vy) < shortSide * 0.04) {
    emoji.glide = null;
  }
}
function bump(emoji, other, normalX, normalY, closing, t) {
  // emoji and other meet, going (normalX, normalY) from emoji to other
  const massOfFirst = emoji.size * emoji.size;
  const massOfSecond = other.size * other.size;
  const impulse = Math.min(closing, shortSide * 2) * 1.5;
  [
    [emoji, -massOfSecond / (massOfFirst + massOfSecond)],
    [other, massOfFirst / (massOfFirst + massOfSecond)],
  ].forEach((pair) => {
    const body = pair[0];
    const motion = body.glide || { vx: 0, vy: 0, spin: 0 };
    body.pokeAt = t;
    body.bumpAt = t;
    // a finger holds it still, and a sleeper stays put unless it was thrown
    if (body.grab || (asleep(body) && !body.glide)) {
      return;
    }
    motion.vx += normalX * impulse * pair[1];
    motion.vy += normalY * impulse * pair[1];
    motion.spin += pair[1] * rand(2, 5) * (Math.random() < 0.5 ? -1 : 1);
    const distance = Math.hypot(motion.vx, motion.vy);
    if (distance > shortSide * 2) {
      motion.vx *= (shortSide * 2) / distance;
      motion.vy *= (shortSide * 2) / distance;
    }
    body.glide = motion;
  });
  sound(voiceOf(emoji), stepAt(emoji.y) + (emoji.pitch || 0), 0.4 * emoji.loud, panAt(emoji.x), 0, true);
  sound(voiceOf(other), stepAt(other.y) + (other.pitch || 0), 0.4 * other.loud, panAt(other.x), 0.07, true);
  drift("\uD83D\uDCAB", (emoji.x + other.x) / 2, (emoji.y + other.y) / 2, 0, -shortSide * 0.12, 0.6, 0.05); // 💫
}
// ---- Carried by a finger, and thrown ----
// A finger that lands on an emoji holds it. Its own move or act waits
// while it's carried, and goes on from wherever it's let go. Let go
// while moving, it flies off and slows down.
function grab(hand, emoji) {
  const seen = seenAt(emoji);
  hand.grab = emoji;
  hand.offsetX = seen.x - hand.x;
  hand.offsetY = seen.y - hand.y;
  hand.trail = [{ x: hand.x, y: hand.y, at: hand.since }];
  hand.scaleX = hand.x;
  hand.scaleY = hand.y;
  hand.stillAt = hand.since;
  hand.blowing = false;
  emoji.grab = hand;
  emoji.glide = null;
}
function carry(emoji, t, dt) {
  // instead of its own move, while a finger holds it
  const grip = emoji.grab;
  emoji.born += dt; // its clocks wait, so it doesn't age while it's held
  if (emoji.act) {
    emoji.modeAt += dt;
    emoji.rotation = 0;
    emoji.dx = 0;
    emoji.lift = 0;
    emoji.scaleY = 1;
    emoji.scaleX = 1;
    emoji.top = false;
    emoji.under = false;
  }
  if (emoji.held) {
    emoji.held.at += dt;
  }
  const blend = Math.min(1, dt * 25);
  const shoveDx = (grip.x + grip.offsetX - emoji.x) * blend;
  const shoveDy = (grip.y + grip.offsetY - emoji.y) * blend;
  shove(emoji, shoveDx, shoveDy);
  emoji.whirl = (emoji.whirl || 0) * Math.exp(-dt * 6);
  // Held still, it starts to blow up like a balloon. Moving the finger stops it.
  if (Math.hypot(grip.x - grip.scaleX, grip.y - grip.scaleY) > shortSide * 0.04) {
    grip.scaleX = grip.x;
    grip.scaleY = grip.y;
    grip.stillAt = t * 1000;
    grip.blowing = false;
  } else if (t * 1000 - grip.stillAt > BLOW_MS) {
    grip.blowing = true;
  }
  if (grip.blowing) {
    inflate(emoji, t, dt);
  }
}

// ---- Blown up like a balloon ----
function inflate(emoji, t, dt) {
  emoji.puff = Math.min(BLOW_MAX, (emoji.puff || 1) + dt * 0.75);
  const blown = (emoji.puff - 1) / (BLOW_MAX - 1);
  const notch = Math.floor(blown * 10);
  // higher and higher
  if (notch !== emoji.puffCount) {
    emoji.puffCount = notch;
    sound("twinkle", notch, 0.3, panAt(emoji.x), 0, true);
  }
  emoji.whirl = 0.12 * blown * blown * Math.sin(t * 40); // trembles as it gets near
  if (emoji.puff >= BLOW_MAX) {
    blowUp(emoji, t);
  }
}
function blowUp(emoji, t) {
  // too big: it pops in a burst of its family
  const family = ALL[emoji.index].family;
  const seen = seenAt(emoji);
  const pan = panAt(seen.x);
  const count = 10;
  for (let k = 0; k < count; k++) {
    const index = draw(family, false);
    if (index < 0) {
      break;
    }
    const angle = (k / count) * TAU + rand(-0.2, 0.2);
    const speed = shortSide * rand(1.1, 1.6);
    popSmall(seen.x, seen.y, index, Math.cos(angle) * speed, Math.sin(angle) * speed, rand(2, 2.8));
  }
  sparkle(seen.x, seen.y, emoji.group.dot, 24);
  drift("\uD83D\uDCA5", seen.x, seen.y, 0, 0, 0.5, 0.2, 0, 0.5); // 💥
  sound("pop", 0, 1, pan, 0);
  sound(voiceOf(emoji), stepAt(seen.y) + (emoji.pitch || 0), 0.8, pan, 0.05, true);
  for (let q = 0; q < 4; q++) {
    sound("twinkle", randInt(4, 9), FRIEND_LEVEL, pan, 0.1 + q * 0.05, true);
  }
  if (emoji.adjective && emoji.adjective.leave) {
    emoji.adjective.leave(emoji, t);
  }
  emoji.end = t;
  emoji.popAt = t;
  if (emoji.grab) {
    emoji.grab.grab = null;
    emoji.grab = null;
  }
}
function deflate(emoji, dt) {
  // let go too soon: it goes back down with a pfft
  if (emoji.puff > 1.25 && !emoji.pfft) {
    emoji.pfft = true;
    // 💨
    drift("\uD83D\uDCA8", emoji.x + emoji.size * 0.4, emoji.y + emoji.size * 0.2, shortSide * 0.3, 0, 0.6, 0.06);
    sound(voiceOf(emoji), 0, 0.3 * emoji.loud, panAt(emoji.x), 0, true);
  }
  emoji.puff = 1 + (emoji.puff - 1) * Math.exp(-dt * 4);
  if (emoji.puff < 1.01) {
    emoji.puff = 1;
    emoji.pfft = false;
  }
}
function release(hand, fling) {
  const grabbed = hand.grab;
  const now = performance.now();
  let vx = 0;
  let vy = 0;
  hand.grab = null;
  if (!grabbed || grabbed.grab !== hand) {
    return;
  }
  grabbed.grab = null;
  const recent = hand.trail.filter((point) => {
    return now - point.at <= 120;
  }); // how the finger moved just now
  if (recent.length > 1 && now - recent[recent.length - 1].at < 80) {
    const gap = Math.max(16, now - recent[0].at) / 1000;
    vx = (hand.x - recent[0].x) / gap;
    vy = (hand.y - recent[0].y) / gap;
  }
  const distance = Math.hypot(vx, vy);
  const top = shortSide * 3.5;
  if (!EDIBLE.has(grabbed.index)) {
    grabbed.pokeAt = clock(); // food took a bite instead
  }
  // put down
  if (!fling || distance < shortSide * 0.6) {
    return;
  }
  if (distance > top) {
    vx *= top / distance;
    vy *= top / distance;
  }
  grabbed.glide = { vx, vy, spin: clamp(vx / shortSide, -3, 3) * 3 };
  grabbed.thrown = clock();
  sound(voiceOf(grabbed), stepAt(grabbed.y) + (grabbed.pitch || 0) + 2, 0.5 * grabbed.loud, panAt(grabbed.x), 0, true);
  sound("twinkle", 9, FRIEND_LEVEL, panAt(grabbed.x), 0.05, true);
}

// ---- Twins merge ----
// Carried or thrown into another of its family, an emoji takes it in
// and grows, with a sparkle.
function byKid(emoji, t) {
  return !!emoji.grab || (!!emoji.glide && t - (emoji.thrown ?? -9) < 3);
}
function merge(keeper, joiner, t) {
  const keeperSeen = seenAt(joiner);
  const joinerSeen = seenAt(keeper);
  const x = (keeperSeen.x + joinerSeen.x) / 2;
  const y = (keeperSeen.y + joinerSeen.y) / 2;
  const pan = panAt(x);
  if (joiner.adjective && joiner.adjective.leave) {
    joiner.adjective.leave(joiner, t);
  }
  if (joiner.grab) {
    joiner.grab.grab = null;
    joiner.grab = null;
  }
  joiner.end = t;
  joiner.merge = keeper;
  keeper.growFrom = keeper.size;
  keeper.growAt = t;
  // as big as the two together
  keeper.size = Math.min(shortSide * BIG * 2, Math.sqrt(keeper.size * keeper.size + joiner.size * joiner.size));
  keeper.life = Math.max(keeper.life, t - keeper.born + 4);
  keeper.bumpAt = t;
  keeper.pokeAt = t;
  keeper.loud = 1;
  burst("\u2728", x, y, 8, 0.5, 0.05); // ✨
  sound(voiceOf(keeper), stepAt(y) + (keeper.pitch || 0), 0.8, pan, 0);
  for (let n = 0; n < 4; n++) {
    sound("twinkle", 4 + n * 2, FRIEND_LEVEL, pan, 0.08 + n * 0.07, true);
  }
}

function meant(emoji, other) {
  // emoji is going to other on purpose: to perch on it, play with it, hug it...
  for (const key in emoji) {
    if (emoji[key] === other) {
      return true;
    }
  }
  return false;
}
// Two big emoji that run into each other bump apart. Not those passing
// slowly, jumping over, or meant to be together (a bird on a head, a
// mouse hiding behind, a hug).
function bumps(t) {
  const list = bigs.filter((other) => {
    return !other.end && !other.under && !other.top && !other.onHand && !(other.lift > other.size * 0.2);
  });
  const seen = list.map(seenAt);
  for (let a = 0; a < list.length; a++) {
    for (let b = a + 1; b < list.length; b++) {
      const first = list[a];
      const second = list[b];
      const dx = seen[b].x - seen[a].x;
      const dy = seen[b].y - seen[a].y;
      const distance = Math.hypot(dx, dy) || 1;
      if (distance > (first.size + second.size) * 0.32) {
        continue;
      }
      const normalX = dx / distance;
      const normalY = dy / distance;
      // how fast they come together
      const closing =
        (first.smoothedVx - second.smoothedVx) * normalX + (first.smoothedVy - second.smoothedVy) * normalY;
      const kidHasFirst = byKid(first, t);
      const kidHasSecond = byKid(second, t);
      if (
        (kidHasFirst || kidHasSecond) &&
        closing > shortSide * 0.1 &&
        ALL[first.index].family === ALL[second.index].family
      ) {
        // a child put two of a family together
        if (kidHasFirst && (!kidHasSecond || first.size >= second.size)) {
          merge(first, second, t);
        } else {
          merge(second, first, t);
        }
        continue;
      }
      if (
        closing < shortSide * 0.3 ||
        t - (first.bumpAt ?? -9) < 0.5 ||
        t - (second.bumpAt ?? -9) < 0.5 ||
        meant(first, second) ||
        meant(second, first)
      ) {
        continue;
      }
      bump(first, second, normalX, normalY, closing, t);
    }
  }
}

// ---- Resting hands ----
// Where thing is from a resting hand: dx and dy from its middle, distance (never 0), and want, how far
// apart they'd be if thing (reach from its middle to its edge) just touched the hand.
function byHand(thing, hand, reach) {
  const dx = thing.x - hand.x;
  const dy = thing.y - hand.y;
  const distance = Math.hypot(dx, dy) || 1;
  return { dx, dy, distance, want: hand.radius + reach };
}
// How far to move thing out of the hand, as [x, y]: amount of the way to just touching it.
function outOfHand(near, amount) {
  const x = (near.dx / near.distance) * (near.want - near.distance) * amount;
  const y = (near.dy / near.distance) * (near.want - near.distance) * amount;
  return [x, y];
}

// ---- Moving ----
function updateBig(emoji, t, dt) {
  const size = emoji.size;
  const adjective = emoji.adjective;
  const frameDt = dt;
  if (adjective && !emoji.end) {
    if (emoji.held) {
      // its adjective has taken over: its own moves and acts wait
      emoji.born += dt;
      emoji.life -= dt;
      if (emoji.act) {
        emoji.modeAt += dt;
        emoji.rotation = 0;
        emoji.dx = 0;
        emoji.lift = 0;
        emoji.scaleY = 1;
        emoji.scaleX = 1;
        emoji.top = false;
        emoji.under = false;
      }
    } else if (adjective.speed) {
      // faster or slower, by moving its clocks along
      const slowdown = (1 - adjective.speed) * dt;
      emoji.born += slowdown;
      if (emoji.act) {
        emoji.modeAt += slowdown;
      }
      dt *= adjective.speed;
    }
  }
  const age = t - emoji.born;
  const restX = emoji.x;
  const restY = emoji.y;
  if (emoji.grab) {
    // a finger is carrying it
    if (!emoji.end) {
      carry(emoji, t, frameDt);
    }
  } else if (emoji.held) {
    if (!emoji.end && emoji.held.step(emoji, t - emoji.held.at, frameDt, t)) {
      letGo(emoji);
    }
  } else {
    switch (emoji.move) {
      case "float":
      case "spin":
      case "wave":
      case "swing":
        emoji.y -= shortSide * 0.09 * dt;
        emoji.x = emoji.x0 + Math.sin(age * 1.3 + emoji.phase) * shortSide * 0.04;
        if (emoji.move === "spin") {
          emoji.rotation += dt * 1.6 * emoji.direction;
        }
        if (emoji.move === "swing") {
          emoji.rotation = 0.35 * Math.sin(age * 2.6);
        }
        break;
      case "dance":
        emoji.y -= shortSide * 0.06 * dt;
        emoji.x = emoji.x0 + Math.sin(age * 2 + emoji.phase) * shortSide * 0.05;
        emoji.rotation = 0.2 * Math.sin(age * 4);
        break;
      case "hop": // little hops along the ground where it was tapped
        emoji.vy += shortSide * 4.5 * dt;
        emoji.x += emoji.vx * dt;
        emoji.y += emoji.vy * dt;
        if (emoji.y > emoji.ground) {
          emoji.y = emoji.ground;
          emoji.vy = -shortSide * rand(1.1, 1.5);
        }
        if (emoji.x < size * 0.5 || emoji.x > W - size * 0.5) {
          emoji.direction = -emoji.direction;
          emoji.vx = -emoji.vx;
          emoji.x = clamp(emoji.x, size * 0.5, W - size * 0.5);
        }
        emoji.rotation = 0.12 * emoji.direction * Math.sin(age * 9);
        break;
      case "bounce": {
        // drops to the floor and bounces
        emoji.vy += shortSide * 3 * dt;
        emoji.x += emoji.vx * dt;
        emoji.y += emoji.vy * dt;
        const floor = H - size * 0.45;
        if (emoji.y > floor) {
          emoji.y = floor;
          if (emoji.vy > shortSide * 0.25) {
            if (age < 3) {
              sound(emoji.group.voice, 1, 0.25, panAt(emoji.x), 0, true);
            }
            emoji.vy = -emoji.vy * 0.55;
          } else {
            emoji.vy = 0;
          }
          emoji.vx *= 0.8;
        }
        if (emoji.x < size * 0.5 || emoji.x > W - size * 0.5) {
          emoji.vx = -emoji.vx;
          emoji.x = clamp(emoji.x, size * 0.5, W - size * 0.5);
        }
        emoji.rotation += (emoji.vx / size) * dt;
        break;
      }
      case "zoom": // waits a moment, then speeds off to the side
        if (age > 0.7) {
          emoji.vx += emoji.direction * shortSide * 2.2 * dt;
          emoji.x += emoji.vx * dt;
        }
        emoji.y = emoji.y0 + Math.sin(age * 12) * shortSide * 0.004;
        break;
      case "pulse":
        emoji.y -= shortSide * 0.03 * dt;
        break;
      case "act":
        emoji.rotation = 0;
        emoji.dx = 0;
        emoji.lift = 0;
        emoji.scaleY = 1;
        emoji.scaleX = 1;
        emoji.top = false;
        emoji.under = false;
        emoji.asleep = false;
        emoji.act.step(emoji, Math.max(0, t - emoji.modeAt), dt, t);
        emoji.turn += (emoji.face - emoji.turn) * Math.min(1, dt * 20);
        emoji.x = insideX(emoji.x, size * 0.45);
        emoji.y = insideY(emoji.y, size * 0.45);
        break;
      default: {
        const move = MOVES[emoji.move];
        if (move) {
          emoji.moveSize = 1;
          emoji.moveScaleY = 1;
          emoji.moveScaleX = 1;
          move.step(emoji, age, dt, t, size);
        }
      }
    }
  }
  if (asleep(emoji) && !emoji.grab && !emoji.held) {
    // it sleeps where it is, and a bump from before it dozed off stops; only a throw carries it along
    emoji.x = restX;
    emoji.y = restY;
    if (emoji.glide && !byKid(emoji, t)) {
      emoji.glide = null;
    }
  }
  if (emoji.puff > 1 && !(emoji.grab && emoji.grab.blowing)) {
    deflate(emoji, frameDt);
  }
  if (emoji.glide && !emoji.grab) {
    glide(emoji, frameDt, size);
  } else if (emoji.whirl && !(emoji.grab && emoji.grab.blowing)) {
    emoji.whirl = Math.atan2(Math.sin(emoji.whirl), Math.cos(emoji.whirl)) * Math.exp(-frameDt * 6);
    if (Math.abs(emoji.whirl) < 0.01) {
      emoji.whirl = 0;
    }
  }
  // A resting hand nudges it aside. Animals and people come over first
  // for a sniff, and stay close.
  if (!emoji.onHand && !emoji.grab) {
    hands.forEach((hand) => {
      // a butterfly may sit on it
      const near = byHand(emoji, hand, size * 0.45);
      const { dx, dy, distance, want } = near;
      if (distance < want) {
        const [shoveDx, shoveDy] = outOfHand(near, Math.min(1, dt * 6));
        shove(emoji, shoveDx, shoveDy);
      } else if (distance < want + shortSide * 0.45 && curious(emoji) && !asleep(emoji) && !emoji.end) {
        const step = Math.min(distance - want, shortSide * 0.3 * dt);
        shove(emoji, (-dx / distance) * step, (-dy / distance) * step);
        if (emoji.act) {
          emoji.face = dx > 0 ? -1 : 1;
        }
        if (distance - want < shortSide * 0.03 && emoji.sniffed !== hand.id) {
          // there: a sniff and a hello
          emoji.sniffed = hand.id;
          emoji.pokeAt = t;
          sound(voiceOf(emoji), stepAt(emoji.y) + (emoji.pitch || 0), 0.35 * emoji.loud, panAt(emoji.x), 0, true);
          let puffGlyph;
          if (emoji.group === GROUPS["people-body"]) {
            puffGlyph = "\uD83D\uDC4B";
          } else {
            puffGlyph = "\uD83D\uDC95";
          }
          puff(emoji, puffGlyph, 1); // 👋 or 💕
        }
      }
    });
  }
  const gone = emoji.x < -size || emoji.x > W + size || emoji.y < -size || emoji.y > H + size;
  if (adjective && !emoji.end && !gone) {
    adjective.step(emoji, t - emoji.t0, frameDt, t);
  }
  if (!emoji.end && (age > emoji.life || gone)) {
    emoji.end = t;
    if (adjective && adjective.leave) {
      adjective.leave(emoji, t);
    }
    if (!gone) {
      if (MOVES[emoji.move]) {
        // nothing but emoji for these
        (MOVES[emoji.move].pop || twinkleOut)(emoji);
      } else {
        sparkle(emoji.x, emoji.y, emoji.group.dot, 14);
      }
      sound("pop", 0, 0.5, panAt(emoji.x), 0, true);
    }
  }
  return !(emoji.end && t - emoji.end > FADE_TIME);
}
function updateSmall(emoji, t, dt) {
  const age = t - emoji.born;
  const show = emoji.show;
  if (emoji.leaveAt && t > emoji.leaveAt) {
    return false;
  }
  if (emoji.step) {
    return emoji.step(emoji, t, dt);
  }
  if (show && show.kind === "parade") {
    emoji.x += emoji.vx * dt;
    emoji.y = show.y + Math.abs(Math.sin(t * 6 + show.position * 0.9)) * -shortSide * 0.05;
    emoji.rotation = 0.15 * Math.sin(t * 6 + show.position * 0.9);
    if (emoji.vx > 0) {
      return emoji.x < W + emoji.size;
    }
    return emoji.x > -emoji.size;
  }
  if (show && show.kind === "ring") {
    const radius = shortSide * (0.08 + 0.3 * spring(age * 0.6));
    const angle = show.angle + age * 1.4;
    emoji.x = show.cx + Math.cos(angle) * radius;
    emoji.y = show.cy + Math.sin(angle) * radius;
    emoji.rotation = Math.sin(angle * 2) * 0.2;
    return age < emoji.life;
  }
  if (show && show.kind === "shower") {
    emoji.y += emoji.vy * dt;
    emoji.x += Math.sin(t * 2 + emoji.born * 7) * shortSide * 0.03 * dt;
    emoji.rotation = 0.2 * Math.sin(t * 2 + emoji.born * 7);
    return emoji.y < H + emoji.size && age < emoji.life;
  }
  const sleeper = SLEEPERS.has(emoji.index); // a sleepy one soon settles where it is
  const decay = Math.exp(-emoji.drag * (sleeper ? 4 : 1) * dt);
  emoji.vx *= decay;
  emoji.vy *= decay;
  if (!sleeper) {
    emoji.vy -= shortSide * 0.05 * dt; // they drift up a little
  }
  emoji.x += emoji.vx * dt;
  emoji.y += emoji.vy * dt;
  emoji.rotation += emoji.spin * dt;
  hands.forEach((hand) => {
    const near = byHand(emoji, hand, emoji.size * 0.4);
    if (near.distance < near.want) {
      const [outX, outY] = outOfHand(near, 0.5);
      emoji.x += outX;
      emoji.y += outY;
    }
  });
  return age < emoji.life && emoji.left !== 0; // all eaten
}

// ---- Drawing ----
// The picture is made at the emoji's full size and scaled while it
// grows or shrinks, so a new picture isn't drawn every frame.
function drawEmoji(i, x, y, full, scale, rotation, alpha, scaleX, scaleY, skew) {
  const size = full * scale;
  if (alpha <= 0.01 || size < 2) {
    return;
  }
  const picture = sprite(i, full * DPR);
  const width = size * 1.25;
  ctx.globalAlpha = clamp(alpha, 0, 1);
  const cosine = Math.cos(rotation);
  const sine = Math.sin(rotation);
  scaleX = scaleX ?? 1;
  scaleY = scaleY ?? 1;
  ctx.setTransform(
    DPR * cosine * scaleX,
    DPR * sine * scaleX,
    DPR * (-sine * scaleY + (skew || 0) * cosine * scaleY),
    DPR * (cosine * scaleY + (skew || 0) * sine * scaleY),
    DPR * x,
    DPR * y
  );
  ctx.drawImage(picture, -width / 2, -width / 2, width, width);
}
function drawBig(emoji, t) {
  const age = t - emoji.born;
  let scale = spring(age);
  let alpha = 1;
  let scaleX = 1;
  let scaleY = 1;
  let skew = 0;
  if (emoji.end) {
    const fadeOut = clamp((t - emoji.end) / FADE_TIME, 0, 1);
    if (emoji.merge) {
      // shrinks into its twin
      scale *= 1 - fadeOut;
    } else {
      scale *= 1 + fadeOut * 0.4;
      alpha = 1 - fadeOut;
    }
  }
  if (emoji.growAt)
  // grows after taking in a twin
  {
    scale *= (emoji.growFrom + (emoji.size - emoji.growFrom) * ease((t - emoji.growAt) / 0.4)) / emoji.size;
  }
  if (emoji.move === "pulse") {
    scale *= 1 + 0.1 * Math.sin(age * 6);
  }
  if (emoji.move === "dance") {
    const bob = Math.abs(Math.sin(age * 4));
    scaleY = 1 - 0.08 * (1 - bob);
    scaleX = 1 + 0.06 * (1 - bob);
  }
  if (emoji.move === "wave") {
    skew = 0.18 * Math.sin(age * 3.2);
  }
  if (emoji.move === "zoom" && age > 0.7) {
    scaleX = 1 + Math.min(0.35, (Math.abs(emoji.vx) / shortSide) * 0.08);
  }
  if (emoji.move === "hop") {
    const squash = clamp(-emoji.vy / (shortSide * 1.5), -1, 1);
    scaleY = 1 + 0.08 * squash;
    scaleX = 1 - 0.05 * squash;
  }
  const move = MOVES[emoji.move];
  if (move) {
    scaleX = emoji.moveScaleX;
    scaleY = emoji.moveScaleY;
    scale *= emoji.moveSize;
  }
  let x = emoji.x;
  let y = emoji.y;
  let rotation = emoji.rotation;
  if (emoji.act) {
    // the emoji face left, so they're flipped to go right
    if (emoji.head) {
      scaleX = emoji.scaleX;
    } else {
      scaleX = (emoji.turn > 0 ? -1 : 1) * emoji.flip * Math.max(0.4, Math.abs(emoji.turn)) * emoji.scaleX;
    }
    scaleY = emoji.scaleY;
    x += emoji.dx;
    y += (1 - scaleY) * emoji.size * 0.45 - emoji.lift;
  }
  // Whatever the others do to it: a wobble, a bump of the ground, a splash.
  scale *= wobble(emoji, t);
  if (emoji.left !== undefined) {
    // food with bites out of it is smaller, sitting where it was
    scale *= emoji.left;
    y += (1 - emoji.left) * emoji.size * 0.45;
  }
  const hopTime = t - emoji.hopAt; // a little hop when it's played with
  if (hopTime > 0 && hopTime < 0.4) {
    y -= Math.sin((hopTime / 0.4) * Math.PI) * emoji.size * 0.18;
  }
  const joltTime = t - emoji.joltAt;
  const wetTime = t - emoji.wetAt;
  if (joltTime > 0 && joltTime < 0.3) {
    y -= Math.sin((joltTime / 0.3) * Math.PI) * shortSide * 0.03;
  }
  if (wetTime > 0.2 && wetTime < 1) {
    rotation += 0.3 * Math.sin(wetTime * 45) * (1 - wetTime);
    if (Math.random() < 0.4) {
      sparkle(x, y, BIT.drop, 1);
    }
  }
  if (emoji.adjective) {
    x += emoji.adjectiveX;
    y += emoji.adjectiveY;
    rotation += emoji.adjectiveRotation;
    scale *= emoji.adjectiveScale;
    alpha *= emoji.adjectiveAlpha;
  }
  if (emoji.merge) {
    const into = seenAt(emoji.merge);
    const mergeProgress = ease((t - emoji.end) / FADE_TIME);
    x += (into.x - x) * mergeProgress;
    y += (into.y - y) * mergeProgress;
  }
  rotation += emoji.whirl || 0; // spun by a bump or a throw
  const lookTime = t - emoji.lookAt; // leaning toward a newcomer
  if (lookTime > 0 && lookTime < 0.8) {
    rotation += emoji.lookDir * 0.25 * Math.sin((lookTime / 0.8) * Math.PI);
  }
  scale *= emoji.puff || 1; // blown up
  drawEmoji(emoji.index, x, y, emoji.size, scale, rotation, alpha, scaleX, scaleY, skew);
  if (move && move.draw) {
    move.draw(emoji, x, y, scale, alpha);
  }
}
function wobble(emoji, t) {
  const pokeTime = t - emoji.pokeAt;
  if (pokeTime >= 0 && pokeTime < 1.2) {
    return 1 + 0.3 * Math.exp(-pokeTime * 4) * Math.cos(pokeTime * 18);
  }
  return 1;
}
function drawSmall(emoji, t) {
  const age = t - emoji.born;
  const scale = spring(age * 1.4) * wobble(emoji, t) * (emoji.left === undefined ? 1 : emoji.left);
  let alpha = 1;
  if (!emoji.show || emoji.show.kind === "ring") {
    alpha = clamp((emoji.life - age) / 0.6, 0, 1);
  }
  if (emoji.leaveAt) {
    alpha *= clamp((emoji.leaveAt - t) / LEAVE, 0, 1);
  }
  drawEmoji(
    emoji.index,
    emoji.x,
    emoji.y - (emoji.lift || 0),
    emoji.size,
    scale,
    emoji.rotation,
    alpha,
    emoji.scaleX,
    emoji.scaleY
  );
}

// ==================================================================
//  MAIN LOOP
// ==================================================================
let running = false;
let last = 0;
let idleAt = 0;
let nextIdle = 0;
let hands = [];
// Get a few emoji ready ahead, a little each frame, so a tap never waits.
let ahead = 0;
function prepare(ms) {
  const until = performance.now() + ms;
  while (performance.now() < until && ahead < ALL.length) {
    drawable(ahead++);
  }
}
function keep(list, stays) {
  list.slice().forEach((small) => {
    maker = small;
    if (small.gone || stays(small)) {
      return;
    }
    small.gone = true;
    const position = list.indexOf(small);
    if (position >= 0) {
      list.splice(position, 1);
    }
  });
  maker = null;
}
function frame(ms) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (ms - last) / 1000));
  last = ms;
  const nowMs = performance.now();
  const t = nowMs / 1000;
  hands = [];
  touches.forEach((touch, id) => {
    touch.resting = !touch.grab && nowMs - touch.since > REST_MS; // not a finger holding an emoji
    if (touch.resting) {
      hands.push({ x: touch.x, y: touch.y, radius: shortSide * HAND_RADIUS, id: `${id}:${touch.since}` });
    }
  });

  // With no taps, emoji pop by themselves for as long as the page is
  // open, silently before the start. A resting hand doesn't count as a tap.
  if (nowMs > idleAt && t > nextIdle) {
    tapAt(rand(0.15, 0.85) * W, rand(0.25, 0.8) * H, true);
    nextIdle = t + rand(IDLE_GAP[0], IDLE_GAP[1]);
  }

  // They can add to these lists as they go, so the lists are kept as they are.
  keep(bigs, (emoji) => {
    return updateBig(emoji, t, dt);
  });
  bigs.forEach((other) => {
    track(other, dt);
  });
  bumps(t);
  keep(smalls, (small) => {
    return updateSmall(small, t, dt);
  });
  bits = bits.filter((bit) => {
    bit.age += dt;
    bit.x += bit.vx * dt;
    bit.y += bit.vy * dt;
    bit.vx *= 1 - 2 * dt;
    bit.vy *= 1 - 2 * dt;
    return bit.age < bit.life;
  });
  if (bits.length > MAX_BITS) {
    bits.splice(0, bits.length - MAX_BITS);
  }
  prepare(3);

  // The background eases toward the color of the latest emoji's group.
  for (let k = 0; k < 3; k++) {
    background[k] += (backgroundTarget[k] - background[k]) * Math.min(1, dt * 1.5);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = `rgb(${Math.round(background[0])},${Math.round(background[1])},${Math.round(background[2])})`;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  bits.forEach((bit) => {
    const look = bitEmoji(bit.color);
    if (look[0] >= 0) {
      drawEmoji(look[0], bit.x, bit.y, bit.radius * look[1], 1, 0, 1 - bit.age / bit.life);
    }
  });
  smalls.forEach((small) => {
    if (!small.heldBy) {
      drawSmall(small, t);
    }
  });
  bigs.forEach((other) => {
    if (other.under) {
      drawBig(other, t);
    }
  }); // hiding behind the others
  bigs.forEach((other) => {
    if (!other.under && !other.top) {
      drawBig(other, t);
    }
  });
  bigs.forEach((other) => {
    if (other.top) {
      drawBig(other, t);
    }
  }); // sitting on top of another
  smalls.forEach((small) => {
    if (small.heldBy) {
      drawSmall(small, t);
    }
  }); // in front of whoever carries it
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
}

// ---- Input ----
const touches = new Map(); // fingers and palms now on the screen
function down(event) {
  event.preventDefault();
  const nowMs = performance.now();
  const x = event.clientX;
  const y = event.clientY;
  let same = false;
  // A hand lands as several touches at once, and shifts as it rests.
  // Those near one that's still down are part of it, not new taps.
  touches.forEach((touch) => {
    const distance = Math.hypot(touch.x - x, touch.y - y);
    const landing = nowMs - touch.since < LAND_MS;
    if (distance < shortSide * (landing ? 0.3 : 0.12)) {
      same = true;
      // a whole hand landing, not a finger picking one up
      if (landing && touch.grab) {
        release(touch, false);
      }
    }
  });
  const touch = { x, y, since: nowMs, resting: false };
  touches.set(event.pointerId, touch);
  if (same) {
    return;
  }
  idleAt = nowMs + IDLE_MS;
  if (!running) {
    // starts on touching, so a hand that stays down can start it too
    running = true;
    document.getElementById("overlay").className = "hidden";
    initAudio();
  }
  // A tap on an emoji plays with it and picks it up; a tap on small food takes a bite, and on a small
  // ball bounces it. Anywhere else pops a new one.
  const emoji = bigAt(x, y);
  const small = emoji ? null : smallAt(x, y);
  if (emoji) {
    play(emoji);
    grab(touch, emoji);
  } else if (small && EDIBLE.has(small.index)) {
    small.batch = newestBatch; // it stays, as a big one does (see renew())
    takeBite(small);
    small.life = Math.max(small.life, performance.now() / 1000 - small.born + 2);
    sound(biteVoice(small), stepAt(small.y), BITE_LOUD * 2, panAt(small.x), 0);
  } else if (small) {
    small.batch = newestBatch;
    bounceAway(small);
    sound("boing", stepAt(small.y), 0.6, panAt(small.x), 0);
  } else {
    tapAt(x, y, false);
  }
}
function up(event, fling) {
  // a lifted finger can throw what it carries; a cancelled one only lets go
  const touch = touches.get(event.pointerId);
  if (touch && touch.grab) {
    touch.x = event.clientX;
    touch.y = event.clientY;
    release(touch, fling);
  }
  touches.delete(event.pointerId);
}
function letGoAll() {
  touches.forEach((touch) => {
    if (touch.grab) {
      release(touch, false);
    }
  });
  touches.clear();
}
window.addEventListener("pointerdown", down);
window.addEventListener("pointermove", (event) => {
  const touch = touches.get(event.pointerId);
  if (!touch) {
    return;
  }
  touch.x = event.clientX;
  touch.y = event.clientY;
  if (touch.trail) {
    touch.trail.push({ x: touch.x, y: touch.y, at: performance.now() });
    if (touch.trail.length > 10) {
      touch.trail.shift();
    }
  }
});
window.addEventListener("pointerup", (event) => {
  up(event, true);
});
window.addEventListener("pointercancel", (event) => {
  up(event, false);
});
// In case an "up" was missed: no fingers left means no touches.
function lifted(event) {
  if (!event.touches.length) {
    letGoAll();
  }
  wakeAudio();
}
window.addEventListener("touchend", lifted);
window.addEventListener("touchcancel", lifted);
window.addEventListener("blur", letGoAll);
window.addEventListener("click", wakeAudio);
// Stop Safari scrolling, zooming or opening menus under small hands.
document.addEventListener(
  "touchmove",
  (event) => {
    event.preventDefault();
  },
  { passive: false }
);
document.addEventListener("gesturestart", (event) => {
  event.preventDefault();
});
document.addEventListener("contextmenu", (event) => {
  event.preventDefault();
});

requestAnimationFrame(frame);
