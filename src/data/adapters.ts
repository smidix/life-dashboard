import { exampleLife } from "./example.ts";
import type { LifeData, SourceInfo } from "./types.ts";

/**
 * A source adapter fills one slice of LifeData. Returning null means the
 * source is not connected, and the example data stays in place for that slice.
 *
 * Real adapters should return every field they own. A Todoist adapter that
 * only returns `promises` will replace the whole promise list, so it should
 * also return `promisePoints`, `promisesKept` and `promisesTotal` if those
 * are derived from the same tasks.
 */
export interface SourceAdapter {
  id: string;
  name: string;
  domain: string;
  state: SourceInfo["state"];
  note: string;
  pull(): Promise<Partial<LifeData> | null>;
}

export const exampleAdapter: SourceAdapter = {
  id: "example",
  name: "Inbyggt exempel",
  domain: "Allt",
  state: "example",
  note: "Speglar den godkända prototypen. Byts ut stycke för stycke när en källa kopplas.",
  pull: async () => structuredClone(exampleLife),
};

export const todoistAdapter: SourceAdapter = {
  id: "todoist",
  name: "Todoist",
  domain: "Löften och tasks",
  state: "unconfigured",
  note: "Förväntad mappning: uppgifter med etiketten löfte blir PromiseItem. Klarmarkering samma dag blir keep. Förfallen uppgift blir break.",
  pull: async () => null,
};

export const googleCalendarAdapter: SourceAdapter = {
  id: "google-calendar",
  name: "Google Kalender",
  domain: "Kalender",
  state: "unconfigured",
  note: "Förväntad mappning: händelser i primär kalender blir CalendarEvent. Resor kan även föreslå GlobePoint av typen resa.",
  pull: async () => null,
};

export const notionAdapter: SourceAdapter = {
  id: "notion",
  name: "Notion",
  domain: "Bibliotek och anteckningar",
  state: "unconfigured",
  note: "Förväntad mappning: en databas med titel, typ och brödtext blir LibraryEntry. Snabba sidor kan landa som Note.",
  pull: async () => null,
};

export const healthAdapter: SourceAdapter = {
  id: "health",
  name: "Hälsa",
  domain: "Sömn, puls, pass",
  state: "unconfigured",
  note: "Förväntad mappning: sömn per natt, vilopuls och antal pass blir HealthSnapshot. Källan kan vara Apple Health eller en export.",
  pull: async () => null,
};

export const adapters: SourceAdapter[] = [
  exampleAdapter,
  todoistAdapter,
  googleCalendarAdapter,
  notionAdapter,
  healthAdapter,
];

export function adapterStatus(): SourceInfo[] {
  return adapters.map((adapter) => ({
    id: adapter.id,
    name: adapter.name,
    domain: adapter.domain,
    state: adapter.state,
    note: adapter.note,
  }));
}

export function overlayLife(base: LifeData, patch: Partial<LifeData>): LifeData {
  const next: LifeData = { ...base };
  for (const [key, value] of Object.entries(patch) as [keyof LifeData, LifeData[keyof LifeData] | undefined][]) {
    if (value !== undefined) {
      next[key] = value as never;
    }
  }
  return next;
}

export async function composeLife(): Promise<{ data: LifeData; sources: SourceInfo[] }> {
  let data = structuredClone(exampleLife);
  for (const adapter of adapters) {
    const patch = await adapter.pull();
    if (!patch) continue;
    data = overlayLife(data, patch);
  }
  return { data, sources: adapterStatus() };
}
