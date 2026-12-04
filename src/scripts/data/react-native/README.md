# React Native track

Track `react-native` · "React Native" · icon `phone` · color `sw-10` · "Core components, navigation, native modules and Expo, performance and testing."

**Pins:** React Native 0.8x with the **New Architecture** (the default since 0.76; the legacy architecture is gone from recent versions), React 19, Hermes, the current Expo SDK, React Navigation 7 and Expo Router. Avoid anything that only applies to the legacy bridge, except in questions that explicitly contrast old and new.

## Sources

No licensed React Native question bank was found (`samsoul16/react-native-interview-questions` has no license), so every question is written from the docs.

| Source                                                                                                                                               | License   | Use                            |
| ---------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------------------------------ |
| [reactnative.dev](https://reactnative.dev)                                                                                                           | CC BY 4.0 | Source of truth and references |
| [docs.expo.dev](https://docs.expo.dev), [reactnavigation.org](https://reactnavigation.org)                                                           | MIT       | Source of truth and references |
| [docs.swmansion.com](https://docs.swmansion.com) (Reanimated, Gesture Handler), [callstack.github.io](https://callstack.github.io) (Testing Library) | MIT       | Facts and references           |

**Reference hosts:** `reactnative.dev`, `docs.expo.dev`, `reactnavigation.org`, `docs.swmansion.com`, `callstack.github.io`, `react.dev`, `developer.mozilla.org`.

**Code:** `tsx`, and `json` for config.

## Categories

### React Native core (`rn-core`) · icon `phone` · color `sw-10`

"Core components, styling, Flexbox, platform differences and the JS runtime."

- `components` (6): `View`, `Text` (all text inside `Text`), `Image`, `ScrollView`, `Pressable`, `TextInput`, `Modal`.
- `styling` (6): `StyleSheet.create`, style arrays, no cascade or inheritance (except inside `Text`), unitless density-independent pixels.
- `flexbox` (6): the defaults that differ from the web (`flexDirection: column`, `alignContent`, `flexShrink`), `flex: 1`.
- `platform` (5): `Platform.OS`/`Platform.select`, `.ios.tsx`/`.android.tsx` files, `SafeAreaView`, `useWindowDimensions`.
- `input` (4): `TextInput` (controlled), the keyboard (`KeyboardAvoidingView`), `Pressable` vs. the Touchable components.
- `architecture` (5): the JS thread vs. the UI thread, Hermes, how a component becomes a native view.
- `assets` (4): images (`require` vs. URI, sizes, resolution suffixes), fonts, `Dimensions` vs. `PixelRatio`.
- `accessibility` (4): `accessible`, `accessibilityLabel`/`role`/`state`, screen readers on iOS and Android.

### Navigation (`rn-navigation`) · icon `grid` · color `sw-7`

"React Navigation stacks, tabs and drawers, params, Expo Router and deep links."

- `stack` (7): native stack, `navigate` vs. `push` vs. `goBack` vs. `popTo`, headers, screen options.
- `params` (5): passing params, `route.params`, updating params, typing params with TypeScript.
- `tabs-drawer` (5): bottom tabs, drawer, nesting navigators and what nesting means for `navigate`.
- `lifecycle` (5): screens stay mounted in a stack, `useFocusEffect`, `useIsFocused`, focus and blur events.
- `expo-router` (8): file-based routes, `_layout`, dynamic `[id]` routes, groups, `Link`, `useLocalSearchParams`, typed routes.
- `deep-links` (5): linking config, URL schemes vs. universal and app links, handling links at launch.
- `auth-flow` (5): protected screens, switching navigators on auth state, redirects.

### Native & Expo (`rn-native`) · icon `cpu` · color `sw-3`

"The New Architecture, native modules, Expo, EAS builds and updates, and permissions."

- `new-architecture` (7): JSI, Fabric, Turbo Modules, Codegen, bridgeless mode, synchronous native calls.
- `native-modules` (5): when you need native code, Expo Modules API vs. Turbo Modules, autolinking.
- `expo` (6): Expo Go vs. development builds, prebuild and Continuous Native Generation, config plugins, `app.json`/`app.config`.
- `eas` (5): EAS Build, EAS Submit, build profiles, credentials.
- `updates` (5): over-the-air updates (EAS Update), runtime versions, what can't be updated over the air, store rules.
- `permissions` (4): requesting permissions at runtime, Info.plist and AndroidManifest entries, denied permissions.
- `storage` (4): AsyncStorage, SecureStore, SQLite, MMKV and what each is for.
- `env` (4): environment variables (`EXPO_PUBLIC_`), secrets don't belong in the bundle, app variants.

### Lists & performance (`rn-performance`) · icon `zap` · color `sw-5`

"FlatList and virtualization, re-renders, animations, images and app startup."

- `flatlist` (8): `FlatList` vs. `ScrollView`, `keyExtractor`, `renderItem`, `getItemLayout`, `initialNumToRender`, `windowSize`, `SectionList`.
- `virtualization` (4): why lists virtualize, blank areas, FlashList's cell recycling.
- `rerenders` (6): `React.memo`, `useCallback` for item components, stable props, the React Compiler.
- `animations` (7): `Animated` with `useNativeDriver`, Reanimated worklets and shared values on the UI thread, Layout Animations, gestures.
- `threads` (4): JS thread vs. UI thread frame drops, `InteractionManager`, offloading work.
- `images` (4): caching, resizing, `expo-image`, memory.
- `startup` (4): Hermes bytecode, bundle size, lazy loading, inline requires.
- `profiling` (3): the Perf Monitor, React DevTools profiler, React Native DevTools.

### Testing & debugging (`rn-testing`) · icon `bug` · color `sw-2`

"Unit and component tests, end-to-end tests, debugging tools and common errors."

- `jest` (6): Jest with the `react-native` preset, mocking native modules, timers.
- `testing-library` (8): React Native Testing Library, `render`, `screen` queries by role and text, `userEvent`/`fireEvent`, async `findBy`.
- `e2e` (5): Detox vs. Maestro, gray-box vs. black-box, test IDs.
- `debugging` (7): React Native DevTools, console logs, breakpoints, network inspection, the error overlay (LogBox).
- `errors` (6): red screens vs. yellow boxes, "Text strings must be rendered within a Text component", Metro cache issues, native build failures.
- `metro` (4): what Metro does, resolution, Fast Refresh and its limits.
- `release` (4): release vs. debug builds, source maps, crash reporting.
