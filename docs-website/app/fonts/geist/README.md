# Self-hosted Geist and Geist Mono subsets

Variable WOFF2 subsets for `Geist` (sans) and `Geist Mono` (mono), loaded via `next/font/local` from `app/fonts.ts`.

The subsets preserve Google Fonts' `unicode-range` splits so pages preload only the `latin` subset (`geist-latin.woff2` and `geist-mono-latin.woff2`) and load extended ranges (such as `latin-ext` and `symbols2` box-drawing glyphs) on demand without contacting Google Fonts during development or builds.

## License

Both Geist and Geist Mono are licensed under the SIL Open Font License 1.1; see [OFL.txt](./OFL.txt).

## Sources

Downloaded from the Google Fonts CSS2 endpoints for `Geist` (v5) and `Geist Mono` (v6), `wght@100..900`:

- `geist-cyrillic-ext.woff2` (`U+0460-052F, ...`)
- `geist-cyrillic.woff2` (`U+0301, U+0400-045F, ...`)
- `geist-vietnamese.woff2` (`U+0102-0103, ...`)
- `geist-latin-ext.woff2` (`U+0100-02BA, ...`)
- `geist-latin.woff2` (`U+0000-00FF, ...`, preloaded)
- `geist-mono-cyrillic-ext.woff2` (`U+0460-052F, ...`)
- `geist-mono-cyrillic.woff2` (`U+0301, U+0400-045F, ...`)
- `geist-mono-symbols2.woff2` (`U+2000-2001, ..., U+2500-259F`)
- `geist-mono-vietnamese.woff2` (`U+0102-0103, ...`)
- `geist-mono-latin-ext.woff2` (`U+0100-02BA, ...`)
- `geist-mono-latin.woff2` (`U+0000-00FF, ...`, preloaded)
