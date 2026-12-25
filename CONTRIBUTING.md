# Contribute to Bloodlings

First, [install Blood](README.md#install-blood) and clone the repository.

## How the repository works

| Path | Contents |
| --- | --- |
| `exercises/` | The broken exercises. The leading number sets the order. |
| `solutions/` | One working version of each exercise. |
| `hints/` | One hint for each exercise. |
| `bloodlings` | A short launcher. It runs `blood run runner/main.blood`. |
| `runner/` | The runner, written in Blood, with its own `package.blood` and tests. |
| `site/` | The bloodlings.dev site generator and WebAssembly source files, written in Blood. |
| `assets/` | The Bloodlings mascot and the drop that falls from him on the home page. |
| `package.blood` | The package manifest. It pins the Blood version. |
| `package.lock` | The exact versions of the packages. |
| `wrangler.jsonc` | The Cloudflare Workers settings for the site. |

The runner copies one exercise at a time into `.bloodlings/current/` and runs `blood test`.
`package.blood` loads only that folder, because a syntax error in any loaded file stops the whole package.
Do not run `blood test` in the repository root yourself. It tests only the last exercise that the runner copied.

## Add an exercise

1. Write the broken exercise in `exercises/NN_name.blood`. Give it a new `namespace`.
2. Start the file with `// Exercise NN: Title`, followed by comments that explain the idea and the task.
3. Write the working version in `solutions/NN_name.blood`. Change only the lines that the learner must fix.
4. Write the hint in `hints/NN_name.txt`.
5. Add the exercise to the curriculum in `README.md`.
6. Run the check:

   ```zsh
   ./bloodlings check
   ```

   The check prints `All exercises fail as shipped and pass with their solutions.`

Use `blood guide` and the [guide cards](https://github.com/anomalyco/blood/tree/HEAD/docs/guide) as the source of truth for syntax.
Do not assume that Rust syntax works. Test every exercise with the real compiler.
Write comments, hints and documentation in [ASD-STE100](https://www.asd-ste100.org/) Simplified Technical English, with UK spelling.

## Change the Blood version

Each day, the `Update Blood` workflow opens a pull request when there is a new Blood release.
To change the version by hand:

1. Change `toolchain` in `package.blood`, `runner/package.blood` and `site/package.blood`.
2. Update the version text in `site/main.blood` and `README.md`.
3. Update both lock files:

   ```zsh
   blood pkg update
   (cd site && blood pkg update)
   ```

4. Run the checks:

   ```zsh
   (cd runner && blood test)
   ./bloodlings check
   (cd site && blood test && blood run)
   ```

5. Fix each exercise, solution or site file that fails.

CI runs those checks on every push and pull request.

## Build the site

A Blood program in `site/` turns `README.md`, the exercises and the hints into HTML.
It reads sections of `README.md` by heading, so keep the headings `Before you start`, `Curriculum`, `Build next` and `Contribute`.
It also runs each exercise to show its output on the exercise page, so a build takes more than a minute.

The build also compiles three Blood files into `site/dist/bloodlings.wasm`:

- `site/web.blood` highlights code and shows diffs in the exercise editor.
- `site/drip.blood` moves the blood that drips from the mascot on the home page.
- `site/poke.blood` bends the mascot when a visitor pokes him.

The WebAssembly build needs Clang 19 or later and `wasm-ld`.
On Debian and Ubuntu, install `clang-19` and `lld-19`, then put `/usr/lib/llvm-19/bin` first on your `PATH`.

```zsh
cd site
blood pkg fetch
blood test
blood run
```

`blood pkg fetch` downloads the site packages. `blood test` runs the site tests. `blood run` writes the site to `site/dist/`.
Each push to `main` builds the site and deploys it to Cloudflare Workers.
The deploy needs the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets.
