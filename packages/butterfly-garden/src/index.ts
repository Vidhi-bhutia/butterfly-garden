import { defaultConfig, mergeConfig, speciesForTheme, validateConfig } from "./config.js";
import { SPECIES } from "./species.js";
import type {
  ButterflyConfig, ConfigUpdate, ButterflyEvent, ButterflyEventCallback,
  ButterflyStats, SpeciesName, ButterflyState, ButterflyEventPayload
} from "./types";

export { SPECIES };
export { SPECIES_NAMES, THEMES } from "./species.js";
export { defaultConfig, mergeConfig, validateConfig, speciesForTheme } from "./config.js";
export type * from "./types";

interface Butterfly {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  heading: number;
  size: number;
  depth: number;
  species: SpeciesName;
  color: string;
  wingPhase: number;
  wingSpeed: number;
  state: ButterflyState;
  stateUntil: number;
  seed: number;
  targetX: number;
  targetY: number;
  perch: Element | null;
  perchAngle: number;
}

export interface ButterflyGarden {
  start(): void;
  pause(): void;
  resume(): void;
  stop(): void;
  destroy(): void;
  add(count?: number): void;
  remove(count?: number): void;
  setCount(count: number): void;
  setTheme(theme: ButterflyConfig["theme"]): void;
  setStyle(style: ButterflyConfig["style"]): void;
  setColors(colors: string[]): void;
  setSpeed(speed: number): void;
  setSize(min: number, max: number): void;
  scatter(): void;
  scatterAt(x: number, y: number, radius?: number): void;
  enableResting(): void;
  disableResting(): void;
  updateConfig(update: ConfigUpdate): void;
  getConfig(): ButterflyConfig;
  getStats(): ButterflyStats;
  on(event: ButterflyEvent, callback: ButterflyEventCallback): void;
  off(event: ButterflyEvent, callback: ButterflyEventCallback): void;
}

function resolveContainer(input: HTMLElement | string): HTMLElement {
  if (typeof document === "undefined") throw new Error("Butterfly Garden can only be created in a browser.");
  if (typeof input !== "string") return input;
  const element = document.querySelector(input);
  if (!(element instanceof HTMLElement)) throw new Error(`Butterfly Garden: container "${input}" was not found.`);
  return element;
}

function random(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export function createButterflies(input: ConfigUpdate = {}): ButterflyGarden {
  if (typeof window === "undefined" || typeof document === "undefined")
    throw new Error("Butterfly Garden is browser-only. Use the returned API after the component mounts.");

  const initial = mergeConfig({ ...defaultConfig }, input as ConfigUpdate);
  validateConfig(initial);
  const container = resolveContainer(initial.container);
  let config: ButterflyConfig = { ...initial, container };
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.position = container === document.body ? "fixed" : "absolute";
  canvas.style.inset = "0";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.pointerEvents = "none";
  canvas.style.zIndex = String(config.zIndex);
  canvas.style.overflow = "hidden";
  if (container !== document.body) {
    const position = getComputedStyle(container).position;
    if (position === "static") container.style.position = "relative";
  }
  container.appendChild(canvas);

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Butterfly Garden: Canvas 2D is not supported by this browser.");
  const drawingContext = context;
  const butterflies: Butterfly[] = [];
  const listeners: Record<ButterflyEvent, ButterflyEventCallback[]> = { ready: [], land: [], takeoff: [], scatter: [] };
  let frame = 0;
  let running = false;
  let lastTime = 0;
  let fpsLast = performance.now();
  let fpsFrames = 0;
  let measuredFPS = 60;
  let resizeObserver: ResizeObserver | null = null;
  let seed = Math.floor(Math.random() * 1_000_000);
  const rnd = random(seed);
  let now = () => performance.now();

  function emit(event: ButterflyEvent, payload: ButterflyEventPayload = {}) {
    listeners[event].forEach((callback) => callback(payload));
  }

  function rect() {
    return container === document.body
      ? { width: window.innerWidth, height: window.innerHeight, left: 0, top: 0 }
      : container.getBoundingClientRect();
  }

  function resize() {
    const bounds = rect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, bounds.width);
    const height = Math.max(1, bounds.height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    drawingContext.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function makeButterfly(fromEdge = false): Butterfly {
    const speciesList = config.species.length ? config.species : speciesForTheme(config.theme);
    const species = speciesList[Math.floor(rnd() * speciesList.length)];
    const definition = SPECIES[species];
    const bounds = rect();
    const depth = rnd();
    const size = config.size.min + rnd() * (config.size.max - config.size.min);
    let x = rnd() * bounds.width;
    let y = rnd() * bounds.height;
    if (fromEdge) {
      const side = Math.floor(rnd() * 4);
      if (side === 0) x = -size;
      if (side === 1) x = bounds.width + size;
      if (side === 2) y = -size;
      if (side === 3) y = bounds.height + size;
    }
    const angle = rnd() * Math.PI * 2;
    return {
      id: seed++,
      x, y,
      vx: Math.cos(angle) * 12,
      vy: Math.sin(angle) * 12,
      heading: angle,
      size: size * (0.75 + depth * 0.5),
      depth,
      species,
      color: config.colors.length ? config.colors[Math.floor(rnd() * config.colors.length)] : definition.primary,
      wingPhase: rnd() * Math.PI * 2,
      wingSpeed: 5.5 + rnd() * 2.5,
      state: "ENTERING",
      stateUntil: now() + 2500 + rnd() * 3000,
      seed: rnd() * 1000,
      targetX: x,
      targetY: y,
      perch: null,
      perchAngle: 0
    };
  }

  function setCount(count: number) {
    while (butterflies.length < count) butterflies.push(makeButterfly(true));
    while (butterflies.length > count) butterflies.pop();
  }

  function choosePerch(): Element | null {
    if (!config.resting.enabled) return null;
    const elements = Array.from(document.querySelectorAll(config.resting.elements.join(",")))
      .filter((element): element is HTMLElement => {
        if (element.closest("[data-butterfly-ignore]")) return false;
        const rect = element.getBoundingClientRect();
        if (rect.width < 24 || rect.height < 12) return false;
        if (rect.bottom < 0 || rect.top > window.innerHeight) return false;
        if (rect.left < 0 || rect.right > window.innerWidth) return false;
        const sample = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
        return sample === element || element.contains(sample);
      });
    if (!elements.length) return null;
    return elements[Math.floor(rnd() * elements.length)];
  }

  function perchPoint(b: Butterfly) {
    if (!b.perch) return null;
    const rect = b.perch.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const corner = Math.floor(rnd() * 4);
    let x = corner === 0 ? rect.left : corner === 1 ? rect.right : rect.left + rect.width * (0.25 + rnd() * 0.5);
    let y = corner < 2 ? rect.top : rect.bottom;
    if (container !== document.body) {
      const base = container.getBoundingClientRect();
      x -= base.left;
      y -= base.top;
    }
    return { x, y };
  }

  function updateButterfly(b: Butterfly, dt: number, t: number) {
    const bounds = rect();
    b.wingPhase += dt * b.wingSpeed * (b.state === "RESTING" ? 0.28 : b.state === "TAKING_OFF" ? 1.5 : 1);
    const noiseX = Math.sin(t * 0.00018 + b.seed) * 0.7 + Math.sin(t * 0.000043 + b.seed * 2) * 0.5;
    const noiseY = Math.cos(t * 0.00015 + b.seed * 1.7) * 0.55;

    if (b.state === "RESTING" && b.perch) {
      const point = perchPoint(b);
      if (point) {
        b.x += (point.x - b.x) * Math.min(1, dt * 5);
        b.y += (point.y - b.y) * Math.min(1, dt * 5);
      } else {
        b.state = "TAKING_OFF";
        b.stateUntil = now() + 700;
        emit("takeoff", { butterflyId: b.id });
      }
      if (t > b.stateUntil) {
        b.state = "TAKING_OFF";
        b.stateUntil = now() + 650 + rnd() * 350;
        b.perch = null;
        emit("takeoff", { butterflyId: b.id });
      }
      return;
    }

    if (b.state === "ENTERING" && t > b.stateUntil) b.state = "FLYING";
    if (b.state === "APPROACHING_PERCH" && b.perch) {
      const point = perchPoint(b);
      if (point) {
        b.targetX = point.x;
        b.targetY = point.y;
        if (Math.hypot(point.x - b.x, point.y - b.y) < 12) {
          b.state = "LANDING";
          b.stateUntil = now() + 900;
          emit("land", { butterflyId: b.id });
        }
      }
    }
    if (b.state === "LANDING" && t > b.stateUntil) {
      b.state = "RESTING";
      b.stateUntil = now() + config.resting.duration[0] + rnd() * (config.resting.duration[1] - config.resting.duration[0]);
    }
    if (b.state === "TAKING_OFF" && t > b.stateUntil) b.state = "FLYING";
    if (b.state === "SCATTERING" && t > b.stateUntil) b.state = "FLYING";

    if (b.state === "FLYING" || b.state === "GLIDING" || b.state === "ENTERING" || b.state === "TAKING_OFF" || b.state === "SCATTERING" || b.state === "APPROACHING_PERCH") {
      if (b.state === "FLYING" && rnd() < dt * 0.018) {
        b.targetX = rnd() * bounds.width;
        b.targetY = rnd() * bounds.height;
        if (rnd() < 0.24 && config.resting.enabled) b.state = "GLIDING";
      }
      if (b.state === "GLIDING" && rnd() < dt * 0.7) b.state = "FLYING";

      if (b.state === "FLYING" && rnd() < dt * 0.003 && config.resting.enabled) {
        const perch = choosePerch();
        if (perch) {
          b.perch = perch;
          b.state = "APPROACHING_PERCH";
          b.stateUntil = now() + 4000;
        }
      }

      const desiredX = b.targetX - b.x;
      const desiredY = b.targetY - b.y;
      const distance = Math.hypot(desiredX, desiredY);
      if (distance < 20) {
        b.targetX = rnd() * bounds.width;
        b.targetY = rnd() * bounds.height;
      }
      const speed = (b.state === "SCATTERING" ? 95 : b.state === "APPROACHING_PERCH" ? 24 : 18) * config.movement.speed * (0.72 + b.depth * 0.28);
      const targetAngle = Math.atan2(desiredY + noiseY * 24, desiredX + noiseX * 24);
      let angleDifference = Math.atan2(Math.sin(targetAngle - b.heading), Math.cos(targetAngle - b.heading));
      angleDifference = Math.max(-dt * 1.2, Math.min(dt * 1.2, angleDifference));
      b.heading += angleDifference;
      b.heading += noiseX * dt * 0.08;
      b.vx += (Math.cos(b.heading) * speed - b.vx) * Math.min(1, dt * (b.state === "SCATTERING" ? 4 : 1.25));
      b.vy += (Math.sin(b.heading) * speed - b.vy) * Math.min(1, dt * (b.state === "SCATTERING" ? 4 : 1.25));
      b.vy += Math.sin(t * 0.0018 + b.seed) * dt * 2;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      const margin = b.size;
      if (b.x < margin) b.vx += (margin - b.x) * dt * 3;
      if (b.x > bounds.width - margin) b.vx -= (b.x - (bounds.width - margin)) * dt * 3;
      if (b.y < margin) b.vy += (margin - b.y) * dt * 3;
      if (b.y > bounds.height - margin) b.vy -= (b.y - (bounds.height - margin)) * dt * 3;
    }
  }

  function wingPath(ctx: CanvasRenderingContext2D, side: number, fore: boolean, shape: number) {
    ctx.beginPath();
    if (fore) {
      ctx.moveTo(side * 2, -2);
      ctx.bezierCurveTo(side * (10 + shape), -30 - shape * 1.5, side * 28, -38, side * 34, -18);
      ctx.bezierCurveTo(side * 39, -5, side * 31, 12, side * 12, 12);
      ctx.bezierCurveTo(side * 7, 8, side * 4, 3, side * 2, -2);
    } else {
      ctx.moveTo(side * 3, 8);
      ctx.bezierCurveTo(side * 13, 8, side * 27, 18, side * 25 + shape * 0.2, 34);
      ctx.bezierCurveTo(side * 22, 45, side * 10, 43, side * 3, 31);
      ctx.bezierCurveTo(side * 1, 23, side * 2, 16, side * 3, 8);
    }
    ctx.closePath();
  }

  function renderButterfly(b: Butterfly, t: number) {
    const species = SPECIES[b.species];
    const scale = b.size / 60;
    const flap = Math.cos(b.wingPhase) * (b.state === "RESTING" ? 0.16 : b.state === "GLIDING" ? 0.28 : 0.72);
    drawingContext.save();
    drawingContext.translate(b.x, b.y);
    drawingContext.rotate(b.heading + Math.PI / 2);
    drawingContext.scale(scale, scale);

    if (config.effects.wingGlow) {
      drawingContext.shadowColor = b.color;
      drawingContext.shadowBlur = config.effects.glowRadius * (0.5 + Math.abs(flap) * 0.5);
    }
    drawingContext.globalAlpha = 0.72 + b.depth * 0.28;

    for (const side of [-1, 1]) {
      drawingContext.save();
      drawingContext.scale(side, 1);
      drawingContext.rotate(flap * 0.42);

      wingPath(drawingContext, 1, true, species.shape);
      const gradient = drawingContext.createLinearGradient(0, -38, 34, 15);
      gradient.addColorStop(0, b.color);
      gradient.addColorStop(0.72, b.color);
      gradient.addColorStop(1, species.secondary);
      drawingContext.fillStyle = gradient;
      drawingContext.fill();
      drawingContext.globalAlpha *= 0.72;
      drawingContext.strokeStyle = species.secondary;
      drawingContext.lineWidth = 1.2;
      drawingContext.stroke();

      wingPath(drawingContext, 1, false, species.shape);
      drawingContext.fillStyle = species.secondary;
      drawingContext.globalAlpha = 0.55 + b.depth * 0.25;
      drawingContext.fill();
      drawingContext.strokeStyle = b.color;
      drawingContext.lineWidth = 0.9;
      drawingContext.stroke();
      drawingContext.restore();
    }

    drawingContext.shadowBlur = 0;
    drawingContext.globalAlpha = 1;
    drawingContext.lineWidth = 0.65;
    drawingContext.strokeStyle = species.secondary;
    for (const side of [-1, 1]) {
      drawingContext.beginPath();
      drawingContext.moveTo(side * 3, -2);
      drawingContext.quadraticCurveTo(side * 14, -12, side * 29, -19);
      drawingContext.moveTo(side * 4, 7);
      drawingContext.quadraticCurveTo(side * 15, 22, side * 23, 34);
      drawingContext.stroke();
    }

    drawingContext.fillStyle = "#201C19";
    drawingContext.beginPath();
    drawingContext.ellipse(0, 2, 4.2, 16, 0, 0, Math.PI * 2);
    drawingContext.fill();
    drawingContext.fillStyle = species.secondary;
    drawingContext.beginPath();
    drawingContext.ellipse(0, 1, 7, 8, 0, 0, Math.PI * 2);
    drawingContext.fill();
    drawingContext.fillStyle = "#24211F";
    drawingContext.beginPath();
    drawingContext.arc(0, -10, 5, 0, Math.PI * 2);
    drawingContext.fill();
    drawingContext.fillStyle = "#EDE8DE";
    drawingContext.globalAlpha = 0.75;
    for (let i = -10; i <= 12; i += 5) {
      drawingContext.beginPath();
      drawingContext.ellipse(0, i, 4.8, 1.2, 0, 0, Math.PI * 2);
      drawingContext.fill();
    }
    drawingContext.globalAlpha = 1;
    drawingContext.strokeStyle = "#2B2825";
    drawingContext.lineWidth = 0.8;
    for (const side of [-1, 1]) {
      drawingContext.beginPath();
      drawingContext.moveTo(side * 2, -13);
      drawingContext.bezierCurveTo(side * 8, -23 + Math.sin(t * 0.002 + b.seed) * 1.5, side * 13, -27, side * 16, -31);
      drawingContext.stroke();
    }
    drawingContext.restore();
  }

  function animationFrame(time: number) {
    if (!running) return;
    if (document.hidden && config.performance.pauseWhenHidden) {
      lastTime = time;
      frame = requestAnimationFrame(animationFrame);
      return;
    }
    const interval = 1000 / config.performance.maxFPS;
    if (time - lastTime < interval) {
      frame = requestAnimationFrame(animationFrame);
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (time - lastTime) / 1000 || 0.016));
    lastTime = time;
    const bounds = rect();
    drawingContext.clearRect(0, 0, bounds.width, bounds.height);
    fpsFrames++;
    if (time - fpsLast >= 500) {
      measuredFPS = Math.round(fpsFrames * 1000 / (time - fpsLast));
      fpsFrames = 0;
      fpsLast = time;
    }
    for (const butterfly of butterflies) updateButterfly(butterfly, dt, time);
    butterflies
      .slice()
      .sort((a, b) => a.depth - b.depth)
      .forEach((butterfly) => renderButterfly(butterfly, time));
    frame = requestAnimationFrame(animationFrame);
  }

  function clickHandler(event: MouseEvent) {
    if (!config.interaction.clickScatter) return;
    const bounds = rect();
    scatterAt(event.clientX - bounds.left, event.clientY - bounds.top, config.interaction.scatterRadius);
  }

  function scrollHandler() {
    if (!config.interaction.scrollDisturbance) return;
    for (const b of butterflies) {
      if (b.state === "RESTING") {
        b.state = "TAKING_OFF";
        b.stateUntil = now() + 700;
        b.perch = null;
        emit("takeoff", { butterflyId: b.id });
      }
    }
  }

  function visibilityHandler() {
    if (!config.performance.pauseWhenHidden) return;
    lastTime = performance.now();
  }

  function scatterAt(x: number, y: number, radius = config.interaction.scatterRadius) {
    let affected = 0;
    for (const b of butterflies) {
      const dx = b.x - x;
      const dy = b.y - y;
      const distance = Math.hypot(dx, dy);
      if (distance > radius) continue;
      affected++;
      const strength = (1 - distance / radius) * config.interaction.scatterStrength;
      const angle = distance < 1 ? rnd() * Math.PI * 2 : Math.atan2(dy, dx);
      b.vx += Math.cos(angle) * 100 * strength + (rnd() - 0.5) * 20;
      b.vy += Math.sin(angle) * 100 * strength + (rnd() - 0.5) * 20;
      b.heading = angle;
      b.state = "SCATTERING";
      b.stateUntil = now() + 800 + rnd() * 700;
      if (b.perch) {
        b.perch = null;
        emit("takeoff", { butterflyId: b.id });
      }
    }
    if (affected) emit("scatter", { x, y, radius });
  }

  resize();
  setCount(config.count);
  resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  container.addEventListener("click", clickHandler, { passive: true });
  window.addEventListener("scroll", scrollHandler, { passive: true });
  document.addEventListener("visibilitychange", visibilityHandler);

  const garden: ButterflyGarden = {
    start() {
      if (running) return;
      running = true;
      lastTime = performance.now();
      frame = requestAnimationFrame(animationFrame);
      emit("ready");
    },
    pause() { if (!running) return; running = false; cancelAnimationFrame(frame); },
    resume() { this.start(); },
    stop() { running = false; cancelAnimationFrame(frame); drawingContext.clearRect(0, 0, canvas.width, canvas.height); },
    destroy() {
      running = false;
      cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
      container.removeEventListener("click", clickHandler);
      window.removeEventListener("scroll", scrollHandler);
      document.removeEventListener("visibilitychange", visibilityHandler);
      canvas.remove();
      butterflies.length = 0;
      Object.keys(listeners).forEach((key) => listeners[key as ButterflyEvent].length = 0);
    },
    add(count = 1) { setCount(Math.min(100, butterflies.length + count)); },
    remove(count = 1) { setCount(Math.max(0, butterflies.length - count)); },
    setCount(count) {
      if (!Number.isInteger(count) || count < 0 || count > 100) throw new Error("Butterfly Garden: count must be between 0 and 100.");
      config.count = count;
      setCount(count);
    },
    setTheme(theme) {
      config.theme = theme;
      config.species = speciesForTheme(theme);
      butterflies.forEach((b, i) => {
        b.species = config.species[i % config.species.length];
        b.color = SPECIES[b.species].primary;
      });
    },
    setStyle(style) { config.style = style; },
    setColors(colors) {
      if (colors.some((color) => !/^#[0-9a-f]{3,8}$/i.test(color) && !/^(rgb|hsl)a?\(.+\)$/i.test(color)))
        throw new Error("Butterfly Garden: custom colours must be valid CSS values.");
      config.colors = colors;
      butterflies.forEach((b, i) => { b.color = colors[i % colors.length] ?? b.color; });
    },
    setSpeed(speed) {
      if (speed < 0.1 || speed > 4) throw new Error("Butterfly Garden: speed must be between 0.1 and 4.");
      config.movement.speed = speed;
    },
    setSize(min, max) {
      if (min < 8 || max > 300 || min > max) throw new Error("Butterfly Garden: size values must be between 8 and 300.");
      config.size = { min, max };
    },
    scatter() { scatterAt(rect().width / 2, rect().height / 2); },
    scatterAt,
    enableResting() { config.resting.enabled = true; },
    disableResting() {
      config.resting.enabled = false;
      butterflies.forEach((b) => { if (b.state === "RESTING" || b.state === "APPROACHING_PERCH") b.state = "TAKING_OFF"; b.perch = null; });
    },
    updateConfig(update) {
      config = mergeConfig(config, update);
      validateConfig(config);
      if (update.theme) this.setTheme(update.theme);
      if (update.style) this.setStyle(update.style);
      if (update.colors) this.setColors(update.colors);
      if (update.count !== undefined) this.setCount(update.count);
      if (update.size) this.setSize(config.size.min, config.size.max);
      if (update.movement?.speed !== undefined) this.setSpeed(config.movement.speed);
      canvas.style.zIndex = String(config.zIndex);
      resize();
    },
    getConfig() { return JSON.parse(JSON.stringify({ ...config, container: undefined })) as ButterflyConfig; },
    getStats() {
      return {
        count: butterflies.length,
        flying: butterflies.filter((b) => b.state !== "RESTING").length,
        resting: butterflies.filter((b) => b.state === "RESTING").length,
        fps: measuredFPS,
        hidden: document.hidden
      };
    },
    on(event, callback) { listeners[event].push(callback); },
    off(event, callback) { listeners[event] = listeners[event].filter((item) => item !== callback); }
  };

  const reducedMotion =
    config.performance.respectReducedMotion &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (config.autoStart && !reducedMotion) garden.start();

  return garden;
}
