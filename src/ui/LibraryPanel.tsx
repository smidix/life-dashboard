import { useState } from "react";
import { formatDayMonth } from "../data/format.ts";
import type { LibraryKind } from "../data/types.ts";
import { useLife } from "../state/store.ts";

const KINDS: { id: "alla" | LibraryKind; label: string }[] = [
  { id: "alla", label: "Alla" },
  { id: "insikt", label: "Insikter" },
  { id: "lardom", label: "Lärdomar" },
  { id: "anteckning", label: "Anteckningar" },
  { id: "citat", label: "Citat" },
];

const LABEL: Record<LibraryKind, string> = {
  insikt: "Insikt",
  lardom: "Lärdom",
  anteckning: "Anteckning",
  citat: "Citat",
};

export function LibraryPanel() {
  const entries = useLife((state) => state.data.library);
  const filter = useLife((state) => state.libraryFilter);
  const setFilter = useLife((state) => state.setLibraryFilter);
  const selectedId = useLife((state) => state.selectedEntryId);
  const select = useLife((state) => state.selectEntry);
  const composer = useLife((state) => state.composerOpen);
  const setComposer = useLife((state) => state.setComposer);
  const addEntry = useLife((state) => state.addEntry);
  const removeEntry = useLife((state) => state.removeEntry);
  const travel = useLife((state) => state.travel);
  const selected = entries.find((entry) => entry.id === selectedId);
  const visible = entries.filter((entry) => filter === "alla" || entry.kind === filter);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [kind, setKind] = useState<LibraryKind>("insikt");
  const [error, setError] = useState("");

  const submit = () => {
    if (!title.trim() || !body.trim()) {
      setError("Skriv en titel och en text.");
      return;
    }
    addEntry({ title, body, kind });
    setTitle("");
    setBody("");
    setError("");
  };

  return (
    <>
      <div className="char-title">
        <span className="char-kicker">Biblioteket</span>
        <h1>
          Det du <b>lär dig</b>
        </h1>
        <p>Varje post är en bok. Titeln står på hyllan, och klick öppnar texten.</p>
        <div className="pills" style={{ marginTop: 16 }}>
          {KINDS.map((item) => (
            <button key={item.id} type="button" className={filter === item.id ? "on" : ""} onClick={() => setFilter(item.id)}>
              {item.label}
            </button>
          ))}
          <button type="button" className="on" onClick={() => setComposer(true)}>
            Ny post
          </button>
        </div>
      </div>

      {!selected && !composer && (
        <aside className="lib-card">
          <h3>På hyllan</h3>
          {visible.length === 0 && <p>Inget i den här hyllan ännu.</p>}
          {visible.map((entry) => (
            <button key={entry.id} type="button" className="lib-row" onClick={() => select(entry.id)}>
              {entry.title}
              <small>
                {LABEL[entry.kind]} · {formatDayMonth(entry.createdAt)}
              </small>
            </button>
          ))}
        </aside>
      )}

      {selected && !composer && (
        <article className="lib-card">
          <p className="text-[11px] tracking-wide text-white/40">
            {LABEL[selected.kind]} · {formatDayMonth(selected.createdAt)}
          </p>
          <h2 className="mt-2 text-2xl font-medium tracking-tight">{selected.title}</h2>
          {selected.body.split(/\n\n+/).map((paragraph) => (
            <p key={paragraph.slice(0, 24)} className="mt-3 text-sm leading-relaxed text-white/80">
              {paragraph}
            </p>
          ))}
          <div className="mt-5 flex gap-3 text-xs text-white/50">
            <button type="button" onClick={() => select(null)}>
              Stäng
            </button>
            <button type="button" onClick={() => removeEntry(selected.id)}>
              Ta ur hyllan
            </button>
          </div>
        </article>
      )}

      {composer && (
        <form
          className="lib-card"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <p className="text-xs text-white/45">Ny post</p>
          <h2 className="mt-1 text-xl font-medium">Sätt något i hyllan</h2>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {KINDS.filter((item) => item.id !== "alla").map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setKind(item.id as LibraryKind)}
                className={`rounded-full px-3 py-1 text-[11px] ${kind === item.id ? "bg-white text-black" : "bg-white/8 text-white/70"}`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Titel"
            className="mt-3 w-full rounded-2xl bg-white/6 px-3 py-2 text-sm outline-none placeholder:text-white/30"
          />
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="Det du lärde dig, med dina egna ord."
            rows={6}
            className="mt-2 w-full resize-none rounded-2xl bg-white/6 px-3 py-2 text-sm outline-none placeholder:text-white/30"
          />
          {error && <p className="mt-2 text-xs" style={{ color: "var(--broken)" }}>{error}</p>}
          <div className="mt-3 flex gap-2">
            <button type="submit" className="rounded-full bg-white px-3 py-1.5 text-xs font-medium text-black">
              Sätt i hyllan
            </button>
            <button type="button" className="rounded-full px-3 py-1.5 text-xs text-white/60" onClick={() => setComposer(false)}>
              Avbryt
            </button>
          </div>
        </form>
      )}

      <button type="button" className="back" onClick={() => travel("globe")}>
        <span className="key">Esc</span>Tillbaka till globen
      </button>
    </>
  );
}
