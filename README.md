<div align="center">

<img src="assets/bloodlings.png" alt="A deadpan red blood drop, spattered with blood, reading a book" width="200">

# Bloodlings

</div>

Bloodlings teaches you to read and write [Blood](https://github.com/anomalyco/blood) by fixing small broken programs.
It follows the model of [Ziglings](https://codeberg.org/ziglings/exercises) and [Rustlings](https://github.com/rust-lang/rustlings).
You can edit the exercises online at [bloodlings.dev](https://bloodlings.dev). To run your code, follow the steps below.

> [!WARNING]
> Blood is pre-alpha, so its syntax can change. This course uses Blood 0.0.30.

## Before you start

You need Git and a version of Clang that supports your platform:

| Platform | Minimum Clang version |
| --- | --- |
| macOS 15 or later on Apple Silicon | Apple Clang 17 (Xcode Command Line Tools) or upstream Clang 18 |
| Linux on arm64 | Clang 18 |
| Linux on x86-64 | Clang 16 |

Windows support in Blood is experimental. See the [Blood README](https://github.com/anomalyco/blood#get-started) for the full list of platforms.

## Install Blood

1. Download the installer:

   ```zsh
   curl -fsSLO https://github.com/anomalyco/blood/raw/HEAD/tools/install/install.sh
   ```

2. Run the installer:

   ```zsh
   sh install.sh
   ```

3. Add Blood to your `PATH` in this terminal:

   ```zsh
   export PATH="$HOME/.blood/bin:$PATH"
   ```

4. Add the same line to `~/.zshrc` (or `~/.bashrc`) so new terminals find Blood.

5. Check the installation:

   ```zsh
   blood --version
   ```

   The command prints a version. It can differ from the version that the course uses.

## Start the course

1. Clone the repository:

   ```zsh
   git clone https://github.com/mcncl/bloodlings
   ```

2. Go into the folder:

   ```zsh
   cd bloodlings
   ```

3. Start the runner:

   ```zsh
   ./bloodlings watch
   ```

   The runner checks the exercises in order and stops at the first one that fails.
   The first run needs an internet connection to download the course's Blood version and packages.

4. Open the exercise that the runner names, for example `exercises/01_hello.blood`.

5. Read the comments at the top of the file. They explain the idea and tell you what to fix.

6. Fix the code and save the file.

   When the exercise passes, the runner moves to the next one.

## Runner commands

| Command | What it does |
| --- | --- |
| `./bloodlings` | Check the exercises in order. Stop at the first one that fails. |
| `./bloodlings watch` | Do the same, then check again each time you save an exercise. Press Ctrl-C to stop. |
| `./bloodlings hint` | Show the hint for the current exercise. |
| `./bloodlings hint 07` | Show the hint for exercise 07. |
| `./bloodlings run 07` | Check exercise 07 only. |
| `./bloodlings list` | Show which exercises pass. |

If you do not have Clang, run the tests on Blood's interpreter:

```zsh
BLOODLINGS_ENGINE=vm ./bloodlings watch
```

Exercises 46, 48, 51, 64, 72, 73, 76 and 77 still need Clang.

To start an exercise again, restore it from Git:

```zsh
git restore exercises/07_interpolation.blood
```

## Where to look when you are stuck

1. Read the compiler output. Blood errors often name the fix.
2. Run `./bloodlings hint`.
3. Run `blood guide language`, or another topic from `blood guide list`. The guide works offline.
4. Compare your code with the matching file in `solutions/`.

## Curriculum

### Basics

| # | Exercise | You learn |
| --- | --- | --- |
| 01 | `hello` | `namespace`, `fn`, `test` and `assert` |
| 02 | `variables` | `let` is mutable; Blood has no `let mut` |
| 03 | `integer_types` | Integer types and `untyped_literal` |
| 04 | `conversions` | `.to_u64()` instead of `as`, and conversions that wrap |
| 05 | `overflow` | Checked arithmetic and the `integer_overflow` trap |
| 06 | `if_expressions` | `if` gives a value and needs `else` |
| 07 | `interpolation` | `"$name"` and `"${expr}"` |
| 08 | `building_strings` | No `+` on `str`; `push` on your own copy |
| 09 | `for_loops` | `for`, `0..n` and `1..=n` |
| 10 | `while_loops` | `while`, `break` and `continue` |
| 11 | `loop_state` | `loop (..)`, `continue(..)` and `break value` |
| 12 | `vectors` | `Vec`, `push`, `len()` and the `bounds_check` trap |
| 13 | `splitting_text` | `lines`, `split` and `trim` |

### Structs, enums and match

| # | Exercise | You learn |
| --- | --- | --- |
| 14 | `structs` | Fields and default values |
| 15 | `methods` | `fn Type.name(..)` methods and constructors |
| 16 | `enums` | Variants, `match` and `is` |
| 17 | `enums_and_match` | Variants with data, and a `match` that covers each variant |
| 18 | `nested_patterns` | A pattern inside a pattern, and patterns that share one arm |
| 19 | `options` | `.Some`, `.None`, `if x is` and `??` |
| 20 | `let_else` | `let .Some(v) = x else { .. }` |
| 21 | `match_guards` | `x if cond =>` arms and arm order |
| 22 | `tuples` | `(A, B)`, `.0` and `.1` |
| 23 | `closures` | Inline closures such as `xs.filter { x => .. }` |
| 24 | `map_and_fold` | `map` changes each item; `fold` joins them into one value |

### Maps, traits and generics

| # | Exercise | You learn |
| --- | --- | --- |
| 25 | `maps` | `Map`, `insert` and `lookup` |
| 26 | `traits` | Declare a `trait` and write an `impl` for a type |
| 27 | `default_methods` | A trait function with a body that each type gets |
| 28 | `generics` | `fn f<T: Trait>(..)` works for each type with the trait |
| 29 | `generic_structs` | `struct Stack<T>` and its methods |

### Errors

| # | Exercise | You learn |
| --- | --- | --- |
| 30 | `fails` | `fails { E }` in a signature and `fail .Variant` |
| 31 | `question_mark` | `?` passes a failure to the caller |
| 32 | `fallback` | `??` gives a value when a call fails |
| 33 | `try_catch` | `try { .. } catch { E { .. } => .. }` |
| 34 | `results` | `try f()` keeps a failure as a `Result<T, E>` |
| 35 | `defer` | `defer` runs cleanup on every exit |
| 36 | `errdefer` | `errdefer` runs cleanup only on failure |

### Ownership

| # | Exercise | You learn |
| --- | --- | --- |
| 37 | `borrows` | Parameters are read borrows |
| 38 | `mut_arguments` | `mut x: T` and `f(mut x)` at the call |
| 39 | `edit_in_place` | `mut` methods, and `for x in mut xs` |
| 40 | `move_arguments` | `move x: T` keeps a value without a copy |
| 41 | `use_after_move` | A moved variable is empty until you assign it again |
| 42 | `clone` | `.clone()` makes a second owner |
| 43 | `views` | A live view blocks changes to its source |
| 44 | `copy_types` | `@derive(Copy)` for small values |
| 45 | `linear_types` | A `linear` value must be used exactly once |

### Effects and services

| # | Exercise | You learn |
| --- | --- | --- |
| 46 | `needs` | `needs { S }` names the services that a function uses |
| 47 | `provide` | `provide { L } { .. }` chooses a layer, such as `std.sys.Clock.Fixed` |
| 48 | `mem_fs` | Test file code with `std.sys.MemFs` |
| 49 | `own_service` | Declare a `service` and write a `layer` |
| 50 | `wrapping_layers` | A layer that calls the layer below it |
| 51 | `capture_output` | `std.sys.Stdio.Capture` in tests |

### Testing

| # | Exercise | You learn |
| --- | --- | --- |
| 52 | `debugging` | `dbg(..)` shows a value and gives it back |
| 53 | `seeded_tests` | `(seed: u64, mut random: std.Tape)` and shrinking |
| 54 | `property_tests` | `verify.property` from the `verify` package |
| 55 | `contracts` | `requires` and `ensures` |
| 56 | `refined_types` | `type Percent = u64 where self <= 100` |
| 57 | `model_checking` | A `verify` model that checks every reachable state |

### Concurrency

| # | Exercise | You learn |
| --- | --- | --- |
| 58 | `scoped_tasks` | `scope`, `fork` and `Task.join_ok` |
| 59 | `all` | `all { .. }` runs tasks at the same time and waits for each result |
| 60 | `race` | `race { .. }` keeps the first result and cancels the rest |
| 61 | `timeouts` | `with_timeout(..)` and `std.tasks.Timeout` |
| 62 | `channels` | `std.sync.Channel` between tasks |
| 63 | `atomics` | `std.sync.Atomic` for a shared counter |
| 64 | `parallel_map` | `std.tasks.par_map` with `std.tasks.PoolTasks` |

### @derive

| # | Exercise | You learn |
| --- | --- | --- |
| 65 | `derive_eq_show` | `@derive(Eq, Show)` for `==` and `"${x}"` |
| 66 | `derive_json` | `@derive(std.Json)` and `@std.Json(rename: ..)` |
| 67 | `derive_cli` | `@derive(cli.Command)` for a command-line parser |

### Bytes

| # | Exercise | You learn |
| --- | --- | --- |
| 68 | `bytes_buffer` | `std.bytes.Bytes`: decimal text and raw bytes |
| 69 | `byte_slices` | `[u8]` views, `d[a..b]` and `find_byte` |
| 70 | `utf8` | `from_utf8_slice` and `from_utf8_lossy` |
| 71 | `reader` | `std.bytes.Reader`, big-endian and little-endian |

### Projects

Each project is a whole program in one file. The comments at the top of the file show how to run it.

| # | Exercise | You build |
| --- | --- | --- |
| 72 | `search` | A command-line tool that finds text in files and folders |
| 73 | `todo` | A to-do list that saves to a JSON file |
| 74 | `life` | The Game of Life, animated in your terminal |
| 75 | `calculator` | A calculator that reads sums, with brackets |
| 76 | `web_server` | A web server that answers your browser |
| 77 | `blood_trail` | A game in your terminal, where you leave a trail of blood |

## Build next

When you finish the course, build one of these with Blood's own packages.

| Build | You learn | Packages |
| --- | --- | --- |
| A file browser in your terminal | Folders, lists and keyboard focus | `tui` |
| A GitHub star counter | Web requests, and tests that need no network | `http` |
| A link shortener | Routes, SQL and stored data | `http`, `bsqlite` |
| A blog generator | Markdown, HTML and many files | `md` |
| A drum machine | Sound waves, rhythm and WAV files | `audio` |

Start a project outside the Bloodlings folder, then add a package:

```zsh
blood new browser
cd browser
blood pkg add tui
```

Some packages need permissions, for example to use the network.
In that case, `blood pkg add` changes nothing and prints the lines to add to `package.blood`.
Add those lines, then run `blood pkg lock`.
A `tui` project also needs `ffi: Ffi {}`, which `blood pkg add` does not print.
See `package.blood` in Bloodlings for a working `tui` manifest.
Run `blood guide packages` to list every package.

## Contribute

To add an exercise, change the Blood version or build the site, see [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

Bloodlings uses the [MIT licence](LICENSE).
