---
name: Ganesha Tantra Sensory Dark
colors:
  surface: '#111317'
  surface-dim: '#111317'
  surface-bright: '#37393d'
  surface-container-lowest: '#0c0e12'
  surface-container-low: '#1a1c20'
  surface-container: '#1e2024'
  surface-container-high: '#282a2e'
  surface-container-highest: '#333539'
  on-surface: '#e2e2e7'
  on-surface-variant: '#c1c9c0'
  inverse-surface: '#e2e2e7'
  inverse-on-surface: '#2e3035'
  outline: '#8b938b'
  outline-variant: '#414942'
  surface-tint: '#a3d1af'
  primary: '#a3d1af'
  on-primary: '#0b3820'
  primary-container: '#7ba888'
  on-primary-container: '#113d24'
  inverse-primary: '#3d674b'
  secondary: '#ffb59d'
  on-secondary: '#55200d'
  secondary-container: '#723521'
  on-secondary-container: '#f5a084'
  tertiary: '#fcb96d'
  on-tertiary: '#482900'
  tertiary-container: '#ce9149'
  on-tertiary-container: '#4e2d00'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#beeeca'
  primary-fixed-dim: '#a3d1af'
  on-primary-fixed: '#00210f'
  on-primary-fixed-variant: '#254f35'
  secondary-fixed: '#ffdbd0'
  secondary-fixed-dim: '#ffb59d'
  on-secondary-fixed: '#390b00'
  on-secondary-fixed-variant: '#723521'
  tertiary-fixed: '#ffddba'
  tertiary-fixed-dim: '#fcb96d'
  on-tertiary-fixed: '#2b1700'
  on-tertiary-fixed-variant: '#673d00'
  background: '#111317'
  on-background: '#e2e2e7'
  surface-variant: '#333539'
typography:
  display-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 40px
    fontWeight: '600'
    lineHeight: 52px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 30px
    fontWeight: '600'
    lineHeight: 38px
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 36px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 22px
    fontWeight: '600'
    lineHeight: 30px
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 26px
  body-lg:
    fontFamily: Inter
    fontSize: 17px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 20px
  label-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 15px
    fontWeight: '500'
    lineHeight: 20px
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 18px
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.04em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-mobile: 1rem
  margin: 2.5rem
  margin-mobile: 1.25rem
  space-xs: 0.375rem
  space-sm: 0.75rem
  space-md: 1.25rem
  space-lg: 2rem
  space-xl: 3rem
---

## Brand & Style

This design system is tailored specifically for neurodivergent individuals, users with ADHD, and people experiencing visual sensory sensitivities (such as astigmatism-induced halation, light sensitivity, and cognitive fatigue). 

### Personality & Emotional Response
The aesthetic establishes a calm, grounded, and non-intrusive environment. It eliminates the visual aggression common in high-contrast dark modes by strictly banning pitch black (`#000000`) and pure white (`#FFFFFF`). The emotional landscape is stabilizing, uncluttered, and restorative—fostering deep focus without sudden sensory spikes.

### Visual Style
A hybrid of **Tonal Minimalism** and **Tactile Soft-Dark UI**:
- Surfaces rely on soft luminance steps rather than harsh borders or dramatic drop shadows.
- Micro-interactions are gentle and damped; focus indicators are distinct and persistent for fluid keyboard navigation, avoiding strobing animations or intense neon glow.
- Atmospheric restraint takes precedence over decorative novelty.

## Colors

The 60-30-10 color balance is strictly calibrated to prevent visual vibration, chromatic aberration, and halation:

- **60% Canvas & Base Canvas:** Slate Charcoal (`#1C1E22`). Serves as the global backdrop, avoiding retinal shock while providing comfortable depth.
- **30% Elevated Surfaces & Containers:** Elevated Charcoal (`#26292E`). Nested surfaces step down or up gently: deeper wells at `#181A1D` and floating overlays at `#2F333A`. Structural definition is reinforced by low-contrast outlines in Faded Slate (`#343942`).
- **10% Action & Semantic Accent:** Soothing Light Sage (`#7BA888`) as the primary interactive anchor, with Warm Terracotta (`#D4846A`) as an alternate secondary accent.
- **Typography & Foreground:**
  - High-priority / Headings: Soft Parchment (`#E4E2DD`), delivering high legibility with zero glare.
  - Secondary / Supporting: Mist Grey (`#9BA0A8`).
  - Muted / Disabled: Slate Ash (`#656B75`).
- **Feedback & States:** De-saturated Amber (`#D99B52`) replaces harsh warning yellows. Informational and success states use Muted Seafoam (`#6AA89D`). Red is replaced by Dusty Rust (`#C86A5E`) to alert without triggering sensory panic.

## Typography

The pairing of **Plus Jakarta Sans** and **Inter** provides structure and readability without visual clutter:

- **Geometric Anchoring (Plus Jakarta Sans):** Applied to headlines, key metrics, and interaction labels. Its rounded, open letterforms support quick visual scanning.
- **Reading Comfort (Inter):** Applied to all running body copy and complex list views. Ample x-height and clear character differentiation prevent letter blending for readers with ADHD or dyslexia.
- **Spacing Rhythm:** Line heights remain intentionally loose (`1.55` to `1.65` on body text) to keep lines from crowding and to prevent tracking slips during sustained reading.
- **Weights:** Heavy black weights (800+) are avoided to prevent text bloom and blur against dark backgrounds; headings peak at medium-semibold (`600`).

## Layout & Spacing

A predictable layout structure reduces cognitive friction and spatial disorientation:

- **Grid Model:** 12-column fluid grid on desktop (`>1024px`) with a maximum container boundary of `1200px` to maintain comfortable line lengths. 6 columns on tablet (`640px - 1023px`), and a single fluid column on mobile (`<640px`).
- **Negative Space Philosophy:** Whitespace is treated as an active calming component. Densities are kept moderate-to-roomy so related interactive items stay grouped via proximity without crowding the viewport.
- **Predictable Flow:** Avoid irregular, broken-grid alignments. Structural elements follow consistent vertical and horizontal baselines to make page scanning predictable.

## Elevation & Depth

Spatial depth is conveyed through **tonal transitions** and **tactile structural outlines** rather than blurred light sources or bright drop shadows:

- **Layer Stacking:**
  - Base: `#1C1E22`
  - Container / Card: `#26292E`
  - Floating Modal / Popover: `#2F333A`
  - Inset Fields / Troughs: `#181A1D`
- **Low-Contrast Outlines:** Surfaces are bounded with a solid `1px` border of `#343942`. This keeps shapes distinct without the eye-straining edge contrast of white or light grey strokes.
- **Ambient Occlusion:** Deep, diffuse shadows (`rgba(0, 0, 0, 0.28)`, blur radius `12px` to `24px`, offset `y: 4px - 8px`) are used only when an element sits above the layout plane (such as dialogs or dropdown menus).
- **Prohibition:** No blurred specular highlights, glow effects, or translucent glass blurs over busy content, all of which cause sensory fatigue.

## Shapes

The interface uses gentle curvature to remove sharp visual tension:

- **Curvature Hierarchy:**
  - Default elements (buttons, inputs, chips): `rounded` (`0.5rem` / `8px`).
  - Cards, content tiles, panels: `rounded-lg` (`1rem` / `16px`).
  - Large modal dialogs, focal alert cards: `rounded-xl` (`1.5rem` / `24px`).
- **Shape Continuity:** Nested elements always use smaller radiuses than their parent containers to preserve balanced geometric nesting and prevent uneven gaps.

## Components

### Buttons
- **Primary:** Filled in Soft Sage (`#7BA888`) with text in Deep Slate (`#1C1E22`). Active states darken to `#699475`. No harsh drop shadows or neon glows.
- **Secondary / Ghost:** Elevated Charcoal background (`#26292E`) with a `#343942` outline and Soft Parchment (`#E4E2DD`) text. Hover state subtly transitions background to `#2F333A`.
- **Keyboard Focus:** An offset ring of `2px` in `#7BA888` with an offset of `2px` using `#1C1E22`. Clear and unmistakable, but never pulsating.

### Chips & Filters
- Compact `rounded` pills (`0.5rem`). Unselected chips use `#26292E` with `#9BA0A8` text. Selected chips shift to a quiet Terracotta tint (`#382926` background, `#D4846A` text and subtle outline), providing clear status without bright fills.

### Cards & Content Surfaces
- Formed with `#26292E` and a `1px` border of `#343942`. Padding is generous (`space-md` to `space-lg`). Content within cards is grouped into distinct micro-sections to reduce reading fatigue.

### Input Fields & Controls
- **Inputs:** Sunken surface (`#181A1D`) with `#343942` border. Text in `#E4E2DD`, placeholder in `#656B75`. Focus transitions border to `#7BA888` without changing background luminosity.
- **Checkboxes & Radios:** Custom `20px` touch targets. When checked, filled with `#7BA888` displaying a `#1C1E22` glyph. Unchecked states show an inset field with a `#343942` border.

### Sensory-Friendly Status Banners
- Alerts avoid aggressive fills. They use dark, desaturated container backgrounds with a tinted left border (`3px`):
  - **Info/Neutral:** Muted Seafoam border, surface `#1E2726`.
  - **Attention/Warning:** Desaturated Amber border, surface `#2B251D`.
  - **Notice/Critique:** Dusty Rust border, surface `#2C2020`.
- Iconography accompanying alerts remains monoline, calm, and readable.