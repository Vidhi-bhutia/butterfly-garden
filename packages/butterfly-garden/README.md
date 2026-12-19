# butterfly-garden

A framework-independent Canvas 2D library for procedural butterfly animation.

## Install

```sh
npm install butterfly-garden
```

## Quick start

```ts
import { createButterflies } from "butterfly-garden";

const garden = createButterflies({
  container: document.querySelector("#garden")!,
  count: 20
});
```

Call `createButterflies` in a browser, after the container exists. If omitted,
`container` defaults to `document.body`.
Call `garden.destroy()` when the owning component or page is removed.

## Defaults

- 20 butterflies, all 54px
- Three dark colors: deep blue, forest green, and burgundy
- The `garden` theme, with Sapphire, Emerald, and Ruby species
- Canvas rendering; no runtime dependencies

## Configuration

```ts
const garden = createButterflies({
  container: "#garden",
  count: 20,
  theme: "garden",
  size: { min: 54, max: 54 },
  movement: { speed: 1, gliding: true },
  resting: { enabled: true },
  interaction: { clickScatter: true }
});
```

The full `ButterflyConfig` and `ConfigUpdate` types are exported. Configuration
supports curated themes, individual species, custom CSS colors, movement and
depth settings, resting, click scattering, wing glow, reduced-motion handling,
and performance controls. Invalid configuration values throw descriptive
errors.

## Lifecycle and controls

```ts
garden.pause();
garden.resume();
garden.scatter();
garden.scatterAt(400, 300, 180);
garden.setCount(12);
garden.setTheme("royal");
garden.setSpeed(1.2);
garden.destroy();
```

Use `destroy()` when finished; it removes the canvas and event listeners.
`stop()` clears the canvas but leaves the instance reusable with `start()`.
`getStats()` reports the current count and animation state, and `on()` / `off()`
manage lifecycle event listeners.

## Module formats

The package provides ESM, CommonJS, and TypeScript declarations through its
`exports` map. The library uses browser APIs and does not create butterflies
during module import; create the garden only in a browser environment.

## License

MIT
