import {
  emptyCategories,
  normalizeActivities,
  normalizeCategories,
} from "./activities.js";
import { normalizeAccountRecord } from "./account.js";
import {
  emptyFocusState,
  normalizeFocusState,
} from "./focus.js";
import {
  normalizeReviewEntries,
  normalizeReviewReminder,
} from "./review.js";
import { emptyProjectState, normalizeProjectState } from "./projects.js";

export const WEB_STORAGE_KEY = "daily-route.storage.v1";
export const OLDER_NATIVE_STORAGE_KEY = "daily-route.storage.v2";
export const PREVIOUS_OLDER_NATIVE_STORAGE_KEY = "daily-route.storage.v3";
export const PREVIOUS_PREVIOUS_NATIVE_STORAGE_KEY =
  "daily-route.storage.v4";
export const PREVIOUS_NATIVE_STORAGE_KEY = "daily-route.storage.v5";
export const CURRENT_PREVIOUS_NATIVE_STORAGE_KEY =
  "daily-route.storage.v6";
export const V7_NATIVE_STORAGE_KEY = "daily-route.storage.v7";
export const V8_NATIVE_STORAGE_KEY = "daily-route.storage.v8";
export const LEGACY_NATIVE_STORAGE_KEY = "daily-route.storage.v2";
export const NATIVE_STORAGE_KEY = "daily-route.storage.v9";
export const NATIVE_STORAGE_VERSION = 9;
export const CURRENT_PREVIOUS_NATIVE_STORAGE_VERSION = 6;
export const PREVIOUS_NATIVE_STORAGE_VERSION = 5;
export const PREVIOUS_PREVIOUS_NATIVE_STORAGE_VERSION = 4;
export const PREVIOUS_OLDER_NATIVE_STORAGE_VERSION = 3;
export const LEGACY_NATIVE_STORAGE_VERSION = 2;

function normalizeYear(value) {
  const year = Number(value);
  return Number.isInteger(year) && year >= 1900 && year <= 9999
    ? year
    : new Date().getFullYear();
}

function parseWebPayload(payload) {
  if (Array.isArray(payload)) {
    return {
      events: normalizeActivities(payload),
      categories: emptyCategories(),
      yearMigrationCompletedFor: new Date().getFullYear(),
      reviewEntries: [],
      reviewReminder: normalizeReviewReminder(),
      ...emptyFocusState(),
      ...emptyProjectState(),
    };
  }
  if (!payload || typeof payload !== "object") {
    return {
      events: [],
      categories: emptyCategories(),
      yearMigrationCompletedFor: new Date().getFullYear(),
      reviewEntries: [],
      reviewReminder: normalizeReviewReminder(),
      ...emptyFocusState(),
      ...emptyProjectState(),
    };
  }
  const rawEvents = Array.isArray(payload.events) ? payload.events : [];
  const payloadVersion = Number(payload.version);
  const migrateFromV5 =
    !Number.isInteger(payloadVersion) || payloadVersion < 6;
  const events = normalizeActivities(rawEvents).map((activity) =>
    payloadVersion < 7
      ? {
          ...activity,
          categoryId: migrateFromV5 ? null : activity.categoryId,
          projectId: null,
        }
      : activity,
  );
  return {
    events,
    categories: migrateFromV5
      ? emptyCategories()
      : normalizeCategories(payload.categories),
    yearMigrationCompletedFor: normalizeYear(
      payload.yearMigrationCompletedFor,
    ),
    reviewEntries: normalizeReviewEntries(payload.reviewEntries),
    reviewReminder: normalizeReviewReminder(payload.reviewReminder),
    ...(migrateFromV5
      ? emptyFocusState()
      : normalizeFocusState(payload)),
    ...(payloadVersion >= 7
      ? normalizeProjectState(payload)
      : emptyProjectState()),
  };
}

export function readWebState(storage = localStorage) {
  const stored = storage.getItem(WEB_STORAGE_KEY);
  if (!stored) {
    return {
      events: [],
      categories: emptyCategories(),
      yearMigrationCompletedFor: new Date().getFullYear(),
      reviewEntries: [],
      reviewReminder: normalizeReviewReminder(),
      ...emptyFocusState(),
      ...emptyProjectState(),
    };
  }
  return parseWebPayload(JSON.parse(stored));
}

export function readWebEvents(storage = localStorage) {
  return readWebState(storage).events;
}

export function writeWebState(state, storage = localStorage) {
  storage.setItem(
    WEB_STORAGE_KEY,
    JSON.stringify({
      version: NATIVE_STORAGE_VERSION,
      events: state.events,
      categories: normalizeCategories(state.categories),
      yearMigrationCompletedFor: normalizeYear(
        state.yearMigrationCompletedFor,
      ),
      reviewEntries: normalizeReviewEntries(state.reviewEntries),
      reviewReminder: normalizeReviewReminder(state.reviewReminder),
      ...normalizeFocusState(state),
      ...normalizeProjectState(state),
    }),
  );
}

export function writeWebEvents(events, storage = localStorage) {
  writeWebState(
    {
      events,
      categories: emptyCategories(),
      yearMigrationCompletedFor: new Date().getFullYear(),
      reviewEntries: [],
      reviewReminder: normalizeReviewReminder(),
      ...emptyFocusState(),
      ...emptyProjectState(),
    },
    storage,
  );
}

export function normalizeNativeState(payload) {
  if (
    !payload ||
    !Number.isInteger(payload.version) ||
    payload.version < LEGACY_NATIVE_STORAGE_VERSION ||
    payload.version > NATIVE_STORAGE_VERSION ||
    !Array.isArray(payload.events)
  ) {
    return null;
  }

  const account = normalizeAccountRecord(payload.account);
  if (!account) {
    return null;
  }
  const migrateFromV5 = Number(payload.version) < 6;
  const events = normalizeActivities(payload.events).map((activity) =>
    Number(payload.version) < 7
      ? {
          ...activity,
          categoryId: migrateFromV5 ? null : activity.categoryId,
          projectId: null,
        }
      : activity,
  );

  return {
    version: NATIVE_STORAGE_VERSION,
    account,
    sessionActive: payload.sessionActive === true,
    events,
    categories: migrateFromV5
      ? emptyCategories()
      : normalizeCategories(payload.categories),
    yearMigrationCompletedFor: normalizeYear(
      payload.yearMigrationCompletedFor,
    ),
    reviewEntries: normalizeReviewEntries(payload.reviewEntries),
    reviewReminder: normalizeReviewReminder(payload.reviewReminder),
    ...(migrateFromV5
      ? emptyFocusState()
      : normalizeFocusState(payload)),
    ...(Number(payload.version) >= 7
      ? normalizeProjectState(payload)
      : emptyProjectState()),
  };
}

export function makeNativeStatePayload({
  account,
  sessionActive,
  events,
  categories,
  yearMigrationCompletedFor,
  reviewEntries,
  reviewReminder,
  focusProjects,
  focusFlows,
  focusQuotes,
  focusWallpapers,
  focusPassword,
  projects,
  projectUpdates,
  projectPhases,
  projectMilestones,
  projectFocusRuns,
}) {
  return {
    version: NATIVE_STORAGE_VERSION,
    account,
    sessionActive: sessionActive === true,
    events: normalizeActivities(events),
    categories: normalizeCategories(categories),
    yearMigrationCompletedFor: normalizeYear(yearMigrationCompletedFor),
    reviewEntries: normalizeReviewEntries(reviewEntries),
    reviewReminder: normalizeReviewReminder(reviewReminder),
    ...normalizeFocusState({
      focusProjects,
      focusFlows,
      focusQuotes,
      focusWallpapers,
      focusPassword,
    }),
    ...normalizeProjectState({
      projects,
      projectUpdates,
      projectPhases,
      projectMilestones,
      projectFocusRuns,
    }),
  };
}

function parseNativePayload(stored) {
  try {
    return normalizeNativeState(JSON.parse(stored));
  } catch {
    return null;
  }
}

export function readNativeState(storage = localStorage) {
  const current = storage.getItem(NATIVE_STORAGE_KEY);
  if (current) {
    const state = parseNativePayload(current);
    return state
      ? { status: "ok", state }
      : { status: "corrupt", state: null };
  }

  for (const key of [
    V8_NATIVE_STORAGE_KEY,
    V7_NATIVE_STORAGE_KEY,
    CURRENT_PREVIOUS_NATIVE_STORAGE_KEY,
    PREVIOUS_NATIVE_STORAGE_KEY,
    PREVIOUS_PREVIOUS_NATIVE_STORAGE_KEY,
    PREVIOUS_OLDER_NATIVE_STORAGE_KEY,
    OLDER_NATIVE_STORAGE_KEY,
  ]) {
    const legacy = storage.getItem(key);
    if (!legacy) {
      continue;
    }
    const state = parseNativePayload(legacy);
    return state
      ? { status: "migrate", state, sourceKey: key }
      : { status: "corrupt", state: null };
  }

  return { status: "empty", state: null };
}

export function migrateNativeState(storage = localStorage) {
  const loaded = readNativeState(storage);
  if (loaded.status !== "migrate") {
    return loaded;
  }
  writeNativeState(loaded.state, storage);
  return { status: "ok", state: loaded.state };
}

export function writeNativeState(state, storage = localStorage) {
  storage.setItem(
    NATIVE_STORAGE_KEY,
    JSON.stringify(makeNativeStatePayload(state)),
  );
}

export function removeNativeState(storage = localStorage) {
  storage.removeItem(NATIVE_STORAGE_KEY);
  storage.removeItem(PREVIOUS_NATIVE_STORAGE_KEY);
  storage.removeItem(PREVIOUS_PREVIOUS_NATIVE_STORAGE_KEY);
  storage.removeItem(PREVIOUS_OLDER_NATIVE_STORAGE_KEY);
  storage.removeItem(OLDER_NATIVE_STORAGE_KEY);
}
