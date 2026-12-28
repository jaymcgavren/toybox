// emoji-toy: People who act like themselves, one after another.
//
// Contents, in order: Visiting and strolling; Doctor; Student; Teacher; Judge; Farmer; Cook; Mechanic;
// Factory worker; Office worker; Scientist; Singer; Artist; Pilot; Astronaut; Firefighter; Feeding a
// baby; Police officer; Detective; Guard; Ninja; Builder; Baby; Child; People get hungry too;
// Grown-up; Grandparent; People with a gesture; Royals; Wedding; Expecting and nursing; Angel; Santa;
// Superhero; Wizard; Fairy; Mermaid; Elf; Genie; Spa and hair; Walking; Runner; Kneeling; White cane;
// Wheelchair; Dancers; Climber; Riding; Snow sports; Golf; On the water; Ball play; Gym; Resting;
// Together; A hug that squeezes tight, and a head that chatters away.
"use strict";

// ==================================================================
//  PEOPLE WHO ACT LIKE THEMSELVES
//  The same as the animals. People are seen from the front, so they
//  aren't flipped, and they hold things to one side, as if in a hand.
// ==================================================================
// The animals keep their turns in the share of taps that brings one;
// people and things turn up often enough on their own.
const ANIMAL_ACTS = Object.keys(ACTS);
addVoice("heartbeat", 0.6, (output, frequency, t) => {
  [0, 0.22].forEach((delay, index) => {
    tone(output, "sine", 70 + index * 8, t + delay, 0.005, 1, 0.05, [1.4, 0.9, 0.05]);
  });
});
// Off to someone else: the nearest, or the one given.
function visit(emoji, other, speed, dt) {
  const side = sideOf(emoji, other);
  emoji.face = -side;
  const targetX = besideX(emoji, other, side, 0.45);
  return go(emoji, targetX, other.y, speed, dt);
}
function stroll(emoji, modeTime, dt, speed) {
  emoji.lift = Math.abs(Math.sin(modeTime * 8)) * emoji.size * 0.04;
  emoji.rotation = 0.05 * Math.sin(modeTime * 8);
  return wander(emoji, dt, speed ?? STROLL_SPEED, STROLL_NEAR, STROLL_FAR);
}
// Modes: hello, walk, visit, listen.
// Moves on: hello/walk → visit (after 1.5 s); visit → walk, listen (on getting there); listen → walk.
// Its own fields: tool, patient, hearted.
act("doctor", "🧑~⚕! 👨~⚕! 👩~⚕!", {
  voice: "heartbeat",
  front: true,
  hands: true,
  start(emoji) {
    emoji.tool = bring(emoji, "🩺", emoji.x, emoji.y, shortSide * 0.08);
    if (emoji.tool) {
      emoji.tool.heldBy = emoji;
      emoji.tool.toss = null;
    }
  },
  step(emoji, modeTime, dt) {
    const patient = emoji.patient;
    switch (emoji.mode) {
      case "hello":
      case "walk":
        stroll(emoji, modeTime, dt);
        if (modeTime > 1.5) {
          emoji.patient = nearest(emoji, others(emoji));
          if (!emoji.patient) {
            const place = spot(emoji, 0.2, 0.35);
            emoji.patient = bring(emoji, "🧸", place.x, place.y, shortSide * 0.1);
          }
          does(emoji, "visit");
        }
        break;
      case "visit":
        if (!patient || patient.end || patient.gone) {
          does(emoji, "walk");
          break;
        }
        emoji.lift = Math.abs(Math.sin(modeTime * 8)) * emoji.size * 0.04;
        if (visit(emoji, patient, 0.3, dt)) {
          emoji.hearted = false;
          does(emoji, "listen");
        }
        break;
      case "listen": // ba-dum, ba-dum, and a heart for a healthy heart
        if (!patient || patient.end || patient.gone) {
          does(emoji, "walk");
          break;
        }
        emoji.rotation = -emoji.face * 0.08;
        if (counts(emoji, Math.floor(modeTime / 0.8))) {
          say(emoji, "heartbeat", 0.8);
          poke(patient);
        }
        if (modeTime > 1.8 && !emoji.hearted) {
          emoji.hearted = true;
          const target = { x: patient.x, y: patient.y, size: patient.size };
          puff(target, "💗", 2);
          sound("glass", 6, 0.4 * emoji.loud, panAt(emoji.x), 0, true);
        }
        if (modeTime > 2.8) {
          does(emoji, "walk");
        }
        break;
    }
  },
});

// ---- Student: tosses a cap up and catches it, then reads a book ----
addVoice("page", 0.3, (output, frequency, t) => {
  hiss(output, t, 0.06, 0.25, "highpass", 3000);
});
function hissPage(emoji) {
  say(emoji, "page", 0.5);
  if (there(emoji.book)) {
    poke(emoji.book);
  }
}
// Modes: hello, toss, read.
// Moves on: hello/toss → read (if that has gone); read → toss (after 3.5 s).
// Its own fields: cap, tosses, book.
act("student", "🧑~🎓 👨~🎓 👩~🎓", {
  voice: "fanfare",
  front: true,
  hands: true,
  start(emoji) {
    emoji.cap = bring(emoji, "🎓", emoji.x, emoji.y - emoji.size * 0.6, shortSide * 0.08);
    emoji.tosses = 0;
  },
  step(emoji, modeTime) {
    const cap = emoji.cap;
    let book = emoji.book;
    switch (emoji.mode) {
      case "hello":
      case "toss": // up it goes!
        if (!there(cap)) {
          does(emoji, "read");
          break;
        }
        if (!cap.toss) {
          if (emoji.tosses >= 3) {
            emoji.tosses = 0;
            does(emoji, "read");
            break;
          }
          toss(cap, emoji.x + rand(-0.05, 0.05) * shortSide, emoji.y - emoji.size * 0.55, 1.1, 0.4, 8);
          if (emoji.tosses++) {
            say(emoji, "boing", 0.5);
            sparkle(emoji.x, emoji.y - emoji.size * 0.5, "#ffe07a", 6);
          }
        }
        emoji.lift = Math.abs(Math.sin(modeTime * 6)) * emoji.size * 0.05;
        break;
      case "read": // nose in a book, turning the pages
        if (once(emoji, "book") && !there(book)) {
          book = bring(emoji, pick(["📖", "📚", "📕"]), emoji.x, emoji.y, shortSide * 0.08);
          emoji.book = book;
          if (book) {
            book.heldBy = emoji;
            book.toss = null;
          }
        }
        emoji.rotation = 0.05 * Math.sin(modeTime * 2);
        if (counts(emoji, Math.floor(modeTime / 1))) {
          hissPage(emoji);
        }
        if (modeTime > 3.5) {
          if (there(book)) {
            book.left = 0;
          }
          emoji.book = null;
          does(emoji, "toss");
        }
        break;
    }
  },
});

// ---- Teacher: hands a gold star to everyone close by ----
function stepStar(star, t, dt) {
  // flies to its new owner and sits above them for a moment
  const target = star.to;
  const progress = clamp((t - star.born) / 0.7, 0, 1);
  if (target.gone) {
    return false;
  }
  star.x += (target.x - star.x) * Math.min(1, dt * 6 * progress + dt);
  star.y +=
    (target.y - (target.size || shortSide * 0.1) * 0.6 - (target.lift || 0) - star.y) *
    Math.min(1, dt * 6 * progress + dt);
  star.rotation = 0.2 * Math.sin(t * 6);
  return t - star.born < star.life;
}
function giveStar(emoji, other, glyph) {
  const i = emojiIndex(glyph || "⭐");
  if (i < 0) {
    return;
  }
  const small = popSmall(emoji.x, emoji.y - emoji.size * 0.3, i, 0, 0, 2.2, shortSide * 0.07);
  small.to = other;
  small.step = stepStar;
  poke(other);
}
// Modes: hello, walk, stars.
// Moves on: hello/walk → stars (after 1.8 s); stars → walk (after 2.6 s).
act("teacher", "🧑~🏫 👨~🏫 👩~🏫", {
  voice: "bell",
  front: true,
  hands: true,
  start(emoji) {
    emoji.apple = bring(emoji, "🍎", emoji.x + emoji.size * 0.4, emoji.y + emoji.size * 0.4, shortSide * 0.07);
  },
  step(emoji, modeTime, dt) {
    switch (emoji.mode) {
      case "hello":
      case "walk":
        stroll(emoji, modeTime, dt, 0.12);
        if (modeTime > 1.8) {
          does(emoji, "stars");
        }
        break;
      case "stars": {
        // one for you, and one for you
        emoji.rotation = 0.08 * Math.sin(modeTime * 6);
        if (once(emoji, "list")) {
          emoji.list = others(emoji).slice(0, 5);
          if (!emoji.list.length && there(emoji.apple)) {
            emoji.list = [emoji.apple];
          }
        }
        const step = Math.floor(modeTime / 0.35);
        if (step < emoji.list.length && counts(emoji, step)) {
          giveStar(emoji, emoji.list[step]);
          sound("bell", 5 + step, 0.35 * emoji.loud, panAt(emoji.list[step].x), 0, true);
        }
        if (modeTime > 2.6) {
          does(emoji, "walk");
        }
        break;
      }
    }
  },
});

// ---- Judge: watches whoever is busiest, then gives them a medal or a trophy ----
// Modes: hello, watch, award.
// Moves on: hello/watch → award (after 2 s); award → watch (after 3.5 s).
// Its own fields: watch.
act("judge", "🧑~⚖! 👨~⚖! 👩~⚖!", {
  voice: "fanfare",
  front: true,
  step(emoji, modeTime, dt) {
    let watched = emoji.watch;
    switch (emoji.mode) {
      case "hello":
      case "watch": // a thoughtful look, chin up
        if (once(emoji, "pick")) {
          watched = lastActor !== emoji && lastActor && !lastActor.end ? lastActor : nearest(emoji, others(emoji));
          emoji.watch = watched;
        }
        emoji.rotation = 0.06 * Math.sin(modeTime * 1.5);
        if (watched && !watched.gone) {
          emoji.face = watched.x > emoji.x ? 1 : -1;
        }
        if (modeTime > 2) {
          does(emoji, "award");
        }
        break;
      case "award": // and the prize goes to...
        if (once(emoji, "prize")) {
          if (watched && !watched.end && !watched.gone) {
            giveStar(emoji, watched, pick(["🏅", "🏆", "🥇", "⭐"]));
            sound("fanfare", 5, 0.5 * emoji.loud, panAt(watched.x), 0, true);
            sparkle(watched.x, watched.y - watched.size * 0.5, "#ffe07a", 12);
          } else {
            puff(emoji, "⭐", 2);
          }
        }
        emoji.lift = Math.abs(Math.sin(modeTime * 7)) * emoji.size * 0.05 * Math.max(0, 1 - modeTime);
        if (modeTime > 2) {
          stroll(emoji, modeTime, dt, 0.12);
          if (modeTime > 3.5) {
            does(emoji, "watch");
          }
        }
        break;
    }
  },
});

// ---- Farmer: plants a row of seeds, waters them, and up they come ----
// Modes: hello, plant, water, rest.
// Moves on: hello/plant → water (after 3.2 s); water → rest (after 3.4 s); rest → plant (after 1.5 s).
// Its own fields: row.
act("farmer", "🧑~🌾 👨~🌾 👩~🌾", {
  voice: "pluck",
  front: true,
  hands: true,
  start(emoji) {
    emoji.row = [];
    emoji.direction = emoji.x < W / 2 ? 1 : -1;
  },
  step(emoji, modeTime, dt) {
    let thing;
    emoji.row = emoji.row.filter(there);
    switch (emoji.mode) {
      case "hello":
      case "plant": // a step, a seed, a step, a seed
        emoji.face = emoji.direction;
        emoji.lift = Math.abs(Math.sin(modeTime * 8)) * emoji.size * 0.03;
        emoji.x += emoji.direction * shortSide * 0.1 * dt;
        if (counts(emoji, Math.floor(modeTime / 0.7)) && modeTime > 0.3 && emoji.row.length < 4) {
          thing = bring(emoji, "🌱", emoji.x, emoji.y + emoji.size * 0.4, shortSide * 0.07);
          if (thing) {
            thing.x = emoji.x;
            thing.y = emoji.y + emoji.size * 0.42;
            thing.toss = null;
            poke(thing);
            emoji.row.push(thing);
            say(emoji, "pluck", 0.4);
          }
        }
        if (atEdge(emoji, emoji.direction)) {
          emoji.direction = -emoji.direction;
        }
        if (modeTime > 3.2) {
          emoji.direction = -emoji.direction;
          does(emoji, "water");
        }
        break;
      case "water": // back along the row with the water
        emoji.face = emoji.direction;
        emoji.x += emoji.direction * shortSide * 0.1 * dt;
        if (counts(emoji, Math.floor(modeTime / 0.1))) {
          dot(
            emoji.x + emoji.direction * emoji.size * 0.4,
            emoji.y + emoji.size * 0.1,
            emoji.direction * shortSide * 0.05,
            shortSide * 0.3,
            0.5,
            shortSide * 0.007,
            BIT.drop
          );
        }
        emoji.row.forEach((plant) => {
          // each one it passes comes up
          if (!plant.grown && Math.abs(plant.x - emoji.x) < shortSide * 0.08) {
            plant.grown = true;
            turnInto(plant, pick(["🌷", "🌻", "🌼", "🥕", "🌽"]));
            plant.size = shortSide * 0.09;
            sparkle(plant.x, plant.y, "#9be86b", 8);
            sound("kalimba", 4 + emoji.row.indexOf(plant), 0.4 * emoji.loud, panAt(plant.x), 0, true);
          }
        });
        if (atEdge(emoji, emoji.direction)) {
          emoji.direction = -emoji.direction;
        }
        if (modeTime > 3.4) {
          emoji.row = [];
          does(emoji, "rest");
        }
        break;
      case "rest": // wipes the brow, happy with the work
        emoji.rotation = 0.1 * Math.sin(modeTime * 4);
        if (once(emoji, "sun")) {
          puff(emoji, "☀️", 1);
        }
        if (modeTime > 1.5) {
          does(emoji, "plant");
        }
        break;
    }
  },
});

// ---- Cook: flips a pancake high out of the pan, then serves it to someone ----
addVoice("sizzle", 0.6, (output, frequency, t) => {
  hiss(output, t, 0.15, 0.3, "highpass", 5000);
  hiss(output, t + 0.15, 0.12, 0.2, "highpass", 6000);
});
// Modes: hello, cook, serve.
// Moves on: hello/cook → serve; serve → cook (after 1.6 s).
// Its own fields: pan, cake, diner.
act("cook", "🧑~🍳 👨~🍳 👩~🍳", {
  voice: "sizzle",
  front: true,
  hands: true,
  start(emoji) {
    emoji.pan = bring(emoji, "🍳", emoji.x, emoji.y, shortSide * 0.09);
    if (emoji.pan) {
      emoji.pan.heldBy = emoji;
      emoji.pan.toss = null;
    }
    emoji.flips = 0;
  },
  step(emoji, modeTime, dt, t) {
    let cake = emoji.cake;
    const pan = emoji.pan;
    let diner;
    switch (emoji.mode) {
      case "hello":
      case "cook":
        if (!there(cake)) {
          cake = bring(emoji, "🥞", emoji.x, emoji.y, shortSide * 0.075);
          emoji.cake = cake;
          emoji.flips = 0;
        }
        if (!there(cake) || !there(pan)) {
          stroll(emoji, modeTime, dt);
          break;
        }
        if (!cake.toss) {
          // into the air, a spin, and back in the pan
          if (emoji.flips >= 3) {
            emoji.diner = nearest(emoji, others(emoji));
            does(emoji, "serve");
            break;
          }
          toss(cake, pan.x, pan.y - pan.size * 0.2, 0.9, 0.35, 0);
          cake.spinning = true;
          if (emoji.flips++) {
            say(emoji, "sizzle", 0.5);
            poke(pan);
          }
        }
        if (cake.toss) {
          cake.rotation = ((t - cake.toss.at) / cake.toss.duration) * TAU;
        }
        break;
      case "serve": // over it goes to someone hungry
        diner = emoji.diner;
        if (there(cake) && once(emoji, "throw")) {
          if (diner) {
            toss(cake, diner.x, diner.y - diner.size * 0.1, 0.8, 0.25, 6);
          } else {
            toss(cake, emoji.x + emoji.face * shortSide * 0.2, emoji.y + emoji.size * 0.3, 0.6, 0.15, 6);
          }
        }
        if (modeTime > 0.9 && once(emoji, "yum")) {
          if (diner && !diner.gone) {
            puff(diner, pick(["😋", "💕"]), 1);
            poke(diner);
            sound("glass", 7, 0.4 * emoji.loud, panAt(diner.x), 0, true);
          }
          if (there(cake)) {
            cake.left = 0;
          }
        }
        if (modeTime > 1.6) {
          emoji.cake = null;
          does(emoji, "cook");
        }
        break;
    }
  },
});

// ---- Mechanic: taps away at a car with a wrench until it drives off happy ----
// Modes: hello, walk, go, fix, wave.
// Moves on: hello/walk → go; go → fix (if that has gone or on getting there); fix → walk (if that has gone), wave
//   (after 2.4 s); wave → walk (after 1.6 s).
// Its own fields: wrench.
act("mechanic", "🧑~🔧 👨~🔧 👩~🔧", {
  voice: "block",
  front: true,
  hands: true,
  start(emoji) {
    emoji.wrench = bring(emoji, "🔧", emoji.x, emoji.y, shortSide * 0.07);
    if (emoji.wrench) {
      emoji.wrench.heldBy = emoji;
      emoji.wrench.toss = null;
    }
  },
  step(emoji, modeTime, dt) {
    let car = emoji.car;
    switch (emoji.mode) {
      case "hello":
      case "walk":
        stroll(emoji, modeTime, dt);
        if (modeTime > 1) {
          const place = spot(emoji, 0.25, 0.4);
          car = bring(emoji, pick(["🚗", "🚙", "🚕", "🛻"]), place.x, place.y, shortSide * 0.13);
          emoji.car = car;
          if (car) {
            does(emoji, "go");
          }
        }
        break;
      case "go":
        emoji.lift = Math.abs(Math.sin(modeTime * 8)) * emoji.size * 0.04;
        if (!there(car) || visit(emoji, car, 0.35, dt)) {
          does(emoji, "fix");
        }
        break;
      case "fix": // clink, clank, and a few sparks
        if (!there(car)) {
          does(emoji, "walk");
          break;
        }
        emoji.rotation = -emoji.face * 0.15 * Math.abs(Math.sin(modeTime * 10));
        if (there(emoji.wrench)) {
          emoji.wrench.rotation = Math.sin(modeTime * 20) * 0.6;
        }
        if (counts(emoji, Math.floor(modeTime / 0.3))) {
          say(emoji, "block", 0.5);
          sparkle(car.x - emoji.face * car.size * 0.3, car.y, "#ffe07a", 3);
          car.rotation = 0.05 * (emoji.count % 2 ? 1 : -1);
        }
        if (modeTime > 2.4) {
          poke(car);
          car.rotation = 0;
          sound("toot", 5, 0.5 * emoji.loud, panAt(car.x), 0, true);
          does(emoji, "wave");
        }
        break;
      case "wave": // the car zooms away
        if (there(car) && once(emoji, "off")) {
          car.scaleX = car.x < W / 2 ? 1 : -1;
        }
        if (there(car) && once(emoji, "go")) {
          const landX = car.x < W / 2 ? -shortSide * 0.3 : W + shortSide * 0.3;
          toss(car, landX, car.y, 1.2, 0.02);
        }
        if (there(car) && !car.toss) {
          car.left = 0;
        }
        emoji.rotation = 0.2 * Math.sin(modeTime * 10);
        if (modeTime > 1.6) {
          does(emoji, "walk");
        }
        break;
    }
  },
});

// ---- Factory worker: toys come along one by one, get boxed, and come out as gifts ----
// Modes: hello, next, pack, done.
// Moves on: hello/next → pack (after 0.8 s); pack → done (after 1.6 s); done → next (after 0.9 s).
// Its own fields: item.
act("factory", "🧑~🏭 👨~🏭 👩~🏭", {
  voice: "block",
  front: true,
  step(emoji, modeTime) {
    let item = emoji.item;
    let toyX;
    switch (emoji.mode) {
      case "hello":
      case "next": // a toy slides in
        if (once(emoji, "toy")) {
          toyX = emoji.x + emoji.face * emoji.size * 0.55;
          item = bring(
            emoji,
            pick(["🧸", "🪀", "🚂", "🪁", "🎈", "🧩"]),
            toyX - emoji.face * shortSide * 0.3,
            emoji.y + emoji.size * 0.3,
            shortSide * 0.08
          );
          emoji.item = item;
          if (item) {
            item.x = toyX - emoji.face * shortSide * 0.3;
            item.y = emoji.y + emoji.size * 0.3;
            toss(item, toyX, emoji.y + emoji.size * 0.3, 0.6, 0);
          }
        }
        emoji.rotation = 0.05 * Math.sin(modeTime * 6);
        if (modeTime > 0.8) {
          does(emoji, "pack");
        }
        break;
      case "pack": // into a box, then a bow on top
        emoji.rotation = emoji.face * 0.12 * Math.abs(Math.sin(modeTime * 9));
        if (there(item) && modeTime > 0.5 && once(emoji, "box")) {
          turnInto(item, "📦");
          say(emoji, "block", 0.5);
        }
        if (there(item) && modeTime > 1.1 && once(emoji, "gift")) {
          turnInto(item, "🎁");
          sparkle(item.x, item.y, "#ff7ad9", 8);
          sound("bell", 6, 0.4 * emoji.loud, panAt(item.x), 0, true);
        }
        if (modeTime > 1.6) {
          if (there(item)) {
            toss(item, item.x + emoji.face * shortSide * 0.35, item.y, 0.8, 0.05);
          }
          does(emoji, "done");
        }
        break;
      case "done":
        emoji.lift = Math.abs(Math.sin(modeTime * 7)) * emoji.size * 0.04;
        if (modeTime > 0.9) {
          if (there(item)) {
            item.left = 0;
          }
          does(emoji, "next");
        }
        break;
    }
  },
});

// ---- Office worker: types away, then sends a letter floating to someone ----
addVoice("type", 0.5, (output, frequency, t) => {
  for (let k = 0; k < 6; k++) {
    tone(output, "square", 1800 + (k % 3) * 300, t + k * 0.07 + Math.random() * 0.02, 0.001, 0.12, 0.006);
  }
});
// Modes: hello, type, send, robot.
// Moves on: send → type (after 2 s); robot → type (after 2.5 s).
// Its own fields: coder, laptop, bot.
act("office", "🧑~💼 👨~💼 👩~💼 🧑~💻 👨~💻 👩~💻", {
  voice: "type",
  front: true,
  start(emoji) {
    emoji.coder = /\uD83D\uDCBB/.test(ALL[emoji.index].glyph);
    emoji.laptop = bring(
      emoji,
      "💻",
      emoji.x + emoji.face * emoji.size * 0.3,
      emoji.y + emoji.size * 0.4,
      shortSide * 0.09
    );
  },
  step(emoji, modeTime) {
    let other;
    switch (emoji.mode) {
      case "hello":
      case "type": // tap-tap-tap
        emoji.lift = Math.abs(Math.sin(modeTime * 20)) * emoji.size * 0.015;
        if (counts(emoji, Math.floor(modeTime / 0.5))) {
          say(emoji, "type", 0.4);
          if (there(emoji.laptop)) {
            poke(emoji.laptop);
          }
        }
        if (modeTime > 2.2) {
          does(emoji, emoji.coder ? "robot" : "send");
        }
        break;
      case "send": // a letter floats over to someone, with a heart
        other = nearest(emoji, others(emoji));
        if (once(emoji, "letter")) {
          if (other) {
            giveStar(emoji, other, "💌");
          } else {
            puff(emoji, "💌", 1);
          }
          sound("glass", 7, 0.4 * emoji.loud, panAt(emoji.x), 0, true);
        }
        emoji.rotation = 0.1 * Math.sin(modeTime * 6);
        if (modeTime > 2) {
          does(emoji, "type");
        }
        break;
      case "robot": // a little robot hops out of the laptop and dances
        if (once(emoji, "bot") && there(emoji.laptop)) {
          emoji.bot = bring(emoji, "🤖", emoji.laptop.x, emoji.laptop.y, shortSide * 0.08);
          if (emoji.bot) {
            emoji.bot.also = function (thing, t) {
              if (!thing.toss) {
                thing.lift = Math.abs(Math.sin(t * 8)) * shortSide * 0.04;
                thing.rotation = 0.25 * Math.sin(t * 8);
              }
            };
          }
          sound("twinkle", 8, 0.5 * emoji.loud, panAt(emoji.x), 0, true);
        }
        emoji.rotation = 0.08 * Math.sin(modeTime * 8);
        if (modeTime > 2.5) {
          if (there(emoji.bot)) {
            emoji.bot.left = 0;
          }
          does(emoji, "type");
        }
        break;
    }
  },
});

// ---- Scientist: shakes a test tube until it bubbles over in rainbow colors ----
addVoice("fizz", 0.9, (output, frequency, t) => {
  for (let k = 0; k < 10; k++) {
    tone(output, "sine", near(frequency, 900) * rand(1, 2.5), t + k * 0.07, 0.002, 0.2, 0.03, [0.8, 1.5, 0.05]);
  }
});
// Modes: hello, think, shake, fizz.
// Moves on: hello/think → shake (after 1.6 s); shake → fizz (after 1.2 s); fizz → think (after 2.2 s).
// Its own fields: tube.
act("scientist", "🧑~🔬 👨~🔬 👩~🔬", {
  voice: "fizz",
  front: true,
  hands: true,
  start(emoji) {
    emoji.tube = bring(emoji, pick(["🧪", "⚗️"]), emoji.x, emoji.y, shortSide * 0.08);
    if (emoji.tube) {
      emoji.tube.heldBy = emoji;
      emoji.tube.toss = null;
    }
  },
  step(emoji, modeTime, dt) {
    const tube = emoji.tube;
    let color;
    switch (emoji.mode) {
      case "hello":
      case "think":
        stroll(emoji, modeTime, dt, 0.1);
        if (modeTime > 1.6) {
          does(emoji, "shake");
        }
        break;
      case "shake": // shake, shake, shake
        emoji.rotation = 0.12 * Math.sin(modeTime * 25);
        if (there(tube)) {
          tube.rotation = 0.6 * Math.sin(modeTime * 25);
        }
        if (modeTime > 1.2) {
          does(emoji, "fizz");
        }
        break;
      case "fizz": // bubbles and colors pour out
        if (once(emoji, "fizz")) {
          say(emoji, "fizz", 0.6);
          poke(emoji);
        }
        if (there(tube) && modeTime < 1.6 && counts(emoji, Math.floor(modeTime / 0.07))) {
          color = RAINBOW[emoji.count % RAINBOW.length];
          dot(
            tube.x,
            tube.y - tube.size * 0.4,
            rand(-0.15, 0.15) * shortSide,
            -shortSide * rand(0.2, 0.45),
            1,
            shortSide * rand(0.01, 0.02),
            color
          );
        }
        if (modeTime > 0.5 && once(emoji, "rainbow")) {
          puff(emoji, pick(["🌈", "🫧", "✨"]), 1);
        }
        if (modeTime > 2.2) {
          does(emoji, "think");
        }
        break;
    }
  },
});

// ---- Singer: sings a little tune, and everyone close by bobs along ----
const TUNE = [4, 4, 5, 7, 7, 5, 4, 2, 0, 0, 2, 4, 4, 2, 2];
// Modes: hello, walk, sing, bow.
// Moves on: hello/walk → sing (after 1.2 s); sing → bow; bow → walk (after 1 s).
// Its own fields: microphone.
act("singer", "🧑~🎤 👨~🎤 👩~🎤", {
  voice: "kalimba",
  front: true,
  hands: true,
  start(emoji) {
    emoji.microphone = bring(emoji, "🎤", emoji.x, emoji.y, shortSide * 0.07);
    if (emoji.microphone) {
      emoji.microphone.heldBy = emoji;
      emoji.microphone.toss = null;
    }
  },
  step(emoji, modeTime, dt, t) {
    let step;
    switch (emoji.mode) {
      case "hello":
      case "walk":
        stroll(emoji, modeTime, dt, 0.12);
        if (modeTime > 1.2) {
          does(emoji, "sing");
        }
        break;
      case "sing": // one note at a time, swaying to it
        step = Math.floor(modeTime / 0.3);
        emoji.rotation = 0.1 * Math.sin((modeTime * Math.PI) / 0.6);
        emoji.lift = Math.abs(Math.sin((modeTime * Math.PI) / 0.3)) * emoji.size * 0.03;
        if (step < TUNE.length && counts(emoji, step)) {
          sound(
            "kalimba",
            TUNE[step] > 4 ? Math.min(9, TUNE[step] - 2) : TUNE[step] / 2 + 1,
            0.55 * emoji.loud,
            panAt(emoji.x),
            0,
            true
          );
          if (step % 3 === 0) {
            puff(emoji, pick(["🎵", "🎶"]), 1);
          }
          if (step % 2 === 0) {
            others(emoji).forEach((other) => {
              if (Math.hypot(other.x - emoji.x, other.y - emoji.y) < shortSide * 0.5) {
                other.joltAt = t;
              }
            });
          }
        }
        if (modeTime > TUNE.length * 0.3 + 0.6) {
          does(emoji, "bow");
        }
        break;
      case "bow":
        emoji.rotation = emoji.face * 0.3 * Math.sin(clamp(modeTime / 0.8, 0, 1) * Math.PI);
        if (once(emoji, "clap")) {
          sound("clap", 5, 0.4 * emoji.loud, panAt(emoji.x), 0.2, true);
          sparkle(emoji.x, emoji.y - emoji.size * 0.5, "#ffe07a", 10);
        }
        if (modeTime > 1) {
          does(emoji, "walk");
        }
        break;
    }
  },
});

// ---- Artist: paints a rainbow across the air with a brush ----
addVoice("swish", 0.5, (output, frequency, t) => {
  hiss(output, t, 0.12, 0.3, "bandpass", 2500);
});
// Modes: hello, walk, paint, proud.
// Moves on: hello/walk → paint (after 1.2 s); paint → proud (after 3 s); proud → walk (after 1.4 s).
// Its own fields: brush.
act("artist", "🧑~🎨 👨~🎨 👩~🎨", {
  voice: "swish",
  front: true,
  hands: true,
  start(emoji) {
    emoji.brush = bring(emoji, pick(["🖌️", "🖍️"]), emoji.x, emoji.y, shortSide * 0.07);
    if (emoji.brush) {
      emoji.brush.heldBy = emoji;
      emoji.brush.toss = null;
    }
  },
  step(emoji, modeTime, dt, t) {
    let progress;
    let angle;
    let cx;
    let cy;
    let radius;
    switch (emoji.mode) {
      case "hello":
      case "walk":
        stroll(emoji, modeTime, dt, 0.12);
        if (modeTime > 1.2) {
          does(emoji, "paint");
        }
        break;
      case "paint": // an arc of every color, one stroke after another
        progress = clamp(modeTime / 2.4, 0, 1);
        cx = emoji.x;
        cy = emoji.y + emoji.size * 0.2;
        radius = shortSide * 0.3;
        angle = Math.PI + progress * Math.PI;
        emoji.face = Math.cos(angle) > 0 ? 1 : -1;
        emoji.rotation = 0.15 * Math.sin(modeTime * 6);
        if (progress < 1 && counts(emoji, Math.floor(modeTime / 0.05))) {
          RAINBOW.forEach((color, index) => {
            const bandRadius = radius - index * shortSide * 0.022;
            dot(
              cx + Math.cos(angle) * bandRadius,
              cy + Math.sin(angle) * bandRadius,
              0,
              0,
              2.4,
              shortSide * 0.012,
              color
            );
          });
        }
        if (progress < 1 && !(t - emoji.swishAt < 0.6)) {
          emoji.swishAt = t;
          say(emoji, "swish", 0.4);
        }
        if (modeTime > 3) {
          sound("glass", 8, 0.45 * emoji.loud, panAt(emoji.x), 0, true);
          does(emoji, "proud");
        }
        break;
      case "proud":
        emoji.lift = Math.abs(Math.sin(modeTime * 7)) * emoji.size * 0.05;
        if (once(emoji, "art")) {
          puff(emoji, pick(["🖼️", "🌈"]), 1);
        }
        if (modeTime > 1.4) {
          does(emoji, "walk");
        }
        break;
    }
  },
});

// ---- Pilot: a plane takes off, loops the loop with a trail of clouds, and lands ----
function stepPlane(plane, t, dt) {
  const owner = plane.owner;
  const age = t - plane.born;
  let angle;
  if (owner.end || owner.gone) {
    plane.life = Math.min(plane.life, age + 0.5);
  }
  if (age < 1) {
    // the emoji points up and to the right
    plane.x += plane.direction * shortSide * 0.4 * dt;
    plane.y -= shortSide * 0.25 * dt * age;
    plane.rotation = plane.direction * (Math.PI / 4 - 0.3 * age);
  } else if (age < 4) {
    // the loop
    angle = ((age - 1) / 3) * TAU;
    if (!plane.center) {
      plane.center = { x: plane.x, y: plane.y - shortSide * 0.15 };
    }
    plane.x = plane.center.x + Math.sin(angle) * shortSide * 0.15 * plane.direction;
    plane.y = plane.center.y + Math.cos(angle) * shortSide * 0.15;
    plane.rotation = plane.direction * (Math.PI / 4 - angle);
  } else {
    plane.x += plane.direction * shortSide * 0.4 * dt;
    plane.rotation = plane.direction * (Math.PI / 4 - 0.1);
  }
  if (Math.random() < 0.4) {
    dot(plane.x - plane.direction * plane.size * 0.4, plane.y, 0, 0, 1, shortSide * 0.012, "#ffffff");
  }
  plane.scaleX = plane.direction > 0 ? 1 : -1;
  return age < plane.life && plane.x > -plane.size && plane.x < W + plane.size;
}
// Modes: hello, walk, fly.
// Moves on: hello/walk → fly (after 1.2 s); fly → walk (after 5 s).
act("pilot", "🧑~✈! 👨~✈! 👩~✈!", {
  voice: "toot",
  front: true,
  step(emoji, modeTime, dt) {
    switch (emoji.mode) {
      case "hello":
      case "walk":
        stroll(emoji, modeTime, dt, 0.12);
        if (modeTime > 1.2) {
          does(emoji, "fly");
        }
        break;
      case "fly": // off it goes; the pilot waves it round
        if (once(emoji, "plane")) {
          const i = emojiIndex("✈️");
          if (i >= 0) {
            const small = popSmall(emoji.x, emoji.y, i, 0, 0, 6, shortSide * 0.09);
            small.owner = emoji;
            small.direction = emoji.x < W / 2 ? 1 : -1;
            small.step = stepPlane;
            small.rotation = 0;
            sound("toot", 6, 0.5 * emoji.loud, panAt(emoji.x), 0, true);
          }
        }
        emoji.rotation = 0.2 * Math.sin(modeTime * 8);
        if (modeTime > 5) {
          does(emoji, "walk");
        }
        break;
    }
  },
});

// ---- Astronaut: floats slowly about as if in space, and sends up a rocket ----
function stepRocket(rocket, t, dt) {
  const age = t - rocket.born;
  rocket.y -= shortSide * (0.1 + age * 0.6) * dt;
  rocket.rotation = -Math.PI / 4; // the emoji points up and to the right
  if (Math.random() < 0.7) {
    dot(
      rocket.x - rocket.size * 0.1,
      rocket.y + rocket.size * 0.45,
      rand(-0.05, 0.05) * shortSide,
      shortSide * 0.2,
      0.6,
      shortSide * rand(0.008, 0.016),
      pick(["#ffe07a", "#ff9a3a", "#ffffff"])
    );
  }
  return rocket.y > -rocket.size;
}
// Modes: hello, float, launch.
// Moves on: hello/float → launch (after 3.5 s); launch → float (after 2.4 s).
act("astronaut", "🧑~🚀 👨~🚀 👩~🚀", {
  voice: "glass",
  front: true,
  start(emoji) {
    emoji.spin = rand(-0.4, 0.4);
  },
  step(emoji, modeTime, dt, t) {
    switch (emoji.mode) {
      case "hello":
      case "float": // drifting, turning slowly, no up or down
        emoji.x += Math.sin(t * 0.4 + emoji.born) * shortSide * 0.04 * dt;
        emoji.y += Math.cos(t * 0.3 + emoji.born) * shortSide * 0.04 * dt;
        emoji.rotation = Math.sin(t * 0.5) * 0.6 + emoji.spin * modeTime * 0.1;
        if (counts(emoji, Math.floor(modeTime / 0.8))) {
          sparkle(
            emoji.x + rand(-0.5, 0.5) * shortSide * 0.4,
            emoji.y + rand(-0.5, 0.5) * shortSide * 0.4,
            "#ffffff",
            1
          );
        }
        if (modeTime > 3.5) {
          does(emoji, "launch");
        }
        break;
      case "launch":
        if (once(emoji, "rocket")) {
          const i = placeOf["🚀"];
          if (i !== undefined && drawable(i)) {
            const small = popSmall(
              emoji.x + emoji.size * 0.5,
              emoji.y + emoji.size * 0.2,
              i,
              0,
              0,
              6,
              shortSide * 0.09
            );
            small.step = stepRocket;
          }
          sound("toot", 2, 0.5 * emoji.loud, panAt(emoji.x), 0, true);
          sound("glass", 8, 0.4 * emoji.loud, panAt(emoji.x), 0.6, true);
        }
        emoji.rotation = 0.2 * Math.sin(modeTime * 2);
        if (modeTime > 1.2 && once(emoji, "planet")) {
          puff(emoji, pick(["🪐", "⭐", "🌙", "🌍"]), 1);
        }
        if (modeTime > 2.4) {
          does(emoji, "float");
        }
        break;
    }
  },
});

// ---- Firefighter: sprays water so everyone gets splashed, and rescues a kitten ----
// Modes: hello, spray, climb, down.
// Moves on: climb → spray (if that has gone), down (on getting there); down → spray (after 2.6 s).
// Its own fields: kitten.
act("firefighter", "🧑~🚒 👨~🚒 👩~🚒", {
  voice: "splash",
  front: true,
  step(emoji, modeTime, dt) {
    let tree = emoji.tree;
    let cat = emoji.kitten;
    let place;
    switch (emoji.mode) {
      case "hello":
      case "spray": // a big arc of water
        emoji.face = emoji.x < W / 2 ? 1 : -1;
        emoji.rotation = emoji.face * 0.08;
        if (modeTime > 0.3 && modeTime < 1.8 && counts(emoji, Math.floor(modeTime / 0.05))) {
          if (emoji.count === 1) {
            say(emoji, "splash", 0.6);
          }
          const i = placeOf["💧"];
          let small;
          if (drawable(i)) {
            small = popSmall(
              emoji.x + emoji.face * emoji.size * 0.4,
              emoji.y,
              i,
              emoji.face * shortSide * rand(0.6, 1.1),
              -shortSide * rand(0.5, 0.8),
              3,
              shortSide * rand(0.035, 0.05)
            );
            small.owner = emoji;
            small.step = stepDrop;
            small.rotation = 0;
          }
        }
        if (modeTime > 2.4) {
          place = spot(emoji, 0.3, 0.45);
          tree = bring(emoji, "🌳", place.x, Math.min(place.y, H * 0.45), shortSide * 0.22);
          emoji.tree = tree;
          cat = tree ? bring(emoji, pick(["🐱", "🐈"]), tree.x, tree.y - tree.size * 0.3, shortSide * 0.07) : null;
          emoji.kitten = cat;
          if (cat) {
            cat.also = function (thing, t) {
              if (!thing.toss && !thing.safe) {
                thing.rotation = 0.1 * Math.sin(t * 9);
              }
            };
          }
          does(emoji, there(cat) ? "climb" : "spray");
        }
        break;
      case "climb": // up the ladder to the kitten
        if (!there(tree) || !there(cat)) {
          does(emoji, "spray");
          break;
        }
        if (once(emoji, "ladder")) {
          const thing = bring(emoji, "🪜", tree.x - shortSide * 0.1, tree.y, shortSide * 0.14);
          if (thing) {
            thing.x = tree.x - shortSide * 0.1;
            thing.y = tree.y + tree.size * 0.15;
            thing.toss = null;
          }
        }
        emoji.lift = Math.abs(Math.sin(modeTime * 10)) * emoji.size * 0.03;
        if (go(emoji, tree.x - shortSide * 0.12, tree.y - tree.size * 0.05, 0.3, dt)) {
          toss(cat, emoji.x + emoji.size * 0.3, emoji.y + emoji.size * 0.1, 0.4, 0.05);
          cat.safe = true;
          say(emoji, "meow", 0.5);
          does(emoji, "down");
        }
        break;
      case "down": // back down, the kitten safe, and a cuddle
        if (there(cat) && !cat.toss) {
          cat.x = emoji.x + emoji.face * emoji.size * 0.3;
          cat.y = emoji.y + emoji.size * 0.15;
          cat.rotation = 0;
        }
        if (modeTime < 1) {
          emoji.y += shortSide * 0.15 * dt;
        }
        if (modeTime > 1 && once(emoji, "safe")) {
          puff(emoji, "💕", 2);
          say(emoji, "purr", 0.7);
          sparkle(emoji.x, emoji.y, "#ffe07a", 10);
        }
        if (modeTime > 2.6) {
          does(emoji, "spray");
        }
        break;
    }
  },
});

// ---- Feeding a baby: rocks the baby, gives it a bottle, and sings it to sleep ----
const LULLABY = [4, 2, 0, 2, 4, 4, 4, 2, 2, 2, 4, 7, 7];
// Modes: hello, rock, hush.
// Moves on: hello/rock → hush; hush → rock (after 2.5 s).
act("feeding", "🧑~🍼 👨~🍼 👩~🍼", {
  voice: "kalimba",
  front: true,
  step(emoji, modeTime) {
    let step;
    switch (emoji.mode) {
      case "hello":
      case "rock": // gently side to side
        emoji.rotation = 0.15 * Math.sin(modeTime * 2.2);
        emoji.dx = Math.sin(modeTime * 2.2) * emoji.size * 0.05;
        step = Math.floor(modeTime / 0.45);
        if (step < LULLABY.length && counts(emoji, step)) {
          sound("kalimba", LULLABY[step] / 2 + 1, 0.4 * emoji.loud, panAt(emoji.x), 0, true);
        }
        if (modeTime > 0.5 && once(emoji, "milk")) {
          puff(emoji, "🍼", 1);
        }
        if (modeTime > LULLABY.length * 0.45 + 0.5) {
          puff(emoji, "💤", 1);
          puff(emoji, "💕", 1);
          does(emoji, "hush");
        }
        break;
      case "hush": // still and quiet now
        emoji.asleep = true;
        emoji.rotation = 0.04 * Math.sin(modeTime * 1.5);
        if (modeTime > 2.5) {
          does(emoji, "rock");
        }
        break;
    }
  },
});

// ---- Police officer: whistles the cars to a stop and leads ducklings across ----
addVoice("whistle", 0.6, (output, frequency, t) => {
  const pitch = near(frequency, 2600);
  const oscillator = cry(output, "sine", t, 0.45, 0.25, [pitch, pitch, pitch * 0.98]);
  const lfo = audioContext.createOscillator();
  const depth = audioContext.createGain();
  lfo.frequency.value = 28;
  depth.gain.value = pitch * 0.04;
  lfo.connect(depth);
  depth.connect(oscillator.frequency);
  lfo.start(t);
  lfo.stop(t + 0.47);
});
// Modes: hello, stop, lead, wave.
// Moves on: hello/stop → lead (after 1.6 s); lead → wave (after 2.8 s); wave → stop (after 1.8 s).
act("police", "👮 👮~♂! 👮~♀!", {
  voice: "whistle",
  front: true,
  step(emoji, modeTime, dt) {
    let car = emoji.car;
    switch (emoji.mode) {
      case "hello":
      case "stop": // a car comes along, and stops for the whistle
        if (once(emoji, "car")) {
          emoji.direction = emoji.x < W / 2 ? 1 : -1;
          car = bring(emoji, pick(["🚗", "🚕", "🚙", "🚌"]), emoji.x, emoji.y, shortSide * 0.12);
          emoji.car = car;
          if (car) {
            car.x = emoji.direction > 0 ? W - car.size : car.size;
            car.y = emoji.y + emoji.size * 0.1;
            car.scaleX = emoji.direction > 0 ? 1 : -1;
            const landX = emoji.x + emoji.direction * shortSide * 0.3;
            toss(car, landX, car.y, 1.2, 0);
          }
        }
        if (modeTime > 0.9 && once(emoji, "whistle")) {
          say(emoji, "whistle", 0.6);
          emoji.face = emoji.direction;
        }
        emoji.rotation = modeTime > 0.9 ? -emoji.face * 0.15 : 0; // a hand up
        if (modeTime > 1.6) {
          emoji.brood = [];
          for (let k = 0; k < 3; k++) {
            const dropX = emoji.x - emoji.direction * (k + 1) * shortSide * 0.07;
            const thing = bring(emoji, "🐥", dropX, emoji.y + emoji.size * 0.3, shortSide * 0.065);
            if (thing) {
              thing.toss = null;
              thing.x = emoji.x - emoji.direction * (k + 1) * shortSide * 0.07;
              thing.y = emoji.y + emoji.size * 0.3;
              emoji.brood.push(thing);
            }
          }
          emoji.brood.forEach((chick, index) => {
            chick.also = function (self, now, frameTime) {
              follow(self, aheadIn(emoji.brood, index, emoji), now, frameTime);
            };
          });
          does(emoji, "lead");
        }
        break;
      case "lead": // across, with the ducklings behind
        emoji.face = -emoji.direction;
        emoji.lift = Math.abs(Math.sin(modeTime * 8)) * emoji.size * 0.04;
        emoji.y += (modeTime < 2.5 ? -1 : 0) * shortSide * 0.12 * dt;
        if (counts(emoji, Math.floor(modeTime / 0.9))) {
          say(emoji, "peep", 0.4);
        }
        if (modeTime > 2.8) {
          say(emoji, "whistle", 0.5);
          if (there(car)) {
            toss(car, emoji.direction > 0 ? 0 : W, car.y, 1.4, 0);
          }
          does(emoji, "wave");
        }
        break;
      case "wave":
        emoji.rotation = 0.2 * Math.sin(modeTime * 9);
        if (there(car) && !car.toss) {
          car.left = 0;
        }
        if (modeTime > 1.8) {
          emoji.brood.forEach((chick) => {
            if (there(chick)) {
              chick.left = 0;
            }
          });
          does(emoji, "stop");
        }
        break;
    }
  },
});

// ---- Detective: follows a trail of paw prints with a magnifying glass, and finds a puppy ----
// Modes: hello, search, found.
// Moves on: hello/search → found (on getting there); found → search (after 2.5 s).
// Its own fields: lens, trailEnd, prints.
act("detective", "🕵! 🕵!~♂! 🕵!~♀!", {
  voice: "glass",
  front: true,
  hands: true,
  start(emoji) {
    emoji.lens = bring(emoji, "🔍", emoji.x, emoji.y, shortSide * 0.07);
    if (emoji.lens) {
      emoji.lens.heldBy = emoji;
      emoji.lens.toss = null;
    }
  },
  step(emoji, modeTime, dt) {
    let k;
    let thing;
    switch (emoji.mode) {
      case "hello":
      case "search": // a trail of prints to follow
        if (once(emoji, "trail")) {
          emoji.trailEnd = spot(emoji, 0.35, 0.55);
          emoji.prints = [];
          for (k = 1; k <= 5; k++) {
            thing = bring(emoji, "🐾", emoji.x, emoji.y, shortSide * 0.05);
            if (!thing) {
              break;
            }
            thing.toss = null;
            thing.x = emoji.x + ((emoji.trailEnd.x - emoji.x) * k) / 6;
            thing.y = emoji.y + emoji.size * 0.35 + ((emoji.trailEnd.y - emoji.y) * k) / 6;
            thing.left = 0.9;
            emoji.prints.push(thing);
          }
        }
        emoji.rotation = emoji.face * 0.15;
        emoji.lift = Math.abs(Math.sin(modeTime * 6)) * emoji.size * 0.03;
        if (emoji.prints) {
          emoji.prints.forEach((print) => {
            if (
              there(print) &&
              Math.hypot(print.x - emoji.x, print.y - emoji.y - emoji.size * 0.35) < shortSide * 0.08 &&
              !print.seen
            ) {
              print.seen = true;
              poke(print);
              say(emoji, "twinkle", 0.4);
            }
          });
        }
        if (go(emoji, emoji.trailEnd.x, emoji.trailEnd.y, 0.13, dt)) {
          does(emoji, "found");
        }
        break;
      case "found": // and look who it is!
        if (once(emoji, "pup")) {
          thing = bring(
            emoji,
            pick(["🐶", "🐱", "🐰"]),
            emoji.x + emoji.face * emoji.size * 0.5,
            emoji.y + emoji.size * 0.2,
            shortSide * 0.09
          );
          if (thing) {
            thing.x = emoji.x + emoji.face * emoji.size * 0.3;
            thing.y = emoji.y;
            poke(thing);
          }
          sound("fanfare", 5, 0.5 * emoji.loud, panAt(emoji.x), 0, true);
          sparkle(emoji.x, emoji.y, "#ffe07a", 12);
          puff(emoji, "💕", 1);
        }
        emoji.lift = Math.abs(Math.sin(modeTime * 7)) * emoji.size * 0.06 * Math.max(0, 1.5 - modeTime);
        if (modeTime > 2.5) {
          (emoji.prints || []).forEach((print) => {
            if (there(print)) {
              print.left = 0;
            }
          });
          does(emoji, "search");
        }
        break;
    }
  },
});

// ---- Guard: marches stiffly back and forth to a drumbeat, and turns smartly ----
addVoice("drum", 0.4, (output, frequency, t) => {
  tone(output, "triangle", 180, t, 0.002, 0.7, 0.05, [1.3, 0.9, 0.04]);
  hiss(output, t, 0.03, 0.4, "bandpass", 1800);
});
// Modes: hello, march, turn.
// Moves on: hello/march → turn; turn → march (after 0.6 s).
act("guard", "💂 💂~♂! 💂~♀!", {
  voice: "drum",
  front: true,
  start(emoji) {
    emoji.direction = emoji.x < W / 2 ? 1 : -1;
  },
  step(emoji, modeTime, dt) {
    switch (emoji.mode) {
      case "hello":
      case "march": // left, right, left, right, no wobble
        emoji.face = emoji.direction;
        emoji.lift = Math.abs(Math.sin(modeTime * Math.PI * 2)) * emoji.size * 0.04;
        emoji.x += emoji.direction * shortSide * 0.12 * dt;
        if (counts(emoji, Math.floor(modeTime * 2))) {
          say(emoji, "drum", 0.45);
        }
        if (modeTime > 3 || atEdge(emoji, emoji.direction)) {
          does(emoji, "turn");
        }
        break;
      case "turn": // stop, a smart turn, and off the other way
        emoji.scaleX = Math.cos(clamp(modeTime / 0.4, 0, 1) * Math.PI);
        if (once(emoji, "stamp")) {
          say(emoji, "stomp", 0.5);
        }
        if (modeTime > 0.6) {
          emoji.direction = -emoji.direction;
          does(emoji, "march");
        }
        break;
    }
  },
});

// ---- Ninja: tiptoes, does a flip, and vanishes in a puff to pop up somewhere else ----
addVoice("whoosh", 0.4, (output, frequency, t) => {
  hiss(output, t, 0.08, 0.4, "bandpass", 1200);
});
// Modes: hello, tiptoe, flip, vanish.
// Moves on: hello/tiptoe → flip (after 2 s); flip → vanish; vanish → tiptoe (after 1 s).
act("ninja", "🥷", {
  voice: "whoosh",
  front: true,
  step(emoji, modeTime, dt) {
    let progress;
    switch (emoji.mode) {
      case "hello":
      case "tiptoe": // shh
        emoji.lift = Math.abs(Math.sin(modeTime * 14)) * emoji.size * 0.02;
        emoji.scaleY = 0.95;
        wander(emoji, dt, 0.18, 0.15, 0.3);
        if (modeTime > 2) {
          emoji.to = spot(emoji, 0.2, 0.35);
          does(emoji, "flip");
        }
        break;
      case "flip":
        progress = clamp(modeTime / 0.6, 0, 1);
        emoji.rotation = (emoji.to.x > emoji.x1 ? 1 : -1) * progress * TAU;
        if (once(emoji, "go")) {
          say(emoji, "whoosh", 0.6);
        }
        if (!leap(emoji, emoji.to.x, emoji.to.y, modeTime, 0.6, 0.3)) {
          break;
        }
        does(emoji, "vanish");
        break;
      case "vanish": // poof, and over there now
        if (modeTime < 0.4) {
          emoji.scaleY = Math.max(0.05, 1 - modeTime / 0.4);
          emoji.scaleX = emoji.scaleY;
          break;
        }
        if (once(emoji, "poof")) {
          sparkle(emoji.x, emoji.y, "#d0d0e0", 16);
          say(emoji, "pop", 0.5);
          const place = spot(emoji, 0.3, 0.6);
          emoji.x = place.x;
          emoji.y = place.y;
          sparkle(emoji.x, emoji.y, "#d0d0e0", 16);
        }
        emoji.scaleY = Math.min(1, (modeTime - 0.4) / 0.3);
        emoji.scaleX = emoji.scaleY;
        if (modeTime > 1) {
          does(emoji, "tiptoe");
        }
        break;
    }
  },
});

// ---- Builder: stacks bricks one on another, and the pile becomes a little house ----
// Modes: hello, stack, house.
// Moves on: hello → stack (after 0.4 s); stack → house (after 2.8 s); house → hello (after 3.4 s).
// Its own fields: site, bricks.
act("builder", "👷 👷~♂! 👷~♀!", {
  voice: "block",
  front: true,
  step(emoji, modeTime, dt) {
    let step;
    let thing;
    switch (emoji.mode) {
      case "hello":
        if (modeTime > 0.4) {
          emoji.site = {
            x: insideX(emoji.x + emoji.face * emoji.size * 0.7, shortSide * 0.1),
            y: emoji.y + emoji.size * 0.35,
          };
          emoji.bricks = [];
          does(emoji, "stack");
        }
        break;
      case "stack": // one, two, three, four
        step = Math.floor(modeTime / 0.6);
        emoji.rotation = -emoji.face * 0.15 * Math.abs(Math.sin((modeTime * Math.PI) / 0.6));
        if (step < 4 && counts(emoji, step)) {
          thing = bring(emoji, "🧱", emoji.x, emoji.y, shortSide * 0.07);
          if (thing) {
            toss(thing, emoji.site.x, emoji.site.y - step * shortSide * 0.055, 0.4, 0.1);
            emoji.bricks.push(thing);
            say(emoji, "block", 0.5);
          }
        }
        if (modeTime > 2.8) {
          does(emoji, "house");
        }
        break;
      case "house": // ta-da
        if (once(emoji, "house")) {
          emoji.bricks.forEach((brick, k) => {
            if (!there(brick)) {
              return;
            }
            if (k) {
              brick.left = 0;
            } else {
              turnInto(brick, pick(["🏠", "🏡"]));
              brick.size = shortSide * 0.13;
              toss(brick, emoji.site.x, emoji.site.y - shortSide * 0.06, 0.3, 0.05);
            }
          });
          sound("fanfare", 4, 0.45 * emoji.loud, panAt(emoji.x), 0, true);
          sparkle(emoji.site.x, emoji.site.y - shortSide * 0.08, "#ffe07a", 12);
        }
        emoji.lift = Math.abs(Math.sin(modeTime * 7)) * emoji.size * 0.05 * Math.max(0, 1.4 - modeTime);
        if (modeTime > 2.4) {
          emoji.bricks.forEach((brick) => {
            if (there(brick)) {
              brick.left = 0;
            }
          });
          stroll(emoji, modeTime, dt);
          if (modeTime > 3.4) {
            does(emoji, "hello");
          }
        }
        break;
    }
  },
});

// ---- Baby: crawls about, claps, and giggles at a teddy ----
addVoice("giggle", 0.7, (output, frequency, t) => {
  const pitch = near(frequency, 900);
  for (let k = 0; k < 5; k++) {
    cry(output, "sine", t + k * 0.11, 0.08, 0.35, [pitch * (1.2 - k * 0.05), pitch * 0.95]);
  }
});
// Modes: hello, crawl, clap.
// Moves on: hello/crawl → clap (on getting there or after 4 s); clap → crawl (after 2.6 s).
// Its own fields: teddy.
act("baby", "👶", {
  voice: "giggle",
  front: true,
  start(emoji) {
    emoji.size *= 0.85;
    const place = spot(emoji, 0.2, 0.3);
    emoji.teddy = bring(emoji, pick(["🧸", "🦆", "🧸"]), place.x, place.y, shortSide * 0.08);
  },
  step(emoji, modeTime, dt) {
    const teddy = emoji.teddy;
    switch (emoji.mode) {
      case "hello":
      case "crawl": // hands and knees
        emoji.rotation = 0.1 * Math.sin(modeTime * 7);
        emoji.lift = Math.abs(Math.sin(modeTime * 7)) * emoji.size * 0.03;
        if (atFood(emoji, teddy, 0.12, dt) || modeTime > 4) {
          does(emoji, "clap");
        }
        break;
      case "clap": // clap, clap, and a giggle
        emoji.scaleX = 1 + 0.05 * Math.abs(Math.sin(modeTime * 14));
        if (counts(emoji, Math.floor(modeTime / 0.3)) && emoji.count < 5) {
          say(emoji, "clap", 0.35);
        }
        if (modeTime > 1.5 && once(emoji, "giggle")) {
          say(emoji, "giggle", 0.6);
          if (there(teddy)) {
            poke(teddy);
          }
          puff(emoji, "💕", 1);
        }
        if (modeTime > 2.6) {
          if (there(teddy)) {
            const place = spot(teddy, 0.2, 0.3);
            toss(teddy, place.x, place.y, 0.8, 0.2, 6);
          }
          does(emoji, "crawl");
        }
        break;
    }
  },
});

// ---- Child: blows bubbles, bounces a ball, or flies a kite ----
function stepKite(kite, t, dt) {
  // tugs about high up, on a string from its owner
  const owner = kite.owner;
  if (owner.end || owner.gone || !owner.kiteOn) {
    return false;
  }
  kite.x +=
    (owner.x + owner.face * shortSide * 0.25 + Math.sin(t * 1.3) * shortSide * 0.08 - kite.x) * Math.min(1, dt * 2);
  kite.y += (owner.y - shortSide * 0.35 + Math.sin(t * 2.1) * shortSide * 0.04 - kite.y) * Math.min(1, dt * 2);
  kite.rotation = 0.3 * Math.sin(t * 2);
  if (Math.random() < 0.5) {
    dot(
      owner.x + (kite.x - owner.x) * Math.random(),
      owner.y - owner.size * 0.2 + (kite.y - owner.y + owner.size * 0.2) * Math.random(),
      0,
      0,
      0.15,
      shortSide * 0.004,
      "#ffffff"
    );
  }
  return true;
}

// ---- People get hungry too: something to eat, bite by bite, like the animals ----
const PEOPLE_FOOD = {
  kid: ["🍦", "🍪", "🧁", "🍩", "🍭", "🍉"],
  grownup: ["🍕", "🍔", "🥪", "🌮", "🍝", "🥗"],
  elder: ["🥧", "🍰", "🍪", "🍲", "🥐", "🍞"],
};

// Modes: hello, skip, snack, bubbles, ball, kite.
// Moves on: bubbles → skip (after 3 s); ball → skip (after 3.4 s); kite → skip (after 4 s).
// Its own fields: kiteOn.
act("kid", "🧒 👦 👧", {
  voice: "giggle",
  front: true,
  hands: true,
  step(emoji, modeTime, dt) {
    let ball = emoji.ball;
    let small;
    switch (emoji.mode) {
      case "hello":
      case "skip": // skipping along
        emoji.lift = Math.abs(Math.sin(modeTime * 6)) * emoji.size * 0.1;
        wander(emoji, dt, 0.2, 0.2, 0.4);
        if (modeTime > 1.5) {
          does(emoji, pick(["bubbles", "ball", "kite", "snack"]));
        }
        break;
      case "snack":
        snack(emoji, modeTime, PEOPLE_FOOD.kid, "skip");
        break;
      case "bubbles":
        emoji.rotation = 0.06 * Math.sin(modeTime * 3);
        if (counts(emoji, Math.floor(modeTime / 0.35)) && modeTime < 2.5) {
          puff(emoji, "🫧", 2);
        }
        if (once(emoji, "pop")) {
          say(emoji, "pop", 0.4);
        }
        if (modeTime > 3) {
          does(emoji, "skip");
        }
        break;
      case "ball": // bounce, bounce, catch
        if (once(emoji, "ball")) {
          ball = bring(emoji, pick(["🏐", "⚽", "🏀", "🎾"]), emoji.x, emoji.y, shortSide * 0.07);
          emoji.ball = ball;
        }
        if (there(ball) && !ball.toss) {
          const landX = emoji.x + emoji.face * emoji.size * 0.42;
          toss(ball, landX, emoji.y + emoji.size * 0.2, 0.6, 0.2, 5);
          if (modeTime > 0.2) {
            say(emoji, "boing", 0.35);
          }
        }
        emoji.lift = Math.abs(Math.sin(modeTime * 5.2)) * emoji.size * 0.03;
        if (modeTime > 3.4) {
          if (there(ball)) {
            ball.left = 0;
          }
          does(emoji, "skip");
        }
        break;
      case "kite": // up it goes, tugging on its string
        if (once(emoji, "kite")) {
          const i = placeOf["🪁"];
          emoji.kiteOn = true;
          if (i !== undefined && drawable(i)) {
            small = popSmall(emoji.x, emoji.y, i, 0, 0, 60, shortSide * 0.1);
            small.owner = emoji;
            small.step = stepKite;
            small.rotation = 0;
          }
          say(emoji, "giggle", 0.5);
        }
        emoji.rotation = emoji.face * 0.1 + 0.05 * Math.sin(modeTime * 3);
        wander(emoji, dt, 0.08, 0.15, 0.3);
        if (modeTime > 4) {
          emoji.kiteOn = false;
          does(emoji, "skip");
        }
        break;
    }
  },
});

// ---- Grown-up: waves hello to someone, plays catch with another person, dances, and has a bite ----
// Modes: hello, wave, catch, dance, snack.
// Moves on: hello/wave → catch, dance; catch → dance.
act(
  "grownup",
  "🧑 👱 👨 🧔 🧔~♂! 🧔~♀! 👨~🦰 👨~🦱 👨~🦳 👨~🦲 👩 👩~🦰 🧑~🦰 👩~🦱 🧑~🦱 " +
    "👩~🦳 🧑~🦳 👩~🦲 🧑~🦲 👱~♀! 👱~♂! 👳 👳~♂! 👳~♀! 👲 🧕",
  {
    voice: "kalimba",
    front: true,
    step(emoji, modeTime, dt) {
      let pal = emoji.pal;
      const ball = emoji.ball;
      let distance;
      switch (emoji.mode) {
        case "hello":
        case "wave": // hello there!
          emoji.rotation = 0.12 * Math.sin(modeTime * 9);
          if (once(emoji, "hi")) {
            puff(emoji, "👋", 1);
            pal = nearest(emoji, others(emoji));
            if (pal) {
              poke(pal);
              emoji.face = pal.x > emoji.x ? 1 : -1;
            }
          }
          if (modeTime > 1.4) {
            pal = nearest(
              emoji,
              others(emoji, "grownup").filter((x) => {
                return !x.pal;
              })
            );
            if (pal) {
              emoji.pal = pal;
              pal.pal = emoji;
              emoji.ball = bring(emoji, pick(["🏐", "🥏", "⚽"]), emoji.x, emoji.y, shortSide * 0.07);
              does(emoji, "catch");
              does(pal, "catch");
            } else {
              does(emoji, "dance");
            }
          }
          break;
        case "catch": // back and forth between two people
          if (!pal || pal.end || pal.gone || modeTime > 6) {
            if (pal) {
              pal.pal = null;
            }
            emoji.pal = null;
            if (there(ball)) {
              ball.left = 0;
            }
            does(emoji, "dance");
            break;
          }
          emoji.face = pal.x > emoji.x ? 1 : -1;
          if (Math.abs(pal.x - emoji.x) < shortSide * 0.35) {
            emoji.x += sideOf(emoji, pal) * shortSide * 0.2 * dt;
          }
          if (there(ball) && !ball.toss) {
            // whoever has it throws it to the other
            if (Math.hypot(ball.x - emoji.x, ball.y - emoji.y) < Math.hypot(ball.x - pal.x, ball.y - pal.y)) {
              distance = pal;
            } else {
              distance = emoji;
            }
            toss(ball, distance.x, distance.y - distance.size * 0.1, 0.8, 0.25, 8);
            say(emoji, "boing", 0.35);
          }
          break;
        case "dance": // a happy little jig
          emoji.rotation = 0.18 * Math.sin(modeTime * 8);
          emoji.lift = Math.abs(Math.sin(modeTime * 8)) * emoji.size * 0.06;
          emoji.scaleX = Math.sin(modeTime * 2) > 0 ? 1 : -1;
          if (counts(emoji, Math.floor(modeTime / 0.4))) {
            sound("kalimba", [4, 6, 5, 7, 4, 2][emoji.count % 6], 0.35 * emoji.loud, panAt(emoji.x), 0, true);
          }
          if (modeTime > 2.5) {
            does(emoji, Math.random() < 0.4 ? "snack" : "wave");
          }
          break;
        case "snack":
          snack(emoji, modeTime, PEOPLE_FOOD.grownup, "wave");
          break;
      }
    },
  }
);

// ---- Grandparent: hands round cookies, scatters crumbs for the birds, and has a slice of pie ----
// Modes: hello, amble, snack, cookies, birds.
// Moves on: cookies → amble (after 2.5 s); birds → amble (after 4 s).
// Its own fields: flock, chirpAt.
act("elder", "🧓 👴 👵", {
  voice: "bell",
  front: true,
  step(emoji, modeTime, dt, t) {
    let step;
    switch (emoji.mode) {
      case "hello":
      case "amble": // slow and steady
        emoji.rotation = 0.05 * Math.sin(modeTime * 4);
        wander(emoji, dt, 0.08, 0.15, 0.3);
        if (modeTime > 2) {
          does(emoji, pick(["cookies", "birds", "snack"]));
        }
        break;
      case "snack":
        snack(emoji, modeTime, PEOPLE_FOOD.elder, "amble");
        break;
      case "cookies": // one for everyone
        if (once(emoji, "list")) {
          emoji.list = others(emoji).slice(0, 5);
        }
        step = Math.floor(modeTime / 0.4);
        if (step < emoji.list.length && counts(emoji, step)) {
          giveStar(emoji, emoji.list[step], "🍪");
          sound("bell", 4 + step, 0.3 * emoji.loud, panAt(emoji.x), 0, true);
        }
        if (!emoji.list.length && once(emoji, "own")) {
          puff(emoji, "🍪", 2);
        }
        if (modeTime > 2.5) {
          does(emoji, "amble");
        }
        break;
      case "birds": // crumbs, and the little birds come hopping
        if (once(emoji, "birds")) {
          emoji.flock = [];
          for (let k = 0; k < 3; k++) {
            const place = spot(emoji, 0.15, 0.3);
            const thing = bring(
              emoji,
              pick(["🐦", "🕊️", "🐤"]),
              emoji.x + rand(-1, 1) * shortSide * 0.5,
              emoji.y - shortSide * 0.4,
              shortSide * 0.06
            );
            if (thing) {
              toss(thing, place.x, place.y, 1.2, 0.15);
              thing.also = function (self, now) {
                if (!self.toss) {
                  self.lift = Math.abs(Math.sin(now * 12 + self.born * 7)) * shortSide * 0.012;
                  self.rotation = 0.3 * Math.max(0, Math.sin(now * 5 + self.born * 3));
                }
              };
              emoji.flock.push(thing);
            }
          }
        }
        emoji.rotation = emoji.face * 0.1 * Math.abs(Math.sin(modeTime * 5));
        if (counts(emoji, Math.floor(modeTime / 0.3)) && modeTime < 1.5) {
          dot(
            emoji.x + emoji.face * emoji.size * 0.4,
            emoji.y + emoji.size * 0.2,
            rand(-0.1, 0.1) * shortSide,
            shortSide * 0.15,
            0.6,
            shortSide * 0.006,
            "#e8c890"
          );
        }
        if (modeTime > 1.5 && !(t - emoji.chirpAt < 0.9)) {
          emoji.chirpAt = t;
          sound("chirp", randInt(5, 9), 0.25 * emoji.loud, panAt(emoji.x), 0, true);
        }
        if (modeTime > 4) {
          emoji.flock.forEach((bird) => {
            if (there(bird)) {
              bird.left = 0;
            }
          });
          does(emoji, "amble");
        }
        break;
    }
  },
});

// ---- People with a gesture: each acts it out ----
// A frown or a pout cheers up when hearts float in; "no" turns into "OK";
// a raised hand hops for a star; a bow is bowed back to; a shrug finds an idea.
// Swaps a person for the same person making another gesture.
function regesture(emoji, from, to) {
  if (!swapTo(emoji, ALL[emoji.index].glyph.replace(from, to))) {
    return false;
  }
  poke(emoji);
  return true;
}
// Modes: hello, glum, nope, joy, give, me, sign, bow, think, stroll.
// Moves on: glum → joy; nope → joy; joy → stroll (after 2 s); give → stroll (after 2 s); me → stroll (after 2.8
//   s); sign → stroll (after 2.6 s); bow → stroll (after 2 s); think → stroll (after 2.6 s); stroll → hello
//   (after 2 s).
act(
  "gesture",
  "🙍 🙍~♂! 🙍~♀! 🙎 🙎~♂! 🙎~♀! 🙅 🙅~♂! 🙅~♀! 🙆 🙆~♂! 🙆~♀! 💁 💁~♂! 💁~♀! 🙋 " +
    "🙋~♂! 🙋~♀! 🧏 🧏~♂! 🧏~♀! 🙇 🙇~♂! 🙇~♀! 🤦 🤦~♂! 🤦~♀! 🤷 🤷~♂! 🤷~♀!",
  {
    voice: "kalimba",
    front: true,
    start(emoji) {
      emoji.kind = Array.from(ALL[emoji.index].glyph)[0];
    },
    step(emoji, modeTime, dt, t) {
      let other;
      const kind = emoji.kind;
      switch (emoji.mode) {
        case "hello": {
          if (modeTime < 0.5) {
            break;
          }
          let nextMode;
          if (kind === "🙍" || kind === "🙎") {
            nextMode = "glum";
          } else if (kind === "🙅") {
            nextMode = "nope";
          } else if (kind === "🙆") {
            nextMode = "joy";
          } else if (kind === "💁") {
            nextMode = "give";
          } else if (kind === "🙋") {
            nextMode = "me";
          } else if (kind === "🧏") {
            nextMode = "sign";
          } else if (kind === "🙇") {
            nextMode = "bow";
          } else {
            nextMode = "think";
          }
          does(emoji, nextMode);
          break;
        }
        case "glum": // hearts float over, and the frown turns upside down
          emoji.scaleY = 0.96;
          emoji.rotation = 0.03 * Math.sin(modeTime * 2);
          if (counts(emoji, Math.floor(modeTime / 0.5)) && modeTime > 0.6 && modeTime < 2) {
            const heart = {
              x: emoji.x + rand(-0.4, 0.4) * emoji.size,
              y: emoji.y + emoji.size * 0.4,
              size: emoji.size * 0.5,
            };
            puff(heart, "💕", 1);
          }
          if (modeTime > 2.4 && regesture(emoji, kind, "🙆")) {
            emoji.kind = "🙆";
            sound("glass", 8, 0.5 * emoji.loud, panAt(emoji.x), 0, true);
            does(emoji, "joy");
          } else if (modeTime > 2.4) {
            does(emoji, "joy");
          }
          break;
        case "nope": // shakes its head no, no, no... oh, OK!
          emoji.rotation = 0.15 * Math.sin(modeTime * 18) * (modeTime < 1.4 ? 1 : 0);
          if (modeTime > 1.6 && regesture(emoji, kind, "🙆")) {
            emoji.kind = "🙆";
            does(emoji, "joy");
          } else if (modeTime > 1.6) {
            does(emoji, "joy");
          }
          break;
        case "joy": // big happy jumps
          emoji.lift = Math.abs(Math.sin(modeTime * 6)) * emoji.size * 0.18;
          if (counts(emoji, Math.floor((modeTime * 6) / Math.PI))) {
            sound("boing", 4 + (emoji.count % 4), 0.45 * emoji.loud, panAt(emoji.x), 0, true);
            sparkle(emoji.x, emoji.y - emoji.size * 0.5, "#ffe07a", 4);
          }
          if (modeTime > 2) {
            does(emoji, "stroll");
          }
          break;
        case "give": // here, this is for you
          other = nearest(emoji, others(emoji));
          if (once(emoji, "gift")) {
            if (other) {
              giveStar(emoji, other, pick(["🌸", "🎁", "🍪", "🎈"]));
            } else {
              puff(emoji, "🌸", 1);
            }
            sound("bell", 6, 0.4 * emoji.loud, panAt(emoji.x), 0, true);
          }
          emoji.rotation = emoji.face * 0.08;
          if (modeTime > 2) {
            does(emoji, "stroll");
          }
          break;
        case "me": // me! me! pick me!
          emoji.lift = Math.abs(Math.sin(modeTime * 9)) * emoji.size * 0.08;
          emoji.rotation = 0.1 * Math.sin(modeTime * 9);
          if (modeTime > 1.6 && once(emoji, "star")) {
            giveStar(emoji, emoji, "⭐");
            sound("glass", 9, 0.4 * emoji.loud, panAt(emoji.x), 0, true);
          }
          if (modeTime > 2.8) {
            does(emoji, "stroll");
          }
          break;
        case "sign": // a wave, and "I love you" in sign
          emoji.rotation = 0.1 * Math.sin(modeTime * 8);
          if (once(emoji, "wave")) {
            puff(emoji, "👋", 1);
          }
          if (modeTime > 1 && once(emoji, "love")) {
            puff(emoji, "🤟", 1);
            puff(emoji, "💕", 1);
            sound("glass", 7, 0.4 * emoji.loud, panAt(emoji.x), 0, true);
          }
          if (modeTime > 2.6) {
            does(emoji, "stroll");
          }
          break;
        case "bow": // a deep bow, and the nearest one bows back
          other = nearest(emoji, others(emoji));
          emoji.rotation = (other && sideOf(other, emoji)) * 0.4 * Math.sin(clamp(modeTime / 1.4, 0, 1) * Math.PI);
          if (modeTime > 0.7 && once(emoji, "back") && other) {
            other.pokeAt = t + 0.3;
            sound("bell", 5, 0.35 * emoji.loud, panAt(emoji.x), 0, true);
          }
          if (modeTime > 2) {
            does(emoji, "stroll");
          }
          break;
        case "think": // a shrug, a think, and an idea!
          emoji.scaleY = 1 + 0.08 * Math.abs(Math.sin(modeTime * 7)) * (modeTime < 0.9 ? 1 : 0);
          if (once(emoji, "q")) {
            puff(emoji, "❓", 1);
          }
          if (modeTime > 1.5 && once(emoji, "idea")) {
            puff(emoji, "💡", 1);
            sound("glass", 9, 0.45 * emoji.loud, panAt(emoji.x), 0, true);
            poke(emoji);
          }
          if (modeTime > 2.6) {
            does(emoji, "stroll");
          }
          break;
        case "stroll":
          stroll(emoji, modeTime, dt, 0.12);
          if (modeTime > 2) {
            does(emoji, "hello");
          }
          break;
      }
    },
  }
);

// ---- Royals: a slow royal wave, a sparkle of the crown, and a twirl ----
// Modes: hello, wave, twirl.
// Moves on: hello/wave → twirl (after 2 s); twirl → wave (after 2.1 s).
act("royal", "🫅 🤴 👸", {
  voice: "fanfare",
  front: true,
  step(emoji, modeTime, dt) {
    switch (emoji.mode) {
      case "hello":
      case "wave": // a slow, gracious wave
        emoji.rotation = 0.08 * Math.sin(modeTime * 3);
        if (once(emoji, "crown")) {
          sparkle(emoji.x, emoji.y - emoji.size * 0.5, "#ffe07a", 12);
          sound("fanfare", 5, 0.4 * emoji.loud, panAt(emoji.x), 0, true);
        }
        if (modeTime > 2) {
          does(emoji, "twirl");
        }
        break;
      case "twirl": // round and round, light on the toes
        emoji.scaleX = Math.cos(modeTime * 9);
        emoji.lift = Math.abs(Math.sin(modeTime * 4.5)) * emoji.size * 0.05;
        if (counts(emoji, Math.floor(modeTime / 0.35))) {
          sound("bell", 4 + (emoji.count % 5), 0.3 * emoji.loud, panAt(emoji.x), 0, true);
        }
        wander(emoji, dt, 0.1, 0.15, 0.3);
        if (modeTime > 2.1) {
          does(emoji, "wave");
        }
        break;
    }
  },
});

// ---- Wedding: a dance, a bow, and the bouquet thrown for someone to catch ----
// Modes: hello, dance, bouquet, bow.
// Moves on: bouquet → dance (after 2.5 s); bow → dance (after 1.3 s).
// Its own fields: veil, catcher.
act("wedding", "🤵 🤵~♂! 🤵~♀! 👰 👰~♂! 👰~♀!", {
  voice: "bell",
  front: true,
  start(emoji) {
    emoji.veil = Array.from(ALL[emoji.index].glyph)[0] === "👰";
  },
  step(emoji, modeTime, dt) {
    let other;
    switch (emoji.mode) {
      case "hello":
      case "dance": // a slow waltz, one two three
        emoji.rotation = 0.12 * Math.sin(modeTime * Math.PI * 1.4);
        emoji.lift = Math.abs(Math.sin(modeTime * Math.PI * 1.4)) * emoji.size * 0.04;
        if (counts(emoji, Math.floor(modeTime / 0.72))) {
          sound("bell", [4, 6, 7][emoji.count % 3], 0.3 * emoji.loud, panAt(emoji.x), 0, true);
        }
        wander(emoji, dt, 0.08, 0.15, 0.3);
        if (modeTime > 3) {
          does(emoji, emoji.veil ? "bouquet" : "bow");
        }
        break;
      case "bouquet": // up and over, to whoever is closest
        if (once(emoji, "throw")) {
          other = nearest(emoji, others(emoji));
          const thing = bring(emoji, "💐", emoji.x, emoji.y - emoji.size * 0.3, shortSide * 0.09);
          if (thing) {
            let to;
            if (other) {
              to = { x: other.x, y: other.y - other.size * 0.3 };
            } else {
              to = spot(emoji, 0.3, 0.5);
            }
            toss(thing, to.x, to.y, 1.1, 0.4, 8);
          }
          emoji.catcher = other;
          say(emoji, "boing", 0.5);
        }
        emoji.rotation = -emoji.face * 0.25 * Math.sin(clamp(modeTime / 0.5, 0, 1) * Math.PI);
        if (modeTime > 1.2 && once(emoji, "caught")) {
          if (emoji.catcher && !emoji.catcher.gone) {
            poke(emoji.catcher);
            puff(emoji.catcher, "💕", 2);
            sound("glass", 8, 0.45 * emoji.loud, panAt(emoji.catcher.x), 0, true);
          }
        }
        if (modeTime > 2.5) {
          does(emoji, "dance");
        }
        break;
      case "bow":
        emoji.rotation = 0.3 * Math.sin(clamp(modeTime / 1, 0, 1) * Math.PI);
        if (once(emoji, "heart")) {
          puff(emoji, "💕", 1);
        }
        if (modeTime > 1.3) {
          does(emoji, "dance");
        }
        break;
    }
  },
});

// ---- Expecting and nursing: a gentle sway, a hum, and hearts ----
// Modes: hello, sway, rest.
// Moves on: hello/sway → rest (after 3.6 s); rest → sway (after 2.4 s).
act("expecting", "🤰 🫃 🫄 🤱", {
  voice: "hum",
  front: true,
  step(emoji, modeTime, dt, t) {
    emoji.rotation = 0.08 * Math.sin(t * 1.6);
    emoji.dx = Math.sin(t * 1.6) * emoji.size * 0.03;
    switch (emoji.mode) {
      case "hello":
      case "sway":
        if (counts(emoji, Math.floor(modeTime / 1.2))) {
          const target = { x: emoji.x, y: emoji.y + emoji.size * 0.3, size: emoji.size * 0.4 };
          puff(target, "💕", 1);
        }
        if (modeTime > 0.5 && once(emoji, "hum")) {
          say(emoji, "hum", 0.5);
        }
        if (modeTime > 3.6) {
          does(emoji, "rest");
        }
        break;
      case "rest": // quiet and cosy
        emoji.asleep = true;
        if (once(emoji, "z")) {
          puff(emoji, pick(["💤", "🌙", "💕"]), 1);
        }
        if (modeTime > 2.4) {
          does(emoji, "sway");
        }
        break;
    }
  },
});

// ---- Angel: floats gently about with a glow, and sprinkles stars on the others ----
// Modes: hello, float, stars.
// Moves on: hello/float → stars (after 2.5 s); stars → float (after 2.4 s).
act("angel", "👼", {
  voice: "glass",
  front: true,
  step(emoji, modeTime, dt, t) {
    emoji.lift = Math.sin(t * 1.8 + emoji.born) * shortSide * 0.03;
    if (Math.random() < 0.15) {
      sparkle(emoji.x + rand(-0.3, 0.3) * emoji.size, emoji.y - emoji.size * 0.5, "#fff6b0", 1);
    }
    switch (emoji.mode) {
      case "hello":
      case "float":
        wander(emoji, dt, 0.1, 0.2, 0.4);
        emoji.rotation = 0.06 * Math.sin(t * 1.3);
        if (modeTime > 2.5) {
          does(emoji, "stars");
        }
        break;
      case "stars": {
        if (once(emoji, "list")) {
          emoji.list = others(emoji).slice(0, 5);
        }
        const step = Math.floor(modeTime / 0.35);
        if (step < emoji.list.length && counts(emoji, step)) {
          giveStar(emoji, emoji.list[step], pick(["⭐", "✨", "🌟"]));
          sound("glass", 6 + step, 0.3 * emoji.loud, panAt(emoji.x), 0, true);
        }
        if (!emoji.list.length && once(emoji, "own")) {
          puff(emoji, "✨", 2);
        }
        if (modeTime > 2.4) {
          does(emoji, "float");
        }
        break;
      }
    }
  },
});

// ---- Santa: jingle bells, a jolly bounce, and a present for everyone ----
addVoice("jingle", 0.7, (output, frequency, t) => {
  for (let k = 0; k < 8; k++) {
    tone(output, "sine", 2600 + (k % 3) * 400, t + k * 0.05 + Math.random() * 0.02, 0.002, 0.15, 0.05);
  }
});
// Modes: hello, jolly, gifts.
// Moves on: hello/jolly → gifts (after 2.2 s); gifts → jolly (after 2.6 s).
act("santa", "🎅 🤶 🧑~🎄", {
  voice: "jingle",
  front: true,
  step(emoji, modeTime, dt) {
    switch (emoji.mode) {
      case "hello":
      case "jolly": // ho ho ho!
        emoji.lift = Math.abs(Math.sin(modeTime * 7)) * emoji.size * 0.06;
        if (counts(emoji, Math.floor(modeTime / 0.7))) {
          say(emoji, "jingle", 0.5);
        }
        if (Math.random() < 0.1) {
          sparkle(emoji.x + rand(-1, 1) * shortSide * 0.3, emoji.y - shortSide * 0.3, "#ffffff", 1);
        }
        wander(emoji, dt, 0.12, 0.2, 0.4);
        if (modeTime > 2.2) {
          does(emoji, "gifts");
        }
        break;
      case "gifts": {
        // one for you, and you, and you
        if (once(emoji, "list")) {
          emoji.list = others(emoji).slice(0, 6);
        }
        const step = Math.floor(modeTime / 0.35);
        if (step < emoji.list.length && counts(emoji, step)) {
          giveStar(emoji, emoji.list[step], "🎁");
          sound("bell", 4 + step, 0.35 * emoji.loud, panAt(emoji.x), 0, true);
        }
        if (!emoji.list.length && once(emoji, "own")) {
          const place = spot(emoji, 0.15, 0.3);
          bring(emoji, "🎁", place.x, place.y, shortSide * 0.08);
        }
        if (modeTime > 2.6) {
          does(emoji, "jolly");
        }
        break;
      }
    }
  },
});

// ---- Superhero: flies across in swoops, then lands in a strong, proud pose ----
// Modes: hello, pose, fly, land.
// Moves on: hello/pose → fly (after 1.5 s); fly → land; land → pose (after 1 s).
act("superhero", "🦸 🦸~♂! 🦸~♀!", {
  voice: "whoosh",
  front: true,
  step(emoji, modeTime, dt, t) {
    let progress;
    switch (emoji.mode) {
      case "hello":
      case "pose": // hands on hips, chin up
        emoji.scaleY = 1.05;
        emoji.scaleX = 1.05;
        if (once(emoji, "pose")) {
          sparkle(emoji.x, emoji.y, "#ffe07a", 10);
          sound("fanfare", 6, 0.4 * emoji.loud, panAt(emoji.x), 0, true);
        }
        if (modeTime > 1.5) {
          emoji.direction = emoji.x < W / 2 ? 1 : -1;
          does(emoji, "fly");
        }
        break;
      case "fly": // up, up and away
        progress = Math.min(1, modeTime / 0.3);
        emoji.rotation = (emoji.direction * progress * Math.PI) / 2;
        emoji.x += emoji.direction * shortSide * 0.6 * dt * progress;
        emoji.lift = Math.sin(modeTime * 3) * shortSide * 0.08;
        if (once(emoji, "off")) {
          say(emoji, "whoosh", 0.6);
        }
        if (Math.random() < 0.5) {
          dot(
            emoji.x - emoji.direction * emoji.size * 0.5,
            emoji.y - emoji.lift,
            -emoji.direction * shortSide * 0.1,
            0,
            0.5,
            shortSide * 0.01,
            pick(RAINBOW)
          );
        }
        if (atEdge(emoji, emoji.direction) || modeTime > 2.5) {
          poke(emoji);
          does(emoji, "land");
        }
        break;
      case "land":
        emoji.rotation = ((emoji.direction * Math.PI) / 2) * Math.max(0, 1 - modeTime / 0.3);
        if (modeTime > 0.3 && once(emoji, "thud")) {
          say(emoji, "stomp", 0.6);
          others(emoji).forEach((other) => {
            if (Math.hypot(other.x - emoji.x, other.y - emoji.y) < shortSide * 0.4) {
              other.joltAt = t;
            }
          });
          puff(emoji, "👍", 1);
        }
        if (modeTime > 1) {
          does(emoji, "pose");
        }
        break;
    }
  },
});

// ---- Wizard: waves a wand, and the little things close by turn into flowers and butterflies ----
// Modes: hello, walk, spell.
// Moves on: hello/walk → spell (after 1.5 s); spell → walk (after 2 s).
// Its own fields: wand.
act("wizard", "🧙 🧙~♂! 🧙~♀!", {
  voice: "shimmer",
  front: true,
  hands: true,
  start(emoji) {
    emoji.wand = bring(emoji, "🪄", emoji.x, emoji.y, shortSide * 0.07);
    if (emoji.wand) {
      emoji.wand.heldBy = emoji;
      emoji.wand.toss = null;
    }
  },
  step(emoji, modeTime, dt) {
    switch (emoji.mode) {
      case "hello":
      case "walk":
        stroll(emoji, modeTime, dt, 0.1);
        if (modeTime > 1.5) {
          does(emoji, "spell");
        }
        break;
      case "spell": // a swish, a swirl of sparkles, and...
        if (there(emoji.wand)) {
          emoji.wand.rotation = Math.sin(modeTime * 10) * 0.8;
        }
        if (modeTime < 1 && counts(emoji, Math.floor(modeTime / 0.05))) {
          const angle = modeTime * 12;
          dot(
            emoji.x + Math.cos(angle) * shortSide * 0.2,
            emoji.y + Math.sin(angle) * shortSide * 0.12,
            0,
            -shortSide * 0.05,
            0.8,
            shortSide * 0.01,
            pick(RAINBOW)
          );
        }
        if (modeTime > 1 && once(emoji, "poof")) {
          // ...the little things nearby change
          say(emoji, "shimmer", 0.6);
          smalls.forEach((small) => {
            if (small.step || small.show || Math.hypot(small.x - emoji.x, small.y - emoji.y) > shortSide * 0.45) {
              return;
            }
            turnInto(small, pick(["🌸", "🌼", "🦋", "⭐", "🌷"]));
            sparkle(small.x, small.y, "#fff6b0", 4);
          });
        }
        if (modeTime > 2) {
          does(emoji, "walk");
        }
        break;
    }
  },
});

// ---- Fairy: flutters about, and her sparkly dust makes buds bloom ----
// Modes: hello, flit, bloom.
// Moves on: hello/flit → flit (after 3 s), bloom (on getting there); bloom → flit (after 1 s).
// Its own fields: buds, bud.
act("fairy", "🧚 🧚~♂! 🧚~♀!", {
  voice: "twinkle",
  front: true,
  start(emoji) {
    emoji.size *= 0.85;
    emoji.buds = [];
    for (let k = 0; k < 3; k++) {
      const place = spot(emoji, 0.25, 0.45);
      const thing = bring(emoji, "🌱", place.x, place.y, shortSide * 0.07);
      if (thing) {
        emoji.buds.push(thing);
      }
    }
  },
  step(emoji, modeTime, dt, t) {
    let bud;
    emoji.scaleX = 1 - 0.12 * Math.abs(Math.sin(t * 14)); // wings
    emoji.lift = Math.sin(t * 3) * shortSide * 0.03;
    if (Math.random() < 0.3) {
      dot(
        emoji.x + rand(-0.2, 0.2) * emoji.size,
        emoji.y + emoji.size * 0.3,
        0,
        shortSide * 0.1,
        0.8,
        shortSide * 0.007,
        pick(["#fff6b0", "#ffd0f0", "#c8f0ff"])
      );
    }
    switch (emoji.mode) {
      case "hello":
      case "flit":
        bud = nearest(
          emoji,
          emoji.buds.filter((sprout) => {
            return there(sprout) && !sprout.grown;
          })
        );
        emoji.bud = bud;
        if (!bud) {
          wander(emoji, dt, 0.2, 0.2, 0.4);
          if (modeTime > 3) {
            emoji.buds = [];
            for (let k = 0; k < 3; k++) {
              const place = spot(emoji, 0.25, 0.45);
              const thing = bring(emoji, "🌱", place.x, place.y, shortSide * 0.07);
              if (thing) {
                emoji.buds.push(thing);
              }
            }
            does(emoji, "flit");
          }
          break;
        }
        if (go(emoji, bud.x, bud.y - emoji.size * 0.55, 0.3, dt)) {
          does(emoji, "bloom");
        }
        break;
      case "bloom": // a sprinkle, and up it comes
        bud = emoji.bud;
        if (modeTime > 0.6 && there(bud) && once(emoji, "bloom")) {
          bud.grown = true;
          turnInto(bud, pick(["🌷", "🌸", "🌼", "🌻", "🌺"]));
          bud.size = shortSide * 0.1;
          sparkle(bud.x, bud.y, "#ffd0f0", 10);
          sound("glass", randInt(6, 9), 0.45 * emoji.loud, panAt(bud.x), 0, true);
        }
        if (modeTime > 1) {
          does(emoji, "flit");
        }
        break;
    }
  },
});

// ---- Mermaid: swims along with a flick of the tail, little fish all round ----
// Modes: hello, swim, twirl.
// Moves on: hello/swim → twirl (after 3.5 s); twirl → swim (after 1.6 s).
// Its own fields: fish.
act("mermaid", "🧜 🧜~♂! 🧜~♀!", {
  voice: "blub",
  front: true,
  start(emoji) {
    emoji.fish = [];
    for (let k = 0; k < 3; k++) {
      const thing = bring(emoji, pick(["🐠", "🐟", "🐡"]), emoji.x, emoji.y, shortSide * 0.06);
      if (!thing) {
        break;
      }
      thing.angle = (k / 3) * TAU;
      thing.also = function (self, t, dt) {
        if (self.toss) {
          return;
        }
        const angle = self.angle + t * 1.2;
        const x = emoji.x + Math.cos(angle) * emoji.size * 0.75;
        const y = emoji.y + Math.sin(angle) * emoji.size * 0.45;
        const vx = x - self.x;
        self.x += vx * Math.min(1, dt * 4);
        self.y += (y - self.y) * Math.min(1, dt * 4);
        self.scaleX = vx > 0 ? -1 : 1;
      };
      emoji.fish.push(thing);
    }
  },
  step(emoji, modeTime, dt, t) {
    emoji.rotation = 0.12 * Math.sin(t * 3);
    emoji.lift = Math.sin(t * 3) * shortSide * 0.025;
    switch (emoji.mode) {
      case "hello":
      case "swim":
        wander(emoji, dt, 0.14, 0.2, 0.4);
        if (counts(emoji, Math.floor(modeTime / 1.2))) {
          bubbles(emoji, 2);
        }
        if (modeTime > 3.5) {
          does(emoji, "twirl");
        }
        break;
      case "twirl": // a twirl in the water
        emoji.scaleX = Math.cos(modeTime * 8);
        if (once(emoji, "song")) {
          sound("glass", 7, 0.4 * emoji.loud, panAt(emoji.x), 0, true);
          sound("glass", 9, 0.35 * emoji.loud, panAt(emoji.x), 0.25, true);
        }
        if (modeTime > 1.6) {
          does(emoji, "swim");
        }
        break;
    }
  },
});

// ---- Elf: taps away at the workbench, and out hops a toy ----
// Modes: hello, tap, cheer.
// Moves on: hello/tap → cheer (after 1.5 s); cheer → tap (after 1 s).
act("elf", "🧝 🧝~♂! 🧝~♀!", {
  voice: "block",
  front: true,
  step(emoji, modeTime) {
    let thing;
    switch (emoji.mode) {
      case "hello":
      case "tap": // tap, tap, tap
        emoji.rotation = emoji.face * 0.12 * Math.abs(Math.sin(modeTime * 10));
        if (counts(emoji, Math.floor(modeTime / 0.3))) {
          say(emoji, "block", 0.45);
          const sparkleX = emoji.x + emoji.face * emoji.size * 0.45;
          sparkle(sparkleX, emoji.y + emoji.size * 0.3, "#ffe07a", 2);
        }
        if (modeTime > 1.5) {
          thing = bring(
            emoji,
            pick(["🧸", "🪀", "🚂", "🎁", "🪁", "🎈", "🧩", "🪅"]),
            emoji.x + emoji.face * emoji.size * 0.45,
            emoji.y + emoji.size * 0.3,
            shortSide * 0.08
          );
          if (thing) {
            thing.x = emoji.x + emoji.face * emoji.size * 0.45;
            thing.y = emoji.y + emoji.size * 0.3;
            const place = spot(emoji, 0.2, 0.4);
            toss(thing, place.x, place.y, 0.8, 0.25, 4);
            thing.also = function (self, now) {
              if (!self.toss) {
                self.lift = Math.abs(Math.sin(now * 7 + self.born)) * shortSide * 0.03;
              }
            };
          }
          sound("bell", 6, 0.4 * emoji.loud, panAt(emoji.x), 0, true);
          does(emoji, "cheer");
        }
        break;
      case "cheer":
        emoji.lift = Math.abs(Math.sin(modeTime * 8)) * emoji.size * 0.08;
        if (modeTime > 1) {
          does(emoji, "tap");
        }
        break;
    }
  },
});

// ---- Genie: swirls up out of a lamp, showers stars and gifts, and swirls back in ----
// Modes: hello, grant, back, wait.
// Moves on: hello → grant (after 1.3 s); grant → back (after 3 s); back → wait (after 1.2 s); wait → hello (after
//   1.5 s).
// Its own fields: lamp.
act("genie", "🧞 🧞~♂! 🧞~♀!", {
  voice: "shimmer",
  front: true,
  start(emoji) {
    emoji.lamp = bring(emoji, "🪔", emoji.x, emoji.y + emoji.size * 0.45, shortSide * 0.09);
    if (emoji.lamp) {
      emoji.lamp.x = emoji.x;
      emoji.lamp.y = emoji.y + emoji.size * 0.45;
      emoji.lamp.toss = null;
    }
  },
  step(emoji, modeTime) {
    let grow;
    let shrink;
    switch (emoji.mode) {
      case "hello": // out of the lamp in a swirl
        grow = clamp(modeTime / 1.2, 0, 1);
        emoji.scaleY = Math.max(0.05, grow);
        emoji.scaleX = emoji.scaleY;
        emoji.rotation = (1 - grow) * 4;
        if (counts(emoji, Math.floor(modeTime / 0.05)) && modeTime < 1.2) {
          dot(
            emoji.x + Math.cos(modeTime * 15) * shortSide * 0.12 * grow,
            emoji.y + emoji.size * 0.4 - grow * emoji.size * 0.6,
            0,
            -shortSide * 0.05,
            0.6,
            shortSide * 0.012,
            "#b8a0ff"
          );
        }
        if (modeTime > 1.3) {
          say(emoji, "shimmer", 0.6);
          does(emoji, "grant");
        }
        break;
      case "grant": // a shower of stars and presents
        emoji.lift = Math.sin(modeTime * 2) * shortSide * 0.03;
        if (modeTime < 2 && counts(emoji, Math.floor(modeTime / 0.15))) {
          const i = emojiIndex(pick(["⭐", "✨", "🎁", "🌟", "💎", "🍭"]));
          if (i >= 0) {
            const small = popSmall(
              rand(0.1, 0.9) * W,
              -shortSide * 0.05,
              i,
              0,
              shortSide * rand(0.25, 0.4),
              4,
              shortSide * rand(0.05, 0.08)
            );
            small.drag = 0;
            small.show = { kind: "shower" };
          }
        }
        if (modeTime > 3) {
          does(emoji, "back");
        }
        break;
      case "back": // and back into the lamp
        shrink = clamp(1 - modeTime / 1, 0, 1);
        emoji.scaleY = Math.max(0.05, shrink);
        emoji.scaleX = emoji.scaleY;
        emoji.rotation = (1 - shrink) * 4;
        if (modeTime > 1.2) {
          sparkle(emoji.x, emoji.y + emoji.size * 0.4, "#b8a0ff", 10);
          does(emoji, "wait");
        }
        break;
      case "wait":
        emoji.scaleY = 0.05;
        emoji.scaleX = 0.05;
        if (modeTime > 1.5) {
          does(emoji, "hello");
        }
        break;
    }
  },
});

// ---- Spa and hair: a calm, sparkly rest; or a comb, a mirror and a happy hop ----
// Modes: hello, relax, comb, mirror.
// Moves on: comb → mirror (after 2 s); mirror → relax (after 1.8 s).
// Its own fields: hair, steam, comb.
act("spa", "💆 💆~♂! 💆~♀! 💇 💇~♂! 💇~♀! 🧖 🧖~♂! 🧖~♀!", {
  voice: "glass",
  front: true,
  start(emoji) {
    emoji.hair = Array.from(ALL[emoji.index].glyph)[0] === "💇";
    emoji.steam = Array.from(ALL[emoji.index].glyph)[0] === "🧖";
  },
  step(emoji, modeTime, dt, t) {
    let comb = emoji.comb;
    switch (emoji.mode) {
      case "hello":
      case "relax": // breathing slowly, all calm
        emoji.scaleY = 1 + 0.03 * Math.sin(t * 1.5);
        emoji.rotation = 0.04 * Math.sin(t * 0.9);
        if (counts(emoji, Math.floor(modeTime / 0.6))) {
          if (emoji.steam) {
            puff(emoji, "💨", 1);
          } else {
            sparkle(emoji.x + rand(-0.4, 0.4) * emoji.size, emoji.y - emoji.size * 0.4, "#c8f0ff", 2);
          }
        }
        if (modeTime > 0.5 && once(emoji, "calm")) {
          puff(emoji, emoji.steam ? "💨" : "😌", 1);
        }
        if (modeTime > 3) {
          does(emoji, emoji.hair ? "comb" : "relax");
        }
        break;
      case "comb": // swish, swish through the hair, then a look in the mirror
        if (once(emoji, "comb")) {
          comb = bring(emoji, "🪮", emoji.x, emoji.y - emoji.size * 0.5, shortSide * 0.06);
          emoji.comb = comb;
        }
        if (there(comb)) {
          comb.toss = null;
          comb.x = emoji.x + Math.sin(modeTime * 6) * emoji.size * 0.3;
          comb.y = emoji.y - emoji.size * 0.45;
          comb.rotation = 0.5 * Math.sin(modeTime * 6);
        }
        if (counts(emoji, Math.floor(modeTime / 0.5))) {
          say(emoji, "swish", 0.3);
        }
        if (modeTime > 2) {
          if (there(comb)) {
            comb.left = 0;
          }
          does(emoji, "mirror");
        }
        break;
      case "mirror":
        if (once(emoji, "mirror")) {
          const thing = bring(emoji, "🪞", emoji.x + emoji.face * emoji.size * 0.6, emoji.y, shortSide * 0.09);
          if (thing) {
            thing.x = emoji.x + emoji.face * emoji.size * 0.6;
            thing.y = emoji.y;
            thing.toss = null;
          }
          sparkle(emoji.x, emoji.y - emoji.size * 0.4, "#ffffff", 10);
          sound("glass", 8, 0.4 * emoji.loud, panAt(emoji.x), 0, true);
        }
        emoji.lift = Math.abs(Math.sin(modeTime * 7)) * emoji.size * 0.06;
        if (modeTime > 1.8) {
          does(emoji, "relax");
        }
        break;
    }
  },
});

// ---- Walking: strolls along, stops to smell a flower, and waves ----
// These people are drawn from the side. Most face left, like the animals;
// the ones with an arrow already face right.
// Modes: hello, walk, smell, wave.
// Moves on: hello/walk → wave (after 1.5 s), smell; smell → wave (after 1.4 s); wave → walk (after 1.2 s).
// Its own fields: still.
act("walker", "🚶 🚶~♂! 🚶~♀! 🚶~➡! 🚶~♀!~➡! 🚶~♂!~➡! 🧍 🧍~♂! 🧍~♀!", {
  voice: "kalimba",
  start(emoji) {
    emoji.still = Array.from(ALL[emoji.index].glyph)[0] === "🧍";
    if (emoji.still) {
      emoji.head = true;
    }
  },
  step(emoji, modeTime, dt) {
    let flower = emoji.flower;
    switch (emoji.mode) {
      case "hello":
      case "walk":
        // someone standing looks about
        if (emoji.still) {
          emoji.rotation = 0.04 * Math.sin(modeTime * 2);
          if (modeTime > 1.5) {
            does(emoji, "wave");
          }
          break;
        }
        trot(emoji, modeTime, 9, 0.04);
        if (!there(flower)) {
          const place = spot(emoji, 0.3, 0.5);
          flower = bring(emoji, pick(["🌷", "🌼", "🌸", "🌻"]), place.x, place.y, shortSide * 0.08);
          emoji.flower = flower;
        }
        if (!flower || reach(emoji, flower, 0.15, dt)) {
          does(emoji, "smell");
        }
        break;
      case "smell": // a lean in, and ahh
        emoji.rotation = emoji.face * 0.15 * Math.sin(clamp(modeTime / 1.2, 0, 1) * Math.PI);
        if (modeTime > 0.6 && once(emoji, "ahh")) {
          if (there(flower)) {
            poke(flower);
            flower.left = 0.9;
          }
          puff(emoji, "💕", 1);
          sound("glass", 7, 0.35 * emoji.loud, panAt(emoji.x), 0, true);
        }
        if (modeTime > 1.4) {
          if (there(flower)) {
            flower.left = 0;
          }
          emoji.flower = null;
          does(emoji, "wave");
        }
        break;
      case "wave":
        emoji.rotation = 0.12 * Math.sin(modeTime * 9);
        if (once(emoji, "hi")) {
          puff(emoji, "👋", 1);
        }
        if (modeTime > 1.2) {
          does(emoji, "walk");
        }
        break;
    }
  },
});

// ---- Runner: races across, kicking up dust, and jumps over anyone in the way ----
// Modes: hello, run, jump.
// Moves on: hello/run → jump; jump → run (on getting there).
act("runner", "🏃 🏃~♂! 🏃~♀! 🏃~➡! 🏃~♀!~➡! 🏃~♂!~➡!", {
  voice: "hop",
  step(emoji, modeTime, dt) {
    let obstacle;
    switch (emoji.mode) {
      case "hello":
      case "run":
        if (emoji.mode === "hello" && once(emoji, "way")) {
          emoji.direction = emoji.x < W / 2 ? 1 : -1;
        }
        trot(emoji, modeTime, 18, 0.08);
        emoji.face = emoji.direction;
        emoji.x += emoji.direction * shortSide * 0.55 * dt;
        if (counts(emoji, Math.floor(modeTime / 0.06))) {
          dot(
            emoji.x - emoji.direction * emoji.size * 0.3,
            emoji.y + emoji.size * 0.4,
            -emoji.direction * shortSide * 0.1,
            -shortSide * 0.04,
            0.4,
            shortSide * 0.008,
            "#e8d2a6"
          );
        }
        obstacle = others(emoji).filter((x) => {
          return (
            (x.x - emoji.x) * emoji.direction > 0 &&
            (x.x - emoji.x) * emoji.direction < shortSide * 0.25 &&
            Math.abs(x.y - emoji.y) < shortSide * 0.12
          );
        })[0];
        if (obstacle) {
          emoji.to = { x: insideX(emoji.x + emoji.direction * shortSide * 0.4, emoji.size * 0.5), y: emoji.y };
          emoji.over = obstacle;
          does(emoji, "jump");
          break;
        }
        if (atEdge(emoji, emoji.direction)) {
          emoji.direction = -emoji.direction;
          say(emoji, "boing", 0.4);
        }
        break;
      case "jump":
        if (modeTime > 0.2 && once(emoji, "poke") && emoji.over) {
          poke(emoji.over);
        }
        if (leap(emoji, emoji.to.x, emoji.to.y, modeTime, 0.5, 0.3)) {
          say(emoji, "hop", 0.5);
          does(emoji, "run");
        }
        break;
    }
  },
});

// ---- Kneeling: plants a little flower, or pets a kitten that comes to say hello ----
// Modes: hello, scoot, plant, pet.
// Moves on: plant → scoot (after 3 s); pet → scoot (after 3.6 s).
act("kneel", "🧎 🧎~♂! 🧎~♀! 🧎~➡! 🧎~♀!~➡! 🧎~♂!~➡!", {
  voice: "kalimba",
  step(emoji, modeTime, dt) {
    let thing = emoji.thing;
    switch (emoji.mode) {
      case "hello":
      case "scoot":
        emoji.rotation = 0.05 * Math.sin(modeTime * 5);
        wander(emoji, dt, 0.06, 0.1, 0.2);
        if (modeTime > 1.5) {
          does(emoji, Math.random() < 0.5 ? "plant" : "pet");
        }
        break;
      case "plant": // a seed, a pat, and a flower comes up
        if (once(emoji, "seed")) {
          thing = bring(
            emoji,
            "🌱",
            emoji.x - emoji.face * emoji.size * 0.5,
            emoji.y + emoji.size * 0.35,
            shortSide * 0.07
          );
          emoji.thing = thing;
          if (thing) {
            thing.toss = null;
            thing.x = emoji.x - emoji.face * emoji.size * 0.5;
            thing.y = emoji.y + emoji.size * 0.35;
          }
        }
        emoji.rotation = -emoji.face * 0.15 * Math.abs(Math.sin(modeTime * 6));
        if (modeTime > 1.4 && there(thing) && once(emoji, "grow")) {
          turnInto(thing, pick(["🌷", "🌼", "🌸"]));
          sparkle(thing.x, thing.y, "#9be86b", 8);
          sound("glass", 7, 0.4 * emoji.loud, panAt(thing.x), 0, true);
        }
        if (modeTime > 3) {
          if (there(thing)) {
            thing.left = 0;
          }
          does(emoji, "scoot");
        }
        break;
      case "pet": // a kitten comes trotting over for a stroke
        if (once(emoji, "kitty")) {
          const place = spot(emoji, 0.3, 0.4);
          thing = bring(emoji, pick(["🐱", "🐶", "🐰"]), place.x, place.y, shortSide * 0.08);
          emoji.thing = thing;
          if (thing) {
            thing.x = place.x;
            thing.y = place.y;
            toss(thing, emoji.x - emoji.face * emoji.size * 0.5, emoji.y + emoji.size * 0.25, 1, 0.05);
          }
        }
        if (modeTime > 1.2) {
          emoji.rotation = -emoji.face * 0.1 * Math.sin(modeTime * 5);
          if (there(thing)) {
            thing.rotation = 0.1 * Math.sin(modeTime * 5);
          }
        }
        if (modeTime > 1.5 && counts(emoji, Math.floor(modeTime / 0.8)) && there(thing)) {
          say(emoji, "purr", 0.6);
          puff(thing, "💕", 1);
        }
        if (modeTime > 3.6) {
          if (there(thing)) {
            thing.left = 0;
          }
          does(emoji, "scoot");
        }
        break;
    }
  },
});

// ---- White cane: walks steadily along, the cane tapping out the way ----
addVoice("tap", 0.2, (output, frequency, t) => {
  tone(output, "triangle", 1500, t, 0.001, 0.4, 0.015);
});
// Modes: hello, walk, pause.
// Moves on: hello/walk → pause; pause → walk (after 1.2 s).
act("cane", "🧑~🦯 🧑~🦯~➡! 👨~🦯 👨~🦯~➡! 👩~🦯 👩~🦯~➡!", {
  voice: "tap",
  step(emoji, modeTime, dt) {
    switch (emoji.mode) {
      case "hello":
      case "walk": // tap, step, tap, step
        if (emoji.mode === "hello" && once(emoji, "way")) {
          emoji.direction = emoji.x < W / 2 ? 1 : -1;
        }
        emoji.face = emoji.direction;
        emoji.lift = Math.abs(Math.sin(modeTime * 6)) * emoji.size * 0.025;
        emoji.x += emoji.direction * shortSide * 0.1 * dt;
        if (counts(emoji, Math.floor(modeTime / 0.52))) {
          say(emoji, "tap", 0.4);
          const sparkleX = emoji.x + emoji.direction * emoji.size * 0.45;
          sparkle(sparkleX, emoji.y + emoji.size * 0.45, "#ffffff", 2);
        }
        if (atEdge(emoji, emoji.direction) || modeTime > 5) {
          does(emoji, "pause");
        }
        break;
      case "pause": // a stop, a listen, and on the other way
        emoji.rotation = 0.04 * Math.sin(modeTime * 3);
        if (modeTime > 1.2) {
          emoji.direction = -emoji.direction;
          does(emoji, "walk");
        }
        break;
    }
  },
});

// ---- Wheelchair: rolls smoothly along, and turns a happy circle ----
// Modes: hello, roll, spin.
// Moves on: hello/roll → spin; spin → roll (after 1.8 s).
act("wheelchair", "🧑~🦼 🧑~🦼~➡! 👨~🦼 👨~🦼~➡! 👩~🦼 👩~🦼~➡! 🧑~🦽 🧑~🦽~➡! 👨~🦽 👨~🦽~➡! 👩~🦽 👩~🦽~➡!", {
  voice: "toot",
  step(emoji, modeTime, dt) {
    switch (emoji.mode) {
      case "hello":
      case "roll": // smooth and quick
        if (emoji.mode === "hello" && once(emoji, "way")) {
          emoji.direction = emoji.x < W / 2 ? 1 : -1;
        }
        emoji.face = emoji.direction;
        emoji.x += emoji.direction * shortSide * 0.3 * dt;
        emoji.rotation = 0.02 * Math.sin(modeTime * 10);
        if (counts(emoji, Math.floor(modeTime / 0.15)) && emoji.count % 2) {
          dustBehind(emoji);
        }
        if (atEdge(emoji, emoji.direction) || modeTime > 3.5) {
          does(emoji, "spin");
        }
        break;
      case "spin": // round we go, wheee
        emoji.scaleX = Math.cos(modeTime * 7);
        emoji.lift = Math.abs(Math.sin(modeTime * 3.5)) * emoji.size * 0.03;
        if (once(emoji, "whee")) {
          say(emoji, "whee", 0.6);
          sparkle(emoji.x, emoji.y, "#ffe07a", 8);
        }
        if (modeTime > 1.8) {
          emoji.direction = emoji.x < W / 2 ? 1 : -1;
          does(emoji, "roll");
        }
        break;
    }
  },
});

// ---- Dancers: twirls, kicks and leaps, with music and a sparkle of disco lights ----
// Modes: hello, dance, leap, pose.
// Moves on: leap → pose (on getting there); pose → dance (after 1 s).
act("dancer", "💃 🕺 🧑~🩰 👯 👯~♂! 👯~♀! 🕴!", {
  voice: "fanfare",
  front: true,
  start(emoji) {
    const firstCharacter = Array.from(ALL[emoji.index].glyph)[0];
    if (firstCharacter === "🧑") {
      emoji.kind = "ballet";
    } else if (firstCharacter === "👯") {
      emoji.kind = "kick";
    } else if (firstCharacter === "🕴") {
      emoji.kind = "float";
    } else {
      emoji.kind = "disco";
    }
  },
  step(emoji, modeTime, dt) {
    const step = Math.floor(modeTime / 0.3);
    switch (emoji.mode) {
      case "hello":
      case "dance":
        if (counts(emoji, step)) {
          sound(
            emoji.kind === "ballet" ? "glass" : "kalimba",
            [4, 6, 7, 6, 4, 2, 4, 9][step % 8],
            0.35 * emoji.loud,
            panAt(emoji.x),
            0,
            true
          );
          if (emoji.kind === "disco" && step % 2 === 0) {
            sparkle(emoji.x + rand(-1, 1) * shortSide * 0.25, emoji.y - shortSide * 0.2, pick(RAINBOW), 3);
          }
          if (step % 4 === 0) {
            puff(emoji, pick(["🎵", "🎶"]), 1);
          }
        }
        if (emoji.kind === "ballet") {
          // a pirouette
          emoji.scaleX = Math.cos(modeTime * 10);
          emoji.scaleY = 1.05;
          emoji.lift = Math.abs(Math.sin(modeTime * 2.5)) * emoji.size * 0.06;
        } else if (emoji.kind === "kick") {
          // kick, kick
          emoji.rotation = 0.15 * Math.sin((modeTime * Math.PI) / 0.3);
          emoji.lift = Math.abs(Math.sin((modeTime * Math.PI) / 0.3)) * emoji.size * 0.05;
        } else if (emoji.kind === "float") {
          // up off the floor
          emoji.lift = (1 - Math.cos(modeTime * 2)) * emoji.size * 0.15;
          emoji.rotation = 0.06 * Math.sin(modeTime * 2);
        } else {
          emoji.rotation = 0.2 * Math.sin((modeTime * Math.PI) / 0.6);
          emoji.lift = Math.abs(Math.sin((modeTime * Math.PI) / 0.3)) * emoji.size * 0.06;
        }
        wander(emoji, dt, emoji.kind === "float" ? 0.05 : 0.1, 0.15, 0.3);
        if (modeTime > 3) {
          emoji.to = spot(emoji, 0.2, 0.3);
          const nextMode = emoji.kind === "ballet" ? "leap" : "pose";
          does(emoji, nextMode);
        }
        break;
      case "leap": // a grand leap, legs out
        emoji.scaleX = 1.12;
        if (leap(emoji, emoji.to.x, emoji.to.y, modeTime, 0.7, 0.3)) {
          say(emoji, "glass", 0.4);
          does(emoji, "pose");
        }
        break;
      case "pose": // ta-da!
        emoji.scaleY = 1.06;
        if (once(emoji, "tada")) {
          sparkle(emoji.x, emoji.y - emoji.size * 0.4, "#ffe07a", 10);
          sound("fanfare", 6, 0.35 * emoji.loud, panAt(emoji.x), 0, true);
        }
        if (modeTime > 1) {
          does(emoji, "dance");
        }
        break;
    }
  },
});

// ---- Climber: climbs up to the top, plants a flag, and slides back down ----
// Modes: hello, climb, top, slide.
// Moves on: hello/climb → top; top → slide (after 1.8 s); slide → climb.
act("climber", "🧗 🧗~♂! 🧗~♀!", {
  voice: "hop",
  front: true,
  step(emoji, modeTime, dt) {
    switch (emoji.mode) {
      case "hello":
      case "climb": // hand over hand
        emoji.rotation = 0.12 * Math.sin(modeTime * 7);
        emoji.y -= shortSide * 0.13 * dt * Math.abs(Math.sin(modeTime * 7));
        if (counts(emoji, Math.floor((modeTime * 7) / Math.PI))) {
          say(emoji, "hop", 0.25);
        }
        if (emoji.y < emoji.size * 0.7) {
          does(emoji, "top");
        }
        if (modeTime > 6) {
          does(emoji, "top");
        }
        break;
      case "top": // made it!
        if (once(emoji, "flag")) {
          const thing = bring(
            emoji,
            pick(["🚩", "🏁"]),
            emoji.x + emoji.size * 0.5,
            emoji.y - emoji.size * 0.3,
            shortSide * 0.08
          );
          if (thing) {
            thing.x = emoji.x + emoji.size * 0.45;
            thing.y = emoji.y - emoji.size * 0.25;
            thing.toss = null;
          }
          sound("fanfare", 7, 0.5 * emoji.loud, panAt(emoji.x), 0, true);
          sparkle(emoji.x, emoji.y, "#ffe07a", 12);
        }
        emoji.lift = Math.abs(Math.sin(modeTime * 8)) * emoji.size * 0.06;
        if (modeTime > 1.8) {
          does(emoji, "slide");
        }
        break;
      case "slide": // wheee, all the way down
        emoji.y += shortSide * 0.4 * dt;
        emoji.rotation = 0.1;
        if (once(emoji, "whee")) {
          say(emoji, "whee", 0.5);
        }
        if (emoji.y > H - emoji.size * 0.6 || modeTime > 3) {
          does(emoji, "climb");
        }
        break;
    }
  },
});

// ---- Riding: gallops or pedals across the screen, with a clip-clop or a ring of the bell ----
addVoice("ding", 0.5, (output, frequency, t) => {
  [0, 0.16].forEach((delay) => {
    tone(output, "sine", 2400, t + delay, 0.002, 0.4, 0.08);
    tone(output, "sine", 3300, t + delay, 0.002, 0.15, 0.05);
  });
});
// Modes: hello, ride, turn.
// Moves on: hello/ride → turn; turn → ride (after 0.8 s).
// Its own fields: horse.
act("rider", "🏇 🚴 🚴~♂! 🚴~♀! 🚵 🚵~♂! 🚵~♀!", {
  voice: "ding",
  start(emoji) {
    emoji.horse = Array.from(ALL[emoji.index].glyph)[0] === "🏇";
  },
  step(emoji, modeTime, dt) {
    switch (emoji.mode) {
      case "hello":
      case "ride":
        if (emoji.mode === "hello" && once(emoji, "way")) {
          emoji.direction = emoji.x < W / 2 ? 1 : -1;
        }
        emoji.face = emoji.direction;
        if (emoji.horse) {
          emoji.lift = Math.abs(Math.sin(modeTime * 9)) * emoji.size * 0.12;
          emoji.rotation = 0.08 * Math.sin(modeTime * 9);
          if (counts(emoji, Math.floor((modeTime * 9) / Math.PI))) {
            say(emoji, "clop", 0.35);
          }
        } else {
          emoji.lift = Math.abs(Math.sin(modeTime * 4)) * emoji.size * 0.02;
          if (counts(emoji, Math.floor(modeTime / 1.6))) {
            say(emoji, "ding", 0.4);
          }
        }
        emoji.x += emoji.direction * shortSide * (emoji.horse ? 0.5 : 0.4) * dt;
        if (!emoji.horse && Math.random() < dt * 3) {
          dustBehind(emoji); // a bike kicks up a little dust
        }
        if (atEdge(emoji, emoji.direction)) {
          does(emoji, "turn");
        }
        break;
      case "turn": // a wheelie or a rear, and back the other way
        emoji.rotation = -emoji.face * 0.3 * Math.sin(clamp(modeTime / 0.7, 0, 1) * Math.PI);
        if (once(emoji, "yay")) {
          say(emoji, emoji.horse ? "neigh" : "whee", 0.5);
        }
        if (modeTime > 0.8) {
          emoji.direction = -emoji.direction;
          does(emoji, "ride");
        }
        break;
    }
  },
});

// ---- Snow sports: zigzags down the slope in a spray of snow, or jumps and spins ----
// A skier, a snowboarder, and a sled, skis or a skate by themselves, all leaving a trail of ❄️.
// Modes: hello, ski, jump.
// Moves on: hello/ski → jump; jump → ski (on getting there).
// Its own fields: board.
act("snow", "⛷! 🏂 🛷 🎿 ⛸!", {
  voice: "swish",
  start(emoji) {
    emoji.board = Array.from(ALL[emoji.index].glyph)[0] === "🏂";
  },
  step(emoji, modeTime, dt) {
    let wave;
    switch (emoji.mode) {
      case "hello":
      case "ski": // back and forth, down the hill
        if (emoji.y > H - emoji.size * 0.7) {
          emoji.y = emoji.size * 0.7;
          emoji.x = rand(0.2, 0.8) * W;
        }
        wave = Math.sin(modeTime * 2.2);
        emoji.face = Math.cos(modeTime * 2.2) > 0 ? 1 : -1;
        emoji.x += Math.cos(modeTime * 2.2) * shortSide * 0.3 * dt;
        emoji.y += shortSide * 0.12 * dt;
        emoji.rotation = -0.25 * wave;
        if (counts(emoji, Math.floor(modeTime / 0.1))) {
          dot(
            emoji.x,
            emoji.y + emoji.size * 0.4,
            -emoji.face * shortSide * 0.1,
            -shortSide * 0.08,
            0.6,
            shortSide * 0.011,
            BIT.snow
          );
        }
        if (emoji.board && modeTime > 2.5) {
          emoji.to = { x: insideX(emoji.x + emoji.face * shortSide * 0.3, emoji.size * 0.5), y: emoji.y };
          does(emoji, "jump");
        }
        break;
      case "jump": // up, a spin, and land it
        emoji.scaleX = Math.cos(clamp(modeTime / 0.8, 0, 1) * TAU);
        if (once(emoji, "go")) {
          say(emoji, "whee", 0.5);
        }
        if (leap(emoji, emoji.to.x, emoji.to.y, modeTime, 0.8, 0.3)) {
          sparkle(emoji.x, emoji.y + emoji.size * 0.4, BIT.snow, 10);
          say(emoji, "swish", 0.5);
          does(emoji, "ski");
        }
        break;
    }
  },
});

// ---- Golf: a swing, and the ball rolls right into the hole by the flag ----
// Modes: hello, line, swing, cheer.
// Moves on: hello/line → swing (after 1 s); swing → cheer (after 1.5 s); cheer → line (after 1.5 s).
// Its own fields: hole.
act("golf", "🏌! 🏌!~♂! 🏌!~♀!", {
  voice: "block",
  step(emoji, modeTime) {
    let ball = emoji.ball;
    let hole = emoji.hole;
    switch (emoji.mode) {
      case "hello":
      case "line": // ball down, flag over there
        if (once(emoji, "set")) {
          emoji.direction = emoji.x < W / 2 ? 1 : -1;
          emoji.face = emoji.direction;
          hole = bring(
            emoji,
            "⛳",
            insideX(emoji.x + emoji.direction * shortSide * 0.5, shortSide * 0.1),
            emoji.y + emoji.size * 0.3,
            shortSide * 0.1
          );
          emoji.hole = hole;
          ball = bring(
            emoji,
            "⚪",
            emoji.x + emoji.direction * emoji.size * 0.3,
            emoji.y + emoji.size * 0.42,
            shortSide * 0.035
          );
          emoji.ball = ball;
          if (ball) {
            ball.toss = null;
            ball.x = emoji.x + emoji.direction * emoji.size * 0.3;
            ball.y = emoji.y + emoji.size * 0.42;
          }
        }
        emoji.face = emoji.direction;
        emoji.rotation = emoji.direction * -0.3 * Math.sin((clamp(modeTime / 1, 0, 1) * Math.PI) / 2); // back swing
        if (modeTime > 1) {
          does(emoji, "swing");
        }
        break;
      case "swing": // and through
        emoji.rotation = emoji.direction * 0.35 * Math.sin((clamp(modeTime / 0.3, 0, 1) * Math.PI) / 2);
        if (once(emoji, "hit") && there(ball)) {
          say(emoji, "block", 0.6);
          toss(
            ball,
            there(hole) ? hole.x - emoji.direction * hole.size * 0.15 : ball.x + emoji.direction * shortSide * 0.4,
            there(hole) ? hole.y + hole.size * 0.35 : ball.y,
            1.4,
            0.06,
            10
          );
        }
        if (modeTime > 1.5) {
          if (there(ball)) {
            ball.left = 0;
            sound("glass", 9, 0.4 * emoji.loud, panAt(ball.x), 0, true);
          }
          sparkle(there(hole) ? hole.x : emoji.x, there(hole) ? hole.y : emoji.y, "#ffe07a", 10);
          does(emoji, "cheer");
        }
        break;
      case "cheer":
        emoji.lift = Math.abs(Math.sin(modeTime * 8)) * emoji.size * 0.08;
        if (modeTime > 1.5) {
          if (there(hole)) {
            hole.left = 0;
          }
          does(emoji, "line");
        }
        break;
    }
  },
});

// ---- On the water: surfing up and down the waves, rowing in strokes, or swimming ----
// Modes: hello, go, throw.
// Moves on: hello/go → throw; throw → go (after 1.3 s).
act("water", "🏄 🏄~♂! 🏄~♀! 🚣 🚣~♂! 🚣~♀! 🏊 🏊~♂! 🏊~♀! 🤽 🤽~♂! 🤽~♀!", {
  voice: "splash",
  start(emoji) {
    emoji.kind = { "🏄": "surf", "🚣": "row", "🏊": "swim", "🤽": "polo" }[Array.from(ALL[emoji.index].glyph)[0]];
  },
  step(emoji, modeTime, dt) {
    let cycle;
    switch (emoji.mode) {
      case "hello":
      case "go":
        if (emoji.mode === "hello" && once(emoji, "way")) {
          emoji.direction = emoji.x < W / 2 ? 1 : -1;
        }
        emoji.face = emoji.direction;
        if (emoji.kind === "surf") {
          // up and down the waves
          emoji.lift = Math.sin(modeTime * 2.5) * shortSide * 0.06;
          emoji.rotation = -emoji.direction * 0.25 * Math.cos(modeTime * 2.5);
          emoji.x += emoji.direction * shortSide * 0.3 * dt;
          if (Math.random() < 0.5) {
            dot(
              emoji.x - emoji.direction * emoji.size * 0.3,
              emoji.y + emoji.size * 0.4 - emoji.lift,
              -emoji.direction * shortSide * 0.15,
              -shortSide * 0.1,
              0.6,
              shortSide * 0.009,
              "#c8ecff"
            );
          }
        } else if (emoji.kind === "row") {
          // pull, glide, pull, glide
          cycle = (modeTime % 0.9) / 0.9;
          emoji.x += emoji.direction * shortSide * 0.35 * dt * Math.max(0, Math.sin(cycle * Math.PI));
          emoji.rotation = 0.06 * Math.sin(cycle * TAU);
          if (counts(emoji, Math.floor(modeTime / 0.9))) {
            say(emoji, "splash", 0.3);
            sparkle(emoji.x, emoji.y + emoji.size * 0.35, BIT.drop, 4);
          }
        } else {
          // stroke, stroke, splash
          emoji.x += emoji.direction * shortSide * 0.22 * dt;
          emoji.lift = Math.abs(Math.sin(modeTime * 5)) * shortSide * 0.015;
          emoji.rotation = 0.08 * Math.sin(modeTime * 5);
          if (counts(emoji, Math.floor(modeTime / 0.6))) {
            const sparkleX = emoji.x + emoji.direction * emoji.size * 0.3;
            sparkle(sparkleX, emoji.y, BIT.drop, 5);
            if (emoji.count % 2) {
              say(emoji, "splash", 0.3);
            }
          }
          if (emoji.kind === "polo" && modeTime > 2) {
            does(emoji, "throw");
          }
        }
        if (atEdge(emoji, emoji.direction)) {
          emoji.direction = -emoji.direction;
          say(emoji, "whee", 0.4);
        }
        break;
      case "throw": // up goes the ball, and back down with a splash
        if (once(emoji, "ball")) {
          const thing = bring(emoji, "🏐", emoji.x, emoji.y - emoji.size * 0.4, shortSide * 0.07);
          if (thing) {
            const place = spot(emoji, 0.2, 0.4);
            toss(thing, place.x, place.y, 1, 0.35, 6);
            emoji.ball = thing;
          }
          say(emoji, "boing", 0.4);
        }
        emoji.rotation = -emoji.face * 0.2;
        if (modeTime > 1 && once(emoji, "plop")) {
          if (there(emoji.ball)) {
            sparkle(emoji.ball.x, emoji.ball.y, BIT.drop, 8);
            emoji.ball.left = 0;
          }
          say(emoji, "splash", 0.5);
        }
        if (modeTime > 1.3) {
          does(emoji, "go");
        }
        break;
    }
  },
});

// ---- Ball play: dribbling and shooting, throwing to someone, or juggling ----
// Modes: hello, play, shoot.
// Moves on: hello/play → shoot (after 2.6 s); shoot → play (after 1.4 s).
// Its own fields: juggleTurn.
act("ballplay", "⛹! ⛹!~♂! ⛹!~♀! 🤾 🤾~♂! 🤾~♀! 🤹 🤹~♂! 🤹~♀!", {
  voice: "boing",
  front: true,
  start(emoji) {
    emoji.kind = { "⛹": "hoop", "🤾": "throw", "🤹": "juggle" }[Array.from(ALL[emoji.index].glyph)[0]];
    emoji.balls = [];
    for (let k = 0; k < (emoji.kind === "juggle" ? 3 : 1); k++) {
      const thing = bring(
        emoji,
        emoji.kind === "hoop" ? "🏀" : pick(["🔴", "🟡", "🔵", "🎾"]),
        emoji.x,
        emoji.y,
        shortSide * 0.06
      );
      if (thing) {
        emoji.balls.push(thing);
      }
    }
    emoji.juggleTurn = 0;
  },
  step(emoji, modeTime, dt) {
    const ball = emoji.balls[0];
    let nextBall;
    let low;
    switch (emoji.mode) {
      case "hello":
      case "play":
        if (emoji.kind === "juggle") {
          // up and over, one after another
          if (counts(emoji, Math.floor(modeTime / 0.33))) {
            nextBall = emoji.balls[emoji.juggleTurn % emoji.balls.length];
            if (there(nextBall)) {
              const landX = emoji.x + (emoji.juggleTurn % 2 ? 1 : -1) * emoji.size * 0.4;
              toss(nextBall, landX, emoji.y + emoji.size * 0.1, 0.95, 0.35);
              say(emoji, "pop", 0.25);
            }
            emoji.juggleTurn++;
          }
          break;
        }
        if (there(ball) && !ball.toss) {
          // dribble: down to the floor and back up to the hand
          low = ball.y > emoji.y + emoji.size * 0.3;
          const landY = emoji.y + emoji.size * (low ? 0.1 : 0.45);
          toss(ball, emoji.x + emoji.face * emoji.size * 0.4, landY, 0.25, 0);
          if (!low) {
            say(emoji, "boing", 0.3);
          }
        }
        emoji.lift = Math.abs(Math.sin(modeTime * 9)) * emoji.size * 0.02;
        wander(emoji, dt, 0.12, 0.15, 0.3);
        if (modeTime > 2.6) {
          does(emoji, "shoot");
        }
        break;
      case "shoot": // up it goes to the nearest friend, or high in the air
        if (once(emoji, "up") && there(ball)) {
          let to = nearest(emoji, others(emoji));
          if (emoji.kind === "hoop" || !to) {
            to = { x: emoji.x + emoji.face * shortSide * 0.2, y: emoji.size * 0.6 };
          }
          toss(ball, to.x, to.y - (to.size || 0) * 0.3, 1, 0.3, 6);
        }
        emoji.scaleY = 1.08;
        emoji.lift = Math.sin(clamp(modeTime / 0.5, 0, 1) * Math.PI) * emoji.size * 0.15;
        if (modeTime > 1 && once(emoji, "swish")) {
          sparkle(ball ? ball.x : emoji.x, ball ? ball.y : emoji.y, "#ffe07a", 8);
          sound("glass", 8, 0.4 * emoji.loud, panAt(emoji.x), 0, true);
        }
        if (modeTime > 1.4) {
          if (there(ball)) {
            toss(ball, emoji.x + emoji.face * emoji.size * 0.4, emoji.y + emoji.size * 0.2, 0.8, 0.1);
          }
          does(emoji, "play");
        }
        break;
    }
  },
});

// ---- Gym: a big heave of the weights, or cartwheel after cartwheel ----
// Modes: hello, go, rest.
// Moves on: hello/go → rest (after 6 s); rest → go (after 1.2 s).
// Its own fields: lifts.
act("gym", "🏋! 🏋!~♂! 🏋!~♀! 🤸 🤸~♂! 🤸~♀!", {
  voice: "boing",
  front: true,
  start(emoji) {
    emoji.lifts = Array.from(ALL[emoji.index].glyph)[0] === "🏋";
  },
  step(emoji, modeTime, dt) {
    let cycle;
    switch (emoji.mode) {
      case "hello":
      case "go":
        if (emoji.lifts) {
          // down, and up, and hold it
          cycle = (modeTime % 2) / 2;
          emoji.scaleY = 1 - 0.1 * Math.sin(Math.min(1, cycle * 3) * Math.PI) + (cycle > 0.33 ? 0.06 : 0);
          emoji.rotation = cycle > 0.33 ? 0.03 * Math.sin(modeTime * 30) : 0;
          if (counts(emoji, Math.floor(modeTime / 2))) {
            say(emoji, "stomp", 0.4);
          }
          if (cycle > 0.33 && cycle < 0.36 && once(emoji, `sweat${Math.floor(modeTime / 2)}`)) {
            sparkle(emoji.x, emoji.y - emoji.size * 0.5, BIT.sweat, 6); // phew
          }
          if (modeTime > 6) {
            does(emoji, "rest");
          }
        } else {
          // over and over across the screen
          if (emoji.mode === "hello" && !emoji.direction) {
            emoji.direction = emoji.x < W / 2 ? 1 : -1;
          }
          emoji.rotation = emoji.direction * modeTime * 6;
          emoji.lift = Math.abs(Math.sin(modeTime * 3)) * emoji.size * 0.15;
          emoji.x += emoji.direction * shortSide * 0.25 * dt;
          if (counts(emoji, Math.floor((modeTime * 3) / Math.PI))) {
            say(emoji, "hop", 0.35);
          }
          if (atEdge(emoji, emoji.direction)) {
            emoji.direction = -emoji.direction;
            does(emoji, "rest");
          }
        }
        break;
      case "rest": // ta-da
        emoji.scaleY = 1.05;
        if (once(emoji, "tada")) {
          sound("fanfare", 5, 0.35 * emoji.loud, panAt(emoji.x), 0, true);
          puff(emoji, "⭐", 1);
        }
        if (modeTime > 1.2) {
          does(emoji, "go");
        }
        break;
    }
  },
});

// ---- Resting: yoga, a bubble bath, or a good sleep ----
act("rest", "🧘 🧘~♂! 🧘~♀! 🛀 🛌", {
  voice: "glass",
  front: true,
  start(emoji) {
    emoji.kind = { "🧘": "yoga", "🛀": "bath", "🛌": "sleep" }[Array.from(ALL[emoji.index].glyph)[0]];
    if (emoji.kind === "bath") {
      const thing = bring(emoji, "🦆", emoji.x + emoji.size * 0.3, emoji.y, shortSide * 0.06);
      if (thing) {
        thing.also = function (self, t) {
          if (!self.toss) {
            self.lift = Math.sin(t * 3) * shortSide * 0.01;
            self.rotation = 0.15 * Math.sin(t * 2);
          }
        };
      }
    }
  },
  step(emoji, modeTime, dt, t) {
    if (emoji.kind === "yoga") {
      // breathe in, rising; breathe out
      emoji.lift = (1 - Math.cos(t * 1.2)) * emoji.size * 0.12;
      emoji.scaleY = 1 + 0.03 * Math.sin(t * 1.2);
      if (Math.random() < 0.1) {
        sparkle(emoji.x + rand(-0.4, 0.4) * emoji.size, emoji.y + emoji.size * 0.4, "#e0d0ff", 1);
      }
      if (counts(emoji, Math.floor(modeTime / 5.2))) {
        say(emoji, "glass", 0.3);
      }
    } else if (emoji.kind === "bath") {
      // splish splash, bubbles everywhere
      emoji.rotation = 0.06 * Math.sin(t * 3);
      if (counts(emoji, Math.floor(modeTime / 0.5))) {
        puff(emoji, "🫧", 1);
        if (emoji.count % 4 === 0) {
          say(emoji, "splash", 0.3);
        }
      }
    } else {
      // snore... snore...
      emoji.asleep = true;
      emoji.scaleY = 1 + 0.04 * Math.sin(t * 2);
      if (counts(emoji, Math.floor(modeTime / 1.8))) {
        say(emoji, "snore", 0.35);
        puff(emoji, "💤", 1);
        if (emoji.count % 3 === 0) {
          puff(emoji, "🌙", 1);
        }
      }
    }
  },
});

// ---- Together: friends and couples skip hand in hand; families jump for joy ----
// Modes: hello, skip, joy.
// Moves on: hello/skip → joy (after 3 s); joy → skip (after 1.6 s).
act(
  "together",
  "🧑~🤝~🧑 👭 👫 👬 💏 💑 🧑~❤!~💋~🧑 👩~❤!~💋~👨 👨~❤!~💋~👨 👩~❤!~💋~👩 " +
    "🧑~❤!~🧑 👩~❤!~👨 👨~❤!~👨 👩~❤!~👩 👪 🧑~🧑~🧒 🧑~🧑~🧒~🧒 🧑~🧒 🧑~🧒~🧒 " +
    "👨~👩~👦 👨~👩~👧 👨~👩~👧~👦 👨~👩~👦~👦 👨~👩~👧~👧 👨~👨~👦 👨~👨~👧 " +
    "👨~👨~👧~👦 👨~👨~👦~👦 👨~👨~👧~👧 👩~👩~👦 👩~👩~👧 👩~👩~👧~👦 👩~👩~👦~👦 " +
    "👩~👩~👧~👧 👨~👦 👨~👦~👦 👨~👧 👨~👧~👦 👨~👧~👧 👩~👦 👩~👦~👦 👩~👧 " +
    "👩~👧~👦 👩~👧~👧",
  {
    voice: "kalimba",
    front: true,
    step(emoji, modeTime, dt) {
      switch (emoji.mode) {
        case "hello":
        case "skip": // skip, skip, swinging hands
          emoji.lift = Math.abs(Math.sin(modeTime * 6)) * emoji.size * 0.08;
          emoji.rotation = 0.1 * Math.sin(modeTime * 3);
          wander(emoji, dt, 0.15, 0.2, 0.4);
          if (counts(emoji, Math.floor((modeTime * 6) / Math.PI))) {
            sound("kalimba", [4, 5, 7, 5][emoji.count % 4], 0.25 * emoji.loud, panAt(emoji.x), 0, true);
          }
          if (modeTime > 3) {
            does(emoji, "joy");
          }
          break;
        case "joy": // a big jump together, and hearts
          emoji.lift = Math.sin(clamp(modeTime / 0.7, 0, 1) * Math.PI) * emoji.size * 0.3;
          emoji.scaleY = 1 + 0.06 * Math.sin(clamp(modeTime / 0.7, 0, 1) * Math.PI);
          if (once(emoji, "boing")) {
            say(emoji, "boing", 0.5);
          }
          if (modeTime > 0.4 && once(emoji, "hearts")) {
            puff(emoji, "💕", 2);
            sparkle(emoji.x, emoji.y - emoji.size * 0.4, "#ffb0d0", 10);
          }
          if (modeTime > 1.6) {
            does(emoji, "skip");
          }
          break;
      }
    },
  }
);

// ---- A hug that squeezes tight, and a head that chatters away ----
addVoice("chatter", 0.9, (output, frequency, t) => {
  const pitch = near(frequency, 330);
  for (let k = 0; k < 6; k++) {
    cry(through(output, "lowpass", 1400), "triangle", t + k * 0.13, 0.1, 0.5, [
      pitch * rand(0.9, 1.4),
      pitch * rand(0.8, 1.2),
    ]);
  }
});
// Its own fields: talk.
act("hug", "🫂 🗣!", {
  voice: "kalimba",
  front: true,
  start(emoji) {
    emoji.talk = Array.from(ALL[emoji.index].glyph)[0] === "🗣";
  },
  step(emoji, modeTime) {
    if (emoji.talk) {
      // blah blah blah, with little sound waves
      emoji.rotation = 0.05 * Math.sin(modeTime * 12);
      if (counts(emoji, Math.floor(modeTime / 1.4))) {
        say(emoji, "chatter", 0.5);
      }
      if (Math.random() < 0.25) {
        dot(
          emoji.x - emoji.size * 0.45,
          emoji.y + rand(-0.1, 0.1) * emoji.size,
          -shortSide * 0.2,
          rand(-0.05, 0.05) * shortSide,
          0.5,
          shortSide * 0.007,
          "#ffffff"
        );
      }
      return;
    }
    const cycle = (modeTime % 2) / 2; // squeeze, and let go, and squeeze
    emoji.scaleX = 1 - 0.08 * Math.sin(Math.min(1, cycle * 2) * Math.PI);
    emoji.scaleY = 1 + 0.04 * Math.sin(Math.min(1, cycle * 2) * Math.PI);
    if (counts(emoji, Math.floor(modeTime / 2))) {
      puff(emoji, "💕", 1);
      sound("glass", 6, 0.35 * emoji.loud, panAt(emoji.x), 0.2, true);
    }
  },
});
