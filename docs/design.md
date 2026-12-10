# Eddy — UI/UX Design System Specification

> **Project:** Eddy — SMB Flyer & Customer Rewards Platform  
> **Platform Types:** Web Application (Responsive SaaS Desktop Dashboard + Mobile-First Customer App)  
> **Tech Stack:** React 18+ (TypeScript), Tailwind CSS v3/v4, shadcn/ui (Radix UI primitives), Lucide Icons, Recharts, Framer Motion, Sonner Toasts  
> **Target Audience:** Local SMB Owners (Retail, Food, Salon, Services) & End Customers  

---

## 1. Design Vision & Principles

Eddy connects online social promotions with offline in-store customer visits. Business owners and customers are trusting Eddy with their marketing, money (coins/wallet) and rewards, so the interface must first feel **trustworthy, calm and clean**.

### Core Principles
1. **Blue = Trust.** A single trust-blue primary (`#2563EB`) carries brand, navigation and primary actions. Other colours are used sparingly and only to carry meaning (success, warning, error, coins).
2. **Clean surfaces.** White cards on a soft cool-grey canvas, thin slate borders, soft shadows. Light is the default; the owner and customer apps also have an opt-in dark mode (2.8).
3. **Effortless for owners.** Persistent desktop sidebar, one obvious primary action per screen ("Create AI Flyer"), no visual noise (no blinking, glow blobs or rainbow gradients).
4. **App-like on mobile.** Below `lg` the sidebar is replaced by a Paytm / Google Pay style bottom tab bar with a raised centre action and a "More" sheet showing every section as a small icon grid.
5. **Accessible & responsive.** WCAG AA contrast, tabular numbers for money, visible focus rings, touch targets ≥ 44px.

---

## 2. Color Palette & Token System

### 2.1 Brand (Primary): Ink Navy, everywhere
One accent colour across the whole product: landing page, sign-in, owner app, customer app, logo and favicon.

| Token / Tailwind | Hex | Usage |
|---|---|---|
| `primary` / `brand-600` | `#1F3A5F` | Primary buttons, active nav, links, focus rings, logo tile |
| `primary-hover` / `brand-700` | `#172C49` | Hover/pressed primary, text on navy tints |
| `primary-soft` / `brand-50` | `#EEF2F7` | Active nav background, icon tiles, chips |
| `brand-100` | `#DCE4EE` | Rings/borders around navy tints |

The logo images in `client/public/` (`logo-mark.png`, favicons, app icons) use the same navy `#1F3A5F` behind the white bolt, and `<meta name="theme-color">` is `#1F3A5F`. Do **not** use indigo, violet, purple or fuchsia.

### 2.2 Neutral Base System
| Token | Hex | Usage |
|---|---|---|
| `bg-background` | `#F5F7FB` | App canvas behind cards |
| `bg-card` / `bg-white` | `#FFFFFF` | Cards, sidebar, header, sheets |
| `bg-muted` / `slate-50`/`100` | `#F8FAFC` / `#F1F5F9` | Inputs, hover fills, subtle chips |
| `border` / `slate-200` | `#E2E8F0` | Card outlines, dividers, header/sidebar borders |
| `text-slate-900` | `#0F172A` | Headings, key numbers |
| `text-slate-600` | `#475569` | Body copy, inactive nav labels |
| `text-slate-500`/`400` | `#64748B` / `#94A3B8` | Helper text, section labels, inactive icons |

### 2.3 Semantic Colours (meaning only)
| Meaning | Colour | Typical classes |
|---|---|---|
| Success / connected / verified money | Emerald | `text-emerald-700 bg-emerald-50` |
| Coins / warnings / pending | Amber | `text-amber-700 bg-amber-50`, coin icon `text-amber-500` |
| Errors / destructive | Rose / Red | `text-rose-600 bg-rose-50` |
| Info / analytics charts | Sky | `text-sky-700 bg-sky-50` |

Feature areas no longer get their own "identity" colours; a module is identified by its icon and title, and the brand stays blue.

### 2.4 Business Owner Workspace Theme (Ink navy)
The owner workspace is wrapped in `.theme-owner` (see `client/src/index.css`), which re-points the shared accent scale and neutrals. Auth screens keep the blue defaults; the landing page uses `.theme-landing` (2.7); customer screens use the same navy accent (2.5).

| Token | Owner value |
|---|---|
| Accent (`brand-600` / `primary`) | Ink navy `#1F3A5F` (hover `#172C49`, tint `#EEF2F7`) |
| Background | `#F8FAFC` |
| Cards | `#FFFFFF` |
| Primary text (`text-ink`) | `#172033` |
| Secondary text | `#64748B` |
| Borders | `#E2E8F0` |
| `--radius` | `0.375rem` (buttons 6px, cards/panels 10px) |

**Rule:** shared components and owner pages use `brand-*` / `primary` / `text-ink` classes, never hard-coded `blue-*` or `indigo-*`, so each role's theme applies automatically. Third-party brand colours (Facebook `#1877F2`, Instagram gradient) stay literal.

Owner dashboards follow a Linear / Stripe / Shopify-admin restraint: 1px borders instead of shadows, no decorative gradients or glow blobs, small labels, `text-2xl font-semibold` metrics, dense but evenly spaced.

### 2.5 Customer App Theme (Navy)
The customer app (`CustomerLayout` and the public `/shop/:businessId` page) is wrapped in `.theme-customer`, which uses the same ink navy scale as the owner workspace: accent `#1F3A5F` (`brand-600`), hover `#172C49`, tint `#EEF2F7`, on a `#F8FAFC` canvas. Customer screens keep their own rounder geometry; only the colours are shared. The spin wheel uses the same navy shades. Amber is used only for rating stars.

The owner and customer colours were chosen to avoid the generic indigo/emerald "AI template" look: muted, earthy accents and flat fills, with no decorative gradients, glow blobs or coloured shadows. Gradients are only used as dark overlays on photos to keep text readable.

- Hero panels: solid `bg-brand-700` with white text, `text-brand-100` for secondary copy, and a **white** primary button with `text-brand-700` (never a mid-tone brand button on a brand panel).
- Customer pages use `brand-*` classes only, so the theme applies automatically.

### 2.6 Customer Streak UI
- The streak rules (5 consecutive days = +10 coins, 20 = +15, 30 = +20) are explained on `/customer/streak` only. There is no banner on every page, because it took too much space on mobile.
- **Streak page** (`/customer/streak`) shows the current streak, whether today counted, progress through the 30-day cycle with milestone markers, milestone cards (reached / next / locked), bonus coins earned, last scan day and the rules.
- All values come from `GET /api/rewards/streak` (`useCustomerStreak`). The client never calculates streaks or bonuses; it re-fetches after a scan through the `eddy-streak-updated` window event.

### 2.8 Dark Mode (owner and customer apps)
- Owners and customers switch it on in **Settings → Dark mode**. The choice is saved on the device (`localStorage` key `eddy_color_mode`).
- `useApplyColorMode()` (in `OwnerLayout`, `CustomerLayout` and the public shop page) adds the `dark` class to `<html>` while those screens are open. The landing, sign-in and legal pages are always light.
- Palette: deep navy canvas `#0B1120`, cards `#111A2B`, inner panels `#162033`, borders `#26344D`, text `#E7ECF4` / muted `#8C99AE`. Solid brand fills are one step brighter (`brand-600` → `#3E6394`) so buttons stand out; brand tints become translucent navy and brand text becomes light navy. Status tints (emerald, amber, rose…) become translucent, with light status text.
- How it works: components keep their light classes. `client/src/styles/dark.css` remaps each light colour class used in `src/` (e.g. `bg-white`, `text-slate-900`, `border-slate-200`, `bg-brand-50`) under `html.dark`. Text on coloured fills (`text-white`) and translucent overlays (`bg-white/10`, `bg-black/60`) are not changed.
- `dark.css` is generated: after using a new colour class, run `npm run dark-css` in `client/` and commit the result. Don't edit it by hand.
- For something that must stay white in both modes (e.g. a switch knob), use `bg-[#fff]`; arbitrary values are not remapped. The shared `components/ui/Switch.tsx` already does this.

### 2.7 Marketing Site (Landing Page)
The landing page is wrapped in `.theme-landing`: white canvas with the same ink navy accent as the apps and the logo. Sections alternate white and `slate-50` only; no dark bands, glows or tilted cards.

Section order: Hero → How it works (3 steps) → Features (grid of 7 tiles) → For owners / For customers → Flyer gallery → Testimonials → Pricing + FAQ → closing call to action → light footer. Shared heading block: `components/landing/SectionHeading.tsx`.

- **Hero:** text on the left; on the right, an illustration made from a sample flyer, a customer-wallet phone mock-up (rendered in `.theme-customer` navy) and a small stats card.
- **Audience cards:** the owner card uses `.theme-owner`; the customer card uses `.theme-customer`, so each matches its app.
- **Sample flyers:** `client/public/flyers/*.webp` (864×1080, 4:5), listed in `components/landing/sampleFlyers.ts`. They are designed examples with made-up shop names, and the gallery says so.
- **Claims:** only state what the product does. No free-trial, no-credit-card or cancel-anytime promises unless those features exist.

---

## 3. Typography System

- **Font:** `Inter` (Google Fonts, weights 400–800), fallback `-apple-system, "Segoe UI", Roboto, sans-serif`. Set as Tailwind `font-sans` and on `body`.
- **Landing font:** Inter, same as the app (the old `.hero-font` is unused).
- **Weights:** body 400, UI labels 500, buttons/active nav 600, headings 700. Avoid `font-black` (900) in the app — it looks heavy and blotchy at UI sizes.
- **Numbers:** use `tabular-nums` for balances, KPIs, dates and tables.

| Role | Classes |
|---|---|
| Page title | `text-2xl sm:text-3xl font-bold tracking-tight text-slate-900` |
| Section title | `text-base font-semibold text-slate-900` |
| Body | `text-sm text-slate-600` |
| Helper | `text-xs text-slate-500` |
| Section label | `text-[11px] font-semibold uppercase tracking-wider text-slate-400` |
| KPI value | `text-3xl font-bold tracking-tight tabular-nums text-slate-900` |

---

## 4. Surfaces, Shadows & Geometry

- **Radius:** cards `rounded-2xl`, buttons/inputs/nav items `rounded-xl`, sheets `rounded-t-3xl`, pills `rounded-full`. Base `--radius` is `0.75rem`.
- **Shadows (Tailwind `boxShadow` extensions):**
  - `shadow-card` — default card elevation (very soft).
  - `shadow-card-hover` — interactive card hover.
  - `shadow-nav` — upward shadow for the mobile tab bar.
  - Primary buttons: `shadow-sm shadow-blue-600/20`.
- **Borders:** `border-slate-200` (or `/80`). Never use heavy dark borders on light surfaces.
- **Overlays:** modal backdrops `bg-slate-900/40–50` with a light `backdrop-blur`.

### 4.1 UI Primitives (`client/src/components/ui`)
| Component | Spec |
|---|---|
| `Button` default | `h-10 rounded-xl bg-primary text-white font-semibold hover:bg-primary-hover`, `active:scale-[0.98]` |
| `Button` secondary | `bg-blue-50 text-blue-700 hover:bg-blue-100` |
| `Button` outline | `border-slate-200 bg-transparent text-slate-700 hover:bg-slate-50` |
| `Button` ghost | `text-slate-600 hover:bg-slate-100` |
| `Card` | `rounded-2xl border-slate-200/80 bg-white shadow-card` |
| `Input` | `h-11 rounded-xl border-slate-200 bg-white`, focus `border-blue-500 ring-4 ring-blue-500/15` |

---

## 5. App Shell & Navigation

Both role shells (Owner and Customer) share the same navigation components in `client/src/components/navigation/` but keep **separate layouts and nav models**:

| File | Purpose |
|---|---|
| `navigation/types.ts` | `NavItem` / `NavSection` model, active-route matching, badge tones |
| `navigation/BrandMark.tsx` | Blue logo tile + "Eddy" wordmark |
| `navigation/AppSidebar.tsx` | Desktop (`lg+`) persistent sidebar |
| `navigation/MobileTabBar.tsx` | Mobile (`< lg`) bottom tab bar + "More" icon-grid sheet |
| `components/Sidebar.tsx` | Owner nav model → `Sidebar`, `OwnerMobileNav` |
| `components/CustomerSidebar.tsx` | Customer nav model → `CustomerSidebar`, `CustomerMobileNav` |

### 5.1 Desktop (≥ 1024px)
```text
┌──────────────────┬──────────────────────────────────────────────────────┐
│ [⚡] Eddy  OWNER │ [🏪 Shop name ✓]   [Auto-publish On] [✨ Create] (●) │  ← white header, h-16
│ ┌──────────────┐ ├──────────────────────────────────────────────────────┤
│ │ meri dukaan  │ │                                                      │
│ └──────────────┘ │  ┌─────────── Welcome banner (blue gradient) ─────┐  │
│ OVERVIEW         │  └────────────────────────────────────────────────┘  │
│ ▌▣ Dashboard     │  ┌ KPI card ┐ ┌ KPI card ┐ ┌ KPI card ┐               │
│ MARKETING        │                                                      │
│  ✦ Flyer Studio  │  Main workspace (max-w-7xl, p-8)                     │
│  🏷 Coupons       │                                                      │
│  ↗ Trends ‹Soon› │                                                      │
│ …                │                                                      │
│ ┌ Pro Plan ────┐ │                                                      │
│ └──────────────┘ │                                                      │
└──────────────────┴──────────────────────────────────────────────────────┘
```
- Sidebar: `w-60`, white, `border-r border-slate-200`, sticky full height.
- Header (h-14): workspace identity — brand tile, shop name (+ verified tick), category; links to Business Profile.
- Groups (Owner): **Overview** (Dashboard, Analytics) · **Marketing** (Flyer Studio, Coupons & Deals, Social Media, Local Trends) · **Customers** (QR Standee, Spin & Rewards, Reviews) · **Finance** (Wallet & Ledger). Business Profile and Settings & Billing are pinned to the bottom.
- Group labels: `text-[11px] font-medium text-slate-400`, sentence case.
- Item: `h-8 rounded-md px-2 text-[13px]`, 16px icon slate-400, label slate-600; hover `bg-slate-100`.
- **Active item:** `bg-brand-50 text-brand-700 font-medium`, icon `text-brand-600`.
- Badges: small `rounded` pills — "Soon" neutral, "Auto 72h" accent tint, pending wallet requests amber (count only).
- No subscription/promo card in the owner sidebar. (Customer sidebar keeps a compact daily-scan CTA footer.)
- Owner top bar (desktop): page title on the left; Auto-publish status, Live shop, **Create flyer**, account on the right.

### 5.1.1 Owner Dashboard (`pages/owner/DashboardPage.tsx`)
Top to bottom, all from real API data (`hooks/useOwnerDashboard.ts`; no mock values):
1. **Welcome row** — greeting + date, shop name (+ verified), category; actions *QR standee* (outline) and *Create flyer* (primary). Shop data comes from `businessService.getMine()` via the layout's Outlet context.
2. **Needs-attention strip** (only when non-zero) — pending coupon requests and coin redemptions with links.
3. **KPI cards** (`StatCard`, 2 cols mobile / 4 desktop) — QR scans today, coupon redemptions (7d, with trend vs previous 7d), repeat customers (30d), flyers published (+ scheduled / ready).
4. **Campaign performance** (`CampaignChart`, 2/3 width) — stacked daily bars for coupon redemptions, approved coin redemptions and flyers created; 7d / 14d / 30d toggle; per-series totals; empty state.
5. **Recent activity** (`RecentActivity`, 1/3 width) — latest flyer, coupon and coin-redemption events, linking to the relevant page.
6. **Quick actions** + **Connected channels** (Instagram / Facebook status).

Section containers use the shared `components/ui/Panel.tsx` (bordered card with a header row).

### 5.2 Mobile (< 1024px) — Paytm / GPay style
```text
┌─────────────────────────────────────────┐
│ [⚡]  Shop name ✓         [✨ Create] (●)│  ← compact white header
├─────────────────────────────────────────┤
│                                         │
│              page content               │
│      (pb-safe-tabbar keeps it clear)    │
│                                         │
├─────────────────────────────────────────┤
│  ▣      ✦       ( ⌗ )      ▭       ⊞    │  ← fixed bottom tab bar, h-16
│ Home  Flyers   QR Code   Wallet   More  │     centre item = raised blue circle
└─────────────────────────────────────────┘

"More" → bottom sheet (rounded-t-3xl):
┌─────────────────────────────────────────┐
│                 ─────                   │
│ Business tools                      (✕) │
│ MARKETING                               │
│  [✦]     [🏷]     [↗]                   │
│ Flyers  Coupons  Trends                 │
│ STORE & ENGAGEMENT                      │
│  [⌗]     [🎁]     [💬]     [⇪]          │
│ QR Code Rewards  Reviews  Social        │
│ …                                       │
└─────────────────────────────────────────┘
```
- Tab bar: 5 slots (4 primary destinations + **More**). The active tab shows a `bg-blue-50` pill behind the icon (Material-3 style) and a blue label.
- The centre slot (`primaryIndex`) is a raised `h-14 w-14` blue circle with a white ring — Owner: **QR Code**, Customer: **Scan**.
- Owner tabs: Home · Flyers · **QR Code** · Wallet · More. Customer tabs: Home · Wallet · **Scan** · Coupons · More.
- More sheet: every nav section as a 4-column grid of `h-12 w-12 rounded-2xl bg-blue-50 text-blue-600` icon tiles with short labels (`NavItem.shortName`). The active item's tile is solid blue. A small "Soon" badge sits on the tile corner.
- The sheet closes on navigation, backdrop tap or `Esc`; body scroll is locked while it is open.
- Page `<main>` uses `pb-safe-tabbar` (5.5rem + `env(safe-area-inset-bottom)`) below `lg`; the site footer is hidden on mobile.

### 5.3 Owner Key UI Modules

#### 1. AI Flyer Review — Card Deck + Lightbox Zoom
- **Layout:** 2-card interactive comparison deck showing Variant A and Variant B with AI trend match score tag (`#LucknowEats`, `#FestivalSpecial`).
- **Interactive Lightbox:** Clicking any card opens a full-screen high-res preview mockup showing exact Instagram Feed / Facebook Post layout.
- **Controls:** Expand Lightbox · 1-Click Approve & Publish · Schedule for Later; 72-hour auto-publish countdown badge.

#### 2. QR Code Generator & Download Suite
- Central high-contrast preview of the shop QR; the printable standee uses the blue gradient panel.
- Action bar: `[ Download SVG ]`, `[ Download Printable PDF Counter Stand ]`, `[ Copy Shop Link ]`.

#### 3. Transaction Ledger & Wallet
- Balance card on the blue gradient; activity table on white cards with semantic status badges.

---

## 6. Customer Mobile Experience (Mobile-First Web App)

```text
┌─────────────────────────────────────────┐
│ [⚡] 📍 Lucknow            (🪙 70)  (A)  │
├─────────────────────────────────────────┤
│  ┌───── Hero / shop card (blue) ─────┐  │
│  │   🎁 SPIN WHEEL / REWARDS          │  │
│  │   Daily Scans Left: (2 / 3)        │  │
│  └───────────────────────────────────┘  │
│  🏷 Available Shop Coupons              │
│  ┌───────────────────────────────────┐  │
│  │ ⚡ Instant Counter Redemption      │  │
│  │ [ Use 50 Coins (₹50 OFF) ]         │  │
│  └───────────────────────────────────┘  │
├─────────────────────────────────────────┤
│  🏠     👛      ( ⌗ )     🏷       ⊞    │
│ Home  Wallet    Scan   Coupons   More   │
└─────────────────────────────────────────┘
```
- Coin balance pill in the header: `bg-blue-50 text-blue-700` with an amber coin icon; tapping it opens the Wallet.

### Key Customer Interactions:

#### 1. Gamified Reward Reveal (Scratch Card / Mystery Box)
- **Physics & Motion:** Smooth 3D box wobble or touch-activated scratch effect via Framer Motion.
- **Celebration Modal:** Full-screen soft confetti burst, sound/haptic trigger, win tag: *"You Won 15 Eddy Coins!"*.
- Instant animated ticker updating customer wallet balance from `70` → `85`.

#### 2. In-Store Coin Redemption Dialog (Frictionless Flow)
- Tap `[ Redeem 50 Coins for ₹50 Discount ]`.
- **Confirmation Warning Modal:**
  > ⚠️ **Are you sure you want to redeem 50 coins?**  
  > *This will deduct ₹50 from your bill at Anand Electricals. This action is irreversible.*  
  > `[ Cancel ]` &emsp; `[ Yes, Redeem Now ]`
- On confirmation: Big green animated checkmark + Success Sound + In-store receipt card for counter staff.

#### 3. 2-Tier Rating & Feedback Modal
- Triggered after redemption interaction.
- **5-Star Interactive Rating Bar:**
  - **4 or 5 Stars:** Prompts *"Glad you had a great visit! Share your review on Google Maps"* → Redirects to Google Maps listing.
  - **1, 2, or 3 Stars:** Opens in-app feedback box for private owner dashboard review.

---

## 7. Component Library & Implementation Standards

### 7.1 UI Primitives (shadcn/ui + Radix UI)
- **Buttons (`Button`):** Variants (`default`, `secondary`, `destructive`, `outline`, `ghost`, `link`) with `active:scale-98 transition-transform`.
- **Dialogs & Modals (`Dialog`, `Sheet`):** Backdrop blur `backdrop-blur-sm bg-slate-900/40`.
- **Badges (`Badge`):** Rounded pill with subtle background and crisp border.
- **Forms (`Form`, `Input`, `Select`):** Zod-validated with inline assistive error messages.

### 7.2 Data Visualizations (Recharts)
- Responsive Container SVG charts.
- Custom Tooltip card (`bg-white/95 shadow-lg border border-slate-200 rounded-xl p-2`).
- Chart strokes: primary series Blue `#2563EB`, secondary Sky `#0284C7`, positive Emerald `#10B981`.

### 7.3 Motion & Transitions (Framer Motion)
```typescript
export const pageTransition = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.25, ease: "easeOut" } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.15 } }
};

export const modalPop = {
  initial: { scale: 0.95, opacity: 0 },
  animate: { scale: 1, opacity: 1, transition: { type: "spring", stiffness: 300, damping: 25 } }
};
```

### 7.4 Toast Notifications (Sonner)
- Position: `bottom-right` for Desktop Dashboard, `top-center` for Customer Mobile Web.
- Formats:
  - Success: Emerald pill with check icon (`Flyer published to Instagram!`)
  - Warning/Alert: Amber pill with alert icon (`72-hour auto-publish window ending soon`)
  - Error: Rose pill (`Daily scan limit of 3 reached`)

---

## 8. Loading States, Skeletons & Empty States

### 8.1 AI Generation Progressive Loading
When the owner initiates AI flyer generation (trend discovery → business matching → flyer creation), the process can take 5–15 seconds. Provide clear feedback:

**Skeleton Card Deck:**
```text
┌─────────────────────────────────────────────────────┐
│  Generating Your Flyers...                          │
├─────────────────────────────────────────────────────┤
│  ┌──────────────────┐  ┌──────────────────┐         │
│  │ ░░░░░░░░░░░░░░░░ │  │ ░░░░░░░░░░░░░░░░ │         │
│  │ ░░░░░░░░░░░░░░░░ │  │ ░░░░░░░░░░░░░░░░ │         │
│  │ ░░░░░░░░░░░░░░░░ │  │ ░░░░░░░░░░░░░░░░ │         │
│  │ [Shimmer Pulse]  │  │ [Shimmer Pulse]  │         │
│  └──────────────────┘  └──────────────────┘         │
│                                                     │
│  ✓ Analyzing trending topics...                     │
│  → Matching your business context...                │
│  ⏳ Generating hashtags & coupon code...            │
└─────────────────────────────────────────────────────┘
```

**Implementation:**
- Use `animate-pulse` Tailwind utility on shimmer skeleton cards.
- Display progressive status messages with checkmark → arrow → hourglass icons.
- Disable navigation away from the generation page to prevent accidental data loss.

### 8.2 Empty State Patterns
Provide clear calls-to-action when data tables or lists are empty:

| Screen | Empty State Message | CTA |
|---|---|---|
| **Flyer History** | *"No flyers generated yet. Let AI create your first trend-based promotion!"* | `[ 🤖 Generate AI Flyer ]` |
| **Wallet Transactions** | *"No transactions recorded. Once customers redeem rewards, they'll appear here."* | — |
| **Coupons** | *"No active coupons. Publish a flyer to generate coupon codes automatically."* | `[ 📄 View Flyers ]` |
| **Reviews** | *"No customer reviews yet. Reviews will appear here after redemptions."* | — |
| **Customer Wallet** | *"You haven't earned any coins yet. Visit a participating shop and scan the QR!"* | `[ ⚏ Scan Shop QR ]` |

**Visual Style:**
- Centered illustration icon (Lucide icon at 64px size in muted slate).
- 2-line descriptive text (`text-muted` color, `text-body` size).
- Optional primary CTA button with domain-specific accent color.

---

## 9. Form Controls & Image Upload Specifications

### 9.1 Business Onboarding Image Upload (3 Required Images)
Owners must upload exactly **3 business images** during setup:
1. **Shop Front / Exterior Image** (helps customers recognize the physical location)
2. **Main Product / Hero Item** (signature offering for promotion focus)
3. **Specific Product / Detail Shot** (seasonal item, featured dish, etc.)

**Drag-and-Drop Upload Zone Design:**
```text
┌─────────────────────────────────────────────────────┐
│  📷 Upload Shop Front Image                         │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  [Drag & Drop or Click to Browse]           │   │
│  │                                             │   │
│  │  Recommended: 1080×1080px (1:1 ratio)        │   │
│  │  Max size: 5MB  •  JPG, PNG, WebP           │   │
│  └─────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────┘
```

**Image Preview & Crop Modal:**
- After upload, display live aspect ratio preview (Instagram 1:1 and 4:5 Story formats).
- Optional inline crop/rotate tool using `react-easy-crop` or similar library.
- Replace button: `[ 🔄 Replace Image ]` overlays on hover with `bg-slate-900/60 backdrop-blur-sm`.

**Validation States:**
- **Success:** Green checkmark badge in top-right corner with `border-emerald-500`.
- **Error:** Red border `border-rose-500` with helper text: *"Image must be under 5MB and in JPG/PNG format."*
- **Loading:** Subtle spinner overlay with semi-transparent backdrop during upload.

### 9.2 Form Input Styling Standards
All text inputs, selects, and textareas follow consistent shadcn/ui styling:
- **Default State:** `h-11 border-slate-200 bg-white rounded-xl px-3.5 text-sm` (see `components/ui/Input.tsx`); focus `border-blue-500 ring-4 ring-blue-500/15`
- **Focus State:** `focus:ring-2 focus:ring-blue-500 focus:border-blue-500`
- **Error State:** `border-rose-500 focus:ring-rose-500 text-rose-900`
- **Disabled State:** `bg-slate-100 text-slate-400 cursor-not-allowed opacity-60`

**Helper Text Positioning:**
- Below input with 4px spacing: `text-small text-muted` for hints.
- Error messages in `text-rose-600` with alert icon (Lucide `AlertCircle`).

---

## 10. Printable QR Code Counter Standee Specification

Owners need to display QR codes prominently on physical shop counters for customer scanning. Provide print-ready templates.

### 10.1 Print Template Formats
| Format | Dimensions | Use Case |
|---|---|---|
| **A6 Tent Card** | 105 × 148mm (folded) | Counter top folded standee |
| **A5 Poster** | 148 × 210mm | Wall/window display |
| **Counter Sticker** | 100 × 100mm | Adhesive vinyl decal |

### 10.2 QR Code Design Standards
- **QR Minimum Size:** 3cm × 3cm (ensures reliable smartphone camera scanning from 30cm distance).
- **Quiet Zone:** 4-module white border around QR code (prevents scan errors).
- **High Contrast:** Pure black (`#000000`) on pure white (`#FFFFFF`) background for maximum readability.
- **Error Correction Level:** `H` (High, 30% recovery) to handle minor damage/dirt.

### 10.3 Customer-Facing Call-to-Action Copy
```text
┌─────────────────────────────────────┐
│                                     │
│   🎁 SCAN & WIN DAILY REWARDS!       │
│                                     │
│        [QR CODE 3cm × 3cm]          │
│                                     │
│   🟡 Earn Eddy Coins Every Visit     │
│   🎯 Spin for Discounts & Prizes     │
│   💰 Redeem Coins for Cash Off       │
│                                     │
│   Powered by Eddy                   │
└─────────────────────────────────────┘
```

**Typography for Print:**
- Heading: Bold, 18pt, black
- Body bullets: Regular, 10pt, dark slate
- Footer branding: Light, 8pt, muted slate

**Download Options in Owner Dashboard:**
- `[ 📥 Download SVG ]` — Vector format for professional printing
- `[ 📥 Download High-Res PNG ]` — 300 DPI for home/office printers
- `[ 📄 Download PDF Tent Card ]` — Pre-formatted A6 foldable template with bleed margins
- `[ 🔗 Copy Shop Link ]` — Shareable URL `https://eddy.app/shop/{businessId}`

---

## 11. Mobile Sound & Haptic Feedback

### 11.1 Audio Feedback Library
Subtle audio cues enhance in-store gamification without disrupting quiet shop environments:

| Event | Sound Effect | Duration | Volume |
|---|---|---|---|
| **Mystery Box Opening** | Soft "whoosh" reveal | 0.4s | 40% |
| **Reward Win** | Bright chime / bell | 0.6s | 50% |
| **Coin Earned** | Coin "clink" | 0.3s | 45% |
| **QR Scan Success** | Gentle beep | 0.2s | 35% |
| **Error / Limit Reached** | Low bass "buzz" | 0.3s | 40% |

**Implementation:**
- Use Web Audio API or lightweight library like `howler.js`.
- Provide instant mute toggle button in customer app header (`🔊 / 🔇`).
- Respect device silent mode via `navigator.mediaDevices.getUserMedia()` permissions check.

### 11.2 Haptic Vibration Patterns
```javascript
// Mystery Box Reveal (3-stage build-up)
navigator.vibrate([50, 50, 100]);

// Reward Win Celebration
navigator.vibrate([100, 50, 100, 50, 200]);

// Coin Add (single pulse)
navigator.vibrate(50);

// Error / Limit Reached (double buzz)
navigator.vibrate([100, 100, 100]);
```

**Best Practices:**
- Always check `navigator.vibrate` support before calling.
- Provide Settings toggle: *"Enable haptic feedback for rewards"* (default: ON).
- Keep vibration durations under 200ms to avoid user annoyance.

---

## 12. Responsive Grid System & Breakpoint Rules

### 12.1 Tailwind Breakpoint Strategy
| Breakpoint | Min Width | Target Device | Layout Behavior |
|---|---|---|---|
| `sm` | 640px | Large phones (landscape) | Single-column customer app, full-width cards |
| `md` | 768px | Tablets | Still the mobile shell: bottom tab bar + More sheet |
| `lg` | 1024px | Small laptops | Persistent desktop sidebar replaces the tab bar |
| `xl` | 1280px | Desktop monitors | 3-column analytics dashboards, max-width 1400px container |
| `2xl` | 1536px | Widescreen displays | Enhanced spacing, larger preview cards |

### 12.2 Customer Mobile Layout Constraints
- **Max Content Width:** `480px` centered on screens > 768px (prevents awkward stretching on tablets).
- **Bottom Nav Bar:** Fixed `h-16` (64px) with `safe-area-inset-bottom` padding for iPhone notch compatibility.
- **Touch Target Minimum:** All interactive elements ≥ 48×48px (WCAG 2.5.5 AA compliance).

### 12.3 Owner Desktop Dashboard Grid
```css
/* 3-Column Responsive Stat Card Grid */
.stat-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1.5rem; /* 24px */
}

/* Analytics Chart Container */
.chart-container {
  max-width: 1400px;
  margin: 0 auto;
  padding: 2rem; /* 32px */
}

/* Navigation responsive behaviour (implemented with Tailwind):
   < lg  : AppSidebar hidden, MobileTabBar + More sheet shown
   >= lg : AppSidebar (w-64) shown, MobileTabBar hidden */
```

---

## 13. Accessibility (a11y) Standards

### 13.1 Keyboard Navigation & Focus Indicators
All interactive elements must be fully keyboard-navigable:

```css
/* High-Visibility Focus Ring */
.focus-visible:focus-visible {
  outline: 2px solid #3B82F6; /* Soft Blue */
  outline-offset: 2px;
  border-radius: 0.5rem;
}

/* Domain-Specific Focus Colors */
.wallet-focus:focus-visible { outline-color: #10B981; } /* Emerald */
.flyer-focus:focus-visible { outline-color: #2563EB; } /* Brand blue */
.reward-focus:focus-visible { outline-color: #F59E0B; } /* Amber */
```

**Tab Order Requirements:**
- Logical flow: Top header → Sidebar navigation → Main content → Modals/Overlays.
- Skip-to-content link for screen readers: `<a href="#main-content" class="sr-only focus:not-sr-only">Skip to main content</a>`.

### 13.2 ARIA Live Regions for Real-Time Updates
Critical for wallet balance changes and redemption confirmations:

```html
<!-- Customer Wallet Balance (Announced by Screen Readers) -->
<div aria-live="polite" aria-atomic="true" class="sr-only">
  Your coin balance is now 85 coins
</div>

<!-- QR Scan Limit Status -->
<div role="status" aria-live="polite">
  You have 2 scans remaining today
</div>

<!-- Transaction Confirmation -->
<div role="alert" aria-live="assertive">
  Redemption successful! 50 coins deducted.
</div>
```

**Live Region Guidelines:**
- `aria-live="polite"`: Non-urgent updates (balance changes, streak milestones).
- `aria-live="assertive"`: Critical alerts (redemption confirmed, scan limit reached).
- `aria-atomic="true"`: Read entire updated region, not just changed text.

### 13.3 Color Contrast Compliance (WCAG AA)
All text must meet 4.5:1 contrast ratio for normal text, 3:1 for large text (≥18pt):

| Text Color | Background | Contrast Ratio | Pass/Fail |
|---|---|---|---|
| `#0F172A` (Slate 900) | `#FFFFFF` (White) | 16.1:1 | ✅ AAA |
| `#64748B` (Slate 500) | `#FFFFFF` (White) | 4.6:1 | ✅ AA |
| `#2563EB` (Primary Blue) | `#FFFFFF` (White) | 5.2:1 | ✅ AA (text & buttons) |
| `#1D4ED8` (Blue 700) | `#EFF6FF` (Blue 50) | 6.3:1 | ✅ AA (active nav) |
| `#10B981` (Emerald) | `#FFFFFF` (White) | 2.9:1 | ❌ Use `#059669` (darker) |

**Action Required:**
- Use darker variants of accent colors for small text on white backgrounds:
  - Emerald: `#059669` instead of `#10B981`
  - Amber: `#D97706` instead of `#F59E0B`

### 13.4 Screen Reader Annotations
```html
<!-- Mystery Box Button -->
<button aria-label="Reveal your daily reward" aria-describedby="scans-remaining">
  Tap to Reveal!
</button>
<p id="scans-remaining" class="sr-only">You have 2 scans left today</p>

<!-- Coin Balance Pill -->
<div role="status" aria-label="Current coin balance: 70 coins">
  🟡 70 Coins
</div>

<!-- Loading Spinner -->
<div role="status" aria-live="polite" aria-busy="true">
  <span class="sr-only">Generating your flyers, please wait...</span>
  [Spinner Animation]
</div>
```

---

## 14. Summary Table of Design Specs

| Attribute | Specification |
|---|---|
| **Framework Foundation** | shadcn/ui (Radix UI) + Tailwind CSS + React (TypeScript) |
| **Primary Color** | Trust Blue `#2563EB` (hover `#1D4ED8`, tint `#EFF6FF`) |
| **Neutral Colors** | Canvas `#F5F7FB`, cards `#FFFFFF`, borders `#E2E8F0`, ink `#0F172A` |
| **Semantic Accents** | Emerald (success), Amber (coins/pending), Rose (errors), Sky (charts) — meaning only |
| **Typography** | Inter (Google Fonts) with Tabular Figures (`tnum`) |
| **Theme Engine** | Light by default; opt-in dark mode in owner/customer Settings (2.8) |
| **Desktop Layout** | Persistent white left sidebar (256px) + sticky white top header |
| **Mobile Layout** | Paytm/GPay-style bottom tab bar (raised centre action) + "More" icon-grid sheet |
| **Card Geometry** | `rounded-2xl` corners, `border-slate-200/80`, soft `shadow-card` |
| **Flyer Inspection** | Card Deck comparison with Full-Screen Lightbox Zoom |
| **Counter Redemption** | Frictionless 1-step Confirmation Dialog with clear warning copy |
| **Icons Library** | Lucide React |
| **Charts** | Recharts (via shadcn/ui Charts) |
| **Motion & Alerts** | Framer Motion animations + Sonner Toast notifications |
| **Loading States** | Shimmer skeleton cards + Progressive AI status messages |
| **Empty States** | Centered icon + 2-line description + Optional primary CTA |
| **Image Uploads** | Drag-and-drop zones with live aspect ratio preview, max 5MB, 1080×1080px recommended |
| **Printable QR Templates** | A6 tent card, A5 poster, 100mm sticker with 3cm × 3cm QR code minimum |
| **Audio Feedback** | Web Audio API with instant mute toggle, 40–50% volume |
| **Haptic Patterns** | `navigator.vibrate()` with 50–200ms pulses for reward wins |
| **Responsive Breakpoints** | Mobile-first: 480px max → Tablet: 768px → Desktop: 1024px → Widescreen: 1280px+ |
| **Accessibility** | WCAG AA contrast (4.5:1), keyboard focus rings, ARIA live regions for wallet updates |
