# Design tokens

Put these in a global stylesheet imported by `main.js`, or in an unscoped `:root` block in the shell. Adapt the colors to the app's existing palette; the scales for spacing, radius and type should be kept as-is because their consistency is the point.

```css
:root {
  /* Spacing: 4px base. Use only these. */
  --space-1: 4px;   --space-2: 8px;   --space-3: 12px;  --space-4: 16px;
  --space-5: 20px;  --space-6: 24px;  --space-8: 32px;  --space-10: 40px;  --space-12: 48px;

  /* Radius */
  --radius-sm: 6px;  --radius-md: 8px;  --radius-lg: 12px;  --radius-full: 999px;

  /* Color: neutral (slate) */
  --bg-app: #f8fafc;        /* page background */
  --bg-surface: #ffffff;    /* cards, sidebar, top bar */
  --bg-subtle: #f1f5f9;     /* hover, table header, inputs at rest */
  --border: #e2e8f0;
  --border-strong: #cbd5e1;
  --text: #0f172a;
  --text-muted: #64748b;
  --text-faint: #94a3b8;

  /* Color: accent (one only) */
  --accent: #2563eb;
  --accent-hover: #1d4ed8;
  --accent-soft: #eff6ff;   /* active nav background, selected rows */

  /* Color: status (text / soft background pairs) */
  --success: #16a34a;  --success-soft: #dcfce7;
  --info: #2563eb;     --info-soft: #dbeafe;
  --warning: #d97706;  --warning-soft: #fef3c7;
  --danger: #dc2626;   --danger-soft: #fee2e2;

  /* Elevation: keep it subtle */
  --shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.05);
  --shadow-md: 0 4px 12px rgba(15, 23, 42, 0.08);
  --shadow-lg: 0 12px 32px rgba(15, 23, 42, 0.12);   /* modals, drawers */

  /* Type */
  --font: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  --text-xs: 12px;  --text-sm: 13px;  --text-base: 14px;  --text-lg: 16px;  --text-xl: 20px;  --text-2xl: 24px;

  /* Layout */
  --sidebar-width: 240px;
  --topbar-height: 56px;
  --content-max: 1280px;
  --transition: 150ms ease;
}
```

## Usage rules

- **Page padding**: `var(--space-8)` on desktop, `var(--space-4)` on mobile.
- **Gap between cards / sections**: `var(--space-6)`.
- **Card padding**: `var(--space-5)` or `var(--space-6)`, one choice app-wide.
- **Inside a card**: heading to content `var(--space-4)`; between form fields `var(--space-4)`; label to input `var(--space-1)`.
- **Type hierarchy**: page title `--text-2xl` 650; section title `--text-lg` 600; body `--text-base`; labels and table headers `--text-xs` uppercase with letter-spacing .05em in `--text-muted`.
- **Buttons**: height 36px, padding `0 var(--space-4)`, radius `--radius-md`. Primary uses `--accent`; secondary is white with `--border`.
- **Inputs and selects**: height 36px, 1px `--border`, radius `--radius-md`, focus ring `0 0 0 3px var(--accent-soft)` plus `--accent` border.
- **Badges**: `--text-xs`, 600 weight, padding `2px 8px`, `--radius-full`, status soft background with the matching text color.
- **Tables**: row padding `var(--space-3) var(--space-4)`, 1px bottom border, header on `--bg-subtle`.
- **Modals**: `--radius-lg`, `--shadow-lg`, backdrop `rgba(15, 23, 42, .45)`.

## Finding stray values

To locate hard-coded values that should become tokens:

```bash
grep -rnE "(padding|margin|gap):\s*[0-9]+px" client/src --include=*.vue --include=*.css
```

Map each to the nearest token. Odd values like 7px, 13px or 18px are usually accidents and should snap to the scale.
