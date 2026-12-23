// The learner's progress. It stays in this browser, in localStorage.
// The learner marks a lesson as done. The Run button in site/editor.js also does, when the code passes.
// site/editor.js saves changed code under `bloodlings:NAME`. That marks a lesson as started.

const doneKey = (name) => `bloodlings:done:${name}`;
const isDone = (name) => localStorage.getItem(doneKey(name)) !== null;
const isStarted = (name) => localStorage.getItem(`bloodlings:${name}`) !== null;

export function markDone(name) {
  localStorage.setItem(doneKey(name), "1");
  render();
}

function render() {
  for (const card of document.querySelectorAll(".card[data-lesson]")) {
    const name = card.dataset.lesson;
    const state = isDone(name) ? "done" : isStarted(name) ? "started" : "";
    card.dataset.state = state;
    card.querySelector(".state").textContent = { done: "✓ Done", started: "Started" }[state] ?? "";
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
      link.textContent = begun ? `Continue with exercise ${next.slice(0, 2)}` : "Start the course";
    }
    const count = document.querySelector(".count");
    if (count) {
      count.hidden = !begun;
      count.querySelector("progress").value = done;
      count.querySelector("span").textContent = `${done} of ${names.length} done`;
    }
  }

  const button = document.querySelector("button[data-done]");
  if (button) {
    const done = isDone(button.dataset.done);
    button.setAttribute("aria-pressed", String(done));
    button.textContent = done ? "✓ Done" : "Mark as done";
    button.parentElement.hidden = false;
  }
}

document.querySelector("button[data-done]")?.addEventListener("click", (e) => {
  const name = e.currentTarget.dataset.done;
  if (isDone(name)) localStorage.removeItem(doneKey(name));
  else return markDone(name);
  render();
});

render();
// The Back button can restore an old copy of the page, and another tab can change the progress.
addEventListener("pageshow", render);
addEventListener("storage", render);
