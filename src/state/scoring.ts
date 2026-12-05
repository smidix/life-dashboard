import { formatShort } from "../data/format.ts";
import type { ArinFollowUp, LifeData, PromiseItem } from "../data/types.ts";

const XP_PER_KEEP = 15;

export function loggedToday(promise: PromiseItem, today: string): boolean {
  return promise.lastResultDate === today && (promise.keptToday || promise.brokenToday);
}

function withXp(data: LifeData, amount: number): Pick<LifeData, "profile"> {
  let level = data.profile.level;
  let levelXp = data.profile.levelXp + amount;
  let levelXpGoal = data.profile.levelXpGoal;
  while (levelXp >= levelXpGoal) {
    levelXp -= levelXpGoal;
    level += 1;
    levelXpGoal += 500;
  }
  return {
    profile: { ...data.profile, level, levelXp, levelXpGoal },
  };
}

function followText(promise: PromiseItem): string {
  if (promise.id === "datorn") {
    return "Du sa att datorn skulle vara stängd 21:30. Jag frågar igen i kväll.";
  }
  if (promise.id === "gym") {
    return "Gympasset blev inte av. Vill du lägga det i morgon bitti i stället?";
  }
  if (promise.id === "offerter") {
    return "Två offerter saknas fortfarande. Jag påminner på fredag morgon.";
  }
  return `Löftet bröts: ${promise.title}. Jag följer upp.`;
}

export function keepPromise(data: LifeData, id: string): LifeData {
  const promise = data.promises.find((item) => item.id === id);
  if (!promise) return data;
  if (promise.status === "broken" || promise.status === "kept") return data;
  if (loggedToday(promise, data.today)) return data;

  const nextPromise: PromiseItem = {
    ...promise,
    keptToday: true,
    brokenToday: false,
    lastResultDate: data.today,
    progress: Math.min(promise.target, promise.progress + 1),
  };
  if (nextPromise.kind !== "daily" && nextPromise.progress >= nextPromise.target) {
    nextPromise.status = "kept";
  }

  return {
    ...data,
    ...withXp(data, XP_PER_KEEP),
    promisePoints: data.promisePoints + promise.reward,
    promisesKept: data.promisesKept + 1,
    promisesTotal: data.promisesTotal + 1,
    promises: data.promises.map((item) => (item.id === id ? nextPromise : item)),
  };
}

export function markPromiseBroken(data: LifeData, id: string): LifeData {
  const promise = data.promises.find((item) => item.id === id);
  if (!promise) return data;
  if (promise.status === "broken" || promise.status === "kept") return data;
  if (loggedToday(promise, data.today)) return data;

  const nextPromise: PromiseItem = {
    ...promise,
    keptToday: false,
    brokenToday: true,
    lastResultDate: data.today,
    status: promise.kind === "daily" ? "active" : "broken",
  };
  const followUp: ArinFollowUp = {
    id: `arin-${promise.id}-${data.today}`,
    promiseId: promise.id,
    date: data.today,
    text: followText(promise),
    acknowledged: false,
  };

  return {
    ...data,
    promisePoints: Math.max(0, data.promisePoints - promise.penalty),
    promisesTotal: data.promisesTotal + 1,
    promises: data.promises.map((item) => (item.id === id ? nextPromise : item)),
    arin: [followUp, ...data.arin.filter((item) => item.id !== followUp.id)],
    lastBroken: {
      label: promise.title,
      followUp: `Arin följde upp ${formatShort(data.today)}`,
    },
  };
}
