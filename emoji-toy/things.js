// emoji-toy: Things that act like themselves: vehicles, weather, plants, food, toys, letters and more.
//
// Contents, in order: Road vehicles; Trains; Boats; Things that fly; Weather; Plants; Food; Cooking;
// Faces; Hearts; Instruments; Balls; Toys; Night sky; Tools; Lights; Parties; Water; Dress-up; Clocks;
// Letters, numbers, shapes and flags.
"use strict";

// ==================================================================
//  THINGS THAT ACT LIKE THEMSELVES
//  Vehicles, weather, plants, food, toys and more, the same way as the
//  animals and people. They move, turn, grow, shrink, wobble, swap for
//  another emoji or make effects around themselves, but they're never
//  drawn differently.
// ==================================================================
addVoice("choo", 0.8, (output, frequency, t) => {
  [0, 0.3].forEach((delay) => {
    hiss(output, t + delay, 0.08, 0.5, "bandpass", 900);
    tone(output, "triangle", near(frequency, 500), t + delay, 0.01, 0.3, 0.1);
  });
});
addVoice("horn", 0.9, (output, frequency, t) => {
  const filter = through(output, "lowpass", 700);
  tone(filter, "sawtooth", 110, t, 0.05, 0.7, 0.25);
  tone(filter, "sawtooth", 138, t, 0.05, 0.5, 0.25);
});
function roadMark(emoji) {
  // the track, laid just ahead as 🛤️
  dot(
    emoji.x + emoji.direction * emoji.size * 0.5,
    emoji.y + emoji.size * 0.45,
    0,
    0,
    2.5,
    shortSide * 0.018,
    BIT.track
  );
}
// A little puff of 💨 left behind something on wheels, going the way of emoji.direction.
function dustBehind(emoji) {
  dot(
    emoji.x - emoji.direction * emoji.size * 0.45,
    emoji.y + emoji.size * 0.38,
    -emoji.direction * shortSide * 0.08,
    -shortSide * 0.04,
    0.7,
    shortSide * 0.011,
    BIT.dust
  );
}
function turnBack(emoji) {
  emoji.direction = -emoji.direction;
  emoji.face = emoji.direction;
}
// Modes: hello, drive, stop.
// Moves on: hello/drive → stop; stop → drive (after 1.6 s).
// Its own fields: lights, lit, light.
act("road", "🚗 🚕 🚙 🚌 🚎 🚐 🚑 🚒 🚓 🚚 🚛 🚜 🛻 🏎! 🏍! 🛵 🛺 🚲 🛴 🛹 🛼 🚘 🚖 🚍 🚔", {
  voice: "toot",
  front: "🚘🚖🚍🚔",
  start(emoji) {
    const glyph = ALL[emoji.index].glyph;
    emoji.direction = emoji.x < W / 2 ? 1 : -1;
    emoji.face = emoji.direction;
    if (/🏎|🏍/.test(glyph)) {
      emoji.fast = 1.6;
    } else if (/🚜/.test(glyph)) {
      emoji.fast = 0.5;
    } else {
      emoji.fast = 1;
    }
    emoji.lights = /🚑|🚒|🚓|🚔/.test(glyph);
  },
  step(emoji, modeTime, dt, t) {
    let light = emoji.light;
    if (emoji.lights && Math.random() < 0.3) {
      sparkle(
        emoji.x + rand(-0.2, 0.2) * emoji.size,
        emoji.y - emoji.size * 0.4,
        Math.floor(t * 4) % 2 ? "#ff5a5a" : "#5aa8ff",
        1
      );
    }
    if (emoji.head) {
      // coming straight at us, then back again
      const cycle = (modeTime % 4) / 4;
      emoji.scaleY = 0.6 + 0.6 * Math.sin(cycle * Math.PI);
      emoji.scaleX = emoji.scaleY;
      emoji.lift = -Math.sin(cycle * Math.PI) * shortSide * 0.06;
      if (counts(emoji, Math.floor(modeTime / 4))) {
        say(emoji, "toot", 0.5);
        sparkle(emoji.x - emoji.size * 0.2, emoji.y, "#fff6b0", 3);
        sparkle(emoji.x + emoji.size * 0.2, emoji.y, "#fff6b0", 3);
      }
      return;
    }
    switch (emoji.mode) {
      case "hello":
      case "drive":
        emoji.face = emoji.direction;
        emoji.lift = Math.abs(Math.sin(modeTime * 14)) * emoji.size * 0.012;
        emoji.x += emoji.direction * shortSide * 0.28 * emoji.fast * dt;
        if (counts(emoji, Math.floor(modeTime / 0.12)) && emoji.count % 2) {
          dustBehind(emoji);
        }
        if (!emoji.lit && modeTime > 0.8) {
          // a traffic light up ahead
          emoji.lit = true;
          light = bring(
            emoji,
            "🚦",
            insideX(emoji.x + emoji.direction * shortSide * 0.35, shortSide * 0.08),
            emoji.y - emoji.size * 0.25,
            shortSide * 0.09
          );
          emoji.light = light;
        }
        if (there(light) && !light.passed && (light.x - emoji.x) * emoji.direction < emoji.size * 0.5) {
          light.passed = true;
          does(emoji, "stop");
          break;
        }
        if (atEdge(emoji, emoji.direction)) {
          turnBack(emoji);
          emoji.lit = false;
          if (there(light)) {
            light.left = 0;
          }
          say(emoji, "toot", 0.5);
        }
        break;
      case "stop": // red, red, ... green, go!
        if (there(light)) {
          const sparkleY = light.y - light.size * (modeTime < 1.3 ? 0.25 : -0.25);
          sparkle(light.x, sparkleY, modeTime < 1.3 ? "#ff5a5a" : "#5aff7a", 1);
        }
        if (modeTime > 1.3 && once(emoji, "go")) {
          say(emoji, "toot", 0.6);
          poke(emoji);
        }
        if (modeTime > 1.6) {
          does(emoji, "drive");
        }
        break;
    }
  },
});
// Its own fields: chuff.
act("rail", "🚂 🚃 🚄 🚅 🚆 🚇 🚈 🚊 🚝 🚞 🚋", {
  voice: "choo",
  start(emoji) {
    emoji.direction = emoji.x < W / 2 ? 1 : -1;
    emoji.face = emoji.direction;
    emoji.cars = [];
    for (let k = 0; k < 2; k++) {
      let bringGlyph;
      if (ALL[emoji.index].glyph === "🚂") {
        bringGlyph = "🚃";
      } else {
        bringGlyph = ALL[emoji.index].glyph;
      }
      const dropX = emoji.x - emoji.direction * (k + 1) * emoji.size * 0.6;
      const thing = bring(emoji, bringGlyph, dropX, emoji.y + emoji.size * 0.15, emoji.size * 0.55);
      if (!thing) {
        break;
      }
      thing.toss = null;
      thing.x = emoji.x - emoji.direction * (k + 1) * emoji.size * 0.6;
      thing.y = emoji.y + emoji.size * 0.15;
      thing.also = function (self, t, dt) {
        // the carriages follow along the track
        const position = emoji.cars.indexOf(self);
        const lead = aheadIn(emoji.cars, position, null);
        let targetX;
        if (lead) {
          targetX = lead.x - emoji.direction * self.size * 1.05;
        } else {
          targetX = emoji.x - emoji.direction * (emoji.size * 0.5 + self.size * 0.5);
        }
        const targetY = emoji.y + emoji.size * 0.15;
        self.x += (targetX - self.x) * Math.min(1, dt * 8);
        self.y += (targetY - self.y) * Math.min(1, dt * 8);
        self.scaleX = emoji.direction > 0 ? -1 : 1;
        self.lift = Math.abs(Math.sin(t * 14 + position)) * self.size * 0.02;
      };
      emoji.cars.push(thing);
    }
  },
  step(emoji, modeTime, dt) {
    emoji.face = emoji.direction;
    emoji.lift = Math.abs(Math.sin(modeTime * 14)) * emoji.size * 0.01;
    emoji.x += emoji.direction * shortSide * 0.22 * dt;
    if (counts(emoji, Math.floor(modeTime / 0.25))) {
      roadMark(emoji);
    }
    if (Math.floor(modeTime / 1.6) !== emoji.chuff) {
      emoji.chuff = Math.floor(modeTime / 1.6);
      say(emoji, "choo", 0.5);
      if (ALL[emoji.index].glyph === "🚂") {
        puff(emoji, "💨", 1);
      }
    }
    if (atEdge(emoji, emoji.direction)) {
      turnBack(emoji);
    }
  },
});
act("boat", "⛵ 🛶 🚤 🛳! ⛴! 🛥! 🚢", {
  voice: "horn",
  start(emoji) {
    emoji.direction = emoji.x < W / 2 ? 1 : -1;
    if (/🚤|🛥/.test(ALL[emoji.index].glyph)) {
      emoji.fast = 1.6;
    } else if (/⛵|🛶/.test(ALL[emoji.index].glyph)) {
      emoji.fast = 1;
    } else {
      emoji.fast = 0.6;
    }
  },
  step(emoji, modeTime, dt, t) {
    emoji.face = emoji.direction;
    emoji.lift = Math.sin(t * 2 + emoji.born) * shortSide * 0.015; // bobbing on the waves
    emoji.rotation = 0.06 * Math.sin(t * 2 + emoji.born);
    emoji.x += emoji.direction * shortSide * 0.15 * emoji.fast * dt;
    if (Math.random() < 0.3 * emoji.fast) {
      dot(
        emoji.x - emoji.direction * emoji.size * 0.4,
        emoji.y + emoji.size * 0.4,
        -emoji.direction * shortSide * 0.05,
        rand(-0.02, 0.02) * shortSide,
        1,
        shortSide * 0.012,
        BIT.wave
      );
    }
    if (counts(emoji, Math.floor(modeTime / 3.5))) {
      say(emoji, emoji.fast > 1.2 ? "toot" : "horn", 0.4);
    }
    if (atEdge(emoji, emoji.direction)) {
      turnBack(emoji);
    }
  },
});

// ---- Things that fly: take off, loop, hover or drift, with a trail behind ----
addVoice("whirr", 0.8, (output, frequency, t) => {
  for (let k = 0; k < 10; k++) {
    hiss(output, t + k * 0.07, 0.02, 0.35, "lowpass", 600);
  }
});
// Kinds: plane, rocket, copter, balloon, chute, default.
// Its own fields: diagonal.
// Now and then a little ☁️ goes by something rising (up 1) or falling (up -1), the other way.
function cloudBy(emoji, dt, up) {
  if (Math.random() < dt * 1.2) {
    dot(
      emoji.x + rand(-0.6, 0.6) * emoji.size,
      emoji.y - up * emoji.size * 0.3,
      0,
      up * shortSide * 0.12,
      1.4,
      shortSide * 0.016,
      BIT.cloud
    );
  }
}
act("flyer", "✈! 🛩! 🛫 🛬 🚁 🚀 🛸 🛰! 🎈 🪂", {
  voice: "whoosh",
  start(emoji) {
    const glyph = plain(ALL[emoji.index].glyph);
    if (/✈|🛩|🛫|🛬/.test(glyph)) {
      emoji.kind = "plane";
    } else if (glyph === "🚀") {
      emoji.kind = "rocket";
    } else if (glyph === "🚁") {
      emoji.kind = "copter";
    } else if (glyph === "🎈") {
      emoji.kind = "balloon";
    } else if (glyph === "🪂") {
      emoji.kind = "chute";
    } else {
      emoji.kind = "hover";
    }
    emoji.diagonal = /✈|🛫|🚀/.test(glyph); // these emoji point up and to the right
    emoji.direction = emoji.x < W / 2 ? 1 : -1;
    // turned by hand below
    if (emoji.kind === "plane" || emoji.kind === "rocket") {
      emoji.head = true;
    }
  },
  step(emoji, modeTime, dt, t) {
    let cycleTime;
    let angle;
    switch (emoji.kind) {
      case "plane": // across, a loop the loop, and across
        cycleTime = modeTime % 6;
        if (cycleTime < 2 || cycleTime > 4.5) {
          emoji.x += emoji.direction * shortSide * 0.35 * dt;
          emoji.rotation = emoji.direction * (emoji.diagonal ? Math.PI / 4 : 0);
          emoji.center = null;
        } else {
          if (!emoji.center) {
            emoji.center = { x: emoji.x, y: emoji.y - shortSide * 0.15 };
          }
          angle = ((cycleTime - 2) / 2.5) * TAU;
          emoji.x = emoji.center.x + Math.sin(angle) * shortSide * 0.15 * emoji.direction;
          emoji.y = emoji.center.y + Math.cos(angle) * shortSide * 0.15;
          emoji.rotation = emoji.direction * ((emoji.diagonal ? Math.PI / 4 : 0) - angle);
        }
        emoji.scaleX = emoji.direction > 0 ? 1 : -1;
        if (Math.random() < 0.5) {
          dot(emoji.x - emoji.direction * emoji.size * 0.3, emoji.y, 0, 0, 1.2, shortSide * 0.012, BIT.cloud);
        }
        if (counts(emoji, Math.floor(modeTime / 2.5))) {
          say(emoji, "whoosh", 0.4);
        }
        if (atEdge(emoji, emoji.direction)) {
          emoji.direction = -emoji.direction;
        }
        break;
      case "rocket": // up and up, then a slow drift back down
        emoji.rotation = emoji.diagonal ? -Math.PI / 4 : 0;
        cycleTime = modeTime % 5;
        if (cycleTime < 2.5) {
          emoji.y -= shortSide * (0.1 + cycleTime * 0.3) * dt;
          if (Math.random() < 0.7) {
            dot(
              emoji.x,
              emoji.y + emoji.size * 0.45,
              rand(-0.05, 0.05) * shortSide,
              shortSide * 0.2,
              0.6,
              shortSide * rand(0.008, 0.016),
              pick([BIT.fire, BIT.fire, BIT.cloud])
            );
          }
        } else {
          emoji.y += shortSide * 0.15 * dt;
          emoji.dx = Math.sin(modeTime * 2) * shortSide * 0.03;
        }
        if (counts(emoji, Math.floor(modeTime / 5))) {
          say(emoji, "whoosh", 0.6);
        }
        if (emoji.y < emoji.size * 0.5 && cycleTime < 2.5 && once(emoji, `star${Math.floor(modeTime / 5)}`)) {
          sparkle(emoji.x, emoji.y, "#fff6b0", 12);
        }
        break;
      case "copter": {
        // hovering, nose down a little as it moves
        emoji.lift = Math.sin(t * 3) * shortSide * 0.015;
        let tilt = 0;
        if (emoji.to) {
          tilt = emoji.to.x > emoji.x ? 0.1 : -0.1;
        }
        emoji.rotation = 0.06 * Math.sin(t * 7) + tilt;
        wander(emoji, dt, 0.15, 0.2, 0.4);
        if (counts(emoji, Math.floor(modeTime / 1.4))) {
          say(emoji, "whirr", 0.4);
        }
        break;
      }
      case "balloon": // floats up, swaying on its string, and pops into confetti at the top
        emoji.y -= shortSide * 0.07 * dt;
        cloudBy(emoji, dt, 1);
        emoji.dx = Math.sin(t * 1.5 + emoji.born) * shortSide * 0.04;
        emoji.rotation = 0.1 * Math.sin(t * 1.5 + emoji.born);
        if (emoji.y < emoji.size * 0.6 && once(emoji, "pop")) {
          say(emoji, "pop", 0.6);
          confetti(emoji.x, emoji.y, 20);
          emoji.y = H * 0.85;
        }
        break;
      case "chute": // drifting gently down, swinging side to side
        emoji.y += shortSide * 0.06 * dt;
        cloudBy(emoji, dt, -1);
        emoji.rotation = 0.25 * Math.sin(t * 1.4);
        emoji.dx = Math.sin(t * 1.4) * shortSide * 0.05;
        if (emoji.y > H - emoji.size * 0.6) {
          emoji.y = emoji.size * 0.6;
          say(emoji, "boing", 0.4);
        }
        break;
      default: // hovers and beams down a twinkle
        emoji.lift = Math.sin(t * 2) * shortSide * 0.02;
        wander(emoji, dt, 0.1, 0.2, 0.4);
        if (Math.random() < 0.3) {
          dot(
            emoji.x + rand(-0.15, 0.15) * emoji.size,
            emoji.y + emoji.size * 0.4,
            0,
            shortSide * 0.2,
            0.6,
            shortSide * 0.008,
            "#c8f0ff"
          );
        }
        if (counts(emoji, Math.floor(modeTime / 2))) {
          say(emoji, "glass", 0.3);
        }
        break;
    }
  },
});
function confetti(x, y, count) {
  // a burst of little colored bits
  count = Math.ceil(count / 2);
  for (let k = 0; k < count; k++) {
    const angle = rand(0, TAU);
    const speed = shortSide * rand(0.2, 0.7);
    dot(
      x,
      y,
      Math.cos(angle) * speed,
      Math.sin(angle) * speed,
      rand(0.8, 1.4),
      shortSide * rand(0.008, 0.014),
      pick(RAINBOW)
    );
  }
}

// ---- Weather: the sky changes color; rain falls and opens umbrellas; snow drifts down ----
addVoice("rain", 1.2, (output, frequency, t) => {
  for (let k = 0; k < 20; k++) {
    hiss(output, t + k * 0.05 + Math.random() * 0.03, 0.01, 0.25, "highpass", 3000 + Math.random() * 2000);
  }
});
addVoice("whoo", 1, (output, frequency, t) => {
  hiss(output, t, 0.4, 0.3, "bandpass", 500);
  hiss(output, t + 0.3, 0.3, 0.2, "bandpass", 700);
});
function stepRain(drop, t, dt) {
  // a raindrop or a snowflake; umbrellas below open up
  drop.y += drop.vy * dt;
  drop.x += drop.vx * dt + (drop.snow ? Math.sin(t * 2 + drop.born * 5) * shortSide * 0.04 * dt : 0);
  if (drop.snow) {
    drop.rotation += dt;
  }
  bigs.forEach((other) => {
    if (other.end || Math.abs(other.x - drop.x) > other.size * 0.4 || Math.abs(other.y - drop.y) > other.size * 0.4) {
      return;
    }
    if (plain(ALL[other.index].glyph) === "🌂") {
      const i = emojiIndex("☂️");
      if (i >= 0) {
        other.index = i;
        poke(other);
        sound("boing", 6, 0.4, panAt(other.x), 0, true);
      }
    }
    if (!drop.snow) {
      other.wetAt = other.wetAt > t - 2 ? other.wetAt : t;
    }
  });
  return drop.y < H + drop.size && t - drop.born < drop.life;
}
function drops(emoji, glyph, count, snow) {
  const i = emojiIndex(glyph);
  if (i < 0) {
    return;
  }
  for (let k = 0; k < count; k++) {
    const small = popSmall(
      emoji.x + rand(-0.4, 0.4) * emoji.size,
      emoji.y + emoji.size * 0.3,
      i,
      snow ? 0 : shortSide * 0.02,
      shortSide * (snow ? 0.15 : 0.6),
      4,
      shortSide * (snow ? 0.05 : 0.03)
    );
    small.step = stepRain;
    small.snow = snow;
    small.rotation = 0;
    small.owner = emoji;
  }
}
// Kinds: sun, rain, snow, cloud, wind, spin, rainbow, umbrella, warm.
// Its own fields: tint, directionX.
act("weather", "☀! 🌞 🌝 ☁! ⛅ ⛈! 🌤! 🌥! 🌦! 🌧! 🌨! 🌩! 🌫! 🌬! 🌀 🌈 ❄! ☃! ⛄ 🌂 ☂! ☔ ⛱! 🌡!", {
  voice: "glass",
  start(emoji) {
    const glyph = plain(ALL[emoji.index].glyph);
    if (/☀|🌞|🌝|🌤/.test(glyph)) {
      emoji.kind = "sun";
    } else if (/⛈|🌦|🌧|🌩|☔/.test(glyph)) {
      emoji.kind = "rain";
    } else if (/🌨|❄|☃|⛄/.test(glyph)) {
      emoji.kind = "snow";
    } else if (glyph === "🌬") {
      emoji.kind = "wind";
    } else if (glyph === "🌀") {
      emoji.kind = "spin";
    } else if (glyph === "🌈") {
      emoji.kind = "rainbow";
    } else if (/🌂|☂|⛱/.test(glyph)) {
      emoji.kind = "umbrella";
    } else if (glyph === "🌡") {
      emoji.kind = "warm";
    } else {
      emoji.kind = "cloud";
    }
    const tint = {
      sun: [96, 74, 20],
      rain: [36, 50, 76],
      snow: [70, 90, 110],
      rainbow: [70, 40, 90],
      cloud: [50, 62, 84],
      wind: [40, 70, 80],
      spin: [30, 50, 90],
      warm: [100, 50, 30],
    }[emoji.kind];
    emoji.tint = tint;
    emoji.directionX = emoji.x < W / 2 ? 1 : -1;
  },
  step(emoji, modeTime, dt, t) {
    let angle;
    // the whole sky changes
    if (emoji.tint && once(emoji, "tint")) {
      backgroundTarget = emoji.tint;
    }
    switch (emoji.kind) {
      case "sun": // warm rays all round
        emoji.rotation = 0.1 * Math.sin(t);
        emoji.scaleY = 1 + 0.04 * Math.sin(t * 2);
        emoji.scaleX = emoji.scaleY;
        if (Math.random() < 0.4) {
          angle = rand(0, TAU);
          dot(
            emoji.x + Math.cos(angle) * emoji.size * 0.5,
            emoji.y + Math.sin(angle) * emoji.size * 0.5,
            Math.cos(angle) * shortSide * 0.15,
            Math.sin(angle) * shortSide * 0.15,
            0.7,
            shortSide * 0.01,
            "#ffe07a"
          );
        }
        emoji.y -= shortSide * 0.01 * dt;
        break;
      case "rain":
      case "snow": {
        // drifting along, raining or snowing
        emoji.x += Math.sin(t * 0.5 + emoji.born) * shortSide * 0.05 * dt;
        const step = Math.floor(modeTime / (emoji.kind === "rain" ? 0.12 : 0.35));
        if (counts(emoji, step)) {
          drops(emoji, emoji.kind === "rain" ? "💧" : "❄️", 1, emoji.kind === "snow");
        }
        if (emoji.kind === "rain" && counts(emoji, 0)) {
          say(emoji, "rain", 0.4);
        }
        if (/☃|⛄/.test(plain(ALL[emoji.index].glyph))) {
          emoji.rotation = 0.08 * Math.sin(t * 2);
          emoji.y = Math.max(emoji.y, H * 0.5);
        }
        break;
      }
      case "cloud": // floating slowly by
        emoji.x += emoji.directionX * shortSide * 0.05 * dt;
        emoji.lift = Math.sin(t * 0.8 + emoji.born) * shortSide * 0.015;
        if (atEdge(emoji, emoji.directionX)) {
          emoji.directionX = -emoji.directionX;
        }
        break;
      case "wind": // whoosh: everything leans and slides along
        emoji.dx = Math.sin(t * 3) * shortSide * 0.02;
        if (counts(emoji, Math.floor(modeTime / 2))) {
          say(emoji, "whoo", 0.5);
        }
        others(emoji).forEach((other) => {
          other.x += Math.sin(t * 0.7) * shortSide * 0.08 * dt;
        });
        smalls.forEach((small) => {
          if (!small.step && !small.show) {
            small.x += shortSide * 0.15 * dt * Math.sin(t * 0.7);
          }
        });
        if (Math.random() < 0.3) {
          dot(
            emoji.x + emoji.size * 0.4,
            emoji.y + rand(-0.2, 0.2) * emoji.size,
            shortSide * 0.4,
            0,
            0.8,
            shortSide * 0.006,
            "#e0f0ff"
          );
        }
        break;
      case "spin":
        emoji.rotation += dt * 4;
        others(emoji).forEach((other) => {
          if (Math.hypot(other.x - emoji.x, other.y - emoji.y) < shortSide * 0.4) {
            other.rotation = (other.rotation || 0) + 0.15 * Math.sin(t * 6);
          }
        });
        break;
      case "rainbow": // an arc of colors that shimmers
        if (counts(emoji, Math.floor(modeTime / 0.3))) {
          RAINBOW.forEach((color, index) => {
            const arcAngle = Math.PI + rand(0, Math.PI);
            dot(
              emoji.x + Math.cos(arcAngle) * (emoji.size * 0.7 - index * shortSide * 0.012),
              emoji.y + emoji.size * 0.2 + Math.sin(arcAngle) * (emoji.size * 0.7 - index * shortSide * 0.012),
              0,
              0,
              1.2,
              shortSide * 0.01,
              color
            );
          });
        }
        if (counts(emoji, 0)) {
          say(emoji, "shimmer", 0.4);
        }
        break;
      case "umbrella": // twirls; rain from any cloud opens it
        emoji.rotation = 0.15 * Math.sin(t * 2);
        if (counts(emoji, Math.floor(modeTime / 2.5))) {
          sparkle(emoji.x, emoji.y - emoji.size * 0.4, BIT.drop, 4);
        }
        break;
      case "warm":
        emoji.rotation = 0.1 * Math.sin(t * 3);
        if (Math.random() < 0.2) {
          sparkle(emoji.x, emoji.y - emoji.size * 0.4, "#ff9a5a", 1);
        }
        break;
    }
  },
});

// ---- Plants: grow up from the ground, sway, and drop their leaves or petals ----
function stepPetal(petal, t, dt) {
  // flutters down, side to side
  swayDown(petal, t, dt, 0.1, 3, 7, 0.08, 1.5);
  return t - petal.born < petal.life && petal.y < H + petal.size;
}
// Modes: hello, sway.
// Moves on: hello → sway (after 1.5 s).
// Its own fields: drop, wilted, nest.
act("plant", "🌱 🪴 🌲 🌳 🌴 🌵 🌾 🌿 ☘! 🍀 🍁 🍂 🍃 🪹 🪺 🍄 🪾 💐 🌸 💮 🪷 🏵! 🌹 🥀 🌺 🌻 🌼 🌷 🪻", {
  voice: "kalimba",
  front: true,
  start(emoji) {
    const glyph = plain(ALL[emoji.index].glyph);
    if (/🌳|🪾|🍁|🍂/.test(glyph)) {
      emoji.drop = "🍂";
    } else if (/🌲|🌴|🌿|🍃|☘|🍀|🌱|🪴|🌾|🌵/.test(glyph)) {
      emoji.drop = "🍃";
    } else if (/🍄/.test(glyph)) {
      emoji.drop = null;
    } else {
      emoji.drop = "🌸";
    }
    if (/🌹|🥀/.test(glyph)) {
      emoji.drop = "🌹";
    }
    emoji.wilted = glyph === "🥀";
    emoji.nest = glyph === "🪹";
    emoji.y = Math.max(emoji.y, H * 0.45);
  },
  step(emoji, modeTime, dt, t) {
    const progress = clamp(modeTime / 1.5, 0, 1);
    switch (emoji.mode) {
      case "hello": // up out of the ground
        emoji.scaleY = 0.2 + 0.8 * progress;
        emoji.scaleX = 0.6 + 0.4 * progress;
        if (counts(emoji, Math.floor(modeTime / 0.3)) && modeTime < 1.5) {
          sound("kalimba", 2 + emoji.count, 0.3 * emoji.loud, panAt(emoji.x), 0, true);
        }
        if (modeTime > 1.5) {
          sparkle(emoji.x, emoji.y - emoji.size * 0.4, "#9be86b", 10);
          does(emoji, "sway");
        }
        break;
      case "sway": // in the breeze, letting go of a leaf now and then
        emoji.rotation = 0.08 * Math.sin(t * 1.6 + emoji.born);
        if (modeTime > 1 && emoji.wilted && once(emoji, "revive")) {
          // a wilted rose perks right up
          const i = placeOf["🌹"];
          if (i !== undefined && drawable(i)) {
            emoji.index = i;
            emoji.wilted = false;
            poke(emoji);
            sparkle(emoji.x, emoji.y, "#ff8ab0", 12);
            sound("glass", 8, 0.4 * emoji.loud, panAt(emoji.x), 0, true);
          }
        }
        if (modeTime > 1.5 && emoji.nest && once(emoji, "eggs")) {
          // eggs appear in the empty nest, and a chick hops out
          const eggsIndex = placeOf["🪺"];
          if (eggsIndex !== undefined && drawable(eggsIndex)) {
            emoji.index = eggsIndex;
            poke(emoji);
          }
        }
        if (modeTime > 3 && placeOf["🪺"] === emoji.index && once(emoji, "chick")) {
          const thing = bring(emoji, "🐣", emoji.x, emoji.y - emoji.size * 0.2, shortSide * 0.07);
          if (thing) {
            const place = spot(emoji, 0.15, 0.25);
            toss(thing, place.x, place.y, 0.6, 0.15);
          }
          say(emoji, "peep", 0.5);
        }
        if (emoji.drop && counts(emoji, Math.floor(modeTime / 1.2))) {
          const index = emojiIndex(emoji.drop === "🌹" ? "🌸" : emoji.drop);
          if (index >= 0) {
            const small = popSmall(
              emoji.x + rand(-0.3, 0.3) * emoji.size,
              emoji.y - emoji.size * 0.2,
              index,
              0,
              0,
              5,
              shortSide * 0.04
            );
            small.step = stepPetal;
            small.rotation = rand(0, TAU);
          }
        }
        // a mushroom gives a little bounce
        if (!emoji.drop && counts(emoji, Math.floor(modeTime / 1.5))) {
          emoji.lift = 0;
          poke(emoji);
          say(emoji, "boing", 0.3);
        }
        break;
    }
  },
});

// ---- Food: a little animal comes along to share it, and it shrinks bite by bite ----
addVoice("slurp", 0.5, (output, frequency, t) => {
  const pitch = near(frequency, 500);
  cry(output, "sine", t, 0.35, 0.4, [pitch * 0.7, pitch * 1.3]);
  hiss(output, t, 0.1, 0.15, "bandpass", 1200);
});
const DRINKS = /🍼|🥛|☕|🫖|🍵|🫗|🥤|🧋|🧃|🧉/;
// Modes: hello, eat, gone.
// Moves on: hello → eat (after 0.8 s); eat → gone.
// It gets smaller through left, which drawBig() draws, so a child's bites (see takeBite()) count too.
// Its own fields: drink, guest.
act(
  "food",
  "🍇 🍈 🍉 🍊 🍋 🍋~🟩 🍌 🍍 🥭 🍎 🍏 🍐 🍒 🍓 🫐 🥝 🍅 🫒 🥥 🥑 🥔 🥕 🌽 🌶! 🫑 " +
    "🥒 🫝 🥬 🥦 🧄 🧅 🥜 🫘 🌰 🫚 🫛 🍄~🟫 🫜 🧀 🍖 🍗 🥩 🥓 🍔 🍟 🌭 🥪 🌮 🌯 🫔 " +
    "🥙 🧆 🥗 🥣 🧂 🥫 🍱 🍘 🍙 🍚 🍛 🍜 🍝 🍠 🍢 🍣 🍤 🍥 🥮 🍡 🥟 🥠 🥡 🍦 🍧 🍨 " +
    "🍩 🍪 🎂 🍰 🧁 🥧 🍫 🍬 🍭 🍮 🍯 🍼 🥛 ☕ 🫖 🍵 🫗 🥤 🧋 🧃 🧉 🧊",
  {
    voice: "pluck",
    front: true,
    start(emoji) {
      emoji.drink = DRINKS.test(plain(ALL[emoji.index].glyph));
      emoji.left = 1;
    },
    step(emoji, modeTime, dt, t) {
      let guest = emoji.guest;
      let place;
      switch (emoji.mode) {
        case "hello": // a bounce, and someone hungry is on the way
          emoji.lift = Math.abs(Math.sin(modeTime * 8)) * emoji.size * 0.08 * Math.max(0, 1 - modeTime);
          if (modeTime > 0.8) {
            place = spot(emoji, 0.35, 0.5);
            guest = bring(
              emoji,
              pick(["🐭", "🐰", "🐿️", "🐦", "🐻", "🐹"]), // not a dog or a cat: some food is bad for them
              place.x,
              place.y,
              shortSide * 0.08
            );
            emoji.guest = guest;
            if (guest) {
              guest.x = place.x;
              guest.y = place.y;
              const landX = emoji.x + sideOf(place, emoji) * emoji.size * 0.4;
              toss(guest, landX, emoji.y + emoji.size * 0.2, 1, 0.12);
            }
            does(emoji, "eat");
          }
          break;
        case "eat": // nibble, nibble, and it gets smaller
          if (there(guest) && guest.toss) {
            break;
          }
          if (modeTime > 1 && counts(emoji, Math.floor(modeTime / 0.5))) {
            emoji.left -= 0.12;
            poke(emoji);
            if (there(guest)) {
              guest.rotation = 0.2 * (emoji.count % 2 ? 1 : -1);
            }
            say(emoji, emoji.drink ? "slurp" : "crunch", 0.45);
            sparkle(emoji.x, emoji.y, "#fff4d0", 3);
          }
          if (emoji.left < 0.3) {
            if (there(guest)) {
              puff(guest, pick(["😋", "💕"]), 1);
              poke(guest);
            }
            sound("glass", 8, 0.4 * emoji.loud, panAt(emoji.x), 0, true);
            does(emoji, "gone");
          }
          break;
        case "gone": // all done
          emoji.left = Math.max(0.05, emoji.left - dt * 0.4);
          // off it goes
          if (modeTime > 1) {
            emoji.life = Math.min(emoji.life, t - emoji.born);
          }
          break;
      }
    },
  }
);

// ---- Cooking: an egg into the pan, a bubbling pot, toast that pops up, popcorn ----
// Kinds: egg, fry, pot, toast, flip, pop.
// Its own fields: gap.
act("cooking", "🥚 🍳 🥘 🍲 🫕 🍞 🥐 🥖 🫓 🥨 🥯 🥞 🧇 🍕 🍿 🧈", {
  voice: "sizzle",
  front: true,
  start(emoji) {
    const glyph = plain(ALL[emoji.index].glyph);
    if (glyph === "🥚") {
      emoji.kind = "egg";
    } else if (/🍳/.test(glyph)) {
      emoji.kind = "fry";
    } else if (/🥘|🍲|🫕/.test(glyph)) {
      emoji.kind = "pot";
    } else if (glyph === "🍿") {
      emoji.kind = "pop";
    } else if (/🍕|🥞|🧇/.test(glyph)) {
      emoji.kind = "flip";
    } else {
      emoji.kind = "toast";
    }
  },
  step(emoji, modeTime, dt, t) {
    let cycleTime;
    switch (emoji.kind) {
      case "egg": // a wobble, a hop into a pan, and it's a fried egg
        if (modeTime < 1) {
          emoji.rotation = 0.2 * Math.sin(modeTime * 25);
          break;
        }
        if (modeTime < 1.6) {
          emoji.lift = Math.sin(((modeTime - 1) / 0.6) * Math.PI) * emoji.size * 0.4;
          emoji.rotation = (modeTime - 1) * 8;
          break;
        }
        if (once(emoji, "fried")) {
          const i = placeOf["🍳"];
          if (i !== undefined && drawable(i)) {
            emoji.index = i;
          }
          poke(emoji);
          say(emoji, "sizzle", 0.6);
          emoji.kind = "fry";
        }
        break;
      case "fry": // sizzle, sizzle
        emoji.rotation = 0.04 * Math.sin(t * 9);
        if (Math.random() < 0.3) {
          dot(
            emoji.x + rand(-0.3, 0.3) * emoji.size,
            emoji.y - emoji.size * 0.2,
            rand(-0.1, 0.1) * shortSide,
            -shortSide * rand(0.1, 0.3),
            0.4,
            shortSide * 0.006,
            "#fff6d0"
          );
        }
        if (counts(emoji, Math.floor(modeTime / 1.4))) {
          say(emoji, "sizzle", 0.4);
        }
        break;
      case "pot": // bubbling away, steam rising, and done: yum
        emoji.rotation = 0.03 * Math.sin(t * 11);
        if (counts(emoji, Math.floor(modeTime / 0.5))) {
          puff(emoji, pick(["🫧", "💨"]), 1);
          if (emoji.count % 3 === 0) {
            say(emoji, "blub", 0.4);
          }
        }
        if (modeTime > 5 && once(emoji, "done")) {
          puff(emoji, "😋", 1);
          sound("bell", 7, 0.4 * emoji.loud, panAt(emoji.x), 0, true);
        }
        break;
      case "toast": // down in the toaster... ding! up it pops
        cycleTime = modeTime % 3;
        if (cycleTime < 2) {
          emoji.scaleY = 0.9;
          emoji.lift = -emoji.size * 0.05;
          emoji.rotation = 0.02 * Math.sin(t * 20);
        } else {
          emoji.lift = Math.sin((cycleTime - 2) * Math.PI) * emoji.size * 0.6;
          emoji.rotation = (cycleTime - 2) * 2;
        }
        if (counts(emoji, Math.floor((modeTime - 2) / 3) + 1) && modeTime > 2) {
          say(emoji, "ding", 0.5);
        }
        break;
      case "flip": // flipped high, with a spin
        cycleTime = modeTime % 2;
        emoji.lift = Math.sin(clamp(cycleTime / 0.9, 0, 1) * Math.PI) * emoji.size * 0.7;
        emoji.rotation = clamp(cycleTime / 0.9, 0, 1) * TAU;
        if (counts(emoji, Math.floor(modeTime / 2))) {
          say(emoji, "sizzle", 0.4);
        }
        break;
      case "pop": // pop! pop pop!
        emoji.lift = Math.abs(Math.sin(modeTime * 10)) * emoji.size * 0.03;
        if (!(t - emoji.popAt < emoji.gap)) {
          emoji.popAt = t;
          emoji.gap = rand(0.25, 0.5);
          const index = placeOf["🍿"];
          if (index !== undefined && drawable(index)) {
            const small = popSmall(
              emoji.x,
              emoji.y - emoji.size * 0.3,
              index,
              rand(-0.4, 0.4) * shortSide,
              -shortSide * rand(0.4, 0.8),
              1.2,
              shortSide * 0.035
            );
            small.drag = 1;
          }
          say(emoji, "pop", 0.4);
        }
        break;
    }
  },
});

// ---- A child takes a bite ----
// A tap on food that people eat, big or small, takes one bite, as munch() does: it gets smaller with a
// crunch (a slurp for a drink) and a few crumbs, until it's gone. An animal can still eat the rest.
const EDIBLE = new Set(
  ACTS.food.items.concat(ACTS.cooking.items).filter((i) => {
    return plain(ALL[i].glyph) !== "🧂";
  })
);
function biteVoice(thing) {
  return DRINKS.test(plain(ALL[thing.index].glyph)) ? "slurp" : "crunch";
}
function takeBite(thing) {
  const t = clock();
  thing.left = (thing.left ?? 1) - BITE_SIZE;
  sparkle(thing.x, thing.y, "#fff4d0", 3);
  if (thing.left >= 0.15) {
    return;
  }
  // all gone
  thing.left = 0;
  if (bigs.indexOf(thing) >= 0) {
    thing.left = 0.05;
    thing.life = Math.min(thing.life, t - thing.born);
  }
  puff(thing, "😋", 1);
}
// The small emoji at this spot that a tap plays with, food or a ball, if any, the one drawn last first.
// One that's already fading away doesn't count.
function smallAt(x, y) {
  for (let k = smalls.length - 1; k >= 0; k--) {
    const small = smalls[k];
    const reach = small.size * 0.5 * (small.left ?? 1);
    const playable = EDIBLE.has(small.index) || BALLS.has(small.index);
    const distance = Math.hypot(small.x - x, small.y - (small.lift || 0) - y); // from where it's drawn
    if (playable && !small.show && !small.leaveAt && small.left !== 0 && distance < reach) {
      return small;
    }
  }
  return null;
}

// ---- Faces: watch whatever's newest, laugh when bumped, and doze off when it's quiet ----
// Modes: hello, watch, laugh, doze.
// Moves on: hello/watch → laugh, doze; laugh → watch (after 1.4 s); doze → watch.
// A sleepy face (😴 😪 🥱) dozes off as soon as it has looked about, and wakes only when it's played with.
// Its own fields: cat, sleepyFace.
act(
  "face",
  "😀 😃 😄 😁 😆 😅 🤣 😂 🙂 🙃 🫠 🫫 😉 😊 😇 🥰 😍 🤩 😘 😗 ☺! 😚 😙 🥲 😋 😛 " +
    "😜 🤪 😝 🤑 🤗 🤭 🫢 🫣 🤫 🤔 🫡 🤐 🤨 😐 😑 😶 🫥 😶~🌫! 😏 😒 🙄 😬 😮~💨 🤥 " +
    "🫨 🙂~↔! 🙂~↕! 😌 😔 😪 🤤 😴 🫩 😷 🤒 🤕 🤧 🥵 🥶 🥴 😵 😵~💫 🤠 🥳 🥸 😎 🤓 " +
    "🧐 😕 🫤 😟 🙁 ☹! 😮 😯 😲 😳 🫪 🥺 🥹 😦 😧 😰 😥 😢 😭 😖 😣 😞 😓 😩 😫 🥱 " +
    "😤 💩 👾 🤖 😺 😸 😹 😻 😼 😽 🙀 😿 😾 🙈 🙉 🙊",
  {
    voice: "boing",
    front: true,
    start(emoji) {
      emoji.self = emoji.index;
      emoji.cat = /😺|😸|😹|😻|😼|😽|🙀|😿|😾/.test(ALL[emoji.index].glyph);
      emoji.sleepyFace = SLEEPERS.has(emoji.index);
    },
    step(emoji, modeTime, dt, t) {
      const newest = bigs[bigs.length - 1];
      const hit = Math.max(emoji.pokeAt ?? -9, emoji.joltAt ?? -9, emoji.wetAt ?? -9);
      const quiet = performance.now() > idleAt;
      switch (emoji.mode) {
        case "hello":
        case "watch": // eyes on whatever came last
          if (modeTime > 0.6) {
            emoji.index = emoji.self;
          }
          if (newest && newest !== emoji) {
            emoji.dx = clamp((newest.x - emoji.x) / shortSide, -1, 1) * emoji.size * 0.06;
            emoji.rotation = clamp((newest.x - emoji.x) / shortSide, -1, 1) * 0.15;
            emoji.lift = clamp((emoji.y - newest.y) / shortSide, -1, 1) * emoji.size * 0.04;
          }
          if (!emoji.sleepyFace) {
            emoji.y -= shortSide * 0.02 * dt; // a sleepy one stays where it is, even awake
          }
          if (t - hit < 0.2 && t - hit >= 0) {
            does(emoji, "laugh");
          } else if ((quiet && modeTime > 3) || (emoji.sleepyFace && modeTime > 0.6)) {
            does(emoji, "doze");
          }
          break;
        case "laugh": // that tickles!
          swapTo(emoji, emoji.cat ? "😹" : "😂");
          emoji.rotation = 0.2 * Math.sin(modeTime * 20);
          emoji.lift = Math.abs(Math.sin(modeTime * 10)) * emoji.size * 0.05;
          if (once(emoji, "ha")) {
            sound("giggle", 6, 0.5 * emoji.loud, panAt(emoji.x), 0, true);
          }
          if (modeTime > 1.4) {
            does(emoji, "watch");
          }
          break;
        case "doze": // a yawn, then fast asleep
          emoji.asleep = true;
          if (emoji.sleepyFace) {
            emoji.index = emoji.self;
          } else {
            swapTo(emoji, modeTime < 1.2 ? "🥱" : "😴");
          }
          emoji.rotation = modeTime < 1.2 ? 0 : 0.15 * Math.min(1, modeTime - 1.2);
          if (once(emoji, "yawn")) {
            sound("yawn", 4, 0.4 * emoji.loud, panAt(emoji.x), 0, true);
          }
          if (modeTime > 1.2 && counts(emoji, Math.floor(modeTime / 1.4))) {
            puff(emoji, "💤", 1);
          }
          if ((!quiet && !emoji.sleepyFace) || (t - hit < 0.2 && t - hit >= 0)) {
            if (!emoji.sleepyFace) {
              swapTo(emoji, emoji.cat ? "😸" : "😃");
            }
            poke(emoji);
            does(emoji, "watch");
          }
          break;
      }
    },
  }
);

// ---- A hole: little animals pop up out of it, peek about and pop back in ----
// The hole stays where it is. Each one comes up from behind it (small emoji are drawn behind big ones),
// looks one way and the other, and drops back down; then the next one comes up.
const BURROWERS = ["🐰", "🐹", "🐿️", "🐭", "🦔", "🦫"];
const PEEK_TIME = 2.2; // seconds one is out, from popping up to dropping back in
function stepPeeker(peeker, t) {
  const hole = peeker.owner;
  const age = t - peeker.born;
  const up = Math.min(1, age / 0.3, Math.max(0, (PEEK_TIME - age) / 0.3)); // 0 down in the hole, 1 right up
  peeker.x = hole.x;
  peeker.y = hole.y + hole.size * 0.12;
  peeker.lift = up * hole.size * 0.32;
  peeker.scaleY = 0.6 + 0.4 * up;
  peeker.scaleX = 1;
  if (age > 0.6 && age < 1.6 && Math.floor((age - 0.6) / 0.5) % 2 === 0) {
    peeker.scaleX = -1; // this way, then that way
  }
  peeker.rotation = 0.12 * Math.sin(age * 9) * up;
  return age < PEEK_TIME && !hole.end && !hole.gone;
}
// Modes: hello, wait (a new one starts as each animal pops up).
// Its own fields: peeker.
act("hole", "🕳!", {
  voice: "pop",
  front: true,
  step(emoji, modeTime) {
    // a moment after it pops, then a moment after each one has gone back in
    if (modeTime < (emoji.mode === "hello" ? 0.6 : PEEK_TIME + 0.7)) {
      return;
    }
    // the next one pops up
    const i = emojiIndex(pick(BURROWERS));
    if (i < 0) {
      return;
    }
    emoji.peeker = ownedThing(emoji, i, emoji.x, emoji.y, emoji.size * 0.6);
    emoji.peeker.step = stepPeeker;
    emoji.peeker.life = PEEK_TIME;
    say(emoji, "pop", 0.4);
    sound(actOf[i] ? actOf[i].voice : "squeak", stepAt(emoji.y) + 2, 0.35 * emoji.loud, panAt(emoji.x), 0.25, true);
    poke(emoji);
    does(emoji, "wait");
  },
});

// ---- Hearts: float up, pull the other hearts in to make one big heart, then burst ----
// Modes: hello, float, burst.
// Moves on: hello/float → burst.
// Its own fields: grow, broken.
act("heart", "💌 💘 💝 💖 💗 💓 💞 💕 💟 ❣! 💔 ❤!~🔥 ❤!~🩹 ❤! 🩷 🧡 💛 💚 💙 🩵 💜 🤎 🖤 🩶 🤍", {
  voice: "glass",
  front: true,
  start(emoji) {
    emoji.grow = 1;
    emoji.broken = plain(ALL[emoji.index].glyph) === "💔";
  },
  step(emoji, modeTime, dt, t) {
    let k;
    emoji.scaleY = emoji.grow * (1 + 0.08 * Math.max(0, Math.sin(t * 7)));
    emoji.scaleX = emoji.scaleY; // beating
    switch (emoji.mode) {
      case "hello":
      case "float":
        emoji.y -= shortSide * 0.06 * dt;
        emoji.dx = Math.sin(t * 1.5 + emoji.born) * shortSide * 0.03;
        if (emoji.broken && modeTime > 1 && once(emoji, "mend")) {
          // a broken heart gets mended, then whole again
          const i = emojiIndex("❤️‍🩹");
          if (i >= 0) {
            emoji.index = i;
            poke(emoji);
            sound("glass", 6, 0.4 * emoji.loud, panAt(emoji.x), 0, true);
          }
        }
        if (emoji.broken && modeTime > 2.2 && once(emoji, "whole")) {
          const heartIndex = emojiIndex("❤️");
          if (heartIndex >= 0) {
            emoji.index = heartIndex;
            poke(emoji);
            sparkle(emoji.x, emoji.y, "#ff8ab0", 10);
          }
          emoji.broken = false;
        }
        others(emoji, "heart").forEach((other) => {
          // the other hearts drift over and join it
          if (other.born < emoji.born || other.joined) {
            return;
          }
          other.x += (emoji.x - other.x) * Math.min(1, dt * 1.2);
          other.y += (emoji.y - other.y) * Math.min(1, dt * 1.2);
          if (Math.hypot(other.x - emoji.x, other.y - emoji.y) < emoji.size * 0.3) {
            other.joined = true;
            other.life = Math.min(other.life, t - other.born);
            emoji.grow = Math.min(1.8, emoji.grow + 0.25);
            poke(emoji);
            sound("glass", 5 + Math.round(emoji.grow * 2), 0.4 * emoji.loud, panAt(emoji.x), 0, true);
          }
        });
        if (modeTime > 4 || emoji.y < emoji.size * 0.7) {
          does(emoji, "burst");
        }
        break;
      case "burst": // pop, into lots of little hearts
        if (once(emoji, "pop")) {
          say(emoji, "pop", 0.6);
          const index = placeOf["💕"];
          const count = 8 + Math.round(emoji.grow * 4);
          for (k = 0; k < count && index !== undefined && drawable(index); k++) {
            const angle = (k / count) * TAU;
            const speed = shortSide * rand(0.4, 0.7);
            const small = popSmall(
              emoji.x,
              emoji.y,
              index,
              Math.cos(angle) * speed,
              Math.sin(angle) * speed,
              1.6,
              shortSide * 0.05
            );
            small.spin = 0;
          }
        }
        emoji.grow = Math.max(0.05, emoji.grow - dt * 4);
        if (modeTime > 0.4) {
          emoji.life = Math.min(emoji.life, t - emoji.born);
        }
        break;
    }
  },
});

// ---- Instruments: each plays its own sound, on a shared beat, so two play in time ----
addVoice("sax", 0.5, (output, frequency, t) => {
  const filter = through(output, "lowpass", 1600);
  tone(filter, "sawtooth", frequency / 2, t, 0.03, 0.5, 0.15);
});
addVoice("brass", 0.5, (output, frequency, t) => {
  const filter = through(output, "lowpass", 2400);
  tone(filter, "square", frequency, t, 0.02, 0.35, 0.12);
});
addVoice("reed", 0.5, (output, frequency, t) => {
  const filter = through(output, "lowpass", 1800);
  tone(filter, "sawtooth", frequency, t, 0.02, 0.3, 0.15);
  tone(filter, "sawtooth", frequency * 1.006, t, 0.02, 0.3, 0.15);
});
addVoice("bow", 0.6, (output, frequency, t) => {
  const filter = through(output, "lowpass", 2200);
  const note = tone(filter, "sawtooth", frequency, t, 0.08, 0.35, 0.18);
  const vibrato = audioContext.createOscillator();
  const vibratoDepth = audioContext.createGain();
  vibrato.frequency.value = 6;
  vibratoDepth.gain.value = frequency * 0.01;
  vibrato.connect(vibratoDepth);
  vibratoDepth.connect(note.frequency);
  vibrato.start(t);
  vibrato.stop(t + 1.2);
});
addVoice("flute", 0.5, (output, frequency, t) => {
  tone(output, "sine", frequency * 2, t, 0.04, 0.5, 0.15);
  hiss(output, t, 0.05, 0.05, "bandpass", frequency * 2);
});
addVoice("shaker", 0.2, (output, frequency, t) => {
  hiss(output, t, 0.03, 0.5, "highpass", 5000);
});
addVoice("bongo", 0.3, (output, frequency, t) => {
  tone(output, "sine", 220 + (frequency % 3) * 40, t, 0.002, 0.8, 0.06, [1.3, 1, 0.03]);
});
// Music things that don't play along still sound like music when they're tapped, not like a wood block.
const MUSIC_THINGS = new Set("🎼 🎵 🎶 🎙 🎚 🎛 🎤".split(" ").flatMap((glyph) => versionsOf[bare(glyph)] || []));
const BEAT = 0.32;
const SONG = [0, 2, 4, 2, 4, 5, 4, -1, 2, 4, 5, 7, 5, 4, 2, -1]; // one tune they all know
// Each has its own voice, so a tap or a poke plays that instrument's sound at once.
// Its own fields: drums, beat.
act("music", "🎷 🎺 🪊 🪗 🎸 🎹 🎻 🪕 🥁 🪘 🪇 🪈 🪉 📯 🎧 📻 🔔", {
  voice: "kalimba",
  front: true,
  start(emoji) {
    const glyph = plain(ALL[emoji.index].glyph);
    emoji.voice = {
      "🎷": "sax",
      "🎺": "brass",
      "🪊": "brass",
      "📯": "brass",
      "🪗": "reed",
      "🎸": "pluck",
      "🪕": "pluck",
      "🎹": "kalimba",
      "🎻": "bow",
      "🪈": "flute",
      "🪉": "glass",
      "🥁": "drum",
      "🪘": "bongo",
      "🪇": "shaker",
      "🔔": "bell",
      "🎧": "kalimba",
      "📻": "kalimba",
    }[glyph];
    emoji.drums = /🥁|🪘|🪇/.test(glyph);
  },
  step(emoji, modeTime, dt, t) {
    const beat = Math.floor(t / BEAT);
    const beatPart = (t / BEAT) % 1;
    emoji.rotation = 0.12 * Math.sin((t / BEAT) * Math.PI); // swaying to the beat
    emoji.lift = (1 - beatPart) * emoji.size * 0.04;
    if (beat !== emoji.beat) {
      emoji.beat = beat;
      if (emoji.drums) {
        if (beat % 2 === 0 || emoji.voice === "shaker") {
          sound(emoji.voice, beat % 4 ? 2 : 0, 0.45 * emoji.loud, panAt(emoji.x), 0, true);
        }
      } else if (SONG[beat % SONG.length] >= 0) {
        sound(
          emoji.voice,
          SONG[beat % SONG.length] + (emoji.y < H / 2 ? 2 : 0),
          0.4 * emoji.loud,
          panAt(emoji.x),
          0,
          true
        );
      }
      if (beat % 4 === 0) {
        puff(emoji, pick(["🎵", "🎶"]), 1);
      }
    }
    wander(emoji, dt, 0.04, 0.1, 0.2);
  },
});

// ---- Balls: bounce over from one emoji to the next; bats and sticks swing at a little ball ----
// Kinds: ball, bat, goal, pins.
// A tap on a ball sends it bouncing somewhere new (see bounceAway()), big or small.
// Its own fields: last.
const BALLS = new Set("⚽ ⚾ 🥎 🏀 🏐 🏈 🏉 🎾 🥏 🎱".split(" ").flatMap((glyph) => versionsOf[bare(glyph)] || []));
function bounceAway(ball) {
  // a big ball bounces off as it does from one emoji to the next; a small one is tossed, as a dog's ball is
  const place = spot(ball, 0.25, 0.5);
  if (ball.act) {
    ball.last = null;
    ball.to = place;
    does(ball, "bounce");
  } else if (ball.owner) {
    toss(ball, place.x, place.y, 0.8, 0.3, 10);
  } else {
    ball.vx = (place.x - ball.x) * 1.5;
    ball.vy = -shortSide * 0.9;
    ball.life = Math.max(ball.life, clock() - ball.born + 2);
  }
}
act("ball", "⚽ ⚾ 🥎 🏀 🏐 🏈 🏉 🎾 🥏 🎳 🏏 🏑 🏒 🥍 🏓 🏸 🥅 ⛳ 🎱", {
  voice: "boing",
  front: true,
  tapped(emoji) {
    if (emoji.kind === "ball") {
      bounceAway(emoji);
    }
  },
  start(emoji) {
    const glyph = plain(ALL[emoji.index].glyph);
    if (/🏏|🏑|🏒|🥍|🏓|🏸/.test(glyph)) {
      emoji.kind = "bat";
    } else if (/🥅|⛳/.test(glyph)) {
      emoji.kind = "goal";
    } else if (glyph === "🎳") {
      emoji.kind = "pins";
    } else {
      emoji.kind = "ball";
    }
    emoji.size *= emoji.kind === "ball" ? 0.75 : 1;
  },
  step(emoji, modeTime, dt, t) {
    let visited;
    let cycle;
    switch (emoji.kind) {
      case "ball": // boing over to someone, then to someone else
        if (emoji.mode === "hello" || emoji.mode === "wait") {
          if (modeTime < 0.4) {
            break;
          }
          visited = pick(
            others(emoji).filter((x) => {
              return x !== emoji.last && Math.hypot(x.x - emoji.x, x.y - emoji.y) > shortSide * 0.15;
            })
          );
          emoji.last = visited;
          if (visited) {
            emoji.to = {
              x: besideX(emoji, visited, sideOf(emoji, visited), 0.4),
              y: visited.y + visited.size * 0.3,
            };
          } else {
            emoji.to = spot(emoji, 0.25, 0.5);
          }
          does(emoji, "bounce");
        } else {
          emoji.rotation += dt * 8 * (emoji.to.x > emoji.x1 ? 1 : -1);
          if (leap(emoji, emoji.to.x, emoji.to.y, modeTime, 0.8, 0.3)) {
            say(emoji, "boing", 0.4);
            if (emoji.last && !emoji.last.gone) {
              poke(emoji.last);
            }
            sparkle(emoji.x, emoji.y + emoji.size * 0.4, "#ffffff", 4);
            does(emoji, "wait");
          }
        }
        break;
      case "bat": // a swing, and away goes the little ball
        cycle = (modeTime % 1.6) / 1.6;
        emoji.rotation = -0.9 * Math.sin(Math.min(1, cycle * 3) * Math.PI);
        if (counts(emoji, Math.floor(modeTime / 1.6)) && modeTime > 0.5) {
          const smallBall = bring(
            emoji,
            pick(["⚾", "🎾", "🥎"]),
            emoji.x + emoji.size * 0.3,
            emoji.y,
            shortSide * 0.045
          );
          if (smallBall) {
            smallBall.x = emoji.x + emoji.size * 0.3;
            smallBall.y = emoji.y;
            const place = spot(emoji, 0.3, 0.6);
            toss(smallBall, place.x, place.y, 0.9, 0.3, 10);
            smallBall.also = function (thing) {
              if (!thing.toss) {
                thing.left -= 0.02;
              }
            };
          }
          say(emoji, "block", 0.5);
        }
        break;
      case "goal": // balls fly in, and a cheer
        emoji.rotation = 0.04 * Math.sin(t * 3);
        if (counts(emoji, Math.floor(modeTime / 2))) {
          const bigBall = bring(
            emoji,
            pick(["⚽", "🏀", "⛳"].slice(0, 2)),
            emoji.x + rand(-1, 1) * shortSide * 0.4,
            emoji.y - shortSide * 0.4,
            shortSide * 0.05
          );
          if (bigBall) {
            bigBall.x = clamp(emoji.x + rand(-1, 1) * shortSide * 0.4, shortSide * 0.05, W - shortSide * 0.05);
            bigBall.y = Math.max(shortSide * 0.05, emoji.y - shortSide * 0.4);
            toss(bigBall, emoji.x, emoji.y, 0.9, 0.2, 8);
            bigBall.also = function (thing) {
              if (!thing.toss) {
                thing.left -= 0.03;
              }
            };
          }
        }
        break;
      case "pins": // a ball rolls in and they all wobble
        if (counts(emoji, Math.floor(modeTime / 2.5))) {
          const poolBall = bring(emoji, "🎱", emoji.x - shortSide * 0.4, emoji.y + emoji.size * 0.3, shortSide * 0.05);
          if (poolBall) {
            poolBall.x = Math.max(shortSide * 0.05, emoji.x - shortSide * 0.4);
            poolBall.y = emoji.y + emoji.size * 0.3;
            toss(poolBall, emoji.x, poolBall.y, 1, 0, 10);
            poolBall.also = function (thing) {
              if (!thing.toss && !thing.hit) {
                thing.hit = true;
                poke(emoji);
                sound("block", 3, 0.5, panAt(emoji.x), 0, true);
                sparkle(emoji.x, emoji.y, "#ffffff", 8);
              }
              if (thing.hit) {
                thing.left -= 0.03;
              }
            };
          }
        }
        break;
    }
  },
});

// ---- Toys: a kite, dice, stacking blocks, nesting dolls, a teddy and more ----
// A yo-yo has no act: it spins about like the other games (people can still bring one out).
// Kinds: kite, dice, puzzle, teddy, pinata, dolls, blocks, disco, game, glow, default.
// Its own fields: piece.
act("toy", "🪁 🎲 🧩 🧸 🪅 🪆 🎯 🎮 🕹! 🃏 🀄 🎴 ♠! ♥! ♦! ♣! ♟! 🔮 🪄 🧱 🪩", {
  voice: "pop",
  front: true,
  start(emoji) {
    const glyph = plain(ALL[emoji.index].glyph);
    emoji.kind =
      {
        "🪁": "kite",
        "🎲": "dice",
        "🧩": "puzzle",
        "🧸": "teddy",
        "🪅": "pinata",
        "🪆": "dolls",
        "🧱": "blocks",
        "🪩": "disco",
        "🎮": "game",
        "🕹": "game",
        "🔮": "glow",
        "🪄": "glow",
        "🎯": "glow",
      }[glyph] || "cards";
    emoji.y0 = emoji.y;
  },
  step(emoji, modeTime, dt, t) {
    let cycleTime;
    let angle;
    let piece;
    switch (emoji.kind) {
      case "kite": // high up, tugging and swooping on its string
        emoji.y += (shortSide * 0.25 - emoji.y) * Math.min(1, dt);
        emoji.dx = Math.sin(t * 1.3) * shortSide * 0.1;
        emoji.lift = Math.sin(t * 2.1) * shortSide * 0.04;
        emoji.rotation = 0.3 * Math.sin(t * 2);
        if (Math.random() < 0.6) {
          dot(
            emoji.x + emoji.dx * Math.random(),
            emoji.y + emoji.size * 0.4 + Math.random() * shortSide * 0.4,
            0,
            0,
            0.1,
            shortSide * 0.004,
            "#ffffff"
          );
        }
        if (counts(emoji, Math.floor(modeTime / 2))) {
          say(emoji, "whoo", 0.3);
        }
        break;
      case "dice": // tumble, tumble, stop
        cycleTime = modeTime % 2.5;
        if (cycleTime < 1) {
          emoji.rotation = cycleTime * 14;
          emoji.lift = Math.abs(Math.sin(cycleTime * 9)) * emoji.size * 0.2 * (1 - cycleTime);
          emoji.x += Math.cos(modeTime) * shortSide * 0.2 * dt;
        } else {
          emoji.rotation = Math.round(emoji.rotation / (Math.PI / 2)) * (Math.PI / 2);
        }
        if (counts(emoji, Math.floor((modeTime * 9) / Math.PI)) && cycleTime < 1) {
          say(emoji, "block", 0.35);
        }
        break;
      case "puzzle": // a second piece slides in and clicks on
        if (once(emoji, "piece")) {
          piece = bring(emoji, "🧩", emoji.x + shortSide * 0.3, emoji.y, emoji.size * 0.95);
          emoji.piece = piece;
          if (piece) {
            piece.x = insideX(emoji.x + shortSide * 0.3, shortSide * 0.1);
            piece.y = emoji.y;
          }
        }
        piece = emoji.piece;
        if (there(piece) && modeTime > 1 && !piece.done) {
          toss(piece, emoji.x + emoji.size * 0.62, emoji.y, 0.8, 0.05);
          piece.done = true;
        }
        if (modeTime > 1.9 && once(emoji, "click")) {
          say(emoji, "block", 0.6);
          sparkle(emoji.x + emoji.size * 0.3, emoji.y, "#ffe07a", 10);
          poke(emoji);
        }
        break;
      case "teddy": // a little hug for itself, and hearts
        emoji.scaleX = 1 + 0.06 * Math.sin(t * 3);
        emoji.rotation = 0.08 * Math.sin(t * 1.5);
        if (counts(emoji, Math.floor(modeTime / 1.5))) {
          puff(emoji, "💕", 1);
          say(emoji, "purr", 0.4);
        }
        break;
      case "pinata": // swinging, and sweets tumble out
        emoji.rotation = 0.4 * Math.sin(t * 2.4);
        if (counts(emoji, Math.floor(modeTime / 0.8)) && modeTime > 0.5) {
          piece = bring(emoji, pick(["🍬", "🍭", "🍫", "🎊"]), emoji.x, emoji.y + emoji.size * 0.3, shortSide * 0.05);
          if (piece) {
            const place = spot(emoji, 0.15, 0.3);
            const landY = Math.max(place.y, emoji.y + emoji.size * 0.3);
            toss(piece, place.x, landY, 0.8, 0.1, 6);
          }
          say(emoji, "pop", 0.3);
        }
        break;
      case "dolls": // each doll opens to a smaller one inside
        if (counts(emoji, Math.floor(modeTime / 0.8)) && emoji.count <= 3 && modeTime > 0.5) {
          piece = bring(emoji, "🪆", emoji.x, emoji.y, emoji.size * Math.pow(0.7, emoji.count));
          if (piece) {
            piece.x = emoji.x;
            piece.y = emoji.y;
            const landX = insideX(emoji.x + emoji.count * emoji.size * 0.5, shortSide * 0.05);
            toss(piece, landX, emoji.y + emoji.size * 0.2, 0.5, 0.1);
          }
          sound("pop", 0, 0.4, panAt(emoji.x), 0, true);
        }
        break;
      case "blocks": // more bricks hop on to make a tower
        if (counts(emoji, Math.floor(modeTime / 0.7)) && emoji.count <= 4 && modeTime > 0.4) {
          piece = bring(emoji, "🧱", emoji.x, emoji.y + emoji.size, emoji.size * 0.8);
          if (piece) {
            const landY = emoji.y - emoji.count * emoji.size * 0.45;
            toss(piece, emoji.x, landY, 0.5, 0.1);
          }
          say(emoji, "block", 0.5);
        }
        break;
      case "disco": // spinning, throwing colored lights about
        emoji.rotation += dt * 2;
        if (Math.random() < 0.6) {
          angle = rand(0, TAU);
          dot(
            emoji.x,
            emoji.y,
            Math.cos(angle) * shortSide * 0.6,
            Math.sin(angle) * shortSide * 0.6,
            0.8,
            shortSide * 0.008,
            pick(RAINBOW)
          );
        }
        if (counts(emoji, Math.floor(modeTime / BEAT))) {
          sound(
            "kalimba",
            SONG[emoji.count % SONG.length] >= 0 ? SONG[emoji.count % SONG.length] : 0,
            0.3,
            panAt(emoji.x),
            0,
            true
          );
        }
        break;
      case "game": // beep boop, an old-fashioned tune
        emoji.lift = Math.abs(Math.sin(t * 8)) * emoji.size * 0.03;
        if (counts(emoji, Math.floor(modeTime / 0.18))) {
          sound("brass", [0, 4, 7, 9, 7, 4, 5, 2][emoji.count % 8], 0.25, panAt(emoji.x), 0, true);
        }
        break;
      case "glow": // a magic shimmer
        emoji.scaleY = 1 + 0.05 * Math.sin(t * 3);
        emoji.scaleX = emoji.scaleY;
        if (Math.random() < 0.3) {
          sparkle(
            emoji.x + rand(-0.3, 0.3) * emoji.size,
            emoji.y + rand(-0.3, 0.3) * emoji.size,
            pick(["#e0b0ff", "#b0d8ff", "#fff6b0"]),
            1
          );
        }
        if (counts(emoji, Math.floor(modeTime / 2))) {
          say(emoji, "shimmer", 0.3);
        }
        break;
      default: // cards and pieces flip over and back
        emoji.scaleX = Math.cos(modeTime * 3);
        emoji.lift = Math.abs(Math.sin(modeTime * 3)) * emoji.size * 0.05;
        if (counts(emoji, Math.floor((modeTime * 3) / Math.PI))) {
          say(emoji, "page", 0.4);
        }
        break;
    }
  },
});

// ---- Night sky: the moon rises and goes through its phases, stars come out, a shooting star ----
const PHASES = ["🌑", "🌒", "🌓", "🌔", "🌕", "🌖", "🌗", "🌘"];
function stepShooter(star, t, dt) {
  star.x += star.vx * dt;
  star.y += star.vy * dt;
  if (Math.random() < 0.8) {
    dot(star.x, star.y, 0, 0, 0.6, shortSide * 0.008, "#fff6b0");
  }
  return star.x > -star.size && star.x < W + star.size && star.y < H;
}
function shootingStar() {
  const i = placeOf["🌠"];
  if (i === undefined || !drawable(i)) {
    return;
  }
  const direction = Math.random() < 0.5 ? 1 : -1;
  const small = popSmall(
    direction > 0 ? -shortSide * 0.05 : W + shortSide * 0.05,
    rand(0.05, 0.3) * H,
    i,
    direction * shortSide * 0.9,
    shortSide * 0.3,
    4,
    shortSide * 0.07
  );
  small.step = stepShooter;
  small.scaleX = direction > 0 ? -1 : 1;
  sound("glass", 9, 0.35, 0, 0, true);
}
// Kinds: moon, star, comet, default.
// Its own fields: phase, stars.
act("sky", "🌑 🌒 🌓 🌔 🌕 🌖 🌗 🌘 🌙 🌚 🌛 🌜 ⭐ 🌟 🌠 🌌 ☄! 🪐", {
  voice: "glass",
  front: true,
  start(emoji) {
    const glyph = plain(ALL[emoji.index].glyph);
    if (PHASES.indexOf(glyph) >= 0 || /🌙|🌚|🌛|🌜/.test(glyph)) {
      emoji.kind = "moon";
    } else if (/⭐|🌟|🌌/.test(glyph)) {
      emoji.kind = "star";
    } else if (/🌠|☄/.test(glyph)) {
      emoji.kind = "comet";
    } else {
      emoji.kind = "planet";
    }
    emoji.phase = Math.max(0, PHASES.indexOf(glyph));
    emoji.stars = 0;
  },
  step(emoji, modeTime, dt, t) {
    // it gets dark
    if (once(emoji, "night")) {
      backgroundTarget = [14, 18, 52];
    }
    switch (emoji.kind) {
      case "moon": // rising, and changing shape night by night
        emoji.y -= shortSide * 0.04 * dt;
        emoji.rotation = 0.05 * Math.sin(t * 0.8);
        if (counts(emoji, Math.floor(modeTime / 1))) {
          const i = placeOf[PHASES[++emoji.phase % 8]];
          if (/🌑|🌒|🌓|🌔|🌕|🌖|🌗|🌘/.test(plain(ALL[emoji.index].glyph)) && i !== undefined && drawable(i)) {
            emoji.index = i;
          }
          if (emoji.stars < 6) {
            emoji.stars++;
            const star = bring(
              emoji,
              pick(["⭐", "✨", "🌟"]),
              rand(0.1, 0.9) * W,
              rand(0.05, 0.45) * H,
              shortSide * 0.04
            );
            if (star) {
              star.x = rand(0.1, 0.9) * W;
              star.y = rand(0.05, 0.45) * H;
              star.toss = null;
              star.also = function (thing, now) {
                thing.scaleY = 0.7 + 0.3 * Math.sin(now * 4 + thing.born * 9);
                thing.scaleX = thing.scaleY;
              };
              sound("glass", 5 + emoji.stars, 0.3 * emoji.loud, panAt(star.x), 0, true);
            }
          }
        }
        if (modeTime > 3 && once(emoji, "shoot")) {
          shootingStar();
        }
        break;
      case "star": // twinkle, twinkle
        emoji.scaleY = 1 + 0.12 * Math.sin(t * 5 + emoji.born);
        emoji.scaleX = emoji.scaleY;
        emoji.rotation = 0.1 * Math.sin(t * 2);
        if (Math.random() < 0.2) {
          sparkle(emoji.x + rand(-0.4, 0.4) * emoji.size, emoji.y + rand(-0.4, 0.4) * emoji.size, "#fff6b0", 1);
        }
        if (counts(emoji, Math.floor(modeTime / 3))) {
          sound("glass", randInt(6, 9), 0.3 * emoji.loud, panAt(emoji.x), 0, true);
          if (emoji.count === 2) {
            shootingStar();
          }
        }
        break;
      case "comet": // streaking across with a glowing tail
        if (!emoji.direction) {
          emoji.direction = emoji.x < W / 2 ? 1 : -1;
        }
        emoji.x += emoji.direction * shortSide * 0.4 * dt;
        emoji.y += shortSide * 0.08 * dt;
        if (Math.random() < 0.8) {
          dot(
            emoji.x - emoji.direction * emoji.size * 0.3,
            emoji.y - emoji.size * 0.1,
            0,
            0,
            0.8,
            shortSide * 0.01,
            "#fff6b0"
          );
        }
        if (atEdge(emoji, emoji.direction)) {
          emoji.direction = -emoji.direction;
          emoji.y = rand(0.1, 0.4) * H;
        }
        break;
      default: // a planet turning slowly, with a little moon going round
        emoji.rotation += dt * 0.3;
        if (once(emoji, "moon")) {
          const moon = bring(emoji, "🌕", emoji.x, emoji.y, shortSide * 0.04);
          if (moon) {
            moon.also = function (thing, now) {
              thing.toss = null;
              thing.x = emoji.x + Math.cos(now * 1.5) * emoji.size * 0.7;
              thing.y = emoji.y + Math.sin(now * 1.5) * emoji.size * 0.3;
            };
          }
        }
        break;
    }
  },
});

// ---- Tools: a hammer taps a box together, a brush paints a stripe, gears turn, a magnet pulls ----
// Kinds: hammer, paint, gear, magnet, turn, saw, dig, default.
// Its own fields: color, box, turnDir.
act("tool", "🔨 ⛏! ⚒! 🛠! 🪚 🔧 🪛 🔩 ⚙! 🗜! 🪝 🧰 🧲 🪜 🪏 🖌! 🖍! ✏! ✒! 🖋! 🖊! 📏 📐", {
  voice: "block",
  front: true,
  start(emoji) {
    const glyph = plain(ALL[emoji.index].glyph);
    if (/🔨|⚒|🛠|⛏/.test(glyph)) {
      emoji.kind = "hammer";
    } else if (/🖌|🖍|✏|✒|🖋|🖊/.test(glyph)) {
      emoji.kind = "paint";
    } else if (glyph === "⚙") {
      emoji.kind = "gear";
    } else if (glyph === "🧲") {
      emoji.kind = "magnet";
    } else if (/🔧|🪛|🔩/.test(glyph)) {
      emoji.kind = "turn";
    } else if (glyph === "🪚") {
      emoji.kind = "saw";
    } else if (glyph === "🪏") {
      emoji.kind = "dig";
    } else {
      emoji.kind = "wobble";
    }
    emoji.color = pick(RAINBOW);
  },
  step(emoji, modeTime, dt, t) {
    let box;
    let cycle;
    let k;
    let gear;
    switch (emoji.kind) {
      case "hammer": // tap, tap, tap, and the box gets built
        if (once(emoji, "box")) {
          box = bring(emoji, "📦", emoji.x + emoji.size * 0.5, emoji.y + emoji.size * 0.3, shortSide * 0.12);
          emoji.box = box;
          if (box) {
            box.x = insideX(emoji.x + emoji.size * 0.5, shortSide * 0.07);
            box.y = emoji.y + emoji.size * 0.3;
            box.left = 0.2;
          }
        }
        box = emoji.box;
        cycle = (modeTime % 0.5) / 0.5;
        emoji.rotation = -0.8 + 0.8 * Math.min(1, cycle * 4);
        if (counts(emoji, Math.floor(modeTime / 0.5)) && modeTime > 0.3) {
          say(emoji, "block", 0.5);
          sparkle(emoji.x + emoji.size * 0.35, emoji.y + emoji.size * 0.3, "#ffe07a", 3);
          if (there(box) && box.left < 1) {
            box.left = Math.min(1, box.left + 0.16);
            poke(box);
            if (box.left >= 1) {
              sound("fanfare", 5, 0.4 * emoji.loud, panAt(emoji.x), 0, true);
            }
          }
        }
        break;
      case "paint": // a stripe of color across the screen
        if (!emoji.direction) {
          emoji.direction = emoji.x < W / 2 ? 1 : -1;
        }
        emoji.x += emoji.direction * shortSide * 0.3 * dt;
        emoji.rotation = emoji.direction * 0.4 + 0.1 * Math.sin(modeTime * 10);
        if (counts(emoji, Math.floor(modeTime / 0.03))) {
          for (k = 0; k < 2; k++) {
            dot(
              emoji.x - emoji.direction * emoji.size * 0.3,
              emoji.y + emoji.size * 0.35 + (k - 0.5) * shortSide * 0.015,
              0,
              0,
              3,
              shortSide * 0.012,
              emoji.color
            );
          }
        }
        if (!(t - emoji.swishAt < 0.6)) {
          emoji.swishAt = t;
          say(emoji, "swish", 0.3);
        }
        if (atEdge(emoji, emoji.direction)) {
          emoji.direction = -emoji.direction;
          emoji.color = pick(RAINBOW);
          emoji.y = insideY(emoji.y + shortSide * 0.08, emoji.size * 0.5);
        }
        break;
      case "gear": // turning, and any gear next to it turns the other way
        gear = others(emoji, "tool").filter((other) => {
          return (
            other.kind === "gear" &&
            other.born < emoji.born &&
            Math.hypot(other.x - emoji.x, other.y - emoji.y) < shortSide * 0.4
          );
        })[0];
        emoji.turnDir = gear ? -(gear.turnDir || 1) : 1;
        emoji.rotation += dt * 1.5 * emoji.turnDir;
        if (counts(emoji, Math.floor(modeTime / 0.5))) {
          sound("block", 7, 0.15, panAt(emoji.x), 0, true);
        }
        break;
      case "magnet": // little things slide over and stick
        emoji.rotation = 0.1 * Math.sin(t * 3);
        smalls.forEach((small) => {
          if (small.step || small.show || small.owner) {
            return;
          }
          const distance = Math.hypot(small.x - emoji.x, small.y - emoji.y);
          if (distance < shortSide * 0.5 && distance > emoji.size * 0.4) {
            small.x += (emoji.x - small.x) * dt * 1.5;
            small.y += (emoji.y - small.y) * dt * 1.5;
            small.vy = 0;
            small.vx = 0;
          }
        });
        if (counts(emoji, Math.floor(modeTime / 1.2))) {
          say(emoji, "glass", 0.3);
        }
        break;
      case "turn": // round and round, tightening up
        emoji.rotation += dt * 6;
        emoji.scaleY = 1 - 0.1 * clamp(modeTime / 4, 0, 1);
        if (counts(emoji, Math.floor(modeTime / 0.4))) {
          sound("block", 6, 0.25, panAt(emoji.x), 0, true);
        }
        break;
      case "saw": // back and forth, sawdust flying
        emoji.dx = Math.sin(modeTime * 12) * emoji.size * 0.15;
        if (Math.random() < 0.6) {
          dot(
            emoji.x,
            emoji.y + emoji.size * 0.3,
            rand(-0.2, 0.2) * shortSide,
            -shortSide * rand(0, 0.2),
            0.5,
            shortSide * 0.007,
            "#e8c890"
          );
        }
        if (counts(emoji, Math.floor((modeTime * 12) / Math.PI))) {
          say(emoji, "swish", 0.25);
        }
        break;
      case "dig": // a scoop of earth, and another
        emoji.rotation = 0.6 * Math.sin(modeTime * 4);
        if (counts(emoji, Math.floor((modeTime * 4) / Math.PI)) && emoji.count % 2) {
          for (k = 0; k < 5; k++) {
            dot(
              emoji.x,
              emoji.y + emoji.size * 0.4,
              rand(-0.3, 0.3) * shortSide,
              -shortSide * rand(0.2, 0.5),
              0.7,
              shortSide * 0.01,
              "#8a5a2b"
            );
          }
        }
        break;
      default: // a wobble and a bounce
        emoji.rotation = 0.15 * Math.sin(t * 3);
        emoji.lift = Math.abs(Math.sin(t * 3)) * emoji.size * 0.04;
        break;
    }
  },
});

// ---- Lights: candles and lanterns flicker, a flashlight sweeps its beam, fireworks burst ----
// Kinds: flicker, torch, fireworks, default.
act("light", "🕯! 💡 🔦 🏮 🪔 🎆 🎇 🧨 ✨", {
  voice: "glass",
  front: true,
  start(emoji) {
    const glyph = plain(ALL[emoji.index].glyph);
    if (glyph === "🔦") {
      emoji.kind = "torch";
    } else if (/🎆|🎇|🧨/.test(glyph)) {
      emoji.kind = "fireworks";
    } else if (glyph === "✨") {
      emoji.kind = "sparkle";
    } else {
      emoji.kind = "flicker";
    }
  },
  step(emoji, modeTime, dt, t) {
    let k;
    let angle;
    let reach;
    switch (emoji.kind) {
      case "flicker": // a warm, wavering glow
        emoji.scaleY = 1 + 0.04 * Math.sin(t * 13) * Math.sin(t * 7.3);
        emoji.rotation = 0.03 * Math.sin(t * 9);
        if (Math.random() < 0.4) {
          sparkle(emoji.x + rand(-0.1, 0.1) * emoji.size, emoji.y - emoji.size * 0.45, pick(["#ffe07a", "#ffb347"]), 1);
        }
        if (counts(emoji, Math.floor(modeTime / 3))) {
          say(emoji, "glass", 0.25);
        }
        break;
      case "torch": // the beam sweeps slowly back and forth
        angle = Math.sin(t * 0.8) * 0.9;
        emoji.rotation = angle - Math.PI / 4; // the emoji points up and to the right
        for (k = 0; k < 3; k++) {
          reach = rand(0.2, 1);
          const spread = rand(-0.18, 0.18);
          dot(
            emoji.x + Math.sin(angle + spread) * shortSide * 0.6 * reach,
            emoji.y - Math.cos(angle + spread) * shortSide * 0.6 * reach,
            0,
            0,
            0.15,
            shortSide * 0.02 * reach,
            "#fff6b0"
          );
        }
        break;
      case "fireworks": // whoosh up... pop! colors everywhere
        if (counts(emoji, Math.floor(modeTime / 1.6))) {
          const x = rand(0.15, 0.85) * W;
          const y = rand(0.1, 0.4) * H;
          const color = pick(RAINBOW);
          for (k = 0; k < 24; k++) {
            angle = (k / 24) * TAU;
            dot(
              x,
              y,
              Math.cos(angle) * shortSide * 0.5,
              Math.sin(angle) * shortSide * 0.5,
              1,
              shortSide * 0.01,
              k % 3 ? color : "#ffffff"
            );
          }
          sound("pop", 0, 0.5, panAt(x), 0, true);
          sound("twinkle", 8, 0.3, panAt(x), 0.15, true);
        }
        emoji.rotation = 0.05 * Math.sin(t * 6);
        break;
      default: // a shimmer that drifts about
        emoji.rotation = 0.2 * Math.sin(t * 2);
        emoji.scaleY = 1 + 0.1 * Math.sin(t * 4);
        emoji.scaleX = emoji.scaleY;
        if (Math.random() < 0.3) {
          sparkle(emoji.x, emoji.y, "#fff6b0", 1);
        }
        wander(emoji, dt, 0.08, 0.1, 0.3);
        break;
    }
  },
});

// ---- Parties: poppers and confetti burst; festival things sway and chime; prizes are handed out ----
// Kinds: pop, prize, chime, tree, default.
// Its own fields: winner.
act("party", "🎉 🎊 🎁 🎀 🎃 🎄 🎋 🎍 🎎 🎏 🎐 🎑 🧧 🎗! 🎟! 🎫 🎖! 🏆 🏅 🥇 🥈 🥉", {
  voice: "pop",
  front: true,
  start(emoji) {
    const glyph = plain(ALL[emoji.index].glyph);
    if (/🎉|🎊/.test(glyph)) {
      emoji.kind = "pop";
    } else if (/🎖|🏆|🏅|🥇|🥈|🥉/.test(glyph)) {
      emoji.kind = "prize";
    } else if (/🎐/.test(glyph)) {
      emoji.kind = "chime";
    } else if (/🎄/.test(glyph)) {
      emoji.kind = "tree";
    } else {
      emoji.kind = "sway";
    }
  },
  step(emoji, modeTime, dt, t) {
    let winner;
    switch (emoji.kind) {
      case "pop": // bang! a shower of confetti
        emoji.rotation = 0.1 * Math.sin(t * 5);
        if (counts(emoji, Math.floor(modeTime / 2))) {
          say(emoji, "pop", 0.6);
          confetti(emoji.x, emoji.y - emoji.size * 0.3, 30);
          const i = placeOf["🎊"];
          for (let k = 0; k < 3 && i !== undefined && drawable(i); k++) {
            const small = popSmall(
              emoji.x,
              emoji.y,
              i,
              rand(-0.5, 0.5) * shortSide,
              -shortSide * rand(0.3, 0.6),
              1.5,
              shortSide * 0.05
            );
            small.spin = rand(-4, 4);
          }
          sound("twinkle", 8, 0.4, panAt(emoji.x), 0.1, true);
        }
        break;
      case "prize": {
        // hops over to someone and sits on them, gleaming
        winner = emoji.winner;
        if (!winner || winner.end || winner.gone) {
          winner = pick(
            others(emoji).filter((x) => {
              return x.act && x.act.name !== "party";
            })
          );
          emoji.winner = winner;
          emoji.at = clock();
        }
        if (Math.random() < 0.2) {
          sparkle(emoji.x + rand(-0.3, 0.3) * emoji.size, emoji.y + rand(-0.3, 0.3) * emoji.size, "#ffe07a", 1);
        }
        if (!winner) {
          emoji.rotation = 0.1 * Math.sin(t * 3);
          break;
        }
        emoji.scaleY = 0.6;
        emoji.scaleX = 0.6;
        const targetY = winner.y - winner.size * 0.6 - (winner.lift || 0);
        go(emoji, winner.x, targetY, 0.8, dt);
        if (once(emoji, "won")) {
          sound("fanfare", 6, 0.4, panAt(emoji.x), 0.5, true);
        }
        emoji.rotation = 0.12 * Math.sin(t * 6);
        emoji.top = true;
        break;
      }
      case "chime": // tinkling in the breeze
        emoji.rotation = 0.2 * Math.sin(t * 2);
        if (counts(emoji, Math.floor(modeTime / 0.7))) {
          sound("glass", randInt(5, 9), 0.25, panAt(emoji.x), 0, true);
        }
        break;
      case "tree": // twinkling lights all over
        if (Math.random() < 0.4) {
          sparkle(emoji.x + rand(-0.35, 0.35) * emoji.size, emoji.y + rand(-0.4, 0.3) * emoji.size, pick(RAINBOW), 1);
        }
        if (counts(emoji, Math.floor(modeTime / 1.5))) {
          say(emoji, "jingle", 0.3);
        }
        break;
      default: // swaying and bobbing, a little sparkle
        emoji.rotation = 0.12 * Math.sin(t * 2 + emoji.born);
        emoji.lift = Math.abs(Math.sin(t * 2 + emoji.born)) * emoji.size * 0.04;
        if (counts(emoji, Math.floor(modeTime / 2))) {
          sparkle(emoji.x, emoji.y - emoji.size * 0.4, pick(RAINBOW), 5);
        }
        break;
    }
  },
});

// ---- Water: a wave rolls in and leaves shells behind, a fountain sprays, bubbles rise ----
// Kinds: wave, fountain, bubbles, shell, default.
act("splash", "🌊 ⛲ 🫧 🐚 💧 🚿 🛁 🪣 🧼 🧽", {
  voice: "splash",
  front: true,
  start(emoji) {
    const glyph = plain(ALL[emoji.index].glyph);
    if (glyph === "🌊") {
      emoji.kind = "wave";
    } else if (/⛲|🚿/.test(glyph)) {
      emoji.kind = "fountain";
    } else if (/🫧|🧼|🛁|🧽/.test(glyph)) {
      emoji.kind = "bubbles";
    } else if (glyph === "🐚") {
      emoji.kind = "shell";
    } else {
      emoji.kind = "drip";
    }
    emoji.direction = emoji.x < W / 2 ? 1 : -1;
  },
  step(emoji, modeTime, dt, t) {
    switch (emoji.kind) {
      case "wave": // rolls along, nudging everyone, and leaves a shell
        emoji.x += emoji.direction * shortSide * 0.2 * dt;
        emoji.rotation = -emoji.direction * 0.1 + 0.08 * Math.sin(t * 3);
        emoji.lift = Math.abs(Math.sin(t * 3)) * emoji.size * 0.05;
        others(emoji).forEach((other) => {
          if (
            Math.abs(other.x - emoji.x) < (other.size + emoji.size) * 0.4 &&
            Math.abs(other.y - emoji.y) < shortSide * 0.2
          ) {
            other.x += emoji.direction * shortSide * 0.2 * dt;
            if (!(t - other.wetAt < 2)) {
              other.wetAt = t;
            }
          }
        });
        if (Math.random() < 0.4) {
          dot(
            emoji.x + emoji.direction * emoji.size * 0.3,
            emoji.y - emoji.size * 0.2,
            emoji.direction * shortSide * 0.1,
            -shortSide * 0.15,
            0.5,
            shortSide * 0.009,
            "#e0f4ff"
          );
        }
        if (counts(emoji, Math.floor(modeTime / 1.5))) {
          say(emoji, "whoo", 0.3);
          const thing = bring(
            emoji,
            pick(["🐚", "🐚", "⭐", "🦀"]),
            emoji.x,
            emoji.y + emoji.size * 0.3,
            shortSide * 0.05
          );
          if (thing) {
            thing.x = emoji.x;
            thing.y = emoji.y + emoji.size * 0.35;
            thing.toss = null;
          }
        }
        if (atEdge(emoji, emoji.direction)) {
          emoji.direction = -emoji.direction;
        }
        break;
      case "fountain": // splashing up and pattering down
        if (counts(emoji, Math.floor(modeTime / 0.08))) {
          const i = placeOf["💧"];
          if (i !== undefined && drawable(i)) {
            const small = popSmall(
              emoji.x,
              emoji.y - emoji.size * 0.35,
              i,
              rand(-0.25, 0.25) * shortSide,
              -shortSide * rand(0.6, 0.9),
              2,
              shortSide * 0.03
            );
            small.owner = emoji;
            small.step = stepDrop;
            small.rotation = 0;
          }
        }
        if (counts(emoji, 0)) {
          say(emoji, "rain", 0.3);
        }
        break;
      case "bubbles": // bubbles float up and away
        emoji.rotation = 0.1 * Math.sin(t * 2);
        if (counts(emoji, Math.floor(modeTime / 0.4))) {
          puff(emoji, "🫧", 1);
          if (emoji.count % 4 === 0) {
            say(emoji, "blub", 0.3);
          }
        }
        if (plain(ALL[emoji.index].glyph) === "🫧") {
          emoji.y -= shortSide * 0.04 * dt;
        }
        break;
      case "shell": // rocking on the sand, with the sound of the sea
        emoji.rotation = 0.15 * Math.sin(t * 1.5);
        if (counts(emoji, Math.floor(modeTime / 3))) {
          say(emoji, "whoo", 0.3);
        }
        break;
      default: // drip, drop, plip
        emoji.lift = -Math.abs(Math.sin(t * 3)) * emoji.size * 0.05;
        if (counts(emoji, Math.floor(modeTime / 0.8))) {
          say(emoji, "plop", 0.35);
          sparkle(emoji.x, emoji.y + emoji.size * 0.4, BIT.drop, 4);
        }
        break;
    }
  },
});

// ---- Dress-up: hats, crowns and glasses hop onto the nearest face; clothes twirl, shoes tap ----
function faceFor(emoji, glasses) {
  // the nearest face seen from the front, not already wearing one
  return nearest(
    emoji,
    others(emoji).filter((other) => {
      if (!other.act || !other.head || other.act.name === "dressup" || other.wearing) {
        return false;
      }
      return glasses ? other.act.name === "face" : true;
    })
  );
}
// Kinds: hat, glasses, shoe, shine, default.
// Its own fields: wearing, on.
act(
  "dressup",
  "👓 🕶! 🥽 👒 🎩 🧢 👑 ⛑! 🎓 👔 👕 👖 🧤 🧥 🧦 👗 👘 🥻 🩱 🩳 👚 🪭 👛 👜 👝 🛍! " +
    "🎒 🩴 👞 👟 🥾 🥿 👠 👡 🩰 👢 💄 💍 💎 📿",
  {
    voice: "pop",
    front: true,
    start(emoji) {
      const glyph = plain(ALL[emoji.index].glyph);
      if (/👓|🕶|🥽/.test(glyph)) {
        emoji.kind = "glasses";
      } else if (/👒|🎩|🧢|👑|⛑|🎓/.test(glyph)) {
        emoji.kind = "hat";
      } else if (/🩴|👞|👟|🥾|🥿|👠|👡|🩰|👢/.test(glyph)) {
        emoji.kind = "shoe";
      } else if (/💄|💍|💎|📿/.test(glyph)) {
        emoji.kind = "shine";
      } else {
        emoji.kind = "twirl";
      }
    },
    step(emoji, modeTime, dt, t) {
      let wearer = emoji.on;
      let fit;
      switch (emoji.kind) {
        case "hat":
        case "glasses": // hop, hop, and on it goes
          if (wearer && (wearer.end || wearer.gone)) {
            wearer.wearing = null;
            emoji.on = null;
            wearer = null;
            emoji.scaleY = 1;
            emoji.scaleX = 1;
          }
          if (!wearer) {
            emoji.rotation = 0.1 * Math.sin(t * 5);
            emoji.lift = Math.abs(Math.sin(t * 5)) * emoji.size * 0.05;
            if (modeTime > 0.6) {
              wearer = faceFor(emoji, emoji.kind === "glasses");
              if (wearer) {
                emoji.on = wearer;
                wearer.wearing = emoji;
                say(emoji, "boing", 0.5);
                does(emoji, "hop");
              }
            }
            break;
          }
          if (emoji.kind === "hat") {
            fit = {
              x: 0,
              y: wearer.act.name === "face" ? -0.45 : -0.42,
              scale: wearer.act.name === "face" ? 0.6 : 0.5,
            };
          } else {
            fit = { x: 0, y: -0.06, scale: 0.75 };
          }
          emoji.size = wearer.size * fit.scale;
          if (emoji.mode === "hop") {
            // a jump up onto the face
            const targetY = wearer.y + fit.y * wearer.size - (wearer.lift || 0);
            if (!leap(emoji, wearer.x + wearer.dx, targetY, modeTime, 0.5, 0.15)) {
              emoji.top = true;
              break;
            }
            poke(wearer);
            sparkle(emoji.x, emoji.y, "#fff6b0", 8);
            sound("glass", 8, 0.4, panAt(emoji.x), 0, true);
            does(emoji, "wear");
          }
          emoji.x = wearer.x + wearer.dx;
          // and it stays on, wobbling a little
          emoji.y = wearer.y + fit.y * wearer.size * wearer.scaleY - (wearer.lift || 0);
          emoji.rotation = wearer.rotation + 0.08 * Math.sin(t * 4);
          emoji.top = true;
          break;
        case "shoe": // a tap dance, all by itself
          emoji.lift = Math.abs(Math.sin(modeTime * 8)) * emoji.size * 0.1;
          emoji.rotation = 0.2 * Math.sin(modeTime * 8);
          if (counts(emoji, Math.floor((modeTime * 8) / Math.PI))) {
            sound("tap", 4, 0.4, panAt(emoji.x), 0, true);
          }
          wander(emoji, dt, 0.1, 0.1, 0.25);
          break;
        case "shine": // a twinkle and a gleam
          emoji.scaleY = 1 + 0.06 * Math.sin(t * 4);
          emoji.scaleX = emoji.scaleY;
          if (Math.random() < 0.3) {
            sparkle(emoji.x + rand(-0.3, 0.3) * emoji.size, emoji.y + rand(-0.3, 0.3) * emoji.size, "#ffffff", 1);
          }
          if (counts(emoji, Math.floor(modeTime / 2))) {
            say(emoji, "glass", 0.3);
          }
          break;
        default: // a twirl, as if trying it on
          emoji.scaleX = Math.cos(modeTime * 4);
          emoji.lift = Math.abs(Math.sin(modeTime * 2)) * emoji.size * 0.06;
          if (counts(emoji, Math.floor((modeTime * 4) / Math.PI))) {
            say(emoji, "swish", 0.25);
          }
          break;
      }
    },
  }
);

// ---- Clocks: tick round the hours and chime; an alarm rings; an hourglass flips ----
const HOURS = ["🕛", "🕐", "🕑", "🕒", "🕓", "🕔", "🕕", "🕖", "🕗", "🕘", "🕙", "🕚"];
addVoice("tick", 0.15, (output, frequency, t) => {
  tone(output, "square", 2000, t, 0.001, 0.1, 0.006);
});
// Kinds: face, tick, alarm, sand.
// Its own fields: hour.
act("clock", "⌚ ⏰ ⏱! ⏲! 🕰! 🕛 🕧 🕐 🕜 🕑 🕝 🕒 🕞 🕓 🕟 🕔 🕠 🕕 🕡 🕖 🕢 🕗 🕣 🕘 🕤 🕙 🕥 🕚 🕦 ⌛ ⏳", {
  voice: "tick",
  front: true,
  start(emoji) {
    const glyph = plain(ALL[emoji.index].glyph);
    if (/⌛|⏳/.test(glyph)) {
      emoji.kind = "sand";
    } else if (glyph === "⏰") {
      emoji.kind = "alarm";
    } else if (/🕛|🕧|🕐|🕜|🕑|🕝|🕒|🕞|🕓|🕟|🕔|🕠|🕕|🕡|🕖|🕢|🕗|🕣|🕘|🕤|🕙|🕥|🕚|🕦/.test(glyph)) {
      emoji.kind = "face";
    } else {
      emoji.kind = "tick";
    }
    emoji.hour = Math.floor("🕛🕧🕐🕜🕑🕝🕒🕞🕓🕟🕔🕠🕕🕡🕖🕢🕗🕣🕘🕤🕙🕥🕚🕦".indexOf(glyph) / 4) % 12;
    emoji.flips = 0;
  },
  step(emoji, modeTime) {
    let cycleTime;
    let i;
    switch (emoji.kind) {
      case "face": // tick, tock, and round go the hours
        if (counts(emoji, Math.floor(modeTime / 0.6))) {
          say(emoji, "tick", 0.4);
          if (emoji.count % 2 === 0) {
            emoji.hour = (emoji.hour + 1) % 12;
            i = placeOf[HOURS[emoji.hour]];
            if (i !== undefined && drawable(i)) {
              emoji.index = i;
              poke(emoji);
            }
            if (emoji.hour === 0)
            // the big chime at twelve
            {
              for (let n = 0; n < 4; n++) {
                sound("bell", [7, 5, 6, 2][n], 0.4, panAt(emoji.x), n * 0.45, true);
              }
            }
          }
        }
        break;
      case "tick":
        emoji.rotation = 0.04 * (Math.floor(modeTime / 0.5) % 2 ? 1 : -1);
        if (counts(emoji, Math.floor(modeTime / 0.5))) {
          say(emoji, "tick", 0.4);
        }
        break;
      case "alarm": // brrring! a good shake
        cycleTime = modeTime % 4;
        emoji.rotation = cycleTime < 1 ? 0.25 * Math.sin(modeTime * 50) : 0;
        if (cycleTime < 1) {
          emoji.dx = Math.sin(modeTime * 60) * emoji.size * 0.03;
        } else {
          emoji.dx = 0;
        }
        if (counts(emoji, Math.floor(modeTime / 0.12)) && cycleTime < 1) {
          sound("ding", 5, 0.2, panAt(emoji.x), 0, true);
        }
        break;
      case "sand": // the sand runs through, then over it goes
        cycleTime = modeTime % 3;
        if (cycleTime < 2.2) {
          if (Math.random() < 0.4) {
            dot(emoji.x, emoji.y, 0, shortSide * 0.15, 0.4, shortSide * 0.006, "#f0d890");
          }
          emoji.rotation = emoji.flips * Math.PI;
        } else {
          emoji.rotation = (emoji.flips + clamp((cycleTime - 2.2) / 0.6, 0, 1)) * Math.PI;
        }
        if (cycleTime > 2.8 && once(emoji, `flip${Math.floor(modeTime / 3)}`)) {
          emoji.flips++;
          emoji.rotation = 0;
          emoji.flips = 0;
          i = emojiIndex(plain(ALL[emoji.index].glyph) === "⌛" ? "⏳" : "⌛");
          if (i >= 0) {
            emoji.index = i;
          }
          say(emoji, "block", 0.4);
        }
        break;
    }
  },
});

// ---- Letters, numbers, shapes and flags ----
// Letters spell a short word, one at a time, and then the thing itself
// pops out. The letters are the emoji letter tiles, so they're added to
// the list of emoji, but never dealt out by themselves.
const LETTER = {};
"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach((letter) => {
  LETTER[letter] = ALL.length;
  ALL.push({ glyph: decode(letter), family: 0 });
});
const WORDS = (
  "CAT🐱 DOG🐶 SUN☀️ BUS🚌 PIG🐷 COW🐮 HAT🎩 CAR🚗 BEE🐝 FOX🦊 OWL🦉 EGG🥚 ANT🐜 " +
  "BED🛏️ KEY🔑 PIE🥧 BOX📦 MAP🗺️ FISH🐟 STAR⭐ MOON🌙 CAKE🎂 BALL⚽ DUCK🦆 FROG🐸 " +
  "BEAR🐻 TREE🌳 BOAT⛵ BOOK📖 SOCK🧦 KITE🪁 TRAIN🚂 APPLE🍎 HEART❤️ HORSE🐴 " +
  "MOUSE🐭 SHEEP🐑 SNAIL🐌 TRUCK🚚 CLOCK⏰ DRUM🥁 MILK🥛 BIRD🐦 LION🦁 CRAB🦀 " +
  "CORN🌽 SHOE👟 RAIN🌧️"
).split(" ");
const NUMBERS = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣", "🔟"];
const SHAPES = [
  ["🔴", "🟠", "🟡", "🟢", "🔵", "🟣"],
  ["🟥", "🟧", "🟨", "🟩", "🟦", "🟪"],
  ["🔸", "🔶", "🟠", "🟧"],
  ["🔹", "🔷", "🔵", "🟦"],
];
// Simple sums: every number, the answer too, is 0 to 9. Nothing goes below 0, and division only comes
// out whole, never by 0.
const DIGITS = ["0️⃣", "1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣"];
const SIGNS = ["➕", "➖", "✖️", "➗"];
function mathProblem(sign) {
  let first;
  let second;
  let answer;
  if (sign === "➕") {
    first = randInt(0, 9);
    second = randInt(0, 9 - first);
    answer = first + second;
  } else if (sign === "➖") {
    first = randInt(0, 9);
    second = randInt(0, first);
    answer = first - second;
  } else if (sign === "✖️") {
    first = randInt(0, 9);
    second = first ? randInt(0, Math.floor(9 / first)) : randInt(0, 9);
    answer = first * second;
  } else {
    second = randInt(1, 9);
    answer = randInt(0, Math.floor(9 / second));
    first = second * answer;
  }
  return [DIGITS[first], sign, DIGITS[second], "🟰", DIGITS[answer]];
}
function tile(emoji, i, x, y, size) {
  // a letter, number or shape that stays as long as emoji does
  if (i === undefined || i < 0 || !drawable(i)) {
    return null;
  }
  return ownedThing(emoji, i, x, y, size);
}
// Kinds: word, count, math, default.
// ➕ ➖ ✖️ and ➗ show a sum of their own kind, one tile at a time, and 🟰 shows any kind.
// A number counts up to itself: 4️⃣ counts 1 2 3 4, 🔟 counts to ten, 🔢 to four (it shows 1234), 0️⃣ has nothing
// to count, and #️⃣ and *️⃣ count to any number.
// Its own fields: tiles, word, letters, spellable, upTo, sign, problem.
act(
  "signs",
  "🔠 🔡 🔤 🅰! 🆎 🅱! 🆑 🆒 🆓 ℹ! 🆔 Ⓜ! 🆕 🆖 🅾! 🆗 🅿! 🆙 🆚 #!⃣ *!⃣ 0!⃣ 1!⃣ " +
    "2!⃣ 3!⃣ 4!⃣ 5!⃣ 6!⃣ 7!⃣ 8!⃣ 9!⃣ 🔟 🔢 ➕ ➖ ✖! ➗ 🟰 🔣 🔴 🟠 🟡 🟢 🔵 🟣 🟤 ⚫ ⚪ 🟥 🟧 🟨 🟩 " +
    "🟦 🟪 🟫 ⬛ ⬜ ◼! ◻! ◾ ◽ ▪! ▫! 🔶 🔷 🔸 🔹 💠 🔘 🔳 🔲",
  {
    voice: "bell",
    front: true,
    start(emoji) {
      const glyph = plain(ALL[emoji.index].glyph);
      if (/🔠|🔡|🔤|🅰|🆎|🅱|🆑|🆒|🆓|ℹ|🆔|Ⓜ|🆕|🆖|🅾|🆗|🅿|🆙|🆚/.test(glyph)) {
        emoji.kind = "word";
      } else if (/➕|➖|✖|➗|🟰/.test(glyph)) {
        emoji.kind = "math";
        emoji.sign = { "➕": "➕", "➖": "➖", "✖": "✖️", "➗": "➗" }[glyph]; // 🟰 has none: any kind
      } else if (/\u20E3|🔟|🔢/.test(glyph)) {
        emoji.kind = "count";
        if (/[0-9]/.test(glyph[0])) {
          emoji.upTo = Number(glyph[0]);
        } else if (glyph === "🔟") {
          emoji.upTo = 10;
        } else if (glyph === "🔢") {
          emoji.upTo = 4;
        } else {
          emoji.upTo = randInt(1, 10);
        }
      } else {
        emoji.kind = "shapes";
      }
      emoji.tiles = [];
    },
    step(emoji, modeTime, dt, t) {
      let step;
      let list;
      let x0;
      let gap;
      emoji.rotation = 0.05 * Math.sin(t * 2);
      switch (emoji.kind) {
        case "word": // C... A... T... CAT!
          if (once(emoji, "pick")) {
            emoji.word = pick(WORDS);
            emoji.letters = Array.from(emoji.word).filter((character) => {
              return character >= "A" && character <= "Z";
            });
            emoji.thing = emoji.word.slice(emoji.letters.length);
            emoji.spellable = emoji.letters.every((letter) => {
              return drawable(LETTER[letter]);
            });
            emoji.y = clamp(emoji.y, shortSide * 0.25, H - shortSide * 0.35);
          }
          gap = shortSide * 0.11;
          x0 = clamp(emoji.x - ((emoji.letters.length - 1) * gap) / 2, gap, W - gap * emoji.letters.length);
          step = Math.floor((modeTime - 0.6) / 0.6);
          if (emoji.spellable && modeTime > 0.6 && step < emoji.letters.length && counts(emoji, step)) {
            // one letter at a time
            const letterTile = tile(
              emoji,
              LETTER[emoji.letters[step]],
              x0 + step * gap,
              emoji.y + emoji.size * 0.7,
              shortSide * 0.1
            );
            if (letterTile) {
              poke(letterTile);
              emoji.tiles.push(letterTile);
            }
            sound("bell", 2 + step, 0.5 * emoji.loud, panAt(x0 + step * gap), 0, true);
          }
          if (modeTime > 0.9 + emoji.letters.length * 0.6 && once(emoji, "thing")) {
            // and there it is
            const shownThing = bring(emoji, emoji.thing, emoji.x, emoji.y + emoji.size * 0.7, shortSide * 0.16);
            if (shownThing) {
              shownThing.x = emoji.x;
              shownThing.y = emoji.y + emoji.size * 0.7;
              const landY = emoji.y + emoji.size * 0.7 + shortSide * 0.16;
              toss(shownThing, emoji.x, landY, 0.6, 0.35);
            }
            sound("fanfare", 5, 0.5 * emoji.loud, panAt(emoji.x), 0, true);
            sparkle(emoji.x, emoji.y + emoji.size * 0.9, "#ffe07a", 14);
            emoji.tiles.forEach((letterTile, k) => {
              letterTile.pokeAt = t + k * 0.1;
            });
          }
          if (modeTime > 4.5 + emoji.letters.length * 0.6) {
            emoji.tiles.forEach((letterTile) => {
              letterTile.left = 0;
            });
            emoji.tiles = [];
            emoji.done = {};
            emoji.modeAt = clock();
            emoji.count = 0;
          }
          break;
        case "math": // 2 ✖️ 3 🟰 6, one at a time, and a cheer
          if (once(emoji, "pick")) {
            emoji.problem = mathProblem(emoji.sign || pick(SIGNS));
            emoji.y = clamp(emoji.y, shortSide * 0.25, H - shortSide * 0.35);
          }
          gap = Math.min(shortSide * 0.11, (W * 0.92) / 5);
          x0 = clamp(emoji.x - 2 * gap, gap / 2, W - gap * 4.5);
          step = Math.floor((modeTime - 0.6) / 0.6);
          if (modeTime > 0.6 && step < 5 && counts(emoji, step)) {
            const mathTile = tile(
              emoji,
              emojiIndex(emoji.problem[step]),
              x0 + step * gap,
              emoji.y + emoji.size * 0.7,
              Math.min(shortSide * 0.1, gap * 0.95)
            );
            if (mathTile) {
              poke(mathTile);
              emoji.tiles.push(mathTile);
            }
            sound(step === 4 ? "glass" : "bell", 2 + step, 0.5 * emoji.loud, panAt(x0 + step * gap), 0, true);
          }
          if (modeTime > 0.9 + 5 * 0.6 && once(emoji, "cheer")) {
            // that's right!
            sound("fanfare", 5, 0.4 * emoji.loud, panAt(emoji.x), 0, true);
            sparkle(emoji.x, emoji.y + emoji.size * 0.9, "#ffe07a", 10);
            emoji.tiles.forEach((mathTile, k) => {
              mathTile.pokeAt = t + k * 0.1;
            });
          }
          if (modeTime > 7.5) {
            emoji.tiles.forEach((mathTile) => {
              mathTile.left = 0;
            });
            emoji.tiles = [];
            emoji.done = {};
            emoji.modeAt = clock();
            emoji.count = 0;
          }
          break;
        case "count": // one, two, three... up to the number itself
          step = Math.floor((modeTime - 0.5) / 0.5);
          gap = Math.min(shortSide * 0.11, (W * 0.92) / Math.max(1, emoji.upTo)); // ten still fit across
          x0 = clamp(emoji.x - ((emoji.upTo - 1) * gap) / 2, gap / 2, W - gap * (emoji.upTo - 0.5));
          if (modeTime > 0.5 && step < emoji.upTo && counts(emoji, step)) {
            const numberTile = tile(
              emoji,
              emojiIndex(NUMBERS[step]),
              x0 + step * gap,
              emoji.y + emoji.size * 0.7,
              Math.min(shortSide * 0.09, gap * 0.95)
            );
            if (numberTile) {
              numberTile.lift = shortSide * 0.05;
              poke(numberTile);
              emoji.tiles.push(numberTile);
            }
            sound("kalimba", step, 0.5 * emoji.loud, panAt(x0 + step * gap), 0, true);
          }
          emoji.tiles.forEach((letterTile, k) => {
            letterTile.lift = Math.abs(Math.sin(t * 6 + k * 0.7)) * shortSide * 0.03;
          });
          if (modeTime > Math.max(5, emoji.upTo * 0.5 + 2.5)) {
            emoji.tiles.forEach((letterTile) => {
              letterTile.left = 0;
            });
            emoji.tiles = [];
            emoji.modeNumber = ++modes;
            emoji.modeAt = clock();
            emoji.count = 0;
          }
          break;
        default: // shapes line up in order, small to big or round the rainbow
          if (once(emoji, "row")) {
            list = pick(SHAPES);
            gap = shortSide * 0.1;
            x0 = clamp(emoji.x - ((list.length - 1) * gap) / 2, gap, W - gap * list.length);
            list.forEach((glyph, k) => {
              const thing = tile(emoji, emojiIndex(glyph), x0 + k * gap, emoji.y + emoji.size * 0.7, shortSide * 0.07);
              if (thing) {
                thing.left = 0.1;
                emoji.tiles.push(thing);
              }
            });
          }
          step = Math.floor(modeTime / 0.35);
          emoji.tiles.forEach((letterTile, k) => {
            if (k <= step && letterTile.left < 1) {
              letterTile.left = 1;
              poke(letterTile);
              sound("glass", k + 2, 0.35 * emoji.loud, panAt(letterTile.x), 0, true);
            }
            letterTile.lift = Math.abs(Math.sin(t * 5 + k * 0.6)) * shortSide * 0.02;
          });
          break;
      }
    },
  }
);
// Flags wave, and a few more march along behind in a parade.
act("flag", "", {
  voice: "fanfare",
  front: true,
  start(emoji) {
    emoji.direction = emoji.x < W / 2 ? 1 : -1;
    emoji.line = [];
    const flags = FAMILIES.filter((family) => {
      return family.group === "flags";
    }).reduce((list, family) => {
      return list.concat(family.items);
    }, []);
    for (let k = 0; k < 4; k++) {
      const i = pick(flags);
      let flag;
      if (drawable(i)) {
        flag = tile(emoji, i, emoji.x - emoji.direction * (k + 1) * shortSide * 0.12, emoji.y, shortSide * 0.08);
      } else {
        flag = null;
      }
      if (!flag) {
        continue;
      }
      flag.also = function (thing, t, dt) {
        const position = emoji.line.indexOf(thing);
        follow(thing, aheadIn(emoji.line, position, emoji), t, dt);
        thing.rotation = 0.15 * Math.sin(t * 6 + position);
      };
      emoji.line.push(flag);
    }
  },
  step(emoji, modeTime, dt, t) {
    emoji.face = emoji.direction;
    emoji.rotation = 0.12 * Math.sin(t * 6);
    emoji.scaleX = 1 + 0.06 * Math.sin(t * 9); // flapping
    emoji.lift = Math.abs(Math.sin(t * 6)) * emoji.size * 0.04;
    emoji.x += emoji.direction * shortSide * 0.12 * dt;
    if (counts(emoji, Math.floor(modeTime / 0.6))) {
      sound("drum", 3, 0.3 * emoji.loud, panAt(emoji.x), 0, true);
    }
    if (atEdge(emoji, emoji.direction)) {
      emoji.direction = -emoji.direction;
      sound("fanfare", 5, 0.35 * emoji.loud, panAt(emoji.x), 0, true);
    }
  },
});
FAMILIES.forEach((family) => {
  if (family.group === "flags") {
    family.items.forEach((i) => {
      actOf[i] = ACTS.flag;
      ACTS.flag.items.push(i);
    });
  }
});
