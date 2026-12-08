# Sidebar shell

A starting skeleton for the app shell (`App.vue`). Adapt names, routes, i18n calls and slots to the project. Keep existing components (filter bar, modals, profile menu, language switcher) and just relocate them.

## Layout

```
+-----------+--------------------------------------------+
| Sidebar   | Top bar: page title        [page controls] |
| brand     +--------------------------------------------+
| nav items | (optional) filter bar                      |
|           |  Content (max width, padded)               |
| utilities |                                            |
+-----------+--------------------------------------------+
```

Where each current top-nav element goes:

| Currently in top nav | Move to |
|---|---|
| Logo / company name | Sidebar, top |
| Route tabs | Sidebar, middle (icon + label) |
| Language switcher | Sidebar bottom, or top bar right |
| Profile menu | Sidebar bottom (user block) or top bar right |
| Global filter bar | Directly under the top bar, inside the main column |

## Template

```vue
<template>
  <div class="shell">
    <aside class="sidebar" :class="{ open: sidebarOpen }">
      <div class="sidebar-brand">
        <h1>{{ t('nav.companyName') }}</h1>
        <span>{{ t('nav.subtitle') }}</span>
      </div>

      <nav class="sidebar-nav" aria-label="Main">
        <router-link
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="nav-link"
          @click="sidebarOpen = false"
        >
          <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
               stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path :d="item.icon" />
          </svg>
          <span>{{ item.label }}</span>
        </router-link>
      </nav>

      <div class="sidebar-footer">
        <LanguageSwitcher />
        <ProfileMenu @show-profile-details="showProfileDetails = true" @show-tasks="showTasks = true" />
      </div>
    </aside>

    <div v-if="sidebarOpen" class="scrim" @click="sidebarOpen = false"></div>

    <div class="main">
      <header class="topbar">
        <button class="menu-btn" aria-label="Open navigation" @click="sidebarOpen = true">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <h2 class="page-title">{{ currentTitle }}</h2>
      </header>
      <FilterBar />
      <main class="content"><router-view /></main>
    </div>
    <!-- existing modals stay here unchanged -->
  </div>
</template>
```

```js
// In setup(): single source of truth for navigation.
// `icon` is an SVG path "d" string (Lucide/Feather-style, 24x24 grid), so no icon package is needed.
const navItems = computed(() => [
  { to: '/',          label: t('nav.overview'),  icon: 'M3 12l9-9 9 9M5 10v10h14V10' },
  { to: '/inventory', label: t('nav.inventory'), icon: 'M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8' },
  // ...one entry per existing route, labels from the existing i18n keys
])
const sidebarOpen = ref(false)   // only meaningful below the mobile breakpoint
// Derive the top bar title from the active nav item so it never drifts from the sidebar.
const currentTitle = computed(() => navItems.value.find(i => i.to === route.path)?.label ?? '')
```

`route` comes from `useRoute()` (import it from `vue-router`).

## CSS

```css
.shell { display: flex; min-height: 100vh; background: var(--bg-app); font-family: var(--font); color: var(--text); }

.sidebar {
  position: fixed; inset: 0 auto 0 0; width: var(--sidebar-width);
  display: flex; flex-direction: column;
  background: var(--bg-surface); border-right: 1px solid var(--border);
  padding: var(--space-5) var(--space-3); z-index: 40;
}
.sidebar-brand { padding: 0 var(--space-3) var(--space-5); }
.sidebar-brand h1 { margin: 0; font-size: var(--text-lg); font-weight: 650; }
.sidebar-brand span { font-size: var(--text-xs); color: var(--text-muted); }

.sidebar-nav { display: flex; flex-direction: column; gap: var(--space-1); flex: 1; overflow-y: auto; }
.nav-link {
  display: flex; align-items: center; gap: var(--space-3);
  height: 40px; padding: 0 var(--space-3); border-radius: var(--radius-md);
  color: var(--text-muted); font-size: var(--text-base); font-weight: 500; text-decoration: none;
  transition: background var(--transition), color var(--transition);
}
.nav-link:hover { background: var(--bg-subtle); color: var(--text); }
/* router-link adds this class for the active route, so no manual $route check is needed */
.nav-link.router-link-exact-active { background: var(--accent-soft); color: var(--accent); }
.nav-link:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.nav-icon { width: 20px; height: 20px; flex: none; }

.sidebar-footer { border-top: 1px solid var(--border); padding-top: var(--space-4); display: grid; gap: var(--space-3); }

.main { flex: 1; margin-left: var(--sidebar-width); min-width: 0; display: flex; flex-direction: column; }
.topbar {
  position: sticky; top: 0; z-index: 30; height: var(--topbar-height);
  display: flex; align-items: center; gap: var(--space-3);
  padding: 0 var(--space-8); background: var(--bg-surface); border-bottom: 1px solid var(--border);
}
.page-title { margin: 0; font-size: var(--text-xl); font-weight: 650; }
.content { width: 100%; max-width: var(--content-max); padding: var(--space-8); margin: 0 auto; }

.menu-btn, .scrim { display: none; }

/* Mobile: the sidebar becomes an off-canvas drawer */
@media (max-width: 900px) {
  .sidebar { transform: translateX(-100%); transition: transform 200ms ease; box-shadow: var(--shadow-lg); }
  .sidebar.open { transform: none; }
  .scrim { display: block; position: fixed; inset: 0; background: rgba(15, 23, 42, .45); z-index: 35; }
  .main { margin-left: 0; }
  .menu-btn { display: inline-flex; background: none; border: 0; padding: var(--space-2); border-radius: var(--radius-md); color: var(--text); }
  .topbar { padding: 0 var(--space-4); }
  .content { padding: var(--space-4); }
}
```

## Pitfalls

- Remove the old `.top-nav` / `.nav-container` / `.nav-tabs` CSS once replaced, otherwise stale rules leak into the new layout.
- Views that used `100vw` or a fixed top offset (sticky headers at `top: 60px`) need updating for the new top bar height.
- A modal's `z-index` must stay above the sidebar (40) and top bar (30).
- If `FilterBar` was `position: sticky` under the old header, re-anchor it to `top: var(--topbar-height)`.
- Avoid `$route.path === '/'` for the active state of `/`; `router-link-exact-active` handles this correctly.
