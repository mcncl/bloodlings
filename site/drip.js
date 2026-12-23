// The mascot on the home page drips blood now and then. The blood hits what is below it on the page.
// Blood does the work: site/drip.blood, compiled to bloodlings.wasm, moves the drops. This file draws them.

import { pokeable } from "./poke.js";

const DROPS = 24;
const DROP = 6; // x, y, x speed, y speed, radius, and the box that the drop runs down, or -1
const SIZE = 7.5; // The radius of a new drop.
const HAND = { x: 0.768, y: 0.648, radius: 0.061 }; // The mascot's hand, as a part of the picture.
const SWELL = 1800; // How long a drop takes to pull away from the hand, in milliseconds.
const REACH = 200; // How far to each side of the mascot's drop to look for things to hit.
const STAIN_LIFE = 5000;

const mascot = document.querySelector(".hero img");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
if (mascot && !calm.matches) start().catch((e) => console.warn("bloodlings: the mascot does not drip", e));

async function start() {
  const url = new URL("bloodlings.wasm", import.meta.url);
  const { instance } = await WebAssembly.instantiateStreaming(fetch(url), {});
  const blood = instance.exports;
  blood.__wasm_call_ctors?.();
  await mascot.decode();

  const body = document.body;
  body.style.position = "relative";
  pokeable(mascot, blood, calm);
  const layer = add(body, "svg", { class: "blood", "aria-hidden": "true" });
  const shapes = Array.from({ length: DROPS }, () => {
    const g = add(layer, "g", { visibility: "hidden" });
    clay(g);
    return g;
  });
  // The drop that still belongs to the hand: a neck of clay, and the drop on its end.
  const defs = add(layer, "defs", {});
  const fade = add(defs, "linearGradient", { id: "blood-neck", gradientUnits: "userSpaceOnUse", x1: 0, x2: 0 });
  add(fade, "stop", { offset: 0, "stop-color": "#a32222" });
  add(fade, "stop", { offset: 0.35, "stop-color": "#b02a29", "stop-opacity": 0.9 });
  add(fade, "stop", { offset: 1, "stop-color": "#d0403a", "stop-opacity": 0 });
  const below = add(add(defs, "clipPath", { id: "blood-hand" }), "path", {});
  const birth = add(layer, "g", { "clip-path": "url(#blood-hand)", visibility: "hidden" });
  const bud = add(birth, "g", {});
  clay(bud);
  const neck = add(birth, "path", { fill: "url(#blood-neck)" });
  const stains = new Array(DROPS).fill(null);

  const drops = blood.blood_alloc(DROPS * DROP * 4, 16) >>> 0;
  const state = () => new Float32Array(blood.memory.buffer, drops, DROPS * DROP);
  state().fill(0);
  const fallSpeed = new Array(DROPS).fill(0);
  let surfaces = []; // What the drops can hit, as [left, top, right, bottom] on the page.
  let boxes = 0; // The same numbers in Blood's memory.
  let clips = 0;
  let width = body.clientWidth;
  let last = 0;

  // A new width moves the text, so the old stains would hang in the air.
  new ResizeObserver(() => {
    if (body.clientWidth === width) return;
    width = body.clientWidth;
    state().fill(0);
    stains.fill(null);
    for (const stain of layer.querySelectorAll(".stain")) stain.remove();
  }).observe(body);
  wait(1500);

  function wait(ms) {
    setTimeout(() => {
      const { top, bottom } = mascot.getBoundingClientRect();
      if (calm.matches || document.hidden || bottom < 0 || top > innerHeight) wait(2000);
      else swell();
    }, ms);
  }

  // Let a part of the hand swell, sag and pinch off. The clip hides what is still inside the hand.
  function swell() {
    const begin = performance.now();
    requestAnimationFrame(function grow(now) {
      const part = Math.min(Math.max(now - begin, 0) / SWELL, 1);
      const picture = mascot.getBoundingClientRect();
      const page = body.getBoundingClientRect();
      const x = picture.left - page.left + picture.width * HAND.x;
      const middle = picture.top - page.top + picture.height * HAND.y;
      const radius = picture.width * HAND.radius;
      const edge = middle + radius;
      below.setAttribute("d", `M${x - radius} ${middle}A${radius} ${radius} 0 0 0 ${x + radius} ${middle}V${middle + 99}H${x - radius}Z`);

      const size = SIZE * Math.sin(Math.min(part / 0.6, 1) * Math.PI / 2);
      const sag = Math.max(0, (part - 0.5) * 2) ** 2;
      const y = edge + size * 0.5 + SIZE * 1.4 * sag;
      birth.setAttribute("visibility", "visible");
      if (part < 1) {
        place(bud, x, y, size, 0, 1);
        const joined = 1 - sag;
        stretch(x, edge, y + size * 0.3 * joined - size * 0.7 * sag, size * (0.7 + 0.7 * joined), size * (0.12 + 0.86 * joined), size * (0.5 + 0.44 * joined));
        requestAnimationFrame(grow);
        return;
      }
      place(bud, x, y, 0, 0, 1);
      retract(x, edge);
      findBoxes(page, x);
      state().set([x, y, 0, 0, SIZE, -1]);
      last = now;
      requestAnimationFrame(draw);
    });
  }

  // The neck of clay, from the hand to the drop. It has the hand's shade at the top and fades into the drop.
  // The last three numbers are half widths: at the hand, at the narrow part, and at the drop.
  function stretch(x, top, bottom, a, b, c) {
    const from = top - 3;
    const mid = top + (bottom - top) * 0.45;
    fade.setAttribute("y1", top - 1);
    fade.setAttribute("y2", bottom);
    neck.setAttribute("d", `M${x - a} ${from}Q${x - b} ${top} ${x - b} ${mid}L${x - c} ${bottom}`
      + `H${x + c}L${x + b} ${mid}Q${x + b} ${top} ${x + a} ${from}Z`);
  }

  // After the drop goes, the hand takes back what is left of the neck.
  function retract(x, edge) {
    const begin = performance.now();
    requestAnimationFrame(function shrink(now) {
      const left = 1 - Math.max(now - begin, 0) / 250;
      if (left <= 0) {
        birth.setAttribute("visibility", "hidden");
        return;
      }
      const a = SIZE * 0.7;
      fade.setAttribute("y2", edge + SIZE * 2);
      neck.setAttribute("d", `M${x - a} ${edge - 4}Q${x} ${edge} ${x} ${edge + SIZE * 0.7 * left}Q${x} ${edge} ${x + a} ${edge - 4}Z`);
      requestAnimationFrame(shrink);
    });
  }

  function findBoxes(page, x) {
    if (boxes) blood.blood_free(boxes, surfaces.length * 16);
    surfaces = obstacles(page.left + x - REACH, page.left + x + REACH)
      .map(([l, t, r, b]) => [l - page.left, t - page.top, r - page.left, b - page.top]);
    boxes = blood.blood_alloc(surfaces.length * 16, 16) >>> 0;
    new Float32Array(blood.memory.buffer, boxes, surfaces.length * 4).set(surfaces.flat());
  }

  function draw(now) {
    const step = Math.min((now - last) / 1000, 0.033);
    last = now;
    blood.bl_drip(drops, DROPS * DROP, boxes, surfaces.length * 4, step, Math.random(), body.clientHeight);

    const all = state();
    let live = false;
    for (let i = 0; i < DROPS; i++) {
      const [x, y, vx, vy, size, box] = all.subarray(i * DROP, (i + 1) * DROP);
      const runs = size > 0 && box >= 0;
      live ||= size > 0;
      if (runs) {
        stains[i] ??= splat(x, y, size, fallSpeed[i] > 150);
        stains[i].follow(y, size);
      } else if (stains[i]) {
        dry(stains[i].stain);
        stains[i] = null;
      }
      fallSpeed[i] = vy;
      const speed = Math.hypot(vx, vy);
      const angle = runs || speed < 1 ? 0 : (Math.atan2(-vx, vy) * 180) / Math.PI;
      place(shapes[i], x, y, size, angle, 1 + Math.min(speed / 1500, 0.5));
    }
    if (live) requestAnimationFrame(draw);
    else wait(4000 + Math.random() * 5000);
  }

  function place(shape, x, y, size, angle, stretch) {
    shape.setAttribute("visibility", size > 0 ? "visible" : "hidden");
    shape.setAttribute("transform", `translate(${x} ${y}) rotate(${angle}) scale(${size / stretch ** 0.5} ${size * stretch})`);
  }

  // The mark on a top edge, with a trail that follows the drop down. A hard landing adds spots,
  // and a second, shorter trail if the drop is big. The clip keeps the mark on the letters and boxes.
  function splat(x, y, size, hard) {
    const stain = add(layer, "g", { class: "stain" });
    layer.prepend(stain);
    const id = `blood-${clips++}`;
    add(add(stain, "clipPath", { id }), "path", { d: outline(x, y, size) });
    stain.setAttribute("clip-path", `url(#${id})`);
    for (let i = 0; hard && i < size - 2; i++) {
      const side = (Math.random() - 0.5) * size * 7;
      add(stain, "circle", { cx: x + side, cy: y + Math.random() * size, r: size * (0.1 + Math.random() * 0.16) });
    }
    const trail = relief(stain);
    const second = hard && size > 3.5 && relief(stain);
    const side = (Math.random() < 0.5 ? -1 : 1) * size * (0.9 + Math.random() * 0.5);
    const most = size * (1.5 + Math.random() * 2);
    const follow = (to, now) => {
      trail(run(x, y, size, to - y, now));
      if (second) second(run(x + side, y, size * 0.55, Math.min((to - y) * 0.5, most), size * 0.5));
    };
    return { stain, follow };
  }

  // The surfaces near a mark that starts at (x, y). Blood stands a little above each top edge.
  function outline(x, y, size) {
    const landed = surfaces.filter(([l, t, r, b]) => l <= x && x <= r && t <= y + 0.1 && b > y);
    const end = Math.max(y + size * 4, ...landed.map(([, , , b]) => b));
    return surfaces
      .filter(([l, t, r, b]) => r > x - size * 4 && l < x + size * 4 && b > y - size && t < end)
      .map(([l, t, r, b]) => `M${l - 0.1} ${t - size * 0.25}H${r + 0.1}V${b}H${l - 0.1}Z`)
      .join("");
  }
}

// The outline of a mark: a low dome on the edge, which narrows into a trail with a round end.
function run(x, y, size, length, now) {
  const wide = size * 1.8;
  const neck = size * 0.4;
  const end = now * 0.42;
  const k = Math.min(size * 1.8, length);
  return `M${x - wide} ${y}C${x - wide} ${y - size * 0.6} ${x + wide} ${y - size * 0.6} ${x + wide} ${y}`
    + `C${x + wide} ${y + size * 0.5} ${x + neck} ${y + k * 0.3} ${x + neck} ${y + k}L${x + end} ${y + length}`
    + `A${end} ${end} 0 0 1 ${x - end} ${y + length}L${x - neck} ${y + k}`
    + `C${x - neck} ${y + k * 0.3} ${x - wide} ${y + size * 0.5} ${x - wide} ${y}Z`;
}

// The picture of a drop in the mascot's clay. Its round part has a radius of 1, and its middle is at (0, 0).
function clay(parent) {
  add(parent, "image", { href: "drop.png", x: -1, y: -1.67, width: 2, height: 2.77, preserveAspectRatio: "none" });
}

// A shape with the mascot's light: a warm left edge and a dark right edge. Returns a function that sets its outline.
function relief(parent) {
  const layers = [["dark", 0.7], ["light", -0.7], ["", 0]].map(([name, x]) =>
    add(parent, "path", { class: name, transform: `translate(${x} 0)` }));
  return (d) => { for (const path of layers) path.setAttribute("d", d); };
}

function dry(stain) {
  setTimeout(() => { stain.style.opacity = 0; }, STAIN_LIFE);
  setTimeout(() => stain.remove(), STAIN_LIFE + 3000);
}

function add(parent, name, attributes) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return parent.appendChild(node);
}

// What a drop can hit between two sides, as [left, top, right, bottom]: the strokes of the text, and each box.
function obstacles(from, to) {
  const solid = [...document.querySelectorAll(".button, .note, main > pre, .card, footer")].flatMap(box);
  const text = [...document.querySelectorAll("h1, .hero p:not(.actions), main > h2, main > p:not(.note)")]
    .flatMap((el) => strokes(el, from, to));
  return [...text, ...solid].filter(([left, , right]) => right > from && left < to);
}

// A box, with a thin strip for each pixel of its round corners.
function box(el) {
  const { left, top, right, bottom } = el.getBoundingClientRect();
  const style = getComputedStyle(el);
  const most = Math.min(bottom - top, right - left) / 2;
  const [a, b] = [style.borderTopLeftRadius, style.borderTopRightRadius].map((r) => Math.min(parseFloat(r) || 0, most));
  const strips = [[left + a, top, right - b, bottom]];
  for (const [radius, edge, way] of [[a, left, 1], [b, right, -1]]) {
    for (let i = 0; i < radius; i++) {
      const wide = Math.min(1, radius - i);
      const inset = radius - Math.sqrt(radius ** 2 - (radius - i - wide / 2) ** 2);
      const x = edge + way * i;
      strips.push([Math.min(x, x + way * wide), top + inset, Math.max(x, x + way * wide), bottom - inset]);
    }
  }
  return strips;
}

// Draw each word again on a canvas, and read where the ink is: one strip for each stroke in each column.
function strokes(el, from, to) {
  const SCALE = 2;
  const PAD = 4;
  const found = [];
  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const style = getComputedStyle(node.parentElement);
    // Letter spacing moves each letter, so find each letter's own place.
    for (const { 0: word, index } of node.data.matchAll(style.letterSpacing === "normal" ? /\S+/g : /\S/g)) {
      const range = document.createRange();
      range.setStart(node, index);
      range.setEnd(node, index + word.length);
      const place = range.getBoundingClientRect();
      if (place.right < from || place.left > to) continue;
      const width = Math.ceil(place.width + 2 * PAD) * SCALE;
      const height = Math.ceil(place.height + 2 * PAD) * SCALE;
      pen.canvas.width = width;
      pen.canvas.height = height;
      pen.scale(SCALE, SCALE);
      pen.font = style.font;
      pen.fillText(word, PAD, PAD + Math.round(pen.measureText(word).fontBoundingBoxAscent));
      const { data } = pen.getImageData(0, 0, width, height);
      for (let column = 0; column < width; column++) {
        const x = place.left - PAD + column / SCALE;
        let start = -1;
        for (let row = 0; row <= height; row++) {
          const ink = row < height && data[(row * width + column) * 4 + 3] > 127;
          if (ink && start < 0) start = row;
          if (!ink && start >= 0) {
            found.push([x, place.top - PAD + start / SCALE, x + 1 / SCALE, place.top - PAD + row / SCALE]);
            start = -1;
          }
        }
      }
    }
  }
  return found;
}
