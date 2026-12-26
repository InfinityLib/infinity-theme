# @infinitylib/infinity-theme

An open, CSS-first design token and component theme.
No build step, no framework: the package publishes its CSS source as is.

It ships an editorial default taste (neutral light and dark modes, square
radii, status hues) that every consumer can rebind through the cascade.
Brand decisions, the accent, the typeface and accent-specific behaviours,
live in the consuming application.

## Install

```sh
bun add @infinitylib/infinity-theme
```

## Usage

Import the stylesheet, then scope the page with `.it-theme` and select the
mode and accent with data attributes:

```ts
import '@infinitylib/infinity-theme'
```

```html
<html class="it-theme" data-theme="light">
```

- `data-theme="light|dark"` selects the mode.
- The accent is not a library decision: `--it-accent` defaults to a neutral
  placeholder and each application binds its brand accent in its own
  stylesheet:

```css
/* application css */
:root {
  --it-accent: #ffdf00;
  --it-accent-fg: #000000;
}
```

The library declares its semantic tokens on `:root`, which carries a
specificity of (0,1,0). An override must match it: a plain `:root` block
wins by source order (your stylesheet comes after the import), and
`:root[data-accent='...']` wins on specificity, independently of the
order. A `:where(...)` scope silently loses to the library.

The library stays accent-agnostic both in values and in behaviour. If the
brand accent is too bright to work as text on light backgrounds, the
application carries that guard itself:

```css
/* bright accent: stay decorative on light backgrounds */
[data-theme='light'] .it-mark {
  color: inherit;
  text-decoration-line: underline;
  text-decoration-color: var(--it-accent);
  text-decoration-thickness: 2px;
  text-underline-offset: 2px;
}

[data-theme='light'] .it-nav-link[aria-current='page'] {
  color: var(--it-fg);
}
```

## Fonts

The library ships no typeface, no font file and no `@font-face` rule:
the visual identity of each application owns its font. `--it-font-sans`
defaults to a neutral system stack, and the consumer overrides it once the
font is loaded:

```css
@font-face {
  font-family: 'My Brand';
  src: url('./my-brand.woff2') format('woff2');
  font-display: swap;
}

:root {
  --it-font-sans: 'My Brand', ui-sans-serif, system-ui, sans-serif;
}
```

## Themes

A theme is a named bundle of token bindings scoped by the `data-theme`
attribute. The package ships two: `light` and `dark` (see
`src/css/tokens/themes/`). Declare additional themes in your own stylesheet
with the same mechanism; nothing else is needed, the components follow
through the token cascade:

```css
@layer it.tokens {
  :root[data-theme='midnight'] {
    color-scheme: dark;
    /* the token set below */
  }
}
```

Scope a custom theme on `:root[data-theme='...']`: it outranks the
library's plain `:root` and `[data-theme='light|dark']` bindings on
specificity, so the declaration order cannot break your theme.

A complete theme binds the full semantic set:

| Token | Role |
| --- | --- |
| `--it-bg`, `--it-fg` | Page background and text |
| `--it-surface`, `--it-surface-fg` | Raised surfaces: inputs, cards, pickers |
| `--it-muted` | Secondary text, placeholders, chevrons |
| `--it-border` | Borders and separators |
| `--it-disabled-bg`, `--it-disabled-fg`, `--it-disabled-border` | Disabled state ramp |
| `--it-accent`, `--it-accent-fg`, `--it-focus-ring` | Brand accent (yours, not the placeholder) |
| `--it-danger`, `--it-success`, `--it-warning`, `--it-info` and their `-fg` pairs | Status hues, only if your palette diverges |
| `color-scheme` | Native form and scroll styling follows the mode |

An incomplete theme degrades silently on the tokens it omits: inherited
values from the previous scope, or the `:root` default, remain in effect.

## Cascade contract

The library styles live in four cascade layers:

```
it.tokens, it.base, it.variants, it.overrides
```

When the consumer also uses Tailwind, declare the full order once, before
importing Tailwind. The first `@layer` statement wins, so this must come
before `@import 'tailwindcss'`:

```css
@layer theme, base, it.tokens, it.base, it.variants, components, utilities, it.overrides;

@import 'tailwindcss';
@import '@infinitylib/infinity-theme';
```

Optionally bridge Tailwind's semantic colours to the theme tokens:

```css
@theme {
  --color-background: var(--it-bg);
  --color-foreground: var(--it-fg);
  --color-primary: var(--it-accent);
  --color-border: var(--it-border);
  --radius-sm: var(--it-radius);
  --radius-md: var(--it-radius);
  --radius-lg: var(--it-radius);
}
```

## Tokens

Semantic tokens describe intent and are the ones components derive from:
`--it-bg`, `--it-fg`, `--it-surface`, `--it-surface-fg`, `--it-muted`,
`--it-border`, `--it-accent`, `--it-accent-fg`, `--it-danger`,
`--it-success`, `--it-warning`, `--it-info` and their `-fg` pairs,
`--it-focus-ring`, `--it-radius`, `--it-duration`, `--it-easing-standard`.

Primitives hold the raw scales: colours (`--it-color-*`), spacing
(`--it-space-0` to `--it-space-8`), font sizes, weights, line heights,
control heights and widths, z-index steps.

Structural tokens carry the values a page layout needs, so application
classes and any utility framework share the same scale:

| Token | Role | Default |
| --- | --- | --- |
| `--it-gutter` | Lateral gutter of a page container | `--it-space-4` |
| `--it-container-sm` | Narrow reading width | `40rem` |
| `--it-container-md` | Medium content width | `60rem` |
| `--it-container-lg` | Wide layout width | `80rem` |
| `--it-stack-gap` | Default gap inside a stack | `--it-space-5` |
| `--it-section-gap` | Vertical rhythm between sections | `--it-space-7` |

The library ships no layout components on purpose: the arrangement of a
page belongs to the application. Typography carries no vertical margin by
default: headings, paragraphs, blockquotes, figures, rules and preformatted
blocks reset their margin to zero. The layout owns the rhythm through gap or
padding on its sections and stacks, and composed components provide their own
internal gaps. Use the structural tokens from your own classes:

```css
.app-main {
  inline-size: min(100% - 2 * var(--it-gutter), var(--it-container-lg));
  margin-inline: auto;
}

.hero {
  display: grid;
  gap: var(--it-stack-gap);
  padding-block: var(--it-section-gap);
}
```

## Components

Base HTML elements are styled inside `.it-theme` without classes, one file per
component under `src/css/components/`. Opt-in `it-*` classes carry variants,
sizes and states: buttons (`it-btn-primary`, `it-btn-sm`, `it-btn-ghost`,
...), badges (`it-badge-primary`, `it-badge-soft`, `it-badge-outline`,
`it-badge-sm`, ...), alerts (`it-alert-success`, `it-alert-warning`,
`it-alert-danger`, ...), progress bars (`it-progress-success`,
`it-progress-warning`, `it-progress-danger`, ...), steps
(`it-steps-vertical`), form controls (`it-input-invalid`, `it-select-lg`,
`it-field`, `it-field-error`, ...), file inputs (`it-file-input`, with the shared size and
state classes `it-file-input-sm`, `it-file-input-primary`,
`it-file-input-invalid`; the native picker area is styled without its own
frame or background, leaving a divider that reuses the input border),
switches (`it-switch-sm`, `it-switch-lg`, ...), ranges, disclosures
(`it-disclosure`, `it-disclosure-icon-chevron`, `it-disclosure-icon-plus`,
`it-disclosure-icon-start`, `it-disclosure-icon-end`), skeletons
(`it-skeleton`, `it-skeleton-circle`, `it-skeleton-static`,
`it-skeleton-block`), spinners (`it-spinner-accent`, `it-spinner-sm`,
`it-spinner-lg`, `it-spinner-circle`, `it-spinner-square`, ...), pulsing dots
(`it-dots`, `it-dots-accent`, `it-dots-sm`, `it-dots-circle`,
`it-dots-square`, ...), avatars (`it-avatar`, `it-avatar-sm`, `it-avatar-lg`,
`it-avatar-circle`, `it-avatar-square`), choice
groups (`it-choice-group-2`, `it-choice`), ratings (`it-rating`,
`it-rating-option`, `it-rating-icon`), meters (`it-meter`), keyboard keys
(`it-kbd`, `it-kbd-sm`, `it-kbd-md`, `it-kbd-lg`), comboboxes (`it-combobox`,
`it-listbox`, `it-listbox-option`, ...), multi-selects (`it-multiselect`,
`it-multiselect-tag`, `it-multiselect-tag-success`, ...), PIN and OTP inputs
(`it-pin-input`, `it-pin-input-cell`), file dropzones
(`it-file-dropzone`, `it-file-dropzone-invalid`, ...), navigation (`it-nav-link`)
and text helpers (`it-h5`, `it-p`, `it-small`, `it-lead`, `it-muted`,
`it-mark`).

High-variance families split into a **contract** and a **skin**:

- `src/css/components/button.css` is the contract: structure and states,
  where every design value is a `--it-button-*` knob;
- `src/css/style/button.css` is the skin: it binds each knob to a token or a
  derived value. A rebrand edits the skin only, never the contract
  (see `docs/skins/cold.css` for a rebind-only rebrand of a family).

Low-variance families (headings, paragraphs, tables, ...) consume the semantic
tokens directly and have no skin file. Small element families such as links,
inline code and blockquotes bind their few design values in `src/css/style/`
files as well.

A knob consumed by a contract must be bound by its skin: an unbound knob
silently falls back to nothing. Keep the two lists equal when either side
changes.

## Testing

The source ships with a dependency-free architecture suite run with Node:

```sh
bun run test
```

It pins the cascade layer order, the single-import stylesheet graph, the
foundations, skins, contracts order, the binding of every consumed `--it-*`
variable, the structural discipline of contracts (no raw colours, `:root` or
`!important`), brand-neutral tokens and the package entry points.

Visual rendering and interactive states are still checked in a consuming
application or demo page, in light and dark mode, including focus and disabled
states.

## Accessibility

- `it-sr-only` hides content from sighted users while keeping it available
  to screen readers.
- Focus rings and disabled states are built in.
- `prefers-reduced-motion` collapses transition durations.

## License

MIT. See [LICENSE](./LICENSE).
