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
| `.buildkite/` | The Buildkite pipelines, the CI image and the daily Blood update. |

The runner copies one exercise at a time into `.bloodlings/current/` and runs `blood test`.
`package.blood` loads only that folder, because a syntax error in any loaded file stops the whole package.
Do not run `blood test` in the repository root yourself. It tests only the last exercise that the runner copied.

## Add an exercise

1. Write the broken exercise in `exercises/NN_name.blood`. Give it a new `namespace`.
2. Start the file with `// Exercise NN: Title`, followed by comments that explain the idea and the task.
3. Write the working version in `solutions/NN_name.blood`. Change only the lines that the learner must fix.
4. Write the hint in `hints/NN_name.txt`.
5. Add the exercise to the curriculum in `README.md`.
   If you add it in the middle, give new numbers to the exercises after it, and update each reference to them.
   Do not change the part of a name after the number. The site uses it to keep each learner's progress and to redirect old links.
   Add the old names to `site/old_lessons.txt`.
6. Run the check:

   ```zsh
   ./bloodlings check
   ```

   The check prints `All exercises fail as shipped and pass with their solutions.`

Use `blood guide` and the [guide cards](https://github.com/anomalyco/blood/tree/HEAD/docs/guide) as the source of truth for syntax.
Do not assume that Rust syntax works. Test every exercise with the real compiler.
Write comments, hints and documentation in [ASD-STE100](https://www.asd-ste100.org/) Simplified Technical English, with UK spelling.

## Change the Blood version

Each day, a scheduled Buildkite build runs `.buildkite/update-blood.sh`. It opens a pull request when there is a new Blood release.
To run it now, start a Buildkite build of `main` with the environment variable `UPDATE_BLOOD=1`.
Before you change the version by hand, read the upgrade notes:

- Run `blood guide upgrading` for the upgrade order and command flags.
- Read `UPGRADE.md` and `api-diff.txt` in the Blood release assets or the toolchain's `share/migrations/` folder.

To change the version by hand:

1. If the new release raises the minimum `toolchain` pin, export `BLOOD_TOOLCHAIN=local` before you run `blood`:

   ```zsh
   export BLOOD_TOOLCHAIN=local
   ```

2. Change `toolchain` in `package.blood`, `runner/package.blood` and `site/package.blood`.
3. Update the version text in `site/main.blood` and `README.md`.
4. Update both lock files:

   ```zsh
   blood pkg update
   (cd site && blood pkg update)
   ```

5. Run the bundled migrations in `runner/` and `site/`:

   ```zsh
   (cd runner && blood rewrite --to <new> --from <old> --apply --allow-dirty)
   (cd site && blood rewrite --to <new> --from <old> --apply --allow-dirty)
   ```

   Omit `--apply` to preview changes first.
   Review any migration notes that `blood rewrite` prints.
   `blood rewrite` skips hidden folders such as `.bloodlings/current/`, so it does not change exercises or solutions.

6. Run the checks:

   ```zsh
   (cd runner && blood check && blood test)
   ./bloodlings check
   (cd site && blood check && blood test && blood run)
   ```

   `blood test` checks only code that tests reach.
   Use `blood check` or `blood build` to catch errors in untested `main()` functions, including project solutions in `.bloodlings/current/`.

7. Fix each runner, exercise, solution or site file that fails.

Buildkite runs the runner tests, `./bloodlings check` and the site build on every push and pull request.
A maintainer must approve the build of a pull request from a fork.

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
When the tests pass on a push to `main`, Buildkite deploys the site to Cloudflare Workers.
The deploy needs the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` Buildkite secrets.
