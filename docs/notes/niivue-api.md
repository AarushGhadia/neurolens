# NiiVue 1.0 and nvreact: the API we rely on

Pinned: `@niivue/niivue@1.0.0-rc.304`, imported from `@niivue/niivue/webgl2`. nvreact was dropped in Task 9 (see the ADR-0002 addendum); its notes below are reference only.

## Components and hooks

- `<NvViewer volumes={[{url, colormap?, calMin?, calMax?, opacity?}]} sliceType={SLICE_TYPE.MULTIPLANAR} options={{...}} onLocationChange onImageLoaded onError style />`
  - Volumes are matched by URL. A change to `colormap`, `calMin`, `calMax` or `opacity` applies without a reload.
  - `options` takes the same settings as `new NiiVue(options)` and is compared by value.
  - `SLICE_TYPE` is exported by `@niivue/nvreact`.
- `const { scene, snapshot } = useScene()` and `<NvScene scene initialLayout="1x2" style />`
  - Layouts: `1x1`, `1x2`, `2x1`, `1x3`, `3x1`, `2x2`, `3x3`.
  - Loading and removing: `scene.loadVolumes(i, [...])`, `scene.loadVolume(i, {...})`, `scene.removeVolume(i, url)`.
  - Layout: `scene.setLayout('1x2')`.
  - Linking: `scene.setBroadcasting(true, opts?)`. The sync options are `'2d'`, `'3d'`, `clipPlane`, `crosshair`, `sliceType`, `calMin`, `calMax` and `viewport`. Passing an options object replaces the defaults. The crosshair is synced in **mm**, so different voxel grids stay on the same anatomical point.
- `useNiivue(scene, i)` returns the raw NiiVue instance, or undefined until the viewer exists.
- `useSceneEvent(scene, 'locationChange', (viewerIndex, location) => ...)`. Other events: `imageLoaded`, `error`, `volumeAdded` and `volumeRemoved`.
- `NvSceneProvider` and `useSceneContext()` share a scene between components.

## NiiVue instance settings (1.0)

- Settings are properties, not setters: `nv.sliceType = SLICE_TYPE.AXIAL`.
- `nv.setVolume(i, { calMin, calMax, opacity, colormap })` changes one volume.
- Custom colormaps: `nv.addColormap(name, { R, G, B, A?, I?, labels? })`.
- On an overlay, `calMin` acts as the threshold: values below it are transparent.
- NiiVue 1.0 **cannot read MINC**, so we serve NIfTI.

## Learned while building (Task 9)

- A custom overlay colormap needs a **transparent first stop**, or the whole volume box is tinted. Values below `calMin` map to index 0. We use `{R:[r,r,r], G:[g,g,g], B:[b,b,b], A:[0,255,255], I:[0,1,255]}`.
- `isColormapAlphaKept: true` with an alpha ramp also tints the air, so don't use it for tissue maps.
- `isSnapToVoxelCenters: true` keeps crosshair mm on whole numbers for the 1 mm grid, so `moveCrosshairInVox(0,0,1)` moves z by exactly +1.0.
- Headless Chromium needs `--use-angle=swiftshader --enable-unsafe-swiftshader` for WebGL2 (see `playwright.config.ts`).
- The `@niivue/niivue/webgl2` chunk is about 580 KB gzip. Task 17 should check what can be trimmed.
