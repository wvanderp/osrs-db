# Publishing Guide

This document explains how the osrs-db package is published to npm.

## Overview

Publishing is automatic. Every time "Collect Data" succeeds on `main` (each Wednesday night, and on every push to `main`) it starts the "Publish to npm" workflow, which publishes the package if its version is not on npm yet.

So a new version goes out when:

- the OSRS cache number changed, or
- you raised the code version in `package.json`

Data or code changes without either of those are **not** published until the next cache update. Raise the code version to release them right away.

## Versioning

The package uses a semantic versioning scheme: `1.X.cacheNumber`

- `1` - Major version (for breaking API changes)
- `X` - Code version (incremented manually for feature changes)
- `cacheNumber` - Automatically set from the current OSRS cache ID

### Updating the Code Version

To increment the code version (the middle number), manually update the second number in the `version` field in `package.json`. For example:

- Change `1.0.2317` to `1.1.2317` for a minor feature update
- The next publish will use the new code version with the latest cache number

## What the Workflow Does

1. Sets the version from the current cache number (`npm run update-version`)
2. Stops if that version is already on npm
3. Lints the data and builds the package
4. Publishes `build/` to npm
5. Pushes a git tag for the version (e.g., `v1.7.2807`)

Publishing a GitHub release also starts the workflow.

## Manual Publishing

You can also manually trigger the publish workflow:

1. Go to the GitHub Actions tab
2. Select the "Publish to npm" workflow
3. Click "Run workflow"
4. Confirm by clicking "Run workflow" again

## Prerequisites

The workflow logs in with [npm trusted publishing](https://docs.npmjs.com/trusted-publishers), so there is no token to store or renew. Set it up once on npmjs.com, under the `osrs-db` package → Settings → Trusted Publisher → GitHub Actions:

- Organization or user: `wvanderp`
- Repository: `osrs-db`
- Workflow filename: `publish.yaml`
- Environment: leave empty
- Allowed actions: enable `npm publish`

npm removes a new configuration if nothing is published with it within 2 days, so run the workflow right after setting it up.

## What Gets Published

Only the following files are included in the npm package:

- `README.md` - Package documentation
- `package.json` - Package metadata
- `data/*.json` - All JSON data files
- `tools/**/*.schema.json` - JSON schema files for validation
- `tools/**/*.schema.d.ts` - TypeScript type definitions

Source code, tools, and build scripts are excluded from the published package.

## Package Contents

The published package provides wildcard exports for all files in the data directory:

- `osrs-db/items.g.json` - Items data
- `osrs-db/npcs.g.json` - NPCs data
- `osrs-db/objects.g.json` - Objects data
- `osrs-db/quests.g.json` - Quests data
- `osrs-db/slotStats.g.json` - Slot statistics data
- `osrs-db/cache-number.json` - Cache version information

Any file in the `data/` directory can be imported using `osrs-db/[filename]`.

### Schemas and Types

The package also includes JSON schemas and TypeScript types:

- Schemas: `osrs-db/schemas/[ToolName]/[schema-name].schema.json`
- Types: `osrs-db/types/[ToolName]/[schema-name].schema`

Example:

```typescript
import type { Items } from 'osrs-db/types/Items/items.schema';
import itemsSchema from 'osrs-db/schemas/Items/items.schema.json';
```

## Testing Before Publishing

Before publishing, ensure TypeScript types are generated from the schemas:

```bash
npm run generate-types
```

To see what would be included in the package:

```bash
npm pack --dry-run
```

To test the version update script:

```bash
npm run update-version
```

## Troubleshooting

### Publishing Fails with an Authentication, 403 or 404 Error

- Check that the trusted publisher on npmjs.com matches the values above exactly; npm does not validate them when you save
- Check that `npm publish` is an allowed action
- Check that the configuration has not expired

### Nothing Was Published

The version is already on npm. Wait for a cache update or raise the code version.

### Version Not Updating

- Verify that `data/cache-number.json` exists and contains a valid `cacheID`
- Check that `npm run update-version` runs without errors
