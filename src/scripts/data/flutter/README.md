# Flutter track

Track `flutter` · "Flutter" · icon `phone` · color `sw-9` · "Dart, widgets, state, navigation, async, testing and the platform."

**Pins:** Dart 3 (sound null safety, records, patterns, sealed and `base`/`final`/`interface` classes) and Flutter 3 stable, with Material 3 as the default. Confirm anything version-sensitive against the stable docs at the time of writing.

## Sources

| Source                                                                                                                      | License   | Use                                                    |
| --------------------------------------------------------------------------------------------------------------------------- | --------- | ------------------------------------------------------ |
| [dart.dev](https://dart.dev), [docs.flutter.dev](https://docs.flutter.dev), [api.flutter.dev](https://api.flutter.dev)      | CC BY 4.0 | Source of truth and references                         |
| [mahmoodhamdi/Flutter-Developer-Interview-Questions](https://github.com/mahmoodhamdi/Flutter-Developer-Interview-Questions) | MIT       | Adapt (its `json_data/flutter` is grouped by subtopic) |
| [justsandip/flutter-interview-questions](https://github.com/justsandip/flutter-interview-questions)                         | MIT       | Adapt                                                  |
| [whatsupcoders/Flutter-Interview-Questions](https://github.com/whatsupcoders/Flutter-Interview-Questions)                   | MIT       | Adapt                                                  |
| [riverpod.dev](https://riverpod.dev), [bloclibrary.dev](https://bloclibrary.dev), [pub.dev](https://pub.dev) package pages  | various   | Facts and references only                              |

**Reference hosts:** `dart.dev`, `docs.flutter.dev`, `api.flutter.dev`, `api.dart.dev`, `riverpod.dev`, `bloclibrary.dev`, `pub.dev`.

**Code:** `dart` for Dart and Flutter, and `yaml` for `pubspec.yaml`.

## Categories

### Dart (`dart`) · icon `code` · color `sw-10`

"Types, null safety, classes, records, patterns, collections and async."

- `null-safety` (6): nullable vs. non-nullable types, `?`, `!`, `??`, `?.`, `late`, `required`, flow analysis and promotion.
- `types` (4): type inference, `var`, `final` vs. `const`, `dynamic` vs. `Object?`, generics and type tests.
- `functions` (4): named and positional parameters, defaults, closures, tear-offs, arrow syntax.
- `classes` (6): constructors (named, factory, `const`, initializer lists, redirecting), getters and setters, `static`.
- `inheritance` (5): `extends`, `implements`, `with` (mixins), abstract classes, class modifiers (`sealed`, `final`, `base`, `interface`), extension methods.
- `records-patterns` (5): records, destructuring, `switch` expressions, exhaustiveness with sealed classes, guards.
- `collections` (4): `List`, `Set`, `Map`, collection `if`/`for`, spread, `Iterable` laziness.
- `async` (4): `Future`, `async`/`await`, `Stream`s (single-subscription vs. broadcast), the event loop and microtasks.
- `errors` (2): exceptions vs. errors, `try`/`on`/`catch`/`finally`, `rethrow`.

### Widgets & layout (`flutter-widgets`) · icon `layout` · color `sw-9`

"Widgets, the element tree, constraints, layout, theming and input."

- `widgets` (5): everything is a widget, `StatelessWidget` vs. `StatefulWidget`, `build`, immutability, `const` widgets.
- `lifecycle` (4): `State` lifecycle (`initState`, `didChangeDependencies`, `didUpdateWidget`, `dispose`), `mounted`.
- `trees` (4): widget, element and render trees, `BuildContext`, keys (`ValueKey`, `GlobalKey`) and when they matter.
- `constraints` (6): "constraints go down, sizes go up, the parent sets the position", unbounded constraints, `Expanded` vs. `Flexible`, overflow errors.
- `layout` (6): `Row`/`Column`/main and cross axis, `Stack`/`Positioned`, `Container`, `Padding`, `SizedBox`, `Wrap`, `LayoutBuilder`.
- `scrolling` (4): `ListView.builder`, slivers, `CustomScrollView`, shrinkWrap costs.
- `theming` (3): `ThemeData`, Material 3, `ColorScheme`, `Theme.of`, text styles.
- `input` (4): `TextField`, `TextEditingController`, `Form` and validation, `GestureDetector` vs. `InkWell`, focus.
- `responsive` (4): `MediaQuery` (and its targeted getters), `LayoutBuilder` breakpoints, `SafeArea`, adaptive widgets.

### State management (`flutter-state`) · icon `grid` · color `sw-6`

"setState, InheritedWidget, Provider, Riverpod, Bloc and choosing between them."

- `setstate` (5): what `setState` does, ephemeral vs. app state, lifting state up.
- `inherited-widget` (4): `InheritedWidget`, `dependOnInheritedWidgetOfExactType`, `updateShouldNotify`.
- `notifiers` (5): `ChangeNotifier`, `ValueNotifier`, `ListenableBuilder`/`ValueListenableBuilder`.
- `provider` (5): `ChangeNotifierProvider`, `context.watch` vs. `context.read` vs. `select`, `Consumer`.
- `riverpod` (7): providers, `ref.watch`/`read`/`listen`, `Notifier`/`AsyncNotifier`, `AsyncValue`, `autoDispose`, `family`.
- `bloc` (7): `Cubit` vs. `Bloc`, events and states, `BlocBuilder`/`BlocListener`/`BlocProvider`, immutability of states.
- `architecture` (5): separating UI and logic, repositories, unidirectional data flow, testing state outside widgets.
- `rebuilds` (2): limiting rebuild scope, `const`, selectors.

### Navigation & async (`flutter-async`) · icon `zap` · color `sw-5`

"Navigator, go_router, deep links, Futures and Streams in the UI, isolates and networking."

- `navigator` (6): `Navigator.push`/`pop`, returning results, `MaterialPageRoute`, named routes and their limits, `PopScope`.
- `router` (6): `go_router` routes, path and query parameters, `ShellRoute`, redirects, `context.go` vs. `context.push`.
- `deep-links` (3): deep linking on Android and iOS, the Router API.
- `future-builder` (5): `FutureBuilder`, `StreamBuilder`, `ConnectionState`, not creating the future in `build`.
- `networking` (6): `http` package, JSON decoding, `fromJson`/`toJson`, error handling, `json_serializable`.
- `isolates` (5): the single UI isolate, jank from heavy work, `Isolate.run`, `compute`.
- `persistence` (5): `shared_preferences`, files, SQLite, choosing storage, secure storage.
- `context-async` (4): using `BuildContext` across async gaps, `mounted` checks.

### Testing, performance & platform (`flutter-platform`) · icon `bug` · color `sw-2`

"Unit, widget and integration tests, performance, build modes and native integration."

- `unit-tests` (4): the `test` package, `group`, `setUp`, `expect`, matchers, mocking with `mocktail`/`mockito`.
- `widget-tests` (6): `testWidgets`, `WidgetTester`, `pump` vs. `pumpAndSettle`, finders, golden tests.
- `integration-tests` (3): the `integration_test` package, running on devices.
- `rendering` (5): the frame pipeline (build, layout, paint, composite), Impeller, raster vs. UI thread jank.
- `performance` (6): DevTools (performance view, widget rebuild stats), `const`, `RepaintBoundary`, list builders, expensive `saveLayer`/opacity.
- `build-modes` (4): debug (JIT, hot reload) vs. profile vs. release (AOT), hot reload vs. hot restart.
- `platform-channels` (5): `MethodChannel`, `EventChannel`, Pigeon, FFI, plugins vs. packages.
- `packages` (4): `pubspec.yaml`, version constraints, `pub get`/`upgrade`, `dependency_overrides`.
- `release` (3): flavors, app signing, `--obfuscate`, app size.

## Attribution and provenance

The questions were written with AI assistance for DevQuiz, against the official docs. A separate agent then fact-checked each one: it opened the references, ran the Dart snippets on a Dart 3 SDK, and read the Flutter framework source where the docs were silent. A maintainer reviewed a sample.

Some questions were adapted from MIT-licensed banks. They were turned into multiple choice, rewritten, and corrected where they disagreed with the docs:

- **[mahmoodhamdi/Flutter-Developer-Interview-Questions](https://github.com/mahmoodhamdi/Flutter-Developer-Interview-Questions)** (MIT, © 2024 Awesome Notifications Guide), `json_data/flutter/`:
  - `dart.json`: 005, 007, 008, 016, 031, 047, 053, 057
  - `widgets.json`: 002, 009, 011, 012, 018, 019, 046, 049, 051, 055
  - `basics.json`: 008, 013, 027, 029, 030, 037, 042, 047, 048
  - `ui_ux.json`: 003, 006
  - `flutter_internals.json`: 005, 010, 035, 052, 053
  - `state-management.json`: 009, 018, 042, 045, 051, 052, 054, 055, 058
  - `navigation.json`: 010, 015, 056, 057, 058
  - `async_programming.json`: 009
  - `networking.json`: 003, 016, 027, 044
  - `database_and_storage.json`: 007, 011
  - `testing.json`: 017, 053, 054, 056
  - `performance.json`: 006, 009, 042, 054, 059
  - `packages_and_plugins.json`: 001, 005
  - `deployment.json`: 016
- **[whatsupcoders/Flutter-Interview-Questions](https://github.com/whatsupcoders/Flutter-Interview-Questions)** (MIT, © 2019 Whatsupcoders), `README.md`: "What is ephemeral state?" and "What is an InheritedWidget?"

Everything else is original.

> MIT License: Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.
