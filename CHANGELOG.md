# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [0.1.0] - 2026-12-04

### Added

- Standalone, spec exact versions of the ES2025 iterator helpers: `map`, `filter`, `take`, `drop`, `flatMap`, `reduce`, `toArray`, `forEach`, `some`, `every` and `find`.
- `from` (`Iterator.from`) and `concat` (`Iterator.concat`, ES2026).
- Native helpers are used when the engine ships conforming ones, detected with a one time probe per method.
- `install()` adds only the missing `Iterator` global, statics and prototype methods, with spec names, lengths and attributes.
- ESM source, a CommonJS build and hand written TypeScript declarations.
- Differential tests against the native helpers (4,400 seeded random scenarios with full property read and call logs), spec conformance tests, benchmarks and a size script.
- Landing page with a live laziness playground in English, Portuguese, Spanish and Japanese.
