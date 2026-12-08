---
name: vue-component-analyzer
description: Analyze Vue 3 single-file components (.vue) for structure, rendering performance and code reuse, and produce a prioritized findings report with file:line evidence and concrete fix snippets, without editing code. Use this whenever the user asks to review, audit, analyze or "look over" Vue components or views, asks why a Vue page is slow or re-renders too much, wants to find duplicated logic or formatting helpers across components, asks what to extract into composables or child components, or wants to know if a component is too big - even if they don't say "analyze" or name this skill.
---

# Vue Component Analyzer

Produce a **report**, not a refactor. The person reading it decides what to change, so every finding must carry enough evidence (file, line, the offending code) and a concrete fix that they can act on without re-deriving your reasoning. Do not edit source files; if the user later asks you to apply fixes, that is a separate step.

## Workflow

1. **Scope.** Work out which files are in play: a single `.vue` file, a folder, or "the app" (then `src/views/**/*.vue`, `src/components/**/*.vue`, plus `src/composables/**` and any shared utils so you know what already exists for reuse). Note line counts with `wc -l`; size is itself a signal.
2. **Read project conventions first.** Check for `CLAUDE.md` (root and client), `package.json` (Vue version, router, Pinia, VueUse) and existing composables. Findings must fit the project: don't recommend Pinia if the project deliberately uses module-level composable state, and do reuse an existing composable instead of inventing a new one.
3. **Inspect each component** against the checklist in `references/checklist.md`. Read the whole file: template, script and style. Use `grep` across the scope to confirm duplication claims (e.g. the same formatter in five files) rather than guessing.
4. **Verify before reporting.** For each candidate finding, re-open the exact lines and confirm the issue is real in context. Drop anything you can't point to. A short list of true findings is worth far more than a long list padded with maybes, because readers stop trusting a report after the first false positive.
5. **Prioritize and write the report** using the format below.

## What to look for (summary)

The full checklist with examples is in `references/checklist.md`. Read it the first time you use this skill in a session. In short:

- **Rendering performance:** methods or inline expressions in templates that should be `computed`; expensive work (sort, filter, reduce, `new Date`, `toLocaleString` in loops) recomputed on every render; `v-if` together with `v-for` on one element; `:key="index"` on lists that reorder or filter; large reactive objects that only need `shallowRef`/`markRaw`; deep watchers where a narrower source would do; `v-show` vs `v-if` misuse for frequently toggled vs rarely shown content; missing `defineAsyncComponent` for heavy, rarely opened modals.
- **Correctness that hurts perf or reuse:** mutating props, watchers that never get cleaned up, event listeners or intervals added in `onMounted` without removal, unvalidated `new Date(...)` before `.getMonth()`.
- **Code reuse:** duplicated helpers (currency/number/date formatters, status-to-colour maps), duplicated fetch/loading/error boilerplate that belongs in a composable, copy-pasted template blocks (stat cards, modals, tables) that should be a child component, duplicated CSS blocks that should be shared classes or tokens.
- **Structure:** components over ~300 lines of script or ~150 lines of template, components with several unrelated responsibilities, Options API mixed with Composition API, props without types, unused imports/refs/returned values, components used in templates but never imported or registered.

## Report format

Use this structure so reports are consistent and scannable:

```markdown
# Vue component analysis: <scope>

## Summary
<2-4 sentences: overall health, the biggest wins, how many findings by priority.>

| File | Lines | Findings (H/M/L) |
|------|-------|------------------|
| views/Dashboard.vue | 1294 | 2 / 3 / 1 |

## High priority
### H1. <Short title> - `path/File.vue:123`
**Category:** Performance | Reuse | Structure | Correctness
**Problem:** <what is wrong and why it matters here, one short paragraph>
**Evidence:**
```vue
<the actual lines, trimmed>
```
**Fix:**
```js
<concrete replacement code>
```
**Impact:** <what improves, e.g. "sorting 250 orders no longer runs on every keystroke">

## Medium priority
...

## Low priority
...

## Reuse opportunities
<Cross-file items: name the new composable/component, its API (args, return values) and every file that would use it.>

## Not flagged
<Optional: one line each for things you checked and deliberately left, so the reader knows they were considered.>
```

### Priority guide

- **High:** a real bug or runtime error, or a performance cost that grows with data (work inside loops/renders over lists, leaks).
- **Medium:** measurable but bounded cost, or duplication across 3+ files.
- **Low:** style, small duplication, readability.

Number findings (H1, M2...) so the user can say "apply H1 and M3". Keep each finding self-contained. Prefer fewer, well-evidenced findings over exhaustive lists; if a pattern repeats in many places, report it once and list the locations.

## Things to avoid

- Don't flag what a linter or formatter catches (spacing, quotes, semicolons) unless it hides a bug.
- Don't recommend micro-optimisations without a reason they matter here (`v-once` on static text that renders once is noise).
- Don't recommend new dependencies when a few lines or an existing composable will do.
- Don't paste whole files into the report; trim evidence to the lines that show the problem.
- Don't change the code. If you notice something urgent (like a component that's used but never imported), put it at the top of High priority.

If you're asked to save the report, write it to a markdown file (default `vue-analysis.md` in the project root, or the path the user gives).
