# Test report

## Baseline (24 Nov 2026, `main` at `a016b7a`, before any migration change)

| Check | Command | Result |
|---|---|---|
| Typecheck | `tsc -b --noEmit` | Pass |
| Unit tests | `vitest run` | Pass, 24 files, 296 tests |
| Production build | `vite build` (to a scratch folder, not `wwwroot`) | Pass. Warning: entry chunk 903.17 kB > 902 kB budget (pre-existing) |
| .NET tests | full SQL suite | **Not run** (no backend change yet; needs the isolated SQL instance) |
| Playwright | `tests/e2e` | **Not run** (no UI change yet) |
| VITIP.ONE build | `pnpm verify` in the reference clone | **Not run** (pnpm not installed; reference only) |

Pre-existing issues: the entry chunk budget warning above. No failures.
