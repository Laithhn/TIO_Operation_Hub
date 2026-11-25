# Rollback plan

- All migration work is on `feature/vitip-one-framework-migration` (worktree `.local/worktrees/vitip-one`). `main` is not changed until the owner approves a merge.
- No database change is planned. If D-M2 adds `menu` to `GET /api/me`, the change is additive: older SPAs ignore it.
- Before merge: rollback = do nothing (keep deploying from `main`).
- After a merge: revert the merge commit on `main` (`git revert -m 1 <merge>`, no history rewrite) and build the previous package; or redeploy the last 2.7x package kept by the release process.
- The framework is pinned to VITIP.ONE commit `48b887e`; returning to an earlier framework version is a re-vendor at that commit.
