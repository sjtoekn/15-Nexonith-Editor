import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import {
  bracketMatching,
  HighlightStyle,
  indentOnInput,
  indentUnit,
  syntaxHighlighting,
} from "@codemirror/language";
import { search, searchKeymap } from "@codemirror/search";
import { Compartment, EditorState } from "@codemirror/state";
import {
  drawSelection,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
} from "@codemirror/view";
import { tags } from "@lezer/highlight";
import { useEffect, useRef, useState } from "react";
import { useEditorPrefs, type EditorPrefs } from "../../services/editorPrefs";
import { loadLanguage } from "./languages";
import { lineEndingOf, withLineEnding } from "./lineEndings";
import type { Note } from "./types";

// Colors come from CSS variables (--syn-*) so light and dark themes both work.
const highlight = HighlightStyle.define([
  { tag: [tags.keyword, tags.modifier, tags.operatorKeyword], color: "var(--syn-keyword)" },
  { tag: [tags.string, tags.special(tags.string), tags.regexp], color: "var(--syn-string)" },
  { tag: [tags.number, tags.bool, tags.null, tags.atom], color: "var(--syn-number)" },
  { tag: [tags.comment, tags.lineComment, tags.blockComment], color: "var(--syn-comment)", fontStyle: "italic" },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: "var(--syn-function)" },
  { tag: [tags.typeName, tags.className, tags.namespace], color: "var(--syn-type)" },
  { tag: [tags.propertyName, tags.attributeName], color: "var(--syn-property)" },
  { tag: [tags.tagName, tags.heading], color: "var(--syn-keyword)" },
  { tag: [tags.operator, tags.punctuation, tags.meta], color: "var(--muted)" },
  { tag: tags.link, color: "var(--accent)", textDecoration: "underline" },
  { tag: tags.strong, fontWeight: "700" },
  { tag: tags.emphasis, fontStyle: "italic" },
]);

function layoutFor(prefs: EditorPrefs) {
  const unit = prefs.indent === "tab" ? "\t" : " ".repeat(Number(prefs.indent));
  return [
    prefs.wrap ? EditorView.lineWrapping : [],
    indentUnit.of(unit),
    EditorState.tabSize.of(prefs.indent === "tab" ? 4 : Number(prefs.indent)),
  ];
}

const theme = EditorView.theme({
  "&": { height: "100%", color: "var(--ink)", backgroundColor: "var(--paper)" },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": {
    fontFamily: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
    fontSize: "var(--editor-size)",
    lineHeight: "var(--editor-line)",
  },
  ".cm-content": { caretColor: "var(--ink)" },
  ".cm-cursor": { borderLeftColor: "var(--ink)" },
  ".cm-gutters": {
    backgroundColor: "var(--side)",
    color: "var(--muted)",
    border: "none",
  },
  ".cm-searchMatch": {
    backgroundColor: "color-mix(in srgb, var(--accent) 22%, transparent)",
  },
  ".cm-searchMatch.cm-searchMatch-selected": {
    backgroundColor: "color-mix(in srgb, var(--accent) 45%, transparent)",
  },
  ".cm-activeLine": { backgroundColor: "color-mix(in srgb, var(--accent) 8%, transparent)" },
  ".cm-activeLineGutter": {
    backgroundColor: "color-mix(in srgb, var(--accent) 14%, transparent)",
    color: "var(--ink)",
  },
  "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground":
    { backgroundColor: "color-mix(in srgb, var(--accent) 28%, transparent)" },
  "&.cm-focused .cm-matchingBracket": {
    backgroundColor: "color-mix(in srgb, var(--accent) 25%, transparent)",
  },
});

type Props = {
  note: Note;
  readOnly: boolean;
  onChange: (change: Partial<Note>) => void;
};

export function CodeEditor({ note, readOnly, onChange }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const latest = useRef(onChange);
  latest.current = onChange;
  // Compartments let the language and read-only state change without recreating the editor.
  const [parts] = useState(() => ({
    language: new Compartment(),
    access: new Compartment(),
    layout: new Compartment(),
  }));
  const prefs = useEditorPrefs();
  const initialPrefs = useRef(prefs);
  const initial = useRef({ text: note.body, readOnly });
  // The editor works with "\n"; a file that used "\r\n" gets it back.
  const lineEnding = useRef("\n");
  lineEnding.current = lineEndingOf(note.body, lineEnding.current);

  useEffect(() => {
    const editor = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: initial.current.text,
        extensions: [
          lineNumbers(),
          highlightActiveLineGutter(),
          highlightActiveLine(),
          history(),
          drawSelection(),
          indentOnInput(),
          bracketMatching(),
          syntaxHighlighting(highlight),
          search({ top: true }),
          keymap.of([...searchKeymap, ...defaultKeymap, ...historyKeymap, indentWithTab]),
          parts.layout.of(layoutFor(initialPrefs.current)),
          theme,
          EditorView.contentAttributes.of({
            "aria-label": "Code editor",
            "aria-multiline": "true",
          }),
          parts.language.of([]),
          parts.access.of([
            EditorState.readOnly.of(initial.current.readOnly),
            EditorView.editable.of(!initial.current.readOnly),
          ]),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              latest.current({ body: withLineEnding(update.state.doc.toString(), lineEnding.current) });
            }
          }),
        ],
      }),
    });
    view.current = editor;
    return () => {
      editor.destroy();
      view.current = null;
    };
  }, [parts]);

  // Shows text that was replaced from outside, such as "Reload from disk".
  useEffect(() => {
    const editor = view.current;
    if (!editor) return;
    const doc = editor.state.doc.toString();
    // The editor normalizes line endings, so compare the same way.
    const next = note.body.replace(/\r\n?/g, "\n");
    if (doc !== next) {
      editor.dispatch({ changes: { from: 0, to: doc.length, insert: next } });
    }
  }, [note.body]);

  useEffect(() => {
    let current = true;
    loadLanguage(note.language)
      .then((extension) => {
        if (current) {
          view.current?.dispatch({ effects: parts.language.reconfigure(extension) });
        }
      })
      .catch((error) => console.error("Could not load the language:", error));
    return () => {
      current = false;
    };
  }, [note.language, parts]);

  useEffect(() => {
    view.current?.dispatch({ effects: parts.layout.reconfigure(layoutFor(prefs)) });
  }, [prefs, parts]);

  useEffect(() => {
    view.current?.dispatch({
      effects: parts.access.reconfigure([
        EditorState.readOnly.of(readOnly),
        EditorView.editable.of(!readOnly),
      ]),
    });
  }, [readOnly, parts]);

  return <div ref={host} className="code-wrap" />;
}
