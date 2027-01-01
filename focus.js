import {
  createPasswordRecord,
  normalizePasswordRecord,
  PASSWORD_ITERATIONS,
  verifyPasswordRecord,
} from "./account.js";
import { createId } from "./schedule.js";

export const FOCUS_PROJECT_TYPES = Object.freeze(["focus", "rest"]);
export const FOCUS_SESSION_STORAGE_KEY = "daily-route.focus-session.v1";
export const FOCUS_PROJECT_MAX_MINUTES = 240;
export const FOCUS_FLOW_MAX_STEPS = 20;
export const FOCUS_MAX_WALLPAPERS = 12;

function cleanText(value, maximum = 500) {
  return typeof value === "string" ? value.trim().slice(0, maximum) : "";
}

function nonNegativeInteger(value) {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0
    ? Math.floor(number)
    : 0;
}

function validTimestamp(value, fallback) {
  return typeof value === "string" && !Number.isNaN(Date.parse(value))
    ? value
    : fallback;
}

function localDateKey(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export function normalizeFocusHistory(raw) {
  if (!Array.isArray(raw)) {
    return [];
  }
  const byDate = new Map();
  for (const item of raw) {
    const date = typeof item?.date === "string" ? item.date : "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      continue;
    }
    const parsed = new Date(`${date}T12:00:00`);
    if (
      Number.isNaN(parsed.getTime()) ||
      localDateKey(parsed) !== date
    ) {
      continue;
    }
    const current = byDate.get(date) ?? {
      date,
      seconds: 0,
      completedRuns: 0,
    };
    current.seconds += nonNegativeInteger(item.seconds);
    current.completedRuns += nonNegativeInteger(item.completedRuns);
    byDate.set(date, current);
  }
  return [...byDate.values()]
    .filter((item) => item.seconds > 0 || item.completedRuns > 0)
    .sort((left, right) => left.date.localeCompare(right.date));
}

function addFocusHistory(raw, date, seconds, completed) {
  const history = normalizeFocusHistory(raw);
  const day = history.find((item) => item.date === date);
  if (day) {
    day.seconds += seconds;
    day.completedRuns += completed ? 1 : 0;
  } else {
    history.push({
      date,
      seconds,
      completedRuns: completed ? 1 : 0,
    });
  }
  return history;
}

export function emptyFocusState() {
  return {
    focusProjects: [],
    focusFlows: [],
    focusQuotes: [],
    focusWallpapers: [],
    focusPassword: null,
  };
}

export function normalizeFocusProject(raw) {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const title = cleanText(raw.title, 40);
  const type = FOCUS_PROJECT_TYPES.includes(raw.type)
    ? raw.type
    : "focus";
  const durationMinutes = Math.floor(Number(raw.durationMinutes));
  if (
    !title ||
    !Number.isInteger(durationMinutes) ||
    durationMinutes < 1 ||
    durationMinutes > FOCUS_PROJECT_MAX_MINUTES
  ) {
    return null;
  }
  const now = new Date().toISOString();
  return {
    id: typeof raw.id === "string" && raw.id ? raw.id : createId(),
    title,
    type,
    durationMinutes,
    notes: cleanText(raw.notes),
    accumulatedSeconds: nonNegativeInteger(raw.accumulatedSeconds),
    completedRuns: nonNegativeInteger(raw.completedRuns),
    dailyHistory: normalizeFocusHistory(raw.dailyHistory),
    lastUsedAt:
      typeof raw.lastUsedAt === "string" &&
      !Number.isNaN(Date.parse(raw.lastUsedAt))
        ? raw.lastUsedAt
        : null,
    createdAt: validTimestamp(raw.createdAt, now),
    updatedAt: validTimestamp(raw.updatedAt, now),
  };
}

export function normalizeFocusProjects(raw) {
  if (!Array.isArray(raw)) {
    return [];
  }
  const seen = new Set();
  return raw
    .map(normalizeFocusProject)
    .filter((project) => {
      if (!project || seen.has(project.id)) {
        return false;
      }
      seen.add(project.id);
      return true;
    });
}

export function normalizeFocusFlow(raw, projects) {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const title = cleanText(raw.title, 40);
  const projectMap = new Map(
    projects.map((project) => [project.id, project]),
  );
  const steps = [];
  for (const rawStep of Array.isArray(raw.steps) ? raw.steps : []) {
    const project = projectMap.get(rawStep?.projectId);
    const durationMinutes = Math.floor(Number(rawStep?.durationMinutes));
    if (
      !project ||
      !Number.isInteger(durationMinutes) ||
      durationMinutes < 1 ||
      durationMinutes > FOCUS_PROJECT_MAX_MINUTES
    ) {
      continue;
    }
    steps.push({
      projectId: project.id,
      durationMinutes,
    });
    if (steps.length >= FOCUS_FLOW_MAX_STEPS) {
      break;
    }
  }
  if (!title || steps.length === 0) {
    return null;
  }
  const now = new Date().toISOString();
  return {
    id: typeof raw.id === "string" && raw.id ? raw.id : createId(),
    title,
    notes: cleanText(raw.notes),
    projectId:
      typeof raw.projectId === "string" && raw.projectId
        ? raw.projectId
        : null,
    projectPhaseId:
      typeof raw.projectPhaseId === "string" && raw.projectPhaseId
        ? raw.projectPhaseId
        : null,
    steps,
    createdAt: validTimestamp(raw.createdAt, now),
    updatedAt: validTimestamp(raw.updatedAt, now),
  };
}

export function normalizeFocusFlows(raw, projects) {
  if (!Array.isArray(raw)) {
    return [];
  }
  const seen = new Set();
  return raw
    .map((flow) => normalizeFocusFlow(flow, projects))
    .filter((flow) => {
      if (!flow || seen.has(flow.id)) {
        return false;
      }
      seen.add(flow.id);
      return true;
    });
}

export function normalizeFocusQuotes(raw) {
  if (!Array.isArray(raw)) {
    return [];
  }
  const seen = new Set();
  return raw
    .map((item) => {
      const text = cleanText(item?.text, 200);
      if (!text) {
        return null;
      }
      return {
        id:
          typeof item.id === "string" && item.id
            ? item.id
            : createId(),
        text,
        createdAt: validTimestamp(
          item.createdAt,
          new Date().toISOString(),
        ),
      };
    })
    .filter((item) => {
      if (!item || seen.has(item.id)) {
        return false;
      }
      seen.add(item.id);
      return true;
    });
}

export function normalizeFocusWallpapers(raw) {
  if (!Array.isArray(raw)) {
    return [];
  }
  const seen = new Set();
  return raw
    .map((item) => {
      const name = cleanText(item?.name, 80);
      if (!name) {
        return null;
      }
      return {
        id:
          typeof item.id === "string" && item.id
            ? item.id
            : createId(),
        name,
        createdAt: validTimestamp(
          item.createdAt,
          new Date().toISOString(),
        ),
      };
    })
    .filter((item) => {
      if (!item || seen.has(item.id)) {
        return false;
      }
      seen.add(item.id);
      return true;
    })
    .slice(0, FOCUS_MAX_WALLPAPERS);
}

export function normalizeFocusState(raw) {
  const focusProjects = normalizeFocusProjects(raw?.focusProjects);
  return {
    focusProjects,
    focusFlows: normalizeFocusFlows(raw?.focusFlows, focusProjects),
    focusQuotes: normalizeFocusQuotes(raw?.focusQuotes),
    focusWallpapers: normalizeFocusWallpapers(raw?.focusWallpapers),
    focusPassword: normalizePasswordRecord(raw?.focusPassword),
  };
}

export function validateFocusProjectInput(input) {
  if (!cleanText(input.title, 40)) {
    return "请填写专注项目名称";
  }
  if (!FOCUS_PROJECT_TYPES.includes(input.type)) {
    return "请选择专注或休息类型";
  }
  const minutes = Number(input.durationMinutes);
  if (
    !Number.isInteger(minutes) ||
    minutes < 1 ||
    minutes > FOCUS_PROJECT_MAX_MINUTES
  ) {
    return `专注时间必须是 1–${FOCUS_PROJECT_MAX_MINUTES} 分钟`;
  }
  return null;
}

export function focusProjectFromInput(input, existing = null) {
  const now = new Date().toISOString();
  return normalizeFocusProject({
    ...existing,
    ...input,
    id: existing?.id ?? createId(),
    accumulatedSeconds: existing?.accumulatedSeconds ?? 0,
    completedRuns: existing?.completedRuns ?? 0,
    dailyHistory: existing?.dailyHistory ?? [],
    lastUsedAt: existing?.lastUsedAt ?? null,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  });
}

export function validateFocusFlowInput(input, projects) {
  if (!cleanText(input.title, 40)) {
    return "请填写流程名称";
  }
  const steps = Array.isArray(input.steps) ? input.steps : [];
  if (steps.length === 0) {
    return "请至少添加一个专注步骤";
  }
  if (steps.length > FOCUS_FLOW_MAX_STEPS) {
    return `一个流程最多 ${FOCUS_FLOW_MAX_STEPS} 个步骤`;
  }
  const projectIds = new Set(projects.map((project) => project.id));
  for (const step of steps) {
    const minutes = Number(step.durationMinutes);
    if (
      !projectIds.has(step.projectId) ||
      !Number.isInteger(minutes) ||
      minutes < 1 ||
      minutes > FOCUS_PROJECT_MAX_MINUTES
    ) {
      return "流程步骤无效，请重新选择项目和时间";
    }
  }
  return null;
}

export function focusFlowFromInput(input, projects, existing = null) {
  const now = new Date().toISOString();
  return normalizeFocusFlow(
    {
      ...existing,
      ...input,
      id: existing?.id ?? createId(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    },
    projects,
  );
}

export function projectsReferencingFlow(flows, projectId) {
  return flows.filter((flow) =>
    flow.steps.some((step) => step.projectId === projectId),
  );
}

export function focusTotalSeconds(projects) {
  return projects
    .filter((project) => project.type === "focus")
    .reduce(
      (total, project) => total + project.accumulatedSeconds,
      0,
    );
}

export function addFocusProjectTime(
  projects,
  projectId,
  seconds,
  { completed = false, now = new Date() } = {},
) {
  const elapsed = nonNegativeInteger(seconds);
  if (elapsed === 0 && !completed) {
    return projects;
  }
  const timestamp = now.toISOString();
  const date = localDateKey(now);
  return projects.map((project) =>
    project.id === projectId
      ? {
          ...project,
          accumulatedSeconds:
            project.accumulatedSeconds + elapsed,
          completedRuns:
            project.completedRuns + (completed ? 1 : 0),
          dailyHistory: addFocusHistory(
            project.dailyHistory,
            date,
            elapsed,
            completed,
          ),
          lastUsedAt: timestamp,
          updatedAt: timestamp,
        }
      : project,
  );
}

export function focusFlowDurationMinutes(flow, projects) {
  const projectMap = new Map(
    projects.map((project) => [project.id, project]),
  );
  return flow.steps.reduce((total, step) => {
    const project = projectMap.get(step.projectId);
    return project ? total + step.durationMinutes : total;
  }, 0);
}

export function createFocusRun({
  project = null,
  flow = null,
  projects,
  longProjectId = null,
  now = new Date(),
}) {
  const projectMap = new Map(
    projects.map((item) => [item.id, item]),
  );
  const sourceSteps = flow
    ? flow.steps
    : project
      ? [{ projectId: project.id, durationMinutes: project.durationMinutes }]
      : [];
  const steps = sourceSteps.flatMap((step) => {
    const item = projectMap.get(step.projectId);
    if (!item) {
      return [];
    }
    return [
      {
        projectId: item.id,
        title: item.title,
        type: item.type,
        durationSeconds: Math.round(step.durationMinutes * 60),
      },
    ];
  });
  if (steps.length === 0) {
    return null;
  }
  const timestamp = now.toISOString();
  return {
    version: 1,
    continuityVersion: 2,
    id: createId(),
    flowId: flow?.id ?? null,
    title: flow?.title ?? project?.title ?? "专注",
    steps,
    stepIndex: 0,
    stepElapsedSeconds: 0,
    currentStepStartedAt: timestamp,
    status: "running",
    wallpaperId: null,
    quoteId: null,
    projectId:
      longProjectId ??
      flow?.projectId ??
      null,
    projectPhaseId:
      flow?.projectId
        ? flow.projectPhaseId ?? null
        : null,
    projectFocusSeconds: 0,
    projectLastSettlementAt: timestamp,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function focusStepElapsedSeconds(session, now = Date.now()) {
  const runningSeconds =
    session?.status === "running" && session.currentStepStartedAt
      ? Math.max(
          0,
          Math.floor(
            (now - Date.parse(session.currentStepStartedAt)) / 1000,
          ),
        )
      : 0;
  return (session?.stepElapsedSeconds ?? 0) + runningSeconds;
}

export function focusRunExpectedEndAt(session, now = Date.now()) {
  if (
    !session ||
    session.status !== "running" ||
    !Array.isArray(session.steps)
  ) {
    return null;
  }
  let remainingSeconds = 0;
  for (let index = session.stepIndex; index < session.steps.length; index += 1) {
    const step = session.steps[index];
    const elapsed =
      index === session.stepIndex
        ? focusStepElapsedSeconds(session, now)
        : 0;
    remainingSeconds += Math.max(0, step.durationSeconds - elapsed);
  }
  return new Date(now + remainingSeconds * 1000);
}

export function advanceFocusRun(
  session,
  projects,
  now = new Date(),
) {
  if (!session || session.status !== "running") {
    return {
      session,
      projects,
      completedSteps: [],
      finished: false,
    };
  }

  const timestamp = now.toISOString();
  let stepIndex = session.stepIndex;
  let elapsed = focusStepElapsedSeconds(session, now.getTime());
  let nextProjects = projects;
  const completedSteps = [];

  while (stepIndex < session.steps.length) {
    const step = session.steps[stepIndex];
    if (elapsed < step.durationSeconds) {
      if (completedSteps.length === 0) {
        return {
          session,
          projects: nextProjects,
          completedSteps,
          finished: false,
        };
      }
      return {
        session: {
          ...session,
          stepIndex,
          stepElapsedSeconds: elapsed,
          currentStepStartedAt: timestamp,
          updatedAt: timestamp,
        },
        projects: nextProjects,
        completedSteps,
        finished: false,
      };
    }

    nextProjects = addFocusProjectTime(
      nextProjects,
      step.projectId,
      step.durationSeconds,
      { completed: true, now },
    );
    completedSteps.push({
      projectId: step.projectId,
      title: step.title,
      type: step.type,
      durationSeconds: step.durationSeconds,
    });
    elapsed -= step.durationSeconds;
    stepIndex += 1;
  }

  return {
    session: {
      ...session,
      stepIndex: session.steps.length - 1,
      stepElapsedSeconds:
        session.steps[session.steps.length - 1].durationSeconds,
      currentStepStartedAt: null,
      status: "completed",
      updatedAt: timestamp,
    },
    projects: nextProjects,
    completedSteps,
    finished: true,
  };
}

export function normalizeFocusSession(raw) {
  if (!raw || typeof raw !== "object" || raw.version !== 1) {
    return null;
  }
  const steps = [];
  for (const item of Array.isArray(raw.steps) ? raw.steps : []) {
    const durationSeconds = nonNegativeInteger(item?.durationSeconds);
    const title = cleanText(item?.title, 40);
    if (
      !title ||
      !FOCUS_PROJECT_TYPES.includes(item?.type) ||
      typeof item?.projectId !== "string" ||
      durationSeconds < 1
    ) {
      continue;
    }
    steps.push({
      projectId: item.projectId,
      title,
      type: item.type,
      durationSeconds,
    });
  }
  const stepIndex = Math.floor(Number(raw.stepIndex));
  if (
    steps.length === 0 ||
    !Number.isInteger(stepIndex) ||
    stepIndex < 0 ||
    stepIndex >= steps.length
  ) {
    return null;
  }
  const createdAt = validTimestamp(
    raw.createdAt,
    new Date().toISOString(),
  );
  const continuityVersion =
    raw.continuityVersion === 2 ? 2 : 1;
  const status =
    raw.status === "completed"
      ? "completed"
      : continuityVersion === 2 && raw.status === "running"
        ? "running"
        : "paused";
  return {
    version: 1,
    continuityVersion,
    id:
      typeof raw.id === "string" && raw.id ? raw.id : createId(),
    title: cleanText(raw.title, 40) || "专注",
    flowId:
      typeof raw.flowId === "string" && raw.flowId
        ? raw.flowId
        : null,
    steps,
    stepIndex,
    stepElapsedSeconds: Math.min(
      steps[stepIndex].durationSeconds,
      nonNegativeInteger(raw.stepElapsedSeconds),
    ),
    currentStepStartedAt:
      status === "running" &&
      typeof raw.currentStepStartedAt === "string" &&
      !Number.isNaN(Date.parse(raw.currentStepStartedAt))
        ? raw.currentStepStartedAt
        : null,
    status,
    wallpaperId:
      typeof raw.wallpaperId === "string" ? raw.wallpaperId : null,
    quoteId:
      typeof raw.quoteId === "string" ? raw.quoteId : null,
    projectId:
      typeof raw.projectId === "string" && raw.projectId
        ? raw.projectId
        : null,
    projectPhaseId:
      typeof raw.projectPhaseId === "string" && raw.projectPhaseId
        ? raw.projectPhaseId
        : null,
    projectFocusSeconds: nonNegativeInteger(raw.projectFocusSeconds),
    projectLastSettlementAt:
      typeof raw.projectLastSettlementAt === "string" &&
      !Number.isNaN(Date.parse(raw.projectLastSettlementAt))
        ? raw.projectLastSettlementAt
        : createdAt,
    createdAt,
    updatedAt: validTimestamp(raw.updatedAt, createdAt),
  };
}

export function readFocusSession(storage = localStorage) {
  try {
    const stored = storage.getItem(FOCUS_SESSION_STORAGE_KEY);
    const session = stored
      ? normalizeFocusSession(JSON.parse(stored))
      : null;
    if (!session) {
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function writeFocusSession(session, storage = localStorage) {
  storage.setItem(
    FOCUS_SESSION_STORAGE_KEY,
    JSON.stringify({ ...session, updatedAt: new Date().toISOString() }),
  );
}

export function clearFocusSession(storage = localStorage) {
  storage.removeItem(FOCUS_SESSION_STORAGE_KEY);
}

export function validateFocusPassword(password, confirmation) {
  if (password.length < 4 || password.length > 64) {
    return "专注密码必须是 4–64 个字符";
  }
  if (confirmation !== undefined && password !== confirmation) {
    return "两次输入的专注密码不一致";
  }
  return null;
}

export function createFocusPassword(password, options) {
  const error = validateFocusPassword(password);
  if (error) {
    throw new Error(error);
  }
  return createPasswordRecord(password, {
    iterations: PASSWORD_ITERATIONS,
    ...options,
  });
}

export function verifyFocusPassword(passwordRecord, password, options) {
  return passwordRecord
    ? verifyPasswordRecord(passwordRecord, password, options)
    : Promise.resolve(true);
}
