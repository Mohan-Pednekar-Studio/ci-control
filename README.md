# Studio CI orchestrator

Dedicated public runtime authority for serial macOS admission. Reusable CI
tooling remains independent in ci-toolkit; product code and signing material
remain in the game repositories.

This initial revision only offers a deliberately invoked read-only keyless
installation proof. It cannot admit a build, initialize a state branch or
publish software. The production conductor is a separate reviewed revision.

The private Studio GitHub App is restricted to TENS, Puzzall and PanchaTarka.
The exact main-branch workflow uses workload federation to mint a short-lived
installation token. No personal access token or private key is required. PR
validation uses standard hosted Linux runners without any App credentials.

Before activating production, the old controller must naturally drain its
existing grant, durably finalize history, stop writing, and copy the exact
public queue-state bytes; verify all caller pins and state identity. Never
bootstrap an empty state or run concurrent controllers. No private data,
credentials, signing material, or binary artifacts belong in this repository.
