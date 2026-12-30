// The learner's progress. It stays in this browser, in localStorage.
// The site cannot run the exercises, so the learner marks each lesson as done.
// site/editor.js saves changed code under `bloodlings:NAME`. That marks a lesson as started.

const doneKey = (name) => `bloodlings:done:${name}`;
const isDone = (name) => localStorage.getItem(doneKey(name)) !== null;
const isStarted = (name) => localStorage.getItem(`bloodlings:${name}`) !== null;

// A new exercise in the middle of the course gives new numbers to the exercises after it.
// The part of the name after the number does not change, so use it to find progress under an old number.
function moveRenumbered(names) {
  const slug = (name) => name.replace(/^\d+_/, "");
  const current = new Map(names.map((name) => [slug(name), name]));
  for (const key of Object.keys(localStorage)) {
    const [, prefix, old] = key.match(/^(bloodlings:(?:done:)?)(\d+_.+)$/) ?? [];
    const name = old && current.get(slug(old));
    if (!name || name === old) continue;
    // Progress under the new number is more recent, so keep it.
    if (localStorage.getItem(prefix + name) === null) localStorage.setItem(prefix + name, localStorage.getItem(key));
    localStorage.removeItem(key);
  }
}

function render() {
  for (const row of document.querySelectorAll(".row[data-lesson]")) {
    const name = row.dataset.lesson;
    row.querySelector(".state").textContent = isDone(name) ? "✓ Done" : isStarted(name) ? "Started" : "";
  }

  // Continue at the first lesson that is not done, as the runner does.
  const link = document.querySelector("a[data-continue]");
  if (link) {
    const names = link.dataset.continue.split(" ");
    const done = names.filter(isDone).length;
    const next = names.find((name) => !isDone(name));
    const begun = done > 0 || names.some(isStarted);
    link.hidden = !next;
    if (next) {
      link.href = link.getAttribute("href").replace(/[^/]+\/$/, `${next}/`);
      link.textContent = begun ? `Continue to exercise ${Number(next.slice(0, 2))}` : "Start the course";
    }
    const count = document.querySelector(".count");
    if (count) {
      count.hidden = !begun;
      count.textContent = `${done} of ${names.length} done`;
    }
  }

  const button = document.querySelector("button[data-done]");
  if (button) {
    const done = isDone(button.dataset.done);
    button.classList.toggle("quiet", done);
    button.textContent = done ? "Mark as not done" : "Mark as done";
    button.parentElement.hidden = false;
  }
}

document.querySelector("button[data-done]")?.addEventListener("click", (e) => {
  const name = e.currentTarget.dataset.done;
  if (isDone(name)) localStorage.removeItem(doneKey(name));
  else localStorage.setItem(doneKey(name), "1");
  render();
});

// The home page and the list name every exercise. An exercise page names only its own.
// This runs before site/editor.js reads the saved code.
moveRenumbered([
  ...Array.from(document.querySelectorAll("[data-lesson]"), (e) => e.dataset.lesson),
  ...(document.querySelector("a[data-continue]")?.dataset.continue.split(" ") ?? []),
]);
render();
// The Back button can restore an old copy of the page, and another tab can change the progress.
addEventListener("pageshow", render);
addEventListener("storage", render);
