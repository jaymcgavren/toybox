// emoji-toy: The emoji themselves: the list, which ones the device can draw, the deck they are dealt
// from, and their pictures.
//
// Contents, in order: Reading the list; Can this device draw it?; The deck; Pictures of the emoji,
// drawn once and kept.
"use strict";

// ==================================================================
//  THE EMOJI
//  Groups are separated by ";", families by "|", emoji by " ". In an
//  emoji, A-Z stand for the flag letters, "~" for the joiner, "!" for
//  the emoji style mark, v-z for the five skin tones, and a "%" at the
//  end for "this one and its five skin tones".
// ==================================================================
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

const TONES = ["\uD83C\uDFFB", "\uD83C\uDFFC", "\uD83C\uDFFD", "\uD83C\uDFFE", "\uD83C\uDFFF"];
function decode(packed) {
  let out = "";
  for (let i = 0; i < packed.length; i++) {
    const code = packed.charCodeAt(i);
    const character = packed[i];
    if (code >= 65 && code <= 90) {
      out += String.fromCodePoint(0x1f1e6 + code - 65);
    } else if (character === "~") {
      out += "\u200D";
    } else if (character === "!") {
      out += "\uFE0F";
    } else if (code >= 118 && code <= 122) {
      out += TONES[code - 118];
    } else {
      out += character;
    }
  }
  return out;
}
function withTones(glyph) {
  const codePoints = Array.from(glyph);
  const first = codePoints[0];
  let rest = codePoints.slice(1);
  if (rest[0] === "\uFE0F") {
    rest = rest.slice(1);
  }
  return TONES.map((t) => {
    return first + t + rest.join("");
  });
}
const ALL = [];
const FAMILIES = []; // ALL[i] = { glyph, family }; FAMILIES[family] = { group, items: [i...] }
function load(text) {
  text.split(";").forEach((part) => {
    const at = part.indexOf(":");
    const group = part.slice(0, at);
    part
      .slice(at + 1)
      .split("|")
      .forEach((familyText) => {
        const key = `${group}/${FAMILIES.length}`;
        const family = { group, items: [] };
        familyText.split(" ").forEach((item) => {
          const tones = item.charAt(item.length - 1) === "%";
          const glyph = decode(tones ? item.slice(0, -1) : item);
          const list = tones ? [glyph].concat(withTones(glyph)) : [glyph];
          list.forEach((x) => {
            family.items.push(ALL.length);
            ALL.push({ glyph: x, family: FAMILIES.length });
          });
        });
        FAMILIES.push(family);
      });
  });
}
load(KEPT);

// Each group has a color, a way of moving and a voice. Now and then an
// emoji moves one of its group's "more" ways instead (see MOVES); flags
// always parade.
const GROUPS = {
  "smileys-emotion": {
    background: [58, 30, 92],
    dot: "#ffd84a",
    move: "float",
    voice: "boing",
    more: ["jelly", "shiver", "peek", "teleport", "bubble"],
  },
  "people-body": {
    background: [28, 56, 96],
    dot: "#ffb38a",
    move: "dance",
    voice: "kalimba",
    more: ["spring", "flip", "tumble", "peek"],
  },
  "component": {
    background: [60, 44, 36],
    dot: "#f0c090",
    move: "float",
    voice: "kalimba",
    more: ["jelly", "teleport"],
  },
  "animals-nature": {
    background: [24, 74, 44],
    dot: "#9be86b",
    move: "hop",
    voice: "chirp",
    more: ["leaf", "worm", "magnet"],
  },
  "food-drink": {
    background: [92, 44, 26],
    dot: "#ff8f5a",
    move: "bounce",
    voice: "pluck",
    more: ["jelly", "tumble", "skip", "drain"],
  },
  "travel-places": {
    background: [26, 44, 100],
    dot: "#7ac8ff",
    move: "zoom",
    voice: "toot",
    more: ["rocket", "orbit", "balloon", "eight"],
  },
  "activities": {
    background: [80, 26, 80],
    dot: "#ff7ad9",
    move: "spin",
    voice: "bell",
    more: ["boomerang", "balloon", "skip", "flip", "zigzag"],
  },
  "objects": {
    background: [66, 62, 28],
    dot: "#ffe07a",
    move: "swing",
    voice: "block",
    more: ["pendulum", "magnet", "spring", "teleport"],
  },
  "symbols": {
    background: [22, 74, 80],
    dot: "#7affef",
    move: "pulse",
    voice: "glass",
    more: ["bubble", "orbit", "eight", "drain", "zigzag", "teleport"],
  },
  "flags": { background: [84, 28, 34], dot: "#ffffff", move: "wave", voice: "fanfare" },
};
function groupOf(i) {
  return GROUPS[FAMILIES[ALL[i].family].group] || GROUPS["smileys-emotion"];
}

// ---- Can this device draw it? ----
// A color emoji looks the same whatever the fill color; a missing one
// (an empty box or a plain outline) takes the fill color. A joined
// emoji the device doesn't know comes out as its parts side by side.
const probe = document.createElement("canvas");
const probeCtx = probe.getContext("2d", { willReadFrequently: true });
probe.width = probe.height = 40;
let referenceWidth = 0;
const drawableMemo = new Map();
let skipped = 0;
function looks(glyph, color) {
  probeCtx.clearRect(0, 0, 40, 40);
  probeCtx.fillStyle = color;
  probeCtx.fillText(glyph, 20, 20);
  return probeCtx.getImageData(0, 0, 40, 40).data;
}
function drawable(i) {
  if (drawableMemo.has(i)) {
    return drawableMemo.get(i);
  }
  const glyph = ALL[i].glyph;
  probeCtx.font = `30px ${FONT}`;
  probeCtx.textAlign = "center";
  probeCtx.textBaseline = "middle";
  if (!referenceWidth) {
    referenceWidth = probeCtx.measureText("\uD83D\uDE00").width || 30;
  }
  let ok = probeCtx.measureText(glyph).width < referenceWidth * 1.4;
  if (ok) {
    const redPixels = looks(glyph, "#ff0000");
    const bluePixels = looks(glyph, "#0000ff");
    let same = true;
    let ink = false;
    for (let k = 0; k < redPixels.length; k += 4) {
      if (redPixels[k + 3] > 20) {
        ink = true;
      }
      if (Math.abs(redPixels[k] - bluePixels[k]) > 40 || Math.abs(redPixels[k + 2] - bluePixels[k + 2]) > 40) {
        same = false;
        break;
      }
    }
    ok = same && ink;
  }
  drawableMemo.set(i, ok);
  if (!ok) {
    skipped++;
  }
  return ok;
}

// ---- The deck ----
// Every emoji turns up once before any comes round again. A family with
// more still to show is picked more often, but not in full proportion,
// so the families with skin tones don't crowd out the rest.
// Count only what the families hold: ALL also holds the letter tiles,
// which no family deals, so counting them would never start a new round.
const DECK = FAMILIES.reduce((total, family) => {
  return total + family.items.length;
}, 0);
let unseen = FAMILIES.map((family) => {
  return shuffle(family.items);
});
let left = DECK;
let rounds = 0;
const shown = new Set();
function newRound() {
  unseen = FAMILIES.map((family) => {
    return shuffle(family.items);
  });
  left = DECK;
  rounds++;
}
let lastGroup = "";
function pickFamily() {
  if (left <= 0) {
    newRound();
  }
  const weights = unseen.map((remaining) => {
    return Math.sqrt(remaining.length);
  });
  const total = weights.reduce((sum, weight) => {
    return sum + weight;
  }, 0);
  let family;
  for (let tries = 0; tries < 3; tries++) {
    let roll = Math.random() * total;
    family = 0;
    for (; family < weights.length - 1; family++) {
      roll -= weights[family];
      if (roll < 0) {
        break;
      }
    }
    if (!unseen[family].length) {
      continue;
    }
    if (FAMILIES[family].group !== lastGroup || tries === 2) {
      lastGroup = FAMILIES[family].group;
      return family;
    }
  }
  for (family = 0; family < unseen.length; family++) {
    if (unseen[family].length) {
      return family;
    }
  }
  return 0;
}
// The next emoji of the family that this device can draw, or -1.
function draw(family, fresh) {
  while (unseen[family].length) {
    const i = unseen[family].pop();
    left--;
    if (drawable(i)) {
      shown.add(i);
      return i;
    }
  }
  if (fresh) {
    return -1;
  }
  // The family has shown all it has this round: an old one will do.
  const ok = FAMILIES[family].items.filter((j) => {
    return drawableMemo.get(j);
  });
  return ok.length ? pick(ok) : -1;
}
function next() {
  for (let tries = 0; tries < 50; tries++) {
    const family = pickFamily();
    const i = draw(family, true);
    if (i >= 0) {
      return i;
    }
  }
  return 0;
}

// ---- Pictures of the emoji, drawn once and kept ----
const sprites = new Map();
function sprite(i, pixels) {
  pixels = Math.max(16, Math.min(MAX_PIXELS, Math.round(pixels / 8) * 8));
  const key = `${i}|${pixels}`;
  let picture = sprites.get(key);
  // most recent last
  if (picture) {
    sprites.delete(key);
    sprites.set(key, picture);
    return picture;
  }
  picture = document.createElement("canvas");
  picture.width = picture.height = Math.ceil(pixels * 1.25);
  const pictureCtx = picture.getContext("2d");
  pictureCtx.font = `${pixels}px ${FONT}`;
  pictureCtx.textAlign = "center";
  pictureCtx.textBaseline = "middle";
  pictureCtx.fillStyle = "#000000";
  pictureCtx.fillText(ALL[i].glyph, picture.width / 2, picture.height / 2 + pixels * 0.04);
  sprites.set(key, picture);
  // forget the oldest
  if (sprites.size > 120) {
    sprites.delete(sprites.keys().next().value);
  }
  return picture;
}
