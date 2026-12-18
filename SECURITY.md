# Security policy

## Supported versions

Only the latest version published to npm as `sbuilder-mcp` receives fixes. Releases ship
from `main` continuously, so upgrading (`npx -y sbuilder-mcp@latest`) is the fix path.

| Version | Supported |
| --- | --- |
| latest | yes |
| older | no |

## Reporting a vulnerability

Please report it privately — do **not** open a public issue:

- GitHub: **Security → Report a vulnerability** on
  <https://github.com/vuluu2k/sbuilder-mcp/security/advisories/new>

Include the version, the tool and arguments involved, and what an attacker gains. If the
report concerns the Store Builder platform itself rather than this MCP server, say so — it is
forwarded to the platform team.

## What to expect

The report is acknowledged, triaged, and — when confirmed — fixed in a new npm release with a
GitHub security advisory crediting the reporter (unless you ask not to be named).

## Scope notes

- Credentials (`SB_TOKEN`, `SB_PASSWORD`, …) are read from the environment only and are never
  written to a file, a log, or a tool result. A path that leaks one is in scope.
- Every npm release from CI is published with an npm build-provenance attestation; a version
  without one did not come from this repository's workflow.
