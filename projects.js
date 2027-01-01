import { addDays, isISODate } from "./date-utils.js";
import { completedScheduleOccurrencesBetween, createId } from "./schedule.js";

export const PROJECT_STATUSES = Object.freeze(["active", "completed"]);
export const PROJECT_TEXT_MAX = 5000;

function cleanText(value, maximum = 500) {
  return typeof value === "string" ? value.trim().slice(0, maximum) : "";
}

function timestamp(value) {
  return typeof value === "string" && !Number.isNaN(Date.parse(value))
    ? value
    : new Date().toISOString();
}

function validId(value) {
  return typeof value === "string" && value ? value : "";
}

export function emptyProjectState() {
  return {
    projects: [],
    projectUpdates: [],
    projectPhases: [],
    projectMilestones: [],
    projectFocusRuns: [],
  };
}

export function normalizeProjects(rawProjects) {
  const projects = [];
  const seen = new Set();
  for (const raw of Array.isArray(rawProjects) ? rawProjects : []) {
    if (!raw || typeof raw !== "object") continue;
    const id = validId(raw.id) || createId();
    const title = cleanText(raw.title, 80);
    if (!title || seen.has(id)) continue;
    seen.add(id);
    const createdAt = timestamp(raw.createdAt);
    projects.push({
      id,
      title,
      description: cleanText(raw.description, 500),
      startedOn: isISODate(raw.startedOn) ? raw.startedOn : createdAt.slice(0, 10),
      status: PROJECT_STATUSES.includes(raw.status) ? raw.status : "active",
      createdAt,
      updatedAt: timestamp(raw.updatedAt ?? createdAt),
    });
  }
  return projects.sort(
    (left, right) =>
      Number(left.status === "completed") - Number(right.status === "completed") ||
      right.updatedAt.localeCompare(left.updatedAt),
  );
}

function normalizeAutoSummary(raw) {
  if (!raw || typeof raw !== "object") return null;
  const todos = (Array.isArray(raw.todos) ? raw.todos : [])
    .map((item) => cleanText(item, 80))
    .filter(Boolean);
  const milestones = (Array.isArray(raw.milestones) ? raw.milestones : [])
    .map((item) => cleanText(item, 80))
    .filter(Boolean);
  const checkins = (Array.isArray(raw.checkins) ? raw.checkins : [])
    .map((item) => ({
      title: cleanText(item?.title, 80),
      count: Math.max(0, Math.floor(Number(item?.count) || 0)),
    }))
    .filter((item) => item.title && item.count > 0);
  return {
    startDate: isISODate(raw.startDate) ? raw.startDate : null,
    endDate: isISODate(raw.endDate) ? raw.endDate : null,
    scheduleCompleted: Math.max(0, Math.floor(Number(raw.scheduleCompleted) || 0)),
    scheduleSkipped: Math.max(0, Math.floor(Number(raw.scheduleSkipped) || 0)),
    todos,
    checkins,
    milestones,
    focusRuns: Math.max(0, Math.floor(Number(raw.focusRuns) || 0)),
    focusSeconds: Math.max(0, Math.floor(Number(raw.focusSeconds) || 0)),
  };
}

export function normalizeProjectUpdates(rawUpdates, projects = null) {
  const projectIds = projects ? new Set(projects.map((item) => item.id)) : null;
  const updates = [];
  const seen = new Set();
  for (const raw of Array.isArray(rawUpdates) ? rawUpdates : []) {
    if (!raw || typeof raw !== "object" || !isISODate(raw.date)) continue;
    const id = validId(raw.id) || createId();
    const projectId = validId(raw.projectId);
    const summary = cleanText(raw.summary ?? raw.content, PROJECT_TEXT_MAX);
    if (seen.has(id) || !projectId || (projectIds && !projectIds.has(projectId)) || !summary) {
      continue;
    }
    seen.add(id);
    const createdAt = timestamp(raw.createdAt);
    updates.push({
      id,
      projectId,
      date: raw.date,
      title: cleanText(raw.title, 80),
      summary,
      reflection: cleanText(raw.reflection, PROJECT_TEXT_MAX),
      nextSteps: cleanText(raw.nextSteps, PROJECT_TEXT_MAX),
      autoSummary: normalizeAutoSummary(raw.autoSummary),
      createdAt,
      updatedAt: timestamp(raw.updatedAt ?? createdAt),
    });
  }
  return updates.sort(
    (left, right) => right.date.localeCompare(left.date) || right.createdAt.localeCompare(left.createdAt),
  );
}

export function normalizeProjectPhases(rawPhases, projects = null) {
  const projectIds = projects ? new Set(projects.map((item) => item.id)) : null;
  const phases = [];
  const seen = new Set();
  for (const raw of Array.isArray(rawPhases) ? rawPhases : []) {
    const projectId = validId(raw?.projectId);
    const title = cleanText(raw?.title, 80);
    const id = validId(raw?.id) || createId();
    if (!title || !projectId || seen.has(id) || (projectIds && !projectIds.has(projectId))) {
      continue;
    }
    seen.add(id);
    const createdAt = timestamp(raw.createdAt);
    phases.push({
      id,
      projectId,
      title,
      description: cleanText(raw.description, 500),
      startDate: isISODate(raw.startDate) ? raw.startDate : null,
      endDate: isISODate(raw.endDate) ? raw.endDate : null,
      order: Number.isInteger(Number(raw.order)) ? Number(raw.order) : phases.length,
      createdAt,
      updatedAt: timestamp(raw.updatedAt ?? createdAt),
    });
  }
  return phases.sort(
    (left, right) =>
      left.projectId.localeCompare(right.projectId) ||
      left.order - right.order ||
      left.createdAt.localeCompare(right.createdAt),
  );
}

export function normalizeProjectMilestones(rawMilestones, projects = null, phases = []) {
  const projectIds = projects ? new Set(projects.map((item) => item.id)) : null;
  const phaseMap = new Map(phases.map((item) => [item.id, item]));
  const milestones = [];
  const seen = new Set();
  for (const raw of Array.isArray(rawMilestones) ? rawMilestones : []) {
    const id = validId(raw?.id) || createId();
    const projectId = validId(raw?.projectId);
    const title = cleanText(raw?.title, 80);
    const phaseId = validId(raw?.phaseId);
    if (
      !title || !isISODate(raw?.targetDate) || !projectId || seen.has(id) ||
      (projectIds && !projectIds.has(projectId)) ||
      (phaseId && phaseMap.get(phaseId)?.projectId !== projectId)
    ) {
      continue;
    }
    seen.add(id);
    const createdAt = timestamp(raw.createdAt);
    milestones.push({
      id,
      projectId,
      phaseId: phaseId || null,
      title,
      targetDate: raw.targetDate,
      completionCriteria: cleanText(raw.completionCriteria, 1000),
      completedAt:
        raw.completedAt && !Number.isNaN(Date.parse(raw.completedAt))
          ? raw.completedAt
          : null,
      createdAt,
      updatedAt: timestamp(raw.updatedAt ?? createdAt),
    });
  }
  return milestones.sort(
    (left, right) => left.targetDate.localeCompare(right.targetDate) || left.createdAt.localeCompare(right.createdAt),
  );
}

function normalizeDailySeconds(raw) {
  const byDate = new Map();
  for (const item of Array.isArray(raw) ? raw : []) {
    const seconds = Math.max(0, Math.floor(Number(item?.seconds) || 0));
    if (isISODate(item?.date) && seconds > 0) {
      byDate.set(item.date, (byDate.get(item.date) ?? 0) + seconds);
    }
  }
  return [...byDate.entries()]
    .map(([date, seconds]) => ({ date, seconds }))
    .sort((left, right) => left.date.localeCompare(right.date));
}

export function normalizeProjectFocusRuns(rawRuns, projects = null) {
  const projectIds = projects ? new Set(projects.map((item) => item.id)) : null;
  const runs = [];
  const seen = new Set();
  for (const raw of Array.isArray(rawRuns) ? rawRuns : []) {
    const id = validId(raw?.id) || validId(raw?.sessionId) || createId();
    const projectId = validId(raw?.projectId);
    if (!projectId || seen.has(id) || (projectIds && !projectIds.has(projectId))) continue;
    seen.add(id);
    runs.push({
      id,
      sessionId: validId(raw.sessionId) || id,
      projectId,
      flowId: validId(raw.flowId) || null,
      flowTitle: cleanText(raw.flowTitle, 40) || "周期专注",
      startedAt: timestamp(raw.startedAt),
      settledAt: raw.settledAt ? timestamp(raw.settledAt) : null,
      completed: raw.completed === true,
      endedEarly: raw.endedEarly === true,
      focusSeconds: Math.max(0, Math.floor(Number(raw.focusSeconds) || 0)),
      dailySeconds: normalizeDailySeconds(raw.dailySeconds),
    });
  }
  return runs.sort((left, right) => right.startedAt.localeCompare(left.startedAt));
}

export function normalizeProjectState(raw = {}) {
  const projects = normalizeProjects(raw.projects);
  const projectPhases = normalizeProjectPhases(raw.projectPhases, projects);
  return {
    projects,
    projectUpdates: normalizeProjectUpdates(raw.projectUpdates, projects),
    projectPhases,
    projectMilestones: normalizeProjectMilestones(raw.projectMilestones, projects, projectPhases),
    projectFocusRuns: normalizeProjectFocusRuns(raw.projectFocusRuns, projects),
  };
}

export function createProject(input, existing = null, now = new Date()) {
  const title = cleanText(input?.title, 80);
  if (!title || !isISODate(input?.startedOn)) return null;
  return {
    id: existing?.id ?? createId(),
    title,
    description: cleanText(input.description, 500),
    startedOn: input.startedOn,
    status: PROJECT_STATUSES.includes(input.status) ? input.status : "active",
    createdAt: existing?.createdAt ?? now.toISOString(),
    updatedAt: now.toISOString(),
  };
}

export function createProjectPhase(input, projectId, existing = null) {
  const title = cleanText(input?.title, 80);
  if (
    !title ||
    !projectId ||
    !isISODate(input?.startDate) ||
    !isISODate(input?.endDate) ||
    input.endDate < input.startDate
  ) return null;
  const now = new Date().toISOString();
  return {
    id: existing?.id ?? createId(),
    projectId,
    title,
    description: cleanText(input.description, 500),
    startDate: input.startDate,
    endDate: input.endDate,
    order: existing?.order ?? 0,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}

export function createProjectMilestone(input, projectId, phases, existing = null) {
  const title = cleanText(input?.title, 80);
  if (!title || !isISODate(input?.targetDate) || !projectId) return null;
  const phase = phases.find((item) => item.id === input.phaseId);
  const now = new Date().toISOString();
  return {
    id: existing?.id ?? createId(),
    projectId,
    phaseId: phase?.projectId === projectId ? phase.id : null,
    title,
    targetDate: input.targetDate,
    completionCriteria: cleanText(input.completionCriteria, 1000),
    completedAt: existing?.completedAt ?? null,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}

export function currentProjectPhaseId(projectId, phases, milestones) {
  for (const phase of phases
    .filter((item) => item.projectId === projectId)
    .sort((left, right) =>
      (left.startDate ?? "9999-12-31").localeCompare(
        right.startDate ?? "9999-12-31",
      ) || left.order - right.order,
    )) {
    const items = milestones.filter((item) => item.phaseId === phase.id);
    if (items.length === 0 || items.some((item) => !item.completedAt)) return phase.id;
  }
  return null;
}

export function isPhaseOverdue(phase, milestones, today = new Date()) {
  if (!phase?.endDate) return false;
  const items = milestones.filter((item) => item.phaseId === phase.id);
  if (items.length > 0 && items.every((item) => item.completedAt)) return false;
  const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  return phase.endDate < iso;
}

export function validateProjectPhaseSchedule(
  phases,
  projectId,
  candidate,
  projectStartedOn,
) {
  if (candidate.startDate < projectStartedOn) {
    return "阶段开始日期不能早于项目开始日期";
  }
  const siblings = phases.filter(
    (item) => item.projectId === projectId && item.id !== candidate.id,
  );
  if (
    siblings.some(
      (item) =>
        item.startDate &&
        item.endDate &&
        candidate.startDate <= item.endDate &&
        candidate.endDate >= item.startDate,
    )
  ) {
    return "阶段日期不能与其他阶段重叠";
  }
  const sorted = [...siblings, candidate].sort((left, right) =>
    left.startDate.localeCompare(right.startDate),
  );
  for (let index = 1; index < sorted.length; index += 1) {
    if (
      sorted[index - 1].endDate &&
      sorted[index].startDate < sorted[index - 1].endDate
    ) {
      return "阶段必须按日期顺序连续安排";
    }
  }
  return null;
}

export function isMilestoneOverdue(milestone, today = new Date()) {
  if (!milestone || milestone.completedAt) return false;
  const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  return milestone.targetDate < iso;
}

export function createProjectUpdate(input, projectId, existing = null, now = new Date()) {
  const summary = cleanText(input?.summary ?? input?.content, PROJECT_TEXT_MAX);
  if (!summary || !isISODate(input?.date) || !projectId) return null;
  return {
    id: existing?.id ?? createId(),
    projectId,
    date: input.date,
    title: cleanText(input.title, 80),
    summary,
    reflection: cleanText(input.reflection, PROJECT_TEXT_MAX),
    nextSteps: cleanText(input.nextSteps, PROJECT_TEXT_MAX),
    autoSummary: existing ? existing.autoSummary ?? null : input.autoSummary ?? null,
    createdAt: existing?.createdAt ?? now.toISOString(),
    updatedAt: now.toISOString(),
  };
}

function localDate(timestampValue) {
  const date = new Date(timestampValue);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function buildProjectAutoSummary({
  project,
  events,
  projectMilestones,
  projectUpdates,
  projectFocusRuns,
  date,
  now = new Date(),
}) {
  const previous = projectUpdates
    .filter((item) => item.projectId === project.id && item.date < date)
    .sort((left, right) => right.date.localeCompare(left.date))[0];
  const startDate = previous ? addDays(previous.date, 1) : project.startedOn;
  if (startDate > date) return null;
  const members = events.filter((item) => item.projectId === project.id);
  const completedSchedule = completedScheduleOccurrencesBetween(
    members.filter((item) => item.kind === "schedule"),
    startDate,
    date,
    now,
  );
  let scheduleSkipped = 0;
  for (const activity of members.filter((item) => item.kind === "schedule")) {
    scheduleSkipped += (activity.skippedOccurrences ?? []).filter((item) => {
      const skipDate = localDate(item.skippedAt);
      return skipDate >= startDate && skipDate <= date;
    }).length;
  }
  const todos = members
    .filter((item) => item.kind === "todo" && item.completedAt &&
      localDate(item.completedAt) >= startDate && localDate(item.completedAt) <= date)
    .map((item) => item.title);
  const checkins = [];
  for (const item of members.filter((item) => item.kind === "checkin")) {
    const count = item.checkInDates.filter((day) => day >= startDate && day <= date).length;
    if (count > 0) checkins.push({ title: item.title, count });
  }
  const milestones = projectMilestones
    .filter((item) => item.projectId === project.id && item.completedAt &&
      localDate(item.completedAt) >= startDate && localDate(item.completedAt) <= date)
    .map((item) => item.title);
  const runs = projectFocusRuns.filter((item) => item.projectId === project.id &&
    item.settledAt && localDate(item.settledAt) >= startDate && localDate(item.settledAt) <= date);
  return {
    startDate,
    endDate: date,
    scheduleCompleted: completedSchedule.length,
    scheduleSkipped,
    todos,
    checkins,
    milestones,
    focusRuns: runs.length,
    focusSeconds: runs.reduce((total, item) => total + item.focusSeconds, 0),
  };
}

export function projectSummaryText(summary) {
  if (!summary) return "没有可汇总的期间活动。";
  const parts = [];
  if (summary.scheduleCompleted) parts.push(`定期发生 ${summary.scheduleCompleted} 次`);
  if (summary.scheduleSkipped) parts.push(`跳过 ${summary.scheduleSkipped} 次`);
  if (summary.todos.length) parts.push(`完成待办：${summary.todos.join("、")}`);
  if (summary.checkins.length) parts.push(summary.checkins.map((item) => `${item.title}完成 ${item.count} 次`).join("、"));
  if (summary.milestones.length) parts.push(`完成里程碑：${summary.milestones.join("、")}`);
  if (summary.focusRuns) parts.push(`启动周期专注 ${summary.focusRuns} 次`);
  if (summary.focusSeconds) parts.push(`实际专注 ${Math.floor(summary.focusSeconds / 60)} 分钟`);
  return parts.length ? parts.join("；") : "这段时间没有完成或跳过记录。";
}

export function projectFocusTotal(runs, projectId) {
  return runs.filter((item) => item.projectId === projectId && item.settledAt)
    .reduce((total, item) => total + item.focusSeconds, 0);
}

export function settleProjectFocusRun(
  runs,
  {
    sessionId,
    projectId,
    flowId = null,
    flowTitle = "周期专注",
    startedAt,
    settledAt = null,
    additionalSeconds = 0,
    dailySeconds = [],
    completed = false,
    endedEarly = false,
  },
  existing = runs.find((item) => item.sessionId === sessionId),
) {
  const added = Math.max(0, Math.floor(additionalSeconds));
  const dailyMap = new Map(
    (existing?.dailySeconds ?? []).map((item) => [item.date, item.seconds]),
  );
  for (const item of normalizeDailySeconds(dailySeconds)) {
    dailyMap.set(item.date, (dailyMap.get(item.date) ?? 0) + item.seconds);
  }
  const record = {
    id: existing?.id ?? createId(),
    sessionId,
    projectId,
    flowId,
    flowTitle,
    startedAt: existing?.startedAt ?? startedAt,
    settledAt,
    completed: completed || existing?.completed === true,
    endedEarly: endedEarly || existing?.endedEarly === true,
    focusSeconds: (existing?.focusSeconds ?? 0) + added,
    dailySeconds: [...dailyMap.entries()]
      .map(([date, seconds]) => ({ date, seconds }))
      .sort((left, right) => left.date.localeCompare(right.date)),
  };
  return existing
    ? runs.map((item) => (item.sessionId === sessionId ? record : item))
    : [...runs, record];
}

export function distributeFocusSeconds(seconds, startedAt, endedAt) {
  const total = Math.max(0, Math.floor(seconds));
  if (total === 0) return [];
  const start = new Date(startedAt);
  const end = new Date(endedAt);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return [];
  }
  const first = localDate(start);
  const last = localDate(end);
  if (first === last) return [{ date: first, seconds: total }];
  const days = [];
  for (let date = first; date <= last; date = addDays(date, 1)) {
    days.push(date);
  }
  const each = Math.floor(total / days.length);
  let remainder = total - each * days.length;
  return days.map((date) => {
    const extra = remainder > 0 ? 1 : 0;
    remainder -= extra;
    return { date, seconds: each + extra };
  }).filter((item) => item.seconds > 0);
}
