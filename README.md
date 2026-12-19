# Butterfly Garden

Elegant, procedurally rendered butterflies for the web.

> Let your website come alive.

## Installation

```bash
npm install butterfly-garden
```

## Quick start

```js
import { createButterflies } from "butterfly-garden";

const garden = createButterflies();
```

Butterfly Garden is a framework-independent Canvas 2D library. It creates no DOM elements per butterfly, uses independent flight physics and gentle state transitions, and can rest butterflies on real website elements.

The default garden has 20 butterflies, all at the same 54px size, in a restrained palette of deep blue, forest green and burgundy.

## Features

- 12 individually shaped procedural butterfly variants
- Natural flight, gliding, perching, takeoff and scatter behaviour
- Five appearance styles and curated colour themes
- High-DPI canvas rendering with responsive sizing
- Click/tap scattering with no cursor-following behaviour
- Reduced-motion support and automatic tab pausing
- Strict TypeScript API with ESM and CommonJS builds

## Documentation

Run the interactive documentation and playground locally:

```bash
npm install
npm run dev
```

Build the package and website:

```bash
npm run build
```

Run tests:

```bash
npm run test
```

## Framework example

```tsx
import { useEffect, useRef } from "react";
import { createButterflies } from "butterfly-garden";

export function Garden() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const garden = createButterflies({
      container: ref.current,
      count: 20,
      theme: "garden"
    });
    return () => garden.destroy();
  }, []);

  return <div ref={ref} />;
}
```

## Lifecycle methods

`start()`, `pause()`, `resume()`, `stop()` and `destroy()` control the garden. `stop()` clears the canvas and leaves the instance available for `start()`; `destroy()` removes observers and canvas DOM elements and cannot be reused. `pause()` freezes the current animation frame and `resume()` continues it.

```js
garden.setTheme("royal");
garden.setStyle("fantasy");
garden.setCount(20);
garden.scatterAt(400, 300, 180);
garden.updateConfig({ count: 15, theme: "midnight" });
```

## Publishing

The package builds its distributable files automatically during `npm pack` and
`npm publish`. Before publishing, verify the npm account and check the package
name is still available:

```bash
npm install
npm whoami
npm run test
npm pack --workspace=butterfly-garden --dry-run
npm publish --workspace=butterfly-garden --access public
```

The dry run should include the package README, MIT license, ESM and CommonJS
entry points, and TypeScript declarations. Do not publish until the package
name and npm account are confirmed.

## Author

Designed and developed by [Vidhi Bhutia](https://www.vidhibhutia.xyz/).

## License

MIT