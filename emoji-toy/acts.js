// emoji-toy: What every act shares: how an act is set up and takes turns, modes, steps, walking, food,
// the things it brings, and following in a line.
//
// Contents, in order: Setting up an act, its turns and modes; Doing something once per step, mode or
// while; Food; The things animals bring; Following in a line.
"use strict";

// ==================================================================
//  ANIMALS THAT ACT LIKE THEMSELVES
//  An animal has its emoji, a voice, a start (bring its favorite
//  things) and a step, run every frame. does(emoji, mode) changes what it's
//  doing; the step gets modeTime, the seconds since then. front lists the
//  ones that are just a face, seen from the front, so they aren't
//  flipped to go right. Animals not listed here hop about like before.
// ==================================================================
const ACTS = {};
const actOf = {};
const placeOf = {};
function plain(glyph) {
  return glyph.replace(/\uFE0F/g, "");
}
ALL.forEach((entry, i) => {
  placeOf[plain(entry.glyph)] = i;
});
// Where an emoji is in ALL, or -1 if the device can't draw it.
function emojiIndex(glyph) {
  const i = placeOf[plain(glyph)];
  return i !== undefined && drawable(i) ? i : -1;
}
// Shows thing as another emoji, if the device can draw it. True if it did.
function swapTo(thing, glyph) {
  const i = emojiIndex(glyph);
  if (i < 0) {
    return false;
  }
  thing.index = i;
  return true;
}
// Every version of an emoji, with its skin tones, alone or in a pair.
function bare(glyph) {
  return plain(glyph).replace(/\uD83C[\uDFFB-\uDFFF]/g, "");
}
const versionsOf = {};
ALL.forEach((entry, i) => {
  const glyph = bare(entry.glyph);
  (versionsOf[glyph] = versionsOf[glyph] || []).push(i);
});
function act(name, emoji, definition) {
  definition.name = name;
  definition.start = definition.start || function () {}; // some bring nothing
  definition.items = [];
  emoji.split(" ").forEach((packed) => {
    definition.items = definition.items.concat(versionsOf[bare(decode(packed))] || []);
  });
  definition.items.forEach((i) => {
    actOf[i] = definition;
  });
  ACTS[name] = definition;
}
// Animals that act come round in turn, so they're seen often.
let actorTurns = [];
function nextActor() {
  for (let tries = 0; tries < 20; tries++) {
    if (!actorTurns.length) {
      actorTurns = shuffle(ANIMAL_ACTS).filter((name) => {
        return name !== "cat";
      });
      actorTurns.splice(actorTurns.indexOf("dog"), 0, "cat"); // the turn after the dog's, so they often meet
    }
    const i = pick(ACTS[actorTurns.pop()].items);
    if (drawable(i)) {
      shown.add(i);
      return i;
    }
  }
  return next();
}

function clock() {
  return performance.now() / 1000;
}
let modes = 0; // counts them, so each has a number of its own
function does(emoji, mode) {
  emoji.mode = mode;
  emoji.modeNumber = ++modes;
  emoji.modeAt = clock();
  emoji.count = 0;
  emoji.x1 = emoji.x;
  emoji.y1 = emoji.y;
}
// ---- Doing something once per step, mode or while ----
// counts(emoji, step): true each time step goes up past the last one done, for "once per hop".
// newStep(emoji, field, step): true each time step differs from the one kept in field.
// ticks(emoji, step) and beats(emoji, step): newStep on the move's tick and on the adjective's tick.
// every(emoji, gap, t, first): true once every gap seconds, for adjectives.
// once(emoji, name): true the first time it's asked in each mode. It goes by the mode's number, as modeAt
// moves every frame for one that's energetic or sleepy.
function newStep(emoji, field, step) {
  if (step === emoji[field]) {
    return false;
  }
  emoji[field] = step;
  return true;
}
function ticks(emoji, step) {
  return newStep(emoji, "tick", step);
}
function beats(emoji, step) {
  return newStep(emoji, "adjectiveTick", step);
}
function every(emoji, gap, t, first) {
  if (emoji.adjectiveNext === undefined) {
    emoji.adjectiveNext = t + (first || 0);
  }
  if (t < emoji.adjectiveNext) {
    return false;
  }
  emoji.adjectiveNext = t + gap;
  return true;
}
function once(emoji, name) {
  emoji.done = emoji.done || {};
  if (emoji.done[name] === emoji.modeNumber) {
    return false;
  }
  emoji.done[name] = emoji.modeNumber;
  return true;
}
function counts(emoji, step) {
  if (step < emoji.count) {
    return false;
  }
  emoji.count = step + 1;
  return true;
}
function say(emoji, name, loud, delay) {
  sound(name, stepAt(emoji.y) + (emoji.pitch || 0), loud * emoji.loud, panAt(emoji.x), delay || 0, true);
  if (emoji.act && emoji.act.name !== "parrot") {
    lastSaid = { name, at: clock() + (delay || 0), by: emoji };
  }
}
// At a side of the screen and heading off it. One heading back in isn't,
// or it would turn round again every frame.
function atEdge(emoji, direction) {
  return direction < 0 ? emoji.x < emoji.size * 0.6 : emoji.x > W - emoji.size * 0.6;
}
function insideX(x, margin) {
  return clamp(x, margin, W - margin);
}
function insideY(y, margin) {
  return clamp(y, margin, H - margin);
}
// A place on the screen between closest and farthest (x shortSide) from emoji.
function spot(emoji, closest, farthest) {
  for (let tries = 0; tries < SPOT_TRIES; tries++) {
    const angle = rand(0, TAU);
    const distance = rand(closest, farthest) * shortSide;
    const x = emoji.x + Math.cos(angle) * distance;
    const y = emoji.y + Math.sin(angle) * distance;
    const margin = shortSide * SPOT_MARGIN;
    if (x > margin && x < W - margin && y > margin && y < H - margin) {
      return { x, y };
    }
  }
  return { x: rand(0.2, 0.8) * W, y: rand(0.2, 0.8) * H };
}
// Head for a place at speed (x shortSide a second). True once there, or when
// it's taking too long, such as when a hand is in the way.
// Where emoji stands beside other, on side (-1 left, 1 right), gap (x their two sizes) apart, kept on screen.
function besideX(emoji, other, side, gap) {
  return insideX(other.x + side * (other.size + emoji.size) * gap, emoji.size * 0.5);
}
// Walk toward a place at speed (x shortSide a second), facing the way it goes. True once there.
function walkTo(emoji, x, y, speed, dt) {
  const dx = x - emoji.x;
  const dy = y - emoji.y;
  const distance = Math.hypot(dx, dy);
  const far = speed * shortSide * dt;
  if (Math.abs(dx) > shortSide * TURN_AT) {
    emoji.face = dx > 0 ? 1 : -1;
  }
  if (distance <= far) {
    emoji.x = x;
    emoji.y = y;
    return true;
  }
  emoji.x += (dx / distance) * far;
  emoji.y += (dy / distance) * far;
  return false;
}
function go(emoji, x, y, speed, dt) {
  if (walkTo(emoji, x, y, speed, dt)) {
    return true;
  }
  return clock() - emoji.modeAt > GIVE_UP_AFTER;
}

// Jump from where the mode began to a place, in duration seconds. True on landing.
function leap(emoji, x, y, modeTime, duration, height) {
  const progress = clamp(modeTime / duration, 0, 1);
  if (Math.abs(x - emoji.x1) > shortSide * TURN_AT) {
    emoji.face = x > emoji.x1 ? 1 : -1;
  }
  emoji.x = emoji.x1 + (x - emoji.x1) * progress;
  emoji.y = emoji.y1 + (y - emoji.y1) * progress;
  emoji.lift = 4 * progress * (1 - progress) * height * shortSide;
  return progress >= 1;
}
function trot(emoji, modeTime, rate, height) {
  const wave = Math.sin(modeTime * rate);
  emoji.lift = Math.abs(wave) * emoji.size * height;
  emoji.rotation = 0.07 * wave;
}
function others(emoji, name) {
  return bigs.filter((other) => {
    return other !== emoji && !other.end && (!name || (other.act && other.act.name === name));
  });
}
// Which side of thing emoji is on: -1 on its left, 1 on its right or level with it.
function sideOf(emoji, thing) {
  return emoji.x < thing.x ? -1 : 1;
}
function nearest(emoji, list) {
  return list.slice().sort((first, second) => {
    return Math.hypot(first.x - emoji.x, first.y - emoji.y) - Math.hypot(second.x - emoji.x, second.y - emoji.y);
  })[0];
}
// makes it wobble
function poke(emoji) {
  emoji.pokeAt = clock();
}

// ---- Food ----
// Turns emoji to look at thing.
function faceToward(emoji, thing) {
  emoji.face = emoji.x < thing.x ? 1 : -1;
}
// True if thing is further from emoji than sizes times its size.
function outOfReach(emoji, thing, sizes = 1) {
  return Math.hypot(thing.x - emoji.x, thing.y - emoji.y) > emoji.size * sizes;
}
// Up to a thing on the ground: beside it, or just above it for a face.
function reach(emoji, thing, speed, dt) {
  const targetX = thing.x + (emoji.head ? 0 : sideOf(emoji, thing) * emoji.size * 0.42);
  const targetY = thing.y - (emoji.head ? emoji.size * 0.32 : 0);
  const ok = go(emoji, targetX, targetY, speed, dt);
  if (ok) {
    faceToward(emoji, thing);
  }
  return ok;
}
// True once emoji has reached the food, or the food has gone: time to eat.
function atFood(emoji, food, speed, dt) {
  return !there(food) || reach(emoji, food, speed, dt);
}
// Eats a thing bit by bit, one bite every few moments. True once it's gone.
// how, all optional: bite (how much each bite takes), loud, wait (before
// the first bite), bob and dip (how fast and how deep the head dips; a
// dip below 0 bounces up instead), and each (called after every bite).
// A voice of false bites without a sound.
function munch(emoji, food, modeTime, biteEvery, voice, how) {
  if (!there(food)) {
    return true;
  }
  how = how || {};
  const wait = how.wait === undefined ? BITE_WAIT : how.wait;
  emoji.lift =
    -Math.abs(Math.sin(modeTime * (how.bob ?? BITE_BOB))) * emoji.size * (how.dip === undefined ? BITE_DIP : how.dip);
  if (modeTime >= wait && counts(emoji, Math.floor((modeTime - wait) / biteEvery))) {
    food.left -= how.bite ?? BITE_SIZE;
    if (voice !== false) {
      say(emoji, voice || "crunch", how.loud ?? BITE_LOUD);
    }
    if (how.each) {
      how.each(food);
    }
  }
  return false;
}
function snack(emoji, modeTime, foods, next) {
  // a mode: a snack turns up in hand, and it's eaten with munch
  if (once(emoji, "snack")) {
    const treat = bring(emoji, pick(foods), emoji.x, emoji.y, shortSide * 0.07);
    emoji.snack = treat;
    if (treat) {
      treat.toss = null;
      treat.heldBy = emoji;
    }
  }
  const soft = there(emoji.snack) && /🍦|🍭|🍲|🍝/.test(plain(ALL[emoji.snack.index].glyph));
  if (munch(emoji, emoji.snack, modeTime, 0.5, soft ? "slurp" : "crunch", { bite: 0.2, loud: 0.35, wait: 0.6 })) {
    puff(emoji, "😋", 1);
    does(emoji, next);
  }
}
function eat(emoji, modeTime, dt) {
  // to the food, then bite by bite
  const held = emoji.held;
  const food = held.food;
  // 😋 all gone
  if (!there(food)) {
    if (held.there) {
      puff(emoji, "\uD83D\uDE0B", 1);
    }
    return true;
  }
  if (modeTime > 8) {
    return true;
  }
  if (!held.there) {
    const side = sideOf(emoji, food);
    emoji.adjectiveRotation = 0.08 * Math.sin(modeTime * 12);
    if (walkTo(emoji, food.x + side * emoji.size * 0.45, food.y - emoji.size * 0.05, 0.5, dt) || modeTime > 4) {
      held.there = true;
      held.eatAt = modeTime;
      emoji.adjectiveRotation = 0;
    }
    return false;
  }
  faceToward(emoji, food);
  munch(emoji, food, modeTime - held.eatAt, 0.45);
  if (!emoji.act) {
    emoji.adjectiveY = -emoji.lift;
  }
  return false;
}

// ---- The things animals bring ----
// A small emoji that belongs to emoji and stays as long as it does, put down at x, y.
function ownedThing(emoji, i, x, y, size) {
  const small = popSmall(x, y, i, 0, 0, 60, size);
  small.rotation = 0;
  small.lift = 0;
  small.left = 1;
  small.owner = emoji;
  small.step = stepThing;
  return small;
}
// They're small emoji that stay as long as the animal does. They can be
// tossed somewhere, carried (heldBy) or eaten (left goes from 1 to 0).
function bring(emoji, glyph, x, y, size) {
  const i = emojiIndex(glyph);
  if (i < 0) {
    return null;
  }
  size = size || shortSide * THING_SIZE;
  size = Math.max(size, Math.min(size * PROPS, shortSide * 0.16)); // big ones, like trees, are big enough
  const small = ownedThing(emoji, i, emoji.x, emoji.y, size);
  toss(small, x, y, DROP_TIME, DROP_HEIGHT);
  return small;
}
function toss(thing, x, y, duration, height, roll) {
  thing.heldBy = null;
  thing.toss = {
    x0: thing.x,
    y0: thing.y,
    x: insideX(x, thing.size * 0.6),
    y: insideY(y, thing.size * 0.6),
    at: clock(),
    duration,
    height,
    roll: roll || 0,
  };
}
function stepThing(thing, t, dt) {
  const heldBy = thing.heldBy;
  // leaves with its animal
  if (thing.owner.end || thing.owner.gone) {
    thing.life = Math.min(thing.life, t - thing.born + LEAVE_AFTER);
  }
  if (heldBy) {
    // in the mouth: low in the middle of a face, at the front of a body
    let offsetX = heldBy.head ? 0 : heldBy.face * heldBy.size * 0.4;
    let offsetY = heldBy.head ? heldBy.size * 0.33 : -heldBy.size * 0.12;
    // a person holds it to one side
    if (heldBy.act && heldBy.act.hands) {
      offsetX = heldBy.face * heldBy.size * 0.42;
      offsetY = heldBy.size * 0.22;
    }
    thing.x += (heldBy.x + offsetX - thing.x) * Math.min(1, dt * HOLD_EASE);
    thing.y += (heldBy.y + offsetY - heldBy.lift - thing.y) * Math.min(1, dt * HOLD_EASE);
    thing.lift = 0;
  } else if (thing.toss) {
    const flight = thing.toss;
    const progress = clamp((t - flight.at) / flight.duration, 0, 1);
    const eased = flight.roll ? 1 - (1 - progress) * (1 - progress) : progress;
    thing.x = flight.x0 + (flight.x - flight.x0) * eased;
    thing.y = flight.y0 + (flight.y - flight.y0) * eased;
    thing.lift = 4 * progress * (1 - progress) * flight.height * shortSide;
    if (flight.roll) {
      thing.rotation += dt * flight.roll * (1 - progress) * (flight.x > flight.x0 ? 1 : -1);
    }
    if (progress >= 1) {
      thing.toss = null;
    }
  }
  if (thing.also) {
    thing.also(thing, t, dt);
  }
  return t - thing.born < thing.life && thing.left > 0.05;
}
// The nearest, and then the same one until it's off the list, so it
// doesn't dither between two that are about as near.
function aimAt(emoji, list) {
  if (list.indexOf(emoji.aim) < 0) {
    emoji.aim = nearest(emoji, list);
  }
  return emoji.aim;
}
function there(thing) {
  return thing && !thing.gone;
}
function puff(emoji, glyph, count) {
  // little emoji that float up from emoji
  const i = emojiIndex(glyph);
  if (i < 0) {
    return;
  }
  for (let k = 0; k < count; k++) {
    const small = popSmall(
      emoji.x + rand(-0.3, 0.3) * emoji.size,
      emoji.y - emoji.size * 0.4,
      i,
      rand(-0.1, 0.1) * shortSide,
      -shortSide * rand(0.2, 0.35),
      rand(1.4, 2),
      shortSide * 0.07
    );
    small.spin = 0;
  }
}

// Extra ways of making sounds, for the animals' voices.
// A cry slides through a list of pitches, evenly over length seconds.
function cry(output, type, t, length, peak, pitches) {
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(pitches[0], t);
  for (let k = 1; k < pitches.length; k++) {
    oscillator.frequency.linearRampToValueAtTime(pitches[k], t + (length * k) / (pitches.length - 1));
  }
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(peak, t + Math.min(0.03, length * 0.3));
  gain.gain.setValueAtTime(peak, t + length * 0.6);
  gain.gain.linearRampToValueAtTime(0, t + length);
  oscillator.connect(gain);
  gain.connect(output.input);
  oscillator.start(t);
  oscillator.stop(t + length + 0.02);
  return oscillator;
}
// Higher on the screen is higher, but less so than for the notes.
function near(frequency, base) {
  return base * Math.pow(frequency / 440, 0.35);
}
function addVoice(name, length, makeSound) {
  VOICES[name] = makeSound;
  LENGTH[name] = length;
}
addVoice("hop", 0.4, (output, frequency, t) => {
  tone(output, "sine", frequency, t, 0.006, 0.6, 0.05, [0.7, 1.3, 0.08]);
});
addVoice("purr", 0.9, (output, frequency, t) => {
  for (let k = 0; k < 14; k++) {
    hiss(output, t + k * 0.05, 0.012, 2.2 * Math.sin(((k + 1) / 15) * Math.PI), "lowpass", near(frequency, 420));
  }
});

// ---- Following in a line ----
// The one just ahead in a line, or first when it leads the line or the one ahead has gone.
function aheadIn(line, position, first) {
  return position > 0 && there(line[position - 1]) ? line[position - 1] : first;
}
// Moves mover toward the one ahead (dx, dy away, distance apart) until they're gap apart: slowly
// (base x shortSide a second) when close, faster the further behind it is. True if it moved.
function closeGap(mover, dx, dy, distance, gap, base, dt) {
  if (distance <= gap) {
    return false;
  }
  const far = Math.min(distance - gap, shortSide * dt * (base + (1.5 * (distance - gap)) / shortSide));
  mover.x += (dx / distance) * far;
  mover.y += (dy / distance) * far;
  return true;
}
// A little one hurries after whoever is in front of it.
function follow(thing, lead, t, dt) {
  if (thing.toss || !lead) {
    return;
  }
  const dx = lead.x - thing.x;
  const dy = lead.y + (lead.act ? lead.size * 0.3 : 0) - thing.y;
  const distance = Math.hypot(dx, dy);
  const gap = (lead.size + thing.size) * (lead.act ? 0.45 : 0.42);
  if (closeGap(thing, dx, dy, distance, gap, 0.25, dt)) {
    thing.lift = Math.abs(Math.sin(t * 13 + thing.born * 9)) * thing.size * 0.18;
    thing.rotation = 0.12 * Math.sin(t * 13 + thing.born * 9);
  } else {
    thing.lift *= 0.8;
    thing.rotation *= 0.8;
  }
}
// Walk in a line behind a leader. False once there's no leader to follow.
function behind(emoji, t, dt) {
  const leader = emoji.leader;
  if (!leader || leader.end || leader.gone) {
    emoji.leader = null;
    return false;
  }
  const position = leader.line.indexOf(emoji);
  let ahead = position > 0 ? leader.line[position - 1] : leader;
  if (ahead.end || ahead.gone) {
    ahead = leader;
  }
  const gap = (ahead.size + emoji.size) * 0.5;
  const dx = ahead.x - emoji.x;
  const dy = ahead.y - emoji.y;
  const distance = Math.hypot(dx, dy) || 1;
  if (closeGap(emoji, dx, dy, distance, gap, 0.2, dt)) {
    if (Math.abs(dx) > shortSide * 0.01) {
      emoji.face = dx > 0 ? 1 : -1;
    }
    trot(emoji, t, 12, 0.06);
  }
  return true;
}
