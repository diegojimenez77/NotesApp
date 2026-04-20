# Design System Document: The Digital Atelier

## 1. Overview & Creative North Star
This design system moves beyond the utility of a standard note-taking app and enters the realm of **"The Digital Atelier."** The vision is a curated, high-end editorial space where thoughts aren't just stored—they are composed. 

The aesthetic identity is rooted in **Soft Minimalism**. We reject the "template" look of modern SaaS by embracing intentional asymmetry and tonal depth. By prioritizing "spatial breathing room" over rigid grid lines, the UI feels organic and premium. We achieve a signature look by contrasting the structural authority of the Manrope typeface with the utilitarian precision of Inter, all resting on a bed of layered, soft-neutral surfaces.

---

## 2. Colors
Our palette is a sophisticated dialogue between soft neutrals and a deep, intellectual indigo.

*   **Primary Identity:** The `primary` (#4457b7) and `primary-dim` (#374aaa) act as our "signature ink." Use these for high-intent actions and brand moments.
*   **Neutral Foundation:** We utilize a "Paper and Stone" approach. `background` (#f8f9fb) provides the canvas, while the `surface-container` tiers provide the structure.

### The "No-Line" Rule
**Explicit Instruction:** Designers are prohibited from using 1px solid borders to define sections or containers. Separation must be achieved through **Background Tonal Shifts**. 
*   *Example:* A sidebar should be `surface-container-low`, sitting against a `background` workspace. 
*   *Why:* Borders create visual "noise" that interrupts the flow of thought. Tonal shifts create a seamless, high-end feeling.

### Surface Hierarchy & Nesting
Think of the UI as stacked sheets of fine vellum. 
1.  **Base Layer:** `background` or `surface`.
2.  **Sectional Layer:** `surface-container-low` for large structural areas (e.g., a note list).
3.  **Component Layer:** `surface-container-lowest` (#ffffff) for individual note cards to create a subtle "pop" from the section.

### The "Glass & Gradient" Rule
To add visual "soul," use subtle gradients. Instead of a flat Indigo button, use a linear gradient from `primary` (#4457b7) to `primary-container` (#8497fc). For floating navigation or modal overlays, use **Glassmorphism**: a semi-transparent `surface` color with a `backdrop-blur` of 20px to 40px.

---

## 3. Typography
We use a dual-typeface system to create an editorial rhythm.

*   **Display & Headlines (Manrope):** This is our "Editorial" voice. `display-lg` through `headline-sm` use Manrope to provide a modern, geometric authority. It feels custom and architectural.
*   **Body & Utility (Inter):** Inter is our "Workhorse." Used for `title-lg` through `label-sm`, it ensures maximum readability in dense note environments.

**Hierarchy Strategy:** 
Use extreme scale contrast. A `display-sm` note title should sit confidently above `body-md` metadata. This contrast mimics high-end magazine layouts, making the content feel more important.

---

## 4. Elevation & Depth
In this design system, depth is felt, not seen. We move away from the heavy shadows of the 2010s toward **Tonal Layering**.

*   **The Layering Principle:** Place a `surface-container-lowest` card on a `surface-container-low` background. This creates a natural, soft lift that is easier on the eyes than a shadow.
*   **Ambient Shadows:** For floating elements (like a FAB or a detached search bar), use "Shadow-as-Light." 
    *   **Blur:** 32px – 64px. 
    *   **Opacity:** 4% - 8%.
    *   **Color:** Use a tinted version of `on-surface` (#2c3437) rather than pure black to simulate natural light.
*   **The "Ghost Border" Fallback:** If accessibility requires a container edge, use a "Ghost Border": the `outline-variant` token (#acb3b7) at **15% opacity**. Never use 100% opaque borders.

---

## 5. Components

### Cards (The Hero Component)
Cards must never have borders. Use `rounded-lg` (1rem) for note cards. Separate cards using the Spacing Scale (e.g., 24px) rather than dividers.
*   **Active State:** Instead of a border, use a subtle `surface-tint` (#4457b7) at 5% opacity as a background overlay.

### Buttons
*   **Primary:** Pill-shaped (`rounded-full`), using the signature indigo gradient. 
*   **Secondary:** `surface-container-high` background with `primary` text. No border.
*   **Tertiary:** Ghost style, using `primary` text. Use for low-emphasis actions like "Cancel."

### Input Fields & Search
*   **Surface:** Use `surface-container-highest` for the input track.
*   **Focus State:** Do not use a heavy ring. Use a 2px `primary` underline or a soft `primary` outer glow (8px blur, 10% opacity).
*   **Typography:** Labels should use `label-md` in `on-surface-variant` to keep the focus on the user's input.

### Chips (Tags)
*   **Style:** `rounded-md` (0.75rem). Use `secondary-container` for the background and `on-secondary-container` for the text. This keeps tags legible but secondary to the note content.

### Lists
*   **Rule:** Forbid the use of horizontal divider lines. 
*   **Execution:** Separate list items with 8px of vertical whitespace. On hover, transition the background to `surface-container-high`.

---

## 6. Do’s and Don’ts

### Do:
*   **Do** embrace negative space. If a layout feels "crowded," increase the padding to the next tier in the scale rather than adding lines.
*   **Do** use `manrope` for significant headings to maintain the high-end editorial feel.
*   **Do** utilize Dark Mode tokens by ensuring `surface-container` tiers remain distinct in low-light environments.

### Don’t:
*   **Don’t** use standard 1px #EEEEEE dividers. Use whitespace or a `surface` color shift instead.
*   **Don’t** use "Drop Shadows" on cards. Use tonal layering (`lowest` on `low`) for a more modern, premium feel.
*   **Don’t** use high-contrast borders for checkboxes or radio buttons. Use the `outline` token at a reduced opacity for a "soft-touch" feel.