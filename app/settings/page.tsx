"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type InputSettings = {
  auto: boolean;
  stylusOnly: boolean;
  fingerDraw: boolean;
  fingerNav: boolean;
  pressure: boolean;
  curve: number;
  scribble: boolean;
  tilt: boolean;
  hover: boolean;
  tapUndo: boolean;
  pencilFirst: boolean;
  smooth: boolean;
  autoBeautify: boolean;
  autoText: boolean;
  fastEngine: boolean;
  lang: "auto" | "en" | "zh" | "zht";
  live: boolean;
};

type BooleanSetting = {
  [K in keyof InputSettings]: InputSettings[K] extends boolean ? K : never;
}[keyof InputSettings];

const DEFAULT_SETTINGS: InputSettings = {
  auto: true,
  stylusOnly: false,
  fingerDraw: true,
  fingerNav: true,
  pressure: true,
  curve: 1,
  scribble: true,
  tilt: true,
  hover: true,
  tapUndo: true,
  pencilFirst: false,
  smooth: true,
  autoBeautify: false,
  autoText: false,
  fastEngine: false,
  lang: "auto",
  live: false,
};

const SETTING_GROUPS: Array<{ title: string; options: Array<{ key: BooleanSetting; label: string }> }> = [
  {
    title: "Input behavior",
    options: [
      { key: "stylusOnly", label: "Stylus only (fingers never draw)" },
      { key: "fingerDraw", label: "Finger drawing" },
      { key: "fingerNav", label: "Finger pan and pinch-zoom" },
      { key: "pressure", label: "Pressure sensitivity" },
      { key: "tapUndo", label: "Two-finger tap undo, three-finger tap redo" },
    ],
  },
  {
    title: "Apple Pencil and stylus",
    options: [
      { key: "auto", label: "Snap shapes when you hold the pen" },
      { key: "scribble", label: "Scribble to erase" },
      { key: "tilt", label: "Pencil tilt shading" },
      { key: "hover", label: "Hover preview ring" },
      { key: "pencilFirst", label: "Pencil priority" },
    ],
  },
  {
    title: "Handwriting",
    options: [
      { key: "live", label: "Live handwriting to text" },
      { key: "smooth", label: "Smooth handwriting as I write" },
      { key: "autoBeautify", label: "Auto-beautify handwriting when I pause" },
      { key: "autoText", label: "Convert handwriting after I pause" },
      { key: "fastEngine", label: "Use the fast handwriting service (sends strokes to Google)" },
    ],
  },
];

function isLanguage(value: string): value is InputSettings["lang"] {
  return value === "auto" || value === "en" || value === "zh" || value === "zht";
}

function readSettings(): InputSettings {
  const value: unknown = JSON.parse(localStorage.getItem("inkpad-inp") || "null");
  if (typeof value !== "object" || value === null || Array.isArray(value)) return DEFAULT_SETTINGS;

  const stored = value as Record<string, unknown>;
  const result = { ...DEFAULT_SETTINGS };
  (Object.keys(DEFAULT_SETTINGS) as Array<keyof InputSettings>).forEach((key) => {
    const candidate = stored[key];
    if (key === "lang") {
      if (typeof candidate === "string" && isLanguage(candidate)) result.lang = candidate;
      return;
    }
    if (typeof candidate === typeof DEFAULT_SETTINGS[key]) {
      Object.assign(result, { [key]: candidate });
    }
  });
  result.curve = Math.max(0.5, Math.min(2, Number(result.curve) || 1));
  return result;
}

export default function SettingsPage() {
  const router = useRouter();
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [returnPath, setReturnPath] = useState("/library");
  const [status, setStatus] = useState("Loading settings…");

  useEffect(() => {
    try {
      setSettings(readSettings());
      const from = new URLSearchParams(window.location.search).get("from");
      if (from === "/library" || (from && /^\/notebook\/[A-Za-z0-9_-]+$/.test(from))) {
        setReturnPath(from);
      }
      setStatus("Changes save on this device.");
    } catch {
      setStatus("Could not load saved input settings.");
    }
  }, []);

  function update<K extends keyof InputSettings>(key: K, value: InputSettings[K]) {
    const next = { ...settings, [key]: value };
    setSettings(next);
    try {
      localStorage.setItem("inkpad-inp", JSON.stringify(next));
      setStatus("Changes saved on this device.");
    } catch {
      setStatus("Could not save settings on this device.");
    }
  }

  return (
    <main className="settings-page">
      <header className="settings-header">
        <div>
          <p className="settings-eyebrow">SweetNotes</p>
          <h1>Input settings</h1>
          <p>Configure drawing, stylus, and handwriting behavior.</p>
        </div>
        <button className="settings-primary" type="button" onClick={() => router.push(returnPath)}>
          Done
        </button>
      </header>

      <div className="settings-content">
        {SETTING_GROUPS.map((group) => (
          <section className="settings-card" key={group.title}>
            <h2>{group.title}</h2>
            {group.options.map(({ key, label }) => (
              <label className="settings-toggle" key={key}>
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={settings[key]}
                  onChange={(event) => update(key, event.target.checked)}
                />
              </label>
            ))}

            {group.title === "Handwriting" && (
              <label className="settings-select">
                <span>Handwriting language</span>
                <select
                  value={settings.lang}
                  onChange={(event) => {
                    if (isLanguage(event.target.value)) update("lang", event.target.value);
                  }}
                >
                  <option value="auto">Auto (English + 中文)</option>
                  <option value="en">English</option>
                  <option value="zh">中文 Simplified</option>
                  <option value="zht">中文 Traditional</option>
                </select>
              </label>
            )}
          </section>
        ))}

        <section className="settings-card">
          <h2>Pressure response</h2>
          <label className="settings-range">
            <span>Response curve: {settings.curve.toFixed(1)}</span>
            <input
              type="range"
              min="0.5"
              max="2"
              step="0.1"
              value={settings.curve}
              onChange={(event) => update("curve", Number(event.target.value))}
            />
          </label>
        </section>

        <section className="settings-card">
          <h2>Handwriting service</h2>
          <p>Testing sends a short sample stroke to the selected handwriting service.</p>
          <button
            type="button"
            onClick={() => window.parent.postMessage({ type: "inkpad:test-fast" }, window.location.origin)}
          >
            Test handwriting service
          </button>
        </section>

        <p className="settings-status" role="status">{status}</p>
      </div>
    </main>
  );
}
