# NiiVue 1.0 and nvreact: the API we rely on

Pinned versions: `@niivue/niivue@1.0.0-rc.304` and `@niivue/nvreact@1.0.0-rc.305`. nvreact's peer dependency requires that exact niivue release candidate. Source: https://niivue.com/docs/. Check there before using anything not listed here.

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
