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
  flightSpeed: number;
  bank: number;
  state: ButterflyState;
  stateUntil: number;
  seed: number;
  targetX: number;
  targetY: number;
  nextTargetAt: number;
  perch: Element | null;
  perchOffsetX: number;
  perchOffsetY: number;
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

function tintColor(color: string, amount = 0.32): string | null {
  const hex = color.replace("#", "");
  const expanded = hex.length === 3 ? hex.split("").map((part) => part + part).join("") : hex;
  if (!/^[\da-f]{6}$/i.test(expanded)) return null;
  const channels = [0, 2, 4].map((offset) => parseInt(expanded.slice(offset, offset + 2), 16));
  return `#${channels.map((channel) => Math.round(channel + (255 - channel) * amount).toString(16).padStart(2, "0")).join("")}`;
}

export function createButterflies(input: ConfigUpdate = {}): ButterflyGarden {
  if (typeof window === "undefined" || typeof document === "undefined")
    throw new Error("Butterfly Garden is browser-only. Use the returned API after the component mounts.");

  const initial = mergeConfig({ ...defaultConfig }, input);
  if (!input.species && input.theme) initial.species = speciesForTheme(input.theme);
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
    const targetX = 48 + rnd() * Math.max(1, bounds.width - 96);
    const targetY = 48 + rnd() * Math.max(1, bounds.height - 96);
    const angle = Math.atan2(targetY - y, targetX - x);
    const flightSpeed = 52 + rnd() * 36;
    return {
      id: seed++,
      x, y,
      vx: Math.cos(angle) * flightSpeed * 0.72,
      vy: Math.sin(angle) * flightSpeed * 0.72,
      heading: angle,
      size,
      depth,
      species,
      color: config.colors.length ? config.colors[Math.floor(rnd() * config.colors.length)] : definition.primary,
      wingPhase: rnd() * Math.PI * 2,
      wingSpeed: (4.5 + rnd() * 2) * Math.PI * 2,
      flightSpeed,
      bank: 0,
      state: "ENTERING",
      stateUntil: now() + 1800 + rnd() * 1200,
      seed: rnd() * 1000,
      targetX,
      targetY,
      nextTargetAt: now() + 2200 + rnd() * 1800,
      perch: null,
      perchOffsetX: 0.5,
      perchOffsetY: 0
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
    let x = rect.left + rect.width * b.perchOffsetX;
    let y = b.perchOffsetY < 0.5 ? rect.top : rect.bottom;
    if (container !== document.body) {
      const base = container.getBoundingClientRect();
      x -= base.left;
      y -= base.top;
    }
    return { x, y };
  }

  function updateButterfly(b: Butterfly, dt: number, t: number, bounds: ReturnType<typeof rect>) {
    b.wingPhase += dt * b.wingSpeed * (b.state === "RESTING" ? 0.28 : b.state === "TAKING_OFF" ? 1.5 : 1);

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

    if (b.state === "ENTERING" && (
      (b.x >= 0 && b.x <= bounds.width && b.y >= 0 && b.y <= bounds.height) ||
      t > b.stateUntil
    )) b.state = "FLYING";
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
      if ((b.state === "FLYING" || b.state === "GLIDING") &&
        (t >= b.nextTargetAt || Math.hypot(b.targetX - b.x, b.targetY - b.y) < 34)) {
        b.targetX = 42 + rnd() * Math.max(1, bounds.width - 84);
        b.targetY = 42 + rnd() * Math.max(1, bounds.height - 84);
        b.nextTargetAt = t + 2600 + rnd() * 2400;
      }
      if (b.state === "GLIDING" && t > b.stateUntil) b.state = "FLYING";
      if (b.state === "FLYING" && config.movement.gliding && rnd() < dt * 0.055) {
        b.state = "GLIDING";
        b.stateUntil = t + 700 + rnd() * 900;
      }

      if (b.state === "FLYING" && rnd() < dt * 0.012 && config.resting.enabled) {
        const perch = choosePerch();
        if (perch) {
          b.perch = perch;
          b.perchOffsetX = 0.18 + rnd() * 0.64;
          b.perchOffsetY = rnd() < 0.5 ? 0.24 : 0.76;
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
      const speed = (b.state === "SCATTERING" ? b.flightSpeed * 2.1 : b.state === "APPROACHING_PERCH" ? 34 : b.flightSpeed) *
        config.movement.speed * (0.76 + b.depth * 0.24);
      const drift = config.movement.naturalVariation ? Math.sin(t * 0.0011 + b.seed) * 0.11 : 0;
      const targetAngle = Math.atan2(desiredY, desiredX) + drift;
      let angleDifference = Math.atan2(Math.sin(targetAngle - b.heading), Math.cos(targetAngle - b.heading));
      angleDifference = Math.max(-dt * 2.1, Math.min(dt * 2.1, angleDifference));
      b.heading += angleDifference;
      b.bank += (Math.max(-0.45, Math.min(0.45, angleDifference * 5)) - b.bank) * Math.min(1, dt * 4);
      const acceleration = b.state === "SCATTERING" || b.state === "TAKING_OFF" ? 3.2 : 1.8;
      b.vx += (Math.cos(b.heading) * speed - b.vx) * Math.min(1, dt * acceleration);
      b.vy += (Math.sin(b.heading) * speed - b.vy) * Math.min(1, dt * acceleration);
      b.vy += Math.sin(t * 0.002 + b.seed) * dt * 7;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      const margin = b.size;
      if (b.x < margin) b.vx += (margin - b.x) * dt * 3;
      if (b.x > bounds.width - margin) b.vx -= (b.x - (bounds.width - margin)) * dt * 3;
      if (b.y < margin) b.vy += (margin - b.y) * dt * 3;
      if (b.y > bounds.height - margin) b.vy -= (b.y - (bounds.height - margin)) * dt * 3;
    }
  }

  function wingPath(ctx: CanvasRenderingContext2D, fore: boolean, shape: number, tail: boolean) {
    const foreLength = [57, 55, 61, 58, 56, 52, 58, 56, 60, 55, 53, 59][shape] ?? 57;
    const foreSpan = [41, 44, 37, 43, 39, 42, 38, 43, 41, 44, 37, 42][shape] ?? 41;
    const hindLength = [40, 38, 42, 40, 41, 37, 40, 38, 41, 39, 36, 40][shape] ?? 40;
    const hindSpan = [42, 45, 40, 43, 46, 42, 44, 40, 43, 46, 39, 44][shape] ?? 42;
    ctx.beginPath();
    if (fore) {
      ctx.moveTo(2, -3);
      ctx.bezierCurveTo(foreLength * 0.14, -foreSpan * 0.18, foreLength * 0.32, -foreSpan * 0.89, foreLength * 0.6, -foreSpan * 1.02);
      ctx.bezierCurveTo(foreLength * 0.8, -foreSpan * 1.11, foreLength * 1.03, -foreSpan * 0.96, foreLength * 0.98, -foreSpan * 0.75);
      ctx.bezierCurveTo(foreLength * 0.94, -foreSpan * 0.5, foreLength * 0.82, -foreSpan * 0.25, foreLength * 0.66, -foreSpan * 0.12);
      ctx.bezierCurveTo(foreLength * 0.42, foreSpan * 0.02, foreLength * 0.16, foreSpan * 0.04, 2, -3);
    } else {
      ctx.moveTo(2, 2);
      ctx.bezierCurveTo(hindLength * 0.24, hindSpan * 0.08, hindLength * 0.68, hindSpan * 0.16, hindLength * 0.91, hindSpan * 0.5);
      ctx.bezierCurveTo(hindLength * 1.08, hindSpan * 0.74, hindLength * 1.02, hindSpan * 0.96, hindLength * 0.84, hindSpan * 0.98);
      ctx.bezierCurveTo(hindLength * 0.76, hindSpan * 1.02, hindLength * 0.73, hindSpan * 0.83, hindLength * 0.64, hindSpan * 0.84);
      if (tail) {
        ctx.bezierCurveTo(hindLength * 0.54, hindSpan * 0.85, hindLength * 0.51, hindSpan * 1.1, hindLength * 0.4, hindSpan * 1.04);
      } else {
        ctx.bezierCurveTo(hindLength * 0.52, hindSpan * 0.91, hindLength * 0.47, hindSpan * 1.04, hindLength * 0.37, hindSpan * 1.01);
      }
      ctx.bezierCurveTo(hindLength * 0.26, hindSpan * 0.98, hindLength * 0.25, hindSpan * 0.8, hindLength * 0.15, hindSpan * 0.81);
      ctx.bezierCurveTo(hindLength * 0.04, hindSpan * 0.76, hindLength * 0.03, hindSpan * 0.4, 2, 2);
    }
    ctx.closePath();
  }

  function renderButterfly(b: Butterfly, t: number) {
    const species = SPECIES[b.species];
    const scale = b.size / 82;
    const accent = config.colors.length ? tintColor(b.color) ?? species.secondary : species.secondary;
    const resting = b.state === "RESTING";
    const gliding = b.state === "GLIDING";
    const flapAmount = resting ? 0.14 : gliding ? 0.34 : 1;
    const phase = b.wingPhase;
    const alpha = 0.78 + b.depth * 0.22;

    drawingContext.save();
    drawingContext.translate(b.x, b.y);
    drawingContext.rotate(b.heading + Math.PI / 2);
    drawingContext.scale(scale, scale);
    drawingContext.globalAlpha = alpha;

    const paintWing = (side: number, fore: boolean) => {
      const wingPhase = phase + (fore ? 0 : 0.34) + side * 0.035;
      const flap = (Math.sin(wingPhase) + 1) * 0.5 * flapAmount;
      const projection = 0.82 + (1 - flap) * 0.18;
      const length = fore
        ? ([57, 55, 61, 58, 56, 52, 58, 56, 60, 55, 53, 59][species.shape] ?? 57)
        : ([40, 38, 42, 40, 41, 37, 40, 38, 41, 39, 36, 40][species.shape] ?? 40);
      const span = fore
        ? ([41, 44, 37, 43, 39, 42, 38, 43, 41, 44, 37, 42][species.shape] ?? 41)
        : ([42, 45, 40, 43, 46, 42, 44, 40, 43, 46, 39, 44][species.shape] ?? 42);

      drawingContext.save();
      drawingContext.translate(0, fore ? -2 : 3);
      drawingContext.rotate(side * (b.bank * 0.22 + (fore ? -0.035 : 0.04)));
      drawingContext.scale(side * projection * (fore ? 1.14 : 0.96), fore ? 1.06 : 0.98);
      const showTail = species.tail && (config.style === "realistic" || config.style === "3d");
      wingPath(drawingContext, fore, species.shape, showTail);

      const gradient = drawingContext.createLinearGradient(4, fore ? -span : 4, length, fore ? 5 : span);
      gradient.addColorStop(0, accent);
      gradient.addColorStop(0.24, b.color);
      gradient.addColorStop(0.72, b.color);
      gradient.addColorStop(1, accent);
      drawingContext.fillStyle = gradient;
      drawingContext.fill();

      drawingContext.save();
      drawingContext.clip();
      drawingContext.globalAlpha = alpha * 0.58;
      drawingContext.strokeStyle = accent;
      drawingContext.lineWidth = 1.1;
      const veinCount = fore ? 7 : 6;
      for (let i = 0; i < veinCount; i++) {
        const ratio = (i + 1) / (veinCount + 1);
        drawingContext.beginPath();
        drawingContext.moveTo(4, fore ? -3 : 4);
        if (fore) {
          drawingContext.quadraticCurveTo(length * ratio * 0.48, -span * (0.35 + ratio * 0.35), length * (0.42 + ratio * 0.54), -span * (0.94 - ratio * 0.2));
        } else {
          drawingContext.quadraticCurveTo(length * ratio * 0.75, span * (0.42 + ratio * 0.13), length * (0.46 + ratio * 0.45), span * (0.78 + ratio * 0.2));
        }
        drawingContext.stroke();
      }

      drawingContext.globalAlpha = alpha * 0.82;
      drawingContext.fillStyle = accent;
      drawingContext.strokeStyle = accent;
      const marking = species.shape % 3;
      if (fore) {
        if (marking === 0) {
          for (const [spotX, spotY, radius] of [[length * 0.58, -span * 0.45, 2.8], [length * 0.76, -span * 0.27, 2.2]] as const) {
            drawingContext.beginPath();
            drawingContext.ellipse(spotX, spotY, radius, radius * 1.35, -0.3, 0, Math.PI * 2);
            drawingContext.fill();
          }
        } else if (marking === 1) {
          drawingContext.lineWidth = 1.25;
          for (let vein = 0; vein < 3; vein++) {
            drawingContext.beginPath();
            drawingContext.moveTo(length * (0.38 + vein * 0.08), -span * 0.12);
            drawingContext.quadraticCurveTo(length * (0.7 + vein * 0.04), -span * 0.3, length * (0.9 - vein * 0.025), -span * (0.55 + vein * 0.08));
            drawingContext.stroke();
          }
        } else {
          for (let spot = 0; spot < 3; spot++) {
            drawingContext.beginPath();
            drawingContext.arc(length * (0.48 + spot * 0.14), -span * (0.36 - spot * 0.08), 2.1, 0, Math.PI * 2);
            drawingContext.fill();
          }
        }
      } else {
        const eyeX = length * 0.72;
        const eyeY = span * 0.76;
        drawingContext.lineWidth = 1.6;
        drawingContext.beginPath();
        drawingContext.ellipse(eyeX, eyeY, 6.2, 7.4, 0.18, 0, Math.PI * 2);
        drawingContext.stroke();
        if (marking === 2) {
          drawingContext.beginPath();
          drawingContext.ellipse(eyeX, eyeY, 8.1, 9.5, 0.18, 0, Math.PI * 2);
          drawingContext.stroke();
        }
        drawingContext.fillStyle = b.color;
        drawingContext.beginPath();
        drawingContext.arc(eyeX, eyeY, 1.35, 0, Math.PI * 2);
        drawingContext.fill();
        if (marking === 1) {
          drawingContext.beginPath();
          drawingContext.arc(length * 0.48, span * 0.62, 1.6, 0, Math.PI * 2);
          drawingContext.fill();
        }
      }
      drawingContext.restore();

      drawingContext.globalAlpha = alpha;
      drawingContext.strokeStyle = "#493C33";
      drawingContext.lineWidth = 1.15;
      drawingContext.globalAlpha = alpha * 0.32;
      drawingContext.stroke();
      drawingContext.globalAlpha = alpha;
      drawingContext.lineWidth = 1.15;
      drawingContext.strokeStyle = accent;
      drawingContext.stroke();
      if (config.effects.wingGlow && config.effects.glowRadius > 0) {
        drawingContext.save();
        drawingContext.globalAlpha = config.effects.glowIntensity * (0.2 + projection * 0.25);
        drawingContext.strokeStyle = b.color;
        drawingContext.lineWidth = 0.9;
        drawingContext.shadowColor = b.color;
        drawingContext.shadowBlur = config.effects.glowRadius;
        drawingContext.stroke();
        drawingContext.restore();
      }
      drawingContext.restore();
    };

    for (const side of [-1, 1]) {
      paintWing(side, false);
      paintWing(side, true);
    }

    drawingContext.globalAlpha = alpha;
    drawingContext.shadowBlur = 0;
    drawingContext.fillStyle = "#241F1D";
    drawingContext.beginPath();
    drawingContext.moveTo(0, -1);
    drawingContext.bezierCurveTo(-2.1, 5, -2.1, 17, -1.4, 23);
    drawingContext.quadraticCurveTo(0, 28, 1.4, 23);
    drawingContext.bezierCurveTo(2.1, 17, 2.1, 5, 0, -1);
    drawingContext.fill();
    drawingContext.fillStyle = "#302725";
    drawingContext.beginPath();
    drawingContext.ellipse(0, -2, 3.5, 5.5, 0, 0, Math.PI * 2);
    drawingContext.fill();
    drawingContext.fillStyle = "#29231F";
    drawingContext.beginPath();
    drawingContext.arc(0, -11, 3, 0, Math.PI * 2);
    drawingContext.fill();
    drawingContext.fillStyle = "#E8D5B2";
    for (const side of [-1, 1]) {
      drawingContext.beginPath();
      drawingContext.arc(side * 1.8, -12, 0.55, 0, Math.PI * 2);
      drawingContext.fill();
    }

    drawingContext.strokeStyle = "#55483E";
    drawingContext.lineWidth = 0.8;
    drawingContext.globalAlpha = alpha * 0.48;
    for (let segment = 0; segment < 6; segment++) {
      const y = 2 + segment * 3.5;
      drawingContext.beginPath();
      drawingContext.moveTo(-1.6, y);
      drawingContext.quadraticCurveTo(0, y + 1.2, 1.6, y);
      drawingContext.stroke();
    }
    for (const side of [-1, 1]) {
      drawingContext.beginPath();
      drawingContext.moveTo(side * 1.3, -13);
      drawingContext.bezierCurveTo(
        side * 4, -19 + Math.sin(t * 0.004 + b.seed) * 0.5,
        side * 9, -25,
        side * 14, -27
      );
      drawingContext.stroke();
      drawingContext.fillStyle = "#D2B989";
      drawingContext.beginPath();
      drawingContext.ellipse(side * 14, -27, 0.9, 1.7, side * -0.3, 0, Math.PI * 2);
      drawingContext.fill();
    }
    drawingContext.strokeStyle = "#493C33";
    drawingContext.lineWidth = 0.8;
    drawingContext.globalAlpha = alpha * 0.7;
    for (const side of [-1, 1]) {
      for (let leg = 0; leg < 3; leg++) {
        const y = -1 + leg * 3.6;
        drawingContext.beginPath();
        drawingContext.moveTo(side * 1.8, y);
        drawingContext.quadraticCurveTo(side * 3.6, y + 2.2, side * (5 + leg), y + 4.6);
        drawingContext.stroke();
      }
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
    for (const butterfly of butterflies) updateButterfly(butterfly, dt, time, bounds);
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
    const bounds = rect();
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
      const escapeDistance = radius + 100;
      b.targetX = Math.max(24, Math.min(bounds.width - 24, b.x + Math.cos(angle) * escapeDistance));
      b.targetY = Math.max(24, Math.min(bounds.height - 24, b.y + Math.sin(angle) * escapeDistance));
      b.nextTargetAt = now() + 1200;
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
        b.color = config.colors.length
          ? config.colors[i % config.colors.length]
          : SPECIES[b.species].primary;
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
