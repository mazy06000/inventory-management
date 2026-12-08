# Vue 3 component checklist

Each item says what to look for, how to confirm it, and the usual fix. Confirm every hit in context before reporting it.

## Contents
1. Rendering performance
2. Reactivity and lifecycle
3. Code reuse
4. Structure and API
5. Grep recipes

---

## 1. Rendering performance

### 1.1 Method or heavy expression in the template that should be `computed`
- **Look for:** `{{ formatTotal(items) }}`, `v-for="o in sortOrders(orders)"`, `.filter(`/`.sort(`/`.reduce(` inside the template, or a method whose result depends only on reactive state.
- **Why:** methods re-run on every render of the component; `computed` caches until its dependencies change.
- **Confirm:** the function takes no per-item argument (or can be precomputed per list), and has no side effects.
- **Fix:** move into `computed`. For per-item formatting inside `v-for`, precompute a mapped list in a computed (`rows = computed(() => orders.value.map(o => ({ ...o, totalLabel: fmt(o.total) })))`).

### 1.2 `.sort()` mutating reactive arrays
- **Look for:** `items.value.sort(...)` or `props.list.sort(...)` inside a computed or template.
- **Why:** `sort` mutates in place, triggering reactivity loops or mutating props.
- **Fix:** `[...items.value].sort(...)` or `items.value.toSorted(...)`.

### 1.3 `v-if` and `v-for` on the same element
- **Why:** in Vue 3 `v-if` runs first and can't see the loop variable; it's a bug or a wasted render.
- **Fix:** filter in a computed, or wrap with `<template v-for>` and put `v-if` inside.

### 1.4 Index keys on dynamic lists
- **Look for:** `:key="index"` / `:key="i"` where the list can be filtered, sorted, or have items added/removed.
- **Why:** Vue reuses DOM nodes by position, causing wrong state in rows and extra patching.
- **Fix:** use a stable id (`sku`, `id`, `month`). Index keys on static lists are fine; say so in "Not flagged".

### 1.5 Large data held in deep reactivity
- **Look for:** big arrays/objects from the API stored in `ref`/`reactive` but only ever replaced wholesale, never mutated field by field.
- **Fix:** `shallowRef` (and replace the value), or `markRaw` for third-party instances (charts, maps).

### 1.6 Deep or broad watchers
- **Look for:** `watch(obj, fn, { deep: true })` where only one or two fields matter; `watch` that recomputes derived data (should be `computed`).
- **Fix:** watch a getter `() => obj.value.field`, or replace with `computed`.

### 1.7 Heavy, rarely shown children loaded eagerly
- **Look for:** large modals/charts imported at the top of a view and only shown on click.
- **Fix:** `defineAsyncComponent(() => import('./BigModal.vue'))` plus `v-if` so the code loads on demand.

### 1.8 `v-show` vs `v-if`
- **Rule:** `v-show` for frequently toggled UI (tabs, dropdowns); `v-if` for rarely shown or expensive content (modals with their own data loading). Flag only when the choice clearly costs something.

### 1.9 Repeated formatter construction
- **Look for:** `new Intl.NumberFormat(...)` or `toLocaleString('en-US', {...})` called per cell in big tables.
- **Fix:** create the formatter once at module scope and reuse `fmt.format(value)`.

## 2. Reactivity and lifecycle

### 2.1 Listeners, timers, observers without cleanup
- **Look for:** `addEventListener`, `setInterval`, `setTimeout` loops, `matchMedia(...).addEventListener`, `ResizeObserver` in `onMounted` with no matching removal in `onBeforeUnmount`/`onUnmounted`.
- **Why:** leaks and duplicate handlers after navigating back and forth.

### 2.2 Prop mutation
- **Look for:** assignments to `props.x` or mutating methods on prop arrays/objects.
- **Fix:** emit an event (`emit('update:x', value)`) or copy into local state.

### 2.3 Destructured props / lost reactivity
- **Look for:** `const { items } = props` in `setup()` (outside `<script setup>` with Vue 3.5 reactive destructure).
- **Fix:** `toRefs(props)` or access `props.items` inside computed.

### 2.4 Unvalidated dates
- **Look for:** `new Date(x).getMonth()` etc. on API data without an `isNaN(d.getTime())` check.

### 2.5 Missing loading/error states
- **Look for:** async loads without `try/catch/finally` or without a loading/error ref used in the template.

## 3. Code reuse

### 3.1 Duplicated helpers across files
- **Look for:** `formatCurrency`, `formatNumber`, `formatDate`, `getStatusClass`, `statusColor` maps defined in several components.
- **Confirm:** grep the scope and list every file and line; check whether the bodies are actually equivalent (different decimals or currencies count as a difference worth noting).
- **Fix:** one module (`src/utils/format.js`) or composable (`useFormatters()`), with the signature and the list of files that would import it.

### 3.2 Duplicated data-loading boilerplate
- **Look for:** the same `loading/error/data` refs plus `try/catch/finally` plus "reload when filters change" watcher in several views.
- **Fix:** a composable such as `useAsyncData(fetcher, deps)` returning `{ data, loading, error, reload }`. Check first whether the project already has one.

### 3.3 Copy-pasted template blocks
- **Look for:** repeated stat cards, modal shells (overlay + header + close button), table headers, empty states.
- **Fix:** a child component with props/slots; name the props and slots in the report.

### 3.4 Duplicated styles
- **Look for:** the same CSS block in several scoped styles, hard-coded colours or z-index values when design tokens/CSS variables exist.
- **Fix:** shared class or token; point to the existing token file if there is one.

## 4. Structure and API

### 4.1 Size and responsibilities
- Script > ~300 lines or template > ~150 lines, or a component doing data loading, heavy transformation and several unrelated UI sections. Suggest a concrete split (which sections become which child components, which logic becomes which composable).

### 4.2 Unregistered or unused components and values
- **Look for:** a tag like `<PurchaseOrderModal>` in the template with no import/registration (runtime warning, renders nothing), imports never used, refs returned from `setup()` but not used in the template.
- These are cheap to confirm with grep and usually High (unregistered) or Low (unused).

### 4.3 Props and emits
- Props without types/defaults; emits not declared in `emits`; events named inconsistently.

### 4.4 API style consistency
- Options API mixed with Composition API in the same project or component, when the project standard is one of them.

## 5. Grep recipes

Run from the client `src` folder:

```bash
grep -rnE ':key="(index|i|idx)"' --include=*.vue .
grep -rnE 'v-for=.*v-if|v-if=.*v-for' --include=*.vue .
grep -rnE '(function|const) (format[A-Z][a-zA-Z]*|get[A-Z][a-zA-Z]*Class)' --include=*.vue .
grep -rnE 'addEventListener|setInterval|ResizeObserver' --include=*.vue .
grep -rnE 'deep: *true' --include=*.vue .
grep -rnE 'new Date\(' --include=*.vue .
wc -l $(find . -name '*.vue') | sort -n
```

For "used but not registered": list PascalCase tags in a template (`grep -oE '<[A-Z][A-Za-z]+' File.vue | sort -u`) and compare with its imports and `components: {}`.
