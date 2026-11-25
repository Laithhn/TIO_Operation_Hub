# Known issues and open decisions

1. **Blocked on owner decisions D-M1 to D-M5** ([MIGRATION_PLAN.md](MIGRATION_PLAN.md) section 3). Implementation of M1+ has not started.
2. The framework supports only Keycloak OIDC; keeping hub cookie auth uses the `staticSession` seam, which the framework documents as not intended for applications.
3. The framework's canonical repository (`one-web-framework`) is not reachable; VITIP.ONE carries a temporary vendored copy, which is what this migration pins.
4. Scope: ~80 routes and ~1.7 MB of page code are rebuilt; expect several weeks of incremental work.
5. pnpm is not installed on this machine; M1 needs it (corepack or npm install of pnpm 11).
6. The machine's git config has TLS certificate verification disabled (seen when cloning VITIP.ONE). Not changed; worth reviewing.
7. Pre-existing: entry chunk 903 kB over the 902 kB budget.
