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
