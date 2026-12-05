import { describe, expect, it } from "vitest";
import { overlayLife } from "../data/adapters.ts";
import { exampleLife } from "../data/example.ts";
import { dateFromDayOfYear, dayOfYear, monthGrid } from "../data/format.ts";
import { keepPromise, markPromiseBroken } from "./scoring.ts";

describe("kalender", () => {
  it("räknar 18 maj 2027 som dag 138", () => {
    expect(dayOfYear("2027-05-18")).toBe(138);
    expect(dateFromDayOfYear(2027, 138)).toBe("2027-05-18");
  });

  it("bygger en månad med sex veckor", () => {
    const cells = monthGrid("2027-05-18");
    expect(cells).toHaveLength(42);
    expect(cells.find((cell) => cell.date === "2027-05-18")?.inMonth).toBe(true);
    expect(cells.find((cell) => cell.date === "2027-04-30")?.inMonth).toBe(false);
  });
});

describe("löftespoäng", () => {
  it("ger poäng och xp när ett löfte hålls", () => {
    const next = keepPromise(exampleLife, "datorn");
    expect(next.promisePoints).toBe(1280);
    expect(next.promisesKept).toBe(19);
    expect(next.promisesTotal).toBe(23);
    expect(next.profile.levelXp).toBe(7435);
    expect(next.promises.find((item) => item.id === "datorn")?.progress).toBe(17);
  });

  it("ignorerar ett andra klick samma dag", () => {
    const once = keepPromise(exampleLife, "datorn");
    expect(keepPromise(once, "datorn")).toBe(once);
  });

  it("drar poäng och väcker Arin när ett löfte bryts", () => {
    const next = markPromiseBroken(exampleLife, "gym");
    expect(next.promisePoints).toBe(1200);
    expect(next.promisesTotal).toBe(23);
    expect(next.promises.find((item) => item.id === "gym")?.status).toBe("broken");
    expect(next.arin[0]?.acknowledged).toBe(false);
    expect(next.lastBroken.followUp).toContain("18 maj");
  });

  it("låter ett dagligt löfte fortsätta efter en miss", () => {
    const next = markPromiseBroken(exampleLife, "datorn");
    expect(next.promises.find((item) => item.id === "datorn")?.status).toBe("active");
    expect(next.promisePoints).toBe(1180);
  });

  it("rör inte ett löfte som redan är brutet", () => {
    expect(markPromiseBroken(exampleLife, "offerter")).toBe(exampleLife);
    expect(keepPromise(exampleLife, "offerter")).toBe(exampleLife);
  });

  it("går inte under noll poäng", () => {
    const poor = { ...exampleLife, promisePoints: 10 };
    expect(markPromiseBroken(poor, "datorn").promisePoints).toBe(0);
  });
});

describe("källor", () => {
  it("lägger bara över fält som faktiskt kom från adaptern", () => {
    const next = overlayLife(exampleLife, { promisePoints: 50 });
    expect(next.promisePoints).toBe(50);
    expect(next.notes).toBe(exampleLife.notes);
    expect(next.library).toHaveLength(exampleLife.library.length);
  });
});
