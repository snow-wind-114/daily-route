import test from "node:test";
import assert from "node:assert/strict";
import {
  BACKUP_VERSION,
  createBackup,
  parseBackup,
} from "../backup.js";
import { readWebState } from "../app-state.js";
import {
  buildProjectAutoSummary,
  createProject,
  createProjectMilestone,
  createProjectPhase,
  createProjectUpdate,
  currentProjectPhaseId,
  isMilestoneOverdue,
  normalizeProjectState,
  projectFocusTotal,
  settleProjectFocusRun,
  distributeFocusSeconds,
} from "../projects.js";
import {
  completedScheduleOccurrencesBetween,
  previewScheduleEdit,
  restoreSkippedOccurrence,
  seriesFromInput,
  skipOccurrence,
} from "../schedule.js";

function series(overrides = {}) {
  return seriesFromInput({
    title: "项目学习",
    date: "2026-11-20",
    startTime: "09:00",
    endTime: "10:00",
    repeatEvery: 1,
    repeatCount: 5,
    notes: "",
    categoryId: null,
    projectId: "p1",
    ...overrides,
  });
}

test("regular occurrences count only after their effective end", () => {
  const event = series();
  assert.equal(
    completedScheduleOccurrencesBetween(
      [event],
      "2026-11-20",
      "2026-11-24",
      new Date("2026-11-20T09:59:00+08:00"),
    ).length,
    0,
  );
  assert.equal(
    completedScheduleOccurrencesBetween(
      [event],
      "2026-11-20",
      "2026-11-24",
      new Date("2026-11-20T10:01:00+08:00"),
    ).length,
    1,
  );
});

test("skipped occurrences disappear and can be restored", () => {
  const event = series();
  const skipped = skipOccurrence(
    [event],
    event.id,
    "2026-11-21",
    new Date("2026-11-20T08:00:00+08:00"),
  );
  assert.equal(
    completedScheduleOccurrencesBetween(
      skipped,
      "2026-11-20",
      "2026-11-22",
      new Date("2026-11-23T08:00:00+08:00"),
    ).length,
    2,
  );
  const restored = restoreSkippedOccurrence(
    skipped,
    event.id,
    "2026-11-21",
  );
  assert.equal(restored[0].skippedOccurrences.length, 0);
});

test("phases and milestones determine current stage without percentages", () => {
  const project = createProject({
    title: "考研",
    startedOn: "2026-01-01",
    status: "active",
  });
  const first = {
    ...createProjectPhase(
      { title: "基础", startDate: "2026-01-01", endDate: "2026-06-30" },
      project.id,
    ),
    order: 0,
  };
  const second = {
    ...createProjectPhase(
      { title: "强化", startDate: "2026-07-01", endDate: "2026-12-31" },
      project.id,
    ),
    order: 1,
  };
  const firstMilestone = createProjectMilestone(
    { phaseId: first.id, title: "数学一轮", targetDate: "2026-06-30" },
    project.id,
    [first, second],
  );
  const secondMilestone = createProjectMilestone(
    { phaseId: second.id, title: "真题", targetDate: "2026-12-01" },
    project.id,
    [first, second],
  );
  assert.equal(
    currentProjectPhaseId(project.id, [first, second], [firstMilestone, secondMilestone]),
    first.id,
  );
  assert.equal(
    isMilestoneOverdue(firstMilestone, new Date("2026-07-01T08:00:00+08:00")),
    true,
  );
  assert.equal(
    currentProjectPhaseId(project.id, [first, second], [
      { ...firstMilestone, completedAt: "2026-06-20T08:00:00.000Z" },
      secondMilestone,
    ]),
    second.id,
  );
});

test("progress summary freezes automatic facts", () => {
  const project = createProject({
    title: "考研",
    startedOn: "2026-11-20",
    status: "active",
  });
  const event = { ...series(), projectId: project.id };
  const summary = buildProjectAutoSummary({
    project,
    events: [event],
    projectMilestones: [],
    projectUpdates: [],
    projectFocusRuns: [],
    date: "2026-11-22",
    now: new Date("2026-11-23T08:00:00+08:00"),
  });
  assert.equal(summary.scheduleCompleted, 3);
  const update = createProjectUpdate(
    {
      date: "2026-11-22",
      summary: "阶段完成",
      reflection: "状态不错",
      nextSteps: "继续复习",
      autoSummary: summary,
    },
    project.id,
  );
  const edited = createProjectUpdate(
    {
      date: "2026-11-22",
      summary: "修改正文",
      autoSummary: { scheduleCompleted: 99 },
    },
    project.id,
    update,
  );
  assert.equal(edited.autoSummary.scheduleCompleted, 3);
});

test("project focus runs settle idempotently and preserve ownership on move", () => {
  const runs = settleProjectFocusRun([], {
    sessionId: "session-1",
    projectId: "p1",
    flowId: "flow-1",
    flowTitle: "晚间学习",
    startedAt: "2026-11-20T12:00:00.000Z",
    settledAt: "2026-11-20T12:50:00.000Z",
    additionalSeconds: 1500,
    dailySeconds: [{ date: "2026-11-20", seconds: 1500 }],
    completed: true,
  });
  const again = settleProjectFocusRun(runs, {
    sessionId: "session-2",
    projectId: "p2",
    startedAt: "2026-11-21T12:00:00.000Z",
    settledAt: "2026-11-21T13:00:00.000Z",
    additionalSeconds: 900,
    dailySeconds: [{ date: "2026-11-21", seconds: 900 }],
    completed: true,
  });
  assert.equal(projectFocusTotal(again, "p1"), 1500);
  assert.equal(projectFocusTotal(again, "p2"), 900);
  assert.deepEqual(
    distributeFocusSeconds(90, "2026-11-20T23:59:30+08:00", "2026-11-21T00:00:30+08:00"),
    [
      { date: "2026-11-20", seconds: 45 },
      { date: "2026-11-21", seconds: 45 },
    ],
  );
});

test("v7 data and backups migrate to v8 without losing existing projects", () => {
  const storage = {
    values: new Map(),
    getItem(key) { return this.values.get(key) ?? null; },
    setItem(key, value) { this.values.set(key, String(value)); },
  };
  storage.setItem(
    "daily-route.storage.v1",
    JSON.stringify({
      version: 7,
      events: [],
      categories: [],
      projects: [{ id: "p1", title: "旧项目", startedOn: "2026-01-01", status: "active" }],
      projectUpdates: [{ id: "u1", projectId: "p1", date: "2026-01-02", title: "", content: "旧进展" }],
    }),
  );
  const state = readWebState(storage);
  assert.equal(state.projects[0].title, "旧项目");
  assert.equal(state.projectUpdates[0].summary, "旧进展");
  assert.deepEqual(state.projectPhases, []);
  assert.deepEqual(state.projectMilestones, []);
  assert.deepEqual(state.projectFocusRuns, []);
});

test("v8 backup round trips project plans and focus summaries", () => {
  const project = createProject({
    title: "项目",
    startedOn: "2026-01-01",
    status: "active",
  });
  const normalized = normalizeProjectState({
    projects: [project],
    projectPhases: [{ id: "phase", projectId: project.id, title: "阶段", order: 0 }],
    projectMilestones: [{ id: "milestone", projectId: project.id, phaseId: "phase", title: "节点", targetDate: "2026-12-01" }],
    projectFocusRuns: [{ id: "run", sessionId: "run", projectId: project.id, startedAt: "2026-11-01T00:00:00Z", focusSeconds: 60 }],
  });
  const backup = createBackup([], {
    appVersion: "0.7.1",
    ...normalized,
  });
  assert.equal(backup.version, BACKUP_VERSION);
  const parsed = parseBackup(JSON.stringify(backup));
  assert.equal(parsed.projectPhases.length, 1);
  assert.equal(parsed.projectMilestones.length, 1);
  assert.equal(parsed.projectFocusRuns[0].focusSeconds, 60);
});
