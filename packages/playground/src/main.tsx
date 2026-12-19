import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight, Copy, Github, Moon, Sun, Play, Pause, RotateCcw,
  Shuffle, ScatterChart, Maximize2, Download, Upload, Search,
  ChevronRight, ExternalLink, Check
} from "lucide-react";
import { createButterflies, SPECIES, SPECIES_NAMES } from "butterfly-garden";
import type { ButterflyGarden, SpeciesName, AppearanceStyle, ThemeName } from "butterfly-garden";
import "./styles.css";

const themes: ThemeName[] = ["garden","royal","silk","midnight","old-money","crystal","romance","rainbow","monochrome","custom"];
const styles: AppearanceStyle[] = ["luxury","realistic","pastel","fantasy","3d"];
const backgrounds = ["#FAF8F3","#FFFFFF","#181816","#13213C","#F4DEDF"];

function App() {
  const heroRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const heroGarden = useRef<ButterflyGarden | null>(null);
  const previewGarden = useRef<ButterflyGarden | null>(null);
  const [dark, setDark] = useState(false);
  const [running, setRunning] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [count, setCount] = useState(20);
  const [speed, setSpeed] = useState(1);
  const [minSize, setMinSize] = useState(54);
  const [maxSize, setMaxSize] = useState(54);
  const [style, setStyle] = useState<AppearanceStyle>("luxury");
  const [theme, setTheme] = useState<ThemeName>("garden");
  const [species, setSpecies] = useState<SpeciesName[] | null>(null);
  const [glow, setGlow] = useState(true);
  const [glowIntensity, setGlowIntensity] = useState(0.25);
  const [glowRadius, setGlowRadius] = useState(4);
  const [resting, setResting] = useState(true);
  const [scatterRadius, setScatterRadius] = useState(180);
  const [scatterStrength, setScatterStrength] = useState(1);
  const [background, setBackground] = useState(backgrounds[0]);
  const [codeTab, setCodeTab] = useState("JavaScript");
  const [copied, setCopied] = useState(false);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (!heroRef.current) return;
    heroGarden.current?.destroy();
    const flightZone = heroRef.current.querySelector<HTMLElement>(".hero-flight-zone");
    if (!flightZone) return;
    heroGarden.current = createButterflies({
      container: flightZone,
      count: 6,
      theme: "garden",
      style: "luxury",
      size: { min: 54, max: 54 },
      resting: { enabled: false },
      zIndex: 3
    });
    return () => heroGarden.current?.destroy();
  }, []);

  useEffect(() => {
    if (!previewRef.current) return;
    previewGarden.current?.destroy();
    previewGarden.current = createButterflies({
      container: previewRef.current,
      count,
      theme,
      style,
      ...(species ? { species } : {}),
      size: { min: minSize, max: maxSize },
      movement: { speed, depth: true, gliding: true, naturalVariation: true },
      resting: { enabled: resting, duration: [3000, 8000], elements: ["button", "h3", ".preview-card", "[data-butterfly-perch]"] },
      interaction: { clickScatter: true, scatterRadius, scatterStrength, scrollDisturbance: true },
      effects: { wingGlow: glow, glowIntensity, glowRadius },
      zIndex: 20
    });
    return () => previewGarden.current?.destroy();
  }, [count, speed, minSize, maxSize, style, theme, species, glow, glowIntensity, glowRadius, resting, scatterRadius, scatterStrength]);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 1800);
  };

  const selector = codeTab === "React" ? "garden" : "your-element";
  const speciesOption = species ? `  species: ${JSON.stringify(species)},\n` : "";
  const generatedCode = `import { createButterflies } from "butterfly-garden";

const garden = createButterflies({
  container: document.querySelector("#${selector}")!,
  count: ${count},
  theme: "${theme}",
  style: "${style}",
${speciesOption}  colors: ["#253858", "#315C4C", "#5D3445"],
  size: { min: ${minSize}, max: ${maxSize} },
  movement: { speed: ${speed}, depth: true, gliding: true, naturalVariation: true },
  resting: { enabled: ${resting}, duration: [3000, 8000] },
  interaction: { clickScatter: true, scatterRadius: ${scatterRadius}, scatterStrength: ${scatterStrength} },
  effects: { wingGlow: ${glow}, glowIntensity: ${glowIntensity}, glowRadius: ${glowRadius} }
});`;

  const copyCode = async () => {
    await navigator.clipboard.writeText(generatedCode);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const randomize = () => {
    setCount(6 + Math.floor(Math.random() * 12));
    setSpeed(0.7 + Math.random() * 1.2);
    setStyle(styles[Math.floor(Math.random() * styles.length)]);
    setTheme(themes[Math.floor(Math.random() * themes.length)]);
    setSpecies(null);
  };

  const reset = () => {
    setCount(20); setSpeed(1); setMinSize(54); setMaxSize(54);
    setStyle("luxury"); setTheme("garden"); setSpecies(null);
    setGlow(true); setGlowIntensity(0.25); setGlowRadius(4); setResting(true);
    setScatterRadius(180); setScatterStrength(1); setBackground(backgrounds[0]);
  };

  const toggleRunning = () => {
    if (running) previewGarden.current?.pause(); else previewGarden.current?.resume();
    setRunning(!running);
  };

  const exportJson = () => {
    const json = JSON.stringify({ count, speed, size: [minSize, maxSize], style, theme, species, resting, scatterRadius, scatterStrength, glow }, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = "butterfly-garden.json"; anchor.click();
    URL.revokeObjectURL(url);
  };

  const filteredSpecies = SPECIES_NAMES.filter((name) =>
    `${SPECIES[name].label} ${SPECIES[name].description}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="site">
      <nav className="nav">
        <a className="brand" href="#top" aria-label="Butterfly Garden home">
          <span className="brand-mark" aria-hidden="true"><i/><i/></span>
          <span>Butterfly Garden</span>
        </a>
        <div className="nav-links">
          <a href="#playground">Playground</a>
          <a href="#collection">Collection</a>
          <a href="#docs">Documentation</a>
          <a href="https://github.com/Vidhi-bhutia/butterfly-garden" target="_blank" rel="noreferrer">GitHub</a>
        </div>
        <button className="icon-button" onClick={() => setDark(!dark)} aria-label="Toggle colour theme">
          {dark ? <Sun size={18}/> : <Moon size={18}/>}
        </button>
      </nav>

      <main id="top">
        <header className="hero" ref={heroRef}>
          <div className="hero-flight-zone" aria-hidden="true" />
          <div className="hero-copy" data-butterfly-perch>
            <p className="eyebrow">Procedural canvas animation</p>
            <h1>Let your website<br/><em>come alive.</em></h1>
            <p className="hero-lede">Delicate, naturally animated butterflies for the web. A lightweight JavaScript library with endless possibilities.</p>
            <div className="hero-actions">
              <a className="button primary" href="#docs">Get Started <ArrowRight size={17}/></a>
              <a className="button secondary" href="#playground">Open Playground</a>
            </div>
            <button className="install-command" onClick={async () => { await navigator.clipboard.writeText("npm install butterfly-garden"); showToast("Installation command copied"); }}>
              <code>npm install butterfly-garden</code><Copy size={15}/>
            </button>
          </div>
        </header>

        <section id="playground" className="section playground-section">
          <div className="section-heading">
            <div><p className="eyebrow">Interactive studio</p><h2>Shape your own garden</h2></div>
            <button className="mobile-settings" onClick={() => setSettingsOpen(!settingsOpen)}>
              {settingsOpen ? "Hide settings" : "Show settings"}
            </button>
          </div>
          <div className="playground">
            <aside className={`controls ${settingsOpen ? "open" : ""}`}>
              <div className="control-head"><span>Configuration</span><button onClick={reset}><RotateCcw size={14}/> Reset</button></div>
              <label>Butterfly count <b>{count}</b><input type="range" min="1" max="24" value={count} onChange={(e) => setCount(+e.target.value)}/></label>
              <label>Size range <b>{minSize}â€“{maxSize}px</b><div className="range-pair">
                <input type="range" min="8" max="120" value={minSize} onChange={(e) => setMinSize(Math.min(+e.target.value, maxSize))}/>
                <input type="range" min="20" max="180" value={maxSize} onChange={(e) => setMaxSize(Math.max(+e.target.value, minSize))}/>
              </div></label>
              <label>Flight speed <b>{speed.toFixed(1)}Ã—</b><input type="range" min=".5" max="2.5" step=".1" value={speed} onChange={(e) => setSpeed(+e.target.value)}/></label>
              <label>Appearance<select value={style} onChange={(e) => setStyle(e.target.value as AppearanceStyle)}>{styles.map((item) => <option key={item}>{item}</option>)}</select></label>
              <label>Colour theme<select value={theme} onChange={(e) => { setTheme(e.target.value as ThemeName); setSpecies(null); }}>{themes.map((item) => <option key={item}>{item}</option>)}</select></label>
              <label className="toggle-row"><span>Depth effect</span><input type="checkbox" defaultChecked/></label>
              <label className="toggle-row"><span>Gliding</span><input type="checkbox" defaultChecked/></label>
              <label className="toggle-row"><span>Rest on elements</span><input type="checkbox" checked={resting} onChange={(e) => setResting(e.target.checked)}/></label>
              <label className="toggle-row"><span>Wing glow</span><input type="checkbox" checked={glow} onChange={(e) => setGlow(e.target.checked)}/></label>
              {glow && <><label>Glow intensity <b>{glowIntensity.toFixed(2)}</b><input type="range" min="0" max=".8" step=".05" value={glowIntensity} onChange={(e) => setGlowIntensity(+e.target.value)}/></label>
              <label>Glow radius <b>{glowRadius}px</b><input type="range" min="0" max="12" value={glowRadius} onChange={(e) => setGlowRadius(+e.target.value)}/></label></>}
              <label>Scatter radius <b>{scatterRadius}px</b><input type="range" min="40" max="300" value={scatterRadius} onChange={(e) => setScatterRadius(+e.target.value)}/></label>
              <label>Scatter strength <b>{scatterStrength.toFixed(1)}</b><input type="range" min=".2" max="2.5" step=".1" value={scatterStrength} onChange={(e) => setScatterStrength(+e.target.value)}/></label>
            </aside>
            <div className="preview-column">
              <div className="preview-toolbar">
                <div className="backgrounds" aria-label="Preview background">{backgrounds.map((color) =>
                  <button key={color} className={background === color ? "active" : ""} style={{background: color}} onClick={() => setBackground(color)} aria-label={`Set background ${color}`}/>
                )}<input type="color" value={background} onChange={(e) => setBackground(e.target.value)} aria-label="Custom background"/></div>
                <div className="preview-actions">
                  <button onClick={toggleRunning} aria-label={running ? "Pause" : "Play"}>{running ? <Pause size={16}/> : <Play size={16}/>}</button>
                  <button onClick={() => previewGarden.current?.scatter()} aria-label="Scatter"><ScatterChart size={16}/></button>
                  <button onClick={randomize} aria-label="Randomise"><Shuffle size={16}/></button>
                  <button onClick={() => previewRef.current?.requestFullscreen()} aria-label="Fullscreen"><Maximize2 size={16}/></button>
                </div>
              </div>
              <div className="preview" ref={previewRef} style={{background}}>
                <div className="sample-nav" data-butterfly-perch><span>Atelier</span><div><a>Journal</a><a>About</a><button>Visit</button></div></div>
                <div className="preview-content">
                  <p className="eyebrow">The summer collection</p>
                  <h3 data-butterfly-perch>Quiet forms,<br/><em>wildly alive.</em></h3>
                  <div className="preview-cards">
                    <article className="preview-card" data-butterfly-perch><span>01</span><p>Light in motion</p></article>
                    <article className="preview-card" data-butterfly-perch><span>02</span><p>Soft boundaries</p></article>
                  </div>
                </div>
              </div>
              <div className="code-panel">
                <div className="code-tabs">{["JavaScript","TypeScript","React","Next.js","Vue","HTML"].map((tab) =>
                  <button key={tab} className={codeTab === tab ? "active" : ""} onClick={() => setCodeTab(tab)}>{tab}</button>
                )}</div>
                <div className="code-actions"><button onClick={exportJson}><Download size={14}/> Export JSON</button><button onClick={() => document.getElementById("import-config")?.click()}><Upload size={14}/> Import</button><button onClick={copyCode}>{copied ? <Check size={14}/> : <Copy size={14}/>} {copied ? "Copied" : "Copy code"}</button></div>
                <pre><code>{generatedCode}</code></pre>
                <input id="import-config" type="file" accept=".json" hidden onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  file.text().then((text) => { try { const data = JSON.parse(text); if (data.count) setCount(data.count); showToast("Configuration imported"); } catch { showToast("Invalid configuration"); } });
                }}/>
              </div>
            </div>
          </div>
        </section>

        <section id="collection" className="section collection-section">
          <div className="section-heading"><div><p className="eyebrow">The collection</p><h2>Twelve natural signatures</h2></div><div className="search-box"><Search size={16}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search butterflies"/></div></div>
          <div className="species-grid">
            {filteredSpecies.map((name) => (
              <article className="species-card" key={name}>
                <div className="species-preview" style={{"--butterfly": SPECIES[name].primary} as React.CSSProperties}>
                  <ButterflyPreview species={name}/>
                </div>
                <div className="species-meta"><div><h3>{SPECIES[name].label}</h3><p>{SPECIES[name].description}</p></div><button onClick={() => { setSpecies([name]); document.querySelector("#playground")?.scrollIntoView({behavior:"smooth"}); }} title="Use in playground"><ArrowRight size={17}/></button></div>
                <div className="swatches"><i style={{background: SPECIES[name].primary}}/><i style={{background: SPECIES[name].secondary}}/><code>{SPECIES[name].primary}</code></div>
              </article>
            ))}
          </div>
        </section>

        <section id="docs" className="section docs-section">
          <aside className="docs-sidebar">
            <p>Documentation</p>
            {["Introduction","Installation","Quick start","Configuration","Species","Movement","Perching","Methods","Events","Frameworks","Accessibility","FAQ"].map((item, i) =>
              <a className={i === 0 ? "active" : ""} key={item} href={`#doc-${item.toLowerCase().replace(" ","-")}`}>{item}<ChevronRight size={14}/></a>
            )}
          </aside>
          <div className="docs-content">
            <p className="eyebrow">Introduction</p>
            <h2>Bring a garden to any page</h2>
            <p>Butterfly Garden is a framework-independent canvas library for elegant, naturally animated butterflies. It uses no images, video, or backend services; every wing, marking, and flight path is generated in the browser.</p>
            <h3 id="doc-installation">Installation</h3>
            <pre><code>npm install butterfly-garden</code></pre>
            <h3 id="doc-quick-start">Quick start</h3>
            <pre><code>{`import { createButterflies } from "butterfly-garden";\n\nconst garden = createButterflies();`}</code></pre>
            <h3 id="doc-configuration">Configuration</h3>
            <div className="config-table"><div><b>Option</b><b>Default</b><b>Purpose</b></div>
              <div><code>count</code><code>20</code><span>Number of butterflies</span></div>
              <div><code>size</code><code>54px</code><span>Shared default size</span></div>
              <div><code>colors</code><code>3</code><span>Deep blue, forest and burgundy</span></div>
              <div><code>style</code><code>luxury</code><span>Rendering appearance</span></div>
              <div><code>theme</code><code>garden</code><span>Curated species palette</span></div>
              <div><code>resting.enabled</code><code>true</code><span>Land on real page elements</span></div>
              <div><code>effects.wingGlow</code><code>true</code><span>Subtle luminous wing edges</span></div>
            </div>
            <h3 id="doc-methods">Public methods</h3>
            <pre><code>{`garden.start();
garden.pause();
garden.resume();
garden.stop();
garden.destroy();

garden.setCount(20);
garden.setTheme("royal");
garden.setStyle("fantasy");
garden.scatterAt(window.innerWidth / 2, window.innerHeight / 2, 180);`}</code></pre>
            <h3 id="doc-accessibility">Accessibility</h3>
            <p>The canvas is decorative, marked <code>aria-hidden</code>, and receives no keyboard focus or pointer events. Reduced-motion preferences are respected, and pointer movement never affects the butterflies.</p>
            <h3 id="doc-faq">FAQ</h3>
            <details><summary>Does the animation block page interactions?</summary><p>No. The canvas is pointer-transparent and lives above or within the selected container without capturing controls.</p></details>
            <details><summary>Can it run with React?</summary><p>Yes. Create the garden after mounting the container and destroy it in the effect cleanup to avoid Strict Mode duplication.</p></details>
          </div>
        </section>
      </main>

      <footer>
        <div className="footer-brand"><span className="brand-mark"><i/><i/></span><div><b>Butterfly Garden</b><small>Let your website come alive.</small></div></div>
        <div className="footer-links"><a href="#playground">Playground</a><a href="#collection">Collection</a><a href="#docs">Documentation</a><a href="https://www.npmjs.com/package/butterfly-garden" target="_blank" rel="noreferrer">npm <ExternalLink size={12}/></a></div>
        <div className="footer-credit"><p>Designed and developed by <a href="https://www.vidhibhutia.xyz/" target="_blank" rel="noreferrer">Vidhi Bhutia</a></p><p>MIT License Â· <a href="https://github.com/Vidhi-bhutia" target="_blank" rel="noreferrer"><Github size={14}/> GitHub</a></p></div>
      </footer>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

function ButterflyPreview({ species }: { species: SpeciesName }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const garden = createButterflies({
      container: ref.current,
      count: 1,
      species: [species],
      colors: [SPECIES[species].primary],
      theme: "custom",
      style: "luxury",
      size: { min: 150, max: 150 },
      resting: { enabled: false, duration: [3000, 8000], elements: ["button", "img"] },
      effects: { wingGlow: true, glowIntensity: 0.18, glowRadius: 3 },
      zIndex: 2
    });
    return () => garden.destroy();
  }, [species]);
  return <div className="butterfly-preview-canvas" ref={ref}/>;
}

createRoot(document.getElementById("root")!).render(<React.StrictMode><App/></React.StrictMode>);
