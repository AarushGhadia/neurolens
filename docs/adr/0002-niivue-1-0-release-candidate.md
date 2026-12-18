---
status: accepted
---

# NiiVue 1.0 release candidate, pinned to an exact version, with @niivue/nvreact

As of December 2026, NiiVue is midway through a rewrite. 0.69 is the npm `latest`, but niivue.com/docs documents only the 1.0 API, which is incompatible with it. The old repository is archived on 2027-01-15. NeuroLens uses the 1.0 release candidate with the official React wrapper `@niivue/nvreact`, which requires React 19. We chose it because it matches the current documentation, and because the wrapper handles canvas lifecycle, multi-viewer scenes and WebGL teardown, which 0.x leaves incomplete. A new release candidate is published on every upstream push, so both packages are pinned to an exact tested version in `package.json` (never `@next` or a caret range), and they are upgraded only on purpose.

## Considered Options

- **0.69 stable:** frozen and older. Its documentation has been replaced by the 1.0 docs, its `cleanup()` is incomplete, and it has no maintained React wrapper. This is the fallback if the pinned release candidate breaks a required feature.

## Addendum (2026-12-18, during Task 9)

We use NiiVue directly, through `@niivue/niivue/webgl2` and a small React wrapper (`src/components/MriViewer.tsx`), and not through `@niivue/nvreact`. The reason is that nvreact's `NvViewer` doesn't expose its NiiVue instance, and the app needs that instance for three things:
- keyboard and slider slice stepping (`moveCrosshairInVox`, `setCrosshairPos`)
- reading the crosshair position
- linking the two Quality Lab viewers (`broadcastTo`)

The WebGL2-only entry also skips the WebGPU code. NiiVue itself stays pinned exactly at `1.0.0-rc.304`.
