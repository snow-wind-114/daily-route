import test from "node:test";
import assert from "node:assert/strict";
import {
  BACKUP_VERSION,
  createBackup,
  parseBackup,
} from "../backup.js";
import {
  NATIVE_STORAGE_VERSION,
  readWebState,
  writeWebState,
} from "../app-state.js";
import {
  createProject,
  createProjectUpdate,
  normalizeProjectState,
} from "../projects.js";
import {
  buildReviewActivitySnapshot,
  buildReviewMarkdown,
  buildReviewWorkbook,
} from "../review.js";
import {
  occurrencesBetween,
  previewScheduleEdit,
  seriesFromInput,
} from "../schedule.js";
import { createXlsx } from "../xlsx.js";
import { buildMigrationCopies } from "../year-migration.js";

function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
  };
}

function schedule(overrides = {}) {
  return seriesFromInput({
    title: "学习",
    date: "2026-11-01",
    startTime: "09:00",
    endTime: "10:00",
    repeatEvery: 1,
    repeatCount: 10,
    reminderMode: "none",
    reminderMinutesBefore: 5,
    notes: "",
    categoryId: null,
    projectId: "project-1",
    ...overrides,
  });
}

test("v0.7 previews single, future and whole-series edits", () => {
  const original = schedule();
  const single = previewScheduleEdit(
    [original],
    original.id,
    "2026-11-03",
    {
      title: "学习",
      date: "2026-11-03",
      startTime: "11:00",
      endTime: "12:00",
      repeatEvery: 1,
      repeatCount: 1,
      reminderMode: "none",
      reminderMinutesBefore: 5,
      notes: "",
      categoryId: null,
      projectId: "project-1",
    },
    "single",
  );
  assert.equal(single.changed.length, 1);
  assert.equal(
    occurrencesBetween(single.nextEvents, "2026-11-04", "2026-11-04")[0]
      .series.startTime,
    "09:00",
  );

  const future = previewScheduleEdit(
    [original],
    original.id,
    "2026-11-03",
    {
      title: "学习",
      date: "2026-11-03",
      startTime: "11:00",
      endTime: "12:00",
      repeatEvery: 1,
      repeatCount: 8,
      reminderMode: "none",
      reminderMinutesBefore: 5,
      notes: "",
      categoryId: null,
      projectId: "project-1",
    },
    "future",
  );
  assert.equal(
    occurrencesBetween(future.nextEvents, "2026-11-02", "2026-11-02")[0]
      .series.startTime,
    "09:00",
  );
  assert.equal(
    occurrencesBetween(future.nextEvents, "2026-11-05", "2026-11-05")[0]
      .series.startTime,
    "11:00",
  );

  const whole = previewScheduleEdit(
    [original],
    original.id,
    "2026-11-03",
    {
      title: "学习",
      date: "2026-11-01",
      startTime: "08:00",
      endTime: "09:00",
      repeatEvery: 1,
      repeatCount: 10,
      reminderMode: "none",
      reminderMinutesBefore: 5,
      notes: "",
      categoryId: null,
      projectId: "project-1",
    },
    "series",
  );
  assert.equal(
    occurrencesBetween(whole.nextEvents, "2026-11-01", "2026-11-01")[0]
      .series.startTime,
    "08:00",
  );
});

test("whole-series edit warns before discarding unmatched overrides", () => {
  const original = schedule();
  original.occurrenceOverrides.push({
    occurrenceDate: "2026-11-03",
    title: "学习",
    date: "2026-11-03",
    startTime: "11:00",
    endTime: "12:00",
    notes: "",
    reminderMode: "none",
    reminderMinutesBefore: 5,
    updatedAt: "2026-11-01T00:00:00.000Z",
  });
  const preview = previewScheduleEdit(
    [original],
    original.id,
    "2026-11-03",
    {
      title: "学习",
      date: "2026-11-01",
      startTime: "09:00",
      endTime: "10:00",
      repeatEvery: 3,
      repeatCount: 10,
      reminderMode: "none",
      reminderMinutesBefore: 5,
      notes: "",
      categoryId: null,
      projectId: "project-1",
    },
    "series",
  );
  assert.equal(preview.invalidOverrides.length, 1);
});

test("projects own progress and activities keep one project link", () => {
  const project = createProject({
    title: "考研",
    description: "全年推进",
    startedOn: "2026-01-01",
    status: "active",
  });
  const update = createProjectUpdate(
    { date: "2026-11-20", title: "阶段完成", content: "数学一轮结束" },
    project.id,
  );
  const normalized = normalizeProjectState({
    projects: [project],
    projectUpdates: [update],
  });
  assert.equal(normalized.projects.length, 1);
  assert.equal(normalized.projectUpdates.length, 1);
  assert.equal(schedule().projectId, "project-1");
});

test("v6 state migrates to v7 without losing activities", () => {
  const storage = memoryStorage();
  storage.setItem(
    "daily-route.storage.v1",
    JSON.stringify({
      version: 6,
      events: [schedule()],
      categories: [{ id: "cat", name: "学习" }],
      reviewEntries: [],
      reviewReminder: { enabled: false, time: "21:30" },
    }),
  );
  const state = readWebState(storage);
  assert.deepEqual(state.projects, []);
  assert.deepEqual(state.projectUpdates, []);
  assert.equal(state.events[0].projectId, null);
  writeWebState(state, storage);
  assert.equal(
    JSON.parse(storage.getItem("daily-route.storage.v1")).version,
    NATIVE_STORAGE_VERSION,
  );
});

test("v7 backup and year migration preserve project relationships", () => {
  const project = createProject({
    title: "研究生计划",
    startedOn: "2026-01-01",
    status: "active",
  });
  const event = { ...schedule(), projectId: project.id };
  const backupData = createBackup([event], {
    appVersion: "0.7.0",
    projects: [project],
    projectUpdates: [],
  });
  assert.equal(backupData.version, BACKUP_VERSION);
  const parsed = parseBackup(JSON.stringify(backupData));
  assert.equal(parsed.events[0].projectId, project.id);
  assert.equal(parsed.projects[0].id, project.id);
  const copied = buildMigrationCopies(
    [{ ...event, year: 2026, date: "2026-11-01" }],
    [event.id],
    2027,
  );
  assert.equal(copied[0].projectId, project.id);
});

test("XLSX workbook contains review sheets and project progress", () => {
  const project = createProject({
    title: "考研",
    startedOn: "2026-01-01",
    status: "active",
  });
  const update = createProjectUpdate(
    { date: "2026-11-20", title: "复盘", content: "完成一轮" },
    project.id,
  );
  const activity = { ...schedule(), projectId: project.id };
  const entry = {
    date: "2026-11-20",
    summary: "今天完成学习",
    reflection: "有进步",
    inspiration: "明日继续",
    activitySnapshot: buildReviewActivitySnapshot(
      [activity],
      "2026-11-20",
      [project],
    ),
    createdAt: "2026-11-20T12:00:00.000Z",
    updatedAt: "2026-11-20T12:00:00.000Z",
  };
  const workbook = buildReviewWorkbook(
    [entry],
    {
      startDate: "2026-11-16",
      endDate: "2026-11-22",
      title: "测试回顾",
      projects: [project],
      projectUpdates: [update],
    },
  );
  assert.deepEqual(
    workbook.sheets.map((sheet) => sheet.name),
    ["概览", "每日回顾", "活动明细", "项目计划", "项目进展"],
  );
  assert.equal(
    buildReviewMarkdown([entry], {
      startDate: "2026-11-16",
      endDate: "2026-11-22",
      projects: [project],
      projectUpdates: [update],
    }).includes("长期项目进展"),
    true,
  );
  const bytes = createXlsx(workbook.sheets);
  assert.equal(Buffer.from(bytes).subarray(0, 4).toString("hex"), "504b0304");
  assert.equal(Buffer.from(bytes).includes(Buffer.from("每日回顾")), true);
  assert.equal(Buffer.from(bytes).includes(Buffer.from("项目进展")), true);
});
