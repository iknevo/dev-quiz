# Rust track

Track `rust-development` · "Rust Development" · icon `code` · color `sw-3` · "Ownership, types, traits, error handling, concurrency, async and Cargo."

The track was created in the admin first, so `db:seed` matches it by slug and leaves its stored name and description alone (set the description at `/admin/tracks`).

**Pins:** Rust stable with the **2024 edition** (Rust 1.85+), Cargo's resolver 3, and Tokio 1.x. Snippets were compiled with rustc 1.98. Leave out nightly-only and unstable features, and anything stabilized after 1.98. Async closures (1.85), `let` chains (1.88, 2024 edition), `LazyLock` and `OnceLock`, and `async fn` in traits (1.75) are fair game. Pin the edition in the prompt wherever it changed the answer (2021 vs. 2024).

## Sources

| Source                                                                                                                                                                                                                                                                                     | License          | Use                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------- | ------------------------------ |
| [The Rust Programming Language](https://doc.rust-lang.org/book/), [Rust by Example](https://doc.rust-lang.org/rust-by-example/), [the std docs](https://doc.rust-lang.org/std/), [the Reference](https://doc.rust-lang.org/reference/), [the Cargo Book](https://doc.rust-lang.org/cargo/) | MIT / Apache-2.0 | Source of truth and references |
| [The Edition Guide](https://doc.rust-lang.org/edition-guide/), [the Async Book](https://rust-lang.github.io/async-book/), [the Clippy docs](https://rust-lang.github.io/rust-clippy/)                                                                                                      | MIT / Apache-2.0 | Facts and references           |
| [tokio.rs](https://tokio.rs/tokio/tutorial) and [docs.rs/tokio](https://docs.rs/tokio/latest/tokio/)                                                                                                                                                                                       | MIT              | Facts and references           |

**Reference hosts:** `doc.rust-lang.org`, `rust-lang.github.io`, `tokio.rs`, `docs.rs` (Tokio's API pages only).

**Code:** `rust` for Rust, `toml` for `Cargo.toml`, and `bash` for `cargo` commands.

## Categories

### Rust basics (`rust-basics`) · icon `code` · color `sw-3`

"Variables, types, control flow, structs, enums, pattern matching, collections and errors."

- `variables` (3): `let` and `mut`, shadowing vs. mutation, `const` vs. `static`.
- `types` (5): integer types and overflow (debug panics, release wraps), `wrapping_*`/`checked_*`, `char` vs. `u8`, tuples and arrays, `as` casts and truncation, inference.
- `functions` (3): expressions vs. statements, a block's value and the trailing semicolon, the unit type, `!`.
- `control-flow` (3): `if` as an expression, `loop` with `break` value, labeled loops, `for` over ranges.
- `structs` (4): field init shorthand, struct update syntax, tuple and unit structs, `impl` blocks, methods vs. associated functions, `Self`.
- `enums` (4): variants with data, `Option` instead of null, `if let`, `let`-`else`.
- `patterns` (6): `match` exhaustiveness, `_` and `..`, guards, `@` bindings, ranges, destructuring structs and tuples, `matches!`, `let` chains.
- `collections` (4): `Vec` (indexing panics vs. `get`), `HashMap` and its entry API, iterating and mutating, `HashSet`.
- `strings` (3): `String` vs. `&str`, UTF-8 and why indexing a string doesn't compile, `chars` vs. `bytes`, `format!`.
- `errors` (6): `Result`, the `?` operator and `From` conversion, `panic!` vs. `Result`, `unwrap` and `expect`, `Box<dyn Error>`, `main` returning `Result`, `Option` and `Result` combinators.

### Ownership & lifetimes (`rust-ownership`) · icon `shield` · color `sw-2`

"Moves, borrowing, slices, lifetimes, smart pointers and interior mutability."

- `ownership` (5): the three ownership rules, scope and dropping, heap vs. stack data, ownership through function calls and returns.
- `move-copy` (5): move semantics, `Copy` types (and why `String` isn't), `Clone`, partial moves, moving out of a `Vec` or a reference.
- `borrowing` (7): `&` vs. `&mut`, many readers or one writer, non-lexical lifetimes, dangling references, reborrowing, mutating a collection while iterating it.
- `slices` (3): `&str` and `&[T]`, range syntax, why `&str` parameters beat `&String`.
- `lifetimes` (8): annotation syntax and meaning, the three elision rules, `'static` (references vs. bounds), structs holding references, `T: 'a`, returning references to locals, default trait object lifetimes (`Box<dyn Trait + '_>`).
- `smart-pointers` (6): `Box` (recursive types, heap allocation), `Rc` and reference counts, `Weak` and cycles, `Deref` and deref coercion, `Arc` vs. `Rc`.
- `interior-mutability` (4): `Cell` vs. `RefCell`, borrow checks at run time (`BorrowMutError` panics), `Rc<RefCell<T>>`, `try_borrow_mut`.
- `drop` (3): the `Drop` trait, drop order, `std::mem::drop` vs. calling `drop` directly, temporary scopes (the 2024 tail-expression change).

### Traits & generics (`rust-traits`) · icon `box` · color `sw-4`

"Traits, generics, trait objects, closures, iterators and the standard traits."

- `traits` (6): defining and implementing traits, default methods, the orphan rule, supertraits, blanket implementations, calling a method that two traits define.
- `generics` (5): generic functions and structs, trait bounds and `where`, monomorphization, const generics, `impl` blocks for a specific type.
- `trait-objects` (5): `dyn Trait` and dynamic dispatch, `Box<dyn Trait>` vs. generics, dyn compatibility (object safety), `impl Trait` in argument vs. return position.
- `associated-types` (3): associated types vs. generic parameters, `Iterator::Item`, associated constants.
- `std-traits` (7): `derive` (`Debug`, `Clone`, `PartialEq`, `Eq`, `Hash`, `Default`), `Display`, `From` and `Into`, `PartialOrd` vs. `Ord`, `AsRef`.
- `operators` (2): overloading with `std::ops` (`Add`, `Index`), `Neg`.
- `closures` (6): capture by reference, mutable reference or move, `move`, `Fn` vs. `FnMut` vs. `FnOnce`, returning closures (`impl Fn`, `Box<dyn Fn>`).
- `iterators` (8): laziness, `iter` vs. `iter_mut` vs. `into_iter`, `collect` and the turbofish, consuming adapters (`sum`, `fold`, `count`), implementing `Iterator`, `filter`/`map` chains, `peekable` and `rev`.

### Concurrency & async (`rust-concurrency`) · icon `zap` · color `sw-5`

"Threads, Send and Sync, channels, shared state, async/await and Tokio."

- `threads` (4): `thread::spawn` and `JoinHandle::join`, `move` closures and `'static`, scoped threads, a panicking thread.
- `send-sync` (6): what `Send` and `Sync` mean, why `Rc` is neither, auto traits, why `RefCell` isn't `Sync`, `&T: Send` when `T: Sync`.
- `channels` (4): `mpsc` channels, cloning the sender, the receiver's loop ending when every sender drops, `sync_channel` and bounded capacity.
- `shared-state` (7): `Arc<Mutex<T>>`, lock guards and when the lock is released (temporaries in a statement), poisoning, `RwLock`, deadlocks, `OnceLock` and `LazyLock`.
- `atomics` (3): atomic types, `Ordering` (`Relaxed` vs. `SeqCst` at a high level), atomics vs. a mutex.
- `async` (7): `async fn` returns a future, futures are lazy, `.await`, no built-in runtime, `async` blocks and `async move`, async closures, `async fn` in traits.
- `futures` (4): the `Future` trait and `poll`, `Pin` at a high level, sequential awaits vs. `join!`, `select!` and cancellation.
- `tokio` (6): `#[tokio::main]`, `tokio::spawn` and its `Send + 'static` bounds, blocking inside async code and `spawn_blocking`, `tokio::sync::Mutex` vs. `std::sync::Mutex` across an `.await`, `JoinHandle` results.

### Cargo, modules & testing (`rust-cargo`) · icon `git` · color `sw-10`

"Crates, modules and visibility, dependencies, features, workspaces and tests."

- `packages` (4): package vs. crate, `src/main.rs` and `src/lib.rs`, extra binaries in `src/bin`, committing `Cargo.lock`.
- `modules` (6): `mod` and the file layout (`foo.rs` vs. `foo/mod.rs`), `use` and paths (`crate`, `self`, `super`), `pub use` re-exports, `as`.
- `visibility` (4): private by default, `pub(crate)` and `pub(super)`, struct fields vs. enum variants, private items visible to child modules.
- `dependencies` (7): SemVer requirements (caret by default), `Cargo.lock` and `cargo update`, `dev-dependencies`, `path` and `git` dependencies, one crate in two major versions, resolver 3's MSRV-aware choice.
- `features` (4): `[features]`, features are additive, optional dependencies, `default-features = false`.
- `workspaces` (3): one `Cargo.lock` and `target` directory, `members`, inheriting `[workspace.dependencies]`.
- `testing` (7): `#[test]`, `#[cfg(test)] mod tests`, `assert_eq!` and messages, `#[should_panic]`, tests returning `Result`, integration tests in `tests/`, doc tests, tests run in parallel and capture output.
- `docs` (2): `///` vs. `//!`, `cargo doc`.
- `tooling` (5): `cargo check` vs. `cargo build`, Clippy, `rustfmt`, the dev and release profiles, the `edition` key.

## Attribution and provenance

The questions were written with AI assistance for DevQuiz, against the official docs, and every snippet was compiled with rustc 1.98 (edition 2024; Tokio 1.54 for the Tokio questions), including the "does this compile" options and both editions where a question contrasts them. Cargo questions were reproduced in throwaway packages, workspaces and a local registry. A separate agent then fact-checked each file: it re-ran every snippet, opened every reference and anchor, and fixed what failed (wrong explanations, weak distractors, answers given away by length, a manifest Cargo refused to parse, and questions that repeated a fact from another file). A maintainer reviewed a sample.

Some examples were adapted from The Rust Programming Language, Rust by Example, the Edition Guide and the Cargo Book (MIT / Apache-2.0), mostly the Book's chapters 3 to 20 (ownership, structs, enums, collections, errors, generics, traits, lifetimes, closures, iterators, smart pointers, concurrency, async, patterns and advanced traits), and two from the Tokio tutorial (MIT): "Hello Tokio" and "Spawning". All wording is original.
