# Combat Changelog

All notable changes to the Combat tool are documented in this file.

## Unreleased

### 2026-12-31 — @claude — Added: Initial implementation (#8)

- Collects equipment, monsters and spell levels from the OSRS Wiki's Bucket API
- Adds curated combat styles, prayers, boosts, spell hits, ammo rules and monster traits
- Added Zod schemas and a linter that also checks references between the files
- Monsters have `slayerExperience` and `magicResistance`; traits and prayers cover content up to December 2026
