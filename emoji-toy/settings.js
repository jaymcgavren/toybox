// emoji-toy: Numbers to tune, numbers the shared helpers use, and small helpers used everywhere.
"use strict";

// Emoji jumble. Every tap pops out an emoji, with a burst of its
// neighbors from the same family (fruit with fruit, clocks with clocks).
// Each kind moves its own way: faces float, animals hop, food bounces,
// vehicles zoom, flags wave. Now and then one wobbles like jelly, blasts
// off like a rocket, swirls down a drain or moves one of 17 other ways
// instead (see MOVES). Every few taps a parade, a shower or a ring
// goes by. A few are sparkling, sleepy, hungry or one of 17 other
// things, if it suits them (see ADJECTIVES). The emoji come from a deck, so
// every one of the thousands of designs turns up before any comes
// round again.
// Some animals act like themselves instead: they bring their favorite
// things, make their own sounds and play with the others.
//
// The emoji are drawn with the device's own emoji font, so the page
// carries only their code points. Any the device can't draw are skipped.

// ---- Tunables ----
const BIG = 0.36; // size of a tapped emoji (x the short side of the screen)
// But no more screen pixels than this: the font's pictures are small (160 on Apple's) and would blur.
const MAX_PIXELS = 512;
const SMALL = 0.16; // size of its neighbors
const PROPS = 1.3; // the little things they bring are drawn this much larger
const FRIENDS = [2, 4]; // neighbors that burst out with each tap
const LIFE = [5, 7]; // seconds a tapped emoji stays
const ACT_LIFE = [10, 12]; // the same, for animals that act like themselves
const ACT_SHARE = 0.3; // how much of the time a tap brings one of those
const OLD_BATCHES = 1; // batches (an emoji and all it brought) that stay when a new one pops; older ones leave
const LEAVE = 0.4; // seconds they take to fade away
const MAX_SMALL_EMOJI = 90; // small emoji at once
const MAX_BITS = 120; // sparkles, puffs and drops at once; the oldest make way
const SHOW_EVERY = 12; // every this many taps, a parade, shower or ring
const VOLUME = 0.75; // overall loudness, 0 to 1
const FRIEND_LEVEL = 0.35; // the twinkle of the neighbors, compared with a tap
const OLD_MOVE = 0.4; // how often a tapped emoji moves its group's own way, not one of its others
const ADJECTIVE_SHARE = 0.04; // how often a tapped emoji is sparkling, sleepy, hungry... (see ADJECTIVES)
const IDLE_LEVEL = 0.6; // emoji that pop by themselves are a little quieter
const MAX_VOICES = 8; // sounds at once
const IDLE_MS = 4000; // after this long without a tap, emoji pop by themselves
const IDLE_GAP = [2.2, 4.0]; // seconds between pops when nobody taps
const LAND_MS = 400; // a hand may take this long to settle on the screen
const REST_MS = 700; // a touch held this long is a resting hand
const HAND_RADIUS = 0.08; // emoji drift out of the way of a resting hand this big (x shortSide)
const BLOW_MS = 500; // a finger held still this long on an emoji starts blowing it up
const BLOW_MAX = 2.2; // it pops at this many times its size
const FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Twemoji Mozilla", sans-serif';

// ---- Numbers the shared helpers use ----
// (Numbers that belong to one act stay in that act.)
const GIVE_UP_AFTER = 4; // seconds go() walks toward a place before it counts as there, as when a hand is in the way
const WANDER_FOR = 4; // seconds wander() heads for one place before it picks another
const WANDER_NEAR = 0.2; // wander() picks places from this near (x shortSide)...
const WANDER_FAR = 0.45; // ...to this far
const STROLL_SPEED = 0.15; // how fast stroll() goes, unless an act says (x shortSide a second)
const STROLL_NEAR = 0.2; // stroll() picks places from this near (x shortSide)...
const STROLL_FAR = 0.4; // ...to this far
const TURN_AT = 0.02; // a walker turns to face the way it's going once that is this far across (x shortSide)
const SPOT_TRIES = 12; // spot() tries this many places before it settles for one anywhere
const SPOT_MARGIN = 0.13; // spot() keeps places this far from the edges (x shortSide)
const THING_SIZE = 0.1; // a brought thing's size, unless an act says (x shortSide)
const DROP_TIME = 0.5; // bring() tosses a thing down over this many seconds...
const DROP_HEIGHT = 0.15; // ...this high (x shortSide)
const HOLD_EASE = 20; // how quickly a carried thing keeps up with whoever carries it
const LEAVE_AFTER = 0.6; // seconds a brought thing stays after its animal goes
const BITE_WAIT = 0.2; // munch(): seconds before the first bite, unless an act says
const BITE_SIZE = 0.22; // munch(): how much of the food each bite takes
const BITE_BOB = 12; // munch(): how fast the head dips for a bite
const BITE_DIP = 0.03; // munch(): how deep it dips (x its size)
const BITE_LOUD = 0.4; // munch(): how loud each bite is
const FADE_TIME = 0.25; // seconds a big emoji takes to fade out, or to shrink into its twin

const KEPT =
  "smileys-emotion:😀 😃 😄 😁 😆 😅 🤣 😂 🙂 🙃 🫠 🫫 😉 😊 😇|" +
  "🥰 😍 🤩 😘 😗 ☺! 😚 😙 🥲|" +
  "😋 😛 😜 🤪 😝 🤑|" +
  "🤗 🤭 🫢 🫣 🤫 🤔 🫡|" +
  "🤐 🤨 😐 😑 😶 🫥 😶~🌫! 😏 😒 🙄 😬 😮~💨 🤥 🫨 🙂~↔! 🙂~↕!|" +
  "😌 😔 😪 🤤 😴 🫩|" +
  "😷 🤒 🤕 🤧 🥵 🥶 🥴 😵 😵~💫|" +
  "🤠 🥳 🥸|" +
  "😎 🤓 🧐|" +
  "😕 🫤 😟 🙁 ☹! 😮 😯 😲 😳 🫪 🥺 🥹 😦 😧 😰 😥 😢 😭 😖 😣 😞 😓 😩 😫 🥱|" +
  "😤|" +
  "💩 👾 🤖|" +
  "😺 😸 😹 😻 😼 😽 🙀 😿 😾|" +
  "🙈 🙉 🙊|" +
  "💌 💘 💝 💖 💗 💓 💞 💕 💟 ❣! 💔 ❤!~🔥 ❤!~🩹 ❤! 🩷 🧡 💛 💚 💙 🩵 💜 🤎 🖤 🩶 🤍|" +
  "💋 💯 💢 💥 💫 💨 🕳! 💬 🗨! 🗯! 💭 💤;" +
  "people-body:👋% 🤚% 🖐!% ✋% 🖖% 🫱% 🫲% 🫳% 🫴% 🫷% 🫸%|" +
  "👌% 🤌% 🤏% ✌!% 🤞% 🫰% 🤟% 🤘% 🤙%|" +
  "👈% 👉% 👆% 👇% ☝!% 🫵%|" +
  "👍% 👎% 🫹% 🫺% ✊% 🤛% 🤜%|" +
  "👏% 🙌% 🫶% 👐% 🤲% 🤝 🤝v 🤝w 🤝x 🤝y 🤝z 🫱v~🫲w 🫱v~🫲x 🫱v~🫲y 🫱v~🫲z 🫱w~🫲v 🫱w~🫲x 🫱w~🫲y 🫱w~🫲z " +
  "🫱x~🫲v 🫱x~🫲w 🫱x~🫲y 🫱x~🫲z 🫱y~🫲v 🫱y~🫲w 🫱y~🫲x 🫱y~🫲z 🫱z~🫲v 🫱z~🫲w 🫱z~🫲x 🫱z~🫲y 🙏%|" +
  "✍!% 💅% 🤳%|" +
  "💪% 🦾 🦿 🦵% 🦶% 👂% 🦻% 👃% 🦷 🦴 👀 👅 👄|" +
  "👶% 🧒% 👦% 👧% 🧑% 👱% 👨% 🧔% 🧔~♂!% 🧔~♀!% 👨~🦰% 👨~🦱% 👨~🦳% 👨~🦲% 👩% 👩~🦰% 🧑~🦰% 👩~🦱% 🧑~🦱% " +
  "👩~🦳% 🧑~🦳% 👩~🦲% 🧑~🦲% 👱~♀!% 👱~♂!% 🧓% 👴% 👵%|" +
  "🙍% 🙍~♂!% 🙍~♀!% 🙎% 🙎~♂!% 🙎~♀!% 🙅% 🙅~♂!% 🙅~♀!% 🙆% 🙆~♂!% 🙆~♀!% 💁% 💁~♂!% 💁~♀!% 🙋% 🙋~♂!% 🙋~♀!% 🧏% " +
  "🧏~♂!% 🧏~♀!% 🙇% 🙇~♂!% 🙇~♀!% 🤦% 🤦~♂!% 🤦~♀!% 🤷% 🤷~♂!% 🤷~♀!%|" +
  "🧑~⚕!% 👨~⚕!% 👩~⚕!% 🧑~🎓% 👨~🎓% 👩~🎓% 🧑~🏫% 👨~🏫% 👩~🏫% 🧑~⚖!% 👨~⚖!% 👩~⚖!% 🧑~🌾% 👨~🌾% 👩~🌾% 🧑~🍳% " +
  "👨~🍳% 👩~🍳% 🧑~🔧% 👨~🔧% 👩~🔧% 🧑~🏭% 👨~🏭% 👩~🏭% 🧑~💼% 👨~💼% 👩~💼% 🧑~🔬% 👨~🔬% 👩~🔬% 🧑~💻% 👨~💻% " +
  "👩~💻% 🧑~🎤% 👨~🎤% 👩~🎤% 🧑~🎨% 👨~🎨% 👩~🎨% 🧑~✈!% 👨~✈!% 👩~✈!% 🧑~🚀% 👨~🚀% 👩~🚀% 🧑~🚒% 👨~🚒% 👩~🚒% " +
  "👮% 👮~♂!% 👮~♀!% 🕵!% 🕵!~♂!% 🕵!~♀!% 💂% 💂~♂!% 💂~♀!% 🥷% 👷% 👷~♂!% 👷~♀!% 🫅% 🤴% 👸% 👳% 👳~♂!% 👳~♀!% " +
  "👲% 🧕% 🤵% 🤵~♂!% 🤵~♀!% 👰% 👰~♂!% 👰~♀!% 🤰% 🫃% 🫄% 🤱% 👩~🍼% 👨~🍼% 🧑~🍼%|" +
  "👼% 🎅% 🤶% 🧑~🎄% 🦸% 🦸~♂!% 🦸~♀!% 🧙% 🧙~♂!% 🧙~♀!% 🧚% 🧚~♂!% 🧚~♀!% 🧜% 🧜~♂!% 🧜~♀!% 🧝% 🧝~♂!% 🧝~♀!% 🧞 " +
  "🧞~♂! 🧞~♀!|" +
  "💆% 💆~♂!% 💆~♀!% 💇% 💇~♂!% 💇~♀!% 🚶% 🚶~♂!% 🚶~♀!% 🚶~➡!% 🚶~♀!~➡!% 🚶~♂!~➡!% 🧍% 🧍~♂!% 🧍~♀!% 🧎% 🧎~♂!% " +
  "🧎~♀!% 🧎~➡!% 🧎~♀!~➡!% 🧎~♂!~➡!% 🧑~🦯% 🧑~🦯~➡!% 👨~🦯% 👨~🦯~➡!% 👩~🦯% 👩~🦯~➡!% 🧑~🦼% 🧑~🦼~➡!% 👨~🦼% " +
  "👨~🦼~➡!% 👩~🦼% 👩~🦼~➡!% 🧑~🦽% 🧑~🦽~➡!% 👨~🦽% 👨~🦽~➡!% 👩~🦽% 👩~🦽~➡!% 🏃% 🏃~♂!% 🏃~♀!% 🏃~➡!% " +
  "🏃~♀!~➡!% 🏃~♂!~➡!% 🧑~🩰% 💃% 🕺% 🕴!% 👯 👯v 👯w 👯x 👯y 👯z 🧑v~🐰~🧑w 🧑v~🐰~🧑x 🧑v~🐰~🧑y 🧑v~🐰~🧑z " +
  "🧑w~🐰~🧑v 🧑w~🐰~🧑x 🧑w~🐰~🧑y 🧑w~🐰~🧑z 🧑x~🐰~🧑v 🧑x~🐰~🧑w 🧑x~🐰~🧑y 🧑x~🐰~🧑z 🧑y~🐰~🧑v 🧑y~🐰~🧑w " +
  "🧑y~🐰~🧑x 🧑y~🐰~🧑z 🧑z~🐰~🧑v 🧑z~🐰~🧑w 🧑z~🐰~🧑x 🧑z~🐰~🧑y 👯~♂! 👨v~🐰~👨w 👨v~🐰~👨x 👨v~🐰~👨y " +
  "👨v~🐰~👨z 👨w~🐰~👨v 👨w~🐰~👨x 👨w~🐰~👨y 👨w~🐰~👨z 👨x~🐰~👨v 👨x~🐰~👨w 👨x~🐰~👨y 👨x~🐰~👨z 👨y~🐰~👨v " +
  "👨y~🐰~👨w 👨y~🐰~👨x 👨y~🐰~👨z 👨z~🐰~👨v 👨z~🐰~👨w 👨z~🐰~👨x 👨z~🐰~👨y 👯v~♂! 👯w~♂! 👯x~♂! 👯y~♂! 👯z~♂! " +
  "👯~♀! 👩v~🐰~👩w 👩v~🐰~👩x 👩v~🐰~👩y 👩v~🐰~👩z 👩w~🐰~👩v 👩w~🐰~👩x 👩w~🐰~👩y 👩w~🐰~👩z 👩x~🐰~👩v " +
  "👩x~🐰~👩w 👩x~🐰~👩y 👩x~🐰~👩z 👩y~🐰~👩v 👩y~🐰~👩w 👩y~🐰~👩x 👩y~🐰~👩z 👩z~🐰~👩v 👩z~🐰~👩w 👩z~🐰~👩x " +
  "👩z~🐰~👩y 👯v~♀! 👯w~♀! 👯x~♀! 👯y~♀! 👯z~♀! 🧖% 🧖~♂!% 🧖~♀!% 🧗% 🧗~♂!% 🧗~♀!%|" +
  "🏇% ⛷! 🏂% 🏌!% 🏌!~♂!% 🏌!~♀!% 🏄% 🏄~♂!% 🏄~♀!% 🚣% 🚣~♂!% 🚣~♀!% 🏊% 🏊~♂!% 🏊~♀!% ⛹!% ⛹!~♂!% ⛹!~♀!% 🏋!% " +
  "🏋!~♂!% 🏋!~♀!% 🚴% 🚴~♂!% 🚴~♀!% 🚵% 🚵~♂!% 🚵~♀!% 🤸% 🤸~♂!% 🤸~♀!% 🤼 🤼v 🤼w 🤼x 🤼y 🤼z 🧑v~🫯~🧑w " +
  "🧑v~🫯~🧑x 🧑v~🫯~🧑y 🧑v~🫯~🧑z 🧑w~🫯~🧑v 🧑w~🫯~🧑x 🧑w~🫯~🧑y 🧑w~🫯~🧑z 🧑x~🫯~🧑v 🧑x~🫯~🧑w 🧑x~🫯~🧑y " +
  "🧑x~🫯~🧑z 🧑y~🫯~🧑v 🧑y~🫯~🧑w 🧑y~🫯~🧑x 🧑y~🫯~🧑z 🧑z~🫯~🧑v 🧑z~🫯~🧑w 🧑z~🫯~🧑x 🧑z~🫯~🧑y 🤼~♂! " +
  "👨v~🫯~👨w 👨v~🫯~👨x 👨v~🫯~👨y 👨v~🫯~👨z 👨w~🫯~👨v 👨w~🫯~👨x 👨w~🫯~👨y 👨w~🫯~👨z 👨x~🫯~👨v 👨x~🫯~👨w " +
  "👨x~🫯~👨y 👨x~🫯~👨z 👨y~🫯~👨v 👨y~🫯~👨w 👨y~🫯~👨x 👨y~🫯~👨z 👨z~🫯~👨v 👨z~🫯~👨w 👨z~🫯~👨x 👨z~🫯~👨y " +
  "🤼v~♂! 🤼w~♂! 🤼x~♂! 🤼y~♂! 🤼z~♂! 🤼~♀! 👩v~🫯~👩w 👩v~🫯~👩x 👩v~🫯~👩y 👩v~🫯~👩z 👩w~🫯~👩v 👩w~🫯~👩x " +
  "👩w~🫯~👩y 👩w~🫯~👩z 👩x~🫯~👩v 👩x~🫯~👩w 👩x~🫯~👩y 👩x~🫯~👩z 👩y~🫯~👩v 👩y~🫯~👩w 👩y~🫯~👩x 👩y~🫯~👩z " +
  "👩z~🫯~👩v 👩z~🫯~👩w 👩z~🫯~👩x 👩z~🫯~👩y 🤼v~♀! 🤼w~♀! 🤼x~♀! 🤼y~♀! 🤼z~♀! 🤽% 🤽~♂!% 🤽~♀!% 🤾% 🤾~♂!% " +
  "🤾~♀!% 🤹% 🤹~♂!% 🤹~♀!%|" +
  "🧘% 🧘~♂!% 🧘~♀!% 🛀% 🛌%|" +
  "🧑~🤝~🧑 🧑v~🤝~🧑v 🧑v~🤝~🧑w 🧑v~🤝~🧑x 🧑v~🤝~🧑y 🧑v~🤝~🧑z 🧑w~🤝~🧑v 🧑w~🤝~🧑w 🧑w~🤝~🧑x 🧑w~🤝~🧑y " +
  "🧑w~🤝~🧑z 🧑x~🤝~🧑v 🧑x~🤝~🧑w 🧑x~🤝~🧑x 🧑x~🤝~🧑y 🧑x~🤝~🧑z 🧑y~🤝~🧑v 🧑y~🤝~🧑w 🧑y~🤝~🧑x 🧑y~🤝~🧑y " +
  "🧑y~🤝~🧑z 🧑z~🤝~🧑v 🧑z~🤝~🧑w 🧑z~🤝~🧑x 🧑z~🤝~🧑y 🧑z~🤝~🧑z 👭 👭v 👭w 👭x 👭y 👭z 👩v~🤝~👩w 👩v~🤝~👩x " +
  "👩v~🤝~👩y 👩v~🤝~👩z 👩w~🤝~👩v 👩w~🤝~👩x 👩w~🤝~👩y 👩w~🤝~👩z 👩x~🤝~👩v 👩x~🤝~👩w 👩x~🤝~👩y 👩x~🤝~👩z " +
  "👩y~🤝~👩v 👩y~🤝~👩w 👩y~🤝~👩x 👩y~🤝~👩z 👩z~🤝~👩v 👩z~🤝~👩w 👩z~🤝~👩x 👩z~🤝~👩y 👫 👫v 👫w 👫x 👫y 👫z " +
  "👩v~🤝~👨w 👩v~🤝~👨x 👩v~🤝~👨y 👩v~🤝~👨z 👩w~🤝~👨v 👩w~🤝~👨x 👩w~🤝~👨y 👩w~🤝~👨z 👩x~🤝~👨v 👩x~🤝~👨w " +
  "👩x~🤝~👨y 👩x~🤝~👨z 👩y~🤝~👨v 👩y~🤝~👨w 👩y~🤝~👨x 👩y~🤝~👨z 👩z~🤝~👨v 👩z~🤝~👨w 👩z~🤝~👨x 👩z~🤝~👨y " +
  "👬 👬v 👬w 👬x 👬y 👬z 👨v~🤝~👨w 👨v~🤝~👨x 👨v~🤝~👨y 👨v~🤝~👨z 👨w~🤝~👨v 👨w~🤝~👨x 👨w~🤝~👨y 👨w~🤝~👨z " +
  "👨x~🤝~👨v 👨x~🤝~👨w 👨x~🤝~👨y 👨x~🤝~👨z 👨y~🤝~👨v 👨y~🤝~👨w 👨y~🤝~👨x 👨y~🤝~👨z 👨z~🤝~👨v 👨z~🤝~👨w " +
  "👨z~🤝~👨x 👨z~🤝~👨y 💏 💏v 💏w 💏x 💏y 💏z 🧑v~❤!~💋~🧑w 🧑v~❤!~💋~🧑x 🧑v~❤!~💋~🧑y 🧑v~❤!~💋~🧑z " +
  "🧑w~❤!~💋~🧑v 🧑w~❤!~💋~🧑x 🧑w~❤!~💋~🧑y 🧑w~❤!~💋~🧑z 🧑x~❤!~💋~🧑v 🧑x~❤!~💋~🧑w 🧑x~❤!~💋~🧑y 🧑x~❤!~💋~🧑z " +
  "🧑y~❤!~💋~🧑v 🧑y~❤!~💋~🧑w 🧑y~❤!~💋~🧑x 🧑y~❤!~💋~🧑z 🧑z~❤!~💋~🧑v 🧑z~❤!~💋~🧑w 🧑z~❤!~💋~🧑x 🧑z~❤!~💋~🧑y " +
  "👩~❤!~💋~👨 👩v~❤!~💋~👨v 👩v~❤!~💋~👨w 👩v~❤!~💋~👨x 👩v~❤!~💋~👨y 👩v~❤!~💋~👨z 👩w~❤!~💋~👨v 👩w~❤!~💋~👨w " +
  "👩w~❤!~💋~👨x 👩w~❤!~💋~👨y 👩w~❤!~💋~👨z 👩x~❤!~💋~👨v 👩x~❤!~💋~👨w 👩x~❤!~💋~👨x 👩x~❤!~💋~👨y 👩x~❤!~💋~👨z " +
  "👩y~❤!~💋~👨v 👩y~❤!~💋~👨w 👩y~❤!~💋~👨x 👩y~❤!~💋~👨y 👩y~❤!~💋~👨z 👩z~❤!~💋~👨v 👩z~❤!~💋~👨w 👩z~❤!~💋~👨x " +
  "👩z~❤!~💋~👨y 👩z~❤!~💋~👨z 👨~❤!~💋~👨 👨v~❤!~💋~👨v 👨v~❤!~💋~👨w 👨v~❤!~💋~👨x 👨v~❤!~💋~👨y 👨v~❤!~💋~👨z " +
  "👨w~❤!~💋~👨v 👨w~❤!~💋~👨w 👨w~❤!~💋~👨x 👨w~❤!~💋~👨y 👨w~❤!~💋~👨z 👨x~❤!~💋~👨v 👨x~❤!~💋~👨w 👨x~❤!~💋~👨x " +
  "👨x~❤!~💋~👨y 👨x~❤!~💋~👨z 👨y~❤!~💋~👨v 👨y~❤!~💋~👨w 👨y~❤!~💋~👨x 👨y~❤!~💋~👨y 👨y~❤!~💋~👨z 👨z~❤!~💋~👨v " +
  "👨z~❤!~💋~👨w 👨z~❤!~💋~👨x 👨z~❤!~💋~👨y 👨z~❤!~💋~👨z 👩~❤!~💋~👩 👩v~❤!~💋~👩v 👩v~❤!~💋~👩w 👩v~❤!~💋~👩x " +
  "👩v~❤!~💋~👩y 👩v~❤!~💋~👩z 👩w~❤!~💋~👩v 👩w~❤!~💋~👩w 👩w~❤!~💋~👩x 👩w~❤!~💋~👩y 👩w~❤!~💋~👩z 👩x~❤!~💋~👩v " +
  "👩x~❤!~💋~👩w 👩x~❤!~💋~👩x 👩x~❤!~💋~👩y 👩x~❤!~💋~👩z 👩y~❤!~💋~👩v 👩y~❤!~💋~👩w 👩y~❤!~💋~👩x 👩y~❤!~💋~👩y " +
  "👩y~❤!~💋~👩z 👩z~❤!~💋~👩v 👩z~❤!~💋~👩w 👩z~❤!~💋~👩x 👩z~❤!~💋~👩y 👩z~❤!~💋~👩z 💑 💑v 💑w 💑x 💑y 💑z " +
  "🧑v~❤!~🧑w 🧑v~❤!~🧑x 🧑v~❤!~🧑y 🧑v~❤!~🧑z 🧑w~❤!~🧑v 🧑w~❤!~🧑x 🧑w~❤!~🧑y 🧑w~❤!~🧑z 🧑x~❤!~🧑v 🧑x~❤!~🧑w " +
  "🧑x~❤!~🧑y 🧑x~❤!~🧑z 🧑y~❤!~🧑v 🧑y~❤!~🧑w 🧑y~❤!~🧑x 🧑y~❤!~🧑z 🧑z~❤!~🧑v 🧑z~❤!~🧑w 🧑z~❤!~🧑x 🧑z~❤!~🧑y " +
  "👩~❤!~👨 👩v~❤!~👨v 👩v~❤!~👨w 👩v~❤!~👨x 👩v~❤!~👨y 👩v~❤!~👨z 👩w~❤!~👨v 👩w~❤!~👨w 👩w~❤!~👨x 👩w~❤!~👨y " +
  "👩w~❤!~👨z 👩x~❤!~👨v 👩x~❤!~👨w 👩x~❤!~👨x 👩x~❤!~👨y 👩x~❤!~👨z 👩y~❤!~👨v 👩y~❤!~👨w 👩y~❤!~👨x 👩y~❤!~👨y " +
  "👩y~❤!~👨z 👩z~❤!~👨v 👩z~❤!~👨w 👩z~❤!~👨x 👩z~❤!~👨y 👩z~❤!~👨z 👨~❤!~👨 👨v~❤!~👨v 👨v~❤!~👨w 👨v~❤!~👨x " +
  "👨v~❤!~👨y 👨v~❤!~👨z 👨w~❤!~👨v 👨w~❤!~👨w 👨w~❤!~👨x 👨w~❤!~👨y 👨w~❤!~👨z 👨x~❤!~👨v 👨x~❤!~👨w 👨x~❤!~👨x " +
  "👨x~❤!~👨y 👨x~❤!~👨z 👨y~❤!~👨v 👨y~❤!~👨w 👨y~❤!~👨x 👨y~❤!~👨y 👨y~❤!~👨z 👨z~❤!~👨v 👨z~❤!~👨w 👨z~❤!~👨x " +
  "👨z~❤!~👨y 👨z~❤!~👨z 👩~❤!~👩 👩v~❤!~👩v 👩v~❤!~👩w 👩v~❤!~👩x 👩v~❤!~👩y 👩v~❤!~👩z 👩w~❤!~👩v 👩w~❤!~👩w " +
  "👩w~❤!~👩x 👩w~❤!~👩y 👩w~❤!~👩z 👩x~❤!~👩v 👩x~❤!~👩w 👩x~❤!~👩x 👩x~❤!~👩y 👩x~❤!~👩z 👩y~❤!~👩v 👩y~❤!~👩w " +
  "👩y~❤!~👩x 👩y~❤!~👩y 👩y~❤!~👩z 👩z~❤!~👩v 👩z~❤!~👩w 👩z~❤!~👩x 👩z~❤!~👩y 👩z~❤!~👩z 👨~👩~👦 👨~👩~👧 " +
  "👨~👩~👧~👦 👨~👩~👦~👦 👨~👩~👧~👧 👨~👨~👦 👨~👨~👧 👨~👨~👧~👦 👨~👨~👦~👦 👨~👨~👧~👧 👩~👩~👦 👩~👩~👧 " +
  "👩~👩~👧~👦 👩~👩~👦~👦 👩~👩~👧~👧 👨~👦 👨~👦~👦 👨~👧 👨~👧~👦 👨~👧~👧 👩~👦 👩~👦~👦 👩~👧 👩~👧~👦 " +
  "👩~👧~👧|" +
  "🗣! 👤 👥 🫂 👪 🧑~🧑~🧒 🧑~🧑~🧒~🧒 🧑~🧒 🧑~🧒~🧒 👣 🫆;" +
  "component:v w x y z|" +
  "🦰 🦱 🦳 🦲;" +
  "animals-nature:🐵 🐒 🦍 🦧 🐶 🐕 🦮 🐕~🦺 🐩 🦊 🦝 🐱 🐈 🐈~⬛ 🦁 🐯 🐅 🐆 🐴 🫎 🫏 🐎 🦄 🦓 🦌 🦬 🐮 🐂 🐃 🐄 " +
  "🐷 🐖 🐗 🐽 🐏 🐑 🐐 🐪 🐫 🦙 🦒 🐘 🦣 🦏 🦛 🐭 🐁 🐀 🐹 🐰 🐇 🐿! 🦫 🦔 🐻 🐻~❄! 🐨 🐼 🦥 🦦 🦨 🦘 🦡 🐾|" +
  "🦃 🐔 🐓 🐣 🐤 🐥 🐦 🐧 🕊! 🦅 🦆 🦢 🦉 🦤 🪶 🦩 🦚 🦜 🪽 🐦~⬛ 🪿 🐦~🔥|" +
  "🐸|" +
  "🐢 🦎 🦕 🦖|" +
  "🐳 🐋 🐬 🫍 🦭 🐟 🐠 🐡 🐙 🐚 🪸 🪼 🦀 🦞 🦐 🦑 🦪|" +
  "🐌 🦋 🫌 🐛 🐜 🐝 🪲 🐞 🦗|" +
  "💐 🌸 💮 🪷 🏵! 🌹 🥀 🌺 🌻 🌼 🌷 🪻|" +
  "🌱 🪴 🌲 🌳 🌴 🌵 🌾 🌿 ☘! 🍀 🍁 🍂 🍃 🪹 🪺 🍄 🪾;" +
  "food-drink:🍇 🍈 🍉 🍊 🍋 🍋~🟩 🍌 🍍 🥭 🍎 🍏 🍐 🍒 🍓 🫐 🥝 🍅 🫒 🥥|" +
  "🥑 🥔 🥕 🌽 🌶! 🫑 🥒 🫝 🥬 🥦 🧄 🧅 🥜 🫘 🌰 🫚 🫛 🍄~🟫 🫜|" +
  "🍞 🥐 🥖 🫓 🥨 🥯 🥞 🧇 🧀 🍖 🍗 🥩 🥓 🍔 🍟 🍕 🌭 🥪 🌮 🌯 🫔 🥙 🧆 🥚 🍳 🥘 🍲 🫕 🥣 🥗 🍿 🧈 🧂 🥫|" +
  "🍱 🍘 🍙 🍚 🍛 🍜 🍝 🍠 🍢 🍣 🍤 🍥 🥮 🍡 🥟 🥠 🥡|" +
  "🍦 🍧 🍨 🍩 🍪 🎂 🍰 🧁 🥧 🍫 🍬 🍭 🍮 🍯|" +
  "🍼 🥛 ☕ 🫖 🍵 🫗 🥤 🧋 🧃 🧉 🧊|" +
  "🥢 🍽! 🍴 🥄 🫙 🏺;" +
  "travel-places:🌍 🌎 🌏 🌐 🗺! 🗾 🧭|" +
  "🏔! ⛰! 🗻 🏕! 🏖! 🏜! 🏝! 🏞!|" +
  "🏟! 🏛! 🏗! 🧱 🪨 🪵 🛖 🏘! 🏠 🏡 🏢 🏣 🏤 🏥 🏦 🏨 🏪 🏫 🏬 🏭 🏯 🏰 💒 🗼 🗽|" +
  "⛪ 🕌 🛕 🕍 ⛩! 🕋|" +
  "⛲ ⛺ 🌁 🌃 🏙! 🌄 🌅 🌆 🌇 🌉 ♨! 🎠 🛝 🎡 🎢 💈 🎪|" +
  "🚂 🚃 🚄 🚅 🚆 🚇 🚈 🚉 🚊 🚝 🚞 🚋 🚌 🚍 🚎 🚐 🚑 🚒 🚓 🚔 🚕 🚖 🚗 🚘 🚙 🛻 🚚 🚛 🚜 🏎! 🏍! 🛵 🦽 🦼 🛺 🚲 " +
  "🛴 🛹 🛼 🚏 🛣! 🛤! 🛢! ⛽ 🛞 🚨 🚥 🚦 🛑|" +
  "🛙 ⚓ 🛟 ⛵ 🛶 🚤 🛳! ⛴! 🛥! 🚢|" +
  "✈! 🛩! 🛫 🛬 🪂 💺 🚁 🚟 🚠 🚡 🛰! 🚀 🛸|" +
  "🛎! 🧳|" +
  "⌛ ⏳ ⌚ ⏰ ⏱! ⏲! 🕰! 🕛 🕧 🕐 🕜 🕑 🕝 🕒 🕞 🕓 🕟 🕔 🕠 🕕 🕡 🕖 🕢 🕗 🕣 🕘 🕤 🕙 🕥 🕚 🕦|" +
  "🌑 🌒 🌓 🌔 🌕 🌖 🌗 🌘 🌙 🌚 🌛 🌜 🌡! ☀! 🌝 🌞 🪐 ⭐ 🌟 🌠 🌌 ☁! ⛅ ⛈! 🌤! 🌥! 🌦! 🌧! 🌨! 🌩! 🌫! 🌬! 🌀 🌈 🌂 " +
  "☂! ☔ ⛱! ❄! ☃! ⛄ ☄! 🪋 🔥 💧 🌊;" +
  "activities:🎃 🎄 🎆 🎇 🧨 ✨ 🎈 🎉 🎊 🎋 🎍 🎎 🎏 🎐 🎑 🧧 🎀 🎁 🎗! 🎟! 🎫|" +
  "🎖! 🏆 🏅 🥇 🥈 🥉|" +
  "⚽ ⚾ 🥎 🏀 🏐 🏈 🏉 🎾 🥏 🎳 🏏 🏑 🏒 🥍 🏓 🏸 🥋 🥅 ⛳ ⛸! 🎣 🤿 🎽 🎿 🛷 🥌|" +
  "🎯 🪀 🪁 🎱 🔮 🪄 🎮 🕹! 🎲 🧩 🧸 🪅 🪩 🪆 ♠! ♥! ♦! ♣! ♟! 🃏 🀄 🎴|" +
  "🎭 🖼! 🎨 🧵 🪡 🧶 🪢;" +
  "objects:👓 🕶! 🥽 🥼 🦺 👔 👕 👖 🧣 🧤 🧥 🧦 👗 👘 🥻 🩱 🩲 🩳 👙 👚 🪭 👛 👜 👝 🛍! 🎒 🩴 👞 👟 🥾 🥿 👠 👡 🩰 " +
  "👢 🪮 👑 👒 🎩 🎓 🧢 🪖 ⛑! 📿 💄 💍 💎|" +
  "🔇 🔈 🔉 🔊 📢 📣 📯 🔔 🔕|" +
  "🎼 🎵 🎶 🎙! 🎚! 🎛! 🎤 🎧 📻|" +
  "🎷 🎺 🪊 🪗 🎸 🎹 🎻 🪕 🥁 🪘 🪇 🪈 🪉|" +
  "📱 📲 ☎! 📞 📟 📠|" +
  "🔋 🪫 🔌 💻 🖥! 🖨! ⌨! 🖱! 🖲! 💽 💾 💿 📀 🧮|" +
  "🎥 🎞! 📽! 🎬 📺 📷 📸 📹 📼 🔍 🔎 🕯! 💡 🔦 🏮 🪔|" +
  "📔 📕 📖 📗 📘 📙 📚 📓 📒 📃 📜 📄 📰 🗞! 📑 🔖 🏷!|" +
  "🪙 💰 🪎 💴 💵 💶 💷 💸 💳 🧾 💹|" +
  "✉! 📧 📨 📩 📤 📥 📦 📫 📪 📬 📭 📮 🗳!|" +
  "✏! ✒! 🖋! 🖊! 🖌! 🖍! 📝 🪌|" +
  "💼 📁 📂 🗂! 📅 📆 🗒! 🗓! 📇 📈 📉 📊 📋 📎 🖇! 📏 📐 ✂! 🗃! 🗄! 🗑!|" +
  "🔒 🔓 🔏 🔐 🔑 🗝!|" +
  "🪍 🔨 ⛏! ⚒! 🛠! 🪃 🛡! 🪚 🔧 🪛 🔩 ⚙! 🗜! ⚖! 🦯 🔗 ⛓!~💥 ⛓! 🪝 🧰 🧲 🪜 🪏|" +
  "⚗! 🧪 🧫 🧬 🔬 🔭 📡|" +
  "🩹 🩼 🩺|" +
  "🚪 🛗 🪞 🪟 🛏! 🛋! 🪑 🚽 🪠 🚿 🛁 🪤 🪒 🧴 🧷 🧹 🧺 🧻 🪣 🧼 🫧 🪥 🧽 🧯 🛒|" +
  "🧿 🪬 🗿 🪧 🪪;" +
  "symbols:🏧 🚮 🚰 ♿ 🚹 🚺 🚻 🚼 🚾 🛂 🛃 🛄 🛅|" +
  "🚸 ⛔ 🚫 🚳 🚯 🚱 🚷 📵|" +
  "⬆! ↗! ➡! ↘! ⬇! ↙! ⬅! ↖! ↕! ↔! ↩! ↪! ⤴! ⤵! 🔃 🔄 🔙 🔚 🔛 🔜 🔝|" +
  "🛐 ⚛! 🕉! ✡! ☸! ☯! ✝! ☦! ☪! ☮! 🕎 🔯 🪯|" +
  "♈ ♉ ♊ ♋ ♌ ♍ ♎ ♏ ♐ ♑ ♒ ♓ ⛎|" +
  "🔀 🔁 🔂 ▶! ⏩ ⏭! ⏯! ◀! ⏪ ⏮! 🔼 ⏫ 🔽 ⏬ ⏸! ⏹! ⏺! ⏏! 🎦 🔅 🔆 📶 🛜 📳 📴|" +
  "♀! ♂! ⚧!|" +
  "✖! ➕ ➖ ➗ 🟰 ♾!|" +
  "‼! ⁉! ❓ ❔ ❕ ❗ 〰!|" +
  "💱 💲|" +
  "⚕! ♻! ⚜! 🔱 📛 🔰 ⭕ ✅ ☑! ✔! ❌ ❎ ➰ ➿ 〽! ✳! ✴! ❇! ©! ®! ™! 🫟|" +
  "#!⃣ *!⃣ 0!⃣ 1!⃣ 2!⃣ 3!⃣ 4!⃣ 5!⃣ 6!⃣ 7!⃣ 8!⃣ 9!⃣ 🔟|" +
  "🔠 🔡 🔢 🔣 🔤 🅰! 🆎 🅱! 🆑 🆒 🆓 ℹ! 🆔 Ⓜ! 🆕 🆖 🅾! 🆗 🅿! 🆘 🆙 🆚 🈁 🈂! 🈷! 🈶 🈯 🉐 🈹 🈚 🈲 🉑 🈸 🈴 🈳 " +
  "㊗! ㊙! 🈺 🈵|" +
  "🔴 🟠 🟡 🟢 🔵 🟣 🟤 ⚫ ⚪ 🟥 🟧 🟨 🟩 🟦 🟪 🟫 ⬛ ⬜ ◼! ◻! ◾ ◽ ▪! ▫! 🔶 🔷 🔸 🔹 🔺 🔻 💠 🔘 🔳 🔲;" +
  "flags:🏁 🚩 🎌 🏴 🏳! 🏳!~🌈 🏳!~⚧!|" +
  "AC AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY " +
  "BZ CA CC CD CF CG CH CI CK CL CM CN CO CP CQ CR CU CV CW CX CY CZ DE DG DJ DK DM DO DZ EA EC EE EG EH ER ES ET " +
  "EU FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU IC ID IE IL IM " +
  "IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF " +
  "MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK " +
  "PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TA TC " +
  "TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM UN US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW|" +
  "🏴󠁧󠁢󠁥󠁮󠁧󠁿 🏴󠁧󠁢󠁳󠁣󠁴󠁿 🏴󠁧󠁢󠁷󠁬󠁳󠁿";

const TAU = Math.PI * 2;
function rand(low, high) {
  return low + Math.random() * (high - low);
}
function randInt(low, high) {
  return Math.floor(rand(low, high + 1));
}
function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}
function shuffle(list) {
  const shuffled = list.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = t;
  }
  return shuffled;
}
function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}
