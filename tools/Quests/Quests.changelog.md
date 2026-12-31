# Quests Tool Changelog

## 1.1.0

- 2026-12-31 — @claude — Fixed: the quest names used by requirements were a hand-kept list that missed 14 quests and still had 4 that RuneLite removed. They are now generated with `quests.g.json`, and the data lint checks that both match. (#9)

## 1.0.0

- Initial implementation parsing RuneLite Quest.java
- Outputs `quests.g.json` and validates against `quests.schema.json`
