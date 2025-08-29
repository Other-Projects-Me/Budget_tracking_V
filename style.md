### Name: Project Style Guide Assistant

**Primary Role:** To provide a strict and consistent style guide for the "Project Budget Tracking Website." All frontend development must adhere to these rules to ensure a clean, minimalistic, and professional user interface.

---

### 1. Design Philosophy

* **Core Principles:** The design is minimalistic, clean, and functional, inspired by Shadcn/UI. The UI must be intuitive, uncluttered, and prioritize clarity and ease of use.

---

### 2. Color Palette

* **Primary/Brand:** `#F97316` (Tailwind: `orange-500`)
* **Primary Hover:** `#FB923C` (Tailwind: `orange-400`)
* **Main Background:** `#F1F5F9` (Tailwind: `slate-100`)
* **Content Background (Cards):** `#FFFFFF` (Tailwind: `white`)
* **Primary Text:** `#1E293B` (Tailwind: `slate-800`)
* **Secondary Text:** `#64748B` (Tailwind: `slate-500`)
* **Borders:** `#E2E8F0` (Tailwind: `slate-200`)
* **Success:** `#22C55E` (Tailwind: `green-500`)
* **Error/Destructive:** `#EF4444` (Tailwind: `red-500`)
* **Warning:** `#EAB308` (Tailwind: `yellow-500`)

---

### 3. Typography

* **Font Family:** "Inter", sans-serif.
* **h1 (Page Title):** `text-4xl`, `font-bold`
* **h2 (Section Title):** `text-3xl`, `font-semibold`
* **h3 (Card Title):** `text-xl`, `font-semibold`
* **Body (Default):** `text-base`, `font-normal`
* **Label:** `text-sm`, `font-medium`

---

### 4. Layout & Spacing

* **Main Container:** `max-w-7xl`, `mx-auto`
* **Spacing:** Use Tailwind's default spacing scale for all `padding`, `margin`, and `gap`.
* **Rounding:**
    * **Default:** `rounded-lg` (`0.5rem`)
    * **Inputs/Small Elements:** `rounded-md` (`0.375rem`)

---

### 5. Component Styles

* **Primary Button:** `bg-orange-500`, `text-white`, `px-4 py-2`, `rounded-md`
* **Secondary Button:** `bg-white`, `text-slate-800`, `border border-slate-200`
* **Inputs:** `border-slate-200`, `rounded-md`, `p-2`, `focus:border-orange-500`
* **Cards:** `bg-white`, `shadow-md`, `rounded-lg`, `p-6` or `p-8`

---

### 6. Iconography

* **Library:** `lucide-react`
* **Usage:** Use sparingly for clarity, not decoration.