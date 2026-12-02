# Meal Builder & Guardian (MBG) — Interactive Project Showcase & Live Prototype

A presentation-grade, single-page interactive website for **Group 8's Human-Computer Interaction (ENCE616028, Universitas Indonesia)** Progress Report A project, **Meal Builder & Guardian (MBG)**. It combines the team's empirical research, predictive capability-envelope analysis, and human-in-the-loop (HITL) safety architecture with a working interactive Meal Builder, Guardian review simulator, and hands-free Cooking Mode prototype.

---

### User Review & Critical Decisions

> [!IMPORTANT]
> Your uploaded **Progress Report A PDF** (`Meal_Builder_and_Guardian_Report_Group_8`) contains complete, authentic details that were previously bracketed in the template (team member names & NPMs, lecturer name, personas Dina Marlina & Ibu Sulastri, capability envelope test `n = 30`, and WoZ workshop metrics). Please confirm the defaults below before we build:

- **Confirmed Visual Direction**: Warm kitchen editorial palette (`#FFF8F0` off-white canvas, `#2F8F5B` fresh green primary, `#FF8A3D` warm orange accent, `#1F2933` charcoal text, `#14281D` dark forest contrast section) paired with **real food photography** sourced from verified Pexels URLs (no AI-generated photos), plus resilient SVG fallback frames.
- **Confirmed Target Users**: Indonesian households (young weekly planners & daily multi-generational home cooks) managing family food allergies and expiring kitchen ingredients.
- **Confirmed Interactive Demo**: Interactive Plate & Weekly Menu Builder with live 3-state Guardian alerts (`Clear`, `Needs review`, `Contains`), HITL resolution controls, and Cooking Mode spoken warning simulation.
- **Decision on Group & Metric Details**:
  - *Recommended Default*: Populate the site with the authentic **Group 8** members (`Syifa Sarah Nuraini`, `Nayla Pramesti Adhina`, `Yohana Indah Nathania Br Sihotang`), lecturer (`Muhammad Firdaus Syawaludin Lubis, S.T., M.T., Ph.D.`), real `n = 30` rule-matcher findings (`16/30` missed), and clearly mark upcoming Week 12+ Testing Workshop results (`SUS score`, `actual proxy pass rates`) as pending (`[TBD]` / target thresholds) so nothing is fabricated. External external report/repository links will remain clean `[LINK]` placeholders as requested.

---

### 1. Overview & Core Concept

- **What It Does**: Tells the complete end-to-end HCI story of **Meal Builder & Guardian (MBG)**—from household allergy & food-waste pain points, personas, and capability limits of predictive matching, to a working client-side prototype that demonstrates both **Planning Mode** (building balanced menus and resolving ambiguous ingredients) and **Cooking Mode** (hands-free audio + large-type allergen stop warnings).
- **Target Audience & Context**:
  - *Presentation Context*: Designed for live projection in the HCI classroom (landscape 16:9 clarity, high-contrast typography, large interactive demo targets) and seamless portrait mobile inspection by classmates and the lecturer.
  - *Product Users*: **Dina Marlina (28)**, an AI-literate weekly menu planner managing her son's peanut allergy, and **Ibu Sulastri (52)**, a daily home cook with lower digital familiarity and moderate presbyopia managing a grandchild's shrimp allergy.
- **Key Value**: Proves *why* MBG uses a deterministic **Predictive Matcher** (never hallucinating generative text for medical/allergy safety) and places the **Human-in-the-Loop** on the planning screen rather than mid-cooking when hands are busy and allergens cannot be undone.

---

### 2. User Experience & Visual Design

- **Key User Flows**:
  1. **Sticky Navigation & Hero Orientation**: Users land on a clean 3-zone sticky header (`MBG` wordmark, concise single-line section links, `Try Demo` primary action; collapses to an accessible drawer on mobile). The Hero introduces the value proposition alongside an asymmetric food photography showcase and direct actions (`Try the demo` -> `#prototype`, `See our process` -> `#process`).
  2. **Storytelling Argument Flow**:
     - *Problem*: 3 focused cards detailing hidden allergens in Indonesian processed foods (*kecap manis*, *terasi*, *bumbu pecel*), missing expiry dates on fresh produce/leftovers, and the irreversible risk of false "clear" alerts—anchored by the team's `16 / 30` missed-match test finding.
     - *Users & Context*: Side-by-side persona profiles (Dina Marlina vs. Ibu Sulastri) showing how contrasting AI literacy and kitchen conditions (60 cm distance, wet/oily hands, fan noise) drive a single dual-layer interface.
     - *Solution & Architecture*: Meal Builder + Guardian paired cards, a 3-step workflow (`Build -> Check -> Confirm`), and a high-contrast `#14281D` dark forest section showcasing the **On-Device Privacy Architecture** (Indonesia UU PDP Law No. 27/2022 compliant) and **Capability Envelope** (`C1–C5` failure modes).
  3. **Interactive Prototype & S1–S4 Flow Showcase (`#prototype`)**:
     - *Live Interactive Meal Builder & Guardian*: Users select a Family Allergy Profile (e.g., Peanut, Shrimp, Egg, Soy), tap or type Indonesian dishes/ingredients (including edge cases like `kecap manis`, `telor ayam`, `kacang hijau`, `terasi`, `leftover rice`), and watch the **Balance & Expiry Meter** plus **3-State Guardian Engine** (`Clear` / `Needs review` / `Contains`) react deterministically in real time.
     - *HITL Resolution & Undo*: Flagged items open a realistic **Needs-Review Card** showing the ingredient as entered, `"I read this as..."` fuzzy suggestion (`0.8` threshold), allergy match, 1-line reason, `Printed vs. Estimated` date badge, and the 4 real controls (`Confirm label checked`, `Swap ingredient`, `Reject recipe`, `Ask family member`) with full Undo support.
     - *Cooking Mode Safety Net Toggle*: Switches into S4 high-contrast large-type mode (18pt+ legibility) with an optional Web Speech API spoken warning (`"Stop. Shrimp paste contains shrimp. A family member is allergic."`) and `Stop` / `Continue` controls.
     - *Device Frame Walkthrough*: Interactive switcher displaying screens **S1–S4** from the report's wireframe flow.
  4. **Process, Progress Report A, HCI Principles & Team**:
     - Responsive 5-stage HCI timeline (horizontal on landscape/desktop, vertical on portrait phones) marking the current Week 11 milestone.
     - Week 11 Progress tracker + Testing Workshop Evaluation Plan (`UR1`, `UR2`, `UR3`, and `W1–W4` WoZ probes with honest `[TBD]` result slots).
     - Grid of 6–8 HCI principles mapped directly to MBG features (Visibility of System Status, Error Prevention, Recognition over Recall, Match Between System & Real World, Accessibility, User Control & Freedom).
     - Group 8 team & authorship breakdown (`35%` / `33%` / `32%`), lecturer credit, and quiet footer with `[LINK]` placeholders.

- **Visual Identity & Theme**:
  - *Aesthetic Direction*: Warm, appetizing culinary editorial paired with crisp HCI engineering clarity—avoiding generic dark neon, pill-badge clutter, and wall-of-text slides.
  - *Color Tokens (60-30-10 Discipline)*:
    - `--bg-canvas`: `#FFF8F0` (warm off-white dominant canvas)
    - `--surface-card`: `#FFFFFF` with crisp hairline borders (`rgba(31, 41, 51, 0.08)`)
    - `--surface-dark`: `#14281D` (projector-friendly high-contrast dark forest green band)
    - `--primary`: `#2F8F5B` (fresh herb green for safe actions & primary focus)
    - `--accent`: `#FF8A3D` (warm citrus orange for `Needs review` and active highlights)
    - `--highlight`: `#FFD166` (soft saffron yellow for subtle emphasis)
    - `--danger`: `#C83E3B` (high-contrast alert red paired with explicit `Contains` text/icons—never color alone)
    - `--text-main`: `#1F2933` & `--text-muted`: `#52606D` (verified $\ge 4.5:1$ contrast)
  - *Typography & Hierarchy*: `Plus Jakarta Sans` (display headings with fluid `clamp()`, `text-wrap: balance`, tight tracking) paired with `DM Sans` (body prose at `16–18px`, `1.6` line-height) and `JetBrains Mono` (`tabular-nums` strictly for data tables, capability counts, and timing thresholds).
  - *Component Styling & Responsive Rules*: Rounded `20px–28px` outer containers with nested radius discipline, unboxed metadata separated by `·` dividers (zero static pill clusters), `min-height: 100svh` with compact landscape media queries for short phone screens (`< 500px` height), and $\ge 44\times 44\text{px}$ touch targets.

- **Interactive Feedback & Motion**:
  - Smooth scroll-reveal transitions (`opacity` + `transform`, 400ms–500ms, `cubic-bezier(0.16, 1, 0.3, 1)`), subtle interactive lift on food cards, sticky navbar compression on scroll, and complete respect for `prefers-reduced-motion`.

---

### 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Authentic Report Content + Honest Pending Metrics**:
  - *Chosen Approach*: Populate team members, lecturer, personas, capability envelope failures (`16/30`), and usability targets (`UR1–UR3`) from the Group 8 PDF, while leaving uncollected Testing Workshop outcome scores as `[TBD]` and external document URLs as `[LINK]`.
  - *Why*: Makes the website immediately usable for the live Week 11 class presentation without fabricating user-study results.
  - *Alternatives Considered*: Leaving all names as generic `[MEMBER 1]` brackets—less impactful for the actual presentation now that the report PDF was provided.

- **Decision 2 — Deterministic Client-Side Rule & Fuzzy Matcher in the Demo**:
  - *Chosen Approach*: Implement a pure TypeScript deterministic matching engine (mirroring Section 3 & 4 of the report: exact key match, `0.8` similarity fuzzy suggestion, processed-product list forcing `Needs review`, and `Printed vs. Estimated` expiry shelf-life logic) entirely on the client with zero backend.
  - *Why*: Demonstrates the exact capability envelope (`C1–C5`) and HITL behavior reliably even in an offline classroom projector setup, and preserves state seamlessly across portrait/landscape rotation.
  - *Alternatives Considered*: Calling an external LLM API—explicitly rejected by MBG's safety architecture and unnecessary for a deterministic prototype.

- **Decision 3 — Verified Real Food Photography with Resilient Fallbacks**:
  - *Chosen Approach*: Use curated high-resolution `images.pexels.com` food photography URLs verified via web search, wrapped in a resilient image component (`referrerPolicy="no-referrer"`, explicit `aspect-ratio`, and a clean illustrated SVG fallback on error).
  - *Why*: Honors the user's request for real aesthetic food photography without AI-generated images while guaranteeing zero broken image frames if network access is restricted.

---

### 4. Technical Architecture & Data Strategy *(Technical Reference)*

- **Architecture & Component Diagram**:

```text
┌────────────────────────────────────────────────────────────────────────┐
│                       Single-Page Presentation App                     │
│  ┌──────────────────┐  ┌──────────────────────┐  ┌──────────────────┐  │
│  │ Sticky 3-Zone    │  │ Scroll-Spy Observer  │  │ Reduced-Motion   │  │
│  │ Nav & Mobile Menu│  │ (Active Nav State)   │  │ Media Handler    │  │
│  └────────┬─────────┘  └──────────┬───────────┘  └──────────────────┘  │
└───────────┼───────────────────────┼────────────────────────────────────┘
            │                       │
            ▼                       ▼
┌────────────────────────────────────────────────────────────────────────┐
│                    Presentation Storytelling Sections                  │
│  Hero ─► Problem (C1-C5) ─► Personas (Dina & Sulastri) ─► Solution     │
│  ─► Architecture (UU PDP) ─► Process ─► [Live Prototype] ─► Progress A │
│  ─► HCI Principles ─► Group 8 Team & Footer                            │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│              Interactive MBG Prototype Engine (Client State)           │
│                                                                        │
│  [Family Allergy Profile] ──┐                                          │
│  (Peanut, Shrimp, Egg, Soy) │                                          │
│                             ▼                                          │
│  [Plate & Ingredient Input] ──► ┌─────────────────────────────────┐    │
│  (Presets + Custom / Typos)     │ Deterministic Matcher & Scorer  │    │
│                                 │ - Exact BPOM/USDA Keys          │    │
│                                 │ - Fuzzy >= 0.8 ("I read as...") │    │
│                                 │ - Processed Items -> NeedsReview│    │
│                                 │ - Shelf-Life (Printed/Estimated)│    │
│                                 └───────────────┬─────────────────┘    │
│                                                 │                      │
│         ┌───────────────────────────────────────┴───────────┐          │
│         ▼                                                   ▼          │
│  ┌─────────────────────────────┐        ┌───────────────────────────┐  │
│  │ Planning Mode HITL (S2/S3)  │        │ Cooking Mode Safety (S4)  │  │
│  │ - 3-State Badges            │        │ - 18pt+ High-Contrast UI  │  │
│  │ - Confirm / Swap / Reject   │        │ - Web Speech TTS Warning  │  │
│  │ - Ask Family / Undo Stack   │        │ - Stop / Continue Controls│  │
│  └─────────────────────────────┘        └───────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────┘
```

- **Data Model & State**:
  - `AllergenGroup`: `'peanut' | 'shrimp' | 'egg' | 'soy' | 'milk' | 'wheat' | 'fish'`
  - `GuardianStatus`: `'clear' | 'needs_review' | 'contains'`
  - `ExpiryStatus`: `{ daysRemaining: number; urgency: 'fine' | 'use_soon' | 'past_threshold'; dateType: 'printed' | 'estimated' }`
  - `PlateItem`: `{ id, name, category ('staple' | 'protein' | 'vegetable' | 'fruit' | 'drink' | 'seasoning'), status, matchedAllergen, suggestedTerm, reason, dateType, expiryUrgency, resolution ('pending' | 'confirmed' | 'overridden' | 'rejected' | 'escalated'), confirmedBy? }`
  - `PrototypeState`: Selected family allergy profile, active plate/menu items, undo history stack, active S1–S4 device preview tab, and Cooking Mode audio mute/active state—stored in React state (preserved across orientation changes and viewport resizing).

- **Interactive Component & State Mapping**:
  - *Food Item Picker & Custom Input*: Tapping any Indonesian dish/ingredient or typing an edge-case string (e.g., `telor ayam`, `kecap manis`, `kacang hijau`) invokes the deterministic matcher, updates the balanced plate meter (staple/protein/veg/fruit/drink coverage), and pushes any `needs_review` or `contains` item into the HITL review queue.
  - *Needs-Review HITL Card*: Clicking `Confirm label checked`, `Swap ingredient`, `Reject recipe`, or `Ask family` immediately updates the item status (`confirmed by Dina` / swapped to safe alternative / held / removed) and records an entry in the Undo stack so one click restores the prior state.
  - *Cooking Mode Safety Net*: Triggering a step with a flagged ingredient displays the high-contrast S4 Stop Card and, if unmuted, invokes `window.speechSynthesis` to speak the single-ingredient warning aloud; `Stop` halts speech and logs a safe stop, while `Continue` advances safely.
  - *Scroll-Spy & Mobile Drawer*: `IntersectionObserver` highlights the active section link in the sticky header; keyboard `Escape` and link clicks cleanly close the mobile drawer with focus management.
