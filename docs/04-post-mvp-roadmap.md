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
5. **Rich descriptions.** This branch demonstrates how Tiptap 3 fits into the card editing flow. Its focused extension set covers everyday card descriptions. The main app uses an inline plain-text field. [Editor tradeoffs](https://github.com/iugorsette/realtime-sprint-board/blob/main/docs/04-post-mvp-roadmap.md#description-editor-tradeoffs)

### Tiptap demo scope

- **Document structure.** `Document`, `Paragraph`, `Text`, `Heading` for H2 and H3, and `HardBreak` for line breaks.
- **Inline formatting.** `Bold`, `Italic`, and `Link` for HTTP and HTTPS URLs.
- **Lists.** `BulletList`, `OrderedList`, `ListItem`, and `ListKeymap` for keyboard behavior. `TaskList` and `TaskItem` for checklists.
- **Editing behavior.** `UndoRedo` for the local draft and `Placeholder` for an empty description.

Load Tiptap only when someone edits a description. Render saved descriptions without loading the editor. Keep existing plain-text descriptions readable and preserve their line breaks when opening them in the editor. Validate the structured document on the server, derive plain text for search and previews, and preserve the existing conflict review flow for text, formatting, and checklist changes.
