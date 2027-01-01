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
node tests/inventory.cjs
```

## Sync safety

Inventory and its GitHub revision are read together. Saves use that revision; a newer remote change blocks a stale save and keeps local edits. Unsaved local changes retain their baseline across reloads. Invalid remote data and unsupported newer versions are read-only. Valid empty inventories remain empty.

The app checks GitHub on opening, focus, visibility changes, reconnect, and once a minute while visible. Use **Sync now** to check manually. Open item and discovery forms and inline inventory drafts defer refresh. Inline inventory drafts survive reload in the same tab. Save them or use **Discard inventory drafts** to resume refresh.

If GitHub has changed since the local baseline, download a backup of local edits and reconcile them against the current inventory. The app requires manual conflict resolution. If another tab changes the shared cache, export any pending edits in this tab before reloading it.

**Back up & reload** downloads the current JSON, asks you to confirm that you saved it, and replaces this browser’s inventory only after a successful GitHub read. **Restore a backup file** requires a fresh GitHub revision and a backup of the current inventory. It puts the validated replacement through the same revision and record-count safeguards as other edits. Keep independent copies of important exports. JSON backups contain image URLs, which reference the original Cloudinary assets.


## Categories

Use the item's design and intended carrying method to choose its category. Use body dimensions as a cross-check and the separate Size field for scale. Reserve Carryall for carryall designs. A bag found during physical inventory can be categorized later from its details form.

## Summary and Trades

Summary opens first and totals the full inventory. Current ownership includes listed bags and excludes sold, returned and traded-away bags. Amounts show how many prices are unknown. Sales proceeds and profit use sold records, with all-time and current-year views.

Open **Trades** to start from an owned or listed bag. Create the incoming bag there or select an existing Wishlist entry. Save a pending trade to reserve the incoming Wishlist item where applicable. Completing the trade moves the outgoing bag to trade history and adds the incoming bag to Collection with the carried purchase cost. Cancelling releases any reservation and preserves the transaction. A direct incoming bag stays attached to the transaction until completion.

Existing trade links remain on the outgoing record. A cancelled transaction is retained in `cancelledTrades` if a later transaction uses the same outgoing bag. The inventory envelope remains version 2.

## Card photo framing

An optional `cardImageFrame` on an item defines how the first photo is shown on its card. It applies only while its `source` matches the first photo URL. Use the bag body and size tier to set scale, allow room for handles and straps, and use a neutral gray card background. The image viewer and PDF keep using the original photos.

## Retail value

Retail Value is an optional reference amount with its own currency. It is separate from purchase cost, listing price, and sale proceeds. Recorded retail amounts and their currencies are displayed on individual item cards.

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

Use Title Case, the app's muted palette, responsive controls/cards, separate Filters and Sort, clear total/result scope, and compact sync/More controls where appropriate. Preserve specialized workflows and image standards. Treat the standard as a target until this app's implementation and regression/device checks establish conformance.

The regression tests use synthetic data and simulated GitHub responses. A separate fixture on the private recovery QA branch verified that GitHub rejects a stale backup restore and accepts a restore with the current revision. Physical-device verification is a separate release check.
