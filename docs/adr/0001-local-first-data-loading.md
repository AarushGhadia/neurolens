---
status: accepted
---

# Local-first data loading; hosted scans only with BrainWeb permission

BrainWeb publishes no license or redistribution terms. It asks only for citations and gives a maintainer contact address. Permission to host scans or derived images may not arrive before the 2026-12-31 deadline. Because of that, NeuroLens's primary path loads **Scans** and **Tissue Maps** from the visitor's own BrainWeb download in the browser, with nothing uploaded. The public site ships only code, explanations, citations and aggregate metrics. Hosted assets are a configuration switch, turned on only after written permission from the maintainers. Until then, `.gitignore` excludes all scan and tissue-map files, because a single push of them to a public repository would itself be redistribution.

## Considered Options

- **Hosted-first, local mode as fallback** (the SRS's original framing). Rejected because the deadline would then depend on an email reply.

## Consequences

- The viewer's default state is "no data loaded". Every page must be useful, or at least explanatory, before a file is chosen.
- The manifest describes what *can* be loaded, not what *is* loaded. The UI checks which manifest entries the user has actually supplied.
- Whether derived figures and screenshots can be published on the site or in the write-up is part of the same permission request. Until that is answered, treat them like the scans.
