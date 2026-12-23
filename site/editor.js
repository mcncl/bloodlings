// The lesson editor. It turns the exercise code into an editable box.
// Blood does the work: site/web.blood, compiled to bloodlings.wasm, highlights the code and finds the changes.
// The page still shows the code without JavaScript or WebAssembly.

import { markDone } from "./progress.js";

const pre = document.querySelector("pre.code[data-lesson]");
if (pre) start(pre).catch((e) => console.warn("bloodlings: the editor did not start", e));

async function start(pre) {
  const url = new URL("bloodlings.wasm", import.meta.url);
  const { instance } = await WebAssembly.instantiateStreaming(fetch(url), {});
  const blood = instance.exports;
  blood.__wasm_call_ctors?.();

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  // Call a Blood export with string arguments and an output buffer. Grow the buffer if Blood asks.
  function call(fn, ...texts) {
    const inputs = texts.map((t) => {
      const bytes = encoder.encode(t);
      const size = Math.max(bytes.length, 1);
      const ptr = blood.blood_alloc(size, 16) >>> 0;
      new Uint8Array(blood.memory.buffer, ptr, bytes.length).set(bytes);
      return [ptr, bytes.length, size];
    });
    let cap = 16384;
    try {
      for (;;) {
        const out = blood.blood_alloc(cap, 16) >>> 0;
        const n = Number(fn(...inputs.flatMap(([p, len]) => [p, len]), out, cap));
        if (n <= cap) {
          const text = decoder.decode(new Uint8Array(blood.memory.buffer, out, n));
          blood.blood_free(out, cap);
          return text;
        }
        blood.blood_free(out, cap);
        cap = n;
      }
    } finally {
      for (const [p, , size] of inputs) blood.blood_free(p, size);
    }
  }

  const lesson = pre.dataset.lesson;
  const original = pre.textContent;
  const key = `bloodlings:${lesson}`;
  const code = pre.querySelector("code");

  const box = document.createElement("div");
  box.className = "editor";
  pre.replaceWith(box);
  box.append(pre);

  const area = document.createElement("textarea");
  area.spellcheck = false;
  area.autocapitalize = "off";
  area.setAttribute("autocomplete", "off");
  area.setAttribute("aria-label", `Code for ${lesson}`);
  area.value = localStorage.getItem(key) ?? original;
  box.append(area);
  pre.setAttribute("aria-hidden", "true");

  const tools = document.createElement("div");
  tools.className = "tools";
  tools.innerHTML = `
<button type="button" data-do="copy">Copy my code</button>
<button type="button" data-do="reset">Reset</button>
<span class="status" role="status"></span>
<span class="engine">Highlighting and changes by Blood, compiled to WebAssembly</span>`;
  box.after(tools);

  const changes = document.createElement("details");
  changes.className = "changes";
  changes.innerHTML = `<summary>My changes</summary><pre class="diff"></pre>`;
  tools.after(changes);
  if (pre.dataset.run) addRun(pre.dataset.run);
  const diff = changes.querySelector("pre");

  const status = tools.querySelector(".status");
  function say(text) {
    status.textContent = text;
    setTimeout(() => { if (status.textContent === text) status.textContent = ""; }, 2500);
  }

  // The Run button. The server in server/main.blood tests the code.
  function addRun(url) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "run";
    button.textContent = "Run";
    tools.prepend(button);
    const result = document.createElement("div");
    result.className = "result";
    result.setAttribute("role", "status");
    tools.after(result);

    function show(state, title, output = "") {
      result.dataset.state = state;
      result.innerHTML = "<strong></strong>";
      result.firstChild.textContent = title;
      if (!output) return;
      const text = document.createElement("pre");
      text.className = "failure";
      text.textContent = output;
      result.append(text);
    }

    async function run() {
      if (button.disabled) return;
      button.disabled = true;
      show("running", "Running…");
      const code = area.value;
      try {
        const answer = await fetch(url, { method: "POST", body: code });
        if (!answer.ok) throw new Error(await answer.text());
        const { passed, output } = await answer.json();
        if (passed) {
          show("passed", "✓ It passes. This lesson is done.");
          markDone(lesson);
        } else {
          show("failed", "✗ It does not pass yet. Line 1 is the first line in the editor.", output);
        }
      } catch (e) {
        console.warn("bloodlings: the run failed", e);
        show("error", "The check did not run. Your code is safe. Try again in a moment.");
      }
      // An old result must not describe new code.
      if (area.value !== code) result.replaceChildren();
      button.disabled = false;
    }

    button.addEventListener("click", run);
    area.addEventListener("input", () => { if (!button.disabled) result.replaceChildren(); });
    area.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); }
    });
  }

  function render() {
    // A trailing newline keeps the last line of the highlight the same height as the textarea.
    code.innerHTML = call(blood.bl_highlight, area.value) + "\n";
    const edited = area.value !== original;
    const html = edited ? call(blood.bl_changes, original, area.value) : "";
    diff.innerHTML = html || "<span>No changes yet.</span>";
    changes.classList.toggle("edited", edited);
    if (edited) localStorage.setItem(key, area.value);
    else localStorage.removeItem(key);
  }

  area.addEventListener("input", render);
  area.addEventListener("scroll", () => {
    pre.scrollTop = area.scrollTop;
    pre.scrollLeft = area.scrollLeft;
  });
  // Tab indents. After Escape, Tab moves the focus out of the editor, so keyboard users are not stuck.
  let tabLeaves = false;
  area.addEventListener("blur", () => { tabLeaves = false; });
  area.addEventListener("keydown", (e) => {
    if (e.key === "Escape") tabLeaves = true;
    if (e.key !== "Tab" || tabLeaves || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    document.execCommand("insertText", false, "    ");
  });

  tools.addEventListener("click", async (e) => {
    const action = e.target.closest("button")?.dataset.do;
    if (action === "copy") {
      await navigator.clipboard.writeText(area.value);
      say(`Copied. Paste it into exercises/${lesson}.blood.`);
    } else if (action === "reset" && area.value !== original) {
      area.value = original;
      area.dispatchEvent(new Event("input"));
      say("Back to the exercise as shipped.");
    }
  });

  render();
}
