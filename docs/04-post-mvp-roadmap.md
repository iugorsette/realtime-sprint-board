# Post-MVP roadmap

## Delivered MVP

The delivered MVP is recorded at commit `3c12653` on the `MVP` branch. It includes the single-board Kanban demo, card creation and editing, accessible drag and drop, search and filters, browser preferences, live synchronization, concurrent edit review, and offline creation and text editing.

## Delivery workflow

Work on one feature at a time, with one branch and pull request per feature. Review the changes and pass CI before merging. Keep this roadmap current and update the business rules and architecture whenever a feature changes the contract. Update the testing strategy when a new regression check is needed.

## Feature sequence

1. **Card sharing.** Delivered in [PR #1](https://github.com/iugorsette/realtime-sprint-board/pull/1). Open saved cards by URL, retain selection on reload, and copy the link from the card dialog.
2. **List view.** Delivered in [PR #2](https://github.com/iugorsette/realtime-sprint-board/pull/2). Group cards by status and reuse board filters, search, and card links. The card priority bar followed in [PR #3](https://github.com/iugorsette/realtime-sprint-board/pull/3).
3. **Accounts and private boards** (`feat/accounts-private-boards`). Sign in with a one-time email code, edit a profile and upload an avatar, create private boards, and manage roles and invitations. This delivery enforces the five-owned and ten-joined limits and requires an online session for private boards.
4. **Column management** (`feat/board-columns`). Board owners can add columns, rename them, choose from eight colors and delete empty columns from Board or List. Changes reach collaborators in real time.
5. **Description editor experiment.** The main app keeps its inline plain-text editor. The rich-text demo lives on the [`feat/rich-card-descriptions` branch](https://github.com/iugorsette/realtime-sprint-board/tree/feat/rich-card-descriptions).

### Description editor tradeoffs

| Option | Extra transfer when editing | Tradeoff |
| --- | ---: | --- |
| Plain text on main | 0 KiB | Uses the existing inline field and save-on-blur behavior. |
| Tiptap demo | 124 KiB | Loads on first edit. The demo implements its own toolbar, rendering, and versioned saves. |
| BlockNote with Ariakit | 319 KiB | Provides a ready-made block editor and UI. |
| BlockNote with Mantine | 345 KiB | Provides a ready-made block editor and UI, including Mantine styles. |

The figures are production Vite build sizes in KiB after gzip. The Tiptap demo's initial app assets grew by about 5 KiB. The Tiptap editor chunk is outside the app shell's service worker precache. The BlockNote 0.57.0 figures come from separate prototypes with the default editor UI and styles, with React and the Inter font excluded. They include the assets required to open the editor. They exclude additional assets loaded by individual features on demand.

The plain-text field gives the demo a small editing footprint. The separate Tiptap branch demonstrates rich text, lists, and checklists while preserving search, card previews, and conflict review. Editing fluidity and save-on-blur can be improved on main independently of an editor library.
