# Studio CI orchestrator

Dedicated public runtime authority for serial macOS admission. Reusable CI
tooling remains independent in ci-toolkit; product code and signing material
remain in the game repositories.

A read-only keyless installation proof is deliberately invoked with `auth_probe`.
The conductor checks out the immutable, reviewed authority implementation and is
strictly inactive unless `MAC_QUEUE_ENABLED` is explicitly true. The state branch
is initialized only from the exact drained predecessor, never by the conductor.

The private Studio GitHub App is restricted to TENS, Puzzall and PanchaTarka.
The exact main-branch workflow uses workload federation to mint a short-lived
installation token. No personal access token or private key is required. PR
validation uses standard hosted Linux runners without any App credentials.

Before activating production, the old controller must naturally drain its
existing grant, durably finalize history, stop writing, and copy the exact
public queue-state bytes; verify all caller pins and state identity. Never
bootstrap an empty state or run concurrent controllers. No private data,
credentials, signing material, or binary artifacts belong in this repository.
