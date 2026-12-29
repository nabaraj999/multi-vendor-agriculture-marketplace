# Design guide: Agri Marketplace

Follow this file for every UI change. Stack: React in `resources/js`, Tailwind CSS v4 in `resources/css/app.css`, [shadcn/ui](https://ui.shadcn.com) components in `resources/js/components/ui` and Recharts for graphs. Build new screens from these components before writing your own.

## Who uses it

Farmers, cooperative staff, buyers and an administrator in Nepal. Many use a low-cost phone, some with little digital experience. Clarity comes before decoration.

## Colours

Taken from the field: paddy leaf, marigold and clay. Define them once with `@theme` in `app.css` and use only these.

| Token | Hex | Use |
|---|---|---|
| `leaf` | `#2F6B3C` | Primary buttons, links, active menu item |
| `leaf-dark` | `#245430` | Button hover |
| `forest` | `#1E3527` | Sidebar background |
| `forest-text` | `#D5E0D6` | Sidebar text |
| `marigold` | `#E9A820` | Highlights and counts, always with `ink` text |
| `clay` | `#A4492A` | Prices and one secondary accent |
| `paper` | `#F6F5F0` | Page background |
| `surface` | `#FFFFFF` | Cards, tables, forms |
| `line` | `#E2E0D7` | Borders |
| `ink` | `#1F2421` | Main text |
| `muted` | `#5A625B` | Secondary text |
| `warning` | `#7A5200` on `#FCF0D2` | Pending approval |
| `danger` | `#B3261E` | Delete, suspend, errors |
| `info` | `#2A5D84` | Neutral notices, second chart line |

Proportion: mostly `paper` and `surface`, then `leaf`, with very little `marigold` and `clay`.

## Type

- Font: **Mukta** (covers English and Nepali), self-hosted through `@fontsource/mukta`.
- Body 16px; table and helper text 14px; page title 24px; big numbers 30px.
- Weights 400, 500 and 700 only. Sentence case everywhere.

## Layout

- Logged-in pages share one layout: sidebar (240px, collapsible to icons) on the left, top bar with breadcrumb, content up to 1200px. The account menu with "Log out" sits at the bottom of the sidebar.
- Below 768px the sidebar becomes a slide-out drawer opened by a menu button. It closes on link click, Escape or a tap outside, and keeps keyboard focus inside while open.
- Public produce page has a top bar only, no sidebar.
- Spacing on a 4px scale: 8, 12, 16, 24, 32. Radius 8px for cards, 6px for inputs and buttons.
- Borders separate cards; shadows only on the drawer and dialogs.

## Sidebar by role

| Role | Items |
|---|---|
| Admin | Overview, Cooperatives, Users, Categories, Listings |
| Cooperative staff | Overview, Listings, Farmers |
| Farmer | Overview, My listings |
| Buyer | Produce |

Add Orders, Demand, Matching, Price trends and Routes only when those features exist. No dead menu items.

## Dashboard overview

1. Title, then anything that needs action (for example pending approvals) with a button.
2. A row of 3 or 4 number cards from real database values, each with a small trend or progress line when real data supports it.
3. Up to two charts that answer a real question, each with a legend or labels.
4. One table area, with tabs when there is more than one kind of record.

## Components

- Icons: `lucide-react`, 20px, always with a text label in menus.
- Buttons: one primary per view. Labels say the action: "Add listing", "Approve".
- Tables: left-aligned text, right-aligned numbers, scroll sideways on phones.
- Add and edit forms open in a dialog from one button in the page header. Shared pieces live in `resources/js/shared.jsx`.
- Every list has loading, empty and error states. Empty states say what to do next.
- Ask for confirmation before delete or suspend, in an in-page dialog.
- Price trend (later): line chart, daily price in `muted`, 7-day average in `leaf`, 30-day in `info`, with a legend.

## Accessibility

- Text contrast at least 4.5:1. Visible focus outline on everything clickable.
- Touch targets at least 44px. Every input has a label.
- Status is never shown by colour alone; include a word.

## Avoid

- Purple or blue gradients, glass effects, glowing shadows.
- Emoji as icons, stock illustrations, filler charts, invented numbers.
- Image carousels on dashboards. Animation longer than 200ms; respect reduced motion.

## Check before finishing

Run `npm run build` and `php artisan test`, then view the page at 375px and 1280px wide.
