import { useEffect, useState, type KeyboardEvent, type PointerEvent } from "react";
import { sections, type SectionId } from "../../app/sections";
import { SettingsView } from "../../features/settings/SettingsView";
import { NotesView } from "../../features/notes/NotesView";
import { stepFontSize } from "../../services/editorPrefs";
import { Sidebar } from "./Sidebar";

const MIN = 180;
const MAX = 360;
const KEY = "sidebar-width";
const clamp = (width: number) => Math.min(MAX, Math.max(MIN, width));

function loadWidth() {
  try {
    return clamp(Number(localStorage.getItem(KEY)) || 232);
  } catch {
    return 232;
  }
}

export function AppShell() {
  const [active, setActive] = useState<SectionId>("all");
  const [width, setWidth] = useState(loadWidth);
  const [open, setOpen] = useState(true);
  const section = sections.find((s) => s.id === active)!;

  useEffect(() => {
    try {
      localStorage.setItem(KEY, String(width));
    } catch {
      // The width is only a convenience; ignore storage failures.
    }
  }, [width]);

  useEffect(() => {
    function onKey(event: globalThis.KeyboardEvent) {
      if (event.defaultPrevented || !event.metaKey || event.ctrlKey || event.altKey) return;
      // The note editor uses ⌘B for bold and marks the key as handled.
      if (event.key.toLowerCase() === "b") {
        setOpen((value) => !value);
      } else if (event.key === ",") {
        setActive("settings");
      } else if (event.key === "=" || event.key === "+") {
        stepFontSize(1);
      } else if (event.key === "-") {
        stepFontSize(-1);
      } else if (event.key === "0") {
        stepFontSize(0);
      } else {
        return;
      }
      event.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function drag(event: PointerEvent<HTMLDivElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      setWidth(clamp(event.clientX));
    }
  }

  function nudge(event: KeyboardEvent) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    setWidth((w) => clamp(w + (event.key === "ArrowLeft" ? -16 : 16)));
  }

  return (
    <div className="shell" style={{ gridTemplateColumns: open ? `${width}px 5px 1fr` : "1fr" }}>
      {open && (
        <>
          <Sidebar active={active} onSelect={setActive} onHide={() => setOpen(false)} />
          <div
            className="resizer"
            role="separator"
            aria-label="Resize sidebar"
            aria-orientation="vertical"
            aria-valuemin={MIN}
            aria-valuemax={MAX}
            aria-valuenow={width}
            tabIndex={0}
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={drag}
            onKeyDown={nudge}
          />
        </>
      )}
      <main className="workspace">
        <header>
          {!open && (
            <button type="button" onClick={() => setOpen(true)} title="Show sidebar (⌘B)">
              Show sidebar
            </button>
          )}
          <h1>{section.label}</h1>
        </header>
        <NotesView section={active} onShowAll={() => setActive("all")} />
        {active === "settings" && <SettingsView />}
      </main>
    </div>
  );
}
