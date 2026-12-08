---
name: saas-ui-redesign
description: Redesign a Vue 3 application's UI into a modern, polished SaaS-style interface with a vertical navigation sidebar on the left instead of a top nav bar, a consistent spacing scale, and a cohesive design system. Use this skill whenever the user asks to redesign, restyle, modernize, or "make it look professional" for a Vue app, mentions a sidebar or left navigation, wants a SaaS or admin-dashboard look, or complains about inconsistent spacing or an outdated top navbar, even if they never say "SaaS".
---

# SaaS UI Redesign for Vue 3

Turn a Vue 3 app with a top navigation bar into a modern SaaS-style interface: a fixed left sidebar, a slim top bar for page-level controls, and a consistent visual system underneath. The goal is a *visual and structural* refresh. The app must behave exactly as it did before, because a redesign that breaks data loading or routing is worse than no redesign.

## Ground rules (and why)

- **Change presentation, not behavior.** Keep routes, props, emitted events, API calls, i18n keys and reactive logic as they are. Reviewers can then judge the redesign by eye, and regressions are easy to spot.
- **Tokens first, components second.** Define colors, spacing, radius and shadows once as CSS variables, then reference them everywhere. Inconsistent spacing almost always comes from hard-coded pixel values scattered across files, so the fix is to remove those, not to nudge them.
- **Follow the project's own rules.** Read `CLAUDE.md` and any `.claude/agents` first. If the project mandates a Vue specialist subagent for `.vue` edits, delegate to it. Respect stated palettes (for example slate/gray) and constraints such as "no emojis in UI" or "custom SVG charts". Extend the existing palette instead of replacing it.
- **Comment non-obvious logic** you add (for example the mobile drawer toggle), per the project's commenting rule.

## Workflow

### 1. Survey before touching anything
- Find the app shell (usually `App.vue`): the header/nav markup, router links, global slots like a filter bar, modals, language switcher, profile menu.
- List routes from the router file; these become sidebar items.
- Find where global styles live and how components currently style themselves (scoped vs global, hard-coded values). Run `grep` for repeated `padding:`/`margin:`/`gap:` values to see how inconsistent things are.
- Note which controls live in the top bar today (language, profile, filters). Each needs a new home.
- Take a "before" screenshot if a browser is available, so the result can be compared.

### 2. Add the design tokens
Create or extend a global stylesheet (or the `:root` block in the shell) using the scales in `references/design-tokens.md`. Reuse existing color values as the starting point so the app keeps its identity.

### 3. Rebuild the shell
Replace the top nav with the layout in `references/sidebar-shell.md`:
- **Sidebar** (fixed, ~240px): brand block at top, nav items in the middle with an icon, label and clear active state, utilities (language, profile) at the bottom.
- **Main area**: a slim top bar for the page title and page-level controls, then the content with a max width and consistent padding.
- Keep every existing `router-link` target. Derive items from a single array so adding a route is a one-line change.
- Use inline SVG icons (no new dependency, no emoji). Keep them 20px with a 1.75 stroke.
- **Responsive**: below ~900px the sidebar becomes an off-canvas drawer opened by a hamburger button. Without this the redesign fails on tablets and narrow windows.
- **Accessibility**: `<nav aria-label>`, `aria-current="page"` on the active link, visible focus rings, and sufficient contrast.

### 4. Restyle the pages
Apply the system to each view and component in turn, in this order: shared primitives (cards, buttons, inputs, tables, badges, modals) then views. Check against this list:
- All spacing comes from the scale; no stray one-off values.
- Cards share one radius, border and shadow; section headings share one size and weight.
- Tables: header row muted and uppercase-small, comfortable row height, subtle row hover, numbers right-aligned.
- Status colors stay semantic (success, info, warning, danger) and use soft tinted badges rather than saturated blocks.
- Charts and custom SVG keep working; only adjust surrounding containers and colors.
- Loading, empty and error states exist and look intentional.

Do not rewrite component logic or template structure beyond what the layout needs. Prefer changing classes and CSS over restructuring.

### 5. Verify
- Start the dev server and open every route. Confirm the sidebar highlights the right item, no console errors appear, data still loads, and filters still work.
- Check at desktop (1440px), tablet (~800px) and mobile (~390px) widths.
- Compare with the "before" screenshots. Fix anything that regressed.
- Finish with a short summary: what changed, which files, and anything you deliberately left alone.

## What "polished" means here

Restraint beats decoration. A calm neutral surface, one accent color, generous but consistent whitespace, clear hierarchy (page title, section title, label, value) and subtle depth (1px borders, very soft shadows). If a choice is between adding an effect and removing clutter, remove clutter.

## Reference files
- `references/design-tokens.md`: spacing, radius, shadow, type and color scales as CSS variables. Read in step 2.
- `references/sidebar-shell.md`: layout skeleton, sidebar markup and CSS, mobile drawer. Read in step 3.
