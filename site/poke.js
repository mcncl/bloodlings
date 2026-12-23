// A poke dents the mascot on the home page, and his body wobbles. His book, hands and face keep their shape.
// Blood does the work: site/poke.blood, compiled to bloodlings.wasm, bends the body and paints it.
// This file passes the pointer to Blood, and shows Blood's picture over the mascot while the body moves.

const NODES = 70 * 70 * 7; // The numbers in Blood's grid.
const MARGIN = 28 / 220; // How far the grid goes past each side of the mascot, as a part of his width.
const SHORTEST = 0.12; // A quick tap still pushes for this long, in seconds.

export function pokeable(mascot, blood, calm) {
  const canvas = document.createElement("canvas");
  canvas.className = "poke";
  canvas.setAttribute("aria-hidden", "true");
  canvas.hidden = true;
  mascot.after(canvas);
  mascot.draggable = false;
  mascot.classList.add("pokeable");
  const pen = canvas.getContext("2d", { willReadFrequently: true });

  const nodes = blood.blood_alloc(NODES * 4, 16) >>> 0;
  let size = 0; // The width of the canvas in real pixels.
  let picture = 0; // The mascot at rest, in Blood's memory.
  let out = 0;
  let finger = null; // Where the poke is on the mascot, and how long it has pushed.
  let last = 0;

  mascot.addEventListener("pointerdown", (event) => {
    if (calm.matches || !event.isPrimary || event.button !== 0) return;
    const box = mascot.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.width;
    load(box.width);
    // The corners of the picture are clear, so a poke there misses.
    const column = Math.floor((x + MARGIN) / (1 + 2 * MARGIN) * size);
    const row = Math.floor((y + MARGIN) / (1 + 2 * MARGIN) * size);
    if (new Uint8Array(blood.memory.buffer, picture)[(row * size + column) * 4 + 3] < 128) return;
    finger = { x: x * 220, y: y * 220, time: 0, down: true };
    if (!canvas.hidden) return;
    blood.bl_poke_start(nodes, NODES);
    canvas.hidden = false;
    last = performance.now();
    requestAnimationFrame(draw);
  });
  for (const name of ["pointerup", "pointercancel"]) {
    addEventListener(name, () => { if (finger) finger.down = false; });
  }
  // A long press on a phone holds the dent. It does not open the picture's menu.
  mascot.addEventListener("contextmenu", (event) => { if (event.pointerType === "touch") event.preventDefault(); });

  // Give Blood the mascot at the size of the screen's own pixels, so the picture stays as sharp as before.
  function load(width) {
    const wanted = Math.round(width * (1 + 2 * MARGIN) * Math.min(devicePixelRatio, 3));
    if (wanted === size) return;
    if (size) for (const old of [picture, out]) blood.blood_free(old, size * size * 4);
    size = canvas.width = canvas.height = wanted;
    picture = blood.blood_alloc(size * size * 4, 16) >>> 0;
    out = blood.blood_alloc(size * size * 4, 16) >>> 0;
    const inset = size * MARGIN / (1 + 2 * MARGIN);
    pen.imageSmoothingQuality = "high";
    pen.drawImage(mascot, inset, inset, size - 2 * inset, size - 2 * inset);
    new Uint8Array(blood.memory.buffer, picture, size * size * 4).set(pen.getImageData(0, 0, size, size).data);
  }

  function draw(now) {
    const step = Math.min(Math.max(now - last, 0) / 1000, 0.033);
    last = now;
    finger.time += step;
    const press = finger.down || finger.time < SHORTEST ? 1 : 0;
    const motion = blood.bl_poke(nodes, NODES, finger.x, finger.y, press, step);
    const length = size * size * 4;
    blood.bl_poke_paint(nodes, NODES, picture, length, out, length, BigInt(size));
    pen.putImageData(new ImageData(new Uint8ClampedArray(blood.memory.buffer, out, length), size, size), 0, 0);

    const box = mascot.getBoundingClientRect();
    const page = document.body.getBoundingClientRect();
    canvas.style.left = `${box.left - page.left - box.width * MARGIN}px`;
    canvas.style.top = `${box.top - page.top - box.width * MARGIN}px`;
    canvas.style.width = canvas.style.height = `${box.width * (1 + 2 * MARGIN)}px`;
    const rest = !press && motion < 0.05;
    canvas.hidden = rest;
    mascot.style.opacity = rest ? "" : 0;
    if (!rest) requestAnimationFrame(draw);
  }
}
