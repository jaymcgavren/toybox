// emoji-toy: Animals that act like themselves, one after another.
//
// Contents, in order: Dog; Cat; Rabbit; Chicken; Duck; Frog; Elephant; Bee; Mouse; Monkey; Horse; Cow;
// Pig; Sheep; Lion; Bird; Penguin; Fish; Dolphin; Turtle; Butterfly; Gorilla; Fox; Raccoon; Tiger and
// leopard; Donkey; Deer and moose; Camel; Llama; Giraffe; Rhino; Hippo; Hamster; Squirrel; Beaver;
// Hedgehog; Bear; Polar bear; Koala; Panda; Sloth; Otter; Skunk; Kangaroo; Turkey; Chick; Eagle; Swan;
// Owl; Flamingo; Peacock; Parrot; Goose; Lizard; Dinosaur; Whale; Seal; Octopus and squid; Jellyfish;
// Crab; Shrimp and lobster; Snail; Caterpillar; Ant; Ladybug; Cricket.
"use strict";

// ---- Dog: fetches a ball or a bone, again and again ----
addVoice("woof", 0.6, (output, frequency, t) => {
  const filter = through(output, "lowpass", 1100);
  const pitch = near(frequency, 300);
  [0, 0.2].forEach((delay) => {
    cry(filter, "sawtooth", t + delay, 0.12, 0.9, [pitch * 0.9, pitch * 1.4, pitch * 0.7]);
    hiss(output, t + delay, 0.012, 0.15, "bandpass", 900);
  });
});
function throwBall(emoji) {
  const place = spot(emoji, 0.4, 0.65);
  toss(emoji.ball, place.x, place.y, 0.7, 0.25, 12);
}
// Modes: hello, wag, fetch, back, chase, cuddle.
// Moves on: hello/wag → fetch; fetch → wag (on getting there), back (on getting there); back → wag; chase →
//   fetch; cuddle → fetch (after the cuddle).
// Its own fields: home.
act("dog", "🐶 🐕 🦮 🐕~🦺 🐩", {
  voice: "woof",
  start(emoji) {
    emoji.home = { x: emoji.x, y: emoji.y };
    emoji.ball = bring(emoji, pick(["🎾", "🎾", "🦴", "⚽"]), emoji.x, emoji.y);
    if (emoji.ball) {
      throwBall(emoji);
    }
  },
  step(emoji, modeTime, dt) {
    const ball = emoji.ball;
    let side;
    switch (emoji.mode) {
      case "hello":
      case "wag":
        emoji.rotation = 0.13 * Math.sin(modeTime * 26);
        if (modeTime < (emoji.mode === "hello" ? 0.6 : 1)) {
          break;
        }
        if (emoji.mode === "wag" && there(ball)) {
          throwBall(emoji);
        }
        does(emoji, "fetch");
        break;
      case "fetch": {
        trot(emoji, modeTime, 13, 0.12);
        if (!there(ball)) {
          if (go(emoji, emoji.home.x, emoji.home.y, 0.4, dt)) {
            does(emoji, "wag");
          }
          break;
        }
        side = sideOf(emoji, ball);
        const targetX = ball.x + (emoji.head ? 0 : side * emoji.size * 0.4);
        const targetY = ball.y - emoji.size * (emoji.head ? 0.3 : 0);
        if (go(emoji, targetX, targetY, 0.8, dt)) {
          emoji.face = -side;
          ball.heldBy = emoji;
          ball.toss = null;
          does(emoji, "back");
        }
        break;
      }
      case "back":
        trot(emoji, modeTime, 11, 0.1);
        if (!go(emoji, emoji.home.x, emoji.home.y, 0.55, dt)) {
          break;
        }
        if (there(ball)) {
          toss(ball, ball.x + emoji.face * shortSide * 0.04, emoji.y + emoji.size * 0.4, 0.25, 0.03);
        }
        say(emoji, "woof", 0.6);
        does(emoji, "wag");
        break;
      case "chase": // see meetDog
        trot(emoji, modeTime, 15, 0.13);
        if (emoji.friend.end || emoji.friend.gone || modeTime > 6) {
          does(emoji, "fetch");
          break;
        }
        if (outOfReach(emoji, emoji.friend, 0.8)) {
          go(emoji, emoji.friend.x, emoji.friend.y, 0.68, dt);
        }
        break;
      case "cuddle":
        if (cuddle(emoji, modeTime, dt)) {
          does(emoji, "fetch");
        }
        break;
    }
  },
});

// ---- Cat: stalks and pounces on yarn, then curls up and purrs ----
addVoice("meow", 0.8, (output, frequency, t) => {
  const pitch = near(frequency, 520);
  const filter = through(output, "lowpass", 1700);
  cry(filter, "sawtooth", t, 0.5, 0.4, [pitch * 0.85, pitch * 1.25, pitch * 1.15, pitch * 0.75]);
  cry(output, "sine", t, 0.5, 0.5, [pitch * 0.85, pitch * 1.25, pitch * 1.15, pitch * 0.75]);
});
// A dog and a cat that meet play chase, and it always ends in a cuddle.
function meetDog(cat) {
  const dog = nearest(
    cat,
    others(cat, "dog").filter((other) => {
      return !other.friend;
    })
  );
  if (!dog || cat.friend) {
    return false;
  }
  dog.friend = cat;
  cat.friend = dog;
  if (there(dog.ball)) {
    dog.ball.heldBy = null;
  }
  [dog, cat].forEach((animal) => {
    animal.life = Math.max(animal.life, clock() - animal.born + 8);
  });
  cat.to = spot(cat, 0.4, 0.8);
  does(dog, "chase");
  does(cat, "run");
  say(dog, "woof", 0.7);
  return true;
}
function cuddle(emoji, modeTime, dt) {
  // side by side, leaning in
  const friend = emoji.friend;
  let side;
  if (emoji.x < friend.x || (emoji.x === friend.x && emoji.act.name === "dog")) {
    side = -1;
  } else {
    side = 1;
  }
  if (emoji.act.name === "dog") {
    const targetX = besideX(emoji, friend, side, 0.4);
    go(emoji, targetX, friend.y, 0.5, dt);
  }
  emoji.face = -side;
  emoji.rotation = -side * (0.12 + 0.05 * Math.sin(modeTime * 4));
  if (counts(emoji, Math.floor(modeTime / 0.9)) && emoji.act.name === "cat") {
    say(emoji, "purr", 0.8);
    puff(emoji, "💕", 1);
  }
  return modeTime > 2.8 || friend.end || friend.gone;
}
// Modes: hello, stalk, pounce, sit, nap, run, cuddle.
// Moves on: hello → stalk (after 0.7 s); stalk → nap, pounce (after 1 s); pounce → sit; sit → stalk (after 0.9
//   s); run → stalk, cuddle (after 3.2 s); cuddle → stalk (after the cuddle).
// Its own fields: yarn, pounces.
act("cat", "🐱 🐈 🐈~⬛", {
  voice: "meow",
  start(emoji) {
    const place = spot(emoji, 0.3, 0.45);
    emoji.yarn = bring(emoji, "🧶", place.x, place.y);
    emoji.pounces = 0;
  },
  step(emoji, modeTime, dt, t) {
    const y = emoji.yarn;
    let stretch;
    let place;
    let cat;
    // in a lion's line
    if (emoji.leader && behind(emoji, t, dt)) {
      return;
    }
    if (emoji.mode !== "run" && emoji.mode !== "cuddle" && emoji.mode !== "hello" && meetDog(emoji)) {
      return;
    }
    switch (emoji.mode) {
      case "hello": // a good stretch
        stretch = Math.sin(clamp(modeTime / 0.7, 0, 1) * Math.PI);
        emoji.scaleX = 1 + 0.15 * stretch;
        emoji.scaleY = 1 - 0.12 * stretch;
        if (modeTime > 0.7) {
          does(emoji, "stalk");
        }
        break;
      case "stalk": // low and wiggling
        if (!there(y) || emoji.pounces >= 3) {
          does(emoji, "nap");
          break;
        }
        emoji.scaleY = 0.85;
        emoji.scaleX = 1.06;
        if (modeTime > 0.5) {
          emoji.rotation = 0.06 * Math.sin(modeTime * 40);
        }
        if (modeTime < 0.5) {
          go(emoji, y.x, y.y, 0.12, dt);
        }
        if (modeTime > 1) {
          emoji.to = { x: y.x, y: y.y - emoji.size * 0.15 };
          does(emoji, "pounce");
        }
        break;
      case "pounce":
        if (!leap(emoji, emoji.to.x, emoji.to.y, modeTime, 0.4, 0.18)) {
          break;
        }
        emoji.pounces++;
        say(emoji, "hop", 0.6);
        // bats it away
        if (there(y)) {
          place = spot(emoji, 0.3, 0.5);
          toss(y, place.x, place.y, 1.1, 0.02, 14);
        }
        does(emoji, "sit");
        break;
      case "sit":
        emoji.rotation = 0.05 * Math.sin(modeTime * 5);
        if (modeTime > 0.9) {
          does(emoji, "stalk");
        }
        break;
      case "nap": // beside another cat, if there is one
        cat = nearest(emoji, others(emoji, "cat"));
        if (cat && !go(emoji, cat.x + sideOf(emoji, cat) * emoji.size * 0.75, cat.y, 0.3, dt)) {
          trot(emoji, modeTime, 9, 0.05);
          break;
        }
        emoji.asleep = true;
        emoji.scaleX = 1.05 + 0.03 * Math.sin(modeTime * 3);
        emoji.scaleY = 0.92 + 0.04 * Math.sin(modeTime * 3);
        if (counts(emoji, Math.floor(modeTime / 1.3))) {
          say(emoji, "purr", 0.8);
          puff(emoji, cat ? "💕" : "💤", 1);
        }
        break;
      case "run":
        trot(emoji, modeTime, 16, 0.12);
        if (emoji.friend.end || emoji.friend.gone) {
          does(emoji, "stalk");
          break;
        }
        if (Math.hypot(emoji.to.x - emoji.x, emoji.to.y - emoji.y) < shortSide * 0.05) {
          emoji.to = spot(emoji, 0.4, 0.8);
        }
        go(emoji, emoji.to.x, emoji.to.y, 0.75, dt);
        if (modeTime > 3.2) {
          does(emoji, "cuddle");
          does(emoji.friend, "cuddle");
        }
        break;
      case "cuddle":
        if (cuddle(emoji, modeTime, dt)) {
          does(emoji, "stalk");
        }
        break;
    }
  },
});

// ---- Rabbit: hops in threes to its carrots and nibbles them up ----
addVoice("crunch", 0.2, (output, frequency, t) => {
  hiss(output, t, 0.018, 0.7, "bandpass", 2400);
  hiss(output, t + 0.04, 0.012, 0.5, "bandpass", 1700);
});
function bringCarrots(emoji) {
  emoji.carrots = [];
  for (let k = 0; k < 2; k++) {
    const place = spot(emoji, 0.25, 0.5);
    emoji.carrots.push(bring(emoji, "🥕", place.x, place.y));
  }
}
// Modes: hello, hops, nibble, joy.
// Moves on: hello → hops (after 0.5 s); hops → joy, nibble (on getting there); nibble → hops (once it has eaten);
//   joy → hops.
act("rabbit", "🐰 🐇", {
  voice: "hop",
  start: bringCarrots,
  step(emoji, modeTime, dt) {
    let cycleTime;
    let progress;
    let step;
    emoji.carrots = emoji.carrots.filter(there);
    const carrot = aimAt(emoji, emoji.carrots);
    switch (emoji.mode) {
      case "hello":
        if (modeTime > 0.5) {
          does(emoji, "hops");
        }
        break;
      case "hops": {
        // hop, hop, hop, and a twitch of the nose
        if (!carrot) {
          does(emoji, "joy");
          break;
        }
        cycleTime = modeTime % 1.05;
        step = Math.floor(modeTime / 1.05) * 3 + Math.min(3, Math.floor(cycleTime / 0.2));
        if (cycleTime > 0.6) {
          emoji.scaleX = 1 + 0.05 * Math.sin(modeTime * 45);
          emoji.x1 = emoji.x;
          break;
        }
        if (counts(emoji, step)) {
          say(emoji, "hop", 0.45);
        }
        emoji.lift = Math.sin(((cycleTime % 0.2) / 0.2) * Math.PI) * emoji.size * 0.28;
        emoji.scaleY = 1 + (0.12 * emoji.lift) / emoji.size;
        const targetX = carrot.x + (emoji.head ? 0 : sideOf(emoji, carrot) * emoji.size * 0.45);
        const targetY = carrot.y - (emoji.head ? emoji.size * 0.35 : 0);
        if (go(emoji, targetX, targetY, 0.55, dt)) {
          faceToward(emoji, carrot);
          emoji.meal = carrot;
          does(emoji, "nibble");
        }
        break;
      }
      case "nibble":
        if (
          munch(emoji, emoji.meal, modeTime, 0.24, "crunch", {
            bite: 0.21,
            loud: 0.6,
            bob: 14,
            dip: 0.04,
            each(thing) {
              sparkle(thing.x, thing.y, "#ff9a3a", 3);
            },
          })
        ) {
          does(emoji, "hops");
        }
        break;
      case "joy": // all gone: a big happy leap with a twist
        progress = clamp(modeTime / 0.7, 0, 1);
        if (counts(emoji, 0)) {
          say(emoji, "boing", 0.7);
        }
        emoji.lift = 4 * progress * (1 - progress) * shortSide * 0.2;
        emoji.rotation = emoji.face * progress * TAU;
        if (progress >= 1) {
          bringCarrots(emoji);
          does(emoji, "hops");
        }
        break;
    }
  },
});

// ---- Chicken: pecks, and lays eggs that hatch into chicks ----
addVoice("cluck", 0.5, (output, frequency, t) => {
  const pitch = near(frequency, 480);
  const filter = through(output, "lowpass", 1800);
  [0, 0.16].forEach((delay) => {
    cry(filter, "sawtooth", t + delay, 0.07, 0.7, [pitch * 0.8, pitch * 1.3, pitch * 0.9]);
  });
});
addVoice("bagawk", 0.9, (output, frequency, t) => {
  const pitch = near(frequency, 480);
  const filter = through(output, "lowpass", 1900);
  [0, 0.13].forEach((delay) => {
    cry(filter, "sawtooth", t + delay, 0.07, 0.6, [pitch * 0.8, pitch * 1.2, pitch * 0.9]);
  });
  cry(filter, "sawtooth", t + 0.27, 0.4, 0.7, [pitch, pitch * 1.75, pitch * 1.6, pitch]);
});
addVoice("crow", 1.3, (output, frequency, t) => {
  // cock-a-doodle-doo
  const pitch = near(frequency, 480);
  const filter = through(output, "lowpass", 1900);
  cry(filter, "sawtooth", t, 0.12, 0.6, [pitch, pitch * 1.2]);
  cry(filter, "sawtooth", t + 0.15, 0.1, 0.6, [pitch * 1.3, pitch * 1.35]);
  cry(filter, "sawtooth", t + 0.28, 0.16, 0.6, [pitch * 1.5, pitch * 1.6]);
  cry(filter, "sawtooth", t + 0.47, 0.6, 0.7, [pitch * 1.7, pitch * 1.9, pitch * 1.6, pitch * 1.1]);
});
addVoice("peep", 0.3, (output, frequency, t) => {
  tone(output, "sine", near(frequency, 1900), t, 0.008, 0.45, 0.035, [0.85, 1.2, 0.06]);
});
function hatch(egg, t, dt) {
  const age = t - egg.laid;
  if (age < 1.2) {
    return;
  }
  if (age < 2) {
    egg.rotation = 0.25 * Math.sin(age * 30);
    return;
  }
  if (egg.stage === 0) {
    egg.stage = 1;
    turnInto(egg, "🐣");
    say(egg.owner, "crunch", 0.6);
    say(egg.owner, "peep", 0.6, 0.15);
    sparkle(egg.x, egg.y, "#fff4d0", 8);
  }
  if (age < 3) {
    egg.rotation = 0.1 * Math.sin(age * 12);
    return;
  }
  if (egg.stage === 1) {
    egg.stage = 2;
    turnInto(egg, "🐥");
    say(egg.owner, "peep", 0.6);
    egg.owner.brood.push(egg);
  }
  const position = egg.owner.brood.indexOf(egg);
  follow(egg, aheadIn(egg.owner.brood, position, egg.owner), t, dt);
}
function turnInto(thing, glyph) {
  swapTo(thing, glyph);
  thing.rotation = 0;
  poke(thing);
}
// Modes: hello, strut, lay.
// Moves on: hello → strut (after 0.4 s); strut → lay; lay → strut (after 1.4 s).
// Its own fields: eggs, rooster.
act("chicken", "🐔 🐓", {
  voice: "cluck",
  start(emoji) {
    emoji.eggs = 0;
    emoji.brood = [];
    emoji.rooster = ALL[emoji.index].glyph === "🐓";
    emoji.to = spot(emoji, 0.2, 0.4);
  },
  step(emoji, modeTime, dt, t) {
    let cycleTime;
    let swell;
    let egg;
    switch (emoji.mode) {
      case "hello":
        emoji.rotation = 0.08 * Math.sin(modeTime * 18);
        if (modeTime > 0.4) {
          does(emoji, "strut");
        }
        break;
      case "strut": // a few steps, two pecks at the ground
        cycleTime = modeTime % 1.3;
        if (cycleTime < 0.8) {
          trot(emoji, modeTime, 11, 0.04);
          if (go(emoji, emoji.to.x, emoji.to.y, 0.2, dt)) {
            emoji.to = spot(emoji, 0.2, 0.4);
            // Begin again, or go() would give up on every place at once.
            if (modeTime > 4) {
              does(emoji, "strut");
            }
          }
        } else {
          emoji.rotation = emoji.face * 0.4 * Math.abs(Math.sin(((cycleTime - 0.8) / 0.5) * TAU));
          if (counts(emoji, Math.floor(modeTime / 1.3))) {
            say(emoji, "cluck", 0.5);
          }
        }
        if (modeTime > 2.6 && emoji.eggs < 3) {
          does(emoji, "lay");
        }
        break;
      case "lay":
        if (emoji.rooster) {
          // crows, and up comes the sun
          swell = Math.sin(clamp(modeTime / 1.2, 0, 1) * Math.PI);
          emoji.scaleY = 1 + 0.15 * swell;
          emoji.rotation = -emoji.face * 0.25 * swell;
          if (counts(emoji, 0)) {
            say(emoji, "crow", 0.8);
            puff(emoji, "🌞", 1);
            emoji.eggs++;
          }
          if (modeTime > 1.4) {
            does(emoji, "strut");
          }
          break;
        }
        emoji.scaleY = 0.88;
        emoji.scaleX = 1.08;
        emoji.rotation = 0.05 * Math.sin(modeTime * 40);
        if (modeTime < 0.7) {
          break;
        }
        say(emoji, "bagawk", 0.7);
        emoji.eggs++;
        egg = bring(
          emoji,
          "🥚",
          emoji.x - emoji.face * emoji.size * 0.35,
          emoji.y + emoji.size * 0.35,
          shortSide * 0.09
        );
        if (egg) {
          egg.laid = t;
          egg.stage = 0;
          egg.also = hatch;
        }
        emoji.to = spot(emoji, 0.25, 0.45);
        does(emoji, "strut");
        break;
    }
  },
});

// ---- Duck: waddles and glides, with ducklings in a wobbly line ----
addVoice("quack", 0.6, (output, frequency, t) => {
  const pitch = near(frequency, 270);
  const filter = through(output, "bandpass", 1150);
  [0, 0.2].forEach((delay) => {
    cry(filter, "sawtooth", t + delay, 0.15, 1.3, [pitch * 1.15, pitch * 1.05, pitch * 0.8]);
  });
});
// Modes: hello, waddle, glide.
// Moves on: hello → waddle (after 0.5 s); waddle → glide (on getting there or after 3 s); glide → waddle (on
//   getting there).
act("duck", "🦆", {
  voice: "quack",
  start(emoji) {
    emoji.brood = [];
    emoji.face = emoji.x < W / 2 ? 1 : -1;
    for (let k = 0; k < 4; k++) {
      const dropX = emoji.x - emoji.face * (emoji.size * 0.5 + (k + 1) * shortSide * 0.06);
      const thing = bring(emoji, "🐥", dropX, emoji.y + emoji.size * 0.3, shortSide * 0.075);
      if (!thing) {
        break;
      }
      thing.also = function (self, t, dt) {
        const position = emoji.brood.indexOf(self);
        follow(self, aheadIn(emoji.brood, position, emoji), t, dt);
      };
      emoji.brood.push(thing);
    }
  },
  step(emoji, modeTime, dt) {
    function across() {
      emoji.to = {
        x: emoji.x < W / 2 ? W - emoji.size * 0.6 : emoji.size * 0.6,
        y: insideY(emoji.y + rand(-0.25, 0.25) * shortSide, shortSide * 0.15),
      };
    }
    switch (emoji.mode) {
      case "hello":
        emoji.rotation = 0.12 * Math.sin(modeTime * 20);
        if (modeTime > 0.5) {
          across();
          does(emoji, "waddle");
        }
        break;
      case "waddle":
        emoji.rotation = 0.16 * Math.sin(modeTime * 9);
        emoji.lift = Math.abs(Math.sin(modeTime * 9)) * emoji.size * 0.04;
        if (modeTime > 1 && counts(emoji, Math.floor(modeTime - 1))) {
          // a quack, and the ducklings answer
          if (emoji.count % 2) {
            say(emoji, "quack", 0.6);
          } else {
            say(emoji, "peep", 0.5);
            say(emoji, "peep", 0.4, 0.14);
            say(emoji, "peep", 0.4, 0.27);
          }
        }
        if (go(emoji, emoji.to.x, emoji.to.y, 0.2, dt) || modeTime > 3) {
          across();
          does(emoji, "glide");
        }
        break;
      case "glide": // as if on water
        emoji.lift = Math.sin(modeTime * 3) * shortSide * 0.015;
        emoji.rotation = 0.04 * Math.sin(modeTime * 3);
        if (counts(emoji, Math.floor(modeTime / 0.12))) {
          dot(
            emoji.x - emoji.face * emoji.size * 0.3,
            emoji.y + emoji.size * 0.4,
            -emoji.face * shortSide * 0.05,
            rand(-0.02, 0.05) * shortSide,
            0.8,
            shortSide * 0.007,
            "#a8e4ff"
          );
        }
        if (go(emoji, emoji.to.x, emoji.to.y, 0.33, dt)) {
          across();
          does(emoji, "waddle");
        }
        break;
    }
  },
});

// ---- Frog: sits and croaks, then one huge leap ----
addVoice("ribbit", 0.6, (output, frequency, t) => {
  const pitch = near(frequency, 150);
  const filter = through(output, "bandpass", 900);
  for (let k = 0; k < 3; k++) {
    cry(filter, "sawtooth", t + k * 0.04, 0.035, 1.3, [pitch, pitch * 1.1]);
  }
  for (let k = 0; k < 4; k++) {
    cry(filter, "sawtooth", t + 0.18 + k * 0.04, 0.035, 1.5, [pitch * 1.4, pitch * 1.6]);
  }
});
addVoice("plop", 0.4, (output, frequency, t) => {
  tone(output, "sine", near(frequency, 420), t, 0.004, 0.7, 0.05, [1.3, 0.6, 0.09]);
  hiss(output, t, 0.03, 0.2, "bandpass", 1500);
});
// Modes: hello, sit, leap.
// Moves on: hello/sit → leap; leap → sit.
// Its own fields: pads, croakAt, pad.
act("frog", "🐸", {
  voice: "ribbit",
  start(emoji) {
    emoji.pads = [];
    emoji.croakAt = clock();
    for (let k = 0; k < 3; k++) {
      const place = spot(emoji, 0.35, 0.6);
      const pad = bring(emoji, "🪷", place.x, place.y, shortSide * 0.13) || bring(emoji, "🍃", place.x, place.y);
      if (pad) {
        emoji.pads.push(pad);
      }
    }
  },
  step(emoji, modeTime, dt, t) {
    const sinceCroak = t - emoji.croakAt;
    let freePads;
    let other;
    let dx;
    let dy;
    let distance;
    if (sinceCroak > 0 && sinceCroak < 0.45 && emoji.mode !== "leap") {
      emoji.scaleX = 1 + 0.16 * Math.abs(Math.sin((sinceCroak / 0.45) * TAU));
      emoji.scaleY = 2 - emoji.scaleX;
    }
    switch (emoji.mode) {
      case "hello":
      case "sit":
        if (emoji.mode === "sit" && modeTime > 0.5 && counts(emoji, 0)) {
          // a croak, and any other frogs answer in turn
          emoji.croakAt = t;
          say(emoji, "ribbit", 0.8);
          others(emoji, "frog").forEach((frog, index) => {
            if (frog.mode === "leap") {
              return;
            }
            frog.croakAt = t + 0.5 * (index + 1);
            say(frog, "ribbit", 0.6, 0.5 * (index + 1));
          });
        }
        if (modeTime < emoji.wait) {
          break;
        }
        other = nearest(
          emoji,
          others(emoji).filter((x) => {
            distance = Math.hypot(x.x - emoji.x, x.y - emoji.y);
            return distance > shortSide * 0.12 && distance < shortSide * 0.45;
          })
        );
        if (other && Math.random() < 0.6) {
          // leapfrog
          dx = other.x - emoji.x;
          dy = other.y - emoji.y;
          distance = Math.hypot(dx, dy);
          emoji.over = other;
          emoji.to = {
            x: other.x + (dx / distance) * shortSide * 0.3,
            y: other.y + (dy / distance) * shortSide * 0.3,
          };
        } else {
          freePads = emoji.pads.filter((pad) => {
            return there(pad) && Math.hypot(pad.x - emoji.x, pad.y - emoji.y) > shortSide * 0.2;
          });
          emoji.pad = freePads.length ? pick(freePads) : null;
          emoji.over = null;
          if (emoji.pad) {
            emoji.to = { x: emoji.pad.x, y: emoji.pad.y - emoji.size * 0.3 };
          } else {
            emoji.to = spot(emoji, 0.4, 0.6);
          }
        }
        emoji.to.x = insideX(emoji.to.x, emoji.size * 0.5);
        emoji.to.y = insideY(emoji.to.y, emoji.size * 0.5);
        say(emoji, "boing", 0.5);
        does(emoji, "leap");
        break;
      case "leap":
        emoji.scaleY = 1.12;
        emoji.scaleX = 0.92;
        if (emoji.over && modeTime > 0.3 && counts(emoji, 0)) {
          poke(emoji.over);
        }
        if (!leap(emoji, emoji.to.x, emoji.to.y, modeTime, 0.65, 0.36)) {
          break;
        }
        say(emoji, "plop", 0.7);
        sparkle(emoji.x, emoji.y + emoji.size * 0.4, "#a8e4ff", 8);
        if (there(emoji.pad)) {
          poke(emoji.pad);
        }
        emoji.pad = null;
        emoji.wait = rand(1.2, 2);
        does(emoji, "sit");
        poke(emoji);
        break;
    }
  },
});

// ---- Elephant: heavy steps that shake the ground, and a trunk full of water ----
addVoice("trumpet", 1, (output, frequency, t) => {
  const pitch = near(frequency, 330);
  const filter = through(output, "lowpass", 1700);
  cry(filter, "sawtooth", t, 0.12, 0.5, [pitch * 0.9, pitch * 1.3]);
  const oscillator = cry(filter, "sawtooth", t + 0.12, 0.6, 0.65, [
    pitch * 1.3,
    pitch * 1.7,
    pitch * 1.65,
    pitch * 1.2,
  ]);
  const lfo = audioContext.createOscillator();
  const depth = audioContext.createGain();
  lfo.frequency.value = 22;
  depth.gain.value = pitch * 0.06;
  lfo.connect(depth);
  depth.connect(oscillator.frequency);
  lfo.start(t + 0.12);
  lfo.stop(t + 0.8);
});
addVoice("stomp", 0.5, (output, frequency, t) => {
  tone(output, "sine", 95, t, 0.006, 0.9, 0.07, [1.4, 0.8, 0.08]);
  tone(output, "triangle", 190, t, 0.004, 0.25, 0.04, [1.3, 0.7, 0.06]);
});
addVoice("splash", 0.5, (output, frequency, t) => {
  hiss(output, t, 0.06, 0.4, "bandpass", 1600);
  tone(output, "sine", near(frequency, 700), t, 0.004, 0.3, 0.04, [0.7, 1.4, 0.08]);
});
function stepDrop(drop, t, dt) {
  // a drop of water; whoever it hits gets wet
  drop.vy += shortSide * 1.6 * dt;
  drop.x += drop.vx * dt;
  drop.y += drop.vy * dt;
  const hit = bigs.filter((other) => {
    return other !== drop.owner && !other.end && Math.hypot(other.x - drop.x, other.y - drop.y) < other.size * 0.45;
  })[0];
  if (hit) {
    sparkle(drop.x, drop.y, "#8fd8ff", 3);
    if (!(t - hit.wetAt < 2)) {
      hit.wetAt = t;
      sound("splash", stepAt(hit.y), 0.5 * drop.owner.loud, panAt(hit.x), 0, true);
    }
    return false;
  }
  return drop.y < H + drop.size && t - drop.born < 3;
}
// Modes: hello, walk, spray.
// Moves on: hello → walk (after 0.8 s); walk → spray (after 3 s); spray → walk (after 1.5 s).
act("elephant", "🐘 🦣", {
  voice: "trumpet",
  start(emoji) {
    emoji.size *= 1.35;
    emoji.to = spot(emoji, 0.3, 0.6);
  },
  step(emoji, modeTime, dt, t) {
    let swell;
    let cycleTime;
    let fade;
    let near;
    switch (emoji.mode) {
      case "hello":
        swell = Math.sin(clamp(modeTime / 0.8, 0, 1) * Math.PI);
        emoji.rotation = emoji.face * -0.16 * swell;
        if (modeTime > 0.8) {
          does(emoji, "walk");
        }
        break;
      case "walk": // every footstep makes the others bounce
        cycleTime = modeTime % 0.6;
        emoji.lift = Math.sin((cycleTime / 0.6) * Math.PI) * emoji.size * 0.05;
        emoji.rotation = 0.05 * Math.sin((modeTime / 0.6) * Math.PI);
        if (modeTime > 0.5 && counts(emoji, Math.floor(modeTime / 0.6))) {
          say(emoji, "stomp", 0.8);
          others(emoji).forEach((other) => {
            other.joltAt = t + (Math.hypot(other.x - emoji.x, other.y - emoji.y) / shortSide) * 0.12;
          });
        }
        if (go(emoji, emoji.to.x, emoji.to.y, 0.13, dt)) {
          emoji.to = spot(emoji, 0.3, 0.6);
        }
        if (modeTime > 3) {
          near = nearest(
            emoji,
            others(emoji).filter((other) => {
              return Math.abs(other.x - emoji.x) > emoji.size * 0.4;
            })
          );
          if (near) {
            if (near.x > emoji.x) {
              emoji.face = 1;
            } else {
              emoji.face = -1;
            }
          } else if (emoji.x < W / 2) {
            emoji.face = 1;
          } else {
            emoji.face = -1;
          }
          does(emoji, "spray");
        }
        break;
      case "spray":
        fade = Math.min(1, modeTime / 0.3, Math.max(0, (1.5 - modeTime) / 0.3));
        emoji.rotation = emoji.face * -0.2 * fade;
        if (modeTime > 0.3 && modeTime < 1.2 && counts(emoji, Math.floor((modeTime - 0.3) / 0.06))) {
          const i = placeOf["💧"];
          let small;
          if (emoji.count === 1) {
            say(emoji, "trumpet", 0.5);
            say(emoji, "splash", 0.5, 0.2);
          }
          if (drawable(i)) {
            small = popSmall(
              emoji.x + emoji.face * emoji.size * 0.45,
              emoji.y - emoji.size * 0.15,
              i,
              emoji.face * shortSide * rand(0.35, 1.05),
              -shortSide * rand(0.45, 0.85),
              3,
              shortSide * rand(0.035, 0.06)
            );
            small.owner = emoji;
            small.step = stepDrop;
            small.rotation = 0;
          }
        }
        if (modeTime > 1.5) {
          emoji.to = spot(emoji, 0.3, 0.6);
          does(emoji, "walk");
        }
        break;
    }
  },
});

// ---- Bee: loops from flower to flower ----
addVoice("buzz", 0.7, (output, frequency, t) => {
  const pitch = near(frequency, 210);
  const filter = through(output, "lowpass", 1000);
  const oscillator = cry(filter, "sawtooth", t, 0.6, 0.4, [pitch * 0.95, pitch * 1.1, pitch, pitch * 1.12]);
  const lfo = audioContext.createOscillator();
  const depth = audioContext.createGain();
  lfo.frequency.value = 13;
  depth.gain.value = pitch * 0.05;
  lfo.connect(depth);
  depth.connect(oscillator.frequency);
  lfo.start(t);
  lfo.stop(t + 0.62);
});
const FLOWERS = ["🌸", "🌼", "🌻", "🌷", "🌺", "🌹", "💐"];
function isFlower(emoji) {
  return FLOWERS.indexOf(ALL[emoji.index].glyph) >= 0;
}
// Modes: hello, choose, fly, sip.
// Moves on: hello → choose (after 0.5 s); choose → fly; fly → choose; sip → choose (after 0.8 s).
act("bee", "🐝", {
  voice: "buzz",
  start(emoji) {
    emoji.size *= 0.7;
    emoji.flowers = shuffle(FLOWERS)
      .slice(0, 3)
      .map((glyph) => {
        const place = spot(emoji, 0.3, 0.55);
        const thing = bring(emoji, glyph, place.x, place.y, shortSide * 0.13);
        if (thing) {
          thing.also = function (self, t) {
            if (!self.toss) {
              self.rotation = 0.08 * Math.sin(t * 2 + self.born * 5);
            }
          };
        }
        return thing;
      });
  },
  step(emoji, modeTime, dt, t) {
    let flowers;
    let loopSize;
    emoji.lift = Math.sin(t * 34) * emoji.size * 0.02; // wings going
    switch (emoji.mode) {
      case "hello":
        emoji.rotation = 0.1 * Math.sin(modeTime * 30);
        if (modeTime > 0.5) {
          does(emoji, "choose");
        }
        break;
      case "choose": // any flower but the last one, big ones too
        flowers = emoji.flowers
          .filter(there)
          .concat(others(emoji).filter(isFlower))
          .filter((x) => {
            return x !== emoji.flower;
          });
        emoji.flower = flowers.length ? pick(flowers) : null;
        emoji.to = spot(emoji, 0.3, 0.6);
        does(emoji, "fly");
        break;
      case "fly":
        flowers = emoji.flower;
        if (flowers && (flowers.gone || flowers.end)) {
          does(emoji, "choose");
          break;
        }
        if (flowers) {
          emoji.to = { x: flowers.x, y: flowers.y - flowers.size * 0.5 - emoji.size * 0.2 };
        }
        loopSize = Math.min(
          1,
          modeTime / 0.4,
          Math.hypot(emoji.to.x - emoji.x, emoji.to.y - emoji.y) / (shortSide * 0.15)
        ); // loops fade as it lands
        emoji.dx = Math.sin(modeTime * 7) * shortSide * 0.07 * loopSize;
        emoji.lift += (1 - Math.cos(modeTime * 7)) * shortSide * 0.05 * loopSize;
        emoji.rotation = 0.25 * Math.sin(modeTime * 7) * loopSize;
        if (counts(emoji, Math.floor(modeTime / 0.6))) {
          say(emoji, "buzz", 0.4);
        }
        if (go(emoji, emoji.to.x, emoji.to.y, 0.36, dt)) {
          does(emoji, flowers ? "sip" : "choose");
        }
        break;
      case "sip":
        if (counts(emoji, 0) && emoji.flower) {
          poke(emoji.flower);
          say(emoji, "glass", 0.5);
          sparkle(emoji.flower.x, emoji.flower.y, "#ffe04a", 8);
        }
        emoji.rotation = 0.12 * Math.sin(modeTime * 16);
        if (modeTime > 0.8) {
          does(emoji, "choose");
        }
        break;
    }
  },
});

// ---- Mouse: scurries to cheese, and hides behind anyone bigger ----
addVoice("squeak", 0.4, (output, frequency, t) => {
  const pitch = near(frequency, 1500);
  [0, 0.11].forEach((delay) => {
    cry(output, "sine", t + delay, 0.07, 0.35, [pitch, pitch * 1.25, pitch * 1.1]);
  });
});
// Wander from place to place; true on each arrival. It has its own
// clock, so a hand in the way only costs it a few seconds.
function wander(emoji, dt, speed, near, far) {
  const t = clock();
  if (!emoji.to || t - emoji.toAt > WANDER_FOR) {
    emoji.to = spot(emoji, near ?? WANDER_NEAR, far ?? WANDER_FAR);
    emoji.toAt = t;
  }
  if (walkTo(emoji, emoji.to.x, emoji.to.y, speed, dt)) {
    emoji.to = null;
    return true;
  }
  return false;
}
function bringCheese(emoji) {
  const place = spot(emoji, 0.3, 0.55);
  emoji.cheese = bring(emoji, "🧀", place.x, place.y, shortSide * 0.09);
}
// Modes: hello, scurry, nibble, hide.
// Moves on: hello → scurry (after 0.4 s); scurry → nibble (on getting there); nibble → scurry; hide → scurry.
// Its own fields: cover.
act("mouse", "🐭 🐁", {
  voice: "squeak",
  front: "🐭",
  start(emoji) {
    emoji.size *= 0.75;
    emoji.hidAt = -9;
    bringCheese(emoji);
  },
  step(emoji, modeTime, dt, t) {
    let cheese = emoji.cheese;
    let cover;
    let cycleTime;
    let side;
    if (emoji.mode === "scurry" && t - emoji.hidAt > 5) {
      cover = nearest(
        emoji,
        others(emoji).filter((x) => {
          return x.size > emoji.size * 1.3 && Math.hypot(x.x - emoji.x, x.y - emoji.y) < shortSide * 0.4;
        })
      );
      if (cover) {
        emoji.cover = cover;
        emoji.hidAt = t;
        say(emoji, "squeak", 0.5);
        does(emoji, "hide");
      }
    }
    switch (emoji.mode) {
      case "hello":
        emoji.scaleX = 1 + 0.06 * Math.sin(modeTime * 50);
        if (modeTime > 0.4) {
          does(emoji, "scurry");
        }
        break;
      case "scurry": {
        // dash, stop and sniff, dash
        if (!there(cheese)) {
          bringCheese(emoji);
          cheese = emoji.cheese;
          if (!cheese) {
            trot(emoji, modeTime, 30, 0.05);
            wander(emoji, dt, 0.5);
            break;
          }
        }
        cycleTime = modeTime % 0.6;
        // whiskers twitch
        if (cycleTime > 0.35) {
          emoji.scaleX = 1 + 0.05 * Math.sin(modeTime * 60);
          break;
        }
        trot(emoji, modeTime, 30, 0.05);
        const targetX = cheese.x + (emoji.head ? 0 : sideOf(emoji, cheese) * emoji.size * 0.4);
        const targetY = cheese.y - (emoji.head ? emoji.size * 0.3 : 0);
        if (go(emoji, targetX, targetY, 0.9, dt)) {
          faceToward(emoji, cheese);
          does(emoji, "nibble");
        }
        break;
      }
      case "nibble":
        if (!there(cheese) || outOfReach(emoji, cheese, 0.9)) {
          does(emoji, "scurry");
          break;
        }
        munch(emoji, cheese, modeTime, 0.22, "crunch", {
          bite: 0.17,
          loud: 0.35,
          wait: 0.15,
          bob: 18,
          dip: 0.04,
          each(thing) {
            sparkle(thing.x, thing.y, "#ffd84a", 2);
            if (emoji.count % 3 === 0) {
              say(emoji, "squeak", 0.4);
            }
          },
        });
        break;
      case "hide": // tucked in behind, peeking out now and then
        cover = emoji.cover;
        if (!cover || cover.end || cover.gone || modeTime > 3.2) {
          does(emoji, "scurry");
          break;
        }
        emoji.under = true;
        side = sideOf(emoji, cover);
        go(emoji, cover.x + side * cover.size * 0.18, cover.y - cover.size * 0.08, 1.1, dt);
        emoji.face = -side;
        emoji.dx = side * Math.max(0, Math.sin(modeTime * 2.2 - 1)) * cover.size * 0.3;
        if (modeTime > 1 && counts(emoji, Math.floor((modeTime - 1) / 1.4))) {
          say(emoji, "squeak", 0.45);
        }
        break;
    }
  },
});

// ---- Monkey: swings along the top, grabs a banana, copies the last animal ----
addVoice("oohah", 0.9, (output, frequency, t) => {
  const pitch = near(frequency, 420);
  const filter = through(output, "lowpass", 1600);
  [0, 0.16].forEach((delay) => {
    cry(filter, "triangle", t + delay, 0.13, 0.9, [pitch * 0.8, pitch * 1.05]);
  });
  [0.34, 0.5].forEach((delay) => {
    cry(filter, "triangle", t + delay, 0.13, 0.9, [pitch * 1.3, pitch * 1.55, pitch * 1.4]);
  });
});
// eslint-disable-next-line prefer-const -- screen.js sets it
let lastActor = null; // the animal that came last, for the monkey to copy
// Modes: hello, climb, swing, drop, eat, copy.
// Moves on: hello → climb (after 0.5 s); climb → swing (on getting there); swing → drop; drop → eat; eat → copy
//   (once it has eaten); copy → climb.
act("monkey", "🐵 🐒", {
  voice: "oohah",
  front: "🐵",
  start(emoji) {
    emoji.direction = emoji.x < W / 2 ? 1 : -1;
  },
  step(emoji, modeTime, dt) {
    const banana = emoji.banana;
    let wave;
    let place;
    let model;
    switch (emoji.mode) {
      case "hello":
        emoji.rotation = 0.15 * Math.sin(modeTime * 16);
        if (modeTime > 0.5) {
          say(emoji, "oohah", 0.6);
          does(emoji, "climb");
        }
        break;
      case "climb": {
        // up to the top
        trot(emoji, modeTime, 14, 0.08);
        const targetX = emoji.x + emoji.direction * shortSide * 0.1;
        if (go(emoji, targetX, emoji.size * 0.6, 0.7, dt)) {
          does(emoji, "swing");
        }
        break;
      }
      case "swing": // hand over hand along the top edge
        wave = Math.sin(modeTime * 4.4);
        emoji.rotation = 0.35 * wave;
        emoji.lift = -Math.abs(Math.cos(modeTime * 4.4)) * shortSide * 0.05;
        emoji.face = emoji.direction;
        emoji.x += emoji.direction * shortSide * 0.22 * dt;
        emoji.y += (emoji.size * 0.6 - emoji.y) * Math.min(1, dt * 4);
        if (atEdge(emoji, emoji.direction)) {
          emoji.direction = -emoji.direction;
        }
        if (modeTime > 1 && !there(banana)) {
          place = spot(emoji, 0.35, 0.6);
          emoji.banana = bring(emoji, "🍌", place.x, Math.max(place.y, H * 0.45));
        }
        if (modeTime > 2.6 && there(banana)) {
          emoji.to = { x: banana.x, y: banana.y - emoji.size * 0.2 };
          say(emoji, "boing", 0.5);
          does(emoji, "drop");
        }
        break;
      case "drop":
        if (!leap(emoji, emoji.to.x, emoji.to.y, modeTime, 0.6, 0.08)) {
          break;
        }
        if (there(banana)) {
          banana.heldBy = emoji;
          banana.toss = null;
        }
        does(emoji, "eat");
        break;
      case "eat": // a happy bounce at each bite
        if (munch(emoji, banana, modeTime, 0.45, "crunch", { bite: 0.2, loud: 0.45, wait: 0.3, bob: 7, dip: -0.06 })) {
          does(emoji, "copy");
        }
        break;
      case "copy": // does whatever the last animal does, right beside it
        model = lastActor;
        if (!model || model === emoji || model.end || model.gone || modeTime > 4) {
          emoji.direction = emoji.x < W / 2 ? 1 : -1;
          does(emoji, "climb");
          break;
        }
        if (counts(emoji, 0)) {
          say(emoji, "oohah", 0.6);
        }
        go(emoji, besideX(emoji, model, sideOf(emoji, model), 0.5), model.y, 0.6, dt);
        emoji.lift = (model.lift / model.size) * emoji.size;
        emoji.rotation = model.rotation;
        emoji.scaleX = model.scaleX;
        emoji.scaleY = model.scaleY;
        emoji.dx = model.dx;
        emoji.face = model.face;
        break;
    }
  },
});

// ---- Horse: gallops across, and any other horses join in ----
// Unicorns and zebras run with the horses; a unicorn leaves a rainbow.
addVoice("neigh", 1.1, (output, frequency, t) => {
  const pitch = near(frequency, 520);
  const filter = through(output, "lowpass", 2200);
  const oscillator = cry(filter, "sawtooth", t, 0.85, 0.5, [
    pitch * 1.2,
    pitch * 1.5,
    pitch * 1.35,
    pitch * 1.1,
    pitch * 0.8,
  ]);
  const lfo = audioContext.createOscillator();
  const depth = audioContext.createGain();
  lfo.frequency.value = 16;
  depth.gain.value = pitch * 0.07;
  lfo.connect(depth);
  depth.connect(oscillator.frequency);
  lfo.start(t);
  lfo.stop(t + 0.9);
});
addVoice("clop", 0.3, (output, frequency, t) => {
  [0, 0.09].forEach((delay) => {
    tone(output, "triangle", near(frequency, 1100), t + delay, 0.002, 0.5, 0.02, [1.2, 0.8, 0.03]);
  });
});
const RAINBOW = ["#ff6b6b", "#ffb347", "#ffe66b", "#7be37b", "#6bc8ff", "#b48cff"];
function gallopTo(emoji, direction) {
  emoji.direction = direction;
  emoji.to = {
    x: direction > 0 ? W - emoji.size * 0.6 : emoji.size * 0.6,
    y: insideY(emoji.y + rand(-0.15, 0.15) * shortSide, shortSide * 0.2),
  };
  does(emoji, "gallop");
}
// Modes: hello, gallop, graze.
// Moves on: gallop → graze (on getting there).
// Its own fields: unicorn.
act("horse", "🐴 🐎 🦄 🦓", {
  voice: "neigh",
  front: "🐴",
  start(emoji) {
    emoji.unicorn = ALL[emoji.index].glyph === "🦄";
  },
  step(emoji, modeTime, dt, t) {
    let swell;
    let wave;
    switch (emoji.mode) {
      case "hello": // up on its back legs
        swell = Math.sin(clamp(modeTime / 0.8, 0, 1) * Math.PI);
        emoji.rotation = -emoji.face * 0.3 * swell;
        if (counts(emoji, 0)) {
          say(emoji, "neigh", 0.6);
        }
        if (modeTime > 0.8) {
          gallopTo(emoji, emoji.x < W / 2 ? 1 : -1);
          others(emoji, "horse").forEach((other) => {
            if (other.mode === "graze" || other.mode === "hello") {
              gallopTo(other, emoji.direction);
            }
          });
        }
        break;
      case "gallop":
        wave = Math.sin(modeTime * 9);
        emoji.lift = Math.abs(wave) * emoji.size * 0.13;
        emoji.rotation = 0.08 * wave;
        if (counts(emoji, Math.floor((modeTime * 9) / Math.PI))) {
          say(emoji, "clop", 0.4);
        }
        if (emoji.unicorn) {
          dot(
            emoji.x - emoji.face * emoji.size * 0.4,
            emoji.y - emoji.lift + rand(-0.1, 0.1) * emoji.size,
            -emoji.face * shortSide * 0.1,
            0,
            0.9,
            shortSide * 0.012,
            RAINBOW[Math.floor(t * 12) % 6]
          );
        }
        if (go(emoji, emoji.to.x, emoji.to.y, 0.55, dt)) {
          does(emoji, "graze");
        }
        break;
      case "graze": // head down for a bite of grass, then off the other way
        emoji.rotation = emoji.face * 0.18 * Math.min(1, modeTime / 0.3);
        if (modeTime > 0.4 && counts(emoji, Math.floor((modeTime - 0.4) / 0.5))) {
          say(emoji, "crunch", 0.3);
        }
        if (emoji.unicorn && counts(emoji, 0)) {
          puff(emoji, "🌈", 1);
          sparkle(emoji.x, emoji.y - emoji.size * 0.4, "#fff6b0", 10);
        }
        if (modeTime > 1.8) {
          gallopTo(emoji, -emoji.direction);
          if (Math.random() < 0.5) {
            say(emoji, "neigh", 0.5);
          }
          others(emoji, "horse").forEach((other) => {
            if (other.mode === "graze") {
              gallopTo(other, emoji.direction);
            }
          });
        }
        break;
    }
  },
});

// ---- Cow: ambles about munching flowers; the other cows moo back ----
addVoice("moo", 1.3, (output, frequency, t) => {
  const pitch = near(frequency, 150);
  const filter = through(output, "lowpass", 800);
  cry(filter, "sawtooth", t, 1, 0.9, [pitch * 0.9, pitch * 1.05, pitch * 1.05, pitch * 0.85]);
  cry(output, "sine", t, 1, 0.5, [pitch * 0.9, pitch * 1.05, pitch * 1.05, pitch * 0.85]);
});
function bringFlowers(emoji, count) {
  emoji.flowers = [];
  for (let k = 0; k < count; k++) {
    const place = spot(emoji, 0.25, 0.5);
    const thing = bring(emoji, pick(["🌼", "🌸", "🌷", "🌻"]), place.x, place.y);
    if (thing) {
      emoji.flowers.push(thing);
    }
  }
}
// Modes: hello, amble, munch, moo.
// Moves on: hello → amble (after 0.6 s); amble → munch (on getting there); munch → moo (once it has eaten); moo →
//   amble (after 1.4 s).
act("cow", "🐮 🐄 🐂 🐃 🦬", {
  voice: "moo",
  front: "🐮",
  start(emoji) {
    bringFlowers(emoji, 3);
  },
  step(emoji, modeTime, dt, t) {
    let flower;
    emoji.flowers = emoji.flowers.filter(there);
    switch (emoji.mode) {
      case "hello":
        emoji.rotation = 0.06 * Math.sin(modeTime * 6);
        if (modeTime > 0.6) {
          does(emoji, "amble");
        }
        break;
      case "amble": {
        // slow, swaying steps
        flower = aimAt(emoji, emoji.flowers);
        if (!flower) {
          bringFlowers(emoji, 3);
          break;
        }
        emoji.rotation = 0.05 * Math.sin(modeTime * 4);
        emoji.lift = Math.abs(Math.sin(modeTime * 4)) * emoji.size * 0.025;
        const targetX = flower.x + (emoji.head ? 0 : sideOf(emoji, flower) * emoji.size * 0.45);
        const targetY = flower.y - (emoji.head ? emoji.size * 0.3 : 0);
        if (go(emoji, targetX, targetY, 0.12, dt)) {
          faceToward(emoji, flower);
          emoji.meal = flower;
          does(emoji, "munch");
        }
        break;
      }
      case "munch":
        emoji.rotation = emoji.face * 0.12;
        if (munch(emoji, emoji.meal, modeTime, 0.4, "crunch", { bite: 0.2, loud: 0.35, wait: 0.3, bob: 9 })) {
          emoji.rotation = 0;
          does(emoji, "moo");
        }
        break;
      case "moo": // a big moo, and every other cow answers in turn
        emoji.rotation = -emoji.face * 0.12 * Math.sin(clamp(modeTime / 1.2, 0, 1) * Math.PI);
        if (counts(emoji, 0)) {
          say(emoji, "moo", 0.8);
          others(emoji, "cow").forEach((other, index) => {
            say(other, "moo", 0.55, 1.1 * (index + 1));
            other.pokeAt = t + 1.1 * (index + 1);
          });
        }
        if (modeTime > 1.4) {
          does(emoji, "amble");
        }
        break;
    }
  },
});

// ---- Pig: rolls in a mud puddle, piglets copy it, then snuffles for apples ----
addVoice("oink", 0.5, (output, frequency, t) => {
  const pitch = near(frequency, 260);
  const filter = through(output, "bandpass", 700);
  [0, 0.17].forEach((delay) => {
    cry(filter, "sawtooth", t + delay, 0.1, 1.4, [pitch * 1.15, pitch * 0.8]);
  });
});
addVoice("squelch", 0.4, (output, frequency, t) => {
  hiss(output, t, 0.05, 0.5, "lowpass", 500);
  tone(output, "sine", near(frequency, 200), t, 0.006, 0.5, 0.05, [1.4, 0.7, 0.1]);
});
// Modes: hello, trot, roll, snuffle, eat.
// Moves on: trot → snuffle (if that has gone), roll (on getting there); roll → snuffle (after 1.7 s); snuffle →
//   eat (on getting there); eat → snuffle.
// Its own fields: mud.
act("pig", "🐷 🐖", {
  voice: "oink",
  front: "🐷",
  start(emoji) {
    const place = spot(emoji, 0.3, 0.5);
    emoji.mud = bring(emoji, "🟤", place.x, place.y, shortSide * 0.16);
    if (emoji.mud) {
      emoji.mud.scaleX = 1.9;
      emoji.mud.scaleY = 0.45;
    }
    emoji.brood = [];
    for (let k = 0; k < 2; k++) {
      const thing = bring(
        emoji,
        "🐷",
        emoji.x - (k + 1) * shortSide * 0.08,
        emoji.y + emoji.size * 0.3,
        shortSide * 0.08
      );
      if (!thing) {
        break;
      }
      thing.also = function (self, t, dt) {
        const position = emoji.brood.indexOf(self);
        if (emoji.mode === "roll" && there(emoji.mud)) {
          // in they go too
          self.x += (emoji.mud.x + (position ? 1 : -1) * emoji.mud.size * 0.6 - self.x) * Math.min(1, dt * 3);
          self.y += (emoji.mud.y - self.y) * Math.min(1, dt * 3);
          self.rotation += dt * 7 * (position ? 1 : -1);
        } else {
          self.rotation *= 0.9;
          follow(self, aheadIn(emoji.brood, position, emoji), t, dt);
        }
      };
      emoji.brood.push(thing);
    }
  },
  step(emoji, modeTime, dt) {
    const mud = emoji.mud;
    let progress;
    let place;
    let apple;
    let meal;
    switch (emoji.mode) {
      case "hello":
        emoji.rotation = 0.1 * Math.sin(modeTime * 14);
        if (modeTime > 0.5) {
          say(emoji, "oink", 0.6);
          does(emoji, there(mud) ? "trot" : "snuffle");
        }
        break;
      case "trot":
        trot(emoji, modeTime, 12, 0.06);
        if (!there(mud)) {
          does(emoji, "snuffle");
          break;
        }
        if (go(emoji, mud.x, mud.y - emoji.size * 0.25, 0.35, dt)) {
          does(emoji, "roll");
        }
        break;
      case "roll": // over and over in the mud
        progress = clamp(modeTime / 1.6, 0, 1);
        emoji.rotation = emoji.face * progress * TAU * 2;
        emoji.lift = Math.abs(Math.sin(progress * Math.PI * 4)) * emoji.size * 0.05;
        if (counts(emoji, Math.floor(modeTime / 0.4))) {
          say(emoji, "squelch", 0.6);
          sparkle(emoji.x, emoji.y + emoji.size * 0.35, "#8a5a2b", 6);
        }
        if (modeTime > 1.7) {
          say(emoji, "oink", 0.7);
          puff(emoji, "💕", 1);
          does(emoji, "snuffle");
        }
        break;
      case "snuffle": {
        // nose to the ground, looking for an apple
        if (!there(emoji.apple)) {
          place = spot(emoji, 0.3, 0.5);
          emoji.apple = bring(emoji, pick(["🍎", "🍏", "🍄"]), place.x, place.y, shortSide * 0.08);
        }
        apple = emoji.apple;
        emoji.rotation = emoji.face * (0.12 + 0.05 * Math.sin(modeTime * 20));
        if (!apple) {
          if (modeTime > 2) {
            does(emoji, there(mud) ? "trot" : "hello");
          }
          break;
        }
        const targetX = apple.x + (emoji.head ? 0 : sideOf(emoji, apple) * emoji.size * 0.4);
        const targetY = apple.y - (emoji.head ? emoji.size * 0.3 : 0);
        if (go(emoji, targetX, targetY, 0.25, dt)) {
          emoji.meal = apple;
          does(emoji, "eat");
        }
        break;
      }
      case "eat":
        meal = emoji.meal;
        if (there(meal) && outOfReach(emoji, meal)) {
          does(emoji, "snuffle");
          break;
        }
        if (munch(emoji, meal, modeTime, 0.3, "crunch", { bite: 0.25, loud: 0.45 })) {
          say(emoji, "oink", 0.6);
          does(emoji, there(mud) ? "trot" : "snuffle");
        }
        break;
    }
  },
});

// ---- Sheep: jumps a fence, and the lambs follow one by one. Sleepy yet? ----
addVoice("baa", 0.8, (output, frequency, t) => {
  const pitch = near(frequency, 380);
  const filter = through(output, "lowpass", 1800);
  const oscillator = cry(filter, "sawtooth", t, 0.55, 0.6, [pitch * 1.1, pitch * 1.05, pitch * 0.9]);
  const lfo = audioContext.createOscillator();
  const depth = audioContext.createGain();
  lfo.frequency.value = 9;
  depth.gain.value = pitch * 0.05;
  lfo.connect(depth);
  depth.connect(oscillator.frequency);
  lfo.start(t);
  lfo.stop(t + 0.6);
});
// Modes: hello, line, jump, count, doze.
// Moves on: hello → line (after 0.5 s); line → jump (on getting there); jump → count; count → doze; doze → line
//   (after 2.2 s).
// Its own fields: fence, lambs, jumped.
act("sheep", "🐑 🐏", {
  voice: "baa",
  start(emoji) {
    const place = spot(emoji, 0.25, 0.4);
    emoji.fence = bring(emoji, "🪵", place.x, place.y, shortSide * 0.11);
    // standing up, like a post
    if (emoji.fence) {
      emoji.fence.rotation = Math.PI / 2;
    }
    emoji.lambs = [];
    emoji.jumped = 0;
    for (let k = 0; k < 3; k++) {
      const thing = bring(
        emoji,
        "🐑",
        emoji.x - (k + 1) * shortSide * 0.07,
        emoji.y + emoji.size * 0.25,
        shortSide * 0.075
      );
      if (!thing) {
        break;
      }
      thing.also = function (self, t, dt) {
        const position = emoji.lambs.indexOf(self);
        if (!self.waits) {
          follow(self, aheadIn(emoji.lambs, position, emoji), t, dt);
        }
      };
      emoji.lambs.push(thing);
    }
  },
  step(emoji, modeTime, dt) {
    const fence = emoji.fence;
    let step;
    if (!there(fence)) {
      emoji.lambs.forEach((lamb) => {
        lamb.waits = false;
      });
      wander(emoji, dt, 0.15);
      return;
    }
    const side = sideOf(emoji, fence);
    switch (emoji.mode) {
      case "hello":
        emoji.rotation = 0.08 * Math.sin(modeTime * 12);
        if (modeTime > 0.5) {
          does(emoji, "line");
        }
        break;
      case "line": // up to the fence, with the lambs in a line behind
        trot(emoji, modeTime, 10, 0.05);
        if (go(emoji, fence.x + side * shortSide * 0.2, fence.y - emoji.size * 0.1, 0.25, dt) && modeTime > 1.2) {
          emoji.over = { x: insideX(fence.x - side * shortSide * 0.24, emoji.size * 0.5), y: emoji.y };
          emoji.lambs.forEach((lamb) => {
            lamb.waits = true;
          });
          say(emoji, "baa", 0.6);
          does(emoji, "jump");
        }
        break;
      case "jump":
        emoji.scaleY = 1.08;
        if (!leap(emoji, emoji.over.x, emoji.over.y, modeTime, 0.6, 0.22)) {
          break;
        }
        say(emoji, "hop", 0.5);
        does(emoji, "count");
        break;
      case "count": // each lamb jumps in turn, a little higher note each time
        emoji.face = -side;
        step = Math.floor((modeTime - 0.4) / 0.6);
        if (modeTime > 0.4 && step < emoji.lambs.length && step >= emoji.jumped) {
          emoji.jumped = step + 1;
          if (there(emoji.lambs[step])) {
            toss(emoji.lambs[step], 2 * fence.x - emoji.lambs[step].x, emoji.lambs[step].y, 0.55, 0.16);
            sound("boing", 3 + step * 2, 0.4 * emoji.loud, panAt(fence.x), 0, true);
          }
        }
        if (modeTime > 0.6 + emoji.lambs.length * 0.6) {
          emoji.jumped = 0;
          puff(emoji, "😴", 1);
          puff(emoji, "💤", 1);
          does(emoji, "doze");
        }
        break;
      case "doze":
        emoji.asleep = true;
        emoji.rotation = -emoji.face * 0.12 * Math.min(1, modeTime);
        emoji.scaleY = 0.96 + 0.03 * Math.sin(modeTime * 3);
        if (modeTime > 2.2) {
          emoji.lambs.forEach((lamb) => {
            lamb.waits = false;
          });
          say(emoji, "baa", 0.5);
          does(emoji, "line");
        }
        break;
    }
  },
});

// ---- Lion: struts and gives a big yawn, with any cats in a line behind ----
addVoice("yawn", 1.3, (output, frequency, t) => {
  const pitch = near(frequency, 300);
  const filter = through(output, "lowpass", 900);
  cry(filter, "triangle", t, 1.1, 0.8, [pitch * 0.9, pitch * 1.3, pitch * 1.2, pitch * 0.8, pitch * 0.6]);
  hiss(output, t + 0.1, 0.35, 0.12, "bandpass", 700);
});
// Modes: hello, strut, yawn, rest.
// Moves on: hello → strut (after 0.5 s); strut → yawn (after 3.5 s); yawn → rest (after 1.5 s); rest → strut
//   (after 1.8 s).
act("lion", "🦁", {
  voice: "yawn",
  front: "🦁",
  start(emoji) {
    emoji.line = [];
  },
  step(emoji, modeTime, dt) {
    let swell;
    switch (emoji.mode) {
      case "hello":
        emoji.rotation = 0.06 * Math.sin(modeTime * 10);
        if (modeTime > 0.5) {
          does(emoji, "strut");
        }
        break;
      case "strut": // slow and proud, head up
        if (counts(emoji, 0)) {
          // the cats fall in behind
          others(emoji)
            .filter((other) => {
              return (
                other.act && (other.act.name === "cat" || other.act.name === "bigcat") && !other.friend && !other.leader
              );
            })
            .slice(0, 4)
            .forEach((other) => {
              other.leader = emoji;
              emoji.line.push(other);
            });
          if (emoji.line.length) {
            say(emoji.line[0], emoji.line[0].act.voice, 0.5);
          }
        }
        trot(emoji, modeTime, 6, 0.04);
        emoji.rotation = 0.04 * Math.sin(modeTime * 3);
        wander(emoji, dt, 0.13, 0.3, 0.6);
        if (modeTime > 3.5) {
          does(emoji, "yawn");
        }
        break;
      case "yawn": // a big stretch and a yawn
        swell = Math.sin(clamp(modeTime / 1.4, 0, 1) * Math.PI);
        emoji.scaleY = 1 + 0.18 * swell;
        emoji.scaleX = 1 - 0.06 * swell;
        emoji.rotation = 0.12 * swell;
        if (counts(emoji, 0)) {
          say(emoji, "yawn", 0.8);
        }
        if (modeTime > 1.5) {
          puff(emoji, "💤", 1);
          does(emoji, "rest");
        }
        break;
      case "rest":
        emoji.asleep = true;
        emoji.scaleY = 0.94 + 0.02 * Math.sin(modeTime * 2.5);
        if (modeTime > 1.8) {
          does(emoji, "strut");
        }
        break;
    }
  },
});

// ---- Bird: swoops, then perches on the head of the biggest animal ----
addVoice("tweet", 0.6, (output, frequency, t) => {
  const pitch = near(frequency, 2000);
  [0, 0.09, 0.18].forEach((delay, index) => {
    cry(output, "sine", t + delay, 0.07, 0.4, [pitch * (1 + index * 0.08), pitch * 1.3, pitch * 0.95]);
  });
});
function biggest(emoji) {
  return others(emoji)
    .filter((other) => {
      return other.size > emoji.size * 1.3;
    })
    .sort((other, second) => {
      return second.size - other.size;
    })[0];
}
// Modes: hello, swoop, perch.
// Moves on: hello → swoop (after 0.4 s); swoop → swoop, perch; perch → swoop (after 4.5 s).
// Its own fields: swoops, perch.
act("bird", "🐦 🐦~⬛ 🕊!", {
  voice: "tweet",
  start(emoji) {
    emoji.size *= 0.7;
    emoji.swoops = 0;
  },
  step(emoji, modeTime, dt) {
    let perch;
    let seat;
    switch (emoji.mode) {
      case "hello":
        emoji.scaleY = 1 + 0.1 * Math.sin(modeTime * 30);
        if (modeTime > 0.4) {
          emoji.to = spot(emoji, 0.35, 0.6);
          does(emoji, "swoop");
        }
        break;
      case "swoop": // a dip and a rise, wings going
        emoji.scaleY = 1 + 0.12 * Math.sin(modeTime * 30);
        emoji.rotation = emoji.face * 0.25 * Math.cos(clamp(modeTime / 0.9, 0, 1) * Math.PI);
        if (counts(emoji, 0)) {
          say(emoji, "tweet", 0.5);
        }
        if (!leap(emoji, emoji.to.x, emoji.to.y, modeTime, 0.9, -0.12)) {
          break;
        }
        emoji.swoops++;
        if (emoji.swoops < 3) {
          emoji.to = spot(emoji, 0.35, 0.6);
          does(emoji, "swoop");
        } else {
          emoji.swoops = 0;
          emoji.perch = biggest(emoji);
          does(emoji, "perch");
        }
        break;
      case "perch": // on top of the biggest one there is, or on the ground
        perch = emoji.perch;
        if (perch && (perch.end || perch.gone)) {
          emoji.perch = null;
          perch = null;
        }
        // little hops
        if (perch) {
          seat = {
            x: perch.x + (perch.dx || 0),
            y: perch.y - perch.size * 0.5 - emoji.size * 0.25 - (perch.lift || 0),
          };
          if (Math.hypot(seat.x - emoji.x, seat.y - emoji.y) > shortSide * 0.03 && modeTime < 3) {
            emoji.scaleY = 1 + 0.12 * Math.sin(modeTime * 30);
            go(emoji, seat.x, seat.y, 0.6, dt);
            break;
          }
          emoji.x = seat.x;
          emoji.y = seat.y;
          emoji.rotation = perch.rotation;
        } else {
          emoji.lift = Math.abs(Math.sin(modeTime * 8)) * emoji.size * 0.05;
        }
        if (counts(emoji, Math.floor(modeTime / 1.2))) {
          say(emoji, "tweet", 0.5);
          if (emoji.count % 2) {
            puff(emoji, "🎵", 1);
          }
        }
        if (modeTime > 4.5) {
          emoji.to = spot(emoji, 0.35, 0.6);
          does(emoji, "swoop");
        }
        break;
    }
  },
});

// ---- Penguin: waddles, then slides on its belly and bumps the others along ----
addVoice("squawk", 0.4, (output, frequency, t) => {
  const pitch = near(frequency, 480);
  const filter = through(output, "bandpass", 1200);
  cry(filter, "sawtooth", t, 0.14, 1.1, [pitch * 0.9, pitch * 1.25, pitch * 1]);
});
addVoice("whee", 0.8, (output, frequency, t) => {
  const pitch = near(frequency, 600);
  cry(output, "sine", t, 0.6, 0.4, [pitch * 0.8, pitch * 1.6, pitch * 1.4]);
});
// Modes: hello, waddle, slide, stand.
// Moves on: hello/waddle → waddle (after 0.3 s), slide (after 2.4 s); slide → stand; stand → waddle (after 1 s).
// Its own fields: bumpedAt.
act("penguin", "🐧", {
  voice: "squawk",
  front: "🐧",
  start(emoji) {
    emoji.direction = 1;
  },
  step(emoji, modeTime, dt, t) {
    let progress;
    switch (emoji.mode) {
      case "hello":
      case "waddle":
        emoji.rotation = 0.2 * Math.sin(modeTime * 11);
        emoji.lift = Math.abs(Math.sin(modeTime * 11)) * emoji.size * 0.03;
        if (emoji.mode === "hello") {
          if (modeTime > 0.3) {
            does(emoji, "waddle");
          }
          break;
        }
        wander(emoji, dt, 0.12, 0.15, 0.3);
        if (modeTime > 2.4) {
          emoji.direction = emoji.x < W / 2 ? 1 : -1;
          say(emoji, "whee", 0.6);
          does(emoji, "slide");
        }
        break;
      case "slide": // flat on its belly, head first
        progress = Math.min(1, modeTime / 0.25);
        emoji.rotation = (emoji.direction * progress * Math.PI) / 2;
        emoji.lift = -emoji.size * 0.15 * progress;
        emoji.face = emoji.direction;
        emoji.x += emoji.direction * shortSide * 0.75 * dt * progress;
        if (counts(emoji, Math.floor(modeTime / 0.08))) {
          dot(
            emoji.x - emoji.direction * emoji.size * 0.4,
            emoji.y + emoji.size * 0.3,
            -emoji.direction * shortSide * 0.1,
            rand(-0.05, 0.05) * shortSide,
            0.6,
            shortSide * 0.008,
            "#e4f7ff"
          );
        }
        others(emoji).forEach((other) => {
          // anyone in the way gets carried along
          if (
            Math.abs(other.x - emoji.x) < (other.size + emoji.size) * 0.4 &&
            Math.abs(other.y - emoji.y) < (other.size + emoji.size) * 0.35
          ) {
            other.x += emoji.direction * shortSide * 0.75 * dt;
            if (!(t - other.bumpedAt < 1)) {
              other.bumpedAt = t;
              poke(other);
              say(emoji, "boing", 0.45);
            }
          }
        });
        if (emoji.x < emoji.size * 0.5 || emoji.x > W - emoji.size * 0.5 || modeTime > 2.5) {
          does(emoji, "stand");
        }
        break;
      case "stand": // back up, and a flap
        emoji.rotation = ((emoji.direction * Math.PI) / 2) * Math.max(0, 1 - modeTime / 0.3);
        emoji.scaleX = 1 + 0.12 * Math.abs(Math.sin(modeTime * 20)) * Math.min(1, modeTime);
        if (counts(emoji, 0)) {
          say(emoji, "squawk", 0.6);
        }
        if (modeTime > 1) {
          does(emoji, "waddle");
        }
        break;
    }
  },
});

// ---- Fish: swims with a little school, and any other fish join it ----
addVoice("blub", 0.4, (output, frequency, t) => {
  [0, 0.12].forEach((delay, index) => {
    tone(output, "sine", near(frequency, 500) * (1 + index * 0.3), t + delay, 0.004, 0.5, 0.04, [0.6, 1.4, 0.07]);
  });
});
function bubbles(emoji, count) {
  const i = placeOf["🫧"];
  if (i === undefined || !drawable(i)) {
    return;
  }
  for (let k = 0; k < count; k++) {
    const small = popSmall(
      emoji.x + emoji.face * emoji.size * 0.35,
      emoji.y - emoji.size * 0.1,
      i,
      rand(-0.03, 0.03) * shortSide,
      -shortSide * rand(0.15, 0.3),
      rand(1.2, 1.8),
      shortSide * rand(0.03, 0.05)
    );
    small.spin = 0;
  }
}
// Modes: hello, swim, puff.
// Moves on: hello/swim → puff; puff → swim (after 1.6 s).
// Its own fields: blow, school.
act("fish", "🐟 🐠 🐡", {
  voice: "blub",
  start(emoji) {
    emoji.blow = ALL[emoji.index].glyph === "🐡";
    emoji.school = [];
    for (let k = 0; k < 5; k++) {
      const thing = bring(
        emoji,
        pick(["🐟", "🐠"]),
        emoji.x + rand(-0.15, 0.15) * shortSide,
        emoji.y + rand(-0.15, 0.15) * shortSide,
        shortSide * rand(0.055, 0.075)
      );
      if (!thing) {
        break;
      }
      thing.slot = { angle: (k / 5) * TAU, radius: rand(0.12, 0.2) };
      thing.also = function (self, t, dt) {
        // keeps its place around the leader
        if (self.toss) {
          return;
        }
        const angle = self.slot.angle + t * 0.6;
        const x = emoji.x - emoji.face * shortSide * 0.05 + Math.cos(angle) * self.slot.radius * shortSide;
        const y = emoji.y + Math.sin(angle) * self.slot.radius * shortSide * 0.6;
        const vx = (x - self.x) * Math.min(1, dt * 3);
        self.x += vx;
        self.y += (y - self.y) * Math.min(1, dt * 3);
        // they face left, so flip to go right
        if (Math.abs(vx) > shortSide * 0.0005) {
          self.scaleX = vx > 0 ? -1 : 1;
        }
        self.rotation = 0.1 * Math.sin(t * 5 + self.slot.angle);
      };
      emoji.school.push(thing);
    }
  },
  step(emoji, modeTime, dt, t) {
    const lead = others(emoji, "fish").sort((other, second) => {
      return other.born - second.born;
    })[0];
    let gap;
    let swell;
    emoji.lift = Math.sin(t * 2.5 + emoji.born) * shortSide * 0.02;
    emoji.rotation = 0.06 * Math.sin(t * 5);
    switch (emoji.mode) {
      case "hello":
      case "swim":
        if (counts(emoji, Math.floor(modeTime / 1.6))) {
          say(emoji, "blub", 0.5);
          bubbles(emoji, 3);
        }
        if (lead && lead.born < emoji.born) {
          // swim along with the first fish
          gap = (lead.school.length + 2) * 0.03 + 0.12;
          const targetY = lead.y + (emoji.born % 2 > 1 ? 1 : -1) * shortSide * 0.12;
          go(emoji, lead.x - lead.face * shortSide * gap, targetY, 0.4, dt);
        } else {
          wander(emoji, dt, 0.18, 0.3, 0.6);
        }
        if (emoji.blow && modeTime > 3) {
          does(emoji, "puff");
        }
        break;
      case "puff": // a blowfish blows itself up, then lets it out
        swell = Math.sin(clamp(modeTime / 1.6, 0, 1) * Math.PI);
        emoji.scaleY = 1 + 0.35 * swell;
        emoji.scaleX = emoji.scaleY;
        if (counts(emoji, 0)) {
          say(emoji, "boing", 0.5);
        }
        if (modeTime > 1.6) {
          say(emoji, "blub", 0.6);
          bubbles(emoji, 5);
          does(emoji, "swim");
        }
        break;
    }
  },
});

// ---- Dolphin: leaps up from the bottom edge, and bounces a ball on its nose ----
addVoice("eee", 0.6, (output, frequency, t) => {
  const pitch = near(frequency, 1700);
  cry(output, "sine", t, 0.25, 0.35, [pitch, pitch * 1.4, pitch * 1.1, pitch * 1.5]);
  for (let k = 0; k < 4; k++) {
    tone(output, "square", near(frequency, 2400), t + 0.28 + k * 0.035, 0.001, 0.06, 0.008);
  }
});
// Modes: hello, dive, leap, ball.
// Moves on: hello → dive (after 0.4 s); dive → leap (on getting there); leap → dive, ball; ball → dive.
// Its own fields: leaps.
act("dolphin", "🐬", {
  voice: "eee",
  start(emoji) {
    emoji.ball = bring(emoji, pick(["🏐", "⚽", "🏀", "🎾"]), emoji.x, emoji.y - shortSide * 0.1);
    emoji.leaps = 0;
  },
  step(emoji, modeTime, dt) {
    let ball = emoji.ball;
    let progress;
    const sea = H - emoji.size * 0.45;
    switch (emoji.mode) {
      case "hello":
        emoji.rotation = 0.12 * Math.sin(modeTime * 14);
        if (modeTime > 0.4) {
          does(emoji, "dive");
        }
        break;
      case "dive": // down to the bottom edge
        emoji.rotation = emoji.face * 0.5;
        if (go(emoji, emoji.x + emoji.face * shortSide * 0.1, sea, 0.9, dt)) {
          emoji.to = { x: insideX(emoji.x + emoji.face * rand(0.35, 0.55) * shortSide, emoji.size * 0.6), y: sea };
          say(emoji, "eee", 0.6);
          does(emoji, "leap");
        }
        break;
      case "leap": // nose up on the way up, nose down on the way down
        progress = clamp(modeTime / 1.2, 0, 1);
        emoji.rotation = -emoji.face * (1 - 2 * progress) * 0.9;
        if (!leap(emoji, emoji.to.x, emoji.to.y, modeTime, 1.2, 0.55)) {
          break;
        }
        say(emoji, "splash", 0.7);
        sparkle(emoji.x, emoji.y + emoji.size * 0.2, "#8fd8ff", 14);
        emoji.leaps++;
        if (emoji.leaps % 2) {
          does(emoji, "dive");
        } else {
          emoji.face = emoji.x < W / 2 ? 1 : -1;
          does(emoji, "ball");
        }
        break;
      case "ball": // bump, bump, bump
        emoji.y += (sea - shortSide * 0.1 - emoji.y) * Math.min(1, dt * 3);
        emoji.rotation = -emoji.face * 0.35;
        if (!there(ball)) {
          ball = bring(emoji, pick(["🏐", "⚽", "🏀", "🎾"]), emoji.x, emoji.y - shortSide * 0.2);
          emoji.ball = ball;
          if (!ball) {
            does(emoji, "dive");
            break;
          }
        }
        if (!ball.toss) {
          toss(ball, emoji.x + emoji.face * emoji.size * 0.4, emoji.y - emoji.size * 0.5, 0.9, 0.3, 4);
          if (modeTime > 0.1) {
            poke(emoji);
            say(emoji, "boing", 0.5);
          }
        }
        if (modeTime > 3.6) {
          does(emoji, "dive");
        }
        break;
    }
  },
});

// ---- Turtle: very slow, gives a snail or a chick a ride, hides in its shell ----
addVoice("hum", 0.9, (output, frequency, t) => {
  const pitch = near(frequency, 220);
  cry(output, "sine", t, 0.7, 0.6, [pitch, pitch * 1.12, pitch * 1.05]);
  tone(output, "sine", pitch * 2, t, 0.05, 0.1, 0.2);
});
// Modes: hello, fetch, plod, hide.
// Moves on: fetch → plod (if that has gone); plod → hide (after 4.5 s); hide → plod (after 1.9 s).
// Its own fields: rider.
act("turtle", "🐢", {
  voice: "hum",
  start(emoji) {
    const place = spot(emoji, 0.25, 0.4);
    const rider = bring(emoji, pick(["🐌", "🐥", "🐤"]), place.x, place.y, shortSide * 0.085);
    emoji.rider = rider;
    if (!rider) {
      return;
    }
    rider.also = function (thing, t, dt) {
      // on the turtle's back once it's climbed on
      if (!thing.riding) {
        thing.rotation = 0.1 * Math.sin(t * 6);
        return;
      }
      thing.x += (emoji.x + emoji.dx - emoji.face * emoji.size * 0.06 - thing.x) * Math.min(1, dt * 15);
      thing.y += (emoji.y - emoji.size * 0.36 * emoji.scaleY - emoji.lift - thing.y) * Math.min(1, dt * 15);
      thing.rotation = emoji.rotation + 0.08 * Math.sin(t * 3);
    };
  },
  step(emoji, modeTime, dt) {
    const rider = emoji.rider;
    let swell;
    switch (emoji.mode) {
      case "hello":
        emoji.rotation = 0.04 * Math.sin(modeTime * 6);
        if (modeTime > 0.6) {
          does(emoji, there(rider) ? "fetch" : "plod");
        }
        break;
      case "fetch": {
        // a slow walk to the little one, who hops on
        trot(emoji, modeTime, 5, 0.02);
        if (!there(rider)) {
          does(emoji, "plod");
          break;
        }
        const targetX = rider.x + sideOf(emoji, rider) * emoji.size * 0.2;
        if (go(emoji, targetX, rider.y + emoji.size * 0.15, 0.08, dt)) {
          toss(rider, emoji.x, emoji.y - emoji.size * 0.36, 0.4, 0.1);
          rider.riding = true;
          say(emoji, "peep", 0.5);
          does(emoji, "plod");
        }
        break;
      }
      case "plod": // slowly, slowly
        trot(emoji, modeTime, 5, 0.02);
        emoji.rotation = 0.04 * Math.sin(modeTime * 2.5);
        wander(emoji, dt, 0.06, 0.15, 0.3);
        if (counts(emoji, Math.floor(modeTime / 2))) {
          say(emoji, "hum", 0.4);
          if (there(rider) && rider.riding) {
            poke(rider);
            puff(emoji, "💕", 1);
          }
        }
        if (modeTime > 4.5) {
          does(emoji, "hide");
        }
        break;
      case "hide": // in it goes, and out again
        swell = Math.sin(clamp(modeTime / 1.8, 0, 1) * Math.PI);
        emoji.scaleX = 1 - 0.12 * swell;
        emoji.scaleY = 1 - 0.18 * swell;
        if (counts(emoji, 0)) {
          say(emoji, "plop", 0.4);
        }
        if (modeTime > 1.9) {
          say(emoji, "boing", 0.4);
          does(emoji, "plod");
        }
        break;
    }
  },
});

// ---- Butterfly: flutters from flower to flower, and lands on a resting hand ----
addVoice("flutter", 0.6, (output, frequency, t) => {
  const pitch = near(frequency, 1300);
  const oscillator = cry(output, "sine", t, 0.5, 0.25, [pitch, pitch * 1.2, pitch * 1.1]);
  const lfo = audioContext.createOscillator();
  const depth = audioContext.createGain();
  lfo.frequency.value = 18;
  depth.gain.value = pitch * 0.04;
  lfo.connect(depth);
  depth.connect(oscillator.frequency);
  lfo.start(t);
  lfo.stop(t + 0.52);
});
function bringBlooms(emoji, count) {
  emoji.flowers = shuffle(FLOWERS)
    .slice(0, count)
    .map((glyph) => {
      const place = spot(emoji, 0.3, 0.55);
      const thing = bring(emoji, glyph, place.x, place.y, shortSide * 0.13);
      if (thing) {
        thing.also = function (self, t) {
          if (!self.toss) {
            self.rotation = 0.08 * Math.sin(t * 2 + self.born * 5);
          }
        };
      }
      return thing;
    });
}
// Modes: hello, choose, fly, rest, sip.
// Moves on: hello → choose (after 0.4 s); choose → fly; rest → choose; sip → choose (after 1.4 s).
act("butterfly", "🦋", {
  voice: "flutter",
  start(emoji) {
    emoji.size *= 0.65;
    bringBlooms(emoji, 3);
  },
  step(emoji, modeTime, dt, t) {
    let flowers;
    let loopSize;
    let hand;
    emoji.scaleX = 1 - 0.4 * Math.abs(Math.sin(t * 11)); // wings beating
    switch (emoji.mode) {
      case "hello":
        if (modeTime > 0.4) {
          does(emoji, "choose");
        }
        break;
      case "choose": // a resting hand first, if there is one
        if (hands.length && Math.random() < 0.7) {
          emoji.hand = nearest(emoji, hands);
        } else {
          emoji.hand = null;
        }
        emoji.onHand = !!emoji.hand;
        flowers = (emoji.flowers || [])
          .filter(there)
          .concat(others(emoji).filter(isFlower))
          .filter((x) => {
            return x !== emoji.flower;
          });
        emoji.flower = flowers.length ? pick(flowers) : null;
        emoji.to = spot(emoji, 0.3, 0.6);
        does(emoji, "fly");
        break;
      case "fly": // a gentle zigzag
        flowers = emoji.flower;
        hand = emoji.hand;
        if (hand) {
          emoji.to = { x: hand.x + hand.radius * 0.3, y: hand.y - hand.radius * 0.5 };
        } else if (flowers && !flowers.gone && !flowers.end) {
          emoji.to = { x: flowers.x, y: flowers.y - flowers.size * 0.5 - emoji.size * 0.15 };
        }
        loopSize = Math.min(
          1,
          modeTime / 0.4,
          Math.hypot(emoji.to.x - emoji.x, emoji.to.y - emoji.y) / (shortSide * 0.12)
        );
        emoji.dx = Math.sin(modeTime * 5) * shortSide * 0.05 * loopSize;
        emoji.lift = Math.sin(modeTime * 9) * shortSide * 0.03 * loopSize;
        if (counts(emoji, Math.floor(modeTime / 0.8))) {
          say(emoji, "flutter", 0.4);
        }
        if (go(emoji, emoji.to.x, emoji.to.y, 0.3, dt)) {
          let nextMode;
          if (hand) {
            nextMode = "rest";
          } else if (flowers) {
            nextMode = "sip";
          } else {
            nextMode = "choose";
          }
          does(emoji, nextMode);
        }
        break;
      case "rest": // sitting on the hand, wings slowly opening and closing
        emoji.onHand = true;
        emoji.scaleX = 0.7 + 0.3 * Math.abs(Math.sin(t * 2));
        if (counts(emoji, 0)) {
          say(emoji, "glass", 0.4);
          sparkle(emoji.x, emoji.y, "#ffd0f0", 8);
        }
        if (!hands.length || modeTime > 4) {
          emoji.onHand = false;
          emoji.hand = null;
          does(emoji, "choose");
        } else {
          emoji.hand = nearest(emoji, hands);
        }
        if (emoji.hand) {
          emoji.x += (emoji.hand.x + emoji.hand.radius * 0.3 - emoji.x) * Math.min(1, dt * 5);
          emoji.y += (emoji.hand.y - emoji.hand.radius * 0.5 - emoji.y) * Math.min(1, dt * 5);
        }
        break;
      case "sip":
        if (counts(emoji, 0) && emoji.flower) {
          poke(emoji.flower);
          say(emoji, "glass", 0.4);
          sparkle(emoji.flower.x, emoji.flower.y, "#ffd0f0", 8);
        }
        emoji.scaleX = 0.7 + 0.3 * Math.abs(Math.sin(t * 3));
        if (modeTime > 1.4) {
          does(emoji, "choose");
        }
        break;
    }
  },
});

// ---- Gorilla: drums on its chest, eats a banana, then gives someone a hug ----
addVoice("thump", 0.5, (output, frequency, t) => {
  [0, 0.15].forEach((delay) => {
    tone(output, "sine", 110, t + delay, 0.004, 0.9, 0.06, [1.5, 0.8, 0.06]);
    hiss(output, t + delay, 0.01, 0.2, "lowpass", 400);
  });
});
// Leans in beside a friend, with a heart. True when the hug is over.
function hug(emoji, other, modeTime, dt) {
  if (!other || other.end || other.gone) {
    return true;
  }
  const side = sideOf(emoji, other);
  const targetX = besideX(emoji, other, side, 0.38);
  go(emoji, targetX, other.y, 0.5, dt);
  emoji.face = -side;
  emoji.rotation = -side * (0.12 + 0.04 * Math.sin(modeTime * 4));
  if (counts(emoji, 0)) {
    poke(other);
    puff(emoji, "💕", 2);
  }
  return modeTime > 2.4;
}
// Modes: hello, drum, fetch, eat, hug.
// Moves on: hello/drum → fetch (after 1.4 s); fetch → eat (on getting there); hug → drum (after the cuddle).
act("ape", "🦍 🦧", {
  voice: "thump",
  start(emoji) {
    emoji.size *= 1.15;
  },
  step(emoji, modeTime, dt) {
    const banana = emoji.banana;
    let place;
    switch (emoji.mode) {
      case "hello":
      case "drum": // pat-pat-pat on the chest
        emoji.scaleX = 1 + 0.07 * Math.abs(Math.sin(modeTime * 16));
        if (counts(emoji, Math.floor(modeTime / 0.5))) {
          say(emoji, "thump", 0.6);
        }
        if (modeTime > 1.4) {
          place = spot(emoji, 0.3, 0.5);
          emoji.banana = bring(emoji, "🍌", place.x, place.y);
          does(emoji, "fetch");
        }
        break;
      case "fetch": // knuckle-walking over to the banana
        trot(emoji, modeTime, 8, 0.05);
        if (atFood(emoji, banana, 0.3, dt)) {
          does(emoji, "eat");
        }
        break;
      case "eat":
        if (!munch(emoji, banana, modeTime, 0.45)) {
          break;
        }
        emoji.friend = nearest(emoji, others(emoji));
        does(emoji, emoji.friend ? "hug" : "drum");
        break;
      case "hug":
        if (hug(emoji, emoji.friend, modeTime, dt)) {
          does(emoji, "drum");
        }
        break;
    }
  },
});

// ---- Fox: creeps up on a pile of leaves and dives in head first ----
addVoice("yip", 0.4, (output, frequency, t) => {
  const pitch = near(frequency, 700);
  const filter = through(output, "lowpass", 2200);
  [0, 0.13].forEach((delay) => {
    cry(filter, "sawtooth", t + delay, 0.07, 0.6, [pitch, pitch * 1.5, pitch * 1.1]);
  });
});
addVoice("rustle", 0.5, (output, frequency, t) => {
  for (let k = 0; k < 5; k++) {
    hiss(output, t + k * 0.05, 0.03, 0.35, "highpass", 2500);
  }
});
function leafPile(emoji) {
  const place = spot(emoji, 0.35, 0.55);
  emoji.pile = [];
  for (let k = 0; k < 5; k++) {
    const thing = bring(
      emoji,
      pick(["🍂", "🍁", "🍂"]),
      place.x + rand(-0.04, 0.04) * shortSide,
      place.y + rand(-0.03, 0.03) * shortSide,
      shortSide * 0.08
    );
    if (thing) {
      emoji.pile.push(thing);
    }
  }
  emoji.pileAt = place;
}
// Modes: hello, creep, dive, pop.
// Moves on: hello → creep (after 0.4 s); creep → dive (after 1 s); dive → pop; pop → creep (after 1.8 s).
act("fox", "🦊", {
  voice: "yip",
  front: "🦊",
  start: leafPile,
  step(emoji, modeTime, dt) {
    const pileAt = emoji.pileAt;
    let progress;
    switch (emoji.mode) {
      case "hello":
        emoji.rotation = 0.1 * Math.sin(modeTime * 14);
        if (modeTime > 0.4) {
          does(emoji, "creep");
        }
        break;
      case "creep": // low and slow, then a still moment
        emoji.scaleY = 0.9;
        emoji.scaleX = 1.05;
        if (
          Math.hypot(pileAt.x - emoji.x, pileAt.y - emoji.y) > shortSide * 0.3 &&
          !go(emoji, pileAt.x, pileAt.y, 0.15, dt)
        ) {
          break;
        }
        emoji.rotation = 0.04 * Math.sin(modeTime * 30);
        if (modeTime > 1) {
          emoji.to = { x: pileAt.x, y: pileAt.y - emoji.size * 0.25 };
          say(emoji, "boing", 0.5);
          does(emoji, "dive");
        }
        break;
      case "dive": // up, and nose first into the leaves
        progress = clamp(modeTime / 0.7, 0, 1);
        emoji.rotation = emoji.face * progress * 2.4;
        if (!leap(emoji, emoji.to.x, emoji.to.y, modeTime, 0.7, 0.32)) {
          break;
        }
        say(emoji, "rustle", 0.7);
        emoji.pile.forEach((piece) => {
          if (there(piece)) {
            const place = spot(piece, 0.15, 0.3);
            toss(piece, place.x, place.y, 0.8, 0.2, 10);
          }
        });
        does(emoji, "pop");
        break;
      case "pop": // back up out of the leaves, very pleased
        emoji.rotation =
          emoji.face * 2.4 * Math.max(0, 1 - modeTime / 0.3) + (modeTime > 0.3 ? 0.15 * Math.sin(modeTime * 20) : 0);
        if (counts(emoji, 0)) {
          poke(emoji);
        }
        if (modeTime > 0.4 && counts(emoji, 1)) {
          say(emoji, "yip", 0.6);
        }
        if (modeTime > 1.8) {
          leafPile(emoji);
          does(emoji, "creep");
        }
        break;
    }
  },
});

// ---- Raccoon: washes its apple in the water, then eats it ----
addVoice("chitter", 0.4, (output, frequency, t) => {
  for (let k = 0; k < 5; k++) {
    tone(output, "triangle", near(frequency, 1400) * (1 + (k % 2) * 0.15), t + k * 0.05, 0.003, 0.4, 0.02);
  }
});
// Modes: hello, fetch, carry, wash, eat, done.
// Moves on: hello → fetch (after 0.4 s); fetch → done (if that has gone), carry (on getting there); carry → wash
//   (on getting there); wash → eat (after 1.6 s); eat → done (once it has eaten); done → fetch (after 1 s).
// Its own fields: pool.
act("raccoon", "🦝", {
  voice: "chitter",
  front: "🦝",
  start(emoji) {
    const firstPlace = spot(emoji, 0.25, 0.4);
    const secondPlace = spot(emoji, 0.3, 0.5);
    emoji.apple = bring(emoji, pick(["🍎", "🍏", "🍇"]), firstPlace.x, firstPlace.y, shortSide * 0.08);
    emoji.pool = bring(emoji, "💧", secondPlace.x, secondPlace.y, shortSide * 0.13);
  },
  step(emoji, modeTime, dt) {
    const apple = emoji.apple;
    const pool = emoji.pool;
    switch (emoji.mode) {
      case "hello":
        emoji.rotation = 0.08 * Math.sin(modeTime * 18);
        if (modeTime > 0.4) {
          does(emoji, "fetch");
        }
        break;
      case "fetch":
        trot(emoji, modeTime, 14, 0.05);
        if (!there(apple)) {
          does(emoji, "done");
          break;
        }
        if (reach(emoji, apple, 0.4, dt)) {
          apple.heldBy = emoji;
          apple.toss = null;
          does(emoji, "carry");
        }
        break;
      case "carry":
        trot(emoji, modeTime, 14, 0.05);
        if (atFood(emoji, pool, 0.4, dt)) {
          does(emoji, "wash");
        }
        break;
      case "wash": // rub-a-dub
        emoji.dx = Math.sin(modeTime * 30) * emoji.size * 0.04;
        emoji.rotation = 0.06 * Math.sin(modeTime * 15);
        if (there(pool) && counts(emoji, Math.floor(modeTime / 0.25))) {
          sparkle(pool.x, pool.y - pool.size * 0.3, "#8fd8ff", 3);
          if (emoji.count % 2) {
            say(emoji, "splash", 0.35);
          }
        }
        if (modeTime > 1.6) {
          say(emoji, "chitter", 0.6);
          sparkle(emoji.x, emoji.y, "#fff6b0", 6);
          does(emoji, "eat");
        }
        break;
      case "eat":
        if (munch(emoji, apple, modeTime, 0.4)) {
          does(emoji, "done");
        }
        break;
      case "done": // a happy look round, and another apple turns up
        emoji.rotation = 0.12 * Math.sin(modeTime * 8);
        if (modeTime > 1) {
          const place = spot(emoji, 0.25, 0.45);
          emoji.apple = bring(emoji, pick(["🍎", "🍏", "🍇"]), place.x, place.y, shortSide * 0.08);
          does(emoji, "fetch");
        }
        break;
    }
  },
});

// ---- Tiger and leopard: a stretch, a game with a ball, a dash and a nap ----
addVoice("chuff", 0.5, (output, frequency, t) => {
  [0, 0.14, 0.28].forEach((delay) => {
    hiss(output, t + delay, 0.04, 0.5, "lowpass", near(frequency, 600));
  });
});
// Modes: hello, play, dash, nap.
// Moves on: hello → play (after 0.8 s); play → dash, play (on getting there); dash → nap (on getting there); nap
//   → hello (after 3 s).
// Its own fields: bats.
act("bigcat", "🐯 🐅 🐆", {
  voice: "chuff",
  front: "🐯",
  start(emoji) {
    const place = spot(emoji, 0.3, 0.45);
    emoji.ball = bring(emoji, pick(["🏐", "⚽", "🧶"]), place.x, place.y, shortSide * 0.09);
    emoji.bats = 0;
  },
  step(emoji, modeTime, dt, t) {
    const ball = emoji.ball;
    let stretch;
    let place;
    // in a lion's line
    if (emoji.leader && behind(emoji, t, dt)) {
      return;
    }
    switch (emoji.mode) {
      case "hello": // a long stretch
        stretch = Math.sin(clamp(modeTime / 0.8, 0, 1) * Math.PI);
        emoji.scaleX = 1 + 0.15 * stretch;
        emoji.scaleY = 1 - 0.1 * stretch;
        if (modeTime > 0.8) {
          does(emoji, "play");
        }
        break;
      case "play": // after the ball, and a swat sends it rolling
        if (!there(ball) || emoji.bats >= 3) {
          emoji.bats = 0;
          emoji.direction = emoji.x < W / 2 ? 1 : -1;
          say(emoji, "chuff", 0.6);
          does(emoji, "dash");
          break;
        }
        trot(emoji, modeTime, 12, 0.08);
        if (reach(emoji, ball, 0.45, dt)) {
          emoji.bats++;
          say(emoji, "hop", 0.5);
          poke(ball);
          place = spot(ball, 0.25, 0.45);
          toss(ball, place.x, place.y, 1, 0.03, 12);
          does(emoji, "play");
        }
        break;
      case "dash": {
        // as fast as it can go
        trot(emoji, modeTime, 22, 0.1);
        emoji.rotation = emoji.face * 0.08;
        if (counts(emoji, Math.floor(modeTime / 0.05))) {
          dot(
            emoji.x - emoji.face * emoji.size * 0.4,
            emoji.y + emoji.size * 0.35,
            -emoji.face * shortSide * 0.15,
            -shortSide * 0.05,
            0.5,
            shortSide * 0.01,
            "#e8d2a6"
          );
        }
        let targetX;
        if (emoji.direction > 0) {
          targetX = W - emoji.size * 0.6;
        } else {
          targetX = emoji.size * 0.6;
        }
        if (go(emoji, targetX, emoji.y, 1.1, dt)) {
          does(emoji, "nap");
        }
        break;
      }
      case "nap":
        emoji.asleep = true;
        emoji.scaleX = 1.05 + 0.03 * Math.sin(modeTime * 3);
        emoji.scaleY = 0.9 + 0.03 * Math.sin(modeTime * 3);
        if (counts(emoji, Math.floor(modeTime / 1.4))) {
          say(emoji, "purr", 0.8);
          puff(emoji, "💤", 1);
        }
        if (modeTime > 3) {
          does(emoji, "hello");
        }
        break;
    }
  },
});

// ---- Donkey: carries a basket of apples, hee-haws and kicks up its heels ----
addVoice("heehaw", 1, (output, frequency, t) => {
  const pitch = near(frequency, 300);
  const filter = through(output, "lowpass", 1500);
  [0, 0.45].forEach((delay) => {
    cry(filter, "sawtooth", t + delay, 0.2, 0.7, [pitch * 1.6, pitch * 1.75]);
    cry(filter, "sawtooth", t + delay + 0.2, 0.22, 0.75, [pitch * 0.9, pitch * 0.8]);
  });
});
// Modes: hello, walk, heehaw, fetch, eat.
// Moves on: hello/walk → heehaw (after 2.5 s); fetch → eat (on getting there); eat → walk (once it has eaten).
// Its own fields: basket.
act("donkey", "🫏", {
  voice: "heehaw",
  start(emoji) {
    const basket = bring(emoji, "🧺", emoji.x, emoji.y - emoji.size * 0.4, shortSide * 0.09);
    emoji.basket = basket;
    if (basket) {
      basket.also = function (thing, t, dt) {
        // rides on its back
        thing.toss = null;
        thing.x += (emoji.x + emoji.dx - emoji.turn * emoji.size * 0.05 - thing.x) * Math.min(1, dt * 15);
        thing.y += (emoji.y - emoji.size * 0.32 - emoji.lift - thing.y) * Math.min(1, dt * 15);
        thing.rotation = emoji.rotation;
      };
    }
  },
  step(emoji, modeTime, dt) {
    let apple = emoji.apple;
    let swell;
    let place;
    switch (emoji.mode) {
      case "hello":
      case "walk":
        trot(emoji, modeTime, 8, 0.04);
        wander(emoji, dt, 0.14, 0.2, 0.4);
        if (modeTime > 2.5) {
          does(emoji, "heehaw");
        }
        break;
      case "heehaw": // and a kick, and out jumps an apple
        swell = Math.sin(clamp(modeTime / 0.6, 0, 1) * Math.PI);
        emoji.rotation = emoji.face * 0.3 * swell;
        if (counts(emoji, 0)) {
          say(emoji, "heehaw", 0.7);
          if (there(emoji.basket)) {
            apple = bring(emoji, pick(["🍎", "🍏", "🥕"]), emoji.x, emoji.y, shortSide * 0.08);
            emoji.apple = apple;
            if (apple) {
              apple.x = emoji.basket.x;
              apple.y = emoji.basket.y;
              place = spot(emoji, 0.2, 0.3);
              toss(apple, place.x, place.y, 0.7, 0.2, 8);
            }
          }
        }
        if (modeTime > 1.2) {
          does(emoji, there(emoji.apple) ? "fetch" : "walk");
        }
        break;
      case "fetch":
        trot(emoji, modeTime, 8, 0.04);
        if (atFood(emoji, apple, 0.25, dt)) {
          does(emoji, "eat");
        }
        break;
      case "eat":
        if (munch(emoji, apple, modeTime, 0.4)) {
          does(emoji, "walk");
        }
        break;
    }
  },
});

// ---- Deer and moose: bound about on springy legs, then nibble leaves ----
// Modes: hello, bound, browse.
// Moves on: hello → bound (after 0.5 s); bound → bound, browse; browse → bound.
// Its own fields: bounds, leaves.
act("deer", "🦌 🫎", {
  voice: "hop",
  start(emoji) {
    emoji.bounds = 0;
  },
  step(emoji, modeTime, dt) {
    let leaf;
    let leaves;
    switch (emoji.mode) {
      case "hello":
        emoji.scaleX = 1 + 0.04 * Math.sin(modeTime * 40); // an ear flick
        if (modeTime > 0.5) {
          emoji.to = spot(emoji, 0.2, 0.35);
          does(emoji, "bound");
        }
        break;
      case "bound": // all four feet at once
        emoji.scaleY = 1.05;
        if (!leap(emoji, emoji.to.x, emoji.to.y, modeTime, 0.5, 0.2)) {
          break;
        }
        say(emoji, "hop", 0.45);
        emoji.bounds++;
        if (emoji.bounds % 4) {
          emoji.to = spot(emoji, 0.2, 0.35);
          does(emoji, "bound");
          break;
        }
        leaves = [];
        for (let n = 0; n < 3; n++) {
          leaf = spot(emoji, 0.2, 0.35);
          leaf = bring(emoji, pick(["🍃", "🌿", "🍀"]), leaf.x, leaf.y, shortSide * 0.08);
          if (leaf) {
            leaves.push(leaf);
          }
        }
        emoji.leaves = leaves;
        does(emoji, "browse");
        break;
      case "browse":
        leaf = nearest(emoji, (emoji.leaves || []).filter(there));
        if (!leaf) {
          emoji.to = spot(emoji, 0.2, 0.35);
          does(emoji, "bound");
          break;
        }
        if (outOfReach(emoji, leaf, 0.6)) {
          trot(emoji, modeTime, 8, 0.04);
          reach(emoji, leaf, 0.25, dt);
          break;
        }
        munch(emoji, leaf, modeTime, 0.4, "crunch", {
          bite: 0.25,
          loud: 0.35,
          wait: 0,
          each() {
            if (emoji.count % 4 === 0) {
              emoji.scaleX = 1.06;
            }
          },
        });
        break;
    }
  },
});

// ---- Camel: sways along in the sun, then kneels down for a rest ----
addVoice("grumble", 0.8, (output, frequency, t) => {
  const pitch = near(frequency, 160);
  const filter = through(output, "lowpass", 700);
  const oscillator = cry(filter, "sawtooth", t, 0.6, 0.8, [pitch, pitch * 1.15, pitch * 0.9]);
  const lfo = audioContext.createOscillator();
  const depth = audioContext.createGain();
  lfo.frequency.value = 11;
  depth.gain.value = pitch * 0.08;
  lfo.connect(depth);
  depth.connect(oscillator.frequency);
  lfo.start(t);
  lfo.stop(t + 0.62);
});
// Modes: hello, sway, kneel.
// Moves on: hello/sway → kneel (after 3.5 s); kneel → sway (after 3.4 s).
act("camel", "🐪 🐫", {
  voice: "grumble",
  start(emoji) {
    emoji.size *= 1.15;
  },
  step(emoji, modeTime, dt) {
    let fade;
    switch (emoji.mode) {
      case "hello":
      case "sway": // a slow rocking walk
        emoji.rotation = 0.08 * Math.sin(modeTime * 3.5);
        emoji.lift = Math.abs(Math.sin(modeTime * 3.5)) * emoji.size * 0.03;
        wander(emoji, dt, 0.1, 0.2, 0.45);
        if (emoji.mode === "hello" && counts(emoji, 0)) {
          puff(emoji, "☀️", 1);
        }
        if (modeTime > 3.5) {
          does(emoji, "kneel");
        }
        break;
      case "kneel": // folds down, chews, and gets up again
        emoji.asleep = true;
        fade = Math.min(1, modeTime / 0.6, Math.max(0, (3.4 - modeTime) / 0.6));
        emoji.scaleY = 1 - 0.14 * fade;
        emoji.lift = -emoji.size * 0.04 * fade;
        emoji.rotation = 0.03 * Math.sin(modeTime * 8) * fade;
        if (modeTime > 0.7 && counts(emoji, 0)) {
          say(emoji, "grumble", 0.6);
        }
        if (modeTime > 1.4 && counts(emoji, 1)) {
          puff(emoji, "💤", 1);
        }
        if (modeTime > 3.4) {
          does(emoji, "sway");
        }
        break;
    }
  },
});

// ---- Llama: bounces straight up on the spot and hums, and the others hum back ----
// Modes: hello, walk, bounce, hum.
// Moves on: hello/walk → bounce (after 2 s); bounce → hum (after 1.8 s); hum → walk (after 1.6 s).
act("llama", "🦙", {
  voice: "hum",
  step(emoji, modeTime, dt, t) {
    let cycle;
    switch (emoji.mode) {
      case "hello":
      case "walk":
        trot(emoji, modeTime, 9, 0.04);
        wander(emoji, dt, 0.14, 0.2, 0.4);
        if (modeTime > 2) {
          does(emoji, "bounce");
        }
        break;
      case "bounce": // boing, boing, boing
        cycle = (modeTime % 0.45) / 0.45;
        emoji.lift = Math.sin(cycle * Math.PI) * emoji.size * 0.35;
        emoji.scaleY = 1 + 0.08 * Math.sin(cycle * Math.PI);
        if (counts(emoji, Math.floor(modeTime / 0.45))) {
          say(emoji, "hop", 0.45);
        }
        if (modeTime > 1.8) {
          does(emoji, "hum");
        }
        break;
      case "hum":
        emoji.scaleX = 1.06 + 0.03 * Math.sin(modeTime * 5);
        if (counts(emoji, 0)) {
          say(emoji, "hum", 0.8);
          puff(emoji, "🎵", 1);
          others(emoji, "llama").forEach((other, index) => {
            say(other, "hum", 0.6, 0.9 * (index + 1));
            other.pokeAt = t + 0.9 * (index + 1);
          });
        }
        if (modeTime > 1.6) {
          does(emoji, "walk");
        }
        break;
    }
  },
});

// ---- Giraffe: stretches up to the treetops, and splays its legs to drink ----
// Modes: hello, walk, stretch, drink.
// Moves on: hello/walk → drink (after 3 s), stretch (on getting there); stretch → drink (after 3 s); drink →
//   walk.
act("giraffe", "🦒", {
  voice: "hum",
  start(emoji) {
    emoji.size *= 1.2;
    const place = spot(emoji, 0.25, 0.4);
    emoji.tree = bring(emoji, pick(["🌳", "🌴"]), place.x, Math.min(place.y, H * 0.35), shortSide * 0.2);
  },
  step(emoji, modeTime, dt) {
    const tree = emoji.tree;
    let fade;
    switch (emoji.mode) {
      case "hello":
      case "walk": {
        trot(emoji, modeTime, 6, 0.03);
        emoji.rotation = 0.04 * Math.sin(modeTime * 3);
        if (!there(tree)) {
          wander(emoji, dt, 0.12);
          if (modeTime > 3) {
            does(emoji, "drink");
          }
          break;
        }
        const targetX = tree.x + sideOf(emoji, tree) * emoji.size * 0.3;
        if (go(emoji, targetX, tree.y + emoji.size * 0.55, 0.15, dt)) {
          faceToward(emoji, tree);
          does(emoji, "stretch");
        }
        break;
      }
      case "stretch": // up, up, and a mouthful of leaves
        fade = Math.min(1, modeTime / 0.6, Math.max(0, (3 - modeTime) / 0.6));
        emoji.scaleY = 1 + 0.25 * fade;
        emoji.scaleX = 1 - 0.06 * fade;
        if (modeTime > 0.6 && modeTime < 2.4 && counts(emoji, Math.floor((modeTime - 0.6) / 0.45))) {
          say(emoji, "crunch", 0.35);
          if (there(tree)) {
            poke(tree);
            const small = popSmall(
              tree.x + rand(-0.4, 0.4) * tree.size,
              tree.y,
              placeOf["🍃"],
              rand(-0.05, 0.05) * shortSide,
              shortSide * 0.12,
              2,
              shortSide * 0.05
            );
            small.spin = rand(-2, 2);
          }
        }
        if (modeTime > 3) {
          does(emoji, "drink");
        }
        break;
      case "drink": // legs wide, head right down
        fade = Math.min(1, modeTime / 0.6, Math.max(0, (2.6 - modeTime) / 0.6));
        emoji.scaleX = 1 + 0.25 * fade;
        emoji.scaleY = 1 - 0.2 * fade;
        emoji.rotation = emoji.face * 0.35 * fade;
        if (modeTime > 0.6 && counts(emoji, Math.floor((modeTime - 0.6) / 0.5))) {
          sparkle(emoji.x + emoji.face * emoji.size * 0.4, emoji.y + emoji.size * 0.4, "#8fd8ff", 3);
          say(emoji, "plop", 0.3);
        }
        if (modeTime > 2.6) {
          if (there(tree)) {
            does(emoji, "walk");
          } else {
            emoji.to = null;
            does(emoji, "walk");
          }
        }
        break;
    }
  },
});

// ---- Rhino: trots about with a little bird on its back, and gives a snort ----
addVoice("snort", 0.4, (output, frequency, t) => {
  hiss(output, t, 0.06, 0.6, "bandpass", 500);
  hiss(output, t + 0.12, 0.05, 0.5, "bandpass", 450);
});
// Modes: hello, trot, snort.
// Moves on: hello/trot → snort (after 3 s); snort → trot (after 1.5 s).
// Its own fields: bird.
act("rhino", "🦏", {
  voice: "snort",
  start(emoji) {
    emoji.size *= 1.2;
    const bird = bring(emoji, "🐦", emoji.x, emoji.y - emoji.size * 0.5, shortSide * 0.07);
    emoji.bird = bird;
    if (bird) {
      bird.also = function (thing, t, dt) {
        thing.toss = null;
        thing.x += (emoji.x + emoji.dx + emoji.turn * emoji.size * 0.08 - thing.x) * Math.min(1, dt * 15);
        thing.y += (emoji.y - emoji.size * 0.34 - emoji.lift - thing.y) * Math.min(1, dt * 15);
        thing.scaleX = emoji.face > 0 ? -1 : 1;
        thing.rotation = emoji.rotation;
        thing.lift = (thing.lift || 0) * 0.85; // a little bounce at each step
      };
    }
  },
  step(emoji, modeTime, dt) {
    const bird = emoji.bird;
    switch (emoji.mode) {
      case "hello":
      case "trot": // heavy, bouncy steps
        emoji.lift = Math.abs(Math.sin(modeTime * 7)) * emoji.size * 0.05;
        emoji.rotation = 0.05 * Math.sin(modeTime * 7);
        if (modeTime > 0.4 && counts(emoji, Math.floor((modeTime * 7) / Math.PI))) {
          say(emoji, "stomp", 0.4);
          if (there(bird)) {
            bird.lift = emoji.size * 0.05;
          }
        }
        wander(emoji, dt, 0.2, 0.25, 0.5);
        if (modeTime > 3) {
          does(emoji, "snort");
        }
        break;
      case "snort":
        emoji.rotation = -emoji.face * 0.12 * Math.sin(clamp(modeTime / 0.5, 0, 1) * Math.PI);
        if (counts(emoji, 0)) {
          say(emoji, "snort", 0.7);
          for (let k = 0; k < 6; k++) {
            dot(
              emoji.x + emoji.face * emoji.size * 0.45,
              emoji.y,
              emoji.face * shortSide * rand(0.1, 0.25),
              -shortSide * rand(0, 0.1),
              0.6,
              shortSide * 0.012,
              "#e8e0d0"
            );
          }
        }
        if (modeTime > 0.6 && counts(emoji, 1) && there(bird)) {
          poke(bird);
          say(emoji, "tweet", 0.5);
          puff(emoji, "🎵", 1);
        }
        if (modeTime > 1.5) {
          does(emoji, "trot");
        }
        break;
    }
  },
});

// ---- Hippo: wallows in a pond, blows bubbles, yawns and splashes the others ----
// Modes: hello, wade, wallow, yawn, splash.
// Moves on: wade → wallow (if that has gone or on getting there); wallow → yawn (after 3 s); yawn → splash (after
//   1.4 s); splash → wallow (after 1.2 s).
// Its own fields: pond.
act("hippo", "🦛", {
  voice: "grumble",
  start(emoji) {
    emoji.size *= 1.2;
    const place = spot(emoji, 0.25, 0.45);
    emoji.pond = bring(emoji, "🔵", place.x, place.y, shortSide * 0.16);
    if (emoji.pond) {
      emoji.pond.scaleX = 2.2;
      emoji.pond.scaleY = 0.5;
    }
  },
  step(emoji, modeTime, dt) {
    const pond = emoji.pond;
    let swell;
    switch (emoji.mode) {
      case "hello":
        emoji.rotation = 0.05 * Math.sin(modeTime * 8);
        if (modeTime > 0.5) {
          does(emoji, there(pond) ? "wade" : "wallow");
        }
        break;
      case "wade":
        trot(emoji, modeTime, 6, 0.04);
        if (!there(pond) || go(emoji, pond.x, pond.y - emoji.size * 0.2, 0.16, dt)) {
          does(emoji, "wallow");
        }
        break;
      case "wallow": // low in the water, bobbing
        emoji.lift = -emoji.size * 0.06 + Math.sin(modeTime * 2) * emoji.size * 0.02;
        if (counts(emoji, Math.floor(modeTime / 1.1))) {
          bubbles(emoji, 3);
          say(emoji, "blub", 0.5);
        }
        if (modeTime > 3) {
          does(emoji, "yawn");
        }
        break;
      case "yawn": // a great big yawn
        swell = Math.sin(clamp(modeTime / 1.3, 0, 1) * Math.PI);
        emoji.scaleY = 1 + 0.2 * swell;
        emoji.rotation = -emoji.face * 0.2 * swell;
        if (counts(emoji, 0)) {
          say(emoji, "yawn", 0.7);
        }
        if (modeTime > 1.4) {
          does(emoji, "splash");
        }
        break;
      case "splash": // a big wiggle that sends water everywhere
        emoji.rotation = 0.12 * Math.sin(modeTime * 25);
        if (modeTime < 0.9 && counts(emoji, Math.floor(modeTime / 0.06))) {
          if (emoji.count === 1) {
            say(emoji, "splash", 0.7);
          }
          const i = placeOf["💧"];
          let small;
          if (drawable(i)) {
            small = popSmall(
              emoji.x,
              emoji.y - emoji.size * 0.2,
              i,
              rand(-0.8, 0.8) * shortSide,
              -shortSide * rand(0.5, 0.9),
              3,
              shortSide * rand(0.035, 0.06)
            );
            small.owner = emoji;
            small.step = stepDrop;
            small.rotation = 0;
          }
        }
        if (modeTime > 1.2) {
          does(emoji, "wallow");
        }
        break;
    }
  },
});

// ---- Hamster: stuffs its cheeks with nuts until they bulge, then dozes ----
// Modes: hello, gather, doze.
// Moves on: hello → gather (after 0.4 s); gather → doze, gather (on getting there); doze → hello (after 3.5 s).
// Its own fields: cheeks, nuts.
act("hamster", "🐹", {
  voice: "squeak",
  front: "🐹",
  start(emoji) {
    emoji.size *= 0.8;
    emoji.cheeks = 0;
    emoji.nuts = [];
  },
  step(emoji, modeTime, dt) {
    let nut;
    let k;
    emoji.scaleX = 1 + emoji.cheeks;
    switch (emoji.mode) {
      case "hello":
        emoji.rotation = 0.1 * Math.sin(modeTime * 20);
        if (modeTime > 0.4) {
          for (k = 0; k < 4; k++) {
            nut = spot(emoji, 0.2, 0.45);
            nut = bring(emoji, pick(["🥜", "🌰", "🫘"]), nut.x, nut.y, shortSide * 0.06);
            if (nut) {
              emoji.nuts.push(nut);
            }
          }
          does(emoji, "gather");
        }
        break;
      case "gather": // one nut at a time, into the cheeks
        nut = nearest(emoji, emoji.nuts.filter(there));
        if (!nut) {
          say(emoji, "squeak", 0.5);
          does(emoji, "doze");
          break;
        }
        trot(emoji, modeTime, 26, 0.05);
        if (go(emoji, nut.x, nut.y - emoji.size * 0.3, 0.6, dt)) {
          nut.left = 0;
          emoji.cheeks = Math.min(0.32, emoji.cheeks + 0.08);
          say(emoji, "pop", 0.4);
          poke(emoji);
          does(emoji, "gather");
        }
        break;
      case "doze": // a round, full, sleepy hamster
        emoji.asleep = true;
        emoji.scaleY = 0.94 + 0.03 * Math.sin(modeTime * 3);
        if (counts(emoji, Math.floor(modeTime / 1.4))) {
          puff(emoji, "💤", 1);
        }
        if (modeTime > 3.5) {
          emoji.cheeks = 0;
          emoji.nuts = [];
          say(emoji, "squeak", 0.5);
          does(emoji, "hello");
        }
        break;
    }
  },
});

// ---- Squirrel: carries acorns off one by one and buries them ----
// Modes: hello, fetch, hop, bury, sit.
// Moves on: hello → fetch (after 0.4 s); fetch → sit (if that has gone), hop (on getting there); hop → bury (on
//   getting there); bury → sit (after 1.2 s); sit → hello (after 1.2 s).
// Its own fields: acorn.
act("squirrel", "🐿!", {
  voice: "chitter",
  step(emoji, modeTime, dt) {
    const acorn = emoji.acorn;
    let place;
    let cycleTime;
    switch (emoji.mode) {
      case "hello":
        emoji.scaleX = 1 + 0.06 * Math.sin(modeTime * 40); // a tail flick
        if (modeTime > 0.4) {
          place = spot(emoji, 0.2, 0.4);
          emoji.acorn = bring(emoji, "🌰", place.x, place.y, shortSide * 0.065);
          does(emoji, "fetch");
        }
        break;
      case "fetch":
        if (!there(acorn)) {
          does(emoji, "sit");
          break;
        }
        cycleTime = modeTime % 0.35;
        emoji.lift = Math.sin((cycleTime / 0.35) * Math.PI) * emoji.size * 0.15;
        if (reach(emoji, acorn, 0.6, dt)) {
          acorn.heldBy = emoji;
          acorn.toss = null;
          emoji.to = spot(emoji, 0.25, 0.45);
          does(emoji, "hop");
        }
        break;
      case "hop": // hop, hop off to a good spot
        cycleTime = modeTime % 0.35;
        emoji.lift = Math.sin((cycleTime / 0.35) * Math.PI) * emoji.size * 0.15;
        if (counts(emoji, Math.floor(modeTime / 0.35))) {
          say(emoji, "hop", 0.3);
        }
        if (go(emoji, emoji.to.x, emoji.to.y, 0.5, dt)) {
          if (there(acorn)) {
            acorn.heldBy = null;
            acorn.x = emoji.x + emoji.face * emoji.size * 0.35;
            acorn.y = emoji.y + emoji.size * 0.35;
          }
          does(emoji, "bury");
        }
        break;
      case "bury": // dig, dig, and pat it down
        emoji.rotation = emoji.face * 0.3;
        if (counts(emoji, Math.floor(modeTime / 0.2))) {
          const sparkleX = emoji.x + emoji.face * emoji.size * 0.35;
          sparkle(sparkleX, emoji.y + emoji.size * 0.35, "#a0703a", 3);
          if (there(acorn)) {
            acorn.left -= 0.2;
          }
        }
        if (modeTime > 1.2) {
          if (there(acorn)) {
            acorn.left = 0;
          }
          say(emoji, "chitter", 0.5);
          does(emoji, "sit");
        }
        break;
      case "sit": // sits up tall and flicks its tail
        emoji.scaleY = 1.08;
        emoji.scaleX = 1 + 0.05 * Math.sin(modeTime * 30) * Math.max(0, 1 - modeTime);
        if (modeTime > 1.2) {
          does(emoji, "hello");
        }
        break;
    }
  },
});

// ---- Beaver: gnaws at a log, carries it off, and slaps its tail on the water ----
// Modes: hello, fetch, gnaw, carry, slap.
// Moves on: hello → fetch (after 0.4 s); fetch → slap, gnaw (on getting there); gnaw → carry (after 1.6 s); carry
//   → slap (on getting there); slap → fetch (after 1 s).
// Its own fields: log.
act("beaver", "🦫", {
  voice: "chitter",
  start(emoji) {
    const place = spot(emoji, 0.25, 0.4);
    emoji.log = bring(emoji, "🪵", place.x, place.y, shortSide * 0.11);
  },
  step(emoji, modeTime, dt, t) {
    let log = emoji.log;
    switch (emoji.mode) {
      case "hello":
        emoji.rotation = 0.08 * Math.sin(modeTime * 15);
        if (modeTime > 0.4) {
          does(emoji, "fetch");
        }
        break;
      case "fetch":
        trot(emoji, modeTime, 10, 0.04);
        if (!there(log)) {
          const place = spot(emoji, 0.25, 0.4);
          log = bring(emoji, "🪵", place.x, place.y, shortSide * 0.11);
          emoji.log = log;
          if (!log) {
            does(emoji, "slap");
            break;
          }
        }
        if (reach(emoji, log, 0.3, dt)) {
          does(emoji, "gnaw");
        }
        break;
      case "gnaw": // chips fly
        emoji.rotation = emoji.face * 0.08 * Math.sin(modeTime * 30);
        if (counts(emoji, Math.floor(modeTime / 0.18))) {
          if (emoji.count % 2) {
            say(emoji, "crunch", 0.35);
          }
          for (let k = 0; k < 2; k++) {
            dot(
              log.x,
              log.y,
              rand(-0.3, 0.3) * shortSide,
              -shortSide * rand(0.1, 0.35),
              0.6,
              shortSide * 0.009,
              "#c89a5a"
            );
          }
        }
        if (modeTime > 1.6) {
          if (there(log)) {
            log.heldBy = emoji;
            log.toss = null;
          }
          emoji.to = spot(emoji, 0.3, 0.5);
          does(emoji, "carry");
        }
        break;
      case "carry":
        trot(emoji, modeTime, 10, 0.04);
        if (go(emoji, emoji.to.x, emoji.to.y, 0.25, dt)) {
          if (there(log)) {
            log.heldBy = null;
            toss(log, emoji.x + emoji.face * emoji.size * 0.5, emoji.y + emoji.size * 0.3, 0.3, 0.05);
          }
          does(emoji, "slap");
        }
        break;
      case "slap": // smack goes the tail
        emoji.rotation = -emoji.face * 0.25 * Math.sin(clamp(modeTime / 0.4, 0, 1) * Math.PI);
        if (modeTime > 0.2 && counts(emoji, 0)) {
          say(emoji, "splash", 0.7);
          sparkle(emoji.x - emoji.face * emoji.size * 0.4, emoji.y + emoji.size * 0.35, "#8fd8ff", 10);
          others(emoji).forEach((other) => {
            if (Math.hypot(other.x - emoji.x, other.y - emoji.y) < shortSide * 0.5) {
              other.joltAt = t;
            }
          });
        }
        if (modeTime > 1) {
          does(emoji, "fetch");
        }
        break;
    }
  },
});

// ---- Hedgehog: snuffles about for apples, then curls up and rolls along ----
// Modes: hello, snuffle, eat, curl.
// Moves on: hello → snuffle (after 0.3 s); snuffle → eat (on getting there); eat → curl (once it has eaten); curl
//   → hello (on getting there).
act("hedgehog", "🦔", {
  voice: "squeak",
  start(emoji) {
    emoji.size *= 0.85;
  },
  step(emoji, modeTime, dt) {
    const apple = emoji.apple;
    let place;
    let progress;
    switch (emoji.mode) {
      case "hello":
        if (modeTime > 0.3) {
          place = spot(emoji, 0.25, 0.45);
          emoji.apple = bring(emoji, pick(["🍎", "🍄", "🍓"]), place.x, place.y, shortSide * 0.07);
          does(emoji, "snuffle");
        }
        break;
      case "snuffle": // nose twitching, little steps
        emoji.rotation = emoji.face * 0.05 * Math.sin(modeTime * 40);
        trot(emoji, modeTime, 20, 0.03);
        if (atFood(emoji, apple, 0.2, dt)) {
          does(emoji, "eat");
        }
        break;
      case "eat":
        if (munch(emoji, apple, modeTime, 0.35)) {
          emoji.to = spot(emoji, 0.3, 0.5);
          does(emoji, "curl");
        }
        break;
      case "curl": // a prickly ball that rolls
        progress = Math.min(1, modeTime / 0.3);
        emoji.scaleY = 1 - 0.18 * progress;
        emoji.scaleX = emoji.scaleY;
        if (modeTime > 0.3) {
          emoji.rotation = (modeTime - 0.3) * 12 * emoji.face;
          if (counts(emoji, Math.floor((modeTime - 0.3) / 0.5))) {
            say(emoji, "hop", 0.3);
          }
          if (go(emoji, emoji.to.x, emoji.to.y, 0.4, dt)) {
            say(emoji, "squeak", 0.5);
            poke(emoji);
            does(emoji, "hello");
          }
        }
        break;
    }
  },
});

// ---- Bear: scratches its back on a tree, finds honey, then has a nap ----
addVoice("snore", 1.2, (output, frequency, t) => {
  const pitch = near(frequency, 140);
  const filter = through(output, "lowpass", 600);
  cry(filter, "triangle", t, 0.6, 0.7, [pitch, pitch * 1.2]);
  hiss(output, t, 0.2, 0.15, "lowpass", 500);
  cry(output, "sine", t + 0.65, 0.4, 0.3, [pitch * 1.6, pitch * 1.1]);
});
// Modes: hello, amble, scratch, honey, nap.
// Moves on: amble → scratch (if that has gone or on getting there); scratch → honey (after 2.2 s); honey → nap
//   (if that has gone); nap → amble (after 4 s).
// Its own fields: honey.
act("bear", "🐻", {
  voice: "snore",
  front: "🐻",
  start(emoji) {
    const place = spot(emoji, 0.25, 0.4);
    emoji.tree = bring(emoji, pick(["🌲", "🌳"]), place.x, place.y, shortSide * 0.2);
  },
  step(emoji, modeTime, dt) {
    const tree = emoji.tree;
    const honey = emoji.honey;
    let place;
    switch (emoji.mode) {
      case "hello":
        emoji.rotation = 0.06 * Math.sin(modeTime * 10);
        if (modeTime > 0.4) {
          does(emoji, there(tree) ? "amble" : "honey");
        }
        break;
      case "amble":
        trot(emoji, modeTime, 7, 0.04);
        if (
          !there(tree) ||
          go(emoji, tree.x + sideOf(emoji, tree) * tree.size * 0.35, tree.y + shortSide * 0.02, 0.2, dt)
        ) {
          does(emoji, "scratch");
        }
        break;
      case "scratch": // rub, rub, rub against the tree
        emoji.dx = Math.sin(modeTime * 14) * emoji.size * 0.05;
        emoji.lift = Math.abs(Math.sin(modeTime * 7)) * emoji.size * 0.06;
        emoji.rotation = 0.08 * Math.sin(modeTime * 14);
        if (there(tree) && counts(emoji, Math.floor(modeTime / 0.6))) {
          poke(tree);
          say(emoji, "purr", 0.6);
        }
        if (modeTime > 2.2) {
          place = spot(emoji, 0.2, 0.35);
          emoji.honey = bring(emoji, "🍯", place.x, place.y, shortSide * 0.08);
          does(emoji, "honey");
        }
        break;
      case "honey": // dip and taste, dip and taste
        if (!there(honey)) {
          does(emoji, "nap");
          break;
        }
        if (outOfReach(emoji, honey, 0.7)) {
          trot(emoji, modeTime, 7, 0.04);
          reach(emoji, honey, 0.25, dt);
          break;
        }
        munch(emoji, honey, modeTime, 0.6, "glass", {
          bite: 0.18,
          loud: 0.35,
          wait: 0,
          bob: 6,
          dip: 0.04,
          each(eaten) {
            sparkle(eaten.x, eaten.y - eaten.size * 0.4, "#ffc83a", 4);
          },
        });
        break;
      case "nap":
        emoji.asleep = true;
        emoji.scaleY = 0.93 + 0.03 * Math.sin(modeTime * 2.4);
        if (counts(emoji, Math.floor(modeTime / 1.6))) {
          say(emoji, "snore", 0.5);
          puff(emoji, "💤", 1);
        }
        if (modeTime > 4) {
          does(emoji, "amble");
        }
        break;
    }
  },
});

// ---- Polar bear: catches falling snowflakes, then slides along on its belly ----
// Falls (x shortSide a second) and sways side to side, turning as it goes: a snowflake or a petal.
function swayDown(small, t, dt, fall, rate, phase, sway, turn) {
  small.y += shortSide * fall * dt;
  small.x += Math.sin(t * rate + small.born * phase) * shortSide * sway * dt;
  small.rotation += dt * turn;
}
function stepFlake(flake, t, dt) {
  // drifts down, side to side
  swayDown(flake, t, dt, 0.12, 2, 5, 0.05, 1);
  if (flake.owner.end || flake.owner.gone) {
    flake.life = Math.min(flake.life, t - flake.born + 0.4);
  }
  return t - flake.born < flake.life && flake.y < H + flake.size && !flake.caught;
}
// Modes: hello, snow, slide.
// Moves on: hello → snow (after 0.4 s); snow → slide (after 5 s); slide → snow (after 2 s).
// Its own fields: flakes.
act("polarbear", "🐻~❄!", {
  voice: "snore",
  front: true,
  start(emoji) {
    emoji.flakes = [];
  },
  step(emoji, modeTime, dt) {
    let flake;
    let fade;
    switch (emoji.mode) {
      case "hello":
        emoji.rotation = 0.06 * Math.sin(modeTime * 10);
        if (modeTime > 0.4) {
          does(emoji, "snow");
        }
        break;
      case "snow": // flakes fall, and the bear runs to catch them
        if (counts(emoji, Math.floor(modeTime / 0.5)) && modeTime < 3) {
          const i = placeOf["❄"];
          let small;
          if (i !== undefined && drawable(i)) {
            small = popSmall(
              insideX(emoji.x + rand(-0.4, 0.4) * shortSide, shortSide * 0.1),
              emoji.size * 0.3,
              i,
              0,
              0,
              8,
              shortSide * 0.06
            );
            small.step = stepFlake;
            small.owner = emoji;
            emoji.flakes.push(small);
          }
        }
        emoji.flakes = emoji.flakes.filter((snowflake) => {
          return !snowflake.gone && !snowflake.caught;
        });
        flake = nearest(emoji, emoji.flakes);
        if (flake) {
          trot(emoji, modeTime, 10, 0.05);
          go(emoji, flake.x, flake.y + emoji.size * 0.5, 0.45, dt);
          if (Math.hypot(flake.x - emoji.x, flake.y - (emoji.y - emoji.size * 0.3)) < emoji.size * 0.4) {
            flake.caught = true;
            sparkle(flake.x, flake.y, "#ffffff", 8);
            say(emoji, "glass", 0.4);
            poke(emoji);
          }
        }
        if (modeTime > 5) {
          emoji.direction = emoji.x < W / 2 ? 1 : -1;
          does(emoji, "slide");
        }
        break;
      case "slide": // flat on its tummy across the ice
        fade = Math.min(1, modeTime / 0.3, Math.max(0, (2 - modeTime) / 0.3));
        emoji.rotation = (emoji.direction * fade * Math.PI) / 2;
        emoji.x += emoji.direction * shortSide * 0.5 * dt * fade;
        if (counts(emoji, Math.floor(modeTime / 0.08))) {
          dot(
            emoji.x - emoji.direction * emoji.size * 0.4,
            emoji.y + emoji.size * 0.3,
            -emoji.direction * shortSide * 0.1,
            rand(-0.05, 0.05) * shortSide,
            0.6,
            shortSide * 0.009,
            "#ffffff"
          );
        }
        if (modeTime > 2) {
          say(emoji, "boing", 0.5);
          does(emoji, "snow");
        }
        break;
    }
  },
});

// ---- Koala: climbs a tree and hugs it, munches leaves, and nods off ----
// Modes: hello, climb, hug, doze.
// Moves on: hello/climb → hug (on getting there); hug → doze (after 3 s); doze → hug (after 3.5 s).
act("koala", "🐨", {
  voice: "snore",
  front: "🐨",
  start(emoji) {
    const place = spot(emoji, 0.25, 0.4);
    emoji.tree = bring(emoji, "🌳", place.x, place.y, shortSide * 0.22);
  },
  step(emoji, modeTime, dt, t) {
    const tree = emoji.tree;
    if (!there(tree)) {
      wander(emoji, dt, 0.08);
      return;
    }
    const side = sideOf(emoji, tree);
    switch (emoji.mode) {
      case "hello":
      case "climb":
        trot(emoji, modeTime, 6, 0.04);
        if (go(emoji, tree.x + side * tree.size * 0.22, tree.y - tree.size * 0.05, 0.2, dt)) {
          does(emoji, "hug");
        }
        break;
      case "hug": // holding on tight, swaying with the tree
        emoji.x += (tree.x + side * tree.size * 0.22 - emoji.x) * Math.min(1, dt * 5);
        emoji.rotation = -side * 0.2 + 0.05 * Math.sin(t * 1.5);
        if (counts(emoji, Math.floor(modeTime / 0.7))) {
          say(emoji, "crunch", 0.3);
          poke(tree);
          if (emoji.count % 2) {
            const small = popSmall(
              tree.x,
              tree.y - tree.size * 0.3,
              placeOf["🍃"],
              rand(-0.05, 0.05) * shortSide,
              shortSide * 0.1,
              1.6,
              shortSide * 0.045
            );
            small.spin = rand(-2, 2);
          }
        }
        if (modeTime > 3) {
          does(emoji, "doze");
        }
        break;
      case "doze":
        emoji.asleep = true;
        emoji.x += (tree.x + side * tree.size * 0.22 - emoji.x) * Math.min(1, dt * 5);
        emoji.rotation = -side * 0.28;
        emoji.scaleY = 0.96 + 0.03 * Math.sin(modeTime * 2);
        if (counts(emoji, Math.floor(modeTime / 1.5))) {
          puff(emoji, "💤", 1);
        }
        if (modeTime > 3.5) {
          does(emoji, "hug");
        }
        break;
    }
  },
});

// ---- Panda: sits and munches bamboo, then rolls head over heels ----
// Modes: hello, fetch, munch, roll.
// Moves on: hello → fetch (after 0.4 s); fetch → roll, munch (on getting there); munch → roll (once it has
//   eaten); roll → fetch.
// Its own fields: bamboo.
act("panda", "🐼", {
  voice: "squeak",
  front: "🐼",
  start(emoji) {
    const place = spot(emoji, 0.2, 0.35);
    emoji.bamboo = bring(emoji, "🎋", place.x, place.y, shortSide * 0.1);
  },
  step(emoji, modeTime, dt) {
    let bamboo = emoji.bamboo;
    let place;
    let progress;
    switch (emoji.mode) {
      case "hello":
        emoji.rotation = 0.08 * Math.sin(modeTime * 10);
        if (modeTime > 0.4) {
          does(emoji, "fetch");
        }
        break;
      case "fetch":
        trot(emoji, modeTime, 8, 0.04);
        if (!there(bamboo)) {
          place = spot(emoji, 0.2, 0.35);
          bamboo = bring(emoji, "🎋", place.x, place.y, shortSide * 0.1);
          emoji.bamboo = bamboo;
          if (!bamboo) {
            does(emoji, "roll");
            break;
          }
        }
        if (reach(emoji, bamboo, 0.25, dt)) {
          bamboo.heldBy = emoji;
          bamboo.toss = null;
          does(emoji, "munch");
        }
        break;
      case "munch": // sitting back, chewing away
        emoji.scaleY = 0.95;
        emoji.rotation = 0.06 * Math.sin(modeTime * 4);
        if (munch(emoji, bamboo, modeTime, 0.5)) {
          emoji.to = spot(emoji, 0.2, 0.35);
          puff(emoji, "💕", 1);
          does(emoji, "roll");
        }
        break;
      case "roll": // a slow, clumsy somersault
        progress = clamp(modeTime / 1, 0, 1);
        emoji.rotation = emoji.face * progress * TAU;
        emoji.lift = Math.sin(progress * Math.PI) * emoji.size * 0.12;
        if (counts(emoji, 0)) {
          say(emoji, "boing", 0.5);
        }
        if (progress < 1) {
          emoji.x += (emoji.to.x - emoji.x) * Math.min(1, dt * 2);
          break;
        }
        say(emoji, "squeak", 0.4);
        poke(emoji);
        does(emoji, "fetch");
        break;
    }
  },
});

// ---- Sloth: hangs from the top edge and moves very, very slowly ----
// Modes: hello, climb, hang, yawn.
// Moves on: hello/climb → hang (on getting there); hang → yawn (after 4 s); yawn → hang (after 2.6 s).
act("sloth", "🦥", {
  voice: "yawn",
  start(emoji) {
    emoji.direction = emoji.x < W / 2 ? 1 : -1;
  },
  step(emoji, modeTime, dt) {
    let swell;
    switch (emoji.mode) {
      case "hello":
      case "climb": // slowly up to the top
        emoji.rotation = 0.05 * Math.sin(modeTime * 2);
        if (go(emoji, emoji.x, emoji.size * 0.55, 0.25, dt)) {
          does(emoji, "hang");
        }
        break;
      case "hang": // one paw, then the other
        emoji.face = emoji.direction;
        emoji.x += emoji.direction * shortSide * 0.035 * dt;
        emoji.rotation = 0.12 * Math.sin(modeTime * 1.2);
        emoji.lift = -Math.abs(Math.sin(modeTime * 1.2)) * shortSide * 0.015;
        if (atEdge(emoji, emoji.direction)) {
          emoji.direction = -emoji.direction;
        }
        if (modeTime > 4) {
          does(emoji, "yawn");
        }
        break;
      case "yawn": // a slow blink, a slow yawn, a slow wave
        emoji.asleep = true;
        swell = Math.sin(clamp(modeTime / 2.4, 0, 1) * Math.PI);
        emoji.scaleY = 1 + 0.1 * swell;
        emoji.rotation = 0.3 * Math.sin(modeTime * 1.5) * swell;
        if (counts(emoji, 0)) {
          say(emoji, "yawn", 0.6);
        }
        if (modeTime > 1.2 && counts(emoji, 1)) {
          puff(emoji, "💤", 1);
        }
        if (modeTime > 2.6) {
          does(emoji, "hang");
        }
        break;
    }
  },
});

// ---- Otter: floats about juggling a shell, and holds hands with another otter ----
// Modes: hello, juggle, drift, hold.
// Moves on: hello → juggle (after 0.5 s); juggle → drift (after 5 s); drift → juggle (after 2.5 s); hold → drift.
// Its own fields: shell.
act("otter", "🦦", {
  voice: "chitter",
  start(emoji) {
    emoji.shell = bring(emoji, pick(["🐚", "🪨"]), emoji.x, emoji.y - shortSide * 0.1, shortSide * 0.06);
  },
  step(emoji, modeTime, dt, t) {
    const shell = emoji.shell;
    let pal;
    emoji.lift = Math.sin(t * 2 + emoji.born) * emoji.size * 0.04; // bobbing on the water
    if (emoji.mode !== "hold" && emoji.mode !== "hello") {
      pal = nearest(
        emoji,
        others(emoji, "otter").filter((x) => {
          return !x.pal && x.mode !== "hello";
        })
      );
      if (pal && !emoji.pal) {
        emoji.pal = pal;
        pal.pal = emoji;
        does(emoji, "hold");
        does(pal, "hold");
        say(emoji, "chitter", 0.6);
      }
    }
    switch (emoji.mode) {
      case "hello":
        if (modeTime > 0.5) {
          does(emoji, "juggle");
        }
        break;
      case "juggle": // up, and catch it, and up again
        wander(emoji, dt, 0.06, 0.15, 0.3);
        if (there(shell) && !shell.toss) {
          const landX = emoji.x + emoji.face * emoji.size * 0.15;
          toss(shell, landX, emoji.y - emoji.size * 0.35, 0.8, 0.22, 6);
          if (modeTime > 0.2) {
            say(emoji, "pop", 0.35);
            poke(emoji);
          }
        }
        if (modeTime > 5) {
          does(emoji, "drift");
        }
        break;
      case "drift": // floating on its back, paws on its tummy
        emoji.rotation = 0.1 * Math.sin(modeTime * 1.5);
        wander(emoji, dt, 0.05, 0.15, 0.3);
        if (modeTime > 2.5) {
          does(emoji, "juggle");
        }
        break;
      case "hold": {
        // side by side, holding paws, drifting together
        pal = emoji.pal;
        if (!pal || pal.end || pal.gone || modeTime > 6) {
          if (pal) {
            pal.pal = null;
          }
          emoji.pal = null;
          does(emoji, "drift");
          break;
        }
        const side = sideOf(emoji, pal);
        const targetX = besideX(emoji, pal, side, 0.36);
        go(emoji, targetX, pal.y, 0.3, dt);
        emoji.face = -side;
        emoji.rotation = -side * 0.1;
        if (counts(emoji, Math.floor(modeTime / 1.6)) && side < 0) {
          puff(emoji, "💕", 1);
        }
        break;
      }
    }
  },
});

// ---- Skunk: tiptoes from flower to flower and has a good sniff ----
// Modes: hello, tiptoe, sniff.
// Moves on: hello → tiptoe (after 0.4 s); tiptoe → sniff (on getting there); sniff → tiptoe (after 1.5 s).
act("skunk", "🦨", {
  voice: "twinkle",
  start(emoji) {
    bringFlowers(emoji, 3);
  },
  step(emoji, modeTime, dt) {
    let flower;
    emoji.flowers = emoji.flowers.filter(there);
    switch (emoji.mode) {
      case "hello":
        emoji.rotation = 0.08 * Math.sin(modeTime * 14);
        if (modeTime > 0.4) {
          does(emoji, "tiptoe");
        }
        break;
      case "tiptoe": // quick, light steps
        flower = aimAt(
          emoji,
          emoji.flowers.filter((bloom) => {
            return !bloom.sniffed;
          })
        );
        emoji.flower = flower;
        if (!flower) {
          bringFlowers(emoji, 3);
          break;
        }
        emoji.lift = Math.abs(Math.sin(modeTime * 16)) * emoji.size * 0.04;
        if (reach(emoji, flower, 0.3, dt)) {
          does(emoji, "sniff");
        }
        break;
      case "sniff": // sniff, sniff, ahh
        flower = emoji.flower;
        emoji.scaleX = 1 + 0.05 * Math.abs(Math.sin(modeTime * 18)) * (modeTime < 0.8 ? 1 : 0);
        if (modeTime > 0.8 && counts(emoji, 0)) {
          if (there(flower)) {
            flower.sniffed = true;
            poke(flower);
            sparkle(flower.x, flower.y, "#ffd0f0", 8);
          }
          sound("glass", 6, 0.4 * emoji.loud, panAt(emoji.x), 0, true);
          puff(emoji, pick(["💕", "🌸"]), 1);
        }
        if (modeTime > 1.5) {
          does(emoji, "tiptoe");
        }
        break;
    }
  },
});

// ---- Kangaroo: bounces about in big hops, right over anyone in the way ----
// Modes: hello, stand, bounce.
// Moves on: hello/stand → bounce; bounce → bounce, stand.
// Its own fields: hops.
act("kangaroo", "🦘", {
  voice: "boing",
  start(emoji) {
    emoji.hops = 0;
  },
  step(emoji, modeTime) {
    let other;
    let dx;
    let dy;
    let distance;
    switch (emoji.mode) {
      case "hello":
      case "stand": // up tall, looking about
        emoji.scaleY = 1.06;
        if (modeTime < (emoji.mode === "hello" ? 0.5 : 1.2)) {
          break;
        }
        other = nearest(
          emoji,
          others(emoji).filter((x) => {
            distance = Math.hypot(x.x - emoji.x, x.y - emoji.y);
            return distance > shortSide * 0.12 && distance < shortSide * 0.4;
          })
        );
        if (other && Math.random() < 0.5) {
          dx = other.x - emoji.x;
          dy = other.y - emoji.y;
          distance = Math.hypot(dx, dy);
          emoji.over = other;
          emoji.to = {
            x: other.x + (dx / distance) * shortSide * 0.25,
            y: other.y + (dy / distance) * shortSide * 0.25,
          };
        } else {
          emoji.over = null;
          emoji.to = spot(emoji, 0.25, 0.4);
        }
        emoji.to.x = insideX(emoji.to.x, emoji.size * 0.5);
        emoji.to.y = insideY(emoji.to.y, emoji.size * 0.5);
        does(emoji, "bounce");
        break;
      case "bounce":
        emoji.scaleY = 1.1;
        emoji.rotation = emoji.face * -0.15;
        if (emoji.over && modeTime > 0.25 && counts(emoji, 0)) {
          poke(emoji.over);
        }
        if (!leap(emoji, emoji.to.x, emoji.to.y, modeTime, 0.55, emoji.over ? 0.32 : 0.22)) {
          break;
        }
        emoji.hops++;
        sound("boing", 2 + (emoji.hops % 5), 0.5 * emoji.loud, panAt(emoji.x), 0, true);
        if (emoji.hops % 4) {
          emoji.over = null;
          emoji.to = spot(emoji, 0.25, 0.4);
          emoji.to.x = insideX(emoji.to.x, emoji.size * 0.5);
          does(emoji, "bounce");
        } else {
          does(emoji, "stand");
        }
        break;
    }
  },
});

// ---- Turkey: struts, gobbles, and fans out its tail ----
addVoice("gobble", 0.6, (output, frequency, t) => {
  const pitch = near(frequency, 420);
  const filter = through(output, "bandpass", 1100);
  for (let k = 0; k < 7; k++) {
    cry(filter, "sawtooth", t + k * 0.06, 0.05, 1, [pitch * (1.2 - k * 0.04), pitch * 0.9]);
  }
});
// Modes: hello, strut, fan.
// Moves on: hello/strut → fan (after 2.5 s); fan → strut (after 2 s).
act("turkey", "🦃", {
  voice: "gobble",
  step(emoji, modeTime, dt) {
    let fade;
    switch (emoji.mode) {
      case "hello":
      case "strut":
        trot(emoji, modeTime, 10, 0.04);
        emoji.rotation = 0.08 * Math.sin(modeTime * 10);
        wander(emoji, dt, 0.15, 0.2, 0.4);
        if (modeTime > 2.5) {
          does(emoji, "fan");
        }
        break;
      case "fan": // puffs up, tail out wide, and a shimmy
        fade = Math.min(1, modeTime / 0.4, Math.max(0, (2 - modeTime) / 0.4));
        emoji.scaleX = 1 + 0.25 * fade;
        emoji.scaleY = 1 + 0.18 * fade;
        emoji.rotation = 0.04 * Math.sin(modeTime * 40) * fade;
        if (counts(emoji, 0)) {
          say(emoji, "gobble", 0.8);
        }
        if (modeTime < 1.6 && counts(emoji, Math.floor(modeTime / 0.1))) {
          const angle = -Math.PI / 2 + rand(-1.1, 1.1);
          dot(
            emoji.x + Math.cos(angle) * emoji.size * 0.5,
            emoji.y + Math.sin(angle) * emoji.size * 0.5,
            Math.cos(angle) * shortSide * 0.12,
            Math.sin(angle) * shortSide * 0.12,
            0.7,
            shortSide * 0.012,
            pick(["#c8742a", "#e8b04a", "#8a4a1a"])
          );
        }
        if (modeTime > 2) {
          does(emoji, "strut");
        }
        break;
    }
  },
});

// ---- Chick: hatches out, peeps, and follows any hen, duck or goose about ----
// Modes: hello, look, follow, peck.
// Moves on: hello → look; look → follow, peck (after 0.8 s); follow → look; peck → look (if that has gone).
// Its own fields: corn, mum.
act("chick", "🐣 🐤 🐥", {
  voice: "peep",
  front: "🐥 🐣",
  start(emoji) {
    emoji.size *= 0.7;
  },
  step(emoji, modeTime, dt) {
    let mum;
    let gap;
    let distance;
    let place;
    let corn;
    switch (emoji.mode) {
      case "hello": // a chick still in its shell wobbles, and out it comes
        if (ALL[emoji.index].glyph !== "🐣") {
          does(emoji, "look");
          break;
        }
        emoji.rotation = 0.2 * Math.sin(modeTime * 25);
        if (modeTime > 1.2) {
          turnInto(emoji, "🐥");
          emoji.head = true;
          say(emoji, "crunch", 0.5);
          say(emoji, "peep", 0.6, 0.15);
          sparkle(emoji.x, emoji.y, "#fff4d0", 10);
          does(emoji, "look");
        }
        break;
      case "look": // a mother to follow?
        emoji.scaleX = 1 + 0.08 * Math.abs(Math.sin(modeTime * 20)); // little wings
        if (counts(emoji, 0)) {
          say(emoji, "peep", 0.5);
        }
        mum = nearest(
          emoji,
          others(emoji).filter((other) => {
            return (
              other.act && (other.act.name === "chicken" || other.act.name === "duck" || other.act.name === "goose")
            );
          })
        );
        if (mum) {
          emoji.mum = mum;
          does(emoji, "follow");
          break;
        }
        if (modeTime > 0.8) {
          place = spot(emoji, 0.15, 0.3);
          emoji.corn = bring(emoji, "🌽", place.x, place.y, shortSide * 0.06);
          does(emoji, "peck");
        }
        break;
      case "follow":
        mum = emoji.mum;
        if (!mum || mum.end || mum.gone || modeTime > 8) {
          does(emoji, "look");
          break;
        }
        gap = (mum.size + emoji.size) * 0.5;
        distance = Math.hypot(mum.x - emoji.x, mum.y - emoji.y);
        if (distance > gap) {
          go(emoji, mum.x - mum.face * gap * 0.8, mum.y + mum.size * 0.2, 0.5, dt);
          emoji.lift = Math.abs(Math.sin(modeTime * 16)) * emoji.size * 0.1;
        }
        if (counts(emoji, Math.floor(modeTime / 1.3))) {
          say(emoji, "peep", 0.4);
        }
        break;
      case "peck":
        corn = emoji.corn;
        if (!there(corn)) {
          does(emoji, "look");
          break;
        }
        if (outOfReach(emoji, corn, 0.6)) {
          emoji.lift = Math.abs(Math.sin(modeTime * 16)) * emoji.size * 0.1;
          reach(emoji, corn, 0.4, dt);
          break;
        }
        emoji.rotation = (emoji.head ? 0.15 : emoji.face * 0.4) * Math.abs(Math.sin(modeTime * 10));
        munch(emoji, corn, modeTime, 0.3, false, {
          bite: 0.12,
          wait: 0,
          dip: 0,
          each() {
            if (emoji.count % 2) {
              say(emoji, "peep", 0.35);
            }
          },
        }); // pecks instead of dipping
        break;
    }
  },
});

// ---- Eagle: soars in big slow circles, then lands on a rock ----
addVoice("kee", 0.7, (output, frequency, t) => {
  const pitch = near(frequency, 1500);
  cry(through(output, "lowpass", 3000), "sawtooth", t, 0.5, 0.25, [pitch * 1.1, pitch, pitch * 0.7]);
});
// Modes: hello, soar, land.
// Moves on: hello → soar (after 0.4 s); soar → land (after 6 s); land → hello (after 5.5 s).
// Its own fields: startAngle, rock.
act("eagle", "🦅", {
  voice: "kee",
  step(emoji, modeTime, dt) {
    let progress;
    let place;
    let rock;
    let angle;
    switch (emoji.mode) {
      case "hello":
        emoji.scaleY = 1 + 0.1 * Math.sin(modeTime * 14);
        if (modeTime > 0.4) {
          emoji.center = {
            x: clamp(emoji.x, shortSide * 0.35, W - shortSide * 0.35),
            y: clamp(emoji.y - shortSide * 0.1, shortSide * 0.3, H - shortSide * 0.3),
          };
          emoji.startAngle = Math.atan2(emoji.y - emoji.center.y, emoji.x - emoji.center.x);
          does(emoji, "soar");
        }
        break;
      case "soar": // round and round, leaning into the turn
        angle = emoji.startAngle + modeTime * 0.9;
        progress = Math.min(1, modeTime / 0.6);
        emoji.x += (emoji.center.x + Math.cos(angle) * shortSide * 0.28 - emoji.x) * progress * Math.min(1, dt * 4);
        emoji.y += (emoji.center.y + Math.sin(angle) * shortSide * 0.16 - emoji.y) * progress * Math.min(1, dt * 4);
        emoji.face = -Math.sin(angle) > 0 ? 1 : -1;
        emoji.rotation = 0.2 * Math.cos(angle);
        if (counts(emoji, Math.floor(modeTime / 2.5))) {
          say(emoji, "kee", 0.4);
        }
        if (modeTime > 6) {
          place = spot(emoji, 0.2, 0.4);
          emoji.rock = bring(emoji, "🪨", place.x, Math.max(place.y, H * 0.5), shortSide * 0.1);
          does(emoji, "land");
        }
        break;
      case "land": // glides down to the rock and ruffles its feathers
        rock = emoji.rock;
        if (
          there(rock) &&
          Math.hypot(rock.x - emoji.x, rock.y - emoji.size * 0.4 - emoji.y) > shortSide * 0.02 &&
          modeTime < 4
        ) {
          go(emoji, rock.x, rock.y - emoji.size * 0.4, 0.35, dt);
          emoji.rotation = 0.1;
          break;
        }
        emoji.scaleX = 1 + 0.08 * Math.abs(Math.sin(modeTime * 20)) * Math.max(0, 1 - (modeTime % 2));
        // looks this way and that
        if (counts(emoji, Math.floor(modeTime / 1.2))) {
          emoji.face = -emoji.face;
        }
        if (modeTime > 5.5) {
          does(emoji, "hello");
        }
        break;
    }
  },
});

// ---- Swan: glides with ripples behind, and two swans bow to each other ----
// Modes: hello, glide, bow, preen.
// Moves on: hello/glide → bow, preen (after 4 s); bow → glide; preen → glide (after 1.2 s).
act("swan", "🦢", {
  voice: "squawk",
  step(emoji, modeTime, dt, t) {
    let pal;
    let side;
    emoji.lift = Math.sin(t * 2 + emoji.born) * shortSide * 0.008;
    switch (emoji.mode) {
      case "hello":
      case "glide":
        if (counts(emoji, Math.floor(modeTime / 0.2))) {
          dot(
            emoji.x - emoji.face * emoji.size * 0.35,
            emoji.y + emoji.size * 0.35,
            -emoji.face * shortSide * 0.04,
            0,
            1.2,
            shortSide * 0.008,
            "#c8ecff"
          );
        }
        wander(emoji, dt, 0.1, 0.2, 0.4);
        emoji.rotation = 0.04 * Math.sin(modeTime * 2);
        pal = nearest(
          emoji,
          others(emoji, "swan").filter((x) => {
            return !x.pal;
          })
        );
        if (pal && !emoji.pal && modeTime > 1) {
          emoji.pal = pal;
          pal.pal = emoji;
          does(emoji, "bow");
          does(pal, "bow");
        } else if (modeTime > 4) {
          does(emoji, "preen");
        }
        break;
      case "bow": {
        // face to face, heads down, and a heart between them
        pal = emoji.pal;
        if (!pal || pal.end || pal.gone || modeTime > 4) {
          if (pal) {
            pal.pal = null;
          }
          emoji.pal = null;
          does(emoji, "glide");
          break;
        }
        side = sideOf(emoji, pal);
        const targetX = besideX(emoji, pal, side, 0.4);
        go(emoji, targetX, pal.y, 0.2, dt);
        emoji.face = -side;
        emoji.rotation = -side * 0.3 * Math.sin(clamp(modeTime / 2, 0, 1) * Math.PI);
        if (modeTime > 1.2 && counts(emoji, 0) && side < 0) {
          puff(emoji, "💕", 1);
          say(emoji, "glass", 0.5);
        }
        break;
      }
      case "preen": // a little wiggle to tidy its feathers
        emoji.rotation = 0.1 * Math.sin(modeTime * 25) * Math.max(0, 1 - modeTime);
        if (modeTime > 1.2) {
          does(emoji, "glide");
        }
        break;
    }
  },
});

// ---- Owl: blinks, turns its head this way and that, and hoots at the moon ----
addVoice("hoot", 1, (output, frequency, t) => {
  const pitch = near(frequency, 330);
  cry(output, "sine", t, 0.25, 0.7, [pitch, pitch * 1.05, pitch * 0.95]);
  cry(output, "sine", t + 0.4, 0.45, 0.7, [pitch * 1.05, pitch * 1.1, pitch * 0.9]);
});
// Modes: hello, look, hoot, fly.
// Moves on: hello/look → hoot (after 3 s); hoot → fly (after 1.6 s); fly → look (on getting there).
act("owl", "🦉", {
  voice: "hoot",
  front: "🦉",
  step(emoji, modeTime, dt) {
    const cycleTime = modeTime % 1.5;
    // a blink
    if (cycleTime > 1.35) {
      emoji.scaleY = 0.85;
    }
    switch (emoji.mode) {
      case "hello":
      case "look":
        // looking round
        if (modeTime > 0.8 && modeTime < 2.6) {
          emoji.scaleX = Math.cos((modeTime - 0.8) * Math.PI * 1.1) > 0 ? 1 : -1;
        }
        if (modeTime > 3) {
          does(emoji, "hoot");
        }
        break;
      case "hoot":
        emoji.scaleY = 1 + 0.08 * Math.abs(Math.sin(modeTime * 8)) * (modeTime < 1 ? 1 : 0);
        if (counts(emoji, 0)) {
          say(emoji, "hoot", 0.8);
          puff(emoji, "🌙", 1);
          sparkle(emoji.x, emoji.y - emoji.size * 0.6, "#fff6b0", 8);
        }
        if (modeTime > 1.6) {
          emoji.to = spot(emoji, 0.3, 0.5);
          does(emoji, "fly");
        }
        break;
      case "fly": // silent, gliding
        emoji.scaleY = 1 + 0.12 * Math.sin(modeTime * 16);
        if (go(emoji, emoji.to.x, emoji.to.y, 0.35, dt)) {
          does(emoji, "look");
        }
        break;
    }
  },
});

// ---- Flamingo: balances on one leg, dips for food, and marches in step ----
// Modes: hello, balance, dip, march.
// Moves on: hello/balance → dip (after 2.5 s); dip → march; march → balance.
act("flamingo", "🦩", {
  voice: "squawk",
  step(emoji, modeTime, dt, t) {
    switch (emoji.mode) {
      case "hello":
      case "balance": // wobbling, just a little
        emoji.rotation = 0.06 * Math.sin(modeTime * 2.3) + 0.03 * Math.sin(modeTime * 5.1);
        if (modeTime > 2.5) {
          does(emoji, "dip");
        }
        break;
      case "dip":
        emoji.rotation = emoji.face * 0.5 * Math.sin(clamp(modeTime / 1.2, 0, 1) * Math.PI);
        if (modeTime > 0.5 && counts(emoji, 0)) {
          sparkle(emoji.x + emoji.face * emoji.size * 0.4, emoji.y + emoji.size * 0.4, "#ffb0d0", 6);
        }
        if (modeTime > 1.3) {
          emoji.direction = emoji.x < W / 2 ? 1 : -1;
          others(emoji, "flamingo").forEach((other) => {
            if (other.mode !== "march") {
              other.direction = emoji.direction;
              does(other, "march");
            }
          });
          does(emoji, "march");
        }
        break;
      case "march": // all in step, high knees
        emoji.face = emoji.direction;
        emoji.lift = Math.abs(Math.sin(t * 6)) * emoji.size * 0.08;
        emoji.rotation = 0.08 * Math.sin(t * 6);
        emoji.x += emoji.direction * shortSide * 0.12 * dt;
        if (counts(emoji, Math.floor((t * 6) / Math.PI))) {
          say(emoji, "clop", 0.3);
        }
        if (atEdge(emoji, emoji.direction) || modeTime > 3.5) {
          say(emoji, "squawk", 0.4);
          does(emoji, "balance");
        }
        break;
    }
  },
});

// ---- Peacock: struts, then shows off its tail in a shimmer of colors ----
addVoice("shimmer", 1.2, (output, frequency, t) => {
  for (let k = 0; k < 8; k++) {
    tone(output, "sine", near(frequency, 900) * Math.pow(2, k / 6), t + k * 0.06, 0.004, 0.2, 0.12);
  }
  hiss(output, t, 0.4, 0.08, "highpass", 4000);
});
// Modes: hello, strut, show.
// Moves on: hello/strut → show (after 2.5 s); show → strut (after 2.6 s).
act("peacock", "🦚", {
  voice: "shimmer",
  step(emoji, modeTime, dt) {
    let fade;
    let angle;
    switch (emoji.mode) {
      case "hello":
      case "strut":
        trot(emoji, modeTime, 8, 0.03);
        wander(emoji, dt, 0.12, 0.2, 0.4);
        if (modeTime > 2.5) {
          does(emoji, "show");
        }
        break;
      case "show":
        fade = Math.min(1, modeTime / 0.5, Math.max(0, (2.6 - modeTime) / 0.5));
        emoji.scaleX = 1 + 0.25 * fade;
        emoji.scaleY = 1 + 0.25 * fade;
        emoji.rotation = 0.03 * Math.sin(modeTime * 30) * fade;
        if (counts(emoji, 0)) {
          say(emoji, "shimmer", 0.6);
        }
        if (fade > 0.5 && counts(emoji, Math.floor(modeTime / 0.04) + 1)) {
          angle = -Math.PI / 2 + rand(-1.3, 1.3);
          dot(
            emoji.x + Math.cos(angle) * emoji.size * 0.6,
            emoji.y + Math.sin(angle) * emoji.size * 0.6,
            Math.cos(angle) * shortSide * 0.03,
            Math.sin(angle) * shortSide * 0.03,
            0.6,
            shortSide * 0.012,
            pick(["#1fb8a8", "#2a7ae0", "#7bd35a", "#ffd84a"])
          );
        }
        if (modeTime > 2.6) {
          does(emoji, "strut");
        }
        break;
    }
  },
});

// ---- Parrot: says back whatever it last heard, and bobs its head to it ----
// eslint-disable-next-line prefer-const -- acts.js sets it
let lastSaid = null; // the last animal sound, for a parrot to copy
// Modes: hello, listen, copy, hop.
// Moves on: hello/listen → copy, hop (after 3 s); copy → listen (after 2 s); hop → listen (on getting there).
// Its own fields: heard, copy.
act("parrot", "🦜", {
  voice: "tweet",
  start(emoji) {
    emoji.heard = clock();
  },
  step(emoji, modeTime, dt, t) {
    const said = lastSaid;
    switch (emoji.mode) {
      case "hello":
      case "listen": // head on one side
        emoji.rotation = emoji.face * 0.15;
        if (said && said.at > emoji.heard && said.at < t - 0.4 && said.by !== emoji) {
          emoji.heard = t;
          emoji.copy = said.name;
          does(emoji, "copy");
          break;
        }
        if (modeTime > 3) {
          emoji.to = spot(emoji, 0.25, 0.45);
          does(emoji, "hop");
        }
        break;
      case "copy": // says it back, bobbing away
        emoji.lift = Math.abs(Math.sin(modeTime * 9)) * emoji.size * 0.06;
        emoji.rotation = 0.15 * Math.sin(modeTime * 9);
        if (counts(emoji, 0)) {
          say(emoji, emoji.copy, 0.7);
          puff(emoji, "🎵", 1);
        }
        if (modeTime > 0.8 && counts(emoji, 1)) {
          say(emoji, emoji.copy, 0.6);
        }
        if (modeTime > 2) {
          does(emoji, "listen");
        }
        break;
      case "hop":
        emoji.scaleY = 1 + 0.12 * Math.sin(modeTime * 30);
        if (go(emoji, emoji.to.x, emoji.to.y, 0.4, dt)) {
          say(emoji, "tweet", 0.4);
          does(emoji, "listen");
        }
        break;
    }
  },
});

// ---- Goose: honks and flaps, then flies across with the other geese behind ----
addVoice("honk", 0.5, (output, frequency, t) => {
  const pitch = near(frequency, 330);
  const filter = through(output, "bandpass", 900);
  [0, 0.2].forEach((delay) => {
    cry(filter, "sawtooth", t + delay, 0.14, 1.2, [pitch * 1.1, pitch * 1.2, pitch]);
  });
});
// Modes: hello, waddle, flap, fly.
// Moves on: hello/waddle → flap (after 2 s); flap → fly (after 0.8 s); fly → waddle.
act("goose", "🪿", {
  voice: "honk",
  start(emoji) {
    emoji.line = [];
  },
  step(emoji, modeTime, dt, t) {
    if (emoji.leader && behind(emoji, t, dt)) {
      emoji.scaleY = 1 + 0.12 * Math.sin(t * 18);
      emoji.lift = emoji.leader.lift;
      return;
    }
    switch (emoji.mode) {
      case "hello":
      case "waddle":
        emoji.rotation = 0.14 * Math.sin(modeTime * 9);
        wander(emoji, dt, 0.12, 0.15, 0.3);
        if (modeTime > 2) {
          does(emoji, "flap");
        }
        break;
      case "flap": // wings out, a honk
        emoji.scaleX = 1 + 0.15 * Math.abs(Math.sin(modeTime * 18));
        if (counts(emoji, 0)) {
          say(emoji, "honk", 0.7);
        }
        if (modeTime > 0.8) {
          emoji.direction = emoji.x < W / 2 ? 1 : -1;
          emoji.line = others(emoji, "goose").filter((other) => {
            return !other.leader && other.mode !== "fly";
          });
          emoji.line.forEach((follower) => {
            follower.leader = emoji;
            follower.line = [];
          });
          does(emoji, "fly");
        }
        break;
      case "fly": // up and across, low over the others
        emoji.scaleY = 1 + 0.12 * Math.sin(modeTime * 18);
        emoji.lift = Math.min(1, modeTime / 0.5) * shortSide * 0.12;
        emoji.face = emoji.direction;
        emoji.x += emoji.direction * shortSide * 0.35 * dt;
        if (counts(emoji, Math.floor(modeTime / 1.2))) {
          say(emoji, "honk", 0.4);
        }
        if (atEdge(emoji, emoji.direction)) {
          emoji.line.forEach((follower) => {
            follower.leader = null;
          });
          emoji.line = [];
          does(emoji, "waddle");
        }
        break;
    }
  },
});

// ---- Lizard: quick dashes, little push-ups, and a warm spot in the sun ----
// Modes: hello, dash, pushups, bask.
// Moves on: hello/dash → pushups (after 2.1 s); pushups → bask (after 1.4 s); bask → dash (after 3 s).
act("lizard", "🦎", {
  voice: "chitter",
  step(emoji, modeTime, dt) {
    let cycleTime;
    switch (emoji.mode) {
      case "hello":
      case "dash": // zip, stop; zip, stop
        cycleTime = modeTime % 0.7;
        if (cycleTime < 0.3) {
          wander(emoji, dt, 0.9, 0.2, 0.4);
          emoji.rotation = 0.1 * Math.sin(modeTime * 40);
        }
        if (modeTime > 2.1) {
          does(emoji, "pushups");
        }
        break;
      case "pushups": // up and down, three times
        emoji.lift = Math.abs(Math.sin(modeTime * 7)) * emoji.size * 0.08;
        if (counts(emoji, Math.floor((modeTime * 7) / Math.PI))) {
          say(emoji, "hop", 0.25);
        }
        if (modeTime > 1.4) {
          does(emoji, "bask");
        }
        break;
      case "bask": // flat and still in the sunshine
        emoji.scaleY = 0.92;
        if (counts(emoji, 0)) {
          puff(emoji, "☀️", 1);
        }
        if (counts(emoji, Math.floor(modeTime / 0.3) + 1)) {
          sparkle(emoji.x + rand(-0.3, 0.3) * emoji.size, emoji.y - emoji.size * 0.2, "#ffe07a", 1);
        }
        if (modeTime > 3) {
          does(emoji, "dash");
        }
        break;
    }
  },
});

// ---- Dinosaur: hatches from a big egg, then munches treetops or stomps about ----
addVoice("rumble", 0.8, (output, frequency, t) => {
  const pitch = near(frequency, 110);
  cry(through(output, "lowpass", 500), "sawtooth", t, 0.6, 0.6, [pitch, pitch * 1.3, pitch * 1.1]);
  tone(output, "sine", pitch * 2, t, 0.05, 0.3, 0.15);
});
// Modes: hello, walk, reach, stomp, hop.
// Moves on: walk → reach (if that has gone or on getting there); reach → stomp (after 2.8 s); hop → stomp (after
//   1.5 s).
// Its own fields: long.
act("dinosaur", "🦕 🦖", {
  voice: "rumble",
  start(emoji) {
    emoji.self = emoji.index;
    emoji.long = ALL[emoji.index].glyph === "🦕";
    const egg = placeOf["🥚"];
    if (egg !== undefined && drawable(egg)) {
      emoji.index = egg;
    }
  },
  step(emoji, modeTime, dt, t) {
    const tree = emoji.tree;
    let place;
    let fade;
    let cycleTime;
    switch (emoji.mode) {
      case "hello": // the egg wobbles, then crack!
        emoji.rotation = 0.18 * Math.sin(modeTime * 22) * Math.min(1, modeTime);
        if (modeTime > 0.6 && counts(emoji, Math.floor((modeTime - 0.6) / 0.4))) {
          say(emoji, "crunch", 0.5);
        }
        if (modeTime > 1.6 || emoji.index === emoji.self) {
          emoji.index = emoji.self;
          poke(emoji);
          sparkle(emoji.x, emoji.y, "#fff4d0", 14);
          say(emoji, "rumble", 0.7);
          if (emoji.long) {
            place = spot(emoji, 0.25, 0.4);
            emoji.tree = bring(emoji, "🌴", place.x, Math.min(place.y, H * 0.4), shortSide * 0.2);
          }
          does(emoji, emoji.long ? "walk" : "stomp");
        }
        break;
      case "walk": // a long neck up to the treetops
        trot(emoji, modeTime, 5, 0.03);
        if (
          !there(tree) ||
          go(emoji, tree.x + sideOf(emoji, tree) * emoji.size * 0.3, tree.y + emoji.size * 0.5, 0.15, dt)
        ) {
          if (there(tree)) {
            faceToward(emoji, tree);
          }
          does(emoji, "reach");
        }
        break;
      case "reach":
        fade = Math.min(1, modeTime / 0.6, Math.max(0, (2.8 - modeTime) / 0.6));
        emoji.scaleY = 1 + 0.2 * fade;
        emoji.rotation = -emoji.face * 0.15 * fade;
        if (modeTime > 0.6 && modeTime < 2.2 && counts(emoji, Math.floor((modeTime - 0.6) / 0.5))) {
          say(emoji, "crunch", 0.35);
          if (there(tree)) {
            poke(tree);
          }
        }
        if (modeTime > 2.8) {
          does(emoji, "stomp");
        }
        break;
      case "stomp": // heavy, happy steps that make everyone bounce
        cycleTime = modeTime % 0.6;
        emoji.lift = Math.sin((cycleTime / 0.6) * Math.PI) * emoji.size * 0.08;
        emoji.rotation = 0.06 * Math.sin((modeTime / 0.6) * Math.PI);
        if (modeTime > 0.5 && counts(emoji, Math.floor(modeTime / 0.6))) {
          say(emoji, "stomp", 0.6);
          others(emoji).forEach((other) => {
            other.joltAt = t + (Math.hypot(other.x - emoji.x, other.y - emoji.y) / shortSide) * 0.12;
          });
        }
        wander(emoji, dt, 0.13, 0.25, 0.5);
        if (modeTime > 3.6) {
          say(emoji, "rumble", 0.5);
          does(emoji, emoji.long ? "walk" : "hop");
        }
        break;
      case "hop": // little happy jumps
        emoji.lift = Math.abs(Math.sin(modeTime * 6)) * emoji.size * 0.15;
        if (counts(emoji, Math.floor((modeTime * 6) / Math.PI))) {
          say(emoji, "hop", 0.4);
        }
        if (modeTime > 1.5) {
          does(emoji, "stomp");
        }
        break;
    }
  },
});

// ---- Whale: swims slowly, sings, and spouts water that rains on the others ----
addVoice("song", 2.2, (output, frequency, t) => {
  const pitch = near(frequency, 260);
  cry(output, "sine", t, 1.2, 0.6, [pitch, pitch * 1.5, pitch * 1.3]);
  cry(output, "sine", t + 1.1, 0.9, 0.5, [pitch * 1.2, pitch * 0.8, pitch * 0.9]);
});
// Modes: hello, swim, sing, spout.
// Moves on: sing → spout (after 2.4 s); spout → swim (after 1.5 s).
act("whale", "🐳 🐋 🫍", {
  voice: "song",
  start(emoji) {
    emoji.size *= 1.25;
  },
  step(emoji, modeTime, dt, t) {
    emoji.lift = Math.sin(t * 1.2 + emoji.born) * shortSide * 0.02;
    emoji.rotation = 0.04 * Math.sin(t * 1.2);
    switch (emoji.mode) {
      case "hello":
      case "swim":
        wander(emoji, dt, 0.08, 0.25, 0.5);
        if (modeTime > 3) {
          does(emoji, Math.random() < 0.5 ? "sing" : "spout");
        }
        break;
      case "sing":
        if (counts(emoji, 0)) {
          say(emoji, "song", 0.7);
        }
        if (counts(emoji, Math.floor(modeTime / 0.6) + 1) && modeTime < 2) {
          puff(emoji, "🎵", 1);
        }
        wander(emoji, dt, 0.05, 0.25, 0.5);
        if (modeTime > 2.4) {
          does(emoji, "spout");
        }
        break;
      case "spout": // whoosh, straight up, and down it rains
        if (modeTime < 1 && counts(emoji, Math.floor(modeTime / 0.05))) {
          if (emoji.count === 1) {
            say(emoji, "splash", 0.7);
          }
          const i = placeOf["💧"];
          let small;
          if (drawable(i)) {
            small = popSmall(
              emoji.x + emoji.face * emoji.size * 0.1,
              emoji.y - emoji.size * 0.45,
              i,
              rand(-0.35, 0.35) * shortSide,
              -shortSide * rand(0.9, 1.3),
              3,
              shortSide * rand(0.035, 0.06)
            );
            small.owner = emoji;
            small.step = stepDrop;
            small.rotation = 0;
          }
        }
        if (modeTime > 1.5) {
          does(emoji, "swim");
        }
        break;
    }
  },
});

// ---- Seal: claps its flippers, barks, and balances a ball on its nose ----
addVoice("arf", 0.5, (output, frequency, t) => {
  const pitch = near(frequency, 420);
  const filter = through(output, "lowpass", 1600);
  [0, 0.18].forEach((delay) => {
    cry(filter, "sawtooth", t + delay, 0.1, 0.8, [pitch, pitch * 1.3, pitch * 0.9]);
  });
});
addVoice("clap", 0.4, (output, frequency, t) => {
  [0, 0.13].forEach((delay) => {
    hiss(output, t + delay, 0.02, 0.8, "bandpass", 1600);
  });
});
// Modes: hello, clap, balance, catch, flop.
// Moves on: balance → clap (if that has gone), catch (after 2.5 s); catch → clap; flop → clap (after 2 s).
act("seal", "🦭", {
  voice: "arf",
  start(emoji) {
    const ball = bring(emoji, pick(["🏐", "⚽", "🏀"]), emoji.x, emoji.y - emoji.size, shortSide * 0.08);
    emoji.ball = ball;
    if (ball) {
      ball.also = function (thing, t, dt) {
        if (!thing.onNose) {
          return;
        }
        thing.toss = null;
        thing.x +=
          (emoji.x + emoji.dx + emoji.turn * emoji.size * 0.35 + Math.sin(t * 5) * shortSide * 0.01 - thing.x) *
          Math.min(1, dt * 12);
        thing.y += (emoji.y - emoji.size * 0.55 - emoji.lift - thing.y) * Math.min(1, dt * 12);
        thing.rotation += dt * 3;
      };
    }
  },
  step(emoji, modeTime, dt) {
    const ball = emoji.ball;
    switch (emoji.mode) {
      case "hello":
      case "clap": // flap, flap, arf!
        emoji.rotation = 0.12 * Math.sin(modeTime * 14);
        if (counts(emoji, Math.floor(modeTime / 0.45))) {
          say(emoji, emoji.count % 3 ? "clap" : "arf", 0.6);
        }
        if (modeTime > 1.6) {
          does(emoji, there(ball) ? "balance" : "flop");
        }
        break;
      case "balance": // the ball sits on its nose, wobbling
        if (!there(ball)) {
          does(emoji, "clap");
          break;
        }
        ball.onNose = true;
        emoji.rotation = -emoji.face * 0.25 + 0.05 * Math.sin(modeTime * 5);
        if (modeTime > 2.5) {
          ball.onNose = false;
          const landX = emoji.x + emoji.face * emoji.size * 0.35;
          toss(ball, landX, emoji.y - emoji.size * 0.55, 0.9, 0.35, 5);
          say(emoji, "boing", 0.5);
          does(emoji, "catch");
        }
        break;
      case "catch":
        emoji.rotation = -emoji.face * 0.3;
        if (!there(ball) || !ball.toss) {
          if (there(ball)) {
            ball.onNose = true;
          }
          say(emoji, "arf", 0.6);
          does(emoji, "clap");
        }
        break;
      case "flop": // a happy wiggle along
        emoji.rotation = 0.15 * Math.sin(modeTime * 10);
        wander(emoji, dt, 0.12, 0.2, 0.35);
        if (modeTime > 2) {
          does(emoji, "clap");
        }
        break;
    }
  },
});

// ---- Octopus and squid: wiggle like jelly, and juggle three balls ----
// Modes: hello, juggle, swim.
// Moves on: hello → juggle (after 0.5 s); juggle → swim (after 5 s); swim → juggle (after 2.5 s).
// Its own fields: throwCount.
act("octopus", "🐙 🦑", {
  voice: "blub",
  front: "🐙",
  start(emoji) {
    emoji.balls = [];
    for (let k = 0; k < 3; k++) {
      const thing = bring(emoji, pick(["🎾", "⚽", "🏐", "🏀"]), emoji.x, emoji.y, shortSide * 0.065);
      if (thing) {
        emoji.balls.push(thing);
      }
    }
    emoji.throwCount = 0;
  },
  step(emoji, modeTime, dt, t) {
    emoji.scaleX = 1 + 0.06 * Math.sin(t * 4);
    emoji.scaleY = 1 - 0.06 * Math.sin(t * 4); // like jelly
    switch (emoji.mode) {
      case "hello":
        if (modeTime > 0.5) {
          does(emoji, "juggle");
        }
        break;
      case "juggle": // over and across, one after another
        emoji.lift = Math.sin(t * 2) * shortSide * 0.02;
        if (counts(emoji, Math.floor(modeTime / 0.35))) {
          const ball = emoji.balls[emoji.throwCount % emoji.balls.length];
          const side = emoji.throwCount % 2 ? 1 : -1;
          emoji.throwCount++;
          if (there(ball)) {
            toss(ball, emoji.x + side * emoji.size * 0.45, emoji.y + emoji.size * 0.15, 1.05, 0.4, 6);
            say(emoji, "pop", 0.3);
          }
        }
        if (modeTime > 5) {
          does(emoji, "swim");
        }
        break;
      case "swim": // squeeze and push, squeeze and push
        emoji.scaleY = 1 + 0.15 * Math.sin(modeTime * 6);
        emoji.scaleX = 1 - 0.1 * Math.sin(modeTime * 6);
        wander(emoji, dt, 0.15, 0.2, 0.35);
        if (counts(emoji, Math.floor(modeTime / 1)) && emoji.count % 2) {
          bubbles(emoji, 2);
        }
        if (modeTime > 2.5) {
          does(emoji, "juggle");
        }
        break;
    }
  },
});

// ---- Jellyfish: pulses up, drifts slowly down, and glows ----
// Its own fields: chimeAt.
act("jellyfish", "🪼", {
  voice: "glass",
  step(emoji, modeTime, dt, t) {
    const cycle = (modeTime % 1.6) / 1.6;
    emoji.scaleY = 1 - 0.18 * Math.sin(Math.min(1, cycle * 4) * Math.PI);
    emoji.scaleX = 1 + 0.1 * Math.sin(Math.min(1, cycle * 4) * Math.PI);
    // and the drift
    if (cycle < 0.3) {
      // the push
      emoji.y -= shortSide * 0.25 * dt;
    } else {
      emoji.y += shortSide * 0.05 * dt;
    }
    emoji.x += Math.sin(t * 0.7 + emoji.born) * shortSide * 0.03 * dt;
    if (emoji.y < emoji.size * 0.7) {
      emoji.y = emoji.size * 0.7;
    }
    if (counts(emoji, Math.floor(modeTime / 0.25))) {
      sparkle(
        emoji.x + rand(-0.3, 0.3) * emoji.size,
        emoji.y + emoji.size * 0.3,
        pick(["#ffb0e8", "#b0d8ff", "#e0b0ff"]),
        1
      );
    }
    if (!(t - emoji.chimeAt < 3.2)) {
      emoji.chimeAt = t;
      sound("glass", 7, 0.3 * emoji.loud, panAt(emoji.x), 0, true);
    }
  },
});

// ---- Crab: scuttles sideways, snips its claws, and builds a sandcastle ----
addVoice("snip", 0.3, (output, frequency, t) => {
  [0, 0.1].forEach((delay) => {
    tone(output, "square", near(frequency, 2400), t + delay, 0.001, 0.15, 0.01);
  });
});
// Modes: hello, scuttle, build, snip, dance.
// Moves on: hello/scuttle → snip (after 2 s); build → dance; snip/dance → scuttle (after 2.5 s).
// Its own fields: castle.
act("crab", "🦀", {
  voice: "snip",
  front: true,
  start(emoji) {
    const place = spot(emoji, 0.2, 0.35);
    emoji.castle = bring(emoji, "🏰", place.x, place.y, shortSide * 0.14);
    if (emoji.castle) {
      emoji.castle.left = 0.15;
    }
  },
  step(emoji, modeTime, dt) {
    const castle = emoji.castle;
    switch (emoji.mode) {
      case "hello":
      case "scuttle": // sideways, quick little legs
        emoji.rotation = 0.08 * Math.sin(modeTime * 30);
        if (!there(castle)) {
          emoji.x += Math.sin(modeTime * 1.5) * shortSide * 0.3 * dt;
          if (modeTime > 2) {
            does(emoji, "snip");
          }
          break;
        }
        if (go(emoji, castle.x + sideOf(emoji, castle) * shortSide * 0.12, castle.y, 0.35, dt) || castle.left >= 1) {
          does(emoji, castle.left >= 1 ? "dance" : "build");
        }
        break;
      case "build": // a scoop of sand at a time
        emoji.rotation = 0.15 * Math.sin(modeTime * 12);
        if (counts(emoji, Math.floor(modeTime / 0.3))) {
          sparkle(castle.x, castle.y + castle.size * 0.3, "#f0d890", 4);
          if (there(castle)) {
            castle.left = Math.min(1, castle.left + 0.085);
            poke(castle);
          }
          if (emoji.count % 3 === 0) {
            say(emoji, "snip", 0.4);
          }
        }
        if (!there(castle) || castle.left >= 1) {
          sound("fanfare", 4, 0.4 * emoji.loud, panAt(emoji.x), 0, true);
          does(emoji, "dance");
        }
        break;
      case "snip":
      case "dance": // a happy sideways dance
        emoji.scaleX = 1 + 0.08 * Math.abs(Math.sin(modeTime * 14));
        emoji.x += Math.sin(modeTime * 5) * shortSide * 0.25 * dt;
        if (counts(emoji, Math.floor(modeTime / 0.6))) {
          say(emoji, "snip", 0.5);
        }
        if (modeTime > 2.5) {
          does(emoji, "scuttle");
        }
        break;
    }
  },
});

// ---- Shrimp and lobster: flick themselves backwards, then curl and wave ----
// Modes: hello, rest, flick, wave.
// Moves on: hello/rest → flick (after 1 s); flick → wave (after 2.4 s); wave → rest (after 1.4 s).
act("shrimp", "🦐 🦞", {
  voice: "plop",
  step(emoji, modeTime, dt) {
    let cycleTime;
    switch (emoji.mode) {
      case "hello":
      case "rest":
        emoji.rotation = 0.08 * Math.sin(modeTime * 6);
        if (modeTime > 1) {
          does(emoji, "flick");
        }
        break;
      case "flick": // a quick snap of the tail sends it backwards
        cycleTime = modeTime % 0.6;
        if (cycleTime < 0.15) {
          emoji.x -= emoji.face * shortSide * 1.2 * dt;
          emoji.scaleY = 0.85;
          emoji.rotation = emoji.face * 0.2;
        }
        if (counts(emoji, Math.floor(modeTime / 0.6))) {
          say(emoji, "plop", 0.35);
          bubbles(emoji, 1);
        }
        if (atEdge(emoji, emoji.face)) {
          emoji.face = -emoji.face;
        }
        if (modeTime > 2.4) {
          does(emoji, "wave");
        }
        break;
      case "wave": // a wave of the feelers
        emoji.rotation = 0.15 * Math.sin(modeTime * 8);
        emoji.scaleX = 1 + 0.06 * Math.sin(modeTime * 16);
        if (modeTime > 1.4) {
          emoji.face = Math.random() < 0.5 ? 1 : -1;
          does(emoji, "rest");
        }
        break;
    }
  },
});

// ---- Snail: slides along slowly on a shiny trail, and tucks in when someone comes close ----
// Modes: hello, slide, nibble, tuck.
// Moves on: hello/slide → nibble (on getting there), slide; nibble → slide (once it has eaten); tuck → slide
//   (after 1.6 s).
// Its own fields: tuckAt.
act("snail", "🐌", {
  voice: "plop",
  start(emoji) {
    emoji.size *= 0.8;
    const place = spot(emoji, 0.2, 0.3);
    emoji.leaf = bring(emoji, "🍃", place.x, place.y, shortSide * 0.08);
  },
  step(emoji, modeTime, dt, t) {
    const leaf = emoji.leaf;
    let tucker;
    if (emoji.mode !== "tuck" && !(t - emoji.tuckAt < 4)) {
      tucker = others(emoji).filter((x) => {
        return Math.hypot(x.x - emoji.x, x.y - emoji.y) < (x.size + emoji.size) * 0.5;
      })[0];
      if (tucker) {
        emoji.tuckAt = t;
        does(emoji, "tuck");
      }
    }
    switch (emoji.mode) {
      case "hello":
      case "slide":
        emoji.scaleX = 1 + 0.04 * Math.sin(modeTime * 3);
        if (counts(emoji, Math.floor(modeTime / 0.15))) {
          dot(
            emoji.x - emoji.face * emoji.size * 0.3,
            emoji.y + emoji.size * 0.35,
            0,
            0,
            2.5,
            shortSide * 0.006,
            "#e0f0ff"
          );
        }
        if (there(leaf)) {
          if (reach(emoji, leaf, 0.04, dt)) {
            does(emoji, "nibble");
          }
        } else if (wander(emoji, dt, 0.04, 0.15, 0.3) || modeTime > 5) {
          const place = spot(emoji, 0.2, 0.3);
          emoji.leaf = bring(emoji, "🍃", place.x, place.y, shortSide * 0.08);
          does(emoji, "slide");
        }
        break;
      case "nibble":
        if (munch(emoji, leaf, modeTime, 0.6)) {
          say(emoji, "glass", 0.3);
          does(emoji, "slide");
        }
        break;
      case "tuck": // in, quick, and slowly out again
        emoji.scaleY = 1 - 0.15 * Math.sin(clamp(modeTime / 1.6, 0, 1) * Math.PI);
        emoji.scaleX = emoji.scaleY;
        if (counts(emoji, 0)) {
          say(emoji, "plop", 0.4);
        }
        if (modeTime > 1.6) {
          does(emoji, "slide");
        }
        break;
    }
  },
});

// ---- Caterpillar: inches along eating leaves, then turns into a butterfly ----
// Modes: hello, inch, eat, wrap.
// Moves on: hello/inch → eat (on getting there); wrap → hello, inch.
act("caterpillar", "🐛", {
  voice: "crunch",
  start(emoji) {
    emoji.size *= 0.8;
    emoji.ate = 0;
  },
  step(emoji, modeTime, dt) {
    let leaf = emoji.leaf;
    let place;
    let cycle;
    let progress;
    let butterfly;
    switch (emoji.mode) {
      case "hello":
      case "inch": // stretch, scrunch, stretch, scrunch
        if (!there(leaf)) {
          place = spot(emoji, 0.2, 0.3);
          leaf = bring(emoji, pick(["🍃", "🌿"]), place.x, place.y, shortSide * 0.08);
          emoji.leaf = leaf;
        }
        cycle = (modeTime % 0.8) / 0.8;
        emoji.scaleX = 1 + 0.2 * Math.sin(cycle * Math.PI);
        emoji.scaleY = 1 - 0.08 * Math.sin(cycle * Math.PI);
        if (cycle < 0.5 && there(leaf)) {
          if (reach(emoji, leaf, 0.12, dt)) {
            does(emoji, "eat");
          }
        } else if (!there(leaf)) {
          wander(emoji, dt, 0.06);
        }
        break;
      case "eat":
        if (!munch(emoji, leaf, modeTime, 0.35)) {
          break;
        }
        emoji.ate++;
        does(emoji, emoji.ate >= 2 ? "wrap" : "inch");
        break;
      case "wrap": // curls up, wiggles, and out comes a butterfly
        progress = clamp(modeTime / 1.8, 0, 1);
        emoji.scaleY = 1 - 0.3 * Math.sin(progress * Math.PI);
        emoji.scaleX = emoji.scaleY;
        emoji.rotation = 0.25 * Math.sin(modeTime * 20) * progress;
        if (counts(emoji, Math.floor(modeTime / 0.3))) {
          sparkle(emoji.x, emoji.y, pick(["#ffd0f0", "#fff6b0", "#c8f0ff"]), 3);
        }
        if (modeTime > 1.8) {
          butterfly = placeOf["🦋"];
          if (butterfly !== undefined && drawable(butterfly) && ACTS.butterfly) {
            emoji.index = butterfly;
            emoji.act = ACTS.butterfly;
            emoji.head = false;
            emoji.size /= 0.8;
            sound("glass", 8, 0.5 * emoji.loud, panAt(emoji.x), 0, true);
            sparkle(emoji.x, emoji.y, "#ffd0f0", 16);
            does(emoji, "hello");
            emoji.act.start(emoji);
          } else {
            emoji.ate = 0;
            does(emoji, "inch");
          }
        }
        break;
    }
  },
});

// ---- Ant: leads a little line of ants, each carrying a crumb ----
// Modes: hello, march, rest.
// Moves on: hello/march → rest (after 4 s); rest → march (after 0.8 s).
// Its own fields: troop.
act("ant", "🐜", {
  voice: "block",
  start(emoji) {
    emoji.size *= 0.7;
    emoji.troop = [];
    const big = bring(emoji, pick(["🍪", "🍞", "🍓"]), emoji.x, emoji.y, shortSide * 0.07);
    if (big) {
      big.heldBy = emoji;
      big.toss = null;
    }
    for (let k = 0; k < 4; k++) {
      const thing = bring(emoji, "🐜", emoji.x - (k + 1) * shortSide * 0.06, emoji.y, shortSide * 0.05);
      if (!thing) {
        break;
      }
      thing.crumb = bring(emoji, pick(["🍪", "🍞", "🌽", "🍓"]), thing.x, thing.y, shortSide * 0.03);
      thing.also = function (self, t, dt) {
        const position = emoji.troop.indexOf(self);
        const x0 = self.x;
        follow(self, aheadIn(emoji.troop, position, emoji), t, dt);
        if (Math.abs(self.x - x0) > shortSide * 0.0005) {
          self.scaleX = self.x > x0 ? -1 : 1;
        }
        if (there(self.crumb)) {
          self.crumb.toss = null;
          self.crumb.x = self.x;
          self.crumb.y = self.y - self.size * 0.45 - (self.lift || 0);
        }
      };
      emoji.troop.push(thing);
    }
  },
  step(emoji, modeTime, dt) {
    switch (emoji.mode) {
      case "hello":
      case "march": // left, right, left, right
        trot(emoji, modeTime, 18, 0.03);
        if (wander(emoji, dt, 0.18, 0.25, 0.45) && counts(emoji, Math.floor(modeTime))) {
          say(emoji, "block", 0.3);
        }
        if (modeTime > 4) {
          does(emoji, "rest");
        }
        break;
      case "rest": // a stop to wave the feelers
        emoji.rotation = 0.1 * Math.sin(modeTime * 12);
        if (modeTime > 0.8) {
          does(emoji, "march");
        }
        break;
    }
  },
});

// ---- Ladybug: crawls about, then flies off to a leaf, or to a resting hand ----
// Modes: hello, crawl, fly, sit.
// Moves on: hello/crawl → fly (after 3 s); sit → crawl.
act("ladybug", "🐞", {
  voice: "flutter",
  start(emoji) {
    emoji.size *= 0.6;
  },
  step(emoji, modeTime, dt, t) {
    let hand;
    switch (emoji.mode) {
      case "hello":
      case "crawl":
        emoji.onHand = false;
        trot(emoji, modeTime, 20, 0.02);
        wander(emoji, dt, 0.08, 0.1, 0.25);
        if (modeTime > 3) {
          emoji.hand = hands.length ? nearest(emoji, hands) : null;
          if (!emoji.hand) {
            const place = spot(emoji, 0.3, 0.5);
            emoji.leaf = bring(emoji, "🍃", place.x, place.y, shortSide * 0.09);
          }
          emoji.onHand = !!emoji.hand;
          does(emoji, "fly");
        }
        break;
      case "fly": // wings open, a little buzz
        hand = emoji.hand;
        emoji.scaleX = 1 + 0.2 * Math.sin(t * 40);
        emoji.lift = shortSide * 0.04 * Math.min(1, modeTime / 0.3);
        if (hand) {
          emoji.to = { x: hand.x - hand.radius * 0.2, y: hand.y - hand.radius * 0.4 };
        } else if (there(emoji.leaf)) {
          emoji.to = { x: emoji.leaf.x, y: emoji.leaf.y - emoji.size * 0.2 };
        } else {
          emoji.to = emoji.to || spot(emoji, 0.3, 0.5);
        }
        if (counts(emoji, 0)) {
          say(emoji, "flutter", 0.4);
        }
        if (go(emoji, emoji.to.x, emoji.to.y, 0.4, dt)) {
          sparkle(emoji.x, emoji.y, "#ff6b6b", 6);
          does(emoji, hand ? "sit" : "crawl");
        }
        break;
      case "sit": // on the hand, very still
        hand = hands.length ? nearest(emoji, hands) : null;
        if (!hand || modeTime > 4) {
          emoji.onHand = false;
          does(emoji, "crawl");
          break;
        }
        emoji.x += (hand.x - hand.radius * 0.2 - emoji.x) * Math.min(1, dt * 5);
        emoji.y += (hand.y - hand.radius * 0.4 - emoji.y) * Math.min(1, dt * 5);
        if (counts(emoji, Math.floor(modeTime / 1.5))) {
          sound("glass", 8, 0.25 * emoji.loud, panAt(emoji.x), 0, true);
        }
        break;
    }
  },
});

// ---- Cricket: chirps, and the other crickets answer, then springs away ----
addVoice("cricket", 0.5, (output, frequency, t) => {
  for (let k = 0; k < 6; k++) {
    tone(output, "square", near(frequency, 3200), t + k * 0.045, 0.002, 0.08, 0.012);
  }
});
// Modes: hello, chirp, spring.
// Moves on: hello/chirp → spring (after 1.4 s); spring → chirp.
act("cricket", "🦗", {
  voice: "cricket",
  start(emoji) {
    emoji.size *= 0.65;
  },
  step(emoji, modeTime, dt, t) {
    switch (emoji.mode) {
      case "hello":
      case "chirp":
        emoji.scaleX = 1 + 0.05 * Math.sin(modeTime * 50) * (modeTime < 0.4 ? 1 : 0);
        if (counts(emoji, 0)) {
          say(emoji, "cricket", 0.6);
          others(emoji, "cricket").forEach((other, index) => {
            say(other, "cricket", 0.45, 0.5 * (index + 1));
            other.pokeAt = t + 0.5 * (index + 1);
          });
        }
        if (modeTime > 1.4) {
          emoji.to = spot(emoji, 0.15, 0.35);
          does(emoji, "spring");
        }
        break;
      case "spring":
        emoji.scaleY = 1.1;
        if (!leap(emoji, emoji.to.x, emoji.to.y, modeTime, 0.45, 0.2)) {
          break;
        }
        say(emoji, "hop", 0.3);
        does(emoji, "chirp");
        break;
    }
  },
});
