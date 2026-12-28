// emoji-toy: The other ways a tapped emoji can move (MOVES), and its adjectives (ADJECTIVES).
"use strict";

// ---- More ways to move ----
// Besides its group's own way of moving, a tapped emoji may move one of
// these ways instead (each group's "more" list says which suit it).
// Everything they leave behind, a puff, a splash or a twinkle, is an
// emoji too.

// A little emoji that drifts and slows, grows or shrinks, then fades.
function drift(glyph, x, y, vx, vy, life, size, fall, grow) {
  const i = emojiIndex(glyph);
  if (i < 0) {
    return null;
  }
  const small = popSmall(x, y, i, vx, vy, life, shortSide * (size || 0.05));
  small.step = function (thing, t, dt) {
    const age = t - thing.born;
    const decay = Math.exp(-2 * dt);
    thing.vx *= decay;
    thing.vy = thing.vy * decay + shortSide * (fall || 0) * dt;
    thing.x += thing.vx * dt;
    thing.y += thing.vy * dt;
    thing.rotation += thing.spin * dt;
    thing.left = Math.max(0, 1 + ((grow === undefined ? -0.5 : grow) * age) / thing.life);
    return age < thing.life;
  };
  return small;
}
function burst(glyph, x, y, count, speed, size) {
  for (let k = 0; k < count; k++) {
    const angle = (k / count) * TAU + rand(-0.3, 0.3);
    const launchSpeed = shortSide * speed * rand(0.7, 1.2);
    drift(glyph, x, y, Math.cos(angle) * launchSpeed, Math.sin(angle) * launchSpeed, rand(0.5, 0.8), size);
  }
}
// a few ✨ as it pops
function twinkleOut(emoji) {
  burst("\u2728", emoji.x, emoji.y, 5, 0.45, 0.045);
}
function ease(progress) {
  progress = clamp(progress, 0, 1);
  return progress * progress * (3 - 2 * progress);
}
function floorY(emoji) {
  return H - emoji.size * 0.45;
}
function kinOf(emoji) {
  // the nearest other emoji from the same group
  let best = null;
  let bestDistance = Infinity;
  bigs.forEach((other) => {
    if (other === emoji || other.end || other.group !== emoji.group) {
      return;
    }
    const distance = Math.hypot(other.x - emoji.x, other.y - emoji.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = other;
    }
  });
  smalls.forEach((small) => {
    if (small.gone || small.step || small.show || small.heldBy || groupOf(small.index) !== emoji.group) {
      return;
    }
    const distance = Math.hypot(small.x - emoji.x, small.y - emoji.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = small;
    }
  });
  return best;
}

const MOVES = {
  jelly: {
    // squashes and stretches like gelatin, settling slowly, then again
    step(emoji, age, dt) {
      emoji.y -= shortSide * 0.015 * dt;
      const cycleTime = age % 2.4;
      const wobble = 0.24 * Math.exp(-cycleTime * 1.4) * Math.sin(cycleTime * 11);
      emoji.moveScaleX = 1 + wobble;
      emoji.moveScaleY = 1 - wobble;
      if (ticks(emoji, Math.floor(age / 2.4)) && age > 1) {
        sound(emoji.group.voice, 2, 0.2 * emoji.loud, panAt(emoji.x), 0, true);
      }
    },
  },
  orbit: {
    // circles the spot where it was tapped, then spirals outward
    start(emoji) {
      emoji.angle = rand(0, TAU);
    },
    step(emoji, age, dt) {
      const radius = shortSide * (0.08 * Math.min(1, age * 1.5) + 0.035 * Math.max(0, age - 1.5));
      emoji.angle += (emoji.direction * dt * 2.6) / (1 + 0.25 * Math.max(0, age - 1.5));
      emoji.x = emoji.x0 + Math.cos(emoji.angle) * radius;
      emoji.y = emoji.y0 + Math.sin(emoji.angle) * radius;
      emoji.rotation = 0.25 * Math.sin(emoji.angle);
    },
  },
  pendulum: {
    // hangs from an invisible string at the top and swings, slowing down
    start(emoji, size) {
      emoji.ropeLength = Math.max(emoji.y0, shortSide * 0.2);
      const room = Math.max(0, Math.min(emoji.x0, W - emoji.x0) - size * 0.5); // swings no wider than the screen
      emoji.swing = Math.min(0.55, Math.asin(Math.min(1, room / emoji.ropeLength)));
    },
    step(emoji, age) {
      const ropeLength = emoji.ropeLength;
      const swingRate = 2.2 * Math.sqrt((shortSide * 0.5) / ropeLength);
      const angle = emoji.direction * emoji.swing * Math.exp(-age * 0.3) * Math.sin(age * swingRate);
      emoji.x = emoji.x0 + Math.sin(angle) * ropeLength;
      emoji.y = emoji.y0 - ropeLength + Math.cos(angle) * ropeLength;
      emoji.rotation = -angle;
      if (ticks(emoji, Math.floor((age * swingRate) / Math.PI + 0.5)) && age < 3) {
        sound(emoji.group.voice, 4, 0.12 * emoji.loud, panAt(emoji.x), 0, true);
      }
    },
  },
  zigzag: {
    // darts diagonally, bouncing off the screen edges
    start(emoji) {
      emoji.vx = emoji.direction * shortSide * 0.45;
      emoji.vy = (Math.random() < 0.5 ? -1 : 1) * shortSide * 0.45;
    },
    step(emoji, age, dt, t, size) {
      emoji.x += emoji.vx * dt;
      emoji.y += emoji.vy * dt;
      const radius = size * 0.45;
      let hit = false;
      if (emoji.x < radius || emoji.x > W - radius) {
        emoji.vx = -emoji.vx;
        emoji.x = clamp(emoji.x, radius, W - radius);
        hit = true;
      }
      if (emoji.y < radius || emoji.y > H - radius) {
        emoji.vy = -emoji.vy;
        emoji.y = clamp(emoji.y, radius, H - radius);
        hit = true;
      }
      if (hit) {
        sound(emoji.group.voice, 3, 0.15 * emoji.loud, panAt(emoji.x), 0, true);
        emoji.pokeAt = t;
      }
      emoji.rotation += (0.3 * Math.sign(emoji.vx) - emoji.rotation) * Math.min(1, dt * 10);
    },
  },
  boomerang: {
    // flies out in an arc, spinning, and comes back to the tap point
    start(emoji, size) {
      emoji.direction = emoji.x < W / 2 ? 1 : -1;
      emoji.reach = clamp(
        emoji.direction > 0 ? W - emoji.x - size * 0.5 : emoji.x - size * 0.5,
        shortSide * 0.2,
        shortSide * 0.6
      );
    },
    step(emoji, age, dt) {
      const progress = Math.min(1, (age % 2.6) / 2);
      emoji.x = emoji.x0 + emoji.direction * emoji.reach * 0.5 * (1 - Math.cos(TAU * progress));
      emoji.y = emoji.y0 - emoji.reach * 0.3 * Math.sin(TAU * progress);
      if (progress < 1) {
        emoji.rotation += emoji.direction * dt * 14;
        emoji.caught = false;
      } else {
        emoji.rotation = Math.atan2(Math.sin(emoji.rotation), Math.cos(emoji.rotation)) * Math.exp(-dt * 12);
        if (!emoji.caught) {
          emoji.caught = true;
          sound(emoji.group.voice, 5, 0.25 * emoji.loud, panAt(emoji.x), 0, true);
        }
      }
    },
  },
  balloon: {
    // rises with a gentle bob, drifting with a little wind, then pops
    start(emoji, size) {
      emoji.rise = clamp((emoji.y0 - size * 0.6) / 3, shortSide * 0.03, shortSide * 0.11);
    }, // takes a few seconds to reach the top
    pop(emoji) {
      drift("\uD83D\uDCA5", emoji.x, emoji.y, 0, 0, 0.45, 0.12, 0, 0.4);
      twinkleOut(emoji);
    }, // 💥
    step(emoji, age, dt, t, size) {
      const bob = Math.sin(age * 1.6 + emoji.phase) - Math.sin(emoji.phase);
      emoji.y -= emoji.rise * dt;
      emoji.x = emoji.x0 + emoji.direction * shortSide * 0.035 * age + bob * shortSide * 0.025;
      emoji.rotation = 0.1 * Math.sin(age * 1.6 + emoji.phase) + emoji.direction * 0.06;
      emoji.moveScaleY = 1 + 0.03 * Math.sin(age * 3);
      // pops at the top
      if (emoji.y < size * 0.6 && age > 2) {
        emoji.life = Math.min(emoji.life, age);
      }
    },
  },
  leaf: {
    // drifts down side to side, rocking like a falling leaf
    step(emoji, age, dt) {
      const angle = age * 1.7 + emoji.phase;
      if (emoji.y < floorY(emoji)) {
        emoji.y += shortSide * 0.09 * (0.5 + 0.8 * Math.abs(Math.cos(angle))) * dt;
        emoji.x = emoji.x0 + (Math.sin(angle) - Math.sin(emoji.phase)) * shortSide * 0.1;
        emoji.rotation = 0.45 * Math.cos(angle);
      } else {
        emoji.y = floorY(emoji);
        emoji.rotation *= Math.exp(-dt * 3);
        if (ticks(emoji, 1)) {
          sound(emoji.group.voice, 0, 0.15 * emoji.loud, panAt(emoji.x), 0, true);
        }
      }
    },
  },
  skip: {
    // skims along the bottom in shrinking hops, splashing
    start(emoji) {
      emoji.vx = emoji.direction * shortSide * 0.55;
      emoji.vy = -shortSide * 0.4;
      emoji.hop = shortSide * 0.8;
    },
    step(emoji, age, dt, t, size) {
      const floor = floorY(emoji);
      emoji.vy += shortSide * 3.2 * dt;
      emoji.x += emoji.vx * dt;
      emoji.y += emoji.vy * dt;
      if (emoji.y > floor) {
        emoji.y = floor;
        if (emoji.hop > shortSide * 0.15) {
          emoji.vy = -emoji.hop;
          emoji.hop *= 0.7;
          emoji.vx *= 0.9;
          // 💧
          for (let k = -1; k <= 1; k += 2) {
            drift(
              "\uD83D\uDCA7",
              emoji.x + k * size * 0.25,
              floor + size * 0.3,
              k * shortSide * 0.2,
              -shortSide * 0.5,
              0.6,
              0.04,
              2.5
            );
          }
          sound(emoji.group.voice, 2, 0.2 * emoji.loud, panAt(emoji.x), 0, true);
        } else {
          emoji.vy = 0;
          emoji.vx *= Math.exp(-dt * 2.5);
        }
      }
      if (emoji.x < size * 0.5 || emoji.x > W - size * 0.5) {
        emoji.vx = -emoji.vx;
        emoji.x = clamp(emoji.x, size * 0.5, W - size * 0.5);
      }
      emoji.rotation = clamp(emoji.vy / shortSide, -1, 1) * 0.3 * Math.sign(emoji.vx || 1);
    },
  },
  spring: {
    // squashes down, then launches straight up and boings back down
    start(emoji, size) {
      emoji.high = clamp(emoji.y0 - size * 0.6, shortSide * 0.1, shortSide * 0.35);
    },
    step(emoji, age, dt, t, size) {
      const cycleTime = age % 2;
      const cycleCount = Math.floor(age / 2);
      let height = 0;
      if (cycleTime < 0.4) {
        const rise = Math.sin(((Math.PI / 2) * cycleTime) / 0.4);
        emoji.moveScaleY = 1 - 0.3 * rise;
        emoji.moveScaleX = 1 + 0.2 * rise;
      } else if (cycleTime < 1.4) {
        const tau = cycleTime - 0.4;
        height = emoji.high * 4 * tau * (1 - tau);
        emoji.moveScaleY = 1 + 0.15 * Math.max(0, 1 - tau * 2);
        emoji.moveScaleX = 1 / emoji.moveScaleY;
        // 💨
        if (emoji.jumpedCycle !== cycleCount) {
          emoji.jumpedCycle = cycleCount;
          drift("\uD83D\uDCA8", emoji.x, emoji.y0 + size * 0.4, 0, shortSide * 0.05, 0.5, 0.06);
        }
      } else {
        const settleTime = cycleTime - 1.4;
        const wobble = 0.25 * Math.exp(-settleTime * 5) * Math.cos(settleTime * 20);
        emoji.moveScaleY = 1 - wobble;
        emoji.moveScaleX = 1 + wobble * 0.8;
        if (emoji.landedCycle !== cycleCount) {
          emoji.landedCycle = cycleCount;
          sound("boing", 3, 0.25 * emoji.loud, panAt(emoji.x), 0, true);
        }
      }
      emoji.x = emoji.x0;
      emoji.y = emoji.y0 - height + (1 - emoji.moveScaleY) * size * 0.45;
    },
  },
  rocket: {
    // shakes, then shoots up with a trail of cloud puffs
    start(emoji) {
      emoji.vy = 0;
      emoji.smoke = 0;
    },
    step(emoji, age, dt, t, size) {
      const going = age > 1;
      if (!going) {
        emoji.x = emoji.x0 + Math.sin(age * 70) * shortSide * 0.008 * age;
        emoji.y = emoji.y0;
      } else {
        if (emoji.vy === 0) {
          sound(emoji.group.voice, 0, 0.3 * emoji.loud, panAt(emoji.x), 0, true);
        }
        emoji.vy -= shortSide * 2.6 * dt;
        emoji.y += emoji.vy * dt;
        emoji.x = emoji.x0;
      }
      emoji.smoke += dt * (going ? 14 : 4);
      while (emoji.smoke > 1) {
        emoji.smoke -= 1;
        drift(
          "\u2601\uFE0F",
          emoji.x + rand(-0.15, 0.15) * size,
          emoji.y + size * 0.45,
          rand(-0.08, 0.08) * shortSide,
          shortSide * (going ? 0.15 : 0.05),
          rand(0.7, 1.1),
          0.06,
          0,
          0.8
        ); // ☁️
      }
    },
  },
  tumble: {
    // drops to the floor and rolls along it
    start(emoji) {
      emoji.vx = emoji.direction * shortSide * 0.3;
      emoji.vy = 0;
      emoji.dust = 0;
    },
    step(emoji, age, dt, t, size) {
      const floor = floorY(emoji);
      if (emoji.y < floor - 1) {
        emoji.vy += shortSide * 3 * dt;
        emoji.y = Math.min(floor, emoji.y + emoji.vy * dt);
      } else {
        if (ticks(emoji, 1)) {
          sound(emoji.group.voice, 0, 0.2 * emoji.loud, panAt(emoji.x), 0, true);
          emoji.pokeAt = t;
        }
        emoji.y = floor - Math.abs(Math.sin(emoji.rotation * 2)) * size * 0.05;
        emoji.dust += dt * 1.5;
        // 💨
        if (emoji.dust > 1) {
          emoji.dust -= 1;
          const driftX = emoji.x - Math.sign(emoji.vx) * size * 0.4;
          drift("\uD83D\uDCA8", driftX, floor + size * 0.35, -emoji.vx * 0.3, 0, 0.6, 0.04);
        }
      }
      emoji.x += emoji.vx * dt;
      if (emoji.x < size * 0.5 || emoji.x > W - size * 0.5) {
        emoji.vx = -emoji.vx;
        emoji.x = clamp(emoji.x, size * 0.5, W - size * 0.5);
      }
      emoji.rotation += (emoji.vx / (size * 0.45)) * dt;
    },
  },
  teleport: {
    // shrinks to a dot, then pops up somewhere else
    step(emoji, age, dt, t, size) {
      const cycleTime = age % 2;
      const cycleCount = Math.floor(age / 2);
      emoji.rotation = 0.08 * Math.sin(age * 3);
      if (cycleTime > 1 && cycleTime < 1.35) {
        emoji.moveSize = 1 - ease((cycleTime - 1) / 0.35) * 0.95;
        emoji.rotation = ease((cycleTime - 1) / 0.35) * 6;
      } else if (cycleTime >= 1.35) {
        if (emoji.jumpedCycle !== cycleCount) {
          emoji.jumpedCycle = cycleCount;
          burst("\u2728", emoji.x, emoji.y, 3, 0.3, 0.04); // ✨ where it was
          emoji.x0 = rand(size * 0.6, W - size * 0.6);
          emoji.y0 = rand(size * 0.6, H - size * 0.6);
          burst("\u2728", emoji.x0, emoji.y0, 4, 0.4, 0.045); // and where it lands
          sound("twinkle", stepAt(emoji.y0), 0.3 * emoji.loud, panAt(emoji.x0), 0, true);
        }
        emoji.moveSize = Math.max(0.05, spring((cycleTime - 1.35) * 1.6));
      }
      emoji.x = emoji.x0;
      emoji.y = emoji.y0 + Math.sin(age * 3) * shortSide * 0.008;
    },
  },
  peek: {
    // slides to the nearest edge, hides, then peeks back out
    start(emoji, size) {
      const x = emoji.x;
      const y = emoji.y;
      const edges = [x, W - x, y, H - y];
      const nearestEdge = edges.indexOf(Math.min.apply(null, edges));
      const cy = clamp(y, size * 0.6, H - size * 0.6);
      const cx = clamp(x, size * 0.6, W - size * 0.6);
      emoji.edge = nearestEdge;
      emoji.peekX = [size * 0.15, W - size * 0.15, cx, cx][nearestEdge];
      emoji.peekY = [cy, cy, size * 0.15, H - size * 0.15][nearestEdge];
      emoji.hideX = [-size * 0.6, W + size * 0.6, cx, cx][nearestEdge];
      emoji.hideY = [cy, cy, -size * 0.6, H + size * 0.6][nearestEdge];
      emoji.lean = [0.25, -0.25, 0, 0][nearestEdge];
    },
    pop(emoji) {
      burst("\u2728", clamp(emoji.x, 0, W), clamp(emoji.y, 0, H), 5, 0.45, 0.045);
    },
    step(emoji, age, dt, t) {
      let along; // 1 = peeking out, 0 = hidden
      if (age < 1) {
        const eased = ease(age);
        emoji.x = emoji.x0 + (emoji.peekX - emoji.x0) * eased;
        emoji.y = emoji.y0 + (emoji.peekY - emoji.y0) * eased;
        emoji.rotation = emoji.lean * eased;
        return;
      }
      const cycleTime = (age - 1) % 2.6;
      const cycleCount = Math.floor((age - 1) / 2.6);
      if (cycleTime < 0.4) {
        along = 1;
      } else if (cycleTime < 0.7) {
        along = 1 - ease((cycleTime - 0.4) / 0.3);
      } else if (cycleTime < 1.6) {
        along = 0;
      } else if (cycleTime < 2) {
        along = spring((cycleTime - 1.6) * 2.2);
        if (ticks(emoji, cycleCount + 1)) {
          sound(emoji.group.voice, 6, 0.18 * emoji.loud, panAt(emoji.peekX), 0, true);
        }
      } else {
        along = 1;
      }
      emoji.x = emoji.hideX + (emoji.peekX - emoji.hideX) * along;
      emoji.y = emoji.hideY + (emoji.peekY - emoji.hideY) * along;
      emoji.rotation = emoji.lean * along + (along >= 1 ? 0.06 * Math.sin(t * 3) : 0);
    },
  },
  eight: {
    // traces a slow figure eight
    step(emoji, age, dt, t, size) {
      const radius = shortSide * 0.17 * Math.min(1, age);
      const angle = 1.4 * age;
      // keeps the loop on the screen
      emoji.x0 += (clamp(emoji.x0, radius + size * 0.5, W - radius - size * 0.5) - emoji.x0) * Math.min(1, dt * 2);
      emoji.y0 +=
        (clamp(emoji.y0, radius * 0.45 + size * 0.5, H - radius * 0.45 - size * 0.5) - emoji.y0) * Math.min(1, dt * 2);
      emoji.x = emoji.x0 + emoji.direction * radius * Math.sin(angle);
      emoji.y = emoji.y0 + (radius * 0.9 * Math.sin(2 * angle)) / 2;
      emoji.rotation = 0.3 * emoji.direction * Math.cos(angle);
    },
  },
  shiver: {
    // stays put and trembles, then gives a big shake
    step(emoji, age, dt, t, size) {
      const cycleTime = age % 2.6;
      const cycleCount = Math.floor(age / 2.6);
      emoji.x = emoji.x0 + Math.sin(age * 73) * shortSide * 0.003 + Math.sin(age * 51) * shortSide * 0.002;
      emoji.y = emoji.y0;
      emoji.rotation = 0.03 * Math.sin(age * 61);
      if (cycleTime > 1.9) {
        const sinceBounce = cycleTime - 1.9;
        const squash = Math.sin((Math.PI * sinceBounce) / 0.7);
        emoji.x = emoji.x0 + Math.sin(sinceBounce * 28) * shortSide * 0.03 * squash;
        emoji.rotation = 0.3 * Math.sin(sinceBounce * 24) * squash;
        emoji.moveScaleX = 1 + 0.08 * squash;
        if (emoji.jumpedCycle !== cycleCount) {
          emoji.jumpedCycle = cycleCount;
          sound(emoji.group.voice, 1, 0.25 * emoji.loud, panAt(emoji.x), 0, true);
          // 💨
          for (let k = -1; k <= 1; k += 2) {
            drift("\uD83D\uDCA8", emoji.x + k * size * 0.5, emoji.y, k * shortSide * 0.3, 0, 0.5, 0.04);
          }
        }
      }
    },
  },
  magnet: {
    // drifts toward the nearest emoji of its group and nudges it
    start(emoji) {
      emoji.vy = 0;
      emoji.vx = 0;
      emoji.rest = 0.5;
    },
    step(emoji, age, dt, t, size) {
      const kin = kinOf(emoji);
      const decay = Math.exp(-1.5 * dt);
      emoji.vx *= decay;
      emoji.vy *= decay;
      // nobody like it here yet: drifts up
      if (kin) {
        const dx = kin.x - emoji.x;
        const dy = kin.y - emoji.y;
        const apart = Math.hypot(dx, dy) || 1;
        const reach = (emoji.size + kin.size) * 0.42;
        if (age > emoji.rest) {
          if (apart > reach) {
            emoji.vx += (dx / apart) * shortSide * 0.9 * dt;
            emoji.vy += (dy / apart) * shortSide * 0.9 * dt;
          } else {
            const pixels = (dx / apart) * shortSide * 0.03;
            const pushY = (dy / apart) * shortSide * 0.03;
            if (bigs.indexOf(kin) >= 0) {
              kin.x += pixels;
              kin.y += pushY;
              if (kin.x0 !== undefined) {
                kin.x0 += pixels;
              }
              if (kin.y0 !== undefined) {
                kin.y0 += pushY;
              }
            } else {
              kin.vx += (dx / apart) * shortSide * 0.6;
              kin.vy += (dy / apart) * shortSide * 0.6;
            }
            kin.pokeAt = t;
            emoji.pokeAt = t;
            emoji.vx = (-dx / apart) * shortSide * 0.25;
            emoji.vy = (-dy / apart) * shortSide * 0.25;
            emoji.rest = age + 1;
            drift("\u2728", emoji.x + dx / 2, emoji.y + dy / 2, 0, -shortSide * 0.1, 0.5, 0.04); // ✨
            sound(emoji.group.voice, 4, 0.22 * emoji.loud, panAt(emoji.x), 0, true);
          }
        }
      } else {
        emoji.vy -= shortSide * 0.12 * dt;
      }
      const speed = Math.hypot(emoji.vx, emoji.vy);
      const top = shortSide * 0.35;
      if (speed > top) {
        emoji.vx *= top / speed;
        emoji.vy *= top / speed;
      }
      emoji.x = insideX(emoji.x + emoji.vx * dt, size * 0.45);
      emoji.y = emoji.y + emoji.vy * dt;
      emoji.rotation = 0.2 * clamp(emoji.vx / (shortSide * 0.3), -1, 1);
    },
  },
  flip: {
    // a quick somersault on the spot, landing with a bump
    step(emoji, age, dt, t, size) {
      const cycleTime = age % 1.8;
      const cycleCount = Math.floor(age / 1.8);
      let height = 0;
      emoji.rotation = 0;
      if (cycleTime < 0.25) {
        const rise = Math.sin(((Math.PI / 2) * cycleTime) / 0.25);
        emoji.moveScaleY = 1 - 0.18 * rise;
        emoji.moveScaleX = 1 + 0.12 * rise;
      } else if (cycleTime < 0.85) {
        const tau = (cycleTime - 0.25) / 0.6;
        height = shortSide * 0.13 * 4 * tau * (1 - tau);
        emoji.rotation = emoji.direction * TAU * ease(tau);
      } else if (cycleTime < 1.25) {
        const settleTime = cycleTime - 0.85;
        const wobble = 0.22 * Math.exp(-settleTime * 6) * Math.cos(settleTime * 18);
        emoji.moveScaleY = 1 - wobble;
        emoji.moveScaleX = 1 + wobble * 0.7;
        if (emoji.jumpedCycle !== cycleCount) {
          emoji.jumpedCycle = cycleCount;
          emoji.pokeAt = t;
          sound(emoji.group.voice, 1, 0.22 * emoji.loud, panAt(emoji.x), 0, true);
          // 💨
          for (let k = -1; k <= 1; k += 2) {
            drift(
              "\uD83D\uDCA8",
              emoji.x + k * size * 0.35,
              emoji.y0 + size * 0.35,
              k * shortSide * 0.2,
              0,
              0.45,
              0.04
            );
          }
        }
      }
      emoji.x = emoji.x0;
      emoji.y = emoji.y0 - height + (1 - emoji.moveScaleY) * size * 0.45;
    },
  },
  bubble: {
    // rises wobbling inside a bubble that pops at the top
    start(emoji, size) {
      emoji.rise = clamp((emoji.y0 - size * 0.7) / 3, shortSide * 0.03, shortSide * 0.1);
    },
    pop(emoji) {
      burst("\uD83E\uDEE7", emoji.x, emoji.y, 6, 0.5, 0.05);
    }, // 🫧
    step(emoji, age, dt, t, size) {
      const sway = 0.06 * Math.sin(age * 5);
      emoji.y -= emoji.rise * dt;
      emoji.x = emoji.x0 + (Math.sin(age * 2.2 + emoji.phase) - Math.sin(emoji.phase)) * shortSide * 0.03;
      emoji.moveScaleX = 1 + sway;
      emoji.moveScaleY = 1 - sway;
      emoji.rotation = 0.12 * Math.sin(age * 1.7);
      // pops at the top
      if (emoji.y < size * 0.7 && age > 2) {
        emoji.life = Math.min(emoji.life, age);
      }
    },
    draw(emoji, x, y, scale, alpha) {
      // the bubble itself is 🫧, big and see-through
      const i = emojiIndex("\uD83E\uDEE7");
      if (i >= 0) {
        drawEmoji(i, x, y, emoji.size * 1.7, scale, 0, alpha * 0.45, emoji.moveScaleY, emoji.moveScaleX);
      }
    },
  },
  worm: {
    // inches along by stretching out and bunching up
    step(emoji, age, dt, t, size) {
      const cycleTime = age % 1;
      const stretch = Math.sin(TAU * cycleTime);
      // the emoji face left, so flipped to go right
      emoji.moveScaleX = (1 + 0.3 * stretch) * (emoji.direction > 0 ? -1 : 1);
      emoji.moveScaleY = 1 - 0.2 * stretch;
      emoji.x += emoji.direction * size * 0.35 * (1 - Math.cos(TAU * cycleTime)) * dt;
      if (emoji.x < size * 0.5 || emoji.x > W - size * 0.5) {
        emoji.direction = -emoji.direction;
        emoji.x = clamp(emoji.x, size * 0.5, W - size * 0.5);
      }
      emoji.y = emoji.y0 + (1 - emoji.moveScaleY) * size * 0.45;
    },
  },
  drain: {
    // swirls inward to the middle and shrinks away, as down a drain
    start(emoji) {
      emoji.cx = W / 2;
      emoji.cy = H / 2;
      if (Math.hypot(emoji.x - emoji.cx, emoji.y - emoji.cy) < shortSide * 0.15) {
        emoji.cx += emoji.direction * shortSide * 0.25;
      }
      emoji.startRadius = Math.hypot(emoji.x - emoji.cx, emoji.y - emoji.cy);
      emoji.angle = Math.atan2(emoji.y - emoji.cy, emoji.x - emoji.cx);
      const i = emojiIndex("\uD83C\uDF00"); // 🌀 where it drains
      if (i >= 0) {
        const small = popSmall(emoji.cx, emoji.cy, i, 0, 0, 4.6, shortSide * 0.1);
        small.step = function (thing, t, dt) {
          thing.rotation += dt * 5;
          return t - thing.born < thing.life;
        };
      }
    },
    step(emoji, age, dt, t) {
      const progress = Math.min(1, age / 4.2);
      const radius = emoji.startRadius * Math.pow(1 - progress, 1.2);
      emoji.angle += emoji.direction * dt * (1.2 + 7 * progress * progress);
      emoji.x = emoji.cx + Math.cos(emoji.angle) * radius;
      emoji.y = emoji.cy + Math.sin(emoji.angle) * radius;
      emoji.rotation += emoji.direction * dt * (1 + 6 * progress);
      emoji.moveSize = 1 - progress * progress * progress;
      // gone, with no pop
      if (progress >= 1 && !emoji.end) {
        emoji.end = t;
        sound(emoji.group.voice, 0, 0.2 * emoji.loud, panAt(emoji.x), 0, true);
      }
    },
  },
};
function moveOf(group) {
  // its group's own way of moving, or now and then one of its others
  if (group.more && group.more.length && Math.random() >= OLD_MOVE) {
    return pick(group.more);
  }
  return group.move;
}

// ==================================================================
//  ADJECTIVES
//  Now and then (ADJECTIVE_SHARE) a tapped emoji is sparkling, sleepy,
//  hungry or one of 17 other things, on top of however it moves or
//  acts. Each adjective lists the emoji it suits, so a car is never
//  hungry and a crown is never stinky. All it shows is emoji.
//  An adjective has: fits (the emoji it suits), and optionally size,
//  pitch (notes up or down), speed (how fast it moves and acts),
//  start, step (each frame, after it moves) and leave (as it goes).
//  hold() lets an adjective take over from its own moves for a while.
// ==================================================================
const adjectiveMissing = []; // emoji named below that the deck doesn't have
function some(list) {
  // these emoji, with their skin tones
  let out = [];
  list.split(" ").forEach((glyph) => {
    const versions = versionsOf[bare(glyph)];
    if (versions) {
      out = out.concat(versions);
    } else {
      adjectiveMissing.push(glyph);
    }
  });
  return out;
}
function families(list) {
  // the whole families of these emoji
  let out = [];
  some(list).forEach((i) => {
    if (out.indexOf(FAMILIES[ALL[i].family].items[0]) < 0) {
      out = out.concat(FAMILIES[ALL[i].family].items);
    }
  });
  return out;
}
function but(list, not) {
  const no = new Set(some(not));
  return list.filter((i) => {
    return !no.has(i);
  });
}
function kinds() {
  const KINDS = {};
  KINDS.faces = families("😀 🥰 😋 🤗 🤐 😌 😷 🤠 😎 😕 😤 💩 😺 🙈");
  KINDS.people = families("👶 🙍 🧑‍⚕️ 👼 💆 🏇 🧘 🧑‍🤝‍🧑");
  KINDS.people = KINDS.people.concat(some("🫂 👪 🧑‍🧑‍🧒 🧑‍🧑‍🧒‍🧒 🧑‍🧒 🧑‍🧒‍🧒"));
  KINDS.animals = but(families("🐵 🦃 🐸 🐢 🐳 🐌"), "🐾 🪶 🪽 🐚 🪸 🦪");
  KINDS.flyers = some("🐦 🕊️ 🦅 🦆 🦢 🦉 🦩 🦚 🦜 🐦‍⬛ 🪿 🐦‍🔥 🦋 🐝 🪲 🐞 🦗");
  KINDS.birds = but(families("🦃"), "🪶 🪽");
  KINDS.small = some("🐭 🐁 🐀 🐹 🐰 🐇 🐿️ 🦔 🐣 🐤 🐥 🐸 🦎 🐟 🐠 🐡 🦀 🦐 🐌 🐛 🐜 🐝 🐞 🦗 🦋 🪲");
  KINDS.huge = some("🐘 🦣 🦏 🦛 🦒 🐳 🐋 🦍 🦧 🐻 🐻‍❄️ 🐼 🐪 🐫 🦬 🐂 🐃 🐄 🐮 🐴 🐎 🫎 🦕 🦖 🦁 🐯 🐅 🦓");
  KINDS.food = families("🍇 🥑 🍞 🍱 🍦");
  KINDS.drinks = families("🍼");
  KINDS.cars = but(families("🚂"), "🚉 🚏 🛣️ 🛤️ 🛢️ ⛽ 🛞 🚥 🚦 🛑 🦽 🦼");
  KINDS.boats = some("⛵ 🛶 🚤 🛳️ ⛴️ 🛥️ 🚢");
  KINDS.planes = some("✈️ 🛩️ 🛫 🛬 🚁 🚟 🚠 🚡 🛰️ 🚀 🛸");
  KINDS.buildings = but(families("🏟️ ⛪"), "🧱 🪨 🪵");
  KINDS.balls = some("⚽ ⚾ 🥎 🏀 🏐 🏈 🏉 🎾 🥏 🎳 🏓 🎱");
  KINDS.toys = some("🪀 🪁 🎲 🧩 🧸 🪅 🪆 🎮 🎈 🎁 🛷");
  KINDS.things = some("👟 🧦 🧢 🎩 👒 🎒 🧳 📦 📚 🛋️ 🪑 🛏️ 🧺 ☂️ 🌂 👓 🕶️");
  KINDS.plants = families("💐 🌱");
  KINDS.music = families("🎷").concat(some("🎼 🎵 🎶 🎙️ 🎤 🎧 📻 🔔 📯"));
  KINDS.metal = some("🔨 ⛏️ ⚒️ 🛠️ 🪚 🔧 🪛 🔩 ⚙️ 🗜️ 🔗 ⛓️ 🪝 🧰 🧲 🔑 🗝️");
  KINDS.metal = KINDS.metal.concat(some("🔒 🔓 🪙 ⚓ 🛡️ ✂️ 📎 🖇️ 🤖 🦾 🦿 🛰️ 🔔 🥄 🍴"));
  KINDS.hot = some("☕ 🫖 🍵 🍲 🍜 🫕 🥘 🍳 🍛 🌶️ 🍕 🍝 🥟 🍠 🌭 🍔 🍟 ☀️ 🌞 🔥 🥵 ♨️ 🏜️");
  return KINDS;
}
function all(...lists) {
  return [].concat(...lists);
}
// effects grow and shrink with it
function sizeOf(emoji) {
  return emoji.size / (shortSide * BIG);
}
function within(emoji, other, far) {
  return other !== emoji && !other.end && Math.hypot(other.x - emoji.x, other.y - emoji.y) < far;
}
// A small emoji that goes along with emoji, put in place each frame, until emoji goes.
function tag(emoji, glyph, size, place) {
  const i = emojiIndex(glyph);
  if (i < 0) {
    return null;
  }
  const small = popSmall(emoji.x, emoji.y, i, 0, 0, 60, size);
  small.rotation = 0;
  small.spin = 0;
  small.tagOf = emoji;
  small.step = function (thing, t, dt) {
    if (emoji.end || emoji.gone) {
      thing.life = Math.min(thing.life, t - thing.born + 0.3);
    } else {
      place(thing, emoji, t, dt);
    }
    return t - thing.born < thing.life;
  };
  return small;
}
function hold(emoji, t, step) {
  // the adjective takes over from its moves until step says it's done
  emoji.held = { at: t, x: emoji.x, y: emoji.y, count: emoji.count, step };
  emoji.count = 0;
}
function stayPut() {
  // a hold that lasts as long as the emoji does
  return false;
}
function letGo(emoji) {
  // back to its own moves, from where it is now
  const held = emoji.held;
  const dx = emoji.x - held.x;
  const dy = emoji.y - held.y;
  emoji.held = null;
  emoji.x0 += dx;
  emoji.y0 += dy;
  emoji.ground += dy;
  if (emoji.x1 !== undefined) {
    emoji.x1 += dx;
    emoji.y1 += dy;
  }
  if (emoji.act) {
    emoji.count = held.count;
    emoji.lift = 0;
  }
  emoji.top = false;
  emoji.under = false;
  emoji.adjectiveRotation = 0;
  emoji.adjectiveY = 0;
  emoji.adjectiveX = 0;
}
function tune(emoji, notes, gap, loud) {
  const voiceName = emoji.group.voice === "block" ? "bell" : emoji.group.voice;
  notes.forEach((note, k) => {
    sound(voiceName, note + emoji.pitch, loud * emoji.loud, panAt(emoji.x), k * gap, true);
  });
}

// What a hungry animal or person goes looking for, if there's nothing to eat nearby.
const MEAT = "🦁 🐯 🐅 🐆 🦊 🐶 🐕 🐩 🦮 🐕‍🦺 🐱 🐈 🐈‍⬛ 🦖 🦡 🦝";
const FISHERS = "🐧 🦭 🐻‍❄️ 🦦 🦩 🐳 🐋 🐬 🦢 🦆";
const HUNGRY_FOOD = { meat: ["🍖", "🍗"], fish: ["🍤", "🍣"], plants: ["🍎", "🥕", "🌽", "🍌", "🥜", "🍉", "🍓"] };
function foodFor(emoji) {
  let best = null;
  let bestDistance = shortSide * 0.7;
  const meatEater = ADJECTIVE_MEAT.has(emoji.index); // brings its own, so a dog never eats a 🍫
  smalls.forEach((small) => {
    // a bit of food floating nearby
    if (meatEater || small.gone || small.step || small.show || small.heldBy || !ADJECTIVE_FOOD.has(small.index)) {
      return;
    }
    const distance = Math.hypot(small.x - emoji.x, small.y - emoji.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = small;
    }
  });
  if (best) {
    // it's ours now, and stays put
    best.owner = emoji;
    best.step = stepThing;
    best.left = best.left ?? 1; // a child may have had a bite already
    best.lift = 0;
    best.toss = null;
    best.vy = 0;
    best.vx = 0;
    best.spin = 0;
    best.life = clock() - best.born + 8;
    return best;
  }
  let list;
  if (ADJECTIVE_MEAT.has(emoji.index)) {
    list = HUNGRY_FOOD.meat;
  } else if (ADJECTIVE_FISH.has(emoji.index)) {
    list = HUNGRY_FOOD.fish;
  } else if (ADJECTIVE_PEOPLE.has(emoji.index)) {
    list = PEOPLE_FOOD.grownup;
  } else {
    list = HUNGRY_FOOD.plants;
  }
  const at = spot(emoji, 0.22, 0.35);
  return bring(emoji, pick(list), at.x, at.y, shortSide * 0.08 * sizeOf(emoji));
}
function hideFrom(emoji) {
  // the nearest emoji bigger than it, or the nearest of any size
  let big = null;
  let any = null;
  let bigDistance = Infinity;
  let anyDistance = Infinity;
  bigs.forEach((other) => {
    if (other === emoji || other.end || other.held) {
      return;
    }
    const distance = Math.hypot(other.x - emoji.x, other.y - emoji.y);
    if (distance < anyDistance) {
      anyDistance = distance;
      any = other;
    }
    if (other.size >= emoji.size * 0.95 && distance < bigDistance) {
      bigDistance = distance;
      big = other;
    }
  });
  return big || any;
}
function hide(emoji, modeTime, dt) {
  // behind someone, peeking out now and then; or off at the edge
  const held = emoji.held;
  const target = held.shelter;
  const size = emoji.size;
  if (target && (target.end || target.gone)) {
    return true;
  }
  let side = held.side;
  let targetX;
  let targetY;
  let out;
  if (target) {
    targetX = target.x + side * target.size * 0.08;
    targetY = target.y + target.size * 0.04;
    out = target.size * 0.42;
  } else {
    targetX = side < 0 ? size * 0.08 : W - size * 0.08;
    targetY = emoji.y;
    out = -side * size * 0.4;
    side = 1;
  }
  emoji.under = true;
  if (!held.there) {
    if (walkTo(emoji, targetX, targetY, 0.8, dt) || modeTime > 2) {
      held.there = true;
      held.hidAt = modeTime;
    }
    return false;
  }
  const peek = Math.pow(Math.max(0, Math.sin((modeTime - held.hidAt) * 1.9 - 1)), 2);
  emoji.x = targetX + side * out * peek;
  emoji.y = targetY;
  emoji.adjectiveRotation = (target ? side : -held.side) * 0.3 * peek;
  if (peek > 0.9 && !held.peeked) {
    held.peeked = true;
    sound("twinkle", 7 + emoji.pitch, 0.25 * emoji.loud, panAt(emoji.x), 0, true);
  }
  if (peek < 0.1) {
    held.peeked = false;
  }
  return modeTime - held.hidAt > 4.2;
}
function fly(emoji, modeTime, dt) {
  // flutters up and away, never to come back
  emoji.y -= shortSide * (0.1 + 0.22 * modeTime) * dt;
  emoji.x += Math.cos(modeTime * 2.6) * shortSide * 0.14 * dt;
  emoji.adjectiveRotation = 0.12 * Math.sin(modeTime * 8);
  return false;
}
function froze(emoji, modeTime, dt, t) {
  // stays still in the ice, then shakes itself free
  const held = emoji.held;
  const scale = sizeOf(emoji);
  if (emoji.thawAt && !held.thaw) {
    held.thaw = Math.min(2.6, t - held.at + 0.6);
  }
  const length = held.thaw ?? 2.6;
  if (modeTime < length - 0.6) {
    if (every(emoji, 0.22, t)) {
      const angle = rand(0, TAU);
      const radius = emoji.size * 0.5;
      drift(
        "\u2744\uFE0F",
        emoji.x + Math.cos(angle) * radius,
        emoji.y + Math.sin(angle) * radius,
        Math.cos(angle) * shortSide * 0.03,
        Math.sin(angle) * shortSide * 0.03,
        0.9,
        0.035 * scale,
        0,
        -0.5
      ); // ❄️
    }
    emoji.adjectiveX = 0;
    return false;
  }
  emoji.adjectiveX = Math.sin(modeTime * 60) * emoji.size * 0.04;
  if (modeTime < length) {
    return false;
  }
  burst("\u2744\uFE0F", emoji.x, emoji.y, 7, 0.5, 0.04 * scale);
  sound("glass", 8 + emoji.pitch, 0.4 * emoji.loud, panAt(emoji.x), 0, true);
  emoji.thawAt = 0;
  return true;
}

const ADJECTIVES = {
  sparkling: {
    // a trail of ✨
    fits() {
      let glyphs = "💎 💍 👑 ⭐ 🌟 🌠 💫 ✨ 🔮 🪄 🦄 🪩 🏆 🥇 🏅 🎖️ 💖 💗 💝 🎁 🌈 🪐 🎇 🎆 🫅 🤴 👸 ";
      glyphs += "🧚 🧚‍♂️ 🧚‍♀️ 🧜‍♀️ 🧞 🐠 🦚";
      return some(glyphs);
    },
    step(emoji, modeTime, dt, t) {
      const scale = sizeOf(emoji);
      if (every(emoji, 0.08, t)) {
        drift(
          "\u2728",
          emoji.x + rand(-0.35, 0.35) * emoji.size,
          emoji.y + rand(-0.35, 0.35) * emoji.size,
          0,
          shortSide * 0.03,
          rand(0.5, 0.8),
          0.035 * scale,
          0,
          -0.9
        );
      }
      if (beats(emoji, Math.floor(modeTime / 1.4))) {
        sound("twinkle", randInt(6, 9) + emoji.pitch, 0.2 * emoji.loud, panAt(emoji.x), 0, true);
      }
    },
  },
  flying: {
    // sprouts a pair of 🪽 and flutters up and away
    fits(KINDS) {
      return but(
        all(KINDS.animals, KINDS.food, KINDS.cars, KINDS.boats, KINDS.toys, KINDS.balls, KINDS.things).filter((i) => {
          return KINDS.flyers.indexOf(i) < 0;
        }),
        "🐦 🕊️ 🦅 🦆 🦢 🦉 🦩 🦚 🦜 🐦‍⬛ 🪿 🐦‍🔥 🪁 🎈"
      );
    },
    start(emoji) {
      [-1, 1].forEach((side) => {
        tag(emoji, "\uD83E\uDEBD", emoji.size * 0.38, (wing, owner, t) => {
          // 🪽
          let flap;
          if (owner.held) {
            flap = Math.abs(Math.sin(t * 14));
          } else {
            flap = 0.5 + 0.2 * Math.sin(t * 4);
          }
          wing.x = owner.x + side * owner.size * 0.42;
          wing.y = owner.y - owner.size * 0.12 + (owner.adjectiveY || 0);
          wing.scaleX = side * (0.55 + 0.45 * flap);
          wing.scaleY = 1;
          wing.rotation = side * (0.3 - 0.5 * flap);
        });
      });
    },
    step(emoji, modeTime, dt, t) {
      if (modeTime > 1.1 && !emoji.flew) {
        emoji.flew = true;
        hold(emoji, t, fly);
        sound("boing", 6 + emoji.pitch, 0.3 * emoji.loud, panAt(emoji.x), 0, true);
      }
    },
  },
  energetic: {
    // twice as fast, with little 💥 popping off
    speed: 2,
    fits(KINDS) {
      return but(all(KINDS.animals, KINDS.people, KINDS.balls), "🐢 🐌 🦥 🐨 🛌 🛀 🧘 🧘‍♂️ 🧘‍♀️");
    },
    step(emoji, modeTime, dt, t) {
      const scale = sizeOf(emoji);
      const angle = rand(0, TAU);
      emoji.adjectiveX = Math.sin(modeTime * 40) * shortSide * 0.003;
      // 💥
      if (every(emoji, 0.4, t)) {
        const driftX = emoji.x + Math.cos(angle) * emoji.size * 0.5;
        const driftY = emoji.y + Math.sin(angle) * emoji.size * 0.5;
        drift(
          "\uD83D\uDCA5",
          driftX,
          driftY,
          Math.cos(angle) * shortSide * 0.2,
          Math.sin(angle) * shortSide * 0.2,
          0.35,
          0.03 * scale,
          0,
          0.3
        );
      }
    },
  },
  sleepy: {
    // nods off where it is, with 💤 floating up; its own moves and acts wait
    pitch: -2,
    fits(KINDS) {
      return but(all(KINDS.animals, KINDS.people, KINDS.faces), "😴 🛌 💩");
    },
    start(emoji) {
      hold(emoji, clock(), stayPut);
    },
    step(emoji, modeTime, dt, t) {
      const scale = sizeOf(emoji);
      const nod = Math.sin(modeTime * 1.4);
      emoji.adjectiveRotation = 0.2 * nod;
      emoji.adjectiveY = Math.max(0, nod) * emoji.size * 0.04;
      // 💤
      if (every(emoji, 1.1, t, 0.5)) {
        drift(
          "\uD83D\uDCA4",
          emoji.x + emoji.size * 0.35,
          emoji.y - emoji.size * 0.4,
          shortSide * 0.05,
          -shortSide * 0.12,
          1.6,
          0.04 * scale,
          0,
          0.6
        );
      }
    },
  },
  hungry: {
    // goes for the nearest food, or one it finds, and munches it
    fits(KINDS) {
      return but(all(KINDS.animals, KINDS.people), "🫂 👼 🛌");
    },
    step(emoji, modeTime, dt, t) {
      if (modeTime > 0.8 && !emoji.ate) {
        emoji.ate = true;
        const food = foodFor(emoji);
        if (food) {
          hold(emoji, t, eat);
          emoji.held.food = food;
        }
      }
    },
  },
  spicy: {
    // shakes, flips over and puffs 🔥
    fits(KINDS) {
      return all(
        but(
          KINDS.food,
          "🍦 🍧 🍨 🍩 🍪 🎂 🍰 🧁 🥧 🍫 🍬 🍭 🍮 🍯 🍇 🍈 🍉 🍊 🍋 🍋‍🟩 🍌 🍍 🥭 🍎 🍏 " +
            "🍐 🍒 🍓 🫐 🥝 🥥 🍞 🥐 🥖 🥯 🥞 🧇 🧈 🧂 🍚 🍙 🥚"
        ),
        some("🦖 🦕")
      );
    },
    step(emoji, modeTime, dt, t) {
      const scale = sizeOf(emoji);
      const phase = modeTime % 2.4;
      emoji.adjectiveX = 0;
      emoji.adjectiveRotation = 0;
      if (phase < 0.9) {
        emoji.adjectiveX = Math.sin(modeTime * 60) * emoji.size * 0.04;
        // 🔥
        if (every(emoji, 0.12, t)) {
          drift(
            "\uD83D\uDD25",
            emoji.x + rand(-0.3, 0.3) * emoji.size,
            emoji.y - emoji.size * 0.3,
            rand(-0.05, 0.05) * shortSide,
            -shortSide * 0.25,
            0.6,
            0.035 * scale,
            0,
            -0.6
          );
        }
        if (beats(emoji, Math.floor(modeTime / 2.4))) {
          sound("pop", 0, 0.3 * emoji.loud, panAt(emoji.x), 0, true);
        }
      } else if (phase < 1.5) {
        emoji.adjectiveRotation = emoji.direction * TAU * ease((phase - 0.9) / 0.6);
      }
    },
  },
  frozen: {
    // stays still with ❄️ about it, then shakes itself free
    fits(KINDS) {
      return but(all(KINDS.food, KINDS.drinks, KINDS.animals, some("💧 🌊 🥶")), "☕ 🫖 🍵 🍲 🍜 🫕 🥘 🍳 🍛 🌶️");
    },
    step(emoji, modeTime, dt, t) {
      if (modeTime > 0.45 && !emoji.froze) {
        emoji.froze = true;
        hold(emoji, t, froze);
      }
    },
  },
  bouncy: {
    // bounces higher and higher, with 💫 on each landing
    fits(KINDS) {
      return all(KINDS.balls, KINDS.toys, KINDS.animals);
    },
    step(emoji, modeTime) {
      const scale = sizeOf(emoji);
      const flapRate = 5.5;
      const top = Math.max(
        0,
        Math.min(shortSide * 0.25, emoji.size * (0.12 + 0.1 * modeTime), emoji.y - emoji.size * 0.55)
      );
      emoji.adjectiveY = -top * Math.abs(Math.sin(modeTime * flapRate));
      const flap = Math.floor((modeTime * flapRate) / Math.PI);
      if (flap !== emoji.landed) {
        emoji.landed = flap;
        if (flap > 0) {
          // 💫
          for (let s = -1; s <= 1; s += 2) {
            drift(
              "\uD83D\uDCAB",
              emoji.x + s * emoji.size * 0.3,
              emoji.y + emoji.size * 0.4,
              s * shortSide * 0.12,
              -shortSide * 0.04,
              0.5,
              0.035 * scale
            );
          }
          sound("boing", 3 + emoji.pitch, 0.15 * emoji.loud, panAt(emoji.x), 0, true);
        }
      }
    },
  },
  shy: {
    // hides behind someone bigger and peeks out
    fits(KINDS) {
      return all(KINDS.animals, KINDS.faces, KINDS.people);
    },
    step(emoji, modeTime, dt, t) {
      if (modeTime > 0.9 && !emoji.hid) {
        emoji.hid = true;
        const shelter = hideFrom(emoji);
        hold(emoji, t, hide);
        emoji.held.shelter = shelter;
        if (shelter) {
          if (emoji.x < shelter.x) {
            emoji.held.side = -1;
          } else {
            emoji.held.side = 1;
          }
        } else if (emoji.x < W / 2) {
          emoji.held.side = -1;
        } else {
          emoji.held.side = 1;
        }
      }
    },
  },
  musical: {
    // 🎵 notes float up while it plays a little tune
    fits(KINDS) {
      return all(KINDS.music, KINDS.birds, KINDS.people, some("🦗"));
    },
    step(emoji, modeTime, dt, t) {
      const scale = sizeOf(emoji);
      emoji.adjectiveRotation = 0.12 * Math.sin(modeTime * 4.4);
      let verse = 2;
      if (modeTime < 0.4) {
        verse = 0;
      } else if (modeTime < 3.6) {
        verse = 1;
      }
      if (beats(emoji, verse) && modeTime > 0.4) {
        tune(emoji, [4, 5, 7, 5, 4, 2, 4], 0.22, 0.3);
      }
      // 🎵 🎶
      if (every(emoji, 0.45, t, 0.4)) {
        drift(
          pick(["\uD83C\uDFB5", "\uD83C\uDFB6"]),
          emoji.x + rand(-0.3, 0.3) * emoji.size,
          emoji.y - emoji.size * 0.4,
          rand(-0.06, 0.06) * shortSide,
          -shortSide * 0.18,
          1.3,
          0.04 * scale,
          0,
          0
        );
      }
    },
  },
  lucky: {
    // a trail of 🍀, and a 🪙 left behind as it goes
    fits(KINDS) {
      return all(KINDS.animals, KINDS.people, KINDS.toys, some("🎩 👑 🧢 🎒 🔑 🗝️ 🧦 👟"));
    },
    step(emoji, modeTime, dt, t) {
      // 🍀
      if (every(emoji, 0.18, t)) {
        drift(
          "\uD83C\uDF40",
          emoji.x + rand(-0.2, 0.2) * emoji.size,
          emoji.y + emoji.size * 0.3,
          0,
          shortSide * 0.03,
          0.9,
          0.03 * sizeOf(emoji),
          0,
          -0.8
        );
      }
    },
    leave(emoji) {
      const i = emojiIndex("\uD83E\uDE99"); // 🪙
      if (i < 0) {
        return;
      }
      const small = popSmall(
        clamp(emoji.x, shortSide * 0.05, W - shortSide * 0.05),
        clamp(emoji.y, shortSide * 0.05, H - shortSide * 0.05),
        i,
        rand(-0.1, 0.1) * shortSide,
        -shortSide * 0.5,
        3.5,
        shortSide * 0.07
      );
      small.rotation = 0;
      small.step = function (thing, t, dt) {
        const floor = H - thing.size * 0.5;
        thing.vy += shortSide * 2.5 * dt;
        thing.x += thing.vx * dt;
        thing.y += thing.vy * dt;
        if (thing.y > floor) {
          thing.y = floor;
          thing.vx *= 0.6;
          if (thing.vy > shortSide * 0.2) {
            thing.vy = -thing.vy * 0.4;
            sound("glass", 9, 0.3, panAt(thing.x), 0, true);
          } else {
            thing.vy = 0;
          }
        }
        thing.scaleX = thing.vy ? Math.cos((t - thing.born) * 12) : 1; // it spins as it falls
        return t - thing.born < thing.life;
      };
    },
  },
  giant: {
    // twice the size, and the ground shakes when it stomps
    size: 1.7,
    pitch: -3,
    fits(KINDS) {
      return all(KINDS.small, KINDS.food, KINDS.toys, KINDS.balls);
    },
    step(emoji, modeTime, dt, t) {
      if (!every(emoji, 1.4, t, 0.5)) {
        return;
      }
      bigs.forEach((other) => {
        if (within(emoji, other, shortSide * 0.8)) {
          other.joltAt = t;
        }
      });
      emoji.joltAt = t;
      // 💨
      for (let s = -1; s <= 1; s += 2) {
        drift(
          "\uD83D\uDCA8",
          emoji.x + s * emoji.size * 0.35,
          emoji.y + emoji.size * 0.4,
          s * shortSide * 0.2,
          0,
          0.5,
          0.05
        );
      }
      sound("thump", 0, 0.5 * emoji.loud, panAt(emoji.x), 0, true);
    },
  },
  tiny: {
    // half the size, with a higher voice
    size: 0.5,
    pitch: 4,
    fits(KINDS) {
      return all(KINDS.huge, KINDS.cars, KINDS.boats, KINDS.planes, KINDS.buildings);
    },
    step(emoji, modeTime, dt, t) {
      if (every(emoji, 2.4, t, 1)) {
        sound("twinkle", 9, 0.2 * emoji.loud, panAt(emoji.x), 0, true);
      }
    },
  },
  hot: {
    // ♨️ steam rises, and frozen emoji nearby thaw
    fits(KINDS) {
      return KINDS.hot;
    },
    step(emoji, modeTime, dt, t) {
      emoji.adjectiveScale = 1 + 0.015 * Math.sin(modeTime * 8);
      if (!every(emoji, 0.3, t)) {
        return;
      }
      drift(
        "\u2668\uFE0F",
        emoji.x + rand(-0.25, 0.25) * emoji.size,
        emoji.y - emoji.size * 0.35,
        rand(-0.03, 0.03) * shortSide,
        -shortSide * 0.15,
        1.1,
        0.035 * sizeOf(emoji),
        0,
        0.5
      ); // ♨️
      bigs.forEach((other) => {
        if (
          other.held &&
          other.adjective === ADJECTIVES.frozen &&
          within(emoji, other, (emoji.size + other.size) * 0.9)
        ) {
          other.thawAt = t;
        }
      });
    },
  },
  stinky: {
    // 💨 follows it about, and faces close by squirm 😖 and turn away
    fits() {
      return some("🦨 🧀 🧦 🗑️ 💩 🧄 🧅 🐟 🥚 🥾 👟 🚽 🐷 🐖 🐗 🐐 🦡");
    },
    step(emoji, modeTime, dt, t) {
      // 💨
      if (every(emoji, 0.35, t)) {
        drift(
          "\uD83D\uDCA8",
          emoji.x + rand(-0.3, 0.3) * emoji.size,
          emoji.y + emoji.size * 0.2,
          rand(-0.06, 0.06) * shortSide,
          -shortSide * 0.04,
          1,
          0.04 * sizeOf(emoji),
          0,
          0.3
        );
      }
      bigs.forEach((other) => {
        if (
          !within(emoji, other, shortSide * 0.45) ||
          !ADJECTIVE_NOSES.has(other.index) ||
          t < (other.yuckAt || 0) + 3
        ) {
          return;
        }
        const away = sideOf(other, emoji);
        other.yuckAt = t;
        poke(other);
        puff(other, "\uD83D\uDE16", 1); // 😖
        other.x += away * shortSide * 0.04;
        if (other.act) {
          other.face = away;
        } else {
          other.x0 += away * shortSide * 0.04;
        }
      });
    },
  },
  loving: {
    // 💕 float over to the nearest emoji of its kind
    fits(KINDS) {
      return but(all(KINDS.animals, KINDS.people, KINDS.faces), "😤 💩");
    },
    step(emoji, modeTime, dt, t) {
      if (!every(emoji, 0.8, t, 0.3)) {
        return;
      }
      const i = emojiIndex("\uD83D\uDC95");
      const to = kinOf(emoji);
      const x0 = emoji.x;
      const y0 = emoji.y - emoji.size * 0.3; // 💕
      if (i < 0) {
        return;
      }
      const small = popSmall(x0, y0, i, 0, 0, 1.2, shortSide * 0.05 * sizeOf(emoji));
      small.rotation = 0;
      small.step = function (thing, now) {
        const progress = (now - thing.born) / 1.2;
        const live = to && !to.gone && !to.end;
        const x1 = live ? to.x : x0;
        const y1 = live ? to.y - to.size * 0.3 : y0 - shortSide * 0.3;
        thing.x = x0 + (x1 - x0) * progress;
        thing.y = y0 + (y1 - y0) * progress - Math.sin(progress * Math.PI) * shortSide * 0.08;
        if (progress >= 1 && live && !thing.hit) {
          thing.hit = true;
          poke(to);
        }
        return progress < 1;
      };
    },
  },
  rainy: {
    // a little 🌧️ follows overhead, dripping 💧, and plants grow
    fits(KINDS) {
      return all(KINDS.plants, KINDS.faces, some("☂️ ☔ 🌂 🐸 🐌 🦆 🪿"));
    },
    start(emoji) {
      emoji.cloud = tag(emoji, "\uD83C\uDF27\uFE0F", emoji.size * 0.55, (cloud, owner, t) => {
        // 🌧️
        cloud.x = owner.x + Math.sin(t * 1.3) * owner.size * 0.05;
        cloud.y = Math.max(cloud.size * 0.5, owner.y - owner.size * 0.85);
      });
    },
    step(emoji, modeTime, dt, t) {
      const cloud = emoji.cloud;
      if (ADJECTIVE_PLANTS.has(emoji.index)) {
        emoji.adjectiveScale = 1 + Math.min(0.3, modeTime * 0.05);
      }
      // 💧
      if (cloud && !cloud.gone && every(emoji, 0.2, t)) {
        drift(
          "\uD83D\uDCA7",
          cloud.x + rand(-0.3, 0.3) * cloud.size,
          cloud.y + cloud.size * 0.3,
          0,
          shortSide * 0.2,
          0.7,
          0.025 * sizeOf(emoji),
          1.5,
          -0.3
        );
      }
    },
  },
  ghostly: {
    // see-through, drifting over the others, trailing 🌫️
    fits(KINDS) {
      return all(KINDS.faces, KINDS.animals, some("🎃 🕯️ 🏰"));
    },
    step(emoji, modeTime, dt, t) {
      emoji.adjectiveAlpha = 0.4 + 0.15 * Math.sin(modeTime * 2.5);
      emoji.adjectiveY = Math.sin(modeTime * 1.7) * emoji.size * 0.06;
      emoji.top = true;
      // 🌫️
      if (every(emoji, 0.6, t)) {
        drift(
          "\uD83C\uDF2B\uFE0F",
          emoji.x + rand(-0.3, 0.3) * emoji.size,
          emoji.y + emoji.size * 0.3,
          rand(-0.04, 0.04) * shortSide,
          shortSide * 0.02,
          1.4,
          0.05 * sizeOf(emoji),
          0,
          0.4
        );
      }
    },
  },
  grumpy: {
    // stomps about, and 💢 shows when anyone bumps it
    pitch: -2,
    fits(KINDS) {
      return but(all(KINDS.faces, KINDS.animals, KINDS.people), "😇 🥰 😍 🤩 😘 😗 ☺️ 😚 😙 🥲");
    },
    step(emoji, modeTime, dt, t) {
      const scale = sizeOf(emoji);
      const phase = (modeTime + 1.2) % 1.8;
      if (phase < 0.25) {
        emoji.adjectiveY = -Math.sin((phase / 0.25) * Math.PI) * emoji.size * 0.08;
      } else {
        emoji.adjectiveY = 0;
      }
      if (beats(emoji, Math.floor((modeTime + 0.95) / 1.8)) && modeTime > 0.5) {
        // 💨
        for (let s = -1; s <= 1; s += 2) {
          drift(
            "\uD83D\uDCA8",
            emoji.x + s * emoji.size * 0.3,
            emoji.y + emoji.size * 0.4,
            s * shortSide * 0.12,
            0,
            0.4,
            0.035 * scale
          );
        }
        sound("block", 0, 0.3 * emoji.loud, panAt(emoji.x), 0, true);
      }
      const bumped = bigs.some((other) => {
        return within(emoji, other, (emoji.size + other.size) * 0.42);
      });
      if ((bumped && t > (emoji.grrAt || 0) + 1.5) || (!emoji.grrAt && modeTime > 2.5)) {
        emoji.grrAt = t;
        poke(emoji);
        drift(
          "\uD83D\uDCA2",
          emoji.x + emoji.size * 0.32,
          emoji.y - emoji.size * 0.4,
          0,
          -shortSide * 0.05,
          0.9,
          0.05 * scale,
          0,
          0.2
        ); // 💢
        sound("block", 1 + emoji.pitch, 0.35 * emoji.loud, panAt(emoji.x), 0, true);
      }
    },
  },
  magnetic: {
    // pulls emoji of its own group closer, with a 🧲 going round it
    fits(KINDS) {
      return all(KINDS.metal, KINDS.cars);
    },
    start(emoji) {
      tag(emoji, "\uD83E\uDDF2", emoji.size * 0.3, (magnet, owner, t) => {
        // 🧲
        const angle = (t - owner.t0) * 2.2;
        magnet.x = owner.x + Math.cos(angle) * owner.size * 0.62;
        magnet.y = owner.y + Math.sin(angle) * owner.size * 0.62;
        magnet.rotation = angle + Math.PI / 2;
      });
    },
    step(emoji, modeTime, dt) {
      emoji.adjectiveRotation = 0.2 * Math.sin(modeTime * 2);
      bigs.forEach((other) => {
        if (!within(emoji, other, shortSide * 0.7) || other.group !== emoji.group || other.held) {
          return;
        }
        const dx = emoji.x - other.x;
        const dy = emoji.y - other.y;
        const distance = Math.hypot(dx, dy);
        if (distance < (emoji.size + other.size) * 0.45) {
          return;
        }
        const stepSize = (shortSide * 0.12 * dt) / distance;
        other.x += dx * stepSize;
        other.y += dy * stepSize;
        if (!other.act) {
          other.x0 += dx * stepSize;
          other.y0 += dy * stepSize;
          other.ground += dy * stepSize;
        }
      });
      smalls.forEach((small) => {
        if (small.gone || small.step || small.show || small.heldBy || groupOf(small.index) !== emoji.group) {
          return;
        }
        const dx = emoji.x - small.x;
        const dy = emoji.y - small.y;
        const distance = Math.hypot(dx, dy);
        if (distance > shortSide * 0.7 || distance < emoji.size * 0.5) {
          return;
        }
        const stepSize = (shortSide * 0.35 * dt) / distance;
        small.x += dx * stepSize;
        small.y += dy * stepSize;
      });
    },
  },
};
// Which adjectives suit each emoji, worked out the first time one is needed.
let adjectiveOf = null;
let ADJECTIVE_FOOD;
let ADJECTIVE_PEOPLE;
let ADJECTIVE_MEAT;
let ADJECTIVE_FISH;
let ADJECTIVE_NOSES;
let ADJECTIVE_PLANTS;
function adjectiveFits(i) {
  if (!adjectiveOf) {
    const KINDS = kinds();
    adjectiveOf = {};
    Object.keys(ADJECTIVES).forEach((name) => {
      ADJECTIVES[name].name = name;
      new Set(ADJECTIVES[name].fits(KINDS)).forEach((j) => {
        (adjectiveOf[j] = adjectiveOf[j] || []).push(name);
      });
    });
    ADJECTIVE_FOOD = new Set(KINDS.food);
    ADJECTIVE_PEOPLE = new Set(KINDS.people);
    ADJECTIVE_PLANTS = new Set(KINDS.plants);
    ADJECTIVE_MEAT = new Set(some(MEAT));
    ADJECTIVE_FISH = new Set(some(FISHERS));
    ADJECTIVE_NOSES = new Set(all(KINDS.faces, KINDS.people, KINDS.animals));
  }
  return adjectiveOf[i] || [];
}
function adjectiveFor(i) {
  // one adjective that suits it, or none; a sleeper (see SLEEPERS) just sleeps
  const list = SLEEPERS.has(i) ? [] : adjectiveFits(i);
  return list.length ? ADJECTIVES[pick(list)] : null;
}
