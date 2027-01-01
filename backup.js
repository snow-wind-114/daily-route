import {
  emptyCategories,
  normalizeActivities,
  normalizeCategories,
} from "./activities.js";
import { emptyFocusState, normalizeFocusState } from "./focus.js";
import {
  normalizeReviewEntries,
  normalizeReviewReminder,
} from "./review.js";
import { normalizeProjectState } from "./projects.js";

export const BACKUP_FORMAT = "daily-route-backup";
export const BACKUP_VERSION = 9;
export const SUPPORTED_BACKUP_VERSIONS = Object.freeze([
  1, 2, 3, 4, 5, 6, 7, 8, 9,
]);

export function createBackup(
  events,
  {
    appVersion = "0.7.0",
    categories = emptyCategories(),
    yearMigrationCompletedFor = new Date().getFullYear(),
    reviewEntries = [],
    reviewReminder = normalizeReviewReminder(),
    focusProjects = [],
    focusFlows = [],
    focusQuotes = [],
    focusWallpapers = [],
    projects = [],
    projectUpdates = [],
    projectPhases = [],
    projectMilestones = [],
    projectFocusRuns = [],
    now = new Date(),
  } = {},
) {
  const normalizedEvents = normalizeActivities(events);
  const normalizedReviews = normalizeReviewEntries(reviewEntries);
  const focus = normalizeFocusState({
    focusProjects,
    focusFlows,
    focusQuotes,
    focusWallpapers,
    focusPassword: null,
  });
  const projectState = normalizeProjectState({
    projects,
    projectUpdates,
    projectPhases,
    projectMilestones,
    projectFocusRuns,
  });
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    appVersion,
    exportedAt: now.toISOString(),
    eventCount: normalizedEvents.length,
    yearMigrationCompletedFor: Number(yearMigrationCompletedFor),
    categories: normalizeCategories(categories),
    events: normalizedEvents,
    reviewCount: normalizedReviews.length,
    reviewEntries: normalizedReviews,
    reviewReminder: normalizeReviewReminder(reviewReminder),
    focusProjectCount: focus.focusProjects.length,
    focusProjects: focus.focusProjects,
    focusFlows: focus.focusFlows,
    focusQuotes: focus.focusQuotes,
    focusWallpapers: focus.focusWallpapers,
    projectCount: projectState.projects.length,
    projects: projectState.projects,
    projectUpdateCount: projectState.projectUpdates.length,
    projectUpdates: projectState.projectUpdates,
    projectPhaseCount: projectState.projectPhases.length,
    projectPhases: projectState.projectPhases,
    projectMilestoneCount: projectState.projectMilestones.length,
    projectMilestones: projectState.projectMilestones,
    projectFocusRunCount: projectState.projectFocusRuns.length,
    projectFocusRuns: projectState.projectFocusRuns,
  };
}

export function parseBackup(text) {
  let payload;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new Error("备份文件不是有效的 JSON");
  }

  if (
    !payload ||
    payload.format !== BACKUP_FORMAT ||
    !SUPPORTED_BACKUP_VERSIONS.includes(payload.version) ||
    !Array.isArray(payload.events)
  ) {
    throw new Error("备份文件格式或版本不受支持");
  }
  const migrateFromV5 = payload.version < 6;
  const projectState =
    Number(payload.version) >= 7
      ? normalizeProjectState(payload)
      : normalizeProjectState({});
  const projectIds = new Set(projectState.projects.map((item) => item.id));
  const phaseIds = new Set(projectState.projectPhases.map((item) => item.id));
  if (
    payload.projectPhaseCount !== undefined &&
    Number(payload.projectPhaseCount) !== projectState.projectPhases.length
  ) throw new Error("备份项目阶段数量校验失败");
  if (
    payload.projectMilestoneCount !== undefined &&
    Number(payload.projectMilestoneCount) !== projectState.projectMilestones.length
  ) throw new Error("备份项目里程碑数量校验失败");
  if (
    payload.projectFocusRunCount !== undefined &&
    Number(payload.projectFocusRunCount) !== projectState.projectFocusRuns.length
  ) throw new Error("备份项目专注数量校验失败");
  const events = normalizeActivities(payload.events).map((activity) => ({
    ...activity,
    categoryId: migrateFromV5 ? null : activity.categoryId,
    projectId:
      Number(payload.version) >= 7 && projectIds.has(activity.projectId)
        ? activity.projectId
        : null,
    projectPhaseId:
      phaseIds.has(activity.projectPhaseId)
        ? activity.projectPhaseId
        : null,
  }));
  if (events.length !== payload.events.length) {
    throw new Error("备份中包含无法识别的活动");
  }

  if (
    payload.eventCount !== undefined &&
    payload.eventCount !== events.length
  ) {
    throw new Error("备份活动数量校验失败");
  }

  const year = Number(payload.yearMigrationCompletedFor);
  const reviewEntries = normalizeReviewEntries(payload.reviewEntries);
  if (
    payload.reviewCount !== undefined &&
    Number(payload.reviewCount) !== reviewEntries.length
  ) {
    throw new Error("备份回顾数量校验失败");
  }
  const focus = migrateFromV5
    ? emptyFocusState()
    : normalizeFocusState({
        ...payload,
        focusPassword: null,
      });
  if (
    payload.focusProjectCount !== undefined &&
    Number(payload.focusProjectCount) !== focus.focusProjects.length
  ) {
    throw new Error("备份专注项目数量校验失败");
  }
  if (
    payload.projectCount !== undefined &&
    Number(payload.projectCount) !== projectState.projects.length
  ) {
    throw new Error("备份长期项目数量校验失败");
  }
  if (
    payload.projectUpdateCount !== undefined &&
    Number(payload.projectUpdateCount) !==
      projectState.projectUpdates.length
  ) {
    throw new Error("备份项目进展数量校验失败");
  }
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    sourceVersion: payload.version,
    appVersion:
      typeof payload.appVersion === "string" ? payload.appVersion : "",
    exportedAt:
      typeof payload.exportedAt === "string" ? payload.exportedAt : "",
    eventCount: events.length,
    categories: migrateFromV5
      ? emptyCategories()
      : normalizeCategories(
          payload.categories === undefined ? [] : payload.categories,
        ),
    yearMigrationCompletedFor:
      Number.isInteger(year) && year >= 1900
        ? year
        : new Date().getFullYear(),
    events,
    reviewCount: reviewEntries.length,
    reviewEntries,
    reviewReminder: normalizeReviewReminder(payload.reviewReminder),
    ...focus,
    ...projectState,
  };
}

export function summarizeEvents(events) {
  const active = events.filter((event) => !event.archivedAt);
  return {
    eventCount: events.length,
    scheduleCount: events.filter((event) => event.kind === "schedule").length,
    todoCount: events.filter((event) => event.kind === "todo").length,
    checkinCount: events.filter((event) => event.kind === "checkin").length,
    notificationCount: active.filter(
      (event) => event.reminderMode === "notification",
    ).length,
    alarmCount: active.filter(
      (event) => event.reminderMode === "alarm",
    ).length,
    pausedCount: active.filter((event) =>
      event.pauses?.some((pause) => pause.endDate === null),
    ).length,
    overrideCount: events.reduce(
      (total, event) => total + (event.occurrenceOverrides?.length ?? 0),
      0,
    ),
  };
}
