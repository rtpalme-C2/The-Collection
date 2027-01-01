# The Collection

Personal collection, wishlist, sales and trade app hosted through GitHub Pages.

- Entry point: [the-collection.html](https://rtpalme-c2.github.io/The-Collection/the-collection.html).
- This public repository contains app code and tests. Live inventory and management documentation belong in the separate private data repository.
- Cloudinary remains the managed image library. Do not commit inventory details, browser tokens, or credentials here.

## Validation

With Node.js installed, run:

```sh
node tests/sync.cjs
node tests/trades.cjs
```

## Sync safety

Inventory and its GitHub revision are read together. Saves use that revision; a newer remote change blocks a stale save and keeps local edits. Unsaved local changes retain their baseline across reloads. Invalid remote data and unsupported newer versions are read-only. Valid empty inventories remain empty.

If a conflict appears, download a backup of local edits before resetting or reloading data. Reconcile those edits against the current remote inventory. The app does not merge conflicts automatically.


## Physical inventory
Open the Inventory tab to start a dated count, pause/resume, or review finished sessions.
Locations are numbered top to bottom facing the cabinets: L1–L5, C1–C3,
R1–R5, LS1–LS2 (left wall), RS1–RS2 (right wall). Multiple bags can share a location.
Elsewhere requires a description.

Verify here records a physical check, date, and location. Save location only moves
a bag without changing verification history. Not found is a session result, not
a sale or removal. Finish inventory retains unchecked and missing bags in history.
Owned and listed items are included; wishlist, sold, returned, and traded items are excluded.
Use Bag not in app for discoveries; matching records are shown and duplicate entries
require explicit confirmation that it is a separate bag. Purchase details can be completed later.

Data envelope version 2 adds inventory.sessions alongside items. Session rosters and
check snapshots retain historical identity, dates, locations, and notes. Current location
and lastInventoried live on each item. Historical item references prevent deletion.
Unknown top-level metadata is retained. Existing SHA conflict protection applies to the
entire envelope. Version 1 clients treat version 2 as read-only; refresh before editing.
Back up the private inventory before upgrading it.

Validation: node tests/sync.cjs; node tests/trades.cjs; node tests/inventory.cjs.


## Shared app standard
The approved family reference is [App family standard 2.0](https://github.com/rtpalme-C2/Stylographic/blob/main/APP_FAMILY_STANDARD.md).
For maintenance, read DESIGN_SYSTEM.md, APP_MANAGEMENT.md and applicable app-specific guidance in the private rtpalme-C2/life-stuff-data repository through the connected GitHub account.

Use sentence case, the app's muted palette, responsive controls/cards, separate Filters and Sort, clear total/result scope, and compact sync/More controls where appropriate. Preserve specialized workflows and image standards. Treat the standard as a target until this app's implementation and regression/device checks establish conformance.

This documentation update does not change app code, data, schemas or existing sync behavior. Never claim automatic merging, backup-file restore or completed device QA merely because the guide describes them.
