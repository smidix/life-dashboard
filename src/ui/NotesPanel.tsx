import { useState } from "react";
import { formatShort } from "../data/format.ts";
import { useLife } from "../state/store.ts";

export function NotesPanel() {
  const notes = useLife((state) => state.data.notes);
  const addNote = useLife((state) => state.addNote);
  const removeNote = useLife((state) => state.removeNote);
  const shelve = useLife((state) => state.shelveNote);
  const close = useLife((state) => state.closePanel);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");

  const submit = () => {
    if (!title.trim() || !body.trim()) {
      setError("Skriv en titel och en text.");
      return;
    }
    addNote({ title, body });
    setTitle("");
    setBody("");
    setError("");
  };

  return (
    <section className="sheet open">
      <button type="button" className="sheet-x" onClick={close} aria-label="Stäng">
        ×
      </button>
      <h2>Anteckningar</h2>
      <div className="mt-4 min-h-0 flex-1 space-y-2 overflow-auto pr-1">
        {notes.length === 0 && <p className="text-sm text-white/50">Inga lappar. Skriv den första nedan.</p>}
        {notes.map((note) => (
          <article key={note.id} className="rounded-2xl bg-white/5 px-3 py-3">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-sm">{note.title}</h3>
              <span className="text-[11px] text-white/35">{formatShort(note.createdAt)}</span>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-white/70">{note.body}</p>
            <div className="mt-2 flex gap-3 text-[11px] text-white/50">
              <button type="button" onClick={() => shelve(note.id)}>
                Sätt i biblioteket
              </button>
              <button type="button" onClick={() => removeNote(note.id)}>
                Ta bort
              </button>
            </div>
          </article>
        ))}
      </div>
      <div className="mt-4 space-y-2 border-t border-white/10 pt-4">
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Titel"
          className="w-full rounded-2xl bg-white/6 px-3 py-2 text-sm outline-none placeholder:text-white/30"
        />
        <textarea
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Vad ska du komma ihåg?"
          rows={3}
          className="w-full resize-none rounded-2xl bg-white/6 px-3 py-2 text-sm outline-none placeholder:text-white/30"
        />
        {error && <p className="text-xs text-bad">{error}</p>}
        <button type="button" className="rounded-full bg-white px-3 py-1.5 text-xs font-medium text-black" onClick={submit}>
          Spara lapp
        </button>
      </div>
    </section>
  );
}
