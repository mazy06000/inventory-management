<template>
  <div class="shell" :class="{ collapsed: isCollapsed }">
    <!-- On mobile the closed drawer is off-canvas; inert keeps its links out of the Tab order -->
    <aside
      id="app-sidebar"
      class="sidebar"
      :class="{ open: drawerOpen }"
      :inert="(isMobile && !drawerOpen) || undefined"
    >
      <div class="sidebar-brand">
        <span class="brand-mark" aria-hidden="true">{{ brandInitial }}</span>
        <div class="brand-text">
          <h1>{{ t('nav.companyName') }}</h1>
          <span>{{ t('nav.subtitle') }}</span>
        </div>
      </div>

      <nav class="sidebar-nav" :aria-label="t('nav.mainNavigation')">
        <router-link
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="nav-link"
          :class="{ active: isActive(item) }"
          :aria-current="isActive(item) ? 'page' : undefined"
          :title="isCollapsed ? item.label : undefined"
          @click="closeDrawer"
        >
          <svg
            class="nav-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path :d="item.icon" />
          </svg>
          <span class="nav-label">{{ item.label }}</span>
        </router-link>
      </nav>

      <div class="sidebar-footer">
        <div class="sidebar-footer-row">
          <LanguageSwitcher class="sidebar-footer-grow" :collapsed="isCollapsed" />
          <!-- Stable label + aria-pressed (a toggle), title names the action for sighted users.
               The icon shows the theme you would switch to: moon in light, sun in dark. -->
          <button
            class="theme-toggle"
            type="button"
            :aria-label="t('theme.darkMode')"
            :aria-pressed="isDark"
            :title="isDark ? t('theme.switchToLight') : t('theme.switchToDark')"
            @click="toggleTheme"
          >
            <svg
              v-if="isDark"
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              stroke-width="1.75"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="4" />
              <path
                d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
              />
            </svg>
            <svg
              v-else
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              stroke-width="1.75"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
            </svg>
          </button>
        </div>
        <ProfileMenu
          :collapsed="isCollapsed"
          @show-profile-details="showProfileDetails = true"
          @show-tasks="showTasks = true"
        />
      </div>
    </aside>

    <!-- Scrim only exists while the mobile drawer is open; clicking it closes the drawer -->
    <div v-if="drawerOpen" class="scrim" @click="closeDrawer"></div>

    <!-- While the drawer is open the page behind it is inert, which traps focus in the drawer -->
    <div class="main" :inert="drawerOpen || undefined">
      <header class="topbar">
        <button
          ref="menuBtn"
          class="menu-btn"
          type="button"
          :aria-label="menuLabel"
          :aria-expanded="isMobile ? drawerOpen : !isCollapsed"
          aria-controls="app-sidebar"
          @click="onMenuClick"
        >
          <svg
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <h2 class="page-title">{{ currentTitle }}</h2>
      </header>
      <FilterBar />
      <main class="main-content">
        <router-view />
      </main>
    </div>

    <ProfileDetailsModal :is-open="showProfileDetails" @close="showProfileDetails = false" />

    <TasksModal
      :is-open="showTasks"
      :tasks="tasks"
      @close="showTasks = false"
      :error="taskError"
      @add-task="addTask"
      @delete-task="deleteTask"
      @toggle-task="toggleTask"
    />
  </div>
</template>

<script>
import { ref, onMounted, onBeforeUnmount, computed, watch, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { api } from './api'
import { useAuth } from './composables/useAuth'
import { useI18n } from './composables/useI18n'
import { useTheme } from './composables/useTheme'
import FilterBar from './components/FilterBar.vue'
import ProfileMenu from './components/ProfileMenu.vue'
import ProfileDetailsModal from './components/ProfileDetailsModal.vue'
import TasksModal from './components/TasksModal.vue'
import LanguageSwitcher from './components/LanguageSwitcher.vue'

const COLLAPSE_KEY = 'sidebar-collapsed'
// Must match the max-width media query in the styles below
const MOBILE_QUERY = '(max-width: 900px)'

// localStorage can throw (private mode, blocked storage); fall back to expanded
const readCollapsed = () => {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === '1'
  } catch {
    return false
  }
}

export default {
  name: 'App',
  components: {
    FilterBar,
    ProfileMenu,
    ProfileDetailsModal,
    TasksModal,
    LanguageSwitcher
  },
  setup() {
    const { currentUser } = useAuth()
    const { t } = useI18n()
    const { isDark, toggleTheme } = useTheme()
    const route = useRoute()
    const showProfileDetails = ref(false)
    const showTasks = ref(false)
    const apiTasks = ref([])

    // Single source of truth for the sidebar. `icon` is an SVG path "d" string
    // (24x24 grid, Feather-style) so no icon package is needed.
    const navItems = computed(() => [
      {
        to: '/',
        label: t('nav.overview'),
        icon: 'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z'
      },
      {
        to: '/inventory',
        label: t('nav.inventory'),
        icon: 'M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8'
      },
      {
        to: '/orders',
        label: t('nav.orders'),
        icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 012-2h2a2 2 0 012 2 2 2 0 01-2 2h-2a2 2 0 01-2-2zM9 12h6M9 16h4'
      },
      {
        to: '/spending',
        label: t('nav.finance'),
        icon: 'M12 2v20M17 6H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6'
      },
      { to: '/demand', label: t('nav.demandForecast'), icon: 'M3 17l6-6 4 4 8-8M15 7h6v6' },
      {
        to: '/reports',
        label: t('nav.reports'),
        icon: 'M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V8zM14 3v5h5M8 13h8M8 17h5'
      }
    ])

    // A nav item is active for its own path and any nested path under it
    // (e.g. /orders/123), ignoring a trailing slash. '/' only matches itself,
    // otherwise Overview would be active on every page.
    const isActive = (item) => {
      const path = route.path.replace(/\/+$/, '') || '/'
      if (item.to === '/') return path === '/'
      return path === item.to || path.startsWith(item.to + '/')
    }

    // Derive the top bar title from the active nav item so it never drifts from the sidebar
    const currentTitle = computed(() => navItems.value.find(isActive)?.label ?? '')
    const brandInitial = computed(() => (t('nav.companyName') || '').charAt(0))

    // Desktop: collapsed = 64px icon rail, persisted across reloads.
    const collapsed = ref(readCollapsed())
    watch(collapsed, (value) => {
      try {
        localStorage.setItem(COLLAPSE_KEY, value ? '1' : '0')
      } catch {
        // Ignore storage failures; the preference just will not persist
      }
    })

    // Mobile (<= 900px): the sidebar is an off-canvas drawer instead of a rail.
    // The drawer always shows full labels, so the collapsed state is ignored there.
    const isMobile = ref(false)
    const drawerOpen = ref(false)
    let mediaQuery = null
    const onMediaChange = (event) => {
      isMobile.value = event.matches
      if (!event.matches) drawerOpen.value = false // drawer is meaningless on desktop
    }
    const menuBtn = ref(null)

    // Closing the drawer hands focus back to the menu button; otherwise focus
    // would be left on a link that just became inert.
    const closeDrawer = () => {
      if (!drawerOpen.value) return
      drawerOpen.value = false
      nextTick(() => menuBtn.value?.focus())
    }
    // Opening moves focus into the drawer (to the first link) so keyboard users land in it
    watch(drawerOpen, (open) => {
      if (open) nextTick(() => document.querySelector('#app-sidebar .nav-link')?.focus())
    })
    const onKeydown = (event) => {
      if (event.key === 'Escape' && drawerOpen.value) closeDrawer()
    }

    onMounted(() => {
      mediaQuery = window.matchMedia(MOBILE_QUERY)
      isMobile.value = mediaQuery.matches
      mediaQuery.addEventListener('change', onMediaChange)
      window.addEventListener('keydown', onKeydown)
    })
    onBeforeUnmount(() => {
      if (mediaQuery) mediaQuery.removeEventListener('change', onMediaChange)
      window.removeEventListener('keydown', onKeydown)
    })

    // One top bar button: opens the drawer on mobile, toggles the rail on desktop
    const onMenuClick = () => {
      if (isMobile.value) {
        if (drawerOpen.value) closeDrawer()
        else drawerOpen.value = true
      } else {
        collapsed.value = !collapsed.value
      }
    }
    const menuLabel = computed(() => {
      if (isMobile.value)
        return drawerOpen.value ? t('nav.closeNavigation') : t('nav.openNavigation')
      return collapsed.value ? t('nav.expandSidebar') : t('nav.collapseSidebar')
    })

    // Template and children collapse only on desktop; the mobile drawer is always full width
    const isCollapsed = computed(() => collapsed.value && !isMobile.value)

    // Merge mock tasks from currentUser with API tasks
    const tasks = computed(() => {
      return [...currentUser.value.tasks, ...apiTasks.value]
    })

    const loadTasks = async () => {
      try {
        apiTasks.value = await api.getTasks()
      } catch (err) {
        console.error('Failed to load tasks:', err)
      }
    }

    // Bug fix: failures used to be swallowed (console.error only) and the modal cleared the
    // user's input before the request finished. Now the modal passes an onSuccess callback
    // (clears the form only when the task was really created) and shows taskError otherwise.
    const taskError = ref('')
    const addTask = async (taskData, onSuccess) => {
      taskError.value = ''
      try {
        const newTask = await api.createTask(taskData)
        // Add new task to the beginning of the array
        apiTasks.value.unshift(newTask)
        if (typeof onSuccess === 'function') onSuccess()
      } catch (err) {
        console.error('Failed to add task:', err)
        taskError.value = t('tasks.addFailed')
      }
    }

    const deleteTask = async (taskId) => {
      try {
        // Check if it's a mock task (from currentUser)
        const isMockTask = currentUser.value.tasks.some((t) => t.id === taskId)

        if (isMockTask) {
          // Remove from mock tasks
          const index = currentUser.value.tasks.findIndex((t) => t.id === taskId)
          if (index !== -1) {
            currentUser.value.tasks.splice(index, 1)
          }
        } else {
          // Remove from API tasks
          await api.deleteTask(taskId)
          apiTasks.value = apiTasks.value.filter((t) => t.id !== taskId)
        }
      } catch (err) {
        console.error('Failed to delete task:', err)
      }
    }

    const toggleTask = async (taskId) => {
      try {
        // Check if it's a mock task (from currentUser)
        const mockTask = currentUser.value.tasks.find((t) => t.id === taskId)

        if (mockTask) {
          // Toggle mock task status
          mockTask.status = mockTask.status === 'pending' ? 'completed' : 'pending'
        } else {
          // Toggle API task
          const updatedTask = await api.toggleTask(taskId)
          const index = apiTasks.value.findIndex((t) => t.id === taskId)
          if (index !== -1) {
            apiTasks.value[index] = updatedTask
          }
        }
      } catch (err) {
        console.error('Failed to toggle task:', err)
      }
    }

    onMounted(loadTasks)

    return {
      t,
      isDark,
      toggleTheme,
      taskError,
      navItems,
      isActive,
      currentTitle,
      menuBtn,
      closeDrawer,
      brandInitial,
      isCollapsed,
      isMobile,
      drawerOpen,
      onMenuClick,
      menuLabel,
      showProfileDetails,
      showTasks,
      tasks,
      addTask,
      deleteTask,
      toggleTask
    }
  }
}
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: var(--font);
  background: var(--bg-app);
  color: var(--text);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

/* ---------- App shell ---------- */
.shell {
  /* Current sidebar width; main column offset follows it (rail when collapsed) */
  --sidebar-w: var(--sidebar-width);
  display: flex;
  min-height: 100vh;
}

.shell.collapsed {
  --sidebar-w: var(--sidebar-collapsed);
}

.sidebar {
  position: fixed;
  top: 0;
  left: 0;
  /* Explicit viewport height instead of top/bottom insets: at fractional zoom levels
     the inset form can leave a sub-pixel gap at the bottom. dvh tracks mobile browser bars. */
  height: 100vh;
  height: 100dvh;
  width: var(--sidebar-w);
  display: flex;
  flex-direction: column;
  background: var(--board);
  color: var(--board-text);
  padding: var(--space-5) var(--space-3);
  z-index: var(--z-sidebar);
  transition: width var(--transition);
}

.sidebar-brand {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: 0 var(--space-2) var(--space-5);
  min-height: 48px;
}

.brand-mark {
  width: 32px;
  height: 32px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-md);
  background: var(--board-deep);
  border: 1px solid var(--board-rule);
  color: var(--board-text);
  font-weight: 700;
  font-stretch: var(--font-display-stretch);
  font-size: var(--text-lg);
}

.brand-text {
  min-width: 0;
}

.brand-text h1 {
  font-size: var(--text-lg);
  font-weight: 700;
  color: var(--board-text);
  letter-spacing: 0;
  line-height: 1.2;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.brand-text span {
  display: block;
  font-size: var(--text-xs);
  color: var(--board-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  flex: 1;
  overflow-y: auto;
}

.nav-link {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  height: 40px;
  padding: 0 var(--space-3);
  position: relative;
  border-radius: var(--radius-md);
  color: var(--board-muted);
  font-size: var(--text-base);
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
  transition:
    background var(--transition),
    color var(--transition);
}

.nav-link:hover {
  background: var(--board-deep);
  color: var(--board-text);
}

/* `.active` comes from isActive() so nested routes keep their item highlighted.
   The yellow tick sits inside the item's left edge: .sidebar-nav scrolls (overflow), which would
   clip a tick positioned out in the sidebar padding. */
.nav-link.active {
  background: var(--board-deep);
  color: #fff;
}

.nav-link.active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 8px;
  bottom: 8px;
  width: 3px;
  background: var(--signal);
}

.nav-link:focus-visible {
  outline: 2px solid var(--signal);
  outline-offset: 2px;
}

.nav-icon {
  width: 20px;
  height: 20px;
  flex: none;
}

.sidebar-footer {
  border-top: 1px solid var(--board-rule);
  padding-top: var(--space-4);
  display: grid;
  gap: var(--space-3);
}

/* Language switcher and theme toggle share one row; in the collapsed rail they stack */
.sidebar-footer-row {
  display: flex;
  gap: var(--space-2);
}

.sidebar-footer-grow {
  flex: 1;
  min-width: 0;
}

.shell.collapsed .sidebar-footer-row {
  flex-direction: column;
}

/* Matches the language button so the footer controls read as one set */
.theme-toggle {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 40px;
  padding: var(--space-2);
  background: transparent;
  border: 1px solid var(--board-rule);
  border-radius: var(--radius-md);
  color: var(--board-muted);
  cursor: pointer;
  transition: background var(--transition), border-color var(--transition), color var(--transition);
}

.theme-toggle:hover {
  background: var(--board-deep);
  border-color: var(--board-muted);
  color: var(--board-text);
}

.theme-toggle:focus-visible {
  outline: 2px solid var(--signal);
  outline-offset: 2px;
}

.main {
  flex: 1;
  margin-left: var(--sidebar-w);
  min-width: 0;
  display: flex;
  flex-direction: column;
  transition: margin-left var(--transition);
}

.topbar {
  position: sticky;
  top: 0;
  z-index: var(--z-topbar);
  height: var(--topbar-height);
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: 0 var(--space-8);
  background: var(--bg-surface);
  border-bottom: 1px solid var(--border);
}

/* The page's own header carries the large title; the top bar only names where you are */
.page-title {
  font-size: var(--text-base);
  font-weight: 600;
  font-stretch: 100%;
  color: var(--text-muted);
}

.menu-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: none;
  border: 0;
  padding: var(--space-2);
  margin-left: calc(var(--space-2) * -1);
  border-radius: var(--radius-md);
  color: var(--text-muted);
  cursor: pointer;
  transition:
    background var(--transition),
    color var(--transition);
}

.menu-btn:hover {
  background: var(--bg-subtle);
  color: var(--text);
}

.menu-btn:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.main-content {
  flex: 1;
  width: 100%;
  max-width: var(--content-max);
  margin: 0 auto;
  padding: var(--space-6) var(--space-8);
}

/* Collapsed rail: icons only. Labels are hidden; native title tooltips are set in the template */
.shell.collapsed .brand-text,
.shell.collapsed .nav-label {
  display: none;
}

.shell.collapsed .sidebar-brand {
  justify-content: center;
  padding-left: 0;
  padding-right: 0;
}

.shell.collapsed .nav-link {
  justify-content: center;
  padding: 0;
}

.scrim {
  display: none;
}

/* Mobile: the sidebar becomes an off-canvas drawer opened from the top bar button */
@media (max-width: 900px) {
  .sidebar {
    width: var(--sidebar-width);
    transform: translateX(-100%);
    transition: transform 200ms ease;
  }

  .sidebar.open {
    transform: none;
    box-shadow: var(--shadow-lg);
  }

  .scrim {
    display: block;
    position: fixed;
    inset: 0;
    background: rgba(15, 38, 32, 0.5);
    z-index: var(--z-scrim);
  }

  .main {
    margin-left: 0;
  }

  .topbar {
    padding: 0 var(--space-4);
  }

  .main-content {
    padding: var(--space-4);
  }
}

/* ---------- Shared primitives ---------- */
.page-header {
  margin-bottom: var(--space-6);
}

.page-header h2 {
  font-size: var(--text-2xl);
  font-weight: 700;
  color: var(--text);
  margin-bottom: var(--space-1);
  letter-spacing: 0;
}

.page-header p {
  color: var(--text-muted);
  font-size: var(--text-base);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: var(--space-4);
  margin-bottom: var(--space-6);
}

.stat-card {
  background: var(--bg-surface);
  padding: var(--space-5);
  border-radius: var(--radius-lg);
  border: 1px solid var(--border);
}

.stat-label {
  color: var(--text-muted);
  font-size: var(--text-xs);
  font-weight: 600;
  margin-bottom: var(--space-2);
}

.stat-value {
  font-size: var(--text-2xl);
  font-weight: 700;
  font-stretch: var(--font-display-stretch);
  color: var(--text);
}

/* Numbers stay in ink; the status is a small square marker before the label */
.stat-card.warning .stat-label::before,
.stat-card.success .stat-label::before,
.stat-card.danger .stat-label::before,
.stat-card.info .stat-label::before {
  content: '';
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-right: var(--space-2);
  vertical-align: 1px;
}

.stat-card.warning .stat-label::before {
  background: var(--warning);
}
.stat-card.success .stat-label::before {
  background: var(--success);
}
.stat-card.danger .stat-label::before {
  background: var(--danger);
}
.stat-card.info .stat-label::before {
  background: var(--info);
}

.card {
  background: var(--bg-surface);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
  border: 1px solid var(--border);
  margin-bottom: var(--space-5);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--space-4);
  padding-bottom: var(--space-3);
  border-bottom: 1px solid var(--border);
}

.card-title {
  font-size: var(--text-lg);
  font-weight: 700;
  font-stretch: var(--font-display-stretch);
  color: var(--text);
}

.table-container {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
}

thead {
  background: var(--bg-app);
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
}

th {
  text-align: left;
  padding: var(--space-3) var(--space-4);
  font-weight: 600;
  color: var(--text-muted);
  font-size: var(--text-sm);
}

td {
  padding: var(--space-3) var(--space-4);
  border-top: 1px solid var(--bg-subtle);
  color: var(--text);
  font-size: var(--text-base);
}

tbody tr {
  transition: background-color var(--transition);
}

tbody tr:hover {
  background: var(--bg-app);
}

/* Soft tinted badges: tinted background, text of the same hue pushed toward --ink-mix
   (darker in light theme, lighter in dark theme) for contrast */
.badge {
  display: inline-block;
  padding: 2px var(--space-3);
  border-radius: var(--radius-sm);
  font-size: var(--text-xs);
  font-weight: 600;
  background: var(--bg-subtle);
  color: var(--text-muted);
}

.badge.success,
.badge.increasing {
  background: var(--success-soft);
  color: color-mix(in srgb, var(--success) 70%, var(--ink-mix));
}

.badge.warning,
.badge.medium {
  background: var(--warning-soft);
  color: color-mix(in srgb, var(--warning) 65%, var(--ink-mix));
}

.badge.danger,
.badge.decreasing,
.badge.high {
  background: var(--danger-soft);
  color: color-mix(in srgb, var(--danger) 70%, var(--ink-mix));
}

.badge.info,
.badge.low,
.badge.stable {
  background: var(--info-soft);
  color: color-mix(in srgb, var(--info) 70%, var(--ink-mix));
}

.loading {
  text-align: center;
  padding: var(--space-12);
  color: var(--text-muted);
  font-size: var(--text-base);
}

.error {
  background: var(--danger-soft);
  border: 1px solid color-mix(in srgb, var(--danger) 25%, var(--bg-surface));
  color: color-mix(in srgb, var(--danger) 70%, var(--ink-mix));
  padding: var(--space-4);
  border-radius: var(--radius-md);
  margin: var(--space-4) 0;
  font-size: var(--text-base);
}
</style>
