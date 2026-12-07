---
name: "PracticeAI Design System"
description: "A precision-crafted, light-mode AI EdTech SaaS design system inspired by Linear, Notion, and Stripe."
---

## Overview

PracticeAI is a commercial-grade AI-powered educational web application built for college students to generate practice questions, attempt distraction-free exams, understand detailed answer explanations, and track their academic mastery over time.

The visual language blends **Linear's** disciplined structural layout, **Notion's** calm editorial clarity, and **Stripe's** crisp typographic hierarchy and subtle surface depth. The interface uses a cool alabaster canvas (`#F7F9FC`), crisp white cards (`#FFFFFF`) framed by hairline borders (`#E5EAF2`), and a disciplined electric blue (`#2563EB`) and deep navy (`#101B36`) accent system. Gradients are reserved strictly for primary AI actions and key visual anchors.

## Colors

The palette is anchored in a high-trust academic blue system with cool slate neutrals. Every foreground and background pair is calibrated for effortless long-form reading during study and examination sessions.

- **Primary Blue (`#2563EB`):** Drives primary calls to action, active navigation states, and focus rings.
- **Deep Navy (`#101B36`):** Anchors high-emphasis headers, brand marks, and dark contrast containers.
- **Secondary Blue (`#3B82F6`):** Supports gradient endpoints, interactive highlights, and data visualization series.
- **Surfaces & Borders:** Cool canvas `#F7F9FC` paired with `#FFFFFF` cards and `#E5EAF2` 1px structural borders.
- **Semantic Status:** Success (`#16A34A`) and Error (`#DC2626`) are used strictly for quiz grading, score indicators, and validation feedback.

```yaml
colors:
  primary: "#2563EB"
  on-primary: "#FFFFFF"
  primary-hover: "#1D4ED8"
  primary-container: "#EEF0FF"
  on-primary-container: "#002A78"
  secondary: "#3B82F6"
  on-secondary: "#1E1E1E"
  secondary-container: "#DBE1FF"
  on-secondary-container: "#001A42"
  deep-navy: "#101B36"
  on-deep-navy: "#FFFFFF"
  surface: "#F7F9FC"
  on-surface: "#111827"
  surface-card: "#FFFFFF"
  on-surface-card: "#111827"
  surface-subtle: "#F1F5F9"
  on-surface-variant: "#64748B"
  border: "#E5EAF2"
  border-strong: "#CBD5E1"
  success: "#16A34A"
  on-success: "#272727"
  success-container: "#DCFCE7"
  on-success-container: "#14532D"
  error: "#DC2626"
  on-error: "#FFFFFF"
  error-container: "#FEE2E2"
  on-error-container: "#7F1D1D"
  warning: "#D97706"
  on-warning: "#2A2A2A"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
```

## Typography

PracticeAI pairs **Plus Jakarta Sans** for geometric, confident page and section headings with **Inter** for high-legibility body copy, UI controls, and exam questions, and **JetBrains Mono** for tabular metrics, timers, and question indices.

```yaml
typography:
  display-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.75px
  display-md-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.3px
  headline-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.1px
  title-sm:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "JetBrains Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

The application uses a fixed `256px` left sidebar on desktop (`lg:` and up) paired with a fluid main workspace constrained to `max-w-6xl` (`1152px`) centered inside `#F7F9FC`, with a sticky `64px` top header. On tablet and mobile viewports, the sidebar collapses into a slide-over drawer triggered from the top bar, multi-column analytics grids collapse from 4 columns to 2 columns (`sm:grid-cols-2`) and 1 column (`grid-cols-1`), and card padding steps down from `24px` to `16px`.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 32px
```

## Elevation & Depth

Hierarchy is established through **crisp hairline borders (`1px solid #E5EAF2`)** and subtle surface contrast (`#FFFFFF` cards over `#F7F9FC` canvas) rather than heavy drop shadows. Interactive cards and dropdowns use a whisper-quiet ambient shadow (`0 1px 2px rgba(16, 27, 54, 0.04)`), while primary AI action buttons carry a soft blue elevation (`0 4px 14px rgba(37, 99, 235, 0.22)`). Sticky headers use a clean translucent white surface (`bg-surface-card/90 backdrop-blur-md`) with a bottom border.

## Shapes

Corners follow a disciplined SaaS radius scale: `8px` (`DEFAULT`) for buttons, inputs, and interactive option rows; `12px` (`md`) for standard cards and selection tiles; `16px` (`lg`) for featured containers and hero panels; and `9999px` (`full`) for status pills, avatars, and progress bars.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Interactions are crisp and immediate. Hover states, option selections, and focus rings respond in `120ms` (`ease-out`) so quiz-taking and form configuration feel tactile and responsive. Panel transitions and progress ring animations settle smoothly over `220ms` using `cubic-bezier(0.2, 0, 0, 1)`. Nothing animates continuously or decoratively.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Encouraging, intelligent, and clear—written like a sharp academic study partner. Avoids hype, exclamation-mark clutter, and robotic phrasing.
- **Capitalisation:** Sentence case for headings, form labels, and table headers; title case only for brand and proper course names (e.g., *Organic Chemistry*, *Linear Algebra*).
- **Terminology:** Use *Practice Session*, *Question Set*, *Topic*, *Accuracy*, and *Explanation* consistently across all views.
- **Action labels:** Specific verb phrases (*Generate Questions*, *Start Practice*, *Submit Practice*, *Regenerate Questions*, *Review Answers*).
- **Numbers & dates:** Tabular numerals (`tabular-nums`) for all scores, percentages, question counts, and timestamps (e.g., `86%`, `12 / 15`, `Dec 6, 2026`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
