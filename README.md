# toybox

A collection of simple HTML toys. Tap the screen and something fun happens.

**Play with them at <https://my-toybox.netlify.app/>**

## The toys

| Toy | What it does |
|---|---|
| [typewriter](https://my-toybox.netlify.app/typewriter/) | Types out phrases by itself, with a different key sound for each one |
| [wobblefish](https://my-toybox.netlify.app/wobblefish/) | An aquarium: tap the fish to hear them, or the water for bubbles |
| [moonpickle](https://my-toybox.netlify.app/moonpickle/) | Colorful effects with sounds, and a new effect every minute |
| [turbosnail](https://my-toybox.netlify.app/turbosnail/) | A creature party: every tap brings a creature or a reaction |
| [noodlebot](https://my-toybox.netlify.app/noodlebot/) | A music garden: every tap plants a shape that joins the song |
| [zapwaffle](https://my-toybox.netlify.app/zapwaffle/) | Big scenes that every tap moves a step closer to a happy finale |
| [disconewt](https://my-toybox.netlify.app/disconewt/) | Drops stuff that bounces and piles up until the screen clears |
| [emoji-toy](https://my-toybox.netlify.app/emoji-toy/) | Every tap pops out an emoji, and many act like themselves: dogs fetch, bees visit flowers |

Each toy waits for a first tap before it makes any sound, because browsers require one. Most then carry on by themselves when nobody is tapping, and several ignore a hand resting on the screen.

## Running them locally

There is nothing to install or build. From this folder, run:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open <http://localhost:8000/>.

## How they're made

- Each toy is a single `index.html` in its own folder, with its styles and JavaScript inside. There are no libraries.
  The exception is emoji-toy, whose JavaScript is split into ten files, listed at the top of its `index.html`.
  It also has an optional formatting and lint setup for working on the code: in `emoji-toy`, run `npm install`, then `npm run lint`.
- Pictures are drawn in the page and sounds are made live with the Web Audio API, so there are no image or sound files.
- Most toys have settings such as volume and timing near the top of their script, with a comment on each.

To add a toy, make a folder with an `index.html` in it, then add a link to the list in the main [`index.html`](index.html).
