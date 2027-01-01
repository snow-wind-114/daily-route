import test from "node:test";
import assert from "node:assert/strict";
import { readWebState, NATIVE_STORAGE_VERSION } from "../app-state.js";
import { createBackup, parseBackup } from "../backup.js";
import {
  createProject,
  createProjectMilestone,
  createProjectPhase,
  currentProjectPhaseId,
  isPhaseOverdue,
  validateProjectPhaseSchedule,
} from "../projects.js";
import {
  occurrencesBetween,
  seriesFromInput,
  skipOccurrence,
} from "../schedule.js";

function weekly(overrides = {}) {
  return seriesFromInput({
    title: "每周训练",
    date: "2026-11-16",
    startTime: "19:00",
    endTime: "20:00",
    repeatMode: "weekly",
    weeklyDays: [0, 2, 4],
    repeatEveryWeeks: 2,
    repeatEndDate: "2026-12-13",
    repeatEvery: 1,
    repeatCount: null,
    notes: "",
    categoryId: null,
    ...overrides,
  });
}

test("weekly recurrence keeps weekday groups in one logical activity", () => {
  const event = weekly();
  const dates = occurrencesBetween(
    [event],
    "2026-11-16",
    "2026-12-13",
  ).map((item) => item.date);
  assert.deepEqual(dates, [
    "2026-11-16",
    "2026-11-18",
    "2026-11-20",
    "2026-11-30",
    "2026-12-02",
    "2026-12-04",
  ]);
  const skipped = skipOccurrence(
    [event],
    event.id,
    "2026-11-18",
  );
  assert.equal(
    occurrencesBetween([skipped[0]], "2026-11-16", "2026-12-13").length,
    5,
  );
});

test("weekly recurrence respects week interval and end date", () => {
  const event = weekly({
    weeklyDays: [5],
    repeatEveryWeeks: 1,
    repeatEndDate: "2026-11-29",
  });
  assert.deepEqual(
    occurrencesBetween([event], "2026-11-16", "2026-12-10").map(
      (item) => item.date,
    ),
    ["2026-11-21", "2026-11-28"],
  );
});

test("phases carry dates, milestones and sequential completion", () => {
  const project = createProject({
    title: "考研",
    startedOn: "2026-01-01",
    status: "active",
  });
  const phase = createProjectPhase(
    {
      title: "基础阶段",
      startDate: "2026-01-01",
      endDate: "2026-06-30",
    },
    project.id,
  );
  const milestone = createProjectMilestone(
    {
      phaseId: phase.id,
      title: "完成数学一轮",
      targetDate: "2026-06-30",
    },
    project.id,
    [phase],
  );
  assert.equal(
    validateProjectPhaseSchedule([phase], project.id, phase, project.startedOn),
    null,
  );
  assert.equal(isPhaseOverdue(phase, [milestone], new Date("2026-07-01T08:00:00+08:00")), true);
  assert.equal(
    currentProjectPhaseId(project.id, [phase], [milestone]),
    phase.id,
  );
});

test("overlapping phases are rejected", () => {
  const project = createProject({
    title: "项目",
    startedOn: "2026-01-01",
    status: "active",
  });
  const first = createProjectPhase(
    { title: "一", startDate: "2026-01-01", endDate: "2026-06-30" },
    project.id,
  );
  const second = createProjectPhase(
    { title: "二", startDate: "2026-06-15", endDate: "2026-12-31" },
    project.id,
  );
  assert.match(
    validateProjectPhaseSchedule(
      [first],
      project.id,
      second,
      project.startedOn,
    ),
    /重叠/,
  );
});

test("v8 storage upgrades to v9 and preserves weekly recurrence", () => {
  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
  };
  storage.setItem(
    "daily-route.storage.v1",
    JSON.stringify({
      version: 8,
      events: [weekly()],
      categories: [],
      projects: [],
      projectPhases: [{
        id: "legacy",
        projectId: "missing",
        title: "旧阶段",
        order: 0,
      }],
    }),
  );
  const state = readWebState(storage);
  assert.equal(state.events[0].repeatMode, "weekly");
  assert.deepEqual(state.events[0].weeklyDays, [0, 2, 4]);
  assert.equal(NATIVE_STORAGE_VERSION, 9);
});

test("v9 backup round trips weekly recurrence", () => {
  const event = weekly();
  const backup = createBackup([event], { appVersion: "0.7.2" });
  const parsed = parseBackup(JSON.stringify(backup));
  assert.equal(parsed.version, 9);
  assert.deepEqual(parsed.events[0].weeklyDays, [0, 2, 4]);
  assert.equal(parsed.events[0].repeatEndDate, "2026-12-13");
});
