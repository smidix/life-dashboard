export type RoomId = "globe" | "character" | "library";

export type PanelId = "none" | "health" | "notes" | "recap";

export type PointKind = "bild" | "resa" | "sagt" | "koppling";

export type PromiseArea = "Disciplin" | "Hälsa" | "Pengar" | "Fokus";

export type PromiseKind = "daily" | "weekly" | "deadline";

export type PromiseStatus = "active" | "kept" | "broken";

export type LibraryKind = "insikt" | "lardom" | "anteckning" | "citat";

export type SourceState = "example" | "unconfigured";

export interface GlobePoint {
  id: string;
  kind: PointKind;
  title: string;
  place: string;
  lat: number;
  lon: number;
  date: string;
  summary: string;
  body: string;
  image?: string;
}

export interface PromiseItem {
  id: string;
  title: string;
  area: PromiseArea;
  kind: PromiseKind;
  progress: number;
  target: number;
  status: PromiseStatus;
  reward: number;
  penalty: number;
  keptToday: boolean;
  brokenToday: boolean;
  lastResultDate: string | null;
}

export interface HealthSnapshot {
  score: number;
  sessionsThisYear: number;
  restingHr: number;
  sleepLabel: string;
  /** Seven nights, oldest first. Hours asleep. */
  sleepHours: number[];
  sleepLabels: string[];
  latestSession: string;
  note: string;
}

export interface MoneySnapshot {
  score: number;
  mrrKr: number;
  bufferMonths: number;
  customers: number;
}

export interface DisciplineSnapshot {
  score: number;
  tasksDone: number;
  streakDays: number;
  deepFocusHoursPerWeek: number;
}

export interface Profile {
  name: string;
  age: number;
  role: string;
  city: string;
  level: number;
  levelXp: number;
  levelXpGoal: number;
}

export interface Note {
  id: string;
  title: string;
  body: string;
  createdAt: string;
}

export interface LibraryEntry {
  id: string;
  kind: LibraryKind;
  title: string;
  body: string;
  createdAt: string;
}

export interface CalendarEvent {
  id: string;
  date: string;
  title: string;
  time?: string;
  kind: "resa" | "lofte" | "arbete" | "halsa" | "arin";
  detail: string;
}

export interface RecapSection {
  heading: string;
  body: string;
}

export interface SundayRecap {
  date: string;
  weekLabel: string;
  title: string;
  intro: string;
  sections: RecapSection[];
  arin: string;
}

export interface ArinFollowUp {
  id: string;
  promiseId: string;
  date: string;
  text: string;
  acknowledged: boolean;
}

export interface LastBroken {
  label: string;
  followUp: string;
}

export interface LifeData {
  /** Frozen narrative clock so the prototype stays on 18 maj 2027. */
  today: string;
  profile: Profile;
  promisePoints: number;
  promisesKept: number;
  promisesTotal: number;
  promises: PromiseItem[];
  health: HealthSnapshot;
  money: MoneySnapshot;
  discipline: DisciplineSnapshot;
  notes: Note[];
  library: LibraryEntry[];
  globePoints: GlobePoint[];
  events: CalendarEvent[];
  recap: SundayRecap;
  arin: ArinFollowUp[];
  lastBroken: LastBroken;
}

export interface SourceInfo {
  id: string;
  name: string;
  domain: string;
  state: SourceState;
  note: string;
}
