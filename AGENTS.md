# AGENTS.md — CORLIVA Client & Family Portal

Read this before changing anything. This app is a finished, approved design. Do **not** redesign it, restyle it, swap the layout, add Tailwind, add a UI kit, or "modernise" it. Only make the change you are asked for, in the same style.

## What this is
CORLIVA is a home care platform. This repo is the **Client & Family** portal. The signed-in person is **Susan Hale**, daughter and authorised representative of **Margaret Hale** (North Branch, agency "Royality Home Care", care coordinator Aisha Rahman). It is a clickable React prototype with built-in demo data. It shares its design system with the Agency Admin, Care Coordinator, Care Supervisor, Director of Nursing, HR Officer, Caregiver and Finance Officer portals.

From the BRD (FAM-01 to FAM-08, BR-09, User Flow 8, CL-02): a **phone-friendly web app** (no native app). An authorised representative sees the linked client's **upcoming visits and permitted caregiver information**, **only approved updates and authorised documents**, and sends **service-change requests** with a description and preferred outcome, then sees the status and the agency's response. **Requests never change the schedule directly** — the Care Coordinator checks and applies them. **No access** to payroll, pay, invoices, internal investigations (incidents), restricted notes (caregiver notes, care plan instructions, drafts) or other clients.

## Stack
- React 19 + Vite + TypeScript. Only extra packages: `react-router-dom` and `lucide-react`. Plain web app at the top level of the repo: `index.html` (with `<div id="root">`) and entry `src/main.tsx`. No backend, no API calls, no `.env`.
- `HashRouter` (keep it — the app must work from any static host and in Figma Make)
- Icons: `lucide-react` only
- Styling: plain CSS in `src/styles.css` using CSS variables. **No Tailwind, no CSS reset libraries, no styled-components.**
- Font: Inter, from the font files in `src/fonts` (`src/fonts/inter.css`, imported in `src/main.tsx`). No Google Fonts link.
- Images live in `public/images/` and are referenced with relative paths like `./images/corliva-logo-white.svg`

## Design system (mirrors the Figma file "Corliva", page "03 · Foundations & Components")
- Page background: brand blue `--bg-page #105CBC`. The sidebar sits directly on the blue.
- Sidebar: width 236px, white text and icons, uppercase section labels (11px semibold), nav items 44px tall. The **active item is a white pill** (radius 37px) with dark text `#292D32`.
- Main content: a rounded light panel `--bg-panel #F8F6F6`, radius 24px, with a white header bar (radius 8px, border `#E5EAF1`, height 59px).
- Cards: white, 1px border `#E5EAF1`, radius 12px.
- Primary action colour `--action-primary #0E66D4`. Status colours: success `#18794A`, warning `#9A5B00`, danger `#C0322B`, each with a soft background.
- Status is always a **word plus a colour** (chips), never colour alone.
- **On a phone (760px wide or less)** the sidebar is replaced by a bottom bar (Home, Visits, Requests, Care plan, Account), cards stack in one column and pop-ups open from the bottom. Documents and Updates are reached from Home.
- Every token is in `:root` at the top of `src/styles.css`. Use the variables; don't hard-code new colours.

## Writing style
Families are often older and not technical. Use short, warm, plain English: "Ask for a change", "With the office", "Waiting for your reply", "Not possible this time". No jargon.

## Rules that must keep working
- **Access needs an explicit, active link** (FAM-01, BR-09): being a contact isn't enough. People: Susan Hale (Active), Jim Fields (Invited — sets up his account from the invite), Tom Hale (contact only — sees "You don't have access yet"). A removed person sees "Your access has been removed" and nothing else (FAM-08). Without access, every client screen redirects to Home (`App.tsx → Linked`).
- **Joining**: nobody signs up on their own. The Care Coordinator invites from the client's Contacts tab. The invite (`/invite`) shows their details → choose a password (8+ characters, a letter and a number, typed twice, tick the privacy promise) → phone security code → access is switched on. An invite works once.
- **Caregivers** (FAM-02): first name and initial ("Grace M."), job and "Regular caregiver" only — no phone, no surname, no pay.
- **Visits**: Coming up · Caregiver is there · Being checked · Finished · Cancelled (`src/data/family.ts → visitState`). A summary (arrived, left, what was done / not done) shows **only once the Care Supervisor has approved the visit** (FAM-03). Caregiver notes and care plan instructions are never shown.
- **Requests** (FAM-04 to FAM-06, User Flow 8): types Change a visit time · Cancel a visit · Add an extra visit · Change caregiver · Question — the same records and words the Care Coordinator uses. Validation: type; the visit (needed for time change and cancel); new times (finish after start); extra-visit day not passed; who/what for caregiver change; at least 10 letters. **One open request per visit.** Sending is one press (no duplicates) and needs a connection. Family words for the office statuses: New = "With the office", Waiting for family = "Waiting for your reply", Approved, Declined = "Not possible", Answered. Replying to a "Waiting for your reply" request sends it back to the office. Closed requests can't be replied to. Visits less than a day away also say "please phone".
- **Care plan**: only the version in use (approved by the Care Supervisor): what care includes, goals, hours a week, visits, next review. Drafts and internal instructions are hidden.
- **Documents**: only those the office shared (service agreement, care plan copy, welcome guide, privacy notice).
- **Updates**: news the office approved for the family.
- **Alerts and emails** never include care details — "sign in to see it". Email choices in My account.
- **No internet**: nothing is sent; the person is told. "Try it: no internet" switch in My account for the demo.
- Nothing is ever deleted. Every change is recorded.

## Structure
```
src/
  styles.css               design tokens + all component styles (phone layout and family bits at the bottom)
  data/seed.ts             demo data: people with access, Margaret's visits (21 days back, 14 ahead; today follows the clock), care plans, requests, shared documents, updates
  data/family.ts           visit state in family words, request status words, short caregiver name, possessive names
  data/store.tsx           app state (saved in sessionStorage), who is signed in, access check, toasts, Reset demo data
  components/ui.tsx        Button, Field, Input, Select, Chip, Modal, Tabs, Toggle, AlertBanner, EmptyState, ...
  components/Shell.tsx     sidebar + bottom bar on phones + header (alerts, profile menu)
  components/FamilyBits.tsx  useOnline, back link + DetailHead, VisitRow
  pages/                   Home, Visits (+ VisitDetail), Requests (+ NewRequest, RequestDetail), Info (CarePlan, Documents, Updates), Account, Auth (Login, Forgot, Invite)
```

## Demo data
Margaret Hale has a 2-hour morning visit every day with Grace Mensah. Susan's requests: change Friday's time (with the office), cancel a visit next week (the office asked her a question — waiting for her reply), keep Grace on weekdays (approved), Sunday evening visits (not possible). One past visit had "Prepare a meal" not done. Visits from the last 5 days are being checked by the office. Jim Fields is invited for his mother Dorothy Fields, whose care is paused while she is in hospital. Same people and requests as the Care Coordinator portal. Every change is saved in **sessionStorage**. **Reset demo data** is in the profile menu and in My account.

## Demo sign-in
- **Susan Hale** (has access): any email and any password → **Sign in** → code **246810** → **Verify and sign in**. Opens **Home**.
- **Jim Fields** (new): on the sign-in screen press **Open my invite** → Set up my account → password → code **246810** → **See Dorothy's care**. After that, sign in with `jim.fields@example.com`.
- **Tom Hale** (contact only): sign in with `tom.hale@example.com` → "You don't have access yet".

## Screens (full screens, never side panels)
- **Home** (`/`) — greeting, banner when the office is waiting for a reply or care is paused, next visit (caregiver, See visit, Ask for a change), next 7 days, your requests, latest from the office, care plan / documents / updates links, contact us (coordinator, office hours, out of hours, 911).
- **Visits** (`/visits`, `/visits/:id`) — Coming up / Past, grouped by week; visit screen with summary (approved only), being checked, caregiver, visit details, requests about this visit, Ask for a change.
- **Requests** (`/requests`, `/requests/new`, `/requests/:id`) — Open / Done; new request form with live summary and "How requests work"; request screen with progress, what you asked, messages with reply box, outcome.
- **Care plan** (`/care-plan`), **Documents** (`/documents`), **Updates** (`/updates`).
- **My account** (`/account`) — your details (change by phoning the office), your access (what you can and can't see), emails, password, signed-in devices, no-internet demo switch, Reset demo data.

## Waiting for the client
- Should families see invoices for care they pay for? (Now: not shown — the BRD lists only visits, approved updates, documents and requests.)
- Can one person be linked to more than one client? (Now: one client per person.)
- What exactly may a visit summary show? (Now: arrived/left times and care plan tasks done or not done.)

## Other roles
- **Care Coordinator** — `sadaqat786921/Corliva-care-cordinator-portal` (answers family requests, invites family, removes access).
- **Care Supervisor** — `sadaqat786921/Corliva-care-supervisor-portal` (approves visits and care plans before families see them).
- **Agency Admin**, **HR Officer**, **Director of Nursing**, **Caregiver**, **Finance Officer** — their own portals.
- **Super Admin (Platform Admin)** — own portal: `sadaqat786921/corliva-super-admin-portal` (CORLIVA's own team: adds agencies and their first Agency Admin, plans and subscriptions, features per agency, roles and permissions, connections, sign-in security, backups and platform audit history; support access to an agency is view only and the Agency Admin is told).

## Run
```
npm install
npm run dev     # preview
npm run build   # must finish with no errors
```
