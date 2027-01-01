import {
  addDays,
  addMonthsToMonth,
  currentTimeParts,
  defaultTimes,
  diffCalendarDays,
  endOfMonth,
  formatDayTitle,
  formatMonthTitle,
  formatShortDate,
  getScheduleWindow,
  mondayBasedWeekday,
  parseISODate,
  startOfMonth,
  timeToMinutes,
  todayISO,
} from "./date-utils.js";
import {
  findConflictWithinRange,
  findScheduleConflict,
  getOccurrenceOverride,
  getOccurrenceIndex,
  lastOccurrenceOnOrBefore,
  occupancyByDayBetween,
  occurrencesBetween,
  occurrencesOnDate,
  pauseSeries,
  previewScheduleEdit,
  restoreSkippedOccurrence,
  remainingRepeatCount,
  resumeSeries,
  seriesFromInput,
  skipOccurrence,
  validateActivityInput,
} from "./schedule.js";
import {
  ACTIVITY_KIND_LABELS,
  DEFAULT_CHECKIN_REMINDER_TIME,
  activeCheckinsForDate,
  addCategory,
  archiveActivity,
  categoryName,
  checkinFromInput,
  checkinDatesBetween,
  deleteCategory,
  finalizePreviousYears,
  isActivityArchived,
  isActivityPaused,
  isCheckedIn,
  isDatePausedForCheckin,
  isTodoOverdue,
  overdueTodos,
  pauseCheckin,
  renameCategory,
  resumeCheckin,
  todoCountByDate,
  todoFromInput,
  todosDueOnDate,
  toggleCheckin,
  validateTodoInput,
  validateCheckinInput,
} from "./activities.js";
import {
  createLocalAccount,
  updateAccountPassword,
  validateAccountInput,
  verifyAccountPassword,
} from "./account.js";
import {
  NATIVE_STORAGE_KEY,
  WEB_STORAGE_KEY,
  migrateNativeState,
  readNativeState,
  readWebState,
  removeNativeState,
  writeNativeState,
  writeWebState,
} from "./app-state.js";
import {
  createBackup,
  parseBackup,
  summarizeEvents,
} from "./backup.js";
import {
  consumeAlarmLaunch,
  registerAlarmLaunchListener,
} from "./alarm-scheduler.js";
import {
  clearScheduledNotifications,
  getExactAlarmPermissionState,
  isNativeApp,
  openReminderChannelSettings,
  registerNotificationActionListener,
  requestExactAlarmPermission,
  requestNotificationPermission,
  scheduleTestReminder,
  syncScheduledNotifications,
} from "./notifications.js";
import {
  clearActivityDrafts,
  mostRecentDraft,
  readActivityDrafts,
  removeActivityDraft,
  writeActivityDraft,
  ACTIVITY_DRAFT_KINDS,
} from "./drafts.js";
import {
  addFocusProjectTime,
  advanceFocusRun,
  clearFocusSession,
  createFocusPassword,
  createFocusRun,
  emptyFocusState,
  focusFlowDurationMinutes,
  focusFlowFromInput,
  focusProjectFromInput,
  focusRunExpectedEndAt,
  focusStepElapsedSeconds,
  focusTotalSeconds,
  normalizeFocusSession,
  projectsReferencingFlow,
  readFocusSession,
  validateFocusFlowInput,
  validateFocusPassword,
  validateFocusProjectInput,
  verifyFocusPassword,
  writeFocusSession,
} from "./focus.js";
import {
  compressWallpaper,
  deleteWallpaperAsset,
  clearWallpaperAssets,
  readWallpaperAsset,
  saveWallpaperAsset,
} from "./focus-assets.js";
import {
  shareNativeBackup,
  shareNativeBinaryFile,
  shareNativeTextFile,
} from "./native-files.js";
import {
  addRecoveryPoint,
  clearRecoveryPoints,
  markManualExport,
  readLastManualExport,
  readRecoveryPoints,
  removeReviewsBeforeYearFromRecovery,
  shouldRemindBackup,
} from "./recovery.js";
import {
  DEFAULT_REVIEW_REMINDER,
  REVIEW_TEXT_MAX,
  buildReviewActivitySnapshot,
  buildReviewMarkdown,
  buildReviewWorkbook,
  createReviewEntry,
  normalizeReviewEntries,
  normalizeReviewReminder,
  removeReviewsBeforeYear,
  reviewEntriesInRange,
  reviewRangeFor,
} from "./review.js";
import {
  buildProjectAutoSummary,
  createProject,
  createProjectMilestone,
  createProjectPhase,
  createProjectUpdate,
  currentProjectPhaseId,
  distributeFocusSeconds,
  emptyProjectState,
  isMilestoneOverdue,
  isPhaseOverdue,
  normalizeProjectState,
  projectFocusTotal,
  projectSummaryText,
  settleProjectFocusRun,
  validateProjectPhaseSchedule,
} from "./projects.js";
import { createXlsx } from "./xlsx.js";
import { TUTORIAL_TOPICS } from "./tutorial.js";
import { checkForUpdate } from "./update-check.js";
import {
  clearNativeWidgetSnapshot,
  consumeWidgetLaunch,
  registerWidgetLaunchListener,
  syncNativeWidgetSnapshot,
} from "./native-widget.js";
import {
  buildMigrationCopies,
  migrationCategoryGroups,
  migrationCandidates,
  migrationIsDue as migrationWindowIsDue,
  migrationTargetYear as getMigrationTargetYear,
} from "./year-migration.js";

const APP_VERSION = "0.7.5";
const APP_VERSION_CODE = 19;
const SLOT_HEIGHT = 44;
const PIXELS_PER_MINUTE = SLOT_HEIGHT / 30;
const nativeApp = isNativeApp();

if (nativeApp) {
  document.documentElement.classList.add("is-native");
}

const elements = {
  appShell: document.querySelector("#appShell"),
  projectFilterBanner: document.querySelector("#projectFilterBanner"),
  projectFilterName: document.querySelector("#projectFilterName"),
  clearProjectFilterButton: document.querySelector("#clearProjectFilterButton"),
  authScreen: document.querySelector("#authScreen"),
  authForm: document.querySelector("#authForm"),
  authKicker: document.querySelector("#authKicker"),
  authTitle: document.querySelector("#authTitle"),
  authDescription: document.querySelector("#authDescription"),
  authUsername: document.querySelector("#authUsername"),
  authPassword: document.querySelector("#authPassword"),
  authPasswordConfirm: document.querySelector("#authPasswordConfirm"),
  authConfirmField: document.querySelector("#authConfirmField"),
  authError: document.querySelector("#authError"),
  authSubmitButton: document.querySelector("#authSubmitButton"),
  forgotPasswordButton: document.querySelector("#forgotPasswordButton"),
  viewKicker: document.querySelector("#viewKicker"),
  viewTitle: document.querySelector("#viewTitle"),
  viewSummary: document.querySelector("#viewSummary"),
  webPreviewBanner: document.querySelector("#webPreviewBanner"),
  dayView: document.querySelector("#dayView"),
  weekView: document.querySelector("#weekView"),
  monthView: document.querySelector("#monthView"),
  activityView: document.querySelector("#activityView"),
  focusView: document.querySelector("#focusView"),
  reviewView: document.querySelector("#reviewView"),
  dayNavButton: document.querySelector("#dayNavButton"),
  weekNavButton: document.querySelector("#weekNavButton"),
  monthNavButton: document.querySelector("#monthNavButton"),
  focusNavButton: document.querySelector("#focusNavButton"),
  activityNavButton: document.querySelector("#activityNavButton"),
  reviewNavButton: document.querySelector("#reviewNavButton"),
  previousDayButton: document.querySelector("#previousDayButton"),
  nextDayButton: document.querySelector("#nextDayButton"),
  goTodayButton: document.querySelector("#goTodayButton"),
  dayEmpty: document.querySelector("#dayEmpty"),
  dayReviewEntry: document.querySelector("#dayReviewEntry"),
  dayReviewEntryTitle: document.querySelector("#dayReviewEntryTitle"),
  dayReviewEntryDetail: document.querySelector("#dayReviewEntryDetail"),
  dayShortcuts: document.querySelector("#dayShortcuts"),
  emptyAddButton: document.querySelector("#emptyAddButton"),
  timelineScroll: document.querySelector("#timelineScroll"),
  timeLabels: document.querySelector("#timeLabels"),
  eventLayer: document.querySelector("#eventLayer"),
  previousWeekButton: document.querySelector("#previousWeekButton"),
  nextWeekButton: document.querySelector("#nextWeekButton"),
  goCurrentWeekButton: document.querySelector("#goCurrentWeekButton"),
  weekList: document.querySelector("#weekList"),
  previousMonthButton: document.querySelector("#previousMonthButton"),
  nextMonthButton: document.querySelector("#nextMonthButton"),
  goCurrentMonthButton: document.querySelector("#goCurrentMonthButton"),
  monthGrid: document.querySelector("#monthGrid"),
  activitySearch: document.querySelector("#activitySearch"),
  activityToolbar: document.querySelector(".activity-toolbar"),
  activitySections: document.querySelector("#activitySections"),
  activityCategoryFilter: document.querySelector("#activityCategoryFilter"),
  projectView: document.querySelector("#projectView"),
  projectNavButton: document.querySelector("#projectNavButton"),
  projectSubnav: document.querySelector("#projectSubnav"),
  bottomNav: document.querySelector(".bottom-nav:not(.project-subnav)"),
  projectWorkspace: document.querySelector("#projectWorkspace"),
  addProjectButton: document.querySelector("#addProjectButton"),
  projectList: document.querySelector("#projectList"),
  projectDetail: document.querySelector("#projectDetail"),
  projectDialog: document.querySelector("#projectDialog"),
  projectForm: document.querySelector("#projectForm"),
  projectDialogTitle: document.querySelector("#projectDialogTitle"),
  projectTitle: document.querySelector("#projectTitle"),
  projectDescription: document.querySelector("#projectDescription"),
  projectStartedOn: document.querySelector("#projectStartedOn"),
  projectStatus: document.querySelector("#projectStatus"),
  closeProjectDialog: document.querySelector("#closeProjectDialog"),
  cancelProjectButton: document.querySelector("#cancelProjectButton"),
  projectUpdateDialog: document.querySelector("#projectUpdateDialog"),
  projectUpdateForm: document.querySelector("#projectUpdateForm"),
  projectUpdateDialogTitle: document.querySelector(
    "#projectUpdateDialogTitle",
  ),
  projectUpdateDate: document.querySelector("#projectUpdateDate"),
  projectUpdateTitle: document.querySelector("#projectUpdateTitle"),
  projectUpdateContent: document.querySelector("#projectUpdateContent"),
  projectUpdateReflection: document.querySelector("#projectUpdateReflection"),
  projectUpdateNextSteps: document.querySelector("#projectUpdateNextSteps"),
  closeProjectUpdateDialog: document.querySelector(
    "#closeProjectUpdateDialog",
  ),
  cancelProjectUpdateButton: document.querySelector(
    "#cancelProjectUpdateButton",
  ),
  projectMemberDialog: document.querySelector("#projectMemberDialog"),
  projectMemberOptions: document.querySelector("#projectMemberOptions"),
  cancelProjectMemberButton: document.querySelector(
    "#cancelProjectMemberButton",
  ),
  confirmProjectMemberButton: document.querySelector(
    "#confirmProjectMemberButton",
  ),
  projectPhaseDialog: document.querySelector("#projectPhaseDialog"),
  projectPhaseForm: document.querySelector("#projectPhaseForm"),
  projectPhaseDialogTitle: document.querySelector("#projectPhaseDialogTitle"),
  projectPhaseTitle: document.querySelector("#projectPhaseTitle"),
  projectPhaseDescription: document.querySelector("#projectPhaseDescription"),
  projectPhaseStartDate: document.querySelector("#projectPhaseStartDate"),
  projectPhaseEndDate: document.querySelector("#projectPhaseEndDate"),
  projectPhaseMilestones: document.querySelector("#projectPhaseMilestones"),
  addPhaseMilestoneButton: document.querySelector("#addPhaseMilestoneButton"),
  closeProjectPhaseDialog: document.querySelector("#closeProjectPhaseDialog"),
  cancelProjectPhaseButton: document.querySelector("#cancelProjectPhaseButton"),
  projectMilestoneDialog: document.querySelector("#projectMilestoneDialog"),
  projectMilestoneForm: document.querySelector("#projectMilestoneForm"),
  projectMilestoneDialogTitle: document.querySelector("#projectMilestoneDialogTitle"),
  projectMilestoneTitle: document.querySelector("#projectMilestoneTitle"),
  projectMilestonePhase: document.querySelector("#projectMilestonePhase"),
  projectMilestoneTargetDate: document.querySelector("#projectMilestoneTargetDate"),
  projectMilestoneCriteria: document.querySelector("#projectMilestoneCriteria"),
  closeProjectMilestoneDialog: document.querySelector("#closeProjectMilestoneDialog"),
  cancelProjectMilestoneButton: document.querySelector("#cancelProjectMilestoneButton"),
  skipOccurrenceButton: document.querySelector("#skipOccurrenceButton"),
  manageCategoriesButton: document.querySelector("#manageCategoriesButton"),
  activitySelectModeButton: document.querySelector("#activitySelectModeButton"),
  archiveToggleButton: document.querySelector("#archiveToggleButton"),
  bulkSelectionBar: document.querySelector("#bulkSelectionBar"),
  bulkSelectionCount: document.querySelector("#bulkSelectionCount"),
  selectAllActivitiesButton: document.querySelector("#selectAllActivitiesButton"),
  clearActivitySelectionButton: document.querySelector("#clearActivitySelectionButton"),
  openBulkActionsButton: document.querySelector("#openBulkActionsButton"),
  yearMigrationBanner: document.querySelector("#yearMigrationBanner"),
  yearMigrationTitle: document.querySelector("#yearMigrationTitle"),
  yearMigrationMessage: document.querySelector("#yearMigrationMessage"),
  openMigrationButton: document.querySelector("#openMigrationButton"),
  activeActivitySection: document.querySelector("#activeActivitySection"),
  todoActivitySection: document.querySelector("#todoActivitySection"),
  checkinActivitySection: document.querySelector("#checkinActivitySection"),
  pausedActivitySection: document.querySelector("#pausedActivitySection"),
  archiveActivitySection: document.querySelector("#archiveActivitySection"),
  activeActivityCount: document.querySelector("#activeActivityCount"),
  todoActivityCount: document.querySelector("#todoActivityCount"),
  checkinActivityCount: document.querySelector("#checkinActivityCount"),
  pausedActivityCount: document.querySelector("#pausedActivityCount"),
  inactiveActivityCount: document.querySelector("#inactiveActivityCount"),
  activeActivityList: document.querySelector("#activeActivityList"),
  todoActivityList: document.querySelector("#todoActivityList"),
  checkinActivityList: document.querySelector("#checkinActivityList"),
  pausedActivityList: document.querySelector("#pausedActivityList"),
  inactiveActivityList: document.querySelector("#inactiveActivityList"),
  archiveYearSelect: document.querySelector("#archiveYearSelect"),
  activityEmpty: document.querySelector("#activityEmpty"),
  androidDownloadButton: document.querySelector("#androidDownloadButton"),
  webExportButton: document.querySelector("#webExportButton"),
  accountButton: document.querySelector("#accountButton"),
  helpButton: document.querySelector("#helpButton"),
  addFab: document.querySelector("#addFab"),
  addMenuDialog: document.querySelector("#addMenuDialog"),
  addSingleActivityButton: document.querySelector("#addSingleActivityButton"),
  openWeeklyBatchButton: document.querySelector("#openWeeklyBatchButton"),
  openDailyBatchButton: document.querySelector("#openDailyBatchButton"),
  cancelAddMenuButton: document.querySelector("#cancelAddMenuButton"),
  batchScheduleDialog: document.querySelector("#batchScheduleDialog"),
  closeBatchScheduleButton: document.querySelector("#closeBatchScheduleButton"),
  batchModeKicker: document.querySelector("#batchModeKicker"),
  batchScheduleTitle: document.querySelector("#batchScheduleTitle"),
  batchDayModeButton: document.querySelector("#batchDayModeButton"),
  batchWeekModeButton: document.querySelector("#batchWeekModeButton"),
  batchDateField: document.querySelector("#batchDateField"),
  batchDate: document.querySelector("#batchDate"),
  batchWeekField: document.querySelector("#batchWeekField"),
  batchWeek: document.querySelector("#batchWeek"),
  batchRepeatField: document.querySelector("#batchRepeatField"),
  batchRepeatMode: document.querySelector("#batchRepeatMode"),
  batchWeeksField: document.querySelector("#batchWeeksField"),
  batchEveryWeeks: document.querySelector("#batchEveryWeeks"),
  batchEndDateField: document.querySelector("#batchEndDateField"),
  batchRepeatEndDate: document.querySelector("#batchRepeatEndDate"),
  batchViewStart: document.querySelector("#batchViewStart"),
  batchViewEnd: document.querySelector("#batchViewEnd"),
  batchScheduleHint: document.querySelector("#batchScheduleHint"),
  batchSelectionBar: document.querySelector("#batchSelectionBar"),
  batchSelectionSummary: document.querySelector("#batchSelectionSummary"),
  batchPanelDragHandle: document.querySelector("#batchPanelDragHandle"),
  batchPendingSummary: document.querySelector("#batchPendingSummary"),
  batchPendingList: document.querySelector("#batchPendingList"),
  batchFloatingRepeat: document.querySelector("#batchFloatingRepeat"),
  batchSelectionResetButton: document.querySelector("#batchSelectionResetButton"),
  batchSelectionConfirmButton: document.querySelector("#batchSelectionConfirmButton"),
  batchCommitButton: document.querySelector("#batchCommitButton"),
  batchScheduleGrid: document.querySelector("#batchScheduleGrid"),
  batchFormRepeatNote: document.querySelector("#batchFormRepeatNote"),
  eventDialog: document.querySelector("#eventDialog"),
  eventForm: document.querySelector("#eventForm"),
  eventDialogKicker: document.querySelector("#eventDialogKicker"),
  eventDialogTitle: document.querySelector("#eventDialogTitle"),
  eventDraftStatus: document.querySelector("#eventDraftStatus"),
  closeEventDialog: document.querySelector("#closeEventDialog"),
  cancelEventButton: document.querySelector("#cancelEventButton"),
  discardDraftButton: document.querySelector("#discardDraftButton"),
  activityKindField: document.querySelector("#activityKindField"),
  eventName: document.querySelector("#eventName"),
  activityKindInputs: document.querySelectorAll('input[name="activityKind"]'),
  activityCategory: document.querySelector("#activityCategory"),
  activityProject: document.querySelector("#activityProject"),
  activityProjectPhase: document.querySelector("#activityProjectPhase"),
  activityProjectField: document.querySelector("#activityProjectField"),
  eventDate: document.querySelector("#eventDate"),
  eventDateField: document.querySelector("#eventDateField"),
  startTime: document.querySelector("#startTime"),
  startTimeField: document.querySelector("#startTimeField"),
  endTime: document.querySelector("#endTime"),
  endTimeField: document.querySelector("#endTimeField"),
  todoDeadlineDate: document.querySelector("#todoDeadlineDate"),
  todoDeadlineDateField: document.querySelector("#todoDeadlineDateField"),
  todoDeadlineTime: document.querySelector("#todoDeadlineTime"),
  todoDeadlineTimeField: document.querySelector("#todoDeadlineTimeField"),
  repeatEvery: document.querySelector("#repeatEvery"),
  repeatCount: document.querySelector("#repeatCount"),
  repeatCountField: document.querySelector("#repeatCountField"),
  repeatModeInputs: document.querySelectorAll('input[name="repeatMode"]'),
  editScopeField: document.querySelector("#editScopeField"),
  editScopeInputs: document.querySelectorAll('input[name="editScope"]'),
  repeatModeField: document.querySelector("#repeatModeField"),
  scheduleRepeatType: document.querySelector("#scheduleRepeatType"),
  scheduleRepeatTypeField: document.querySelector("#scheduleRepeatTypeField"),
  weeklyRepeatField: document.querySelector("#weeklyRepeatField"),
  weeklyDayInputs: document.querySelectorAll('input[name="weeklyDay"]'),
  repeatEveryWeeksField: document.querySelector("#repeatEveryWeeksField"),
  repeatEveryWeeks: document.querySelector("#repeatEveryWeeks"),
  repeatEndDateField: document.querySelector("#repeatEndDateField"),
  repeatEndDate: document.querySelector("#repeatEndDate"),
  repeatEveryField: document.querySelector("#repeatEveryField"),
  reminderField: document.querySelector("#reminderField"),
  reminderModeInputs: document.querySelectorAll('input[name="reminderMode"]'),
  reminderMinutesField: document.querySelector("#reminderMinutesField"),
  reminderMinutesBefore: document.querySelector("#reminderMinutesBefore"),
  reminderStatusNote: document.querySelector("#reminderStatusNote"),
  todoReminderField: document.querySelector("#todoReminderField"),
  todoReminderModeInputs: document.querySelectorAll(
    'input[name="todoReminderMode"]',
  ),
  todoReminderDaysField: document.querySelector("#todoReminderDaysField"),
  todoReminderDaysBefore: document.querySelector("#todoReminderDaysBefore"),
  todoReminderStatusNote: document.querySelector("#todoReminderStatusNote"),
  checkinFormNote: document.querySelector("#checkinFormNote"),
  checkinReminderField: document.querySelector("#checkinReminderField"),
  checkinReminderModeInputs: document.querySelectorAll(
    'input[name="checkinReminderMode"]',
  ),
  checkinReminderTimeField: document.querySelector(
    "#checkinReminderTimeField",
  ),
  checkinReminderTime: document.querySelector("#checkinReminderTime"),
  checkinReminderStatusNote: document.querySelector(
    "#checkinReminderStatusNote",
  ),
  eventNotes: document.querySelector("#eventNotes"),
  editScopeNote: document.querySelector("#editScopeNote"),
  formError: document.querySelector("#formError"),
  pauseEventButton: document.querySelector("#pauseEventButton"),
  archiveEventButton: document.querySelector("#archiveEventButton"),
  deleteEventButton: document.querySelector("#deleteEventButton"),
  deleteDialog: document.querySelector("#deleteDialog"),
  deleteDialogMessage: document.querySelector("#deleteDialogMessage"),
  cancelDeleteButton: document.querySelector("#cancelDeleteButton"),
  confirmDeleteButton: document.querySelector("#confirmDeleteButton"),
  archiveDialog: document.querySelector("#archiveDialog"),
  archiveDialogTitle: document.querySelector("#archiveDialogTitle"),
  archiveDialogMessage: document.querySelector("#archiveDialogMessage"),
  cancelArchiveButton: document.querySelector("#cancelArchiveButton"),
  confirmArchiveButton: document.querySelector("#confirmArchiveButton"),
  accountDialog: document.querySelector("#accountDialog"),
  accountName: document.querySelector("#accountName"),
  notificationPermissionText: document.querySelector(
    "#notificationPermissionText",
  ),
  exactAlarmPermissionText: document.querySelector(
    "#exactAlarmPermissionText",
  ),
  channelStatusText: document.querySelector("#channelStatusText"),
  accountVersionText: document.querySelector("#accountVersionText"),
  backupStatusText: document.querySelector("#backupStatusText"),
  closeAccountDialog: document.querySelector("#closeAccountDialog"),
  changePasswordButton: document.querySelector("#changePasswordButton"),
  exportDataButton: document.querySelector("#exportDataButton"),
  importDataButton: document.querySelector("#importDataButton"),
  recoveryButton: document.querySelector("#recoveryButton"),
  checkUpdateButton: document.querySelector("#checkUpdateButton"),
  testNotificationButton: document.querySelector("#testNotificationButton"),
  testAlarmButton: document.querySelector("#testAlarmButton"),
  openNotificationSettingsButton: document.querySelector(
    "#openNotificationSettingsButton",
  ),
  openAlarmChannelSettingsButton: document.querySelector(
    "#openAlarmChannelSettingsButton",
  ),
  openAlarmSettingsButton: document.querySelector("#openAlarmSettingsButton"),
  updateStatusText: document.querySelector("#updateStatusText"),
  logoutButton: document.querySelector("#logoutButton"),
  passwordDialog: document.querySelector("#passwordDialog"),
  passwordForm: document.querySelector("#passwordForm"),
  closePasswordDialog: document.querySelector("#closePasswordDialog"),
  cancelPasswordButton: document.querySelector("#cancelPasswordButton"),
  currentPassword: document.querySelector("#currentPassword"),
  newPassword: document.querySelector("#newPassword"),
  newPasswordConfirm: document.querySelector("#newPasswordConfirm"),
  passwordError: document.querySelector("#passwordError"),
  resetAccountDialog: document.querySelector("#resetAccountDialog"),
  resetConfirmInput: document.querySelector("#resetConfirmInput"),
  resetError: document.querySelector("#resetError"),
  cancelResetButton: document.querySelector("#cancelResetButton"),
  confirmResetButton: document.querySelector("#confirmResetButton"),
  importDialog: document.querySelector("#importDialog"),
  importDialogMessage: document.querySelector("#importDialogMessage"),
  cancelImportButton: document.querySelector("#cancelImportButton"),
  confirmImportButton: document.querySelector("#confirmImportButton"),
  importFileInput: document.querySelector("#importFileInput"),
  pauseDialog: document.querySelector("#pauseDialog"),
  pauseDialogMessage: document.querySelector("#pauseDialogMessage"),
  cancelPauseButton: document.querySelector("#cancelPauseButton"),
  confirmPauseButton: document.querySelector("#confirmPauseButton"),
  overrideDiscardDialog: document.querySelector("#overrideDiscardDialog"),
  overrideDiscardMessage: document.querySelector(
    "#overrideDiscardMessage",
  ),
  cancelOverrideDiscardButton: document.querySelector(
    "#cancelOverrideDiscardButton",
  ),
  confirmOverrideDiscardButton: document.querySelector(
    "#confirmOverrideDiscardButton",
  ),
  recoveryDialog: document.querySelector("#recoveryDialog"),
  closeRecoveryDialog: document.querySelector("#closeRecoveryDialog"),
  recoveryList: document.querySelector("#recoveryList"),
  updateDialog: document.querySelector("#updateDialog"),
  updateDialogTitle: document.querySelector("#updateDialogTitle"),
  updateDialogMessage: document.querySelector("#updateDialogMessage"),
  updateNotes: document.querySelector("#updateNotes"),
  closeUpdateButton: document.querySelector("#closeUpdateButton"),
  openUpdateButton: document.querySelector("#openUpdateButton"),
  toast: document.querySelector("#toast"),
  checkinCalendarDialog: document.querySelector("#checkinCalendarDialog"),
  checkinCalendarTitle: document.querySelector("#checkinCalendarTitle"),
  closeCheckinCalendar: document.querySelector("#closeCheckinCalendar"),
  previousCheckinMonth: document.querySelector("#previousCheckinMonth"),
  nextCheckinMonth: document.querySelector("#nextCheckinMonth"),
  currentCheckinMonth: document.querySelector("#currentCheckinMonth"),
  checkinMonthTitle: document.querySelector("#checkinMonthTitle"),
  checkinCalendarGrid: document.querySelector("#checkinCalendarGrid"),
  checkinCalendarNote: document.querySelector("#checkinCalendarNote"),
  previousReviewDayButton: document.querySelector("#previousReviewDayButton"),
  nextReviewDayButton: document.querySelector("#nextReviewDayButton"),
  goTodayReviewButton: document.querySelector("#goTodayReviewButton"),
  reviewReminderField: document.querySelector("#reviewReminderField"),
  reviewReminderToggle: document.querySelector("#reviewReminderToggle"),
  reviewReminderTime: document.querySelector("#reviewReminderTime"),
  reviewReminderStatus: document.querySelector("#reviewReminderStatus"),
  reviewArchiveBanner: document.querySelector("#reviewArchiveBanner"),
  reviewArchiveMessage: document.querySelector("#reviewArchiveMessage"),
  openReviewArchiveButton: document.querySelector("#openReviewArchiveButton"),
  openReviewExportButton: document.querySelector("#openReviewExportButton"),
  reviewDecemberExportBanner: document.querySelector(
    "#reviewDecemberExportBanner",
  ),
  exportCurrentYearReviewButton: document.querySelector(
    "#exportCurrentYearReviewButton",
  ),
  reviewActivitySummary: document.querySelector("#reviewActivitySummary"),
  reviewScheduleList: document.querySelector("#reviewScheduleList"),
  reviewTodoList: document.querySelector("#reviewTodoList"),
  reviewCheckinList: document.querySelector("#reviewCheckinList"),
  reviewForm: document.querySelector("#reviewForm"),
  reviewSummary: document.querySelector("#reviewSummary"),
  reviewReflection: document.querySelector("#reviewReflection"),
  reviewInspiration: document.querySelector("#reviewInspiration"),
  reviewSaveState: document.querySelector("#reviewSaveState"),
  saveReviewButton: document.querySelector("#saveReviewButton"),
  reviewReadonlyNote: document.querySelector("#reviewReadonlyNote"),
  unsavedReviewDialog: document.querySelector("#unsavedReviewDialog"),
  cancelLeaveReviewButton: document.querySelector("#cancelLeaveReviewButton"),
  discardReviewChangesButton: document.querySelector(
    "#discardReviewChangesButton",
  ),
  reviewArchiveDialog: document.querySelector("#reviewArchiveDialog"),
  reviewArchiveDialogMessage: document.querySelector(
    "#reviewArchiveDialogMessage",
  ),
  exportReviewArchiveButton: document.querySelector(
    "#exportReviewArchiveButton",
  ),
  discardReviewArchiveButton: document.querySelector(
    "#discardReviewArchiveButton",
  ),
  reviewArchiveConfirm: document.querySelector("#reviewArchiveConfirm"),
  reviewArchiveConfirmMessage: document.querySelector(
    "#reviewArchiveConfirmMessage",
  ),
  confirmReviewArchiveButton: document.querySelector(
    "#confirmReviewArchiveButton",
  ),
  cancelReviewArchiveConfirmButton: document.querySelector(
    "#cancelReviewArchiveConfirmButton",
  ),
  categoryDialog: document.querySelector("#categoryDialog"),
  closeCategoryDialog: document.querySelector("#closeCategoryDialog"),
  categoryList: document.querySelector("#categoryList"),
  newCategoryName: document.querySelector("#newCategoryName"),
  addCategoryButton: document.querySelector("#addCategoryButton"),
  migrationDialog: document.querySelector("#migrationDialog"),
  migrationDialogTitle: document.querySelector("#migrationDialogTitle"),
  closeMigrationDialog: document.querySelector("#closeMigrationDialog"),
  migrationList: document.querySelector("#migrationList"),
  migrationError: document.querySelector("#migrationError"),
  skipMigrationButton: document.querySelector("#skipMigrationButton"),
  confirmMigrationButton: document.querySelector("#confirmMigrationButton"),
  exportMigrationReviewButton: document.querySelector(
    "#exportMigrationReviewButton",
  ),
  reviewExportDialog: document.querySelector("#reviewExportDialog"),
  closeReviewExportDialog: document.querySelector("#closeReviewExportDialog"),
  reviewExportAnchor: document.querySelector("#reviewExportAnchor"),
  reviewExportScopeInputs: document.querySelectorAll(
    'input[name="reviewExportScope"]',
  ),
  reviewExportFormatInputs: document.querySelectorAll(
    'input[name="reviewExportFormat"]',
  ),
  reviewExportWeekRange: document.querySelector("#reviewExportWeekRange"),
  reviewExportMonthRange: document.querySelector("#reviewExportMonthRange"),
  reviewExportYearRange: document.querySelector("#reviewExportYearRange"),
  reviewExportCount: document.querySelector("#reviewExportCount"),
  cancelReviewExportButton: document.querySelector("#cancelReviewExportButton"),
  confirmReviewExportButton: document.querySelector("#confirmReviewExportButton"),
  bulkDialog: document.querySelector("#bulkDialog"),
  bulkDialogSummary: document.querySelector("#bulkDialogSummary"),
  bulkCategorizeButton: document.querySelector("#bulkCategorizeButton"),
  bulkPauseButton: document.querySelector("#bulkPauseButton"),
  bulkArchiveButton: document.querySelector("#bulkArchiveButton"),
  bulkDeleteButton: document.querySelector("#bulkDeleteButton"),
  cancelBulkDialogButton: document.querySelector("#cancelBulkDialogButton"),
  bulkCategoryDialog: document.querySelector("#bulkCategoryDialog"),
  bulkCategorySelect: document.querySelector("#bulkCategorySelect"),
  cancelBulkCategoryButton: document.querySelector("#cancelBulkCategoryButton"),
  confirmBulkCategoryButton: document.querySelector("#confirmBulkCategoryButton"),
  bulkConfirmDialog: document.querySelector("#bulkConfirmDialog"),
  bulkConfirmTitle: document.querySelector("#bulkConfirmTitle"),
  bulkConfirmMessage: document.querySelector("#bulkConfirmMessage"),
  cancelBulkConfirmButton: document.querySelector("#cancelBulkConfirmButton"),
  confirmBulkActionButton: document.querySelector("#confirmBulkActionButton"),
  tutorialDialog: document.querySelector("#tutorialDialog"),
  closeTutorialDialog: document.querySelector("#closeTutorialDialog"),
  tutorialTopicList: document.querySelector("#tutorialTopicList"),
  tutorialArticle: document.querySelector("#tutorialArticle"),
  focusProjectList: document.querySelector("#focusProjectList"),
  focusFlowList: document.querySelector("#focusFlowList"),
  focusTotalTime: document.querySelector("#focusTotalTime"),
  focusPasswordStatus: document.querySelector("#focusPasswordStatus"),
  configureFocusPasswordButton: document.querySelector("#configureFocusPasswordButton"),
  addFocusProjectButton: document.querySelector("#addFocusProjectButton"),
  addFocusFlowButton: document.querySelector("#addFocusFlowButton"),
  focusProjectDialog: document.querySelector("#focusProjectDialog"),
  focusProjectForm: document.querySelector("#focusProjectForm"),
  focusProjectDialogTitle: document.querySelector("#focusProjectDialogTitle"),
  focusProjectName: document.querySelector("#focusProjectName"),
  focusProjectTypeInputs: document.querySelectorAll('input[name="focusProjectType"]'),
  focusProjectMinutes: document.querySelector("#focusProjectMinutes"),
  focusProjectNotes: document.querySelector("#focusProjectNotes"),
  focusProjectError: document.querySelector("#focusProjectError"),
  cancelFocusProjectButton: document.querySelector("#cancelFocusProjectButton"),
  focusFlowDialog: document.querySelector("#focusFlowDialog"),
  focusFlowForm: document.querySelector("#focusFlowForm"),
  focusFlowDialogTitle: document.querySelector("#focusFlowDialogTitle"),
  focusFlowName: document.querySelector("#focusFlowName"),
  focusFlowProject: document.querySelector("#focusFlowProject"),
  focusFlowProjectPhase: document.querySelector("#focusFlowProjectPhase"),
  focusFlowNotes: document.querySelector("#focusFlowNotes"),
  focusFlowStepSelect: document.querySelector("#focusFlowStepSelect"),
  focusFlowStepMinutes: document.querySelector("#focusFlowStepMinutes"),
  addFocusFlowStepButton: document.querySelector("#addFocusFlowStepButton"),
  focusFlowSteps: document.querySelector("#focusFlowSteps"),
  focusFlowError: document.querySelector("#focusFlowError"),
  cancelFocusFlowButton: document.querySelector("#cancelFocusFlowButton"),
  focusPasswordDialog: document.querySelector("#focusPasswordDialog"),
  focusPasswordForm: document.querySelector("#focusPasswordForm"),
  currentFocusPasswordField: document.querySelector("#currentFocusPasswordField"),
  currentFocusPassword: document.querySelector("#currentFocusPassword"),
  newFocusPassword: document.querySelector("#newFocusPassword"),
  confirmFocusPassword: document.querySelector("#confirmFocusPassword"),
  focusPasswordError: document.querySelector("#focusPasswordError"),
  clearFocusPasswordButton: document.querySelector("#clearFocusPasswordButton"),
  cancelFocusPasswordButton: document.querySelector("#cancelFocusPasswordButton"),
  focusLockCard: document.querySelector("#focusLockCard"),
  focusLockStatus: document.querySelector("#focusLockStatus"),
  focusLockBadge: document.querySelector("#focusLockBadge"),
  focusLockDetail: document.querySelector("#focusLockDetail"),
  focusAllowedAppsSummary: document.querySelector(
    "#focusAllowedAppsSummary",
  ),
  openFocusLockSettingsButton: document.querySelector(
    "#openFocusLockSettingsButton",
  ),
  configureFocusAllowedAppsButton: document.querySelector(
    "#configureFocusAllowedAppsButton",
  ),
  focusAllowlistDialog: document.querySelector("#focusAllowlistDialog"),
  closeFocusAllowlistDialog: document.querySelector(
    "#closeFocusAllowlistDialog",
  ),
  focusAllowlistSearch: document.querySelector("#focusAllowlistSearch"),
  focusAllowlistList: document.querySelector("#focusAllowlistList"),
  focusAllowlistError: document.querySelector("#focusAllowlistError"),
  cancelFocusAllowlistButton: document.querySelector(
    "#cancelFocusAllowlistButton",
  ),
  saveFocusAllowlistButton: document.querySelector(
    "#saveFocusAllowlistButton",
  ),
  focusProjectCalendarDialog: document.querySelector(
    "#focusProjectCalendarDialog",
  ),
  focusCalendarTitle: document.querySelector("#focusCalendarTitle"),
  closeFocusCalendarDialog: document.querySelector(
    "#closeFocusCalendarDialog",
  ),
  previousFocusCalendarMonth: document.querySelector(
    "#previousFocusCalendarMonth",
  ),
  focusCalendarMonthTitle: document.querySelector(
    "#focusCalendarMonthTitle",
  ),
  currentFocusCalendarMonth: document.querySelector(
    "#currentFocusCalendarMonth",
  ),
  nextFocusCalendarMonth: document.querySelector(
    "#nextFocusCalendarMonth",
  ),
  focusCalendarGrid: document.querySelector("#focusCalendarGrid"),
  focusCalendarSummary: document.querySelector("#focusCalendarSummary"),
  focusCalendarDetail: document.querySelector("#focusCalendarDetail"),
  closeFocusCalendarButton: document.querySelector(
    "#closeFocusCalendarButton",
  ),
  focusRunner: document.querySelector("#focusRunner"),
  focusRunnerBackground: document.querySelector("#focusRunnerBackground"),
  focusRunnerTitle: document.querySelector("#focusRunnerTitle"),
  focusRunnerStage: document.querySelector("#focusRunnerStage"),
  focusRunnerQuote: document.querySelector("#focusRunnerQuote"),
  focusRunnerTime: document.querySelector("#focusRunnerTime"),
  focusRunnerProgress: document.querySelector("#focusRunnerProgress"),
  focusRunnerStepLabel: document.querySelector("#focusRunnerStepLabel"),
  focusLockWarning: document.querySelector("#focusLockWarning"),
  openFocusAllowedAppsButton: document.querySelector(
    "#openFocusAllowedAppsButton",
  ),
  focusAllowedAppsPanel: document.querySelector("#focusAllowedAppsPanel"),
  closeFocusAllowedAppsButton: document.querySelector(
    "#closeFocusAllowedAppsButton",
  ),
  focusAllowedAppsList: document.querySelector("#focusAllowedAppsList"),
  pauseFocusButton: document.querySelector("#pauseFocusButton"),
  exitFocusButton: document.querySelector("#exitFocusButton"),
  focusPauseOverlay: document.querySelector("#focusPauseOverlay"),
  continueFocusButton: document.querySelector("#continueFocusButton"),
  endPausedFocusButton: document.querySelector("#endPausedFocusButton"),
  focusExitDialog: document.querySelector("#focusExitDialog"),
  focusExitPasswordField: document.querySelector("#focusExitPasswordField"),
  focusExitPassword: document.querySelector("#focusExitPassword"),
  focusExitError: document.querySelector("#focusExitError"),
  cancelFocusExitButton: document.querySelector("#cancelFocusExitButton"),
  confirmFocusExitButton: document.querySelector("#confirmFocusExitButton"),
  focusPasswordResetDialog: document.querySelector("#focusPasswordResetDialog"),
  focusPasswordResetMessage: document.querySelector("#focusPasswordResetMessage"),
  focusPasswordResetLabel: document.querySelector("#focusPasswordResetLabel"),
  focusPasswordResetInput: document.querySelector("#focusPasswordResetInput"),
  focusPasswordResetError: document.querySelector("#focusPasswordResetError"),
  cancelFocusPasswordResetButton: document.querySelector("#cancelFocusPasswordResetButton"),
  confirmFocusPasswordResetButton: document.querySelector("#confirmFocusPasswordResetButton"),
  focusQuoteInput: document.querySelector("#focusQuoteInput"),
  addFocusQuoteButton: document.querySelector("#addFocusQuoteButton"),
  focusQuoteList: document.querySelector("#focusQuoteList"),
  focusWallpaperInput: document.querySelector("#focusWallpaperInput"),
  focusWallpaperList: document.querySelector("#focusWallpaperList"),
  focusWallpaperPreview: document.querySelector("#focusWallpaperPreview"),
  focusWallpaperPreviewImage: document.querySelector(
    "#focusWallpaperPreviewImage",
  ),
  focusWallpaperPreviewName: document.querySelector(
    "#focusWallpaperPreviewName",
  ),
};

const initialData = loadInitialData();
const state = {
  events: initialData.events,
  categories: initialData.categories,
  yearMigrationCompletedFor: initialData.yearMigrationCompletedFor,
  reviewEntries: initialData.reviewEntries,
  reviewReminder: initialData.reviewReminder,
  projects: initialData.projects,
  projectUpdates: initialData.projectUpdates,
  projectPhases: initialData.projectPhases,
  projectMilestones: initialData.projectMilestones,
  projectFocusRuns: initialData.projectFocusRuns,
  focusProjects: initialData.focusProjects,
  focusFlows: initialData.focusFlows,
  focusQuotes: initialData.focusQuotes,
  focusWallpapers: initialData.focusWallpapers,
  focusPassword: initialData.focusPassword,
  previewFocusWallpaperId: null,
  account: initialData.account,
  authenticated: initialData.authenticated,
  storageCorrupt: initialData.storageCorrupt,
  platform: nativeApp ? "android" : "web",
  view: "day",
  selectedDate: todayISO(),
  weekCursor: startOfWeek(todayISO()),
  monthCursor: startOfMonth(todayISO()),
  editing: null,
  pendingDelete: null,
  pendingArchive: null,
  restoringActivityId: null,
  activityQuery: "",
  activityPageMode: "activities",
  projectYear: Number(todayISO().slice(0, 4)),
  activeProjectId: null,
  editingProjectId: null,
  editingProjectUpdateId: null,
  autoScrollDay: true,
  dayScrollTarget: null,
  notificationStatus: null,
  pendingImportEvents: null,
  pendingImportCategories: null,
  pendingImportMigrationYear: null,
  pendingImportReviewEntries: null,
  pendingImportReviewReminder: null,
  pendingImportFocus: null,
  pendingImportProjects: null,
  pendingImportProjectUpdates: null,
  pendingImportProjectPhases: null,
  pendingImportProjectMilestones: null,
  pendingImportProjectFocusRuns: null,
  projectDetailTab: "plan",
  projectDetailOpen: false,
  batchSchedule: false,
  batchMode: "day",
  batchDate: todayISO(),
  batchWeek: startOfWeek(todayISO()),
  batchAnchor: null,
  batchSelection: null,
  batchViewStart: 0,
  batchViewEnd: 48,
  batchFormContext: false,
  batchPending: [],
  batchPendingContext: null,
  batchPanelPosition: null,
  batchReturnView: "day",
  projectFilterId: null,
  editingProjectPhaseId: null,
  editingProjectMilestoneId: null,
  pendingSeriesEdit: null,
  pendingPause: null,
  pendingUpdate: null,
  activityCategoryFilter: "",
  selectionMode: false,
  selectedActivityIds: new Set(),
  visibleActivityIds: [],
  pendingBulkAction: null,
  pendingGenericConfirm: null,
  archiveMode: false,
  archiveYear: Number(todayISO().slice(0, 4)),
  checkinCalendarId: null,
  checkinEditableDate: null,
  checkinMonthCursor: startOfMonth(todayISO()),
  reviewDate: todayISO(),
  reviewDirty: false,
  reviewLoadedDate: null,
  pendingReviewNavigation: null,
  pendingReviewArchiveMode: null,
  reviewExportScope: "week",
  migrationSelections: new Map(),
  tutorialTopicId: null,
  activityDrafts: readActivityDrafts(),
  draftKind: null,
  draftTouched: false,
  draftSaveTimer: null,
  focusTab: "projects",
  editingFocusProjectId: null,
  editingFocusFlowId: null,
  focusFlowDraftSteps: [],
  focusRun: null,
  focusTimer: null,
  focusAssetUrl: null,
  focusAssetWallpaperId: null,
  focusRunFinished: false,
  focusLockStatus: {
    supported: nativeApp,
    serviceEnabled: false,
    allowedPackages: [],
    error: null,
  },
  focusLaunchableApps: [],
  focusAllowlistDraft: new Set(),
  focusCalendarProjectId: null,
  focusCalendarMonth: startOfMonth(todayISO()),
  focusCalendarSelectedDate: null,
};

let toastTimer = null;
let focusLockSyncQueue = Promise.resolve();

function startOfWeek(isoDate) {
  return addDays(isoDate, -mondayBasedWeekday(isoDate));
}

function endOfWeek(isoDate) {
  return addDays(startOfWeek(isoDate), 6);
}

function loadInitialData() {
  if (nativeApp) {
    const loaded = migrateNativeState();
    if (loaded.status === "ok") {
      return {
        events: loaded.state.events,
        categories: loaded.state.categories,
        yearMigrationCompletedFor:
          loaded.state.yearMigrationCompletedFor,
        reviewEntries: loaded.state.reviewEntries,
        reviewReminder: loaded.state.reviewReminder,
        projects: loaded.state.projects,
        projectUpdates: loaded.state.projectUpdates,
        projectPhases: loaded.state.projectPhases,
        projectMilestones: loaded.state.projectMilestones,
        projectFocusRuns: loaded.state.projectFocusRuns,
        focusProjects: loaded.state.focusProjects,
        focusFlows: loaded.state.focusFlows,
        focusQuotes: loaded.state.focusQuotes,
        focusWallpapers: loaded.state.focusWallpapers,
        focusPassword: loaded.state.focusPassword,
        account: loaded.state.account,
        authenticated: loaded.state.sessionActive,
        storageCorrupt: false,
      };
    }

    if (loaded.status === "migrate") {
      return {
        events: loaded.state.events,
        categories: loaded.state.categories,
        yearMigrationCompletedFor:
          loaded.state.yearMigrationCompletedFor,
        reviewEntries: loaded.state.reviewEntries,
        reviewReminder: loaded.state.reviewReminder,
        projects: loaded.state.projects,
        projectUpdates: loaded.state.projectUpdates,
        projectPhases: loaded.state.projectPhases,
        projectMilestones: loaded.state.projectMilestones,
        projectFocusRuns: loaded.state.projectFocusRuns,
        focusProjects: loaded.state.focusProjects,
        focusFlows: loaded.state.focusFlows,
        focusQuotes: loaded.state.focusQuotes,
        focusWallpapers: loaded.state.focusWallpapers,
        focusPassword: loaded.state.focusPassword,
        account: loaded.state.account,
        authenticated: loaded.state.sessionActive,
        storageCorrupt: false,
      };
    }

    return {
      events: [],
      categories: [],
      yearMigrationCompletedFor: Number(todayISO().slice(0, 4)),
      reviewEntries: [],
      reviewReminder: normalizeReviewReminder(DEFAULT_REVIEW_REMINDER),
      ...emptyFocusState(),
      ...emptyProjectState(),
      account: null,
      authenticated: false,
      storageCorrupt: loaded.status === "corrupt",
    };
  }

  try {
    const loaded = readWebState();
    return {
      events: loaded.events,
      categories: loaded.categories,
      yearMigrationCompletedFor: loaded.yearMigrationCompletedFor,
      reviewEntries: loaded.reviewEntries,
      reviewReminder: loaded.reviewReminder,
      projects: loaded.projects,
      projectUpdates: loaded.projectUpdates,
      projectPhases: loaded.projectPhases,
      projectMilestones: loaded.projectMilestones,
      projectFocusRuns: loaded.projectFocusRuns,
      focusProjects: loaded.focusProjects,
      focusFlows: loaded.focusFlows,
      focusQuotes: loaded.focusQuotes,
      focusWallpapers: loaded.focusWallpapers,
      focusPassword: loaded.focusPassword,
      account: null,
      authenticated: true,
      storageCorrupt: false,
    };
  } catch (error) {
    console.error("读取本地活动失败", error);
    return {
      events: [],
      categories: [],
      yearMigrationCompletedFor: Number(todayISO().slice(0, 4)),
      reviewEntries: [],
      reviewReminder: normalizeReviewReminder(DEFAULT_REVIEW_REMINDER),
      ...emptyFocusState(),
      ...emptyProjectState(),
      account: null,
      authenticated: true,
      storageCorrupt: false,
    };
  }
}

function persistEvents() {
  try {
    if (nativeApp) {
      if (!state.account) {
        throw new Error("没有可用的本地账户");
      }
      writeNativeState({
        account: state.account,
        sessionActive: state.authenticated,
        events: state.events,
        categories: state.categories,
        yearMigrationCompletedFor: state.yearMigrationCompletedFor,
        reviewEntries: state.reviewEntries,
        reviewReminder: state.reviewReminder,
        focusProjects: state.focusProjects,
        focusFlows: state.focusFlows,
        focusQuotes: state.focusQuotes,
        focusWallpapers: state.focusWallpapers,
        focusPassword: state.focusPassword,
        projects: state.projects,
        projectUpdates: state.projectUpdates,
        projectPhases: state.projectPhases,
        projectMilestones: state.projectMilestones,
        projectFocusRuns: state.projectFocusRuns,
      });
    } else {
      writeWebState({
        events: state.events,
        categories: state.categories,
        yearMigrationCompletedFor: state.yearMigrationCompletedFor,
        reviewEntries: state.reviewEntries,
        reviewReminder: state.reviewReminder,
        focusProjects: state.focusProjects,
        focusFlows: state.focusFlows,
        focusQuotes: state.focusQuotes,
        focusWallpapers: state.focusWallpapers,
        focusPassword: state.focusPassword,
        projects: state.projects,
        projectUpdates: state.projectUpdates,
        projectPhases: state.projectPhases,
        projectMilestones: state.projectMilestones,
        projectFocusRuns: state.projectFocusRuns,
      });
    }
    if (nativeApp && state.authenticated) {
      void syncNativeWidgetSnapshot(state.events);
    }
    void refreshNativeNotifications();
    return true;
  } catch (error) {
    console.error("保存本地活动失败", error);
    showToast("保存失败，请检查设备可用空间");
    return false;
  }
}

function notificationStatusText(status) {
  if (!nativeApp) {
    return "网页版不发送系统提醒。";
  }
  if (!status) {
    return "正在检查通知权限…";
  }
  if (!status?.supported) {
    return "当前设备未提供本地通知能力。";
  }
  if (status.channelState?.notificationsEnabled === false) {
    return "系统已关闭本应用通知；请在系统设置中重新允许通知。";
  }
  if (status.display === "error") {
    return "提醒同步失败，请重新打开应用后再试。";
  }
  if (!status.granted) {
    return "通知权限未开启，活动提醒不会送达。";
  }
  if (status.scheduled > 0) {
    const downgraded = status.downgraded > 0
      ? `，其中 ${status.downgraded} 次闹钟因权限不足已降级`
      : "";
    const alarm =
      status.alarmPlanned > 0
        ? `；闹钟计划 ${status.alarmPlanned} 次，系统实际排程 ${status.alarmScheduled ?? 0} 个系列`
        : "";
    const error = status.lastError ? `；${status.lastError}` : "";
    return `通知权限已开启，当前已安排 ${status.scheduled} 次提醒${alarm}${downgraded}${error}。`;
  }
  return "通知权限已开启，目前没有待安排的活动提醒。";
}

function renderNotificationStatus() {
  const message = notificationStatusText(state.notificationStatus);
  elements.notificationPermissionText.textContent = message;
  elements.reminderStatusNote.textContent = message;
  const exactGranted = state.notificationStatus?.exactAlarmGranted;
  elements.exactAlarmPermissionText.textContent = exactGranted
    ? "精确闹钟权限已开启，闹钟提醒会尽量准点触发。"
    : "精确闹钟权限未开启；选择闹钟的活动会按普通通知降级。";
  if (state.notificationStatus?.nextAt) {
    const nextAt = new Date(state.notificationStatus.nextAt);
    if (!Number.isNaN(nextAt.getTime())) {
      elements.exactAlarmPermissionText.textContent +=
        ` 下一项：${nextAt.getMonth() + 1}月${nextAt.getDate()}日 ${String(nextAt.getHours()).padStart(2, "0")}:${String(nextAt.getMinutes()).padStart(2, "0")}。`;
    }
  }
  const channels = state.notificationStatus?.channelState;
  if (!channels) {
    elements.channelStatusText.textContent = "正在检查通知通道…";
  } else if (!channels.supported) {
    elements.channelStatusText.textContent =
      "当前系统无法读取通知通道状态；可用下方设置入口检查。";
  } else if (channels.notificationChannelBlocked) {
    elements.channelStatusText.textContent =
      "「活动通知」通道已关闭，普通通知不会显示；请打开通知总设置。";
  } else if (channels.alarmChannelBlocked) {
    elements.channelStatusText.textContent =
      "「活动闹钟」通道已关闭，闹钟会改用「活动通知」通道；请打开闹钟通道设置。";
  } else {
    elements.channelStatusText.textContent =
      "「活动通知」与「活动闹钟」通道均已开启。";
  }
}

async function refreshNativeNotifications() {
  if (!nativeApp || !state.authenticated || !state.account) {
    return;
  }

  try {
    const focusCompletionAt = focusRunExpectedEndAt(state.focusRun);
    state.notificationStatus =
      await syncScheduledNotifications(state.events, {
        endDate: `${Math.max(
          Number(todayISO().slice(0, 4)),
          state.yearMigrationCompletedFor,
        )}-12-31`,
        reviewReminder: state.reviewReminder,
        migrationReminder: {
          enabled:
            state.yearMigrationCompletedFor <
            Number(todayISO().slice(0, 4)) + 1,
          targetYear: Number(todayISO().slice(0, 4)) + 1,
        },
        focusCompletion: focusCompletionAt
          ? {
              sessionId: state.focusRun.id,
              title: state.focusRun.title,
              at: focusCompletionAt,
            }
          : null,
      });
  } catch (error) {
    console.error("同步活动提醒失败", error);
    state.notificationStatus = {
      supported: true,
      granted: false,
      display: "error",
      scheduled: 0,
    };
  }
  renderNotificationStatus();
}

function currentReminderMode() {
  return (
    [...elements.reminderModeInputs].find((input) => input.checked)?.value ??
    "none"
  );
}

function setReminderMode(mode) {
  for (const input of elements.reminderModeInputs) {
    input.checked = input.value === mode;
  }
  updateReminderUi();
}

function updateReminderUi() {
  if (!nativeApp) {
    elements.reminderField.hidden = true;
    return;
  }

  const enabled = currentReminderMode() !== "none";
  elements.reminderMinutesField.classList.toggle(
    "is-disabled",
    !enabled,
  );
  elements.reminderMinutesBefore.disabled = !enabled;
  elements.reminderMinutesBefore.required = enabled;
  elements.reminderField.classList.toggle("is-disabled", !enabled);
}

function renderAuthScreen() {
  const corrupt = state.storageCorrupt;
  const hasAccount = Boolean(state.account);

  elements.authError.hidden = true;
  elements.resetError.hidden = true;
  elements.authSubmitButton.disabled = false;

  if (corrupt) {
    elements.authKicker.textContent = "存储错误";
    elements.authTitle.textContent = "无法读取本地账户";
    elements.authDescription.textContent =
      "应用没有覆盖原有数据。若已保留活动备份，可重置本地账户后重新导入。";
    elements.authForm.hidden = true;
    elements.forgotPasswordButton.hidden = false;
    elements.forgotPasswordButton.textContent = "重置本地账户";
    return;
  }

  elements.authForm.hidden = false;
  elements.authPassword.value = "";
  elements.authPasswordConfirm.value = "";
  elements.authConfirmField.hidden = hasAccount;
  elements.authPasswordConfirm.required = !hasAccount;
  elements.authPassword.autocomplete = hasAccount
    ? "current-password"
    : "new-password";
  elements.authUsername.value = hasAccount
    ? state.account.username
    : "";
  elements.authUsername.readOnly = hasAccount;
  elements.authKicker.textContent = "仅保存在这台手机";
  elements.authTitle.textContent = hasAccount ? "登录" : "创建账户";
  elements.authDescription.textContent = hasAccount
    ? "输入密码继续。登录状态会在此设备上保持。"
    : "创建本地账户后即可导入网页版导出的活动。";
  elements.authSubmitButton.textContent = hasAccount
    ? "登录并进入"
    : "创建并进入";
  elements.forgotPasswordButton.hidden = !hasAccount;
  elements.forgotPasswordButton.textContent = "忘记密码？";
}

function updateAppAccess() {
  if (!nativeApp) {
    elements.authScreen.hidden = true;
    elements.appShell.hidden = false;
    elements.addFab.hidden = false;
    elements.accountButton.hidden = true;
    return;
  }

  const needsAuth = !state.account || !state.authenticated;
  elements.authScreen.hidden = !needsAuth;
  elements.appShell.hidden = needsAuth;
  elements.addFab.hidden = needsAuth;
  elements.accountButton.hidden = needsAuth;

  if (needsAuth) {
    renderAuthScreen();
  }
}

function configurePlatformControls() {
  document.body.classList.toggle("is-native", nativeApp);
  document.body.classList.toggle("is-web", !nativeApp);
  elements.webPreviewBanner.hidden = nativeApp;
  elements.androidDownloadButton.hidden = nativeApp;
  elements.webExportButton.hidden = nativeApp;
  elements.accountButton.hidden = true;
  elements.reminderField.hidden = !nativeApp;
  elements.todoReminderField.hidden = !nativeApp;
  elements.checkinReminderField.hidden = !nativeApp;
  elements.reviewReminderField.hidden = !nativeApp;
}

function openOccurrenceFromExternal({
  seriesId,
  date,
  originalDate,
  kind,
}) {
  if (!state.authenticated) {
    return;
  }
  if (
    kind === "checkinGroup" ||
    kind === "checkinSummary" ||
    seriesId?.startsWith("checkin-group:")
  ) {
    state.view = "activity";
    state.archiveMode = false;
    render();
    requestAnimationFrame(() => {
      elements.checkinActivitySection.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
    return;
  }

  const series = state.events.find((event) => event.id === seriesId);
  if (series?.kind === "todo") {
    state.selectedDate = series.deadlineDate;
    state.monthCursor = startOfMonth(series.deadlineDate);
    state.view = "day";
    state.autoScrollDay = true;
    state.dayScrollTarget =
      timeToMinutes(series.deadlineTime) - 60;
    render();
    if (!isActivityArchived(series)) {
      openTodoEditDialog(series);
    }
    return;
  }
  if (series?.kind === "checkin") {
    state.selectedDate = date || series.createdAt.slice(0, 10);
    state.monthCursor = startOfMonth(state.selectedDate);
    state.view = "day";
    render();
    if (!isActivityArchived(series)) {
      openCheckinCalendar(series, todayISO(), {
        editableDate: todayISO(),
      });
    }
    return;
  }
  if (!series || getOccurrenceIndex(series, originalDate) === null) {
    showToast("这条提醒对应的活动已不存在");
    return;
  }

  const occurrences = occurrencesOnDate(state.events, date);
  const occurrence = occurrences.find(
    (item) =>
      item.series.id === seriesId && item.originalDate === originalDate,
  );
  state.selectedDate = date;
  state.monthCursor = startOfMonth(date);
  state.view = "day";
  state.autoScrollDay = true;
  state.dayScrollTarget =
    timeToMinutes(occurrence?.series.startTime ?? series.startTime) - 60;
  render({ scrollTargetMinutes: state.dayScrollTarget });
}

function handleNotificationAction({
  seriesId,
  occurrenceDate,
  effectiveDate,
  activityKind,
  focusSessionId,
}) {
  if (activityKind === "focusCompletion") {
    if (state.focusRun) {
      void displayFocusRunner(state.focusRun).then(() => {
        tickFocusRun();
      });
    } else {
      state.view = "focus";
      render();
      showToast(
        focusSessionId
          ? "这次专注已经结束"
          : "已打开专注空间",
      );
    }
    return;
  }
  if (activityKind === "yearMigration") {
    state.view = "activity";
    state.archiveMode = false;
    render();
    if (migrationIsDue()) {
      openMigrationDialog();
    }
    return;
  }
  if (activityKind === "dailyReview") {
    state.reviewDate = todayISO();
    state.reviewLoadedDate = null;
    state.view = "review";
    render();
    return;
  }
  openOccurrenceFromExternal({
    seriesId,
    date: effectiveDate || occurrenceDate,
    originalDate: occurrenceDate,
    kind: activityKind,
  });
}

async function handleWidgetLaunch() {
  if (!nativeApp || !state.authenticated) {
    return;
  }
  try {
    const target = await consumeWidgetLaunch();
    if (target) {
      openOccurrenceFromExternal(target);
    }
  } catch (error) {
    console.error("读取桌面组件入口失败", error);
  }
}

async function handleAlarmLaunch() {
  if (!nativeApp || !state.authenticated) {
    return;
  }
  try {
    const target = await consumeAlarmLaunch();
    if (target) {
      openOccurrenceFromExternal(target);
    }
  } catch (error) {
    console.error("读取闹钟入口失败", error);
  }
}

async function handleAuthSubmit(event) {
  event.preventDefault();
  const username = elements.authUsername.value.trim();
  const password = elements.authPassword.value;
  const confirmation = elements.authPasswordConfirm.value;
  elements.authError.hidden = true;
  elements.authSubmitButton.disabled = true;

  try {
    if (!state.account) {
      const validationError = validateAccountInput(
        username,
        password,
        confirmation,
      );
      if (validationError) {
        throw new Error(validationError);
      }

      state.account = await createLocalAccount({
        username,
        password,
      });
      state.events = [];
      state.categories = [];
      state.yearMigrationCompletedFor = Number(todayISO().slice(0, 4));
      state.reviewEntries = [];
      state.reviewReminder = normalizeReviewReminder(
        DEFAULT_REVIEW_REMINDER,
      );
      Object.assign(state, emptyFocusState());
      Object.assign(state, emptyProjectState());
      state.authenticated = true;
      state.storageCorrupt = false;
      persistEvents();
      updateAppAccess();
      render();
      showToast("本地账户已创建");
    } else {
      const valid =
        username === state.account.username &&
        (await verifyAccountPassword(state.account, password));
      if (!valid) {
        throw new Error("账户名或密码不正确");
      }

      state.authenticated = true;
      persistEvents();
      updateAppAccess();
      render();
      showToast("已登录");
    }

    void refreshNativeNotifications();
    void syncNativeWidgetSnapshot(state.events);
    void handleWidgetLaunch();
    requestAnimationFrame(() => {
      if (maybeRestoreFocusSession()) {
        return;
      }
      if (migrationIsMandatory()) {
        openMigrationDialog();
      } else {
        maybePromptReviewArchive();
      }
    });
  } catch (error) {
    elements.authError.textContent = error.message;
    elements.authError.hidden = false;
  } finally {
    elements.authSubmitButton.disabled = false;
  }
}

function openAccountDialog() {
  if (!nativeApp || !state.account) {
    return;
  }

  elements.accountName.textContent = state.account.username;
  elements.accountVersionText.textContent = `当前版本 v${APP_VERSION}`;
  renderBackupStatus();
  renderNotificationStatus();
  elements.accountDialog.showModal();
  void refreshNativeNotifications();
}

function formatStoredTime(value) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) {
    return "尚未手动导出";
  }
  return `${date.getMonth() + 1}月${date.getDate()}日 ${String(
    date.getHours(),
  ).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function renderBackupStatus() {
  if (!nativeApp) {
    elements.backupStatusText.textContent = "";
    return;
  }
  const lastExport = readLastManualExport();
  if (shouldRemindBackup(lastExport)) {
    elements.backupStatusText.textContent =
      `建议尽快导出一份活动 JSON。上次手动导出：${formatStoredTime(lastExport)}。`;
    elements.backupStatusText.classList.add("is-warning");
  } else {
    elements.backupStatusText.textContent =
      `上次手动导出：${formatStoredTime(lastExport)}。`;
    elements.backupStatusText.classList.remove("is-warning");
  }
}

function snapshotBefore(reason) {
  if (
    nativeApp &&
    (state.events.length > 0 ||
      state.reviewEntries.length > 0 ||
      state.focusProjects.length > 0 ||
      state.projects.length > 0)
  ) {
    addRecoveryPoint(
      {
        events: state.events,
        categories: state.categories,
        yearMigrationCompletedFor: state.yearMigrationCompletedFor,
        reviewEntries: state.reviewEntries,
        reviewReminder: state.reviewReminder,
        focusProjects: state.focusProjects,
        focusFlows: state.focusFlows,
        focusQuotes: state.focusQuotes,
        focusWallpapers: state.focusWallpapers,
        focusPassword: state.focusPassword,
        projects: state.projects,
        projectUpdates: state.projectUpdates,
        projectPhases: state.projectPhases,
        projectMilestones: state.projectMilestones,
        projectFocusRuns: state.projectFocusRuns,
      },
      reason,
    );
  }
}

function logout() {
  if (!nativeApp || !state.account) {
    return;
  }

  state.authenticated = false;
  clearActivityDrafts();
  clearFocusSession();
  state.activityDrafts = readActivityDrafts();
  persistEvents();
  void clearScheduledNotifications();
  void clearNativeWidgetSnapshot();
  elements.accountDialog.close();
  updateAppAccess();
}

async function handlePasswordChange(event) {
  event.preventDefault();
  elements.passwordError.hidden = true;

  try {
    const current = elements.currentPassword.value;
    const next = elements.newPassword.value;
    const confirmation = elements.newPasswordConfirm.value;
    if (!(await verifyAccountPassword(state.account, current))) {
      throw new Error("当前密码不正确");
    }
    const validationError = validateAccountInput(
      state.account.username,
      next,
      confirmation,
    );
    if (validationError) {
      throw new Error(validationError);
    }

    state.account = await updateAccountPassword(state.account, next);
    persistEvents();
    elements.passwordForm.reset();
    elements.passwordDialog.close();
    showToast("密码已更新");
  } catch (error) {
    elements.passwordError.textContent = error.message;
    elements.passwordError.hidden = false;
  }
}

function openResetDialog() {
  elements.resetConfirmInput.value = "";
  elements.resetError.hidden = true;
  elements.resetAccountDialog.showModal();
}

async function confirmAccountReset() {
  if (elements.resetConfirmInput.value.trim() !== "重置") {
    elements.resetError.textContent = "请输入“重置”两个字";
    elements.resetError.hidden = false;
    return;
  }

  try {
    removeNativeState();
    clearRecoveryPoints();
    clearActivityDrafts();
    await clearWallpaperAssets();
    clearFocusSession();
    await clearScheduledNotifications();
    await clearNativeWidgetSnapshot();
    state.account = null;
    state.authenticated = false;
    state.events = [];
    state.categories = [];
    state.yearMigrationCompletedFor = Number(todayISO().slice(0, 4));
    state.reviewEntries = [];
    state.reviewReminder = normalizeReviewReminder(DEFAULT_REVIEW_REMINDER);
    Object.assign(state, emptyFocusState());
    Object.assign(state, emptyProjectState());
    state.storageCorrupt = false;
    state.notificationStatus = null;
    elements.resetAccountDialog.close();
    updateAppAccess();
    showToast("本地账户已重置");
  } catch (error) {
    elements.resetError.textContent = error.message;
    elements.resetError.hidden = false;
  }
}

function backupFilename() {
  return `daily-route-backup-${todayISO()}.json`;
}

function downloadTextFile(
  filename,
  contents,
  mime = "application/json;charset=utf-8",
) {
  const blob = new Blob([contents], {
    type: mime,
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function downloadBytesFile(filename, bytes, mime) {
  const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

async function exportActivities() {
  try {
    const backup = createBackup(state.events, {
      appVersion: APP_VERSION,
      categories: state.categories,
      yearMigrationCompletedFor: state.yearMigrationCompletedFor,
      reviewEntries: state.reviewEntries,
      reviewReminder: state.reviewReminder,
      focusProjects: state.focusProjects,
      focusFlows: state.focusFlows,
      focusQuotes: state.focusQuotes,
      focusWallpapers: state.focusWallpapers,
      projects: state.projects,
      projectUpdates: state.projectUpdates,
      projectPhases: state.projectPhases,
      projectMilestones: state.projectMilestones,
      projectFocusRuns: state.projectFocusRuns,
    });
    const contents = JSON.stringify(backup, null, 2);
    const filename = backupFilename();

    if (nativeApp) {
      const shared = await shareNativeBackup(filename, contents);
      if (!shared) {
        throw new Error("当前设备无法打开系统分享面板");
      }
      markManualExport();
      renderBackupStatus();
      showToast("已打开备份分享面板");
    } else {
      downloadTextFile(filename, contents);
      showToast("活动备份已导出");
    }
  } catch (error) {
    showToast(error.message || "导出活动失败");
  }
}

function openImportFilePicker() {
  elements.importFileInput.value = "";
  elements.importFileInput.click();
}

async function handleImportFile(event) {
  const file = event.target.files?.[0];
  if (!file) {
    return;
  }

  try {
    const backup = parseBackup(await file.text());
    const window = getScheduleWindow();
    const conflict = findConflictWithinRange(
      backup.events,
      window.startDate,
      window.endDate,
    );
    if (conflict) {
      throw new Error(
        `备份中有重叠活动：${formatShortDate(conflict.date)}「${conflict.firstSeries.title}」与「${conflict.secondSeries.title}」`,
      );
    }

    state.pendingImportEvents = backup.events;
    state.pendingImportCategories = backup.categories;
    state.pendingImportMigrationYear =
      backup.yearMigrationCompletedFor;
    state.pendingImportReviewEntries = backup.reviewEntries;
    state.pendingImportReviewReminder = backup.reviewReminder;
    state.pendingImportFocus = {
      focusProjects: backup.focusProjects,
      focusFlows: backup.focusFlows,
      focusQuotes: backup.focusQuotes,
      focusWallpapers: backup.focusWallpapers,
      focusPassword: null,
    };
    state.pendingImportProjects = backup.projects;
    state.pendingImportProjectUpdates = backup.projectUpdates;
    state.pendingImportProjectPhases = backup.projectPhases;
    state.pendingImportProjectMilestones = backup.projectMilestones;
    state.pendingImportProjectFocusRuns = backup.projectFocusRuns;
    const incoming = summarizeEvents(backup.events);
    elements.importDialogMessage.textContent =
      `将用 ${backup.eventCount} 项活动替换当前 ${state.events.length} 项活动。` +
      `导入内容含 ${incoming.notificationCount} 个通知、${incoming.alarmCount} 个闹钟、` +
      `其中 ${incoming.scheduleCount} 个定期、${incoming.todoCount} 个待办、` +
      `${incoming.checkinCount} 个打卡；${incoming.pausedCount} 个暂停项目和 ` +
      `${incoming.overrideCount} 次单次调整；${backup.reviewCount} 天回顾；` +
      `${backup.focusProjects.length} 个专注项目。` +
      `${backup.projects.length} 个长期项目和 ${backup.projectUpdates.length} 条项目进展。` +
      "账户不会改变；导入后专注密码会关闭。";
    elements.importDialog.showModal();
  } catch (error) {
    showToast(error.message || "无法读取备份文件");
  }
}

function confirmImport() {
  if (!state.pendingImportEvents) {
    elements.importDialog.close();
    return;
  }

  snapshotBefore("导入活动前");
  state.events = state.pendingImportEvents;
  state.categories =
    state.pendingImportCategories ?? [];
  state.yearMigrationCompletedFor =
    state.pendingImportMigrationYear ??
    state.yearMigrationCompletedFor;
  state.reviewEntries = normalizeReviewEntries(
    state.pendingImportReviewEntries,
  );
  state.reviewReminder = normalizeReviewReminder(
    state.pendingImportReviewReminder,
  );
  Object.assign(
    state,
    state.pendingImportFocus ?? emptyFocusState(),
  );
  const importedProjects = normalizeProjectState({
    projects: state.pendingImportProjects,
    projectUpdates: state.pendingImportProjectUpdates,
    projectPhases: state.pendingImportProjectPhases,
    projectMilestones: state.pendingImportProjectMilestones,
    projectFocusRuns: state.pendingImportProjectFocusRuns,
  });
  state.projects = importedProjects.projects;
  state.projectUpdates = importedProjects.projectUpdates;
  state.projectPhases = importedProjects.projectPhases;
  state.projectMilestones = importedProjects.projectMilestones;
  state.projectFocusRuns = importedProjects.projectFocusRuns;
  state.pendingImportEvents = null;
  state.pendingImportCategories = null;
  state.pendingImportMigrationYear = null;
  state.pendingImportReviewEntries = null;
  state.pendingImportReviewReminder = null;
  state.pendingImportFocus = null;
  state.pendingImportProjects = null;
  state.pendingImportProjectUpdates = null;
  state.pendingImportProjectPhases = null;
  state.pendingImportProjectMilestones = null;
  state.pendingImportProjectFocusRuns = null;
  persistEvents();
  elements.importDialog.close();
  state.view = "day";
  state.selectedDate = todayISO();
  state.autoScrollDay = true;
  render();
  showToast("活动备份已导入");
}

function renderRecoveryDialog() {
  const points = readRecoveryPoints();
  const fragment = document.createDocumentFragment();

  if (points.length === 0) {
    const empty = document.createElement("p");
    empty.className = "recovery-empty";
    empty.textContent = "还没有自动恢复点。";
    fragment.append(empty);
  } else {
    for (const point of points) {
      const row = document.createElement("div");
      const copy = document.createElement("span");
      const title = document.createElement("strong");
      const detail = document.createElement("small");
      const restore = document.createElement("button");
      row.className = "recovery-row";
      title.textContent = point.reason;
      detail.textContent =
        `${formatStoredTime(point.createdAt)} · ${point.events.length} 项活动` +
        (point.reviewEntries.length > 0
          ? ` · ${point.reviewEntries.length} 天回顾`
          : "");
      restore.type = "button";
      restore.className = "secondary-button";
      restore.textContent = "恢复";
      restore.addEventListener("click", () => {
        snapshotBefore("恢复活动前");
        state.events = point.events;
        state.categories = point.categories;
        state.yearMigrationCompletedFor =
          point.yearMigrationCompletedFor;
        state.reviewEntries = point.reviewEntries;
        state.reviewReminder = point.reviewReminder;
        state.focusProjects = point.focusProjects;
        state.focusFlows = point.focusFlows;
        state.focusQuotes = point.focusQuotes;
        state.focusWallpapers = point.focusWallpapers;
        state.focusPassword = point.focusPassword;
        state.projects = point.projects ?? [];
        state.projectUpdates = point.projectUpdates ?? [];
        state.projectPhases = point.projectPhases ?? [];
        state.projectMilestones = point.projectMilestones ?? [];
        state.projectFocusRuns = point.projectFocusRuns ?? [];
        persistEvents();
        elements.recoveryDialog.close();
        state.view = "day";
        state.selectedDate = todayISO();
        state.autoScrollDay = true;
        render();
        showToast("已恢复本地活动");
      });
      copy.append(title, detail);
      row.append(copy, restore);
      fragment.append(row);
    }
  }

  elements.recoveryList.replaceChildren(fragment);
}

async function handleUpdateCheck() {
  elements.checkUpdateButton.disabled = true;
  elements.updateStatusText.hidden = false;
  elements.updateStatusText.textContent = "正在检查最新版本…";

  try {
    const result = await checkForUpdate({
      currentVersionCode: APP_VERSION_CODE,
    });
    if (result.state === "latest") {
      elements.updateStatusText.textContent =
        `当前已是最新版 v${APP_VERSION}。`;
      return;
    }

    state.pendingUpdate = result.manifest;
    elements.updateDialogTitle.textContent =
      `发现 v${result.manifest.versionName}`;
    elements.updateDialogMessage.textContent =
      `当前版本 v${APP_VERSION}。下载新 APK 后在浏览器中覆盖安装，账户和活动会保留。`;
    elements.updateNotes.replaceChildren(
      ...result.manifest.notes.map((note) => {
        const item = document.createElement("li");
        item.textContent = note;
        return item;
      }),
    );
    elements.updateDialog.showModal();
  } catch (error) {
    elements.updateStatusText.textContent =
      `暂时无法检查更新：${error.message || "请检查网络后重试"}。`;
  } finally {
    elements.checkUpdateButton.disabled = false;
  }
}

async function openExternalUrl(url) {
  const browser = globalThis.DailyRouteNative?.Browser;
  if (browser?.open) {
    await browser.open({ url });
    return;
  }
  window.open(url, "_blank", "noopener");
}

function buildTimeLabels() {
  const fragment = document.createDocumentFragment();

  for (let slot = 0; slot <= 48; slot += 1) {
    const minutes = slot * 30;
    const label = document.createElement("span");
    label.className = "time-label";
    label.style.top = `${slot * SLOT_HEIGHT}px`;
    label.textContent =
      slot === 48
        ? "24:00"
        : `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${
            minutes % 60 === 0 ? "00" : "30"
          }`;

    if (slot === 0) {
      label.classList.add("is-first");
    } else if (slot === 48) {
      label.classList.add("is-last");
    }

    fragment.append(label);
  }

  elements.timeLabels.append(fragment);
}

function ensureStateWithinWindow(window) {
  if (state.selectedDate < window.startDate) {
    state.selectedDate = window.startDate;
  } else if (state.selectedDate > window.endDate) {
    state.selectedDate = window.startDate;
  }

  const firstMonth = startOfMonth(window.startDate);
  const lastMonth = startOfMonth(window.endDate);
  if (state.monthCursor < firstMonth) {
    state.monthCursor = firstMonth;
  } else if (state.monthCursor > lastMonth) {
    state.monthCursor = lastMonth;
  }

  const firstWeek = startOfWeek(window.startDate);
  const lastWeek = startOfWeek(window.endDate);
  if (state.weekCursor < firstWeek) {
    state.weekCursor = firstWeek;
  } else if (state.weekCursor > lastWeek) {
    state.weekCursor = lastWeek;
  }
}

function setView(view) {
  if (view === "day") {
    state.selectedDate = todayISO();
    state.monthCursor = startOfMonth(state.selectedDate);
    state.autoScrollDay = true;
  } else if (view === "week") {
    state.weekCursor = startOfWeek(todayISO());
  } else if (view === "month") {
    state.monthCursor = startOfMonth(state.selectedDate);
  } else if (view === "review") {
    state.reviewDate = todayISO();
  }

  state.view = view;
  render();
}

function archiveCompletedSchedules() {
  const today = todayISO();
  const yearEnd = getScheduleWindow(today).endDate;
  let changed = false;
  const now = new Date().toISOString();
  state.events = state.events.map((activity) => {
    if (
      activity.kind !== "schedule" ||
      isActivityArchived(activity) ||
      state.restoringActivityId === activity.id ||
      isActivityPaused(activity)
    ) {
      return activity;
    }
    const future = occurrencesBetween([activity], today, yearEnd);
    const last = lastOccurrenceOnOrBefore(
      activity,
      addDays(today, -1),
    );
    if (future.length > 0 || !last) {
      return activity;
    }
    changed = true;
    return {
      ...activity,
      archivedAt: now,
      archiveReason: "已结束",
      updatedAt: now,
    };
  });
  if (changed) {
    persistEvents();
  }
}

function render(options = {}) {
  archiveCompletedSchedules();
  const todaysDate = todayISO();
  const window = getScheduleWindow(todaysDate);
  ensureStateWithinWindow(window);
  const filteredProject = state.projects.find(
    (project) => project.id === state.projectFilterId,
  );
  const projectContext = Boolean(
    state.projectDetailOpen &&
      filteredProject &&
      ["day", "week", "month", "project"].includes(state.view),
  );
  const filterVisible = Boolean(
    projectContext,
  );
  elements.projectFilterBanner.hidden = !filterVisible;
  if (filterVisible) {
    elements.projectFilterName.textContent = filteredProject.title;
  }

  elements.dayView.hidden = state.view !== "day";
  elements.weekView.hidden = state.view !== "week";
  elements.monthView.hidden = state.view !== "month";
  elements.focusView.hidden = state.view !== "focus";
  elements.reviewView.hidden = state.view !== "review";
  elements.activityView.hidden = state.view !== "activity";
  elements.projectView.hidden = state.view !== "project";
  elements.bottomNav.hidden = projectContext;
  elements.projectSubnav.hidden = !projectContext;
  elements.dayNavButton.classList.toggle("is-active", state.view === "day");
  elements.weekNavButton.classList.toggle("is-active", state.view === "week");
  elements.monthNavButton.classList.toggle("is-active", state.view === "month");
  elements.focusNavButton.classList.toggle(
    "is-active",
    state.view === "focus",
  );
  elements.activityNavButton.classList.toggle(
    "is-active",
    state.view === "activity",
  );
  elements.projectNavButton.classList.toggle(
    "is-active",
    state.view === "project",
  );
  elements.reviewNavButton.classList.toggle(
    "is-active",
    state.view === "review",
  );
  for (const button of elements.projectSubnav.querySelectorAll("button")) {
    const tab = button.dataset.projectTab;
    const active =
      projectContext &&
      ((tab === "today" && state.view === "day") ||
        (tab === "week" && state.view === "week") ||
        (tab === "month" && state.view === "month") ||
        (state.view === "project" && state.projectDetailTab === tab));
    button.classList.toggle("is-active", active);
  }
  elements.dayNavButton.setAttribute(
    "aria-current",
    state.view === "day" ? "page" : "false",
  );
  elements.monthNavButton.setAttribute(
    "aria-current",
    state.view === "month" ? "page" : "false",
  );
  elements.focusNavButton.setAttribute(
    "aria-current",
    state.view === "focus" ? "page" : "false",
  );
  elements.weekNavButton.setAttribute(
    "aria-current",
    state.view === "week" ? "page" : "false",
  );
  elements.activityNavButton.setAttribute(
    "aria-current",
    state.view === "activity" ? "page" : "false",
  );
  elements.reviewNavButton.setAttribute(
    "aria-current",
    state.view === "review" ? "page" : "false",
  );
  const hideAddActions = ["review", "focus", "project"].includes(state.view);
  elements.addFab.hidden =
    hideAddActions || (nativeApp && !state.authenticated);

  if (state.view === "day") {
    renderDay(window, options);
  } else if (state.view === "week") {
    renderWeek(window);
  } else if (state.view === "month") {
    renderMonth(window);
  } else if (state.view === "focus") {
    renderFocus();
  } else if (state.view === "review") {
    renderReview();
  } else if (state.view === "project") {
    renderProjectWorkspace();
  } else {
    renderActivities(window);
  }
}

function scopedEvents() {
  return state.projectFilterId
    ? state.events.filter(
        (activity) => activity.projectId === state.projectFilterId,
      )
    : state.events;
}

function renderDay(window, options = {}) {
  const previousScrollTop = elements.timelineScroll.scrollTop;
  const occurrences = occurrencesOnDate(scopedEvents(), state.selectedDate);
  const today = todayISO();
  const isToday = state.selectedDate === today;
  const shortcutCount = renderDayShortcuts(isToday);
  const dueTodos = todosDueOnDate(
    scopedEvents(),
    state.selectedDate,
  ).filter((activity) => !isTodoOverdue(activity)).length;

  elements.viewKicker.textContent = isToday ? "今天" : "活动安排";
  elements.viewTitle.textContent = formatDayTitle(state.selectedDate);
  elements.viewSummary.textContent =
    occurrences.length + dueTodos + shortcutCount.todo + shortcutCount.checkin ===
    0
      ? "暂无活动"
      : `${occurrences.length} 项定期 · ${dueTodos + shortcutCount.overdue} 项待办 · ${shortcutCount.checkin} 项打卡`;

  elements.previousDayButton.disabled =
    state.selectedDate <= window.startDate;
  elements.nextDayButton.disabled = state.selectedDate >= window.endDate;
  elements.goTodayButton.disabled = isToday;
  const canOpenReview = state.selectedDate <= today;
  const reviewEntry = reviewEntryForDate(state.selectedDate);
  elements.dayReviewEntry.hidden = !canOpenReview;
  elements.dayReviewEntryTitle.textContent = isToday
    ? "查看今日回顾"
    : "查看当天回顾";
  elements.dayReviewEntryDetail.textContent = reviewEntry
    ? "已有当天的总结、感想或灵感"
    : isToday
      ? "写总结、感想和灵感"
      : "当天没有保存回顾";
  elements.dayEmpty.hidden =
    occurrences.length > 0 ||
    shortcutCount.todo > 0 ||
    shortcutCount.overdue > 0 ||
    shortcutCount.checkin > 0;

  renderTimeline(occurrences, isToday);

  if (options.scrollTargetMinutes !== undefined) {
    state.dayScrollTarget = options.scrollTargetMinutes;
  }

  requestAnimationFrame(() => {
    if (state.autoScrollDay) {
      scrollTimelineToContext(occurrences, isToday);
      state.autoScrollDay = false;
      state.dayScrollTarget = null;
    } else {
      elements.timelineScroll.scrollTop = previousScrollTop;
    }
  });
}

function renderDayShortcuts(isToday) {
  const fragment = document.createDocumentFragment();
  const due = todosDueOnDate(
    state.events,
    state.selectedDate,
  ).filter((activity) => !isTodoOverdue(activity));
  const overdue = isToday ? overdueTodos(scopedEvents()) : [];
  const checkins =
    state.selectedDate <= todayISO()
      ? activeCheckinsForDate(scopedEvents(), state.selectedDate)
      : [];

  const appendSection = (title, items, type) => {
    if (items.length === 0) {
      return;
    }
    const section = document.createElement("section");
    const heading = document.createElement("div");
    heading.className = "shortcut-heading";
    heading.textContent = title;
    section.className = `day-shortcut-section is-${type}`;
    section.append(heading);
    for (const item of items) {
      section.append(item);
    }
    fragment.append(section);
  };

  appendSection(
    "今日截止",
    due.map((activity) => createTodoShortcut(activity, false)),
    "todo",
  );
  appendSection(
    "逾期待办",
    overdue.map((activity) => createTodoShortcut(activity, true)),
    "overdue",
  );
  appendSection(
    "快捷打卡",
    checkins.map((activity) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "checkin-shortcut";
      const checked = isCheckedIn(activity, state.selectedDate);
      button.classList.toggle("is-checked", checked);
      button.textContent = `${checked ? "已打卡" : "打卡"} · ${activity.title}`;
      button.disabled = isDatePausedForCheckin(
        activity,
        state.selectedDate,
      ) || !isToday;
      if (!isToday) {
        button.setAttribute(
          "aria-label",
          `${activity.title}，${checked ? "已打卡" : "未打卡"}；历史记录只读`,
        );
        return button;
      }
      button.addEventListener("click", () => {
        try {
          state.events = state.events.map((event) =>
            event.id === activity.id
              ? toggleCheckin(event, state.selectedDate)
              : event,
          );
          persistEvents();
          render();
          showToast(checked ? "已取消这次打卡" : "打卡已记录");
        } catch (error) {
          showToast(error.message);
        }
      });
      return button;
    }),
    "checkin",
  );

  elements.dayShortcuts.replaceChildren(fragment);
  elements.dayShortcuts.hidden =
    due.length + overdue.length + checkins.length === 0;
  return {
    todo: due.length,
    overdue: overdue.length,
    checkin: checkins.length,
  };
}

function createTodoShortcut(activity, overdue) {
  const row = document.createElement("div");
  const main = document.createElement("button");
  const copy = document.createElement("span");
  const title = document.createElement("strong");
  const detail = document.createElement("small");
  const complete = document.createElement("button");
  row.className = `todo-shortcut${overdue ? " is-overdue" : ""}`;
  main.type = "button";
  main.className = "todo-shortcut-main";
  copy.className = "todo-shortcut-copy";
  title.textContent = activity.title;
  detail.textContent = overdue
    ? `原截止 ${formatShortDate(activity.deadlineDate)} ${activity.deadlineTime}`
    : `截止 ${activity.deadlineTime}`;
  copy.append(title, detail);
  main.append(copy);
  main.addEventListener("click", () => openTodoEditDialog(activity));
  complete.type = "button";
  complete.className = "todo-complete-button";
  complete.textContent = "完成";
  complete.addEventListener("click", () => completeTodo(activity));
  row.append(main, complete);
  return row;
}

function completeTodo(activity) {
  snapshotBefore("完成待办前");
  state.events = archiveActivity(
    state.events,
    activity.id,
    "已完成",
  );
  persistEvents();
  render();
  showToast("待办已完成并归档");
}

function renderTimeline(occurrences, isToday) {
  const items = layoutOccurrences(occurrences);
  const fragment = document.createDocumentFragment();

  for (const item of items) {
    const startMinutes = timeToMinutes(item.occurrence.series.startTime);
    const endMinutes = timeToMinutes(item.occurrence.series.endTime);
    const actualHeight = (endMinutes - startMinutes) * PIXELS_PER_MINUTE;
    const top = startMinutes * PIXELS_PER_MINUTE;
    const columnWidth = 100 / item.columns;
    const button = document.createElement("button");
    const name = document.createElement("span");
    const time = document.createElement("span");

    button.type = "button";
    button.className = "timeline-event";
    button.style.top = `${top}px`;
    button.style.height = `${Math.max(actualHeight, 22)}px`;
    button.style.left = `calc(${item.column * columnWidth}% + 2px)`;
    button.style.width = `calc(${columnWidth}% - 4px)`;
    button.dataset.seriesId = item.occurrence.series.id;
    button.dataset.occurrenceDate = state.selectedDate;
    button.title = `${item.occurrence.series.title} ${item.occurrence.series.startTime}–${item.occurrence.series.endTime}`;

    if (actualHeight < 56) {
      button.classList.add("is-short");
    }
    if (actualHeight < 34) {
      button.classList.add("is-compact");
    }

    name.className = "event-name";
    name.textContent = item.occurrence.series.title;
    time.className = "event-time";
    time.textContent = `${item.occurrence.series.startTime}–${item.occurrence.series.endTime}`;

    button.append(name, time);
    button.addEventListener("click", () => {
      openEditDialog(
        item.occurrence.originalSeries,
        item.occurrence.originalDate,
      );
    });
    fragment.append(button);
  }

  for (const todo of todosDueOnDate(scopedEvents(), state.selectedDate)) {
    const marker = document.createElement("button");
    const minutes = timeToMinutes(todo.deadlineTime);
    marker.type = "button";
    marker.className = "todo-deadline-marker";
    marker.style.top = `${minutes * PIXELS_PER_MINUTE}px`;
    marker.textContent = `截止 ${todo.deadlineTime} · ${todo.title}`;
    marker.addEventListener("click", () => openTodoEditDialog(todo));
    fragment.append(marker);
  }

  if (isToday) {
    const current = currentTimeParts();
    const line = document.createElement("div");
    line.className = "current-time-line";
    line.style.top = `${current.minutes * PIXELS_PER_MINUTE}px`;
    line.setAttribute("aria-hidden", "true");
    fragment.append(line);
  }

  elements.eventLayer.replaceChildren(fragment);
}

function layoutOccurrences(occurrences) {
  const items = occurrences
    .map((occurrence) => ({
      occurrence,
      start: timeToMinutes(occurrence.series.startTime),
      end: timeToMinutes(occurrence.series.endTime),
      column: 0,
      columns: 1,
    }))
    .sort((left, right) => left.start - right.start || right.end - left.end);

  let cursor = 0;
  while (cursor < items.length) {
    const group = [items[cursor]];
    let groupEnd = items[cursor].end;
    let next = cursor + 1;

    while (next < items.length && items[next].start < groupEnd) {
      group.push(items[next]);
      groupEnd = Math.max(groupEnd, items[next].end);
      next += 1;
    }

    const active = [];
    let maxColumns = 1;
    for (const item of group) {
      for (let index = active.length - 1; index >= 0; index -= 1) {
        if (active[index].end <= item.start) {
          active.splice(index, 1);
        }
      }

      const usedColumns = new Set(active.map((entry) => entry.column));
      let column = 0;
      while (usedColumns.has(column)) {
        column += 1;
      }

      item.column = column;
      active.push(item);
      maxColumns = Math.max(maxColumns, active.length);
    }

    for (const item of group) {
      item.columns = maxColumns;
    }

    cursor = next;
  }

  return items;
}

function scrollTimelineToContext(occurrences, isToday) {
  let targetMinutes;
  const dayTodos = todosDueOnDate(scopedEvents(), state.selectedDate);

  if (state.dayScrollTarget !== null) {
    targetMinutes = state.dayScrollTarget;
  } else if (isToday) {
    targetMinutes = currentTimeParts().minutes - 60;
  } else if (occurrences.length > 0) {
    targetMinutes =
      timeToMinutes(occurrences[0].series.startTime) - 30;
  } else if (dayTodos.length > 0) {
    targetMinutes =
      Math.min(...dayTodos.map((todo) => timeToMinutes(todo.deadlineTime))) -
      30;
  } else {
    targetMinutes = 7 * 60;
  }

  elements.timelineScroll.scrollTop = Math.max(
    0,
    targetMinutes * PIXELS_PER_MINUTE - 36,
  );
}

function renderWeek(window) {
  const weekStart = state.weekCursor;
  const weekEnd = addDays(weekStart, 6);
  const visibleStart =
    weekStart < window.startDate ? window.startDate : weekStart;
  const visibleEnd = weekEnd > window.endDate ? window.endDate : weekEnd;
  const occurrences =
    visibleStart <= visibleEnd
      ? occurrencesBetween(scopedEvents(), visibleStart, visibleEnd)
      : [];
  const firstWeek = startOfWeek(window.startDate);
  const lastWeek = startOfWeek(window.endDate);
  const currentWeek = startOfWeek(todayISO());
  const overdue = overdueTodos(scopedEvents());
  const dueByDate = new Map();
  if (visibleStart <= visibleEnd) {
    for (let date = visibleStart; date <= visibleEnd; date = addDays(date, 1)) {
      const items = todosDueOnDate(scopedEvents(), date).filter(
        (activity) => !isTodoOverdue(activity),
      );
      if (items.length > 0) {
        dueByDate.set(date, items);
      }
    }
  }
  const dueCount = [...dueByDate.values()].reduce(
    (total, items) => total + items.length,
    0,
  );
  const activeCheckins = scopedEvents().filter(
    (activity) =>
      activity.kind === "checkin" &&
      !isActivityArchived(activity) &&
      !isActivityPaused(activity) &&
      !(
        weekEnd < `${activity.year}-01-01` ||
        weekStart > `${activity.year}-12-31`
      ),
  );

  elements.viewKicker.textContent =
    weekStart === currentWeek ? "本周" : "周安排";
  elements.viewTitle.textContent =
    `${formatShortDate(weekStart)}–${formatShortDate(weekEnd)}`;
  elements.viewSummary.textContent =
    `${occurrences.length} 项定期 · ${overdue.length + dueCount} 项待办 · ` +
    `${activeCheckins.length} 项打卡`;
  elements.previousWeekButton.disabled = weekStart <= firstWeek;
  elements.nextWeekButton.disabled = weekStart >= lastWeek;
  elements.goCurrentWeekButton.disabled = weekStart === currentWeek;

  const fragment = document.createDocumentFragment();
  const today = todayISO();
  const auxiliary = createWeekAuxiliary(
    overdue,
    dueByDate,
    activeCheckins,
    weekStart,
    weekEnd,
  );
  if (auxiliary) {
    fragment.append(auxiliary);
  }
  const regularHeading = document.createElement("div");
  regularHeading.className = "week-regular-heading";
  regularHeading.textContent = "七天定期安排";
  fragment.append(regularHeading);

  for (let offset = 0; offset < 7; offset += 1) {
    const date = addDays(weekStart, offset);
    const enabled = date >= window.startDate && date <= window.endDate;
    const dayOccurrences = enabled
      ? occurrencesOnDate(scopedEvents(), date)
      : [];
    const day = document.createElement("article");
    const header = document.createElement("div");
    const dateButton = document.createElement("button");
    const weekday = document.createElement("span");
    const dateLabel = document.createElement("span");
    const count = document.createElement("span");
    const events = document.createElement("div");

    day.className = "week-day";
    day.classList.toggle("is-today", date === today);
    day.classList.toggle("is-unavailable", !enabled);
    header.className = "week-day-header";
    dateButton.type = "button";
    dateButton.className = "week-date-button";
    dateButton.disabled = !enabled;
    dateButton.setAttribute("aria-label", formatDayTitle(date));
    weekday.className = "week-weekday";
    weekday.textContent = formatDayTitle(date).split(" ").at(-1);
    dateLabel.className = "week-date";
    dateLabel.textContent = formatShortDate(date);
    count.className = "week-day-count";
    count.textContent = enabled
      ? `${dayOccurrences.length} 项定期`
      : "不可查看";
    dateButton.append(weekday, dateLabel);
    header.append(dateButton, count);
    events.className = "week-events";

    if (dayOccurrences.length === 0) {
      const empty = document.createElement("div");
      empty.className = "week-empty";
      empty.textContent = enabled ? "暂无定期安排" : "不在今年范围内";
      events.append(empty);
    } else {
      for (const occurrence of dayOccurrences) {
        const eventButton = document.createElement("button");
        const time = document.createElement("span");
        const name = document.createElement("span");
        eventButton.type = "button";
        eventButton.className = "week-event";
        eventButton.setAttribute(
          "aria-label",
          `${occurrence.series.title}，${occurrence.series.startTime}–${occurrence.series.endTime}`,
        );
        time.className = "week-event-time";
        time.textContent =
          `${occurrence.series.startTime}–${occurrence.series.endTime}`;
        name.className = "week-event-name";
        name.textContent = occurrence.series.title;
        eventButton.append(time, name);
        eventButton.addEventListener("click", () => {
          openEditDialog(
            occurrence.originalSeries,
            occurrence.originalDate,
          );
        });
        events.append(eventButton);
      }
    }

    if (enabled) {
      dateButton.addEventListener("click", () => {
        state.selectedDate = date;
        state.view = "day";
        state.autoScrollDay = true;
        render();
      });
    }

    day.append(header, events);
    fragment.append(day);
  }

  elements.weekList.replaceChildren(fragment);
}

function createWeekAuxiliary(
  overdue,
  dueByDate,
  activeCheckins,
  weekStart,
  weekEnd,
) {
  if (
    overdue.length === 0 &&
    dueByDate.size === 0 &&
    activeCheckins.length === 0
  ) {
    return null;
  }
  const wrapper = document.createElement("div");
  wrapper.className = "week-auxiliary";

  if (overdue.length > 0 || dueByDate.size > 0) {
    const panel = document.createElement("section");
    const heading = document.createElement("div");
    const list = document.createElement("div");
    panel.className = "week-overview-panel is-todo";
    heading.className = "week-overview-heading";
    heading.textContent = "本周待办";
    list.className = "week-overview-list";
    if (overdue.length > 0) {
      const overdueLabel = document.createElement("div");
      overdueLabel.className = "week-overview-label is-overdue";
      overdueLabel.textContent = `逾期 · ${overdue.length}`;
      list.append(overdueLabel);
      for (const activity of overdue) {
        list.append(createWeekTodoItem(activity, true));
      }
    }
    for (const [date, items] of [...dueByDate.entries()].sort(
      ([left], [right]) => left.localeCompare(right),
    )) {
      const label = document.createElement("div");
      label.className = "week-overview-label";
      label.textContent = formatDayTitle(date);
      list.append(label);
      for (const activity of items) {
        list.append(createWeekTodoItem(activity, false));
      }
    }
    panel.append(heading, list);
    wrapper.append(panel);
  }

  if (activeCheckins.length > 0) {
    const panel = document.createElement("section");
    const heading = document.createElement("div");
    const list = document.createElement("div");
    panel.className = "week-overview-panel is-checkin";
    heading.className = "week-overview-heading";
    heading.textContent = "本周打卡";
    list.className = "week-overview-list";
    for (const activity of activeCheckins) {
      const start = weekStart < `${activity.year}-01-01`
        ? `${activity.year}-01-01`
        : weekStart;
      const end = weekEnd > `${activity.year}-12-31`
        ? `${activity.year}-12-31`
        : weekEnd;
      const count =
        start <= end
          ? checkinDatesBetween(activity, start, end).length
          : 0;
      const button = document.createElement("button");
      const name = document.createElement("span");
      const progress = document.createElement("span");
      button.type = "button";
      button.className = "week-checkin-row";
      name.className = "week-checkin-name";
      name.textContent = activity.title;
      progress.className = "week-checkin-progress";
      progress.textContent = `${count}/7 天`;
      button.append(name, progress);
      button.addEventListener("click", () =>
        openCheckinCalendar(activity, start),
      );
      list.append(button);
    }
    panel.append(heading, list);
    wrapper.append(panel);
  }

  return wrapper;
}

function createWeekTodoItem(activity, overdue) {
  const button = document.createElement("button");
  const time = document.createElement("span");
  const name = document.createElement("span");
  button.type = "button";
  button.className =
    `week-overview-row${overdue ? " is-overdue" : ""}`;
  time.className = "week-overview-time";
  time.textContent = overdue
    ? `${formatShortDate(activity.deadlineDate)} ${activity.deadlineTime}`
    : activity.deadlineTime;
  name.className = "week-overview-name";
  name.textContent = activity.title;
  button.append(time, name);
  button.addEventListener("click", () => openTodoEditDialog(activity));
  return button;
}

function renderMonth(window) {
  const monthStart = startOfMonth(state.monthCursor);
  const monthEnd = endOfMonth(state.monthCursor);
  const leadingDays = mondayBasedWeekday(monthStart);
  const gridStart = addDays(monthStart, -leadingDays);
  const gridEnd = addDays(gridStart, 41);
  const occupancy = occupancyByDayBetween(
    scopedEvents(),
    window.startDate,
    window.endDate,
  );
  const todoCounts = todoCountByDate(scopedEvents());
  const busyCount = [...occupancy.entries()].filter(
    ([date]) => date >= monthStart && date <= monthEnd,
  ).length;

  elements.viewKicker.textContent = "本月";
  elements.viewTitle.textContent = formatMonthTitle(state.monthCursor);
  elements.viewSummary.textContent =
    busyCount === 0
      ? "本月暂无定期安排"
      : `本月 ${busyCount} 天有定期安排`;
  const firstMonth = startOfMonth(window.startDate);
  const lastMonth = startOfMonth(window.endDate);
  const currentMonth = startOfMonth(todayISO());
  elements.previousMonthButton.disabled = monthStart <= firstMonth;
  elements.nextMonthButton.disabled = monthStart >= lastMonth;
  elements.goCurrentMonthButton.disabled = monthStart === currentMonth;

  const fragment = document.createDocumentFragment();
  const today = todayISO();

  for (let offset = 0; offset < 42; offset += 1) {
    const date = addDays(gridStart, offset);
    const dayOccupancy = occupancy.get(date);
    const count = dayOccupancy?.count ?? 0;
    const todoCount = todoCounts.get(date) ?? 0;
    const enabled = date >= window.startDate && date <= window.endDate;
    const cell = document.createElement("button");
    const dayNumber = document.createElement("span");

    cell.type = "button";
    cell.className = "day-cell";
    cell.dataset.date = date;
    cell.disabled = !enabled;
    cell.classList.toggle("is-outside", date < monthStart || date > monthEnd);
    cell.classList.toggle("has-events", count > 0);
    cell.classList.toggle("has-todos", todoCount > 0);
    cell.classList.toggle("is-today", date === today);
    cell.classList.toggle("is-selected", date === state.selectedDate);
    cell.setAttribute(
      "aria-label",
      `${formatDayTitle(date)}，${count > 0 ? `${count} 项定期活动` : "无定期活动"}${
        dayOccupancy
          ? `，占用时间 ${describeOccupiedSlots(dayOccupancy.slots)}`
          : ""
      }${todoCount > 0 ? `，${todoCount} 个待办截止` : ""}${
        enabled ? "" : "，不在可查看范围"
      }`,
    );

    dayNumber.className = "day-number";
    dayNumber.textContent = String(parseISODate(date).getDate());
    cell.append(dayNumber);

    if (todoCount > 0) {
      const badge = document.createElement("span");
      badge.className = "todo-day-badge";
      badge.textContent = String(todoCount);
      badge.setAttribute("aria-hidden", "true");
      cell.append(badge);
    }

    if (enabled) {
      const strip = document.createElement("span");
      strip.className = "occupancy-strip";
      strip.setAttribute("aria-hidden", "true");

      for (let slot = 0; slot < 12; slot += 1) {
        const segment = document.createElement("i");
        segment.className = "occupancy-slot";
        segment.classList.toggle(
          "is-occupied",
          Boolean(dayOccupancy?.slots[slot]),
        );
        strip.append(segment);
      }

      cell.append(strip);
    }

    if (enabled) {
      cell.addEventListener("click", () => {
        state.selectedDate = date;
        state.view = "day";
        state.monthCursor = monthStart;
        state.autoScrollDay = true;
        render();
      });
    }

    fragment.append(cell);
  }

  elements.monthGrid.replaceChildren(fragment);
}

function formatFocusDuration(seconds) {
  const totalMinutes = Math.floor(Number(seconds || 0) / 60);
  if (totalMinutes < 60) {
    return `${totalMinutes} 分钟`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes > 0 ? `${hours} 小时 ${minutes} 分钟` : `${hours} 小时`;
}

function focusProjectById(projectId) {
  return state.focusProjects.find((project) => project.id === projectId);
}

function focusFlowSummary(flow) {
  const projectMap = new Map(
    state.focusProjects.map((project) => [project.id, project]),
  );
  return flow.steps
    .map((step) => {
      const project = projectMap.get(step.projectId);
      return project
        ? `${project.title} ${step.durationMinutes}分`
        : null;
    })
    .filter(Boolean)
    .join(" → ");
}

function formatFocusHistoryDuration(seconds) {
  const value = Math.max(0, Math.floor(Number(seconds) || 0));
  if (value < 60) {
    return `${value} 秒`;
  }
  const minutes = Math.floor(value / 60);
  if (minutes < 60) {
    return `${minutes} 分钟`;
  }
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder > 0
    ? `${hours} 小时 ${remainder} 分钟`
    : `${hours} 小时`;
}

function focusHistoryEntry(project, date) {
  return (
    project.dailyHistory.find((entry) => entry.date === date) ?? null
  );
}

function openFocusProjectCalendar(project) {
  state.focusCalendarProjectId = project.id;
  state.focusCalendarSelectedDate = null;
  const latest = project.dailyHistory.at(-1)?.date ?? todayISO();
  state.focusCalendarMonth = startOfMonth(latest);
  elements.focusProjectCalendarDialog.showModal();
  renderFocusProjectCalendar();
}

function renderFocusProjectCalendar() {
  const project = focusProjectById(state.focusCalendarProjectId);
  if (!project) {
    elements.focusProjectCalendarDialog.close();
    return;
  }
  const monthStart = startOfMonth(state.focusCalendarMonth);
  const monthEnd = endOfMonth(monthStart);
  const firstHistoryDate = project.dailyHistory[0]?.date;
  const firstMonth = startOfMonth(firstHistoryDate ?? monthStart);
  const lastMonth = startOfMonth(todayISO());
  const gridStart = addDays(
    monthStart,
    -mondayBasedWeekday(monthStart),
  );
  const monthEntries = project.dailyHistory.filter(
    (entry) => entry.date >= monthStart && entry.date <= monthEnd,
  );
  const monthSeconds = monthEntries.reduce(
    (total, entry) => total + entry.seconds,
    0,
  );
  const monthRuns = monthEntries.reduce(
    (total, entry) => total + entry.completedRuns,
    0,
  );
  elements.focusCalendarTitle.textContent = `${project.title}的月历`;
  elements.focusCalendarMonthTitle.textContent =
    formatMonthTitle(monthStart);
  elements.previousFocusCalendarMonth.disabled =
    monthStart <= firstMonth;
  elements.nextFocusCalendarMonth.disabled =
    monthStart >= lastMonth;
  elements.currentFocusCalendarMonth.disabled =
    monthStart === lastMonth;
  elements.focusCalendarSummary.textContent =
    `${project.type === "focus" ? "专注" : "休息"} · ` +
    `${monthEntries.length} 天有记录 · ` +
    `${formatFocusHistoryDuration(monthSeconds)} · ${monthRuns} 次完成`;

  const selected = state.focusCalendarSelectedDate
    ? focusHistoryEntry(project, state.focusCalendarSelectedDate)
    : null;
  elements.focusCalendarDetail.textContent = selected
    ? `${formatShortDate(selected.date)}：${formatFocusHistoryDuration(selected.seconds)}，${selected.completedRuns} 次完成。`
    : state.focusCalendarSelectedDate
      ? `${formatShortDate(state.focusCalendarSelectedDate)}：当天没有记录。`
      : "点击日期查看当天的专注时间和完成次数。";

  const fragment = document.createDocumentFragment();
  for (let offset = 0; offset < 42; offset += 1) {
    const date = addDays(gridStart, offset);
    const entry = focusHistoryEntry(project, date);
    const inMonth = date >= monthStart && date <= monthEnd;
    const button = document.createElement("button");
    const day = document.createElement("strong");
    const duration = document.createElement("small");
    button.type = "button";
    button.className = "focus-calendar-day";
    button.disabled = !inMonth;
    button.classList.toggle("is-outside", !inMonth);
    button.classList.toggle("is-today", date === todayISO());
    button.classList.toggle("is-active", Boolean(entry));
    button.classList.toggle(
      "is-selected",
      date === state.focusCalendarSelectedDate,
    );
    day.textContent = String(parseISODate(date).getDate());
    duration.textContent = entry
      ? formatFocusHistoryDuration(entry.seconds)
          .replace(" 小时", "时")
          .replace(" 分钟", "分")
          .replace(" 秒", "秒")
      : "";
    button.setAttribute(
      "aria-label",
      `${formatShortDate(date)}${entry ? `，${formatFocusHistoryDuration(entry.seconds)}` : "，无记录"}`,
    );
    button.addEventListener("click", () => {
      state.focusCalendarSelectedDate = date;
      renderFocusProjectCalendar();
    });
    button.append(day, duration);
    fragment.append(button);
  }
  elements.focusCalendarGrid.replaceChildren(fragment);
}

function requestDeleteFocusProject(project) {
  const references = projectsReferencingFlow(
    state.focusFlows,
    project.id,
  );
  if (references.length > 0) {
    showToast(
      `“${project.title}”被 ${references.length} 个流程使用，请先调整流程`,
    );
    return;
  }
  openGenericConfirmation({
    title: "删除单次项目？",
    message: `将删除“${project.title}”及其累计时间，不能撤销。`,
    confirmText: "确认删除",
    danger: true,
    action: () => {
      snapshotBefore("删除专注项目前");
      state.focusProjects = state.focusProjects.filter(
        (item) => item.id !== project.id,
      );
      persistEvents();
      renderFocus();
      showToast("专注项目已删除");
    },
  });
}

function requestDeleteFocusFlow(flow) {
  openGenericConfirmation({
    title: "删除周期专注？",
    message: `将删除流程“${flow.title}”，单次项目及累计时间不会删除。`,
    confirmText: "确认删除",
    danger: true,
    action: () => {
      state.focusFlows = state.focusFlows.filter(
        (item) => item.id !== flow.id,
      );
      persistEvents();
      renderFocus();
      showToast("周期专注已删除");
    },
  });
}

function createFocusProjectRow(project) {
  const row = document.createElement("article");
  const copy = document.createElement("div");
  const title = document.createElement("strong");
  const detail = document.createElement("small");
  const cumulative = document.createElement("span");
  const actions = document.createElement("div");
  const start = document.createElement("button");
  const edit = document.createElement("button");
  const calendar = document.createElement("button");
  const remove = document.createElement("button");
  row.className = `focus-project-row is-${project.type}`;
  title.textContent = project.title;
  detail.textContent =
    `${project.type === "focus" ? "专注" : "休息"} · ${project.durationMinutes} 分钟` +
    (project.notes ? ` · ${project.notes}` : "");
  cumulative.className = "focus-project-total";
  cumulative.textContent =
    `累计 ${formatFocusDuration(project.accumulatedSeconds)} · ${project.completedRuns} 次完成`;
  copy.className = "focus-project-copy";
  copy.append(title, detail, cumulative);
  start.type = "button";
  start.className = "primary-button";
  start.textContent = "开始";
  start.addEventListener("click", () => startFocus(project, null));
  edit.type = "button";
  edit.className = "secondary-button";
  edit.textContent = "编辑";
  edit.hidden = true;
  edit.addEventListener("click", () => openFocusProjectDialog(project));
  calendar.type = "button";
  calendar.className = "secondary-button";
  calendar.textContent = "月历";
  calendar.addEventListener("click", () =>
    openFocusProjectCalendar(project),
  );
  remove.type = "button";
  remove.className = "activity-delete";
  remove.textContent = "删除";
  remove.addEventListener("click", () =>
    requestDeleteFocusProject(project),
  );
  actions.className = "focus-row-actions";
  actions.append(start, edit, calendar, remove);
  row.append(copy, actions);
  return row;
}

function createFocusFlowRow(flow) {
  const row = document.createElement("article");
  const copy = document.createElement("div");
  const title = document.createElement("strong");
  const detail = document.createElement("small");
  const total = document.createElement("span");
  const actions = document.createElement("div");
  const start = document.createElement("button");
  const edit = document.createElement("button");
  const remove = document.createElement("button");
  row.className = "focus-flow-row";
  title.textContent = flow.title;
  detail.textContent = focusFlowSummary(flow);
  total.textContent = `合计 ${focusFlowDurationMinutes(flow, state.focusProjects)} 分钟`;
  copy.className = "focus-project-copy";
  copy.append(title, detail, total);
  start.type = "button";
  start.className = "primary-button";
  start.textContent = "开始";
  start.addEventListener("click", () => startFocus(null, flow));
  edit.type = "button";
  edit.className = "secondary-button";
  edit.textContent = "编辑";
  edit.addEventListener("click", () => openFocusFlowDialog(flow));
  remove.type = "button";
  remove.className = "activity-delete";
  remove.textContent = "删除";
  remove.addEventListener("click", () => requestDeleteFocusFlow(flow));
  actions.className = "focus-row-actions";
  actions.append(start, edit, remove);
  row.append(copy, actions);
  return row;
}

function renderFocusQuotes() {
  const fragment = document.createDocumentFragment();
  if (state.focusQuotes.length === 0) {
    fragment.append(createListEmpty("还没有专注语句，运行时将保持空白"));
  }
  for (const quote of state.focusQuotes) {
    const row = document.createElement("div");
    const copy = document.createElement("span");
    const remove = document.createElement("button");
    row.className = "focus-library-row";
    copy.textContent = quote.text;
    remove.type = "button";
    remove.className = "activity-delete";
    remove.textContent = "删除";
    remove.addEventListener("click", () => {
      state.focusQuotes = state.focusQuotes.filter(
        (item) => item.id !== quote.id,
      );
      persistEvents();
      renderFocus();
    });
    row.append(copy, remove);
    fragment.append(row);
  }
  elements.focusQuoteList.replaceChildren(fragment);
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(reader.result));
    reader.addEventListener("error", () => reject(reader.error));
    reader.readAsDataURL(blob);
  });
}

async function showFocusWallpaperPreview(wallpaper) {
  if (!wallpaper) {
    state.previewFocusWallpaperId = null;
    elements.focusWallpaperPreview.hidden = true;
    elements.focusWallpaperPreviewImage.removeAttribute("src");
    elements.focusWallpaperPreviewName.textContent = "";
    return;
  }
  state.previewFocusWallpaperId = wallpaper.id;
  try {
    const blob = await readWallpaperAsset(wallpaper.id);
    if (
      !blob ||
      state.previewFocusWallpaperId !== wallpaper.id
    ) {
      return;
    }
    const url = await blobToDataUrl(blob);
    if (state.previewFocusWallpaperId !== wallpaper.id) {
      return;
    }
    elements.focusWallpaperPreviewImage.src = url;
    elements.focusWallpaperPreviewName.textContent = wallpaper.name;
    elements.focusWallpaperPreview.hidden = false;
  } catch {
    if (state.previewFocusWallpaperId === wallpaper.id) {
      elements.focusWallpaperPreview.hidden = true;
      showToast("壁纸预览加载失败，请重新添加图片");
    }
  }
}

function renderFocusWallpapers() {
  const fragment = document.createDocumentFragment();
  if (state.focusWallpapers.length === 0) {
    fragment.append(
      createListEmpty("还没有自定义壁纸，运行时使用空白背景"),
    );
  }
  for (const wallpaper of state.focusWallpapers) {
    const row = document.createElement("div");
    const open = document.createElement("button");
    const image = document.createElement("img");
    const name = document.createElement("span");
    const remove = document.createElement("button");
    row.className = "focus-wallpaper-row";
    row.classList.toggle(
      "is-previewing",
      state.previewFocusWallpaperId === wallpaper.id,
    );
    open.type = "button";
    open.className = "focus-wallpaper-open";
    open.setAttribute("aria-label", `预览壁纸 ${wallpaper.name}`);
    image.className = "focus-wallpaper-thumb";
    image.alt = "";
    name.textContent = wallpaper.name;
    open.append(image, name);
    open.addEventListener("click", () => {
      void showFocusWallpaperPreview(wallpaper);
      for (const item of elements.focusWallpaperList.querySelectorAll(
        ".focus-wallpaper-row",
      )) {
        item.classList.remove("is-previewing");
      }
      row.classList.add("is-previewing");
    });
    remove.type = "button";
    remove.className = "activity-delete";
    remove.textContent = "删除";
    remove.addEventListener("click", async () => {
      await deleteWallpaperAsset(wallpaper.id);
      state.focusWallpapers = state.focusWallpapers.filter(
        (item) => item.id !== wallpaper.id,
      );
      if (state.previewFocusWallpaperId === wallpaper.id) {
        state.previewFocusWallpaperId = null;
      }
      persistEvents();
      renderFocus();
    });
    row.append(open, remove);
    fragment.append(row);
    void readWallpaperAsset(wallpaper.id)
      .then(async (blob) => {
        if (!blob) {
          return;
        }
        const url = await blobToDataUrl(blob);
        image.src = url;
      })
      .catch(() => {});
  }
  elements.focusWallpaperList.replaceChildren(fragment);
  const preview =
    state.focusWallpapers.find(
      (item) => item.id === state.previewFocusWallpaperId,
    ) ?? state.focusWallpapers.at(-1) ?? null;
  if (preview) {
    void showFocusWallpaperPreview(preview);
  } else {
    void showFocusWallpaperPreview(null);
  }
}

function renderFocusLockCard() {
  if (!elements.focusLockCard) {
    return;
  }
  elements.focusLockCard.hidden = !nativeApp;
  if (!nativeApp) {
    return;
  }
  const ready = state.focusLockStatus.serviceEnabled;
  elements.focusLockStatus.textContent = ready
    ? "无障碍服务已开启，开始专注后自动锁机。"
    : "无障碍服务未开启，专注仍可使用，但不会拦截其他应用。";
  elements.focusLockBadge.textContent = ready ? "已就绪" : "未开启";
  elements.focusLockBadge.classList.toggle("is-enabled", ready);
  elements.focusLockBadge.classList.toggle("is-warning", !ready);
  elements.focusLockDetail.textContent = state.focusLockStatus.error
    ? state.focusLockStatus.error
    : "锁屏、通知栏、权限确认和紧急入口始终允许；系统设置不自动放行。";
  const allowed = state.focusLockStatus.allowedPackages;
  const names = allowed
    .map(
      (packageName) =>
        state.focusLaunchableApps.find(
          (app) => app.packageName === packageName,
        )?.label ?? packageName,
    )
    .filter(Boolean);
  elements.focusAllowedAppsSummary.textContent =
    names.length > 0
      ? `允许应用：${names.join("、")}`
      : "尚未选择允许应用；专注时只保留系统安全界面。";
  renderFocusAllowedAppsButton();
}

function updateFocusLockIndicator() {
  if (!elements.focusLockWarning) {
    return;
  }
  elements.focusLockWarning.hidden =
    !nativeApp || state.focusLockStatus.serviceEnabled;
}

async function refreshFocusLockStatus() {
  if (!nativeApp) {
    return;
  }
  const plugin = globalThis.DailyRouteNative?.DailyRouteDevice;
  if (!plugin?.getFocusLockStatus) {
    state.focusLockStatus = {
      supported: false,
      serviceEnabled: false,
      allowedPackages: [],
      error: "当前安装包不支持专注锁机。",
    };
    renderFocusLockCard();
    updateFocusLockIndicator();
    return;
  }
  try {
    const status = await plugin.getFocusLockStatus();
    state.focusLockStatus = {
      supported: true,
      serviceEnabled: status.serviceEnabled === true,
      allowedPackages: Array.isArray(status.allowedPackages)
        ? status.allowedPackages
        : [],
      error: null,
    };
  } catch (error) {
    state.focusLockStatus = {
      supported: true,
      serviceEnabled: false,
      allowedPackages: state.focusLockStatus.allowedPackages,
      error: error.message || "无法读取专注锁机状态。",
    };
  }
  renderFocusLockCard();
  updateFocusLockIndicator();
  if (
    state.focusLockStatus.allowedPackages.length > 0 &&
    state.focusLaunchableApps.length === 0
  ) {
    void loadFocusLaunchableApps()
      .then(renderFocusLockCard)
      .catch(() => {});
  }
}

function syncNativeFocusLock() {
  if (!nativeApp) {
    return Promise.resolve();
  }
  const plugin = globalThis.DailyRouteNative?.DailyRouteDevice;
  if (!plugin?.setFocusLock) {
    return Promise.resolve();
  }
  const enabled = Boolean(state.focusRun);
  const allowedPackages = [...state.focusLockStatus.allowedPackages];
  const next = focusLockSyncQueue.then(
    async () => {
      try {
        await plugin.setFocusLock({ enabled, allowedPackages });
      } catch (error) {
        state.focusLockStatus.error =
          error.message || "无法同步专注锁机状态。";
        renderFocusLockCard();
      }
    },
    async () => {
      try {
        await plugin.setFocusLock({ enabled, allowedPackages });
      } catch (error) {
        state.focusLockStatus.error =
          error.message || "无法同步专注锁机状态。";
        renderFocusLockCard();
      }
    },
  );
  focusLockSyncQueue = next.catch(() => {});
  return next;
}

function renderFocusAllowlistRows() {
  const query = elements.focusAllowlistSearch.value
    .trim()
    .toLocaleLowerCase("zh-CN");
  const apps = state.focusLaunchableApps.filter((app) =>
    app.label.toLocaleLowerCase("zh-CN").includes(query),
  );
  if (apps.length === 0) {
    elements.focusAllowlistList.replaceChildren(
      createListEmpty("没有匹配的可启动应用"),
    );
    return;
  }
  const fragment = document.createDocumentFragment();
  for (const app of apps) {
    const row = document.createElement("label");
    const checkbox = document.createElement("input");
    const label = document.createElement("span");
    row.className = "focus-allowlist-row";
    checkbox.type = "checkbox";
    checkbox.checked = state.focusAllowlistDraft.has(app.packageName);
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) {
        state.focusAllowlistDraft.add(app.packageName);
      } else {
        state.focusAllowlistDraft.delete(app.packageName);
      }
    });
    label.textContent = app.label;
    row.append(checkbox, label);
    fragment.append(row);
  }
  elements.focusAllowlistList.replaceChildren(fragment);
}

async function loadFocusLaunchableApps() {
  const plugin = globalThis.DailyRouteNative?.DailyRouteDevice;
  if (!plugin?.listLaunchableApps) {
    throw new Error("当前安装包不支持读取应用列表");
  }
  const result = await plugin.listLaunchableApps();
  state.focusLaunchableApps = (
    Array.isArray(result.apps) ? result.apps : []
  ).sort((left, right) =>
    left.label.localeCompare(right.label, "zh-CN"),
  );
  renderFocusAllowedAppsButton();
  return state.focusLaunchableApps;
}

function allowedRunApps() {
  return state.focusLockStatus.allowedPackages
    .map(
      (packageName) =>
        state.focusLaunchableApps.find(
          (app) => app.packageName === packageName,
        ) ?? null,
    )
    .filter(Boolean);
}

function renderFocusAllowedAppsButton() {
  if (!elements.openFocusAllowedAppsButton) {
    return;
  }
  elements.openFocusAllowedAppsButton.hidden =
    !nativeApp ||
    !state.focusRun ||
    state.focusLockStatus.allowedPackages.length === 0;
}

function renderFocusAllowedAppsList() {
  const apps = allowedRunApps();
  if (apps.length === 0) {
    elements.focusAllowedAppsList.replaceChildren(
      createListEmpty("当前白名单应用不可用"),
    );
    return;
  }
  const fragment = document.createDocumentFragment();
  for (const app of apps) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "focus-allowed-app-button";
    button.textContent = app.label;
    button.addEventListener("click", () =>
      launchFocusedAllowedApp(app),
    );
    fragment.append(button);
  }
  elements.focusAllowedAppsList.replaceChildren(fragment);
}

async function openFocusAllowedAppsPanel() {
  if (!nativeApp || !state.focusRun) {
    return;
  }
  elements.focusAllowedAppsPanel.hidden = false;
  elements.focusAllowedAppsList.replaceChildren(
    createListEmpty("正在读取白名单应用…"),
  );
  try {
    if (state.focusLaunchableApps.length === 0) {
      await loadFocusLaunchableApps();
    }
    renderFocusAllowedAppsList();
  } catch (error) {
    elements.focusAllowedAppsList.replaceChildren(
      createListEmpty(error.message || "无法读取白名单应用"),
    );
  }
}

function closeFocusAllowedAppsPanel() {
  elements.focusAllowedAppsPanel.hidden = true;
}

async function launchFocusedAllowedApp(app) {
  const plugin = globalThis.DailyRouteNative?.DailyRouteDevice;
  if (!plugin?.openFocusAllowedApp) {
    showToast("当前安装包无法启动白名单应用");
    return;
  }
  try {
    await plugin.openFocusAllowedApp({
      packageName: app.packageName,
    });
    closeFocusAllowedAppsPanel();
  } catch (error) {
    showToast(error.message || "无法打开白名单应用");
  }
}

async function openFocusAllowlistDialog() {
  if (!nativeApp) {
    return;
  }
  state.focusAllowlistDraft = new Set(
    state.focusLockStatus.allowedPackages,
  );
  elements.focusAllowlistSearch.value = "";
  elements.focusAllowlistError.hidden = true;
  elements.focusAllowlistList.replaceChildren(
    createListEmpty("正在读取已安装应用…"),
  );
  elements.focusAllowlistDialog.showModal();
  try {
    await loadFocusLaunchableApps();
    renderFocusAllowlistRows();
  } catch (error) {
    elements.focusAllowlistError.textContent =
      error.message || "无法读取应用列表";
    elements.focusAllowlistError.hidden = false;
    elements.focusAllowlistList.replaceChildren(
      createListEmpty("应用列表不可用"),
    );
  }
}

async function saveFocusAllowlist() {
  const plugin = globalThis.DailyRouteNative?.DailyRouteDevice;
  if (!plugin?.setFocusLockAllowedPackages) {
    elements.focusAllowlistError.textContent =
      "当前安装包不支持保存应用白名单";
    elements.focusAllowlistError.hidden = false;
    return;
  }
  try {
    const allowedPackages = [...state.focusAllowlistDraft];
    await plugin.setFocusLockAllowedPackages({ allowedPackages });
    state.focusLockStatus.allowedPackages = allowedPackages;
    elements.focusAllowlistDialog.close();
    renderFocusLockCard();
    showToast("专注锁机白名单已保存");
  } catch (error) {
    elements.focusAllowlistError.textContent =
      error.message || "无法保存应用白名单";
    elements.focusAllowlistError.hidden = false;
  }
}

function renderFocus() {
  elements.viewKicker.textContent = "专注";
  elements.viewTitle.textContent = "专注空间";
  elements.viewSummary.textContent =
    `${state.focusProjects.length} 个单次项目 · ${state.focusFlows.length} 个流程`;
  elements.focusTotalTime.textContent = formatFocusDuration(
    focusTotalSeconds(state.focusProjects),
  );
  elements.focusPasswordStatus.textContent = state.focusPassword
    ? "专注密码已设置；提前结束需要密码和二次确认。"
    : "专注密码未设置；提前结束仍会二次确认。";
  elements.configureFocusPasswordButton.textContent =
    state.focusPassword ? "修改专注密码" : "设置专注密码";
  renderFocusLockCard();
  const projectFragment = document.createDocumentFragment();
  if (state.focusProjects.length === 0) {
    projectFragment.append(
      createListEmpty("还没有单次项目，先创建一个 25 分钟专注"),
    );
  } else {
    projectFragment.append(
      ...state.focusProjects.map(createFocusProjectRow),
    );
  }
  elements.focusProjectList.replaceChildren(projectFragment);
  const flowFragment = document.createDocumentFragment();
  if (state.focusFlows.length === 0) {
    flowFragment.append(
      createListEmpty("还没有周期专注，可把多个项目按顺序组合"),
    );
  } else {
    flowFragment.append(...state.focusFlows.map(createFocusFlowRow));
  }
  elements.focusFlowList.replaceChildren(flowFragment);
  renderFocusQuotes();
  renderFocusWallpapers();
}

function renderTutorialTopic(topicId) {
  const topic =
    TUTORIAL_TOPICS.find((item) => item.id === topicId) ??
    TUTORIAL_TOPICS[0];
  state.tutorialTopicId = topic.id;
  for (const button of elements.tutorialTopicList.querySelectorAll(
    "button",
  )) {
    button.classList.toggle(
      "is-active",
      button.dataset.topicId === topic.id,
    );
  }
  const heading = document.createElement("h3");
  const summary = document.createElement("p");
  heading.textContent = topic.title;
  summary.className = "tutorial-summary";
  summary.textContent = topic.summary;
  const sections = topic.sections.map((section) => {
    const wrapper = document.createElement("section");
    const title = document.createElement("h4");
    const body = document.createElement("p");
    title.textContent = section.heading;
    body.textContent = section.body;
    wrapper.append(title, body);
    return wrapper;
  });
  elements.tutorialArticle.replaceChildren(
    heading,
    summary,
    ...sections,
  );
}

function openTutorial() {
  const fragment = document.createDocumentFragment();
  for (const topic of TUTORIAL_TOPICS) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.topicId = topic.id;
    button.textContent = topic.title;
    button.addEventListener("click", () =>
      renderTutorialTopic(topic.id),
    );
    fragment.append(button);
  }
  elements.tutorialTopicList.replaceChildren(fragment);
  renderTutorialTopic(state.tutorialTopicId ?? TUTORIAL_TOPICS[0].id);
  elements.tutorialDialog.showModal();
}

function openFocusProjectDialog(project = null) {
  state.editingFocusProjectId = project?.id ?? null;
  elements.focusProjectForm.reset();
  elements.focusProjectDialogTitle.textContent = project
    ? "编辑单次项目"
    : "新建单次项目";
  elements.focusProjectName.value = project?.title ?? "";
  elements.focusProjectMinutes.value = String(
    project?.durationMinutes ?? 25,
  );
  elements.focusProjectNotes.value = project?.notes ?? "";
  for (const input of elements.focusProjectTypeInputs) {
    input.checked = input.value === (project?.type ?? "focus");
  }
  elements.focusProjectError.hidden = true;
  elements.focusProjectDialog.showModal();
  requestAnimationFrame(() => elements.focusProjectName.focus());
}

function handleFocusProjectSubmit(event) {
  event.preventDefault();
  const input = {
    title: elements.focusProjectName.value,
    type:
      [...elements.focusProjectTypeInputs].find(
        (item) => item.checked,
      )?.value ?? "focus",
    durationMinutes: Number(elements.focusProjectMinutes.value),
    notes: elements.focusProjectNotes.value,
  };
  const error = validateFocusProjectInput(input);
  if (error) {
    elements.focusProjectError.textContent = error;
    elements.focusProjectError.hidden = false;
    return;
  }
  const existing = state.editingFocusProjectId
    ? focusProjectById(state.editingFocusProjectId)
    : null;
  const project = focusProjectFromInput(input, existing);
  state.focusProjects = existing
    ? state.focusProjects.map((item) =>
        item.id === project.id ? project : item,
      )
    : [...state.focusProjects, project];
  state.editingFocusProjectId = null;
  persistEvents();
  elements.focusProjectDialog.close();
  renderFocus();
  showToast(existing ? "专注项目已更新" : "专注项目已创建");
}

function renderFocusFlowStepEditor() {
  const fragment = document.createDocumentFragment();
  if (state.focusFlowDraftSteps.length === 0) {
    fragment.append(createListEmpty("还没有步骤"));
  }
  state.focusFlowDraftSteps.forEach((step, index) => {
    const project = focusProjectById(step.projectId);
    const row = document.createElement("div");
    const copy = document.createElement("span");
    const up = document.createElement("button");
    const down = document.createElement("button");
    const remove = document.createElement("button");
    row.className = "focus-flow-step";
    copy.textContent =
      `${index + 1}. ${project?.title ?? "已删除项目"} · ${step.durationMinutes} 分钟`;
    up.type = "button";
    up.textContent = "↑";
    up.disabled = index === 0;
    up.addEventListener("click", () => {
      [state.focusFlowDraftSteps[index - 1], state.focusFlowDraftSteps[index]] =
        [state.focusFlowDraftSteps[index], state.focusFlowDraftSteps[index - 1]];
      renderFocusFlowStepEditor();
    });
    down.type = "button";
    down.textContent = "↓";
    down.disabled = index === state.focusFlowDraftSteps.length - 1;
    down.addEventListener("click", () => {
      [state.focusFlowDraftSteps[index + 1], state.focusFlowDraftSteps[index]] =
        [state.focusFlowDraftSteps[index], state.focusFlowDraftSteps[index + 1]];
      renderFocusFlowStepEditor();
    });
    remove.type = "button";
    remove.textContent = "删除";
    remove.addEventListener("click", () => {
      state.focusFlowDraftSteps.splice(index, 1);
      renderFocusFlowStepEditor();
    });
    row.append(copy, up, down, remove);
    fragment.append(row);
  });
  elements.focusFlowSteps.replaceChildren(fragment);
}

function populateFocusFlowProjectSelect(selectedId = null) {
  const options = state.focusProjects.map((project) => {
    const option = document.createElement("option");
    option.value = project.id;
    option.textContent = `${project.type === "focus" ? "专注" : "休息"} · ${project.title}`;
    option.selected = project.id === selectedId;
    return option;
  });
  elements.focusFlowStepSelect.replaceChildren(...options);
  const project = focusProjectById(elements.focusFlowStepSelect.value);
  elements.focusFlowStepMinutes.value = String(
    project?.durationMinutes ?? 25,
  );
}

function openFocusFlowDialog(flow = null, projectId = null) {
  if (state.focusProjects.length === 0) {
    showToast("请先创建至少一个单次项目");
    return;
  }
  state.editingFocusFlowId = flow?.id ?? null;
  state.focusFlowDraftSteps = flow
    ? flow.steps.map((step) => ({ ...step }))
    : [];
  elements.focusFlowForm.reset();
  elements.focusFlowDialogTitle.textContent = flow
    ? "编辑周期专注"
    : "新建周期专注";
  elements.focusFlowName.value = flow?.title ?? "";
  elements.focusFlowNotes.value = flow?.notes ?? "";
  const projectOptions = [document.createElement("option")];
  projectOptions[0].value = "";
  projectOptions[0].textContent = "不属于长期项目";
  for (const item of state.projects) {
    const option = document.createElement("option");
    option.value = item.id;
    option.textContent = item.title;
    option.selected = item.id === (flow?.projectId ?? projectId);
    projectOptions.push(option);
  }
  elements.focusFlowProject.replaceChildren(...projectOptions);
  const chosenProject = elements.focusFlowProject.value;
  const phaseOptions = [document.createElement("option")];
  phaseOptions[0].value = "";
  phaseOptions[0].textContent = "不指定阶段";
  for (const phase of state.projectPhases.filter(
    (item) => item.projectId === chosenProject,
  )) {
    const option = document.createElement("option");
    option.value = phase.id;
    option.textContent = phase.title;
    option.selected = phase.id === flow?.projectPhaseId;
    phaseOptions.push(option);
  }
  elements.focusFlowProjectPhase.replaceChildren(...phaseOptions);
  elements.focusFlowError.hidden = true;
  populateFocusFlowProjectSelect();
  renderFocusFlowStepEditor();
  elements.focusFlowDialog.showModal();
}

function addFocusFlowStep() {
  const projectId = elements.focusFlowStepSelect.value;
  const durationMinutes = Number(elements.focusFlowStepMinutes.value);
  if (!projectId) {
    showToast("请选择单次项目");
    return;
  }
  if (
    !Number.isInteger(durationMinutes) ||
    durationMinutes < 1 ||
    durationMinutes > 240
  ) {
    showToast("步骤时间必须是 1–240 分钟");
    return;
  }
  if (state.focusFlowDraftSteps.length >= 20) {
    showToast("一个流程最多 20 个步骤");
    return;
  }
  state.focusFlowDraftSteps.push({ projectId, durationMinutes });
  renderFocusFlowStepEditor();
}

function handleFocusFlowSubmit(event) {
  event.preventDefault();
  const input = {
    title: elements.focusFlowName.value,
    notes: elements.focusFlowNotes.value,
    steps: state.focusFlowDraftSteps,
    projectId: elements.focusFlowProject.value || null,
    projectPhaseId:
      elements.focusFlowProjectPhase.value || null,
  };
  const error = validateFocusFlowInput(input, state.focusProjects);
  if (error) {
    elements.focusFlowError.textContent = error;
    elements.focusFlowError.hidden = false;
    return;
  }
  const existing = state.editingFocusFlowId
    ? state.focusFlows.find(
        (flow) => flow.id === state.editingFocusFlowId,
      )
    : null;
  if (
    existing &&
    state.focusRun?.flowId === existing.id &&
    (elements.focusFlowProject.value || null) !== (existing.projectId || null)
  ) {
    elements.focusFlowError.textContent =
      "当前流程正在运行，请先完成或结束后再修改项目归属";
    elements.focusFlowError.hidden = false;
    return;
  }
  const flow = focusFlowFromInput(
    input,
    state.focusProjects,
    existing,
  );
  state.focusFlows = existing
    ? state.focusFlows.map((item) =>
        item.id === flow.id ? flow : item,
      )
    : [...state.focusFlows, flow];
  state.editingFocusFlowId = null;
  state.focusFlowDraftSteps = [];
  persistEvents();
  elements.focusFlowDialog.close();
  renderFocus();
  showToast(existing ? "周期专注已更新" : "周期专注已创建");
}

function openFocusPasswordDialog() {
  elements.focusPasswordForm.reset();
  elements.currentFocusPasswordField.hidden = !state.focusPassword;
  elements.clearFocusPasswordButton.hidden = !state.focusPassword;
  elements.focusPasswordError.hidden = true;
  elements.focusPasswordDialog.showModal();
}

async function handleFocusPasswordSubmit(event) {
  event.preventDefault();
  try {
    if (
      state.focusPassword &&
      !(await verifyFocusPassword(
        state.focusPassword,
        elements.currentFocusPassword.value,
      ))
    ) {
      throw new Error("当前专注密码不正确");
    }
    const password = elements.newFocusPassword.value;
    const confirmation = elements.confirmFocusPassword.value;
    const error = validateFocusPassword(password, confirmation);
    if (error) {
      throw new Error(error);
    }
    state.focusPassword = await createFocusPassword(password);
    persistEvents();
    elements.focusPasswordDialog.close();
    renderFocus();
    showToast("专注密码已保存");
  } catch (error) {
    elements.focusPasswordError.textContent = error.message;
    elements.focusPasswordError.hidden = false;
  }
}

function openFocusPasswordResetDialog() {
  elements.focusPasswordResetInput.value = "";
  elements.focusPasswordResetError.hidden = true;
  elements.focusPasswordResetLabel.textContent = nativeApp
    ? "本地账户密码"
    : "确认文字";
  elements.focusPasswordResetMessage.textContent = nativeApp
    ? "输入本地账户密码后清除专注密码。"
    : "网页没有账户安全边界。请输入“清除专注密码”确认。";
  elements.focusPasswordResetDialog.showModal();
}

async function confirmClearFocusPassword() {
  try {
    const value = elements.focusPasswordResetInput.value;
    if (
      nativeApp &&
      !(await verifyAccountPassword(state.account, value))
    ) {
      throw new Error("本地账户密码不正确");
    }
    if (!nativeApp && value !== "清除专注密码") {
      throw new Error("确认文字不正确");
    }
    state.focusPassword = null;
    persistEvents();
    elements.focusPasswordResetDialog.close();
    elements.focusPasswordDialog.close();
    renderFocus();
    showToast("专注密码已清除");
  } catch (error) {
    elements.focusPasswordResetError.textContent = error.message;
    elements.focusPasswordResetError.hidden = false;
  }
}

async function addFocusQuote() {
  const value = elements.focusQuoteInput.value.trim();
  if (!value) {
    return;
  }
  state.focusQuotes.push({
    id: crypto.randomUUID?.() ?? `quote-${Date.now()}`,
    text: value.slice(0, 200),
    createdAt: new Date().toISOString(),
  });
  elements.focusQuoteInput.value = "";
  persistEvents();
  renderFocus();
}

async function handleFocusWallpaperUpload(event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) {
    return;
  }
  if (state.focusWallpapers.length >= 12) {
    showToast("最多保存 12 张专注壁纸");
    return;
  }
  try {
    const blob = await compressWallpaper(file);
    const id = crypto.randomUUID?.() ?? `wallpaper-${Date.now()}`;
    await saveWallpaperAsset(id, blob);
    state.focusWallpapers.push({
      id,
      name: file.name.slice(0, 80) || "专注壁纸",
      createdAt: new Date().toISOString(),
    });
    state.previewFocusWallpaperId = id;
    persistEvents();
    renderFocus();
    showToast("壁纸已添加到本机专注库");
  } catch (error) {
    showToast(error.message || "无法添加壁纸");
  }
}

function randomItem(items) {
  return items.length > 0
    ? items[Math.floor(Math.random() * items.length)]
    : null;
}

function releaseFocusAsset() {
  if (state.focusAssetUrl) {
    URL.revokeObjectURL(state.focusAssetUrl);
  }
  state.focusAssetUrl = null;
  state.focusAssetWallpaperId = null;
  elements.focusRunnerBackground.style.backgroundImage = "";
}

function paintFocusRunnerBackground(url) {
  elements.focusRunnerBackground.style.backgroundImage = url
    ? `linear-gradient(rgb(8 14 24 / 58%), rgb(8 14 24 / 68%)), url("${url}")`
    : "";
}

function focusItemById(items, id) {
  return items.find((item) => item.id === id) ?? null;
}

function assignFocusRunVisuals(session = state.focusRun) {
  if (!session) {
    return false;
  }
  let changed = false;
  if (
    !session.wallpaperId &&
    state.focusWallpapers.length > 0
  ) {
    session.wallpaperId = randomItem(state.focusWallpapers).id;
    changed = true;
  }
  if (!session.quoteId && state.focusQuotes.length > 0) {
    session.quoteId = randomItem(state.focusQuotes).id;
    changed = true;
  }
  return changed;
}

async function setFocusRunnerVisuals({ reload = false } = {}) {
  const session = state.focusRun;
  if (!session) {
    return;
  }
  if (assignFocusRunVisuals(session)) {
    writeFocusSession(session);
  }
  const quote = focusItemById(state.focusQuotes, session.quoteId);
  elements.focusRunnerQuote.textContent = quote?.text ?? "";
  elements.focusRunnerQuote.hidden = !quote;
  const wallpaper = focusItemById(
    state.focusWallpapers,
    session.wallpaperId,
  );
  if (!wallpaper) {
    releaseFocusAsset();
    return;
  }
  if (
    !reload &&
    state.focusAssetUrl &&
    state.focusAssetWallpaperId === wallpaper.id
  ) {
    paintFocusRunnerBackground(state.focusAssetUrl);
    return;
  }
  if (wallpaper) {
    try {
      const blob = await readWallpaperAsset(wallpaper.id);
      if (
        blob &&
        state.focusRun?.wallpaperId === wallpaper.id &&
        !state.focusRunFinished
      ) {
        releaseFocusAsset();
        state.focusAssetUrl = URL.createObjectURL(blob);
        state.focusAssetWallpaperId = wallpaper.id;
        paintFocusRunnerBackground(state.focusAssetUrl);
      }
    } catch {
      // The blank runner remains available when local assets cannot load.
    }
  }
}

function currentFocusStep(session = state.focusRun) {
  return session?.steps?.[session.stepIndex] ?? null;
}

function updateFocusRunner() {
  const session = state.focusRun;
  const step = currentFocusStep(session);
  if (!session || !step) {
    return;
  }
  const elapsed = Math.min(
    step.durationSeconds,
    focusStepElapsedSeconds(session),
  );
  const remaining = Math.max(0, step.durationSeconds - elapsed);
  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  elements.focusRunnerTitle.textContent = session.title;
  elements.focusRunnerStage.textContent =
    step.type === "focus" ? "专注" : "休息";
  elements.focusRunnerStepLabel.textContent =
    `${session.stepIndex + 1} / ${session.steps.length}`;
  elements.focusRunnerTime.textContent =
    `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  elements.focusRunnerProgress.style.width =
    `${Math.min(100, (elapsed / step.durationSeconds) * 100)}%`;
  elements.focusRunner.classList.toggle(
    "is-rest",
    step.type === "rest",
  );
  updateFocusLockIndicator();
  renderFocusAllowedAppsButton();
}

function persistFocusRunProgress(session = state.focusRun) {
  if (!session) {
    return;
  }
  if (session.status === "running") {
    const advanced = creditProjectFocusSteps(advanceFocusRun(
      session,
      state.focusProjects,
      new Date(),
    ));
    state.focusRun = advanced.session;
    state.focusProjects = advanced.projects;
    if (advanced.completedSteps.length > 0) {
      persistEvents();
    }
    writeFocusSession(state.focusRun);
    return;
  }
  writeFocusSession(session);
}

function pauseFocusRun() {
  if (!state.focusRun || state.focusRun.status !== "running") {
    return;
  }
  const advanced = creditProjectFocusSteps(advanceFocusRun(
    state.focusRun,
    state.focusProjects,
    new Date(),
  ));
  state.focusRun = advanced.session;
  state.focusProjects = advanced.projects;
  if (advanced.completedSteps.length > 0) {
    persistEvents();
  }
  if (advanced.finished) {
    finishFocusRun();
    showToast("本次专注已完成");
    return;
  }
  const step = currentFocusStep(advanced.session);
  const elapsed = Math.min(
    step.durationSeconds,
    focusStepElapsedSeconds(advanced.session),
  );
  state.focusRun = {
    ...advanced.session,
    status: "paused",
    stepElapsedSeconds: elapsed,
    currentStepStartedAt: null,
  };
  writeFocusSession(state.focusRun);
  window.clearInterval(state.focusTimer);
  state.focusTimer = null;
  elements.focusPauseOverlay.hidden = false;
  closeFocusAllowedAppsPanel();
  updateFocusRunner();
  void refreshNativeNotifications();
}

function resumeFocusRun() {
  if (!state.focusRun || state.focusRun.status !== "paused") {
    return;
  }
  state.focusRun = {
    ...state.focusRun,
    status: "running",
    currentStepStartedAt: new Date().toISOString(),
  };
  elements.focusPauseOverlay.hidden = true;
  closeFocusAllowedAppsPanel();
  writeFocusSession(state.focusRun);
  window.clearInterval(state.focusTimer);
  state.focusTimer = window.setInterval(tickFocusRun, 250);
  updateFocusRunner();
  void setFocusRunnerVisuals();
  void refreshNativeNotifications();
}

function addCurrentFocusTime(completed) {
  const step = currentFocusStep();
  if (!step) {
    return;
  }
  const elapsed = Math.min(
    step.durationSeconds,
    focusStepElapsedSeconds(state.focusRun),
  );
  state.focusProjects = addFocusProjectTime(
    state.focusProjects,
    step.projectId,
    elapsed,
    { completed },
  );
  if (state.focusRun?.projectId && step.type === "focus") {
    const now = new Date();
    const seconds = state.focusRun.projectFocusSeconds + elapsed;
    state.projectFocusRuns = settleProjectFocusRun(
      state.projectFocusRuns,
      {
        sessionId: state.focusRun.id,
        projectId: state.focusRun.projectId,
        flowId: state.focusRun.flowId,
        flowTitle: state.focusRun.title,
        startedAt: state.focusRun.createdAt,
        settledAt: now.toISOString(),
        additionalSeconds: elapsed,
        dailySeconds: distributeFocusSeconds(
          elapsed,
          state.focusRun.projectLastSettlementAt ?? state.focusRun.createdAt,
          now,
        ),
        completed,
        endedEarly: !completed,
      },
    );
    state.focusRun.projectFocusSeconds = seconds;
    state.focusRun.projectLastSettlementAt = now.toISOString();
  }
}

function creditProjectFocusSteps(advanced, now = new Date()) {
  const session = advanced.session;
  if (!session?.projectId || advanced.completedSteps.length === 0) {
    return advanced;
  }
  const seconds = advanced.completedSteps
    .filter((step) => step.type === "focus")
    .reduce((total, step) => total + step.durationSeconds, 0);
  if (seconds === 0) return advanced;
  const timestamp = now.toISOString();
  state.projectFocusRuns = settleProjectFocusRun(
    state.projectFocusRuns,
    {
      sessionId: session.id,
      projectId: session.projectId,
      flowId: session.flowId,
      flowTitle: session.title,
      startedAt: session.createdAt,
      settledAt: null,
      additionalSeconds: seconds,
      dailySeconds: distributeFocusSeconds(
        seconds,
        session.projectLastSettlementAt ?? session.createdAt,
        timestamp,
      ),
    },
  );
  return {
    ...advanced,
    session: {
      ...session,
      projectFocusSeconds: (session.projectFocusSeconds ?? 0) + seconds,
      projectLastSettlementAt: timestamp,
    },
  };
}

function finishFocusRun() {
  if (state.focusRun?.projectId) {
    const run = state.projectFocusRuns.find(
      (item) => item.sessionId === state.focusRun.id,
    );
    if (run) {
      state.projectFocusRuns = state.projectFocusRuns.map((item) =>
        item.sessionId === state.focusRun.id
          ? {
              ...item,
              settledAt: item.settledAt ?? new Date().toISOString(),
              completed: state.focusRun.status === "completed",
              endedEarly: state.focusRun.status !== "completed",
            }
          : item,
      );
    }
  }
  window.clearInterval(state.focusTimer);
  state.focusTimer = null;
  clearFocusSession();
  state.focusRun = null;
  state.focusRunFinished = true;
  releaseFocusAsset();
  elements.focusLockWarning.hidden = true;
  elements.focusPauseOverlay.hidden = true;
  elements.focusRunner.hidden = true;
  closeFocusAllowedAppsPanel();
  renderFocusAllowedAppsButton();
  document.body.classList.remove("focus-running");
  elements.appShell.hidden = false;
  if (nativeApp) {
    void globalThis.DailyRouteNative?.DailyRouteDevice?.setFocusMode?.({
      enabled: false,
    })?.catch?.(() => {});
  } else if (document.fullscreenElement) {
    void document.exitFullscreen?.().catch(() => {});
  }
  persistEvents();
  state.view = "focus";
  render();
  void syncNativeFocusLock();
  void refreshNativeNotifications();
}

function tickFocusRun() {
  if (!state.focusRun) {
    return;
  }
  if (state.focusRun.status === "completed") {
    finishFocusRun();
    showToast("本次专注已完成");
    return;
  }
  if (state.focusRun.status !== "running") {
    return;
  }
  const advanced = creditProjectFocusSteps(advanceFocusRun(
    state.focusRun,
    state.focusProjects,
    new Date(),
  ));
  const changedStep = advanced.completedSteps.length > 0;
  state.focusRun = advanced.session;
  state.focusProjects = advanced.projects;
  if (changedStep) {
    persistEvents();
  }
  if (advanced.finished) {
    finishFocusRun();
    showToast("本次专注已完成");
    return;
  }
  updateFocusRunner();
  if (Date.now() - state.lastFocusCheckpoint >= 5000) {
    writeFocusSession(state.focusRun);
    state.lastFocusCheckpoint = Date.now();
  }
}

async function displayFocusRunner(session) {
  state.focusRun = session;
  state.focusRunFinished = false;
  elements.appShell.hidden = true;
  elements.addFab.hidden = true;
  elements.focusRunner.hidden = false;
  document.body.classList.add("focus-running");
  elements.focusPauseOverlay.hidden = session.status !== "paused";
  await setFocusRunnerVisuals({ reload: true });
  updateFocusRunner();
  if (nativeApp) {
    await refreshFocusLockStatus();
  }
  elements.focusLockWarning.hidden =
    !nativeApp || state.focusLockStatus.serviceEnabled;
  if (session.status === "running") {
    window.clearInterval(state.focusTimer);
    state.focusTimer = window.setInterval(tickFocusRun, 250);
  }
  if (nativeApp) {
    try {
      await globalThis.DailyRouteNative?.DailyRouteDevice?.setFocusMode?.({
        enabled: true,
      });
    } catch {
      // The runner remains usable if immersive mode is unavailable.
    }
  } else {
    try {
      await document.documentElement.requestFullscreen?.();
    } catch {
      // Browsers may reject fullscreen outside a direct user gesture.
    }
  }
  await syncNativeFocusLock();
  void refreshNativeNotifications();
  renderFocusAllowedAppsButton();
  if (nativeApp && state.focusLockStatus.allowedPackages.length > 0) {
    void loadFocusLaunchableApps()
      .then(renderFocusAllowedAppsList)
      .catch(() => {});
  }
}

async function startFocus(project, flow) {
  if (state.focusRun) {
    showToast("已有正在进行的专注");
    return;
  }
  if (nativeApp) {
    try {
      const permission = await requestNotificationPermission();
      if (!permission.granted) {
        showToast("通知未开启，专注完成时不会发送提醒");
      }
    } catch {
      // Focus can continue when notification permission cannot be requested.
    }
  }
  const session = createFocusRun({
    project,
    flow,
    projects: state.focusProjects,
  });
  if (!session) {
    showToast("这个专注没有可运行的步骤");
    return;
  }
  if (session.projectId) {
    state.projectFocusRuns = settleProjectFocusRun(
      state.projectFocusRuns,
      {
        sessionId: session.id,
        projectId: session.projectId,
        flowId: session.flowId,
        flowTitle: session.title,
        startedAt: session.createdAt,
        additionalSeconds: 0,
      },
    );
    persistEvents();
  }
  session.wallpaperId = randomItem(state.focusWallpapers)?.id ?? null;
  session.quoteId = randomItem(state.focusQuotes)?.id ?? null;
  writeFocusSession(session);
  state.lastFocusCheckpoint = Date.now();
  await displayFocusRunner(session);
}

function openFocusExitDialog() {
  if (!state.focusRun) {
    return;
  }
  pauseFocusRun();
  if (!state.focusRun) {
    return;
  }
  elements.focusExitPassword.value = "";
  elements.focusExitPasswordField.hidden = !state.focusPassword;
  elements.focusExitError.hidden = true;
  elements.focusExitDialog.showModal();
}

async function confirmFocusExit() {
  try {
    if (
      state.focusPassword &&
      !(await verifyFocusPassword(
        state.focusPassword,
        elements.focusExitPassword.value,
      ))
    ) {
      throw new Error("专注密码不正确");
    }
    addCurrentFocusTime(false);
    elements.focusExitDialog.close();
    finishFocusRun();
    showToast("专注已结束，已完成时间已保留");
  } catch (error) {
    elements.focusExitError.textContent = error.message;
    elements.focusExitError.hidden = false;
  }
}

function maybeRestoreFocusSession() {
  const stored = readFocusSession();
  if (!stored) {
    return false;
  }
  state.focusRun = stored;
  if (stored.status === "completed") {
    finishFocusRun();
    showToast("本次专注已完成");
    return true;
  }
  state.lastFocusCheckpoint = Date.now();
  void displayFocusRunner(stored).then(() => {
    if (stored.status === "running") {
      tickFocusRun();
    }
  });
  return true;
}

function reviewEntryForDate(date) {
  return (
    state.reviewEntries.find((entry) => entry.date === date) ?? null
  );
}

function renderReviewSnapshotList(list, items, detail, isDone = () => false) {
  if (items.length === 0) {
    const empty = document.createElement("div");
    empty.className = "review-snapshot-empty";
    empty.textContent = "无";
    list.replaceChildren(empty);
    return;
  }
  const fragment = document.createDocumentFragment();
  for (const item of items) {
    const row = document.createElement("div");
    const title = document.createElement("span");
    const meta = document.createElement("small");
    row.className = "review-snapshot-row";
    row.classList.toggle("is-done", isDone(item));
    title.textContent = item.title;
    meta.textContent = detail(item);
    row.append(title, meta);
    fragment.append(row);
  }
  list.replaceChildren(fragment);
}

function renderReviewSnapshot(snapshot, date) {
  const schedules = snapshot?.schedules ?? [];
  const todos = snapshot?.todos ?? [];
  const checkins = snapshot?.checkins ?? [];
  const total = schedules.length + todos.length + checkins.length;
  elements.reviewActivitySummary.textContent =
    total === 0
      ? "这一天没有可汇总的活动"
      : `${schedules.length} 项定期 · ${todos.length} 项待办 · ${checkins.length} 项打卡`;
  renderReviewSnapshotList(
    elements.reviewScheduleList,
    schedules,
    (item) => `${item.startTime}–${item.endTime}`,
  );
  renderReviewSnapshotList(
    elements.reviewTodoList,
    todos,
    (item) =>
      item.status === "completed"
        ? "已完成"
        : item.status === "archived"
          ? "已归档"
          : "未完成",
    (item) => item.status === "completed",
  );
  renderReviewSnapshotList(
    elements.reviewCheckinList,
    checkins,
    (item) => (item.checked ? "已打卡" : "未打卡"),
    (item) => item.checked,
  );
  elements.viewSummary.textContent =
    total === 0
      ? formatDayTitle(date)
      : `${schedules.length} 项定期 · ${todos.length} 项待办 · ${checkins.length} 项打卡`;
}

function renderReview() {
  const today = todayISO();
  const currentYear = Number(today.slice(0, 4));
  const yearStart = `${currentYear}-01-01`;
  if (state.reviewDate > today || !state.reviewDate.startsWith(`${currentYear}-`)) {
    state.reviewDate = today;
  }
  const date = state.reviewDate;
  const entry = reviewEntryForDate(date);
  const editable = date === today;
  const snapshot =
    entry?.activitySnapshot ??
    (editable
      ? buildReviewActivitySnapshot(state.events, date, state.projects)
      : null);

  elements.viewKicker.textContent = editable ? "今日回顾" : "回顾记录";
  elements.viewTitle.textContent = formatDayTitle(date);
  renderReviewSnapshot(snapshot, date);
  elements.previousReviewDayButton.disabled = date <= yearStart;
  elements.nextReviewDayButton.disabled = date >= today;
  elements.goTodayReviewButton.disabled = editable;

  const shouldLoadEditor = state.reviewLoadedDate !== date;
  if (shouldLoadEditor) {
    state.reviewLoadedDate = date;
    state.reviewDirty = false;
    elements.reviewSummary.value = entry?.summary ?? "";
    elements.reviewReflection.value = entry?.reflection ?? "";
    elements.reviewInspiration.value = entry?.inspiration ?? "";
  }
  for (const field of [
    elements.reviewSummary,
    elements.reviewReflection,
    elements.reviewInspiration,
    elements.saveReviewButton,
  ]) {
    field.disabled = !editable;
  }
  elements.reviewReadonlyNote.hidden = editable;
  elements.saveReviewButton.hidden = !editable;
  elements.reviewSaveState.textContent = state.reviewDirty
    ? "有未保存的修改"
    : entry
      ? "已保存"
      : editable
        ? "尚未保存"
        : "当天没有保存回顾";

  elements.reviewReminderToggle.checked = state.reviewReminder.enabled;
  elements.reviewReminderTime.value = state.reviewReminder.time;
  elements.reviewReminderTime.disabled = !state.reviewReminder.enabled;
  elements.reviewReminderStatus.textContent = state.reviewReminder.enabled
    ? `已开启，每天 ${state.reviewReminder.time} 提醒。`
    : "提醒默认关闭，开启后会请求通知权限。";
  elements.reviewDecemberExportBanner.hidden =
    new Date().getMonth() !== 11;

  const archivedEntries = state.reviewEntries.filter(
    (item) => Number(item.date.slice(0, 4)) < currentYear,
  );
  elements.reviewArchiveBanner.hidden = archivedEntries.length === 0;
  if (archivedEntries.length > 0) {
    const years = [
      ...new Set(archivedEntries.map((item) => item.date.slice(0, 4))),
    ];
    elements.reviewArchiveMessage.textContent =
      `${years.join("、")} 年有 ${archivedEntries.length} 天记录待导出或清除。`;
  }
}

function readReviewForm() {
  return {
    date: state.reviewDate,
    summary: elements.reviewSummary.value,
    reflection: elements.reviewReflection.value,
    inspiration: elements.reviewInspiration.value,
  };
}

function handleReviewSubmit(event) {
  event.preventDefault();
  if (state.reviewDate !== todayISO()) {
    showToast("只有今天可以编辑回顾");
    return;
  }
  const input = readReviewForm();
  const existing = reviewEntryForDate(state.reviewDate);
  const snapshot =
    existing?.activitySnapshot ??
    buildReviewActivitySnapshot(
      state.events,
      state.reviewDate,
      state.projects,
    );
  let entry;
  try {
    entry = createReviewEntry(input, {
      existing,
      activitySnapshot: snapshot,
    });
  } catch (error) {
    showToast(error.message);
    return;
  }
  if (existing) {
    snapshotBefore("修改回顾前");
  }
  state.reviewEntries = state.reviewEntries
    .filter((item) => item.date !== state.reviewDate);
  if (entry) {
    state.reviewEntries.push(entry);
    state.reviewEntries.sort((left, right) =>
      left.date.localeCompare(right.date),
    );
  }
  state.reviewDirty = false;
  state.reviewLoadedDate = null;
  persistEvents();
  render();
  showToast(entry ? "回顾已保存" : "空白回顾已删除");
}

function markReviewDirty() {
  if (state.reviewDate !== todayISO()) {
    return;
  }
  state.reviewDirty = true;
  elements.reviewSaveState.textContent = "有未保存的修改";
}

function requestReviewLeave(callback) {
  if (state.view !== "review" || !state.reviewDirty) {
    callback();
    return;
  }
  state.pendingReviewNavigation = callback;
  elements.unsavedReviewDialog.showModal();
}

function reviewExportInfo(scope, date) {
  const range = reviewRangeFor(scope, date);
  const entries = reviewEntriesInRange(
    state.reviewEntries,
    range.startDate,
    range.endDate,
  );
  const label =
    scope === "week"
      ? `${formatShortDate(range.startDate)}–${formatShortDate(range.endDate)}`
      : scope === "month"
        ? formatMonthTitle(range.startDate)
        : `${range.startDate.slice(0, 4)}年`;
  const projectUpdates = state.projectUpdates.filter(
    (item) =>
      item.date >= range.startDate && item.date <= range.endDate,
  );
  const basename =
    scope === "week"
      ? `daily-route-review-${range.startDate}-${range.endDate}`
      : scope === "month"
        ? `daily-route-review-${range.startDate.slice(0, 7)}`
        : `daily-route-review-${range.startDate.slice(0, 4)}`;
  return {
    ...range,
    label,
    entries,
    projectUpdates,
    basename,
    title: `Daily Route 回顾 · ${label}`,
  };
}

function currentReviewExportFormat() {
  return (
    [...elements.reviewExportFormatInputs].find((input) => input.checked)
      ?.value ?? "xlsx"
  );
}

function currentReviewExportScope() {
  return (
    [...elements.reviewExportScopeInputs].find((input) => input.checked)
      ?.value ?? "week"
  );
}

function refreshReviewExportDialog() {
  const info = reviewExportInfo(state.reviewExportScope, state.reviewDate);
  const week = reviewExportInfo("week", state.reviewDate);
  const month = reviewExportInfo("month", state.reviewDate);
  const year = reviewExportInfo("year", state.reviewDate);
  elements.reviewExportAnchor.textContent =
    `以 ${formatDayTitle(state.reviewDate)} 为基准，仅导出已经保存的回顾。`;
  elements.reviewExportWeekRange.textContent =
    `${week.startDate} 至 ${week.endDate}`;
  elements.reviewExportMonthRange.textContent =
    `${month.startDate} 至 ${month.endDate}`;
  elements.reviewExportYearRange.textContent =
    `${year.startDate} 至 ${year.endDate}`;
  elements.reviewExportCount.textContent =
    info.entries.length === 0 && info.projectUpdates.length === 0
      ? "所选范围没有已保存的回顾或项目进展。"
      : `所选范围有 ${info.entries.length} 天回顾和 ${info.projectUpdates.length} 条项目进展。`;
  elements.confirmReviewExportButton.disabled =
    info.entries.length === 0 && info.projectUpdates.length === 0;
}

function openReviewExportDialog(scope = "week") {
  state.reviewExportScope = scope;
  for (const input of elements.reviewExportScopeInputs) {
    input.checked = input.value === scope;
  }
  for (const input of elements.reviewExportFormatInputs) {
    input.checked = input.value === "xlsx";
  }
  refreshReviewExportDialog();
  elements.reviewExportDialog.showModal();
}

async function exportSelectedReviewRange() {
  const info = reviewExportInfo(
    state.reviewExportScope,
    state.reviewDate,
  );
  if (info.entries.length === 0) {
    if (info.projectUpdates.length === 0) {
      showToast("所选范围没有已保存的回顾或项目进展");
      return;
    }
  }
  const format = currentReviewExportFormat();
  const options = {
    startDate: info.startDate,
    endDate: info.endDate,
    title: info.title,
    projects: state.projects,
    projectUpdates: state.projectUpdates,
    projectPhases: state.projectPhases,
    projectMilestones: state.projectMilestones,
    projectFocusRuns: state.projectFocusRuns,
  };
  elements.confirmReviewExportButton.disabled = true;
  try {
    if (format === "xlsx") {
      const workbook = buildReviewWorkbook(info.entries, options);
      const bytes = createXlsx(workbook.sheets);
      const filename = `${info.basename}.xlsx`;
      if (nativeApp) {
        const shared = await shareNativeBinaryFile(filename, bytes, {
          title: "Daily Route 回顾", text: info.title, dialogTitle: "导出回顾",
        });
        if (!shared) throw new Error("当前设备无法打开系统分享面板");
      } else {
        downloadBytesFile(
          filename,
          bytes,
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        );
      }
    } else {
      const contents = buildReviewMarkdown(info.entries, options);
      const filename = `${info.basename}.md`;
      if (nativeApp) {
        const shared = await shareNativeTextFile(filename, contents, {
          title: "Daily Route 回顾册", text: info.title, dialogTitle: "导出回顾册",
        });
        if (!shared) throw new Error("当前设备无法打开系统分享面板");
      } else {
        downloadTextFile(filename, contents, "text/markdown;charset=utf-8");
      }
    }
    elements.reviewExportDialog.close();
    showToast("回顾册已导出");
  } catch (error) {
    showToast(error.message || "导出回顾册失败");
  } finally {
    elements.confirmReviewExportButton.disabled = false;
  }
}

function describeOccupiedSlots(slots) {
  const ranges = [];
  let start = null;

  for (let slot = 0; slot <= slots.length; slot += 1) {
    if (slots[slot] && start === null) {
      start = slot;
    }

    if ((!slots[slot] || slot === slots.length) && start !== null) {
      ranges.push(`${slotTime(start)}–${slotTime(slot)}`);
      start = null;
    }
  }

  return ranges.join("、");
}

function slotTime(slot) {
  if (slot === 12) {
    return "24:00";
  }
  return `${String(slot * 2).padStart(2, "0")}:00`;
}

function formatRecurrenceRule(series) {
  if (series.repeatCount === 1) {
    return "单次活动";
  }

  const count = series.repeatCount === null
    ? "重复至年底"
    : `共 ${series.repeatCount} 次`;
  return `每 ${series.repeatEvery} 天 · ${count}`;
}

function reminderLabel(series) {
  if (series.kind === "checkin") {
    return series.reminderMode === "none"
      ? "不提醒"
      : `${series.reminderMode === "alarm" ? "闹钟" : "通知"} · 每天 ${series.reminderTime}`;
  }
  if (series.kind === "todo") {
    return series.reminderMode === "none"
      ? "不提醒"
      : `${series.reminderMode === "alarm" ? "闹钟" : "通知"} · 提前 ${series.reminderDaysBefore} 天`;
  }
  if (series.reminderMode === "alarm") {
    return `闹钟 · 提前 ${series.reminderMinutesBefore} 分钟`;
  }
  if (series.reminderMode === "notification") {
    return `通知 · 提前 ${series.reminderMinutesBefore} 分钟`;
  }
  return "";
}

function activityRuleText(series) {
  const parts = [formatRecurrenceRule(series)];
  if (series.occurrenceOverrides.length > 0) {
    parts.push(`含 ${series.occurrenceOverrides.length} 次单次调整`);
  }
  const reminder = reminderLabel(series);
  if (reminder && nativeApp) {
    parts.push(reminder);
  }
  return parts.join(" · ");
}

function projectMemberYears(projectId) {
  const years = state.events
    .filter((activity) => activity.projectId === projectId)
    .map((activity) => activity.year);
  const current = Number(todayISO().slice(0, 4));
  return [...new Set([current, ...years])].sort((a, b) => b - a);
}

function toggleProjectStatus(project) {
  const apply = () => {
    snapshotBefore("修改项目状态前");
    state.projects = state.projects.map((item) =>
      item.id === project.id
        ? {
            ...item,
            status: item.status === "completed" ? "active" : "completed",
            updatedAt: new Date().toISOString(),
          }
        : item,
    );
    persistEvents();
    render();
  };
  const incomplete = state.projectMilestones.filter(
    (item) => item.projectId === project.id && !item.completedAt,
  );
  if (project.status === "active" && incomplete.length > 0) {
    openGenericConfirmation({
      title: "仍有未完成里程碑",
      message: `还有 ${incomplete.length} 项里程碑未完成。完成项目不会自动完成它们，确定继续吗？`,
      confirmText: "仍然完成并归档",
      action: apply,
    });
  } else apply();
}

function deleteProject(project) {
  openGenericConfirmation({
    title: "永久删除长期项目？",
    message: "阶段、里程碑、项目进展和项目专注历史会删除；关联活动和周期专注流程会保留并解除归属。",
    confirmText: "确认删除项目",
    danger: true,
    action: () => {
      snapshotBefore("删除长期项目前");
      state.projects = state.projects.filter((item) => item.id !== project.id);
      state.projectUpdates = state.projectUpdates.filter((item) => item.projectId !== project.id);
      state.projectPhases = state.projectPhases.filter((item) => item.projectId !== project.id);
      state.projectMilestones = state.projectMilestones.filter((item) => item.projectId !== project.id);
      state.projectFocusRuns = state.projectFocusRuns.filter((item) => item.projectId !== project.id);
      state.events = state.events.map((activity) =>
        activity.projectId === project.id
          ? { ...activity, projectId: null, projectPhaseId: null }
          : activity,
      );
      state.focusFlows = state.focusFlows.map((flow) =>
        flow.projectId === project.id
          ? { ...flow, projectId: null, projectPhaseId: null }
          : flow,
      );
      if (state.projectFilterId === project.id) {
        state.projectFilterId = null;
        state.projectDetailOpen = false;
      }
      state.activeProjectId = state.projects[0]?.id ?? null;
      persistEvents();
      render();
      showToast("项目已删除，关联活动已保留");
    },
  });
}

function openProjectDialog(project = null) {
  state.editingProjectId = project?.id ?? null;
  elements.projectDialogTitle.textContent = project
    ? "编辑长期项目"
    : "新建项目";
  elements.projectTitle.value = project?.title ?? "";
  elements.projectDescription.value = project?.description ?? "";
  elements.projectStartedOn.value = project?.startedOn ?? todayISO();
  elements.projectStatus.value = project?.status ?? "active";
  elements.projectDialog.showModal();
}

function saveProject(event) {
  event.preventDefault();
  const existing = state.projects.find(
    (project) => project.id === state.editingProjectId,
  );
  const candidate = createProject(
    {
      title: elements.projectTitle.value,
      description: elements.projectDescription.value,
      startedOn: elements.projectStartedOn.value,
      status: elements.projectStatus.value,
    },
    existing,
  );
  if (!candidate) {
    showToast("请填写项目名称和有效的开始日期");
    return;
  }
  snapshotBefore(existing ? "修改长期项目前" : "新建长期项目前");
  state.projects = existing
    ? state.projects.map((project) =>
        project.id === existing.id ? candidate : project,
      )
    : [...state.projects, candidate];
  state.activeProjectId = candidate.id;
  state.projectYear = Number(todayISO().slice(0, 4));
  persistEvents();
  elements.projectDialog.close();
  render();
  showToast(existing ? "项目已更新" : "项目已创建");
}

function openProjectUpdateDialog(update = null) {
  state.editingProjectUpdateId = update?.id ?? null;
  elements.projectUpdateDialogTitle.textContent = update
    ? "编辑项目进展"
    : "记录进展";
  elements.projectUpdateDate.value = update?.date ?? todayISO();
  elements.projectUpdateDate.max = todayISO();
  elements.projectUpdateTitle.value = update?.title ?? "";
  elements.projectUpdateContent.value = update?.summary ?? update?.content ?? "";
  elements.projectUpdateReflection.value = update?.reflection ?? "";
  elements.projectUpdateNextSteps.value = update?.nextSteps ?? "";
  elements.projectUpdateDialog.showModal();
}

function saveProjectUpdate(event) {
  event.preventDefault();
  const projectId = state.activeProjectId;
  if (!projectId) {
    return;
  }
  const date = elements.projectUpdateDate.value;
  if (!date || date > todayISO()) {
    showToast("进展日期不能晚于今天");
    return;
  }
  const existing = state.projectUpdates.find(
    (item) => item.id === state.editingProjectUpdateId,
  );
  const project = state.projects.find((item) => item.id === projectId);
  const autoSummary =
    existing
      ? existing.autoSummary
      : project
        ? buildProjectAutoSummary({
            project,
            events: state.events,
            projectMilestones: state.projectMilestones,
            projectUpdates: state.projectUpdates,
            projectFocusRuns: state.projectFocusRuns,
            date,
          })
        : null;
  const candidate = createProjectUpdate(
    {
      date,
      title: elements.projectUpdateTitle.value,
      summary: elements.projectUpdateContent.value,
      reflection: elements.projectUpdateReflection.value,
      nextSteps: elements.projectUpdateNextSteps.value,
      autoSummary,
    },
    projectId,
    existing,
  );
  if (!candidate) {
    showToast("请填写进展正文");
    return;
  }
  snapshotBefore(existing ? "修改项目进展前" : "添加项目进展前");
  state.projectUpdates = existing
    ? state.projectUpdates.map((item) =>
        item.id === existing.id ? candidate : item,
      )
    : [...state.projectUpdates, candidate];
  persistEvents();
  elements.projectUpdateDialog.close();
  render();
  showToast(existing ? "进展已更新" : "进展已记录");
}

function appendPhaseMilestoneRow(milestone = null) {
  const row = document.createElement("div");
  row.className = "project-phase-milestone-row";
  row.dataset.milestoneId = milestone?.id ?? "";
  const title = document.createElement("input");
  title.placeholder = "里程碑名称";
  title.maxLength = 80;
  title.value = milestone?.title ?? "";
  const date = document.createElement("input");
  date.type = "date";
  date.value =
    milestone?.targetDate ??
    (elements.projectPhaseEndDate.value || todayISO());
  const criteria = document.createElement("textarea");
  criteria.rows = 2;
  criteria.maxLength = 1000;
  criteria.placeholder = "完成标准（选填）";
  criteria.value = milestone?.completionCriteria ?? "";
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "text-button danger-text";
  remove.textContent = "移除";
  remove.addEventListener("click", () => row.remove());
  row.append(title, date, criteria, remove);
  elements.projectPhaseMilestones.append(row);
}

function openProjectPhaseDialog(phase = null) {
  state.editingProjectPhaseId = phase?.id ?? null;
  const project = state.projects.find((item) => item.id === state.activeProjectId);
  const phases = state.projectPhases
    .filter((item) => item.projectId === state.activeProjectId)
    .sort((left, right) => left.order - right.order);
  elements.projectPhaseDialogTitle.textContent = phase ? "编辑阶段" : "新增阶段";
  elements.projectPhaseTitle.value = phase?.title ?? "";
  elements.projectPhaseDescription.value = phase?.description ?? "";
  const previous = phases.filter((item) => item.id !== phase?.id).at(-1);
  elements.projectPhaseStartDate.min = project?.startedOn ?? todayISO();
  elements.projectPhaseStartDate.value =
    phase?.startDate ?? (previous?.endDate ? addDays(previous.endDate, 1) : project?.startedOn ?? todayISO());
  elements.projectPhaseEndDate.min = elements.projectPhaseStartDate.value;
  elements.projectPhaseEndDate.value =
    phase?.endDate ?? addDays(elements.projectPhaseStartDate.value, 30);
  elements.projectPhaseMilestones.replaceChildren();
  const milestones = state.projectMilestones.filter(
    (item) => item.phaseId === phase?.id,
  );
  if (milestones.length === 0) appendPhaseMilestoneRow();
  else milestones.forEach((item) => appendPhaseMilestoneRow(item));
  elements.projectPhaseDialog.showModal();
}

function saveProjectPhase(event) {
  event.preventDefault();
  const projectId = state.activeProjectId;
  if (!projectId) return;
  const existing = state.projectPhases.find(
    (item) => item.id === state.editingProjectPhaseId,
  );
  const phase = createProjectPhase(
    {
      title: elements.projectPhaseTitle.value,
      description: elements.projectPhaseDescription.value,
      startDate: elements.projectPhaseStartDate.value,
      endDate: elements.projectPhaseEndDate.value,
    },
    projectId,
    existing,
  );
  if (!phase) {
    showToast("请填写阶段名称和有效的起止日期");
    return;
  }
  const scheduleError = validateProjectPhaseSchedule(
    state.projectPhases,
    projectId,
    phase,
    state.projects.find((item) => item.id === projectId)?.startedOn ?? todayISO(),
  );
  if (scheduleError) {
    showToast(scheduleError);
    return;
  }
  const rows = [...elements.projectPhaseMilestones.querySelectorAll(
    ".project-phase-milestone-row",
  )];
  const milestones = rows.map((row) => ({
    id: row.dataset.milestoneId || null,
    title: row.querySelector("input:not([type='date'])")?.value ?? "",
    targetDate: row.querySelector("input[type='date']")?.value ?? "",
    completionCriteria: row.querySelector("textarea")?.value ?? "",
  }));
  if (
    milestones.length === 0 ||
    milestones.some((item) => !item.title.trim() || !item.targetDate)
  ) {
    showToast("每个阶段至少需要一个名称和目标日期完整的里程碑");
    return;
  }
  if (!existing) {
    phase.order =
      state.projectPhases.filter((item) => item.projectId === projectId).length;
  }
  snapshotBefore(existing ? "修改项目阶段前" : "新增项目阶段前");
  state.projectPhases = existing
    ? state.projectPhases.map((item) => item.id === existing.id ? phase : item)
    : [...state.projectPhases, phase];
  const existingIds = new Set(
    state.projectMilestones
      .filter((item) => item.phaseId === phase.id)
      .map((item) => item.id),
  );
  const savedIds = new Set();
  for (const item of milestones) {
    const previous = state.projectMilestones.find(
      (milestone) => milestone.id === item.id,
    );
    const milestone = createProjectMilestone(
      {
        title: item.title,
        phaseId: phase.id,
        targetDate: item.targetDate,
        completionCriteria: item.completionCriteria,
      },
      projectId,
      state.projectPhases,
      previous,
    );
    if (!milestone) continue;
    savedIds.add(milestone.id);
    state.projectMilestones = previous
      ? state.projectMilestones.map((entry) =>
          entry.id === previous.id ? milestone : entry,
        )
      : [...state.projectMilestones, milestone];
  }
  state.projectMilestones = state.projectMilestones.filter(
    (item) => !existingIds.has(item.id) || savedIds.has(item.id),
  );
  persistEvents();
  elements.projectPhaseDialog.close();
  render();
}

function openProjectMilestoneDialog(milestone = null) {
  state.editingProjectMilestoneId = milestone?.id ?? null;
  const phases = state.projectPhases.filter(
    (item) => item.projectId === state.activeProjectId,
  );
  const options = [document.createElement("option")];
  options[0].value = "";
  options[0].textContent = "暂不归入阶段";
  for (const phase of phases) {
    const option = document.createElement("option");
    option.value = phase.id;
    option.textContent = phase.title;
    option.selected =
      phase.id ===
      (milestone?.phaseId ??
        currentProjectPhaseId(
          state.activeProjectId,
          state.projectPhases,
          state.projectMilestones,
        ) ??
        phases[0]?.id);
    options.push(option);
  }
  elements.projectMilestonePhase.replaceChildren(...options);
  elements.projectMilestoneDialogTitle.textContent = milestone ? "编辑里程碑" : "新增里程碑";
  elements.projectMilestoneTitle.value = milestone?.title ?? "";
  elements.projectMilestoneTargetDate.value = milestone?.targetDate ?? todayISO();
  elements.projectMilestoneCriteria.value = milestone?.completionCriteria ?? "";
  elements.projectMilestoneDialog.showModal();
}

function saveProjectMilestone(event) {
  event.preventDefault();
  const existing = state.projectMilestones.find(
    (item) => item.id === state.editingProjectMilestoneId,
  );
  const milestone = createProjectMilestone(
    {
      title: elements.projectMilestoneTitle.value,
      phaseId: elements.projectMilestonePhase.value,
      targetDate: elements.projectMilestoneTargetDate.value,
      completionCriteria: elements.projectMilestoneCriteria.value,
    },
    state.activeProjectId,
    state.projectPhases,
    existing,
  );
  if (!milestone) {
    showToast("请填写里程碑名称和目标日期");
    return;
  }
  snapshotBefore(existing ? "修改项目里程碑前" : "新增项目里程碑前");
  state.projectMilestones = existing
    ? state.projectMilestones.map((item) => item.id === existing.id ? milestone : item)
    : [...state.projectMilestones, milestone];
  persistEvents();
  elements.projectMilestoneDialog.close();
  render();
}

function openProjectMemberDialog() {
  const projectId = state.activeProjectId;
  const year = state.projectYear;
  const candidates = state.events.filter(
    (activity) =>
      activity.year === year &&
      (!activity.projectId || activity.projectId === projectId),
  );
  const fragment = document.createDocumentFragment();
  if (candidates.length === 0) {
    const empty = document.createElement("p");
    empty.className = "activity-list-empty";
    empty.textContent = "当前年份没有可加入的活动。";
    fragment.append(empty);
  }
  for (const activity of candidates) {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.value = activity.id;
    input.checked = activity.projectId === projectId;
    const text = document.createElement("span");
    text.textContent =
      `${ACTIVITY_KIND_LABELS[activity.kind]} · ${activity.title}` +
      (activity.archivedAt ? "（已归档）" : "");
    label.append(input, text);
    fragment.append(label);
  }
  elements.projectMemberOptions.replaceChildren(fragment);
  elements.projectMemberDialog.showModal();
}

function saveProjectMembers() {
  const projectId = state.activeProjectId;
  if (!projectId) {
    return;
  }
  const selected = new Set(
    [...elements.projectMemberOptions.querySelectorAll("input:checked")].map(
      (input) => input.value,
    ),
  );
  snapshotBefore("调整长期项目成员前");
  const now = new Date().toISOString();
  state.events = state.events.map((activity) => {
    if (
      activity.year !== state.projectYear &&
      activity.projectId !== projectId
    ) {
      return activity;
    }
    const selectedNow = selected.has(activity.id);
    if (activity.projectId === projectId && !selectedNow) {
      return { ...activity, projectId: null, updatedAt: now };
    }
    if (selectedNow && !activity.projectId) {
      return { ...activity, projectId, updatedAt: now };
    }
    return activity;
  });
  persistEvents();
  elements.projectMemberDialog.close();
  render();
  showToast("项目成员已更新");
}

function renderProjectWorkspace() {
  elements.projectList.hidden = false;
  if (
    !state.projects.some((project) => project.id === state.activeProjectId)
  ) {
    state.activeProjectId = state.projects[0]?.id ?? null;
  }
  const fragment = document.createDocumentFragment();
  if (state.projects.length === 0) {
    const empty = document.createElement("div");
    empty.className = "activity-list-empty";
    empty.textContent = "还没有长期项目，可以从一次大型学习或计划开始。";
    fragment.append(empty);
  }
  for (const project of state.projects) {
    const wrapper = document.createElement("div");
    wrapper.className = "project-card-wrap";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "project-card";
    const memberCount = state.events.filter(
      (activity) => activity.projectId === project.id,
    ).length;
    const progressCount = state.projectUpdates.filter(
      (item) => item.projectId === project.id,
    ).length;
    const focusMinutes = Math.floor(
      projectFocusTotal(state.projectFocusRuns, project.id) / 60,
    );
    const title = document.createElement("strong");
    title.textContent = project.title;
    const meta = document.createElement("span");
    meta.textContent =
      `${project.status === "completed" ? "已完成" : "进行中"} · ` +
      `${memberCount} 项活动 · ${progressCount} 条进展 · 专注 ${focusMinutes} 分钟`;
    button.append(title, meta);
    button.addEventListener("click", () => {
      state.activeProjectId = project.id;
      state.projectFilterId = project.id;
      state.projectDetailOpen = true;
      state.projectDetailTab = "plan";
      state.view = "project";
      state.projectYear = Number(todayISO().slice(0, 4));
      render();
    });
    const manage = document.createElement("details");
    manage.className = "project-card-menu";
    const summary = document.createElement("summary");
    summary.textContent = "⋯";
    summary.setAttribute("aria-label", "项目操作");
    const actions = document.createElement("div");
    actions.className = "project-card-actions";
    const editButton = document.createElement("button");
    editButton.className = "text-button";
    editButton.textContent = "编辑项目";
    editButton.addEventListener("click", () => openProjectDialog(project));
    const statusButton = document.createElement("button");
    statusButton.className = "text-button";
    statusButton.textContent =
      project.status === "completed" ? "重新打开" : "完成并归档";
    statusButton.addEventListener("click", () => toggleProjectStatus(project));
    const deleteButton = document.createElement("button");
    deleteButton.className = "text-button danger-text";
    deleteButton.textContent = "删除";
    deleteButton.addEventListener("click", () => deleteProject(project));
    actions.append(editButton, statusButton, deleteButton);
    manage.append(summary, actions);
    wrapper.append(button, manage);
    fragment.append(wrapper);
  }
  elements.projectList.replaceChildren(fragment);
  if (!state.projectDetailOpen) {
    elements.projectDetail.hidden = true;
    elements.projectDetail.replaceChildren();
    return;
  }
  elements.projectList.hidden = true;

  const project = state.projects.find(
    (item) => item.id === state.activeProjectId,
  );
  elements.projectDetail.hidden = !project;
  if (!project) {
    elements.projectDetail.replaceChildren();
    return;
  }
  const years = projectMemberYears(project.id);
  if (!years.includes(state.projectYear)) {
    state.projectYear = years[0];
  }
  const members = state.events
    .filter(
      (activity) =>
        activity.projectId === project.id &&
        activity.year === state.projectYear,
    )
    .sort(
      (left, right) =>
        ACTIVITY_KIND_LABELS[left.kind].localeCompare(
          ACTIVITY_KIND_LABELS[right.kind],
          "zh-CN",
        ) || left.title.localeCompare(right.title, "zh-CN"),
    );
  const updates = state.projectUpdates
    .filter((item) => item.projectId === project.id)
    .sort((left, right) => right.date.localeCompare(left.date));
  const detail = document.createDocumentFragment();
  const header = document.createElement("div");
  header.className = "project-detail-header";
  const copy = document.createElement("div");
  const heading = document.createElement("h3");
  heading.textContent = project.title;
  const description = document.createElement("p");
  description.textContent = project.description || "暂无项目简介";
  copy.append(heading, description);
  const actions = document.createElement("div");
  actions.className = "project-actions";
  const edit = document.createElement("button");
  edit.className = "text-button";
  edit.textContent = "编辑";
  edit.addEventListener("click", () => openProjectDialog(project));
  const status = document.createElement("button");
  status.className = "text-button";
  status.textContent =
    project.status === "completed" ? "重新打开" : "标记完成";
  status.hidden = true;
  status.addEventListener("click", () => {
    const apply = () => {
      snapshotBefore("修改项目状态前");
      state.projects = state.projects.map((item) =>
        item.id === project.id
          ? {
              ...item,
              status:
                item.status === "completed" ? "active" : "completed",
              updatedAt: new Date().toISOString(),
            }
          : item,
      );
      persistEvents();
      render();
    };
    const incomplete = state.projectMilestones.filter(
      (item) => item.projectId === project.id && !item.completedAt,
    );
    if (project.status === "active" && incomplete.length > 0) {
      openGenericConfirmation({
        title: "仍有未完成里程碑",
        message: `还有 ${incomplete.length} 项里程碑未完成。完成项目不会自动完成它们，确定继续吗？`,
        confirmText: "仍然完成",
        action: apply,
      });
    } else {
      apply();
    }
  });
  const remove = document.createElement("button");
  remove.className = "text-button danger-text";
  remove.textContent = "删除";
  remove.hidden = true;
  remove.addEventListener("click", () => {
    openGenericConfirmation({
      title: "删除长期项目？",
      message:
        "只会删除项目及其进展记录，关联活动会保留并变为未归属。",
      confirmText: "确认删除",
      danger: true,
      action: () => {
        snapshotBefore("删除长期项目前");
        state.projects = state.projects.filter(
          (item) => item.id !== project.id,
        );
        state.projectUpdates = state.projectUpdates.filter(
          (item) => item.projectId !== project.id,
        );
        state.projectPhases = state.projectPhases.filter(
          (item) => item.projectId !== project.id,
        );
        state.projectMilestones = state.projectMilestones.filter(
          (item) => item.projectId !== project.id,
        );
        state.projectFocusRuns = state.projectFocusRuns.filter(
          (item) => item.projectId !== project.id,
        );
        state.events = state.events.map((activity) =>
          activity.projectId === project.id
            ? { ...activity, projectId: null, projectPhaseId: null }
            : activity,
        );
        state.focusFlows = state.focusFlows.map((flow) =>
          flow.projectId === project.id
            ? { ...flow, projectId: null, projectPhaseId: null }
            : flow,
        );
        state.activeProjectId = state.projects[0]?.id ?? null;
        persistEvents();
        render();
        showToast("项目已删除，活动已保留");
      },
    });
  });
  const addPhase = document.createElement("button");
  addPhase.className = "text-button";
  addPhase.textContent = "新增阶段";
  addPhase.addEventListener("click", () => openProjectPhaseDialog());
  actions.append(edit, addPhase, status, remove);
  header.append(copy, actions);
  detail.append(header);

  const projectPhases = state.projectPhases
    .filter((item) => item.projectId === project.id)
    .sort((left, right) =>
      (left.startDate ?? "9999-12-31").localeCompare(
        right.startDate ?? "9999-12-31",
      ) || left.order - right.order,
    );
  const projectMilestones = state.projectMilestones.filter(
    (item) => item.projectId === project.id,
  );
  const currentPhase = currentProjectPhaseId(
    project.id,
    projectPhases,
    projectMilestones,
  );
  const currentPhaseObject = projectPhases.find(
    (item) => item.id === currentPhase,
  );
  const incompleteMilestones = projectMilestones
    .filter(
      (item) => item.phaseId === currentPhase && !item.completedAt,
    )
    .sort((left, right) => left.targetDate.localeCompare(right.targetDate));
  const nextMilestone = incompleteMilestones[0] ?? null;
  const focusMinutes = Math.floor(
    projectFocusTotal(state.projectFocusRuns, project.id) / 60,
  );
  const overview = document.createElement("div");
  overview.className = "project-overview-grid";
  for (const [label, value] of [
    [
      "当前阶段",
      currentPhaseObject
        ? `${currentPhaseObject.title}${isPhaseOverdue(currentPhaseObject, projectMilestones) ? "（已逾期）" : ""}`
        : "项目计划已完成",
    ],
    [
      "下一里程碑",
      nextMilestone
        ? `${nextMilestone.title} · ${formatShortDate(nextMilestone.targetDate)}${isMilestoneOverdue(nextMilestone) ? "（已逾期）" : ""}`
        : "尚未设定",
    ],
    ["项目专注", `${focusMinutes} 分钟`],
  ]) {
    const card = document.createElement("div");
    const small = document.createElement("span");
    small.textContent = label;
    const strong = document.createElement("strong");
    strong.textContent = value;
    card.append(small, strong);
    overview.append(card);
  }
  detail.append(overview);
  const projectViews = document.createElement("div");
  projectViews.className = "project-member-actions";
  for (const [label, view] of [
    ["今天", "day"],
    ["本周", "week"],
    ["本月", "month"],
  ]) {
    const button = document.createElement("button");
    button.className = "secondary-button";
    button.textContent = `项目${label}`;
    button.addEventListener("click", () => {
      state.projectFilterId = project.id;
      setView(view);
    });
    projectViews.append(button);
  }
  detail.append(projectViews);

  const planHeading = document.createElement("div");
  planHeading.className = "section-heading";
  const planTitle = document.createElement("h3");
  planTitle.textContent = "计划时间线";
  const currentLabel = document.createElement("span");
  currentLabel.textContent =
    projectPhases.find((item) => item.id === currentPhase)?.title ??
    "持续行动";
  planHeading.append(planTitle, currentLabel);
  detail.append(planHeading);
  const timeline = document.createElement("div");
  timeline.className = "project-timeline";
  if (projectPhases.length === 0) {
    timeline.append(createListEmpty("先添加阶段，再为阶段设定里程碑"));
  }
  for (const [phaseIndex, phase] of projectPhases.entries()) {
    const block = document.createElement("section");
    block.className = "project-phase-card";
    block.classList.toggle("is-current", phase.id === currentPhase);
    const top = document.createElement("div");
    top.className = "project-phase-head";
    const title = document.createElement("div");
    const strong = document.createElement("strong");
    strong.textContent = phase.title;
    const description = document.createElement("span");
    const phaseItems = projectMilestones.filter(
      (item) => item.phaseId === phase.id,
    );
    const phaseComplete =
      phaseItems.length > 0 &&
      phaseItems.every((item) => item.completedAt);
    const phaseStatus = phaseComplete
      ? `已完成于 ${formatShortDate(
          [...phaseItems]
            .sort((left, right) =>
              right.completedAt.localeCompare(left.completedAt),
            )[0].completedAt.slice(0, 10),
        )}`
      : isPhaseOverdue(phase, projectMilestones)
        ? "已逾期"
        : "进行中";
    description.textContent =
      `${phaseStatus} · ${phase.startDate ? `${formatShortDate(phase.startDate)} 至 ${formatShortDate(phase.endDate)}` : "起止日期未设置"} · ${phase.description || "无阶段说明"}`;
    title.append(strong, description);
    const controls = document.createElement("div");
    const editPhase = document.createElement("button");
    editPhase.className = "text-button";
    editPhase.textContent = "编辑";
    editPhase.addEventListener("click", () => openProjectPhaseDialog(phase));
    const deletePhase = document.createElement("button");
    deletePhase.className = "text-button danger-text";
    deletePhase.textContent = "删除";
    deletePhase.addEventListener("click", () => {
      openGenericConfirmation({
        title: "删除这个阶段？",
        message: "阶段内活动不会删除，但会变为不指定阶段；已有里程碑会保留为未分阶段。",
        confirmText: "确认删除",
        danger: true,
        action: () => {
          snapshotBefore("删除项目阶段前");
          state.projectPhases = state.projectPhases.filter(
            (item) => item.id !== phase.id,
          );
          state.projectMilestones = state.projectMilestones.map((item) =>
            item.phaseId === phase.id ? { ...item, phaseId: null } : item,
          );
          state.events = state.events.map((activity) =>
            activity.projectPhaseId === phase.id
              ? { ...activity, projectPhaseId: null }
              : activity,
          );
          state.focusFlows = state.focusFlows.map((flow) =>
            flow.projectPhaseId === phase.id
              ? { ...flow, projectPhaseId: null }
              : flow,
          );
          persistEvents();
          render();
        },
      });
    });
    const moveUp = document.createElement("button");
    moveUp.className = "text-button";
    moveUp.textContent = "上移";
    moveUp.disabled = phaseIndex === 0;
    moveUp.addEventListener("click", () => {
      const previous = projectPhases[phaseIndex - 1];
      if (!previous) return;
      snapshotBefore("调整阶段顺序前");
      state.projectPhases = state.projectPhases.map((item) => {
        if (item.id === phase.id) return { ...item, order: previous.order };
        if (item.id === previous.id) return { ...item, order: phase.order };
        return item;
      });
      persistEvents();
      render();
    });
    controls.append(moveUp, editPhase, deletePhase);
    top.append(title, controls);
    block.append(top);
    const phaseMilestones = projectMilestones
      .filter((item) => item.phaseId === phase.id)
      .sort((left, right) => left.targetDate.localeCompare(right.targetDate));
    if (phaseMilestones.length === 0) {
      block.append(createListEmpty("这个阶段还没有硬性里程碑"));
    }
    for (const milestone of phaseMilestones) {
      const row = document.createElement("div");
      row.className = "project-milestone-row";
      row.classList.toggle("is-complete", Boolean(milestone.completedAt));
      row.classList.toggle("is-overdue", isMilestoneOverdue(milestone));
      const label = document.createElement("div");
      const milestoneTitle = document.createElement("strong");
      milestoneTitle.textContent = milestone.title;
      const meta = document.createElement("span");
      meta.textContent =
        `${formatShortDate(milestone.targetDate)} · ` +
        (milestone.completedAt
          ? `已完成 ${formatShortDate(milestone.completedAt.slice(0, 10))}`
          : isMilestoneOverdue(milestone)
            ? "已逾期"
            : "等待完成");
      label.append(milestoneTitle, meta);
      const milestoneActions = document.createElement("div");
      const toggle = document.createElement("button");
      toggle.className = "text-button";
      toggle.textContent = milestone.completedAt ? "重新打开" : "标记完成";
      toggle.addEventListener("click", () => {
        snapshotBefore("修改里程碑状态前");
        const now = new Date().toISOString();
        state.projectMilestones = state.projectMilestones.map((item) =>
          item.id === milestone.id
            ? {
                ...item,
                completedAt: item.completedAt ? null : now,
                updatedAt: now,
              }
            : item,
        );
        persistEvents();
        render();
      });
      milestoneActions.append(toggle);
      row.append(label, milestoneActions);
      block.append(row);
    }
    timeline.append(block);
  }
  detail.append(timeline);

  const projectFlows = state.focusFlows.filter(
    (flow) => flow.projectId === project.id,
  );
  const flowHeading = document.createElement("div");
  flowHeading.className = "section-heading";
  const flowTitle = document.createElement("h3");
  flowTitle.textContent = "项目周期专注";
  const addFlow = document.createElement("button");
  addFlow.className = "primary-button";
  addFlow.textContent = "新建周期专注";
  addFlow.addEventListener("click", () =>
    openFocusFlowDialog(null, project.id),
  );
  flowHeading.append(flowTitle, addFlow);
  detail.append(flowHeading);
  const flowList = document.createElement("div");
  flowList.className = "project-flow-list";
  if (projectFlows.length === 0) {
    flowList.append(createListEmpty("把单次专注组合成项目流程后即可从项目启动"));
  }
  for (const flow of projectFlows) {
    const row = document.createElement("div");
    row.className = "project-flow-row";
    const text = document.createElement("span");
    text.textContent = `${flow.title} · ${flow.steps.length} 步`;
    const start = document.createElement("button");
    start.className = "primary-button";
    start.textContent = "开始";
    start.addEventListener("click", () => startFocus(null, flow));
    row.append(text, start);
    flowList.append(row);
  }
  detail.append(flowList);

  const memberHeading = document.createElement("div");
  memberHeading.className = "section-heading";
  const memberTitle = document.createElement("h3");
  memberTitle.textContent = `${state.projectYear} 年活动`;
  const yearSelect = document.createElement("select");
  yearSelect.setAttribute("aria-label", "项目年份");
  for (const year of years) {
    const option = document.createElement("option");
    option.value = String(year);
    option.textContent = `${year} 年`;
    option.selected = year === state.projectYear;
    yearSelect.append(option);
  }
  yearSelect.addEventListener("change", () => {
    state.projectYear = Number(yearSelect.value);
    render();
  });
  memberHeading.append(memberTitle, yearSelect);
  detail.append(memberHeading);
  const memberActions = document.createElement("div");
  memberActions.className = "project-member-actions";
  const createMember = document.createElement("button");
  createMember.className = "secondary-button";
  createMember.textContent = "新建活动";
  createMember.addEventListener("click", () =>
    openAddDialog(todayISO(), project.id),
  );
  const linkMember = document.createElement("button");
  linkMember.className = "secondary-button";
  linkMember.textContent = "加入已有活动";
  linkMember.addEventListener("click", openProjectMemberDialog);
  memberActions.append(createMember, linkMember);
  detail.append(memberActions);
  const memberList = document.createElement("div");
  memberList.className = "project-members";
  if (members.length === 0) {
    memberList.append(createListEmpty("这一年份还没有项目活动"));
  }
  for (const activity of members) {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "project-member-row";
    const phase = state.projectPhases.find(
      (item) => item.id === activity.projectPhaseId,
    );
    row.textContent =
      `${ACTIVITY_KIND_LABELS[activity.kind]} · ${activity.title}` +
      (phase ? ` · ${phase.title}` : "") +
      (activity.archivedAt ? "（已归档）" : "");
    row.addEventListener("click", () => {
      if (activity.kind === "todo") {
        openTodoEditDialog(activity);
      } else if (activity.kind === "checkin") {
        openCheckinEditDialog(activity);
      } else {
        openEditDialog(activity, activity.date);
      }
    });
    memberList.append(row);
  }
  detail.append(memberList);
  const skippedRows = members.flatMap((activity) =>
    activity.kind === "schedule"
      ? (activity.skippedOccurrences ?? []).map((item) => ({
          activity,
          occurrenceDate: item.occurrenceDate,
        }))
      : [],
  );
  if (skippedRows.length > 0) {
    const skippedHeading = document.createElement("div");
    skippedHeading.className = "section-heading";
    const skippedTitle = document.createElement("h4");
    skippedTitle.textContent = "已跳过的发生";
    skippedHeading.append(skippedTitle);
    detail.append(skippedHeading);
    const skippedList = document.createElement("div");
    skippedList.className = "project-members";
    for (const item of skippedRows) {
      const row = document.createElement("div");
      row.className = "project-member-row";
      const text = document.createElement("span");
      text.textContent = `${formatShortDate(item.occurrenceDate)} · ${item.activity.title}`;
      const restore = document.createElement("button");
      restore.className = "text-button";
      restore.textContent = "恢复本次";
      restore.addEventListener("click", () => {
        snapshotBefore("恢复已跳过发生前");
        state.events = restoreSkippedOccurrence(
          state.events,
          item.activity.id,
          item.occurrenceDate,
        );
        persistEvents();
        render();
      });
      row.append(text, restore);
      skippedList.append(row);
    }
    detail.append(skippedList);
  }

  const progressHeading = document.createElement("div");
  progressHeading.className = "section-heading";
  const progressTitle = document.createElement("h3");
  progressTitle.textContent = "项目进展";
  const addProgress = document.createElement("button");
  addProgress.className = "primary-button";
  addProgress.textContent = "记录进展";
  addProgress.addEventListener("click", () => openProjectUpdateDialog());
  progressHeading.append(progressTitle, addProgress);
  detail.append(progressHeading);
  const progressList = document.createElement("div");
  progressList.className = "project-updates";
  if (updates.length === 0) {
    progressList.append(createListEmpty("有重要进展时再来记一笔"));
  }
  for (const item of updates) {
    const article = document.createElement("article");
    article.className = "project-update-card";
    const top = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent =
      `${formatShortDate(item.date)}${item.title ? ` · ${item.title}` : ""}`;
    const controls = document.createElement("div");
    const editUpdate = document.createElement("button");
    editUpdate.className = "text-button";
    editUpdate.textContent = "编辑";
    editUpdate.addEventListener("click", () =>
      openProjectUpdateDialog(item),
    );
    const deleteUpdate = document.createElement("button");
    deleteUpdate.className = "text-button danger-text";
    deleteUpdate.textContent = "删除";
    deleteUpdate.addEventListener("click", () => {
      openGenericConfirmation({
        title: "删除这条进展？",
        message: "删除后无法从应用中恢复。",
        confirmText: "确认删除",
        danger: true,
        action: () => {
          snapshotBefore("删除项目进展前");
          state.projectUpdates = state.projectUpdates.filter(
            (entry) => entry.id !== item.id,
          );
          persistEvents();
          render();
          showToast("进展已删除");
        },
      });
    });
    controls.append(editUpdate, deleteUpdate);
    top.append(title, controls);
    if (item.autoSummary) {
      const digest = document.createElement("p");
      digest.className = "project-update-digest";
      digest.textContent = `自动摘要：${projectSummaryText(item.autoSummary)}`;
      article.append(digest);
    }
    for (const [label, value] of [
      ["总结", item.summary ?? item.content],
      ["感想", item.reflection],
      ["下一阶段", item.nextSteps],
    ]) {
      if (!value) continue;
      const content = document.createElement("p");
      content.textContent = `${label}：${value}`;
      article.append(content);
    }
    progressList.append(article);
  }
  detail.append(progressList);
  const children = [...detail.children];
  const activityStart = children.indexOf(memberHeading);
  const progressStart = children.indexOf(progressHeading);
  const planStart = children.indexOf(projectViews);
  const activeTab = state.projectDetailTab;
  for (let index = 0; index < children.length; index += 1) {
    const child = children[index];
    if (child === header) {
      child.hidden = true;
    } else if (child === overview) {
      child.hidden = activeTab !== "plan";
    } else if (index >= progressStart) {
      child.hidden = activeTab !== "progress";
    } else if (index >= activityStart) {
      child.hidden = activeTab !== "activities";
    } else if (index >= planStart) {
      child.hidden = activeTab !== "plan";
    }
  }
  projectViews.hidden = true;
  planHeading.append(addPhase);
  addPhase.hidden = activeTab !== "plan";
  elements.projectDetail.replaceChildren(detail);
}

function renderActivities(window) {
  elements.activitySearch.closest(".activity-search").hidden = false;
  elements.activityToolbar.hidden = false;
  elements.bulkSelectionBar.hidden = !state.selectionMode;
  elements.activitySections.hidden = false;
  const today = todayISO();
  const query = state.activityQuery.trim().toLocaleLowerCase("zh-CN");
  const categoryId = state.activityCategoryFilter;
  const matches = (activity) =>
    (!categoryId || activity.categoryId === categoryId) &&
    activity.title.toLocaleLowerCase("zh-CN").includes(query);
  const currentYear = Number(today.slice(0, 4));
  const years = [
    ...new Set([
      currentYear,
      ...state.events.map((activity) => activity.year).filter(Boolean),
    ]),
  ].sort((left, right) => right - left);
  const archiveYears = [...new Set([...years, state.archiveYear])].sort(
    (left, right) => right - left,
  );
  elements.archiveYearSelect.replaceChildren(
    ...archiveYears.map((year) => {
      const option = document.createElement("option");
      option.value = String(year);
      option.textContent = `${year}年`;
      option.selected = year === state.archiveYear;
      return option;
    }),
  );

  renderCategoryOptions();
  const active = state.events.filter(
    (activity) => !isActivityArchived(activity),
  );
  const scheduleGroups = active
    .filter((activity) => activity.kind === "schedule")
    .map((activity) => {
      const startDate =
        activity.date > today ? activity.date : today;
      const endDate = `${activity.year}-12-31`;
      return {
        activity,
        next:
          startDate <= endDate
            ? occurrencesBetween([activity], startDate, endDate)[0]
            : null,
      };
    })
    .filter((group) => group.next)
    .sort((left, right) => {
      const dateDifference = left.next.date.localeCompare(right.next.date);
      return (
        dateDifference ||
        timeToMinutes(left.activity.startTime) -
          timeToMinutes(right.activity.startTime) ||
        left.activity.title.localeCompare(right.activity.title, "zh-CN")
      );
    })
    .filter((group) => matches(group.activity));
  const todos = active
    .filter((activity) => activity.kind === "todo" && matches(activity))
    .sort((left, right) => {
      const leftOverdue = isTodoOverdue(left);
      const rightOverdue = isTodoOverdue(right);
      if (leftOverdue !== rightOverdue) {
        return leftOverdue ? -1 : 1;
      }
      return (
        left.deadlineDate.localeCompare(right.deadlineDate) ||
        left.deadlineTime.localeCompare(right.deadlineTime)
      );
    });
  const checkins = active
    .filter((activity) => activity.kind === "checkin" && matches(activity))
    .sort((left, right) =>
      left.title.localeCompare(right.title, "zh-CN"),
    );
  const paused = active
    .filter((activity) => isActivityPaused(activity) && matches(activity))
    .sort((left, right) =>
      left.title.localeCompare(right.title, "zh-CN"),
    );
  const archived = state.events
    .filter(
      (activity) =>
        isActivityArchived(activity) &&
        activity.year === state.archiveYear &&
        matches(activity),
    )
    .sort(
      (left, right) =>
        left.kind.localeCompare(right.kind) ||
        left.title.localeCompare(right.title, "zh-CN"),
    );

  state.visibleActivityIds = state.archiveMode
    ? []
    : [
        ...scheduleGroups.map((group) => group.activity.id),
        ...todos.map((activity) => activity.id),
        ...checkins.map((activity) => activity.id),
        ...paused.map((activity) => activity.id),
      ];
  if (state.archiveMode && state.selectionMode) {
    state.selectionMode = false;
    state.selectedActivityIds.clear();
  }
  for (const id of [...state.selectedActivityIds]) {
    if (!state.visibleActivityIds.includes(id)) {
      state.selectedActivityIds.delete(id);
    }
  }

  elements.viewKicker.textContent = state.archiveMode ? "归档" : "活动";
  elements.viewTitle.textContent = state.archiveMode
    ? `${state.archiveYear}年归档`
    : "活动项目";
  elements.viewSummary.textContent = state.archiveMode
    ? `${archived.length} 个归档项目`
    : `${scheduleGroups.length} 个定期 · ${todos.length} 个待办 · ${checkins.length + paused.length} 个打卡`;
  elements.archiveToggleButton.textContent = state.archiveMode
    ? "返回活动"
    : "查看归档";
  elements.activitySelectModeButton.hidden = state.archiveMode;
  elements.activitySelectModeButton.textContent = state.selectionMode
    ? "结束多选"
    : "多选";
  elements.bulkSelectionBar.hidden = !state.selectionMode;
  elements.bulkSelectionCount.textContent =
    `已选 ${state.selectedActivityIds.size} 项`;
  elements.openBulkActionsButton.disabled =
    state.selectedActivityIds.size === 0;
  elements.archiveActivitySection.hidden = !state.archiveMode;
  for (const section of [
    elements.activeActivitySection,
    elements.todoActivitySection,
    elements.checkinActivitySection,
    elements.pausedActivitySection,
  ]) {
    section.hidden = state.archiveMode;
  }

  elements.activeActivityCount.textContent = String(scheduleGroups.length);
  elements.todoActivityCount.textContent = String(todos.length);
  elements.checkinActivityCount.textContent = String(checkins.length);
  elements.pausedActivityCount.textContent = String(paused.length);
  elements.inactiveActivityCount.textContent = String(archived.length);
  elements.activeActivityList.replaceChildren(
    ...scheduleGroups.map((group) =>
      createActiveScheduleRow(group),
    ),
  );
  elements.todoActivityList.replaceChildren(
    ...todos.map(createTodoActivityRow),
  );
  elements.checkinActivityList.replaceChildren(
    ...checkins.map(createCheckinActivityRow),
  );
  elements.pausedActivityList.replaceChildren(
    ...paused.map(createPausedActivityRow),
  );
  renderArchiveGroups(archived);

  if (scheduleGroups.length === 0) {
    elements.activeActivityList.append(createListEmpty("暂无定期活动"));
  }
  if (todos.length === 0) {
    elements.todoActivityList.append(createListEmpty("暂无待办"));
  }
  if (checkins.length === 0) {
    elements.checkinActivityList.append(createListEmpty("暂无打卡项目"));
  }
  if (paused.length === 0) {
    elements.pausedActivityList.append(createListEmpty("暂无已暂停项目"));
  }

  const noFilteredResults = state.archiveMode
    ? archived.length === 0
    : scheduleGroups.length +
        todos.length +
        checkins.length +
        paused.length ===
      0;
  elements.activityEmpty.hidden = !noFilteredResults;
  if (noFilteredResults) {
    const title = elements.activityEmpty.querySelector("strong");
    const detail = elements.activityEmpty.querySelector("span");
    title.textContent = query ? "没有找到相关活动" : "还没有活动项目";
    detail.textContent = query
      ? "换一个名称或分类试试"
      : "点击右下角“+”添加";
  }
  renderMigrationBanner();
}

function toggleActivitySelection(activityId) {
  if (state.selectedActivityIds.has(activityId)) {
    state.selectedActivityIds.delete(activityId);
  } else {
    state.selectedActivityIds.add(activityId);
  }
  renderActivities(getScheduleWindow());
}

function configureSelectableActivityRow(row, activityId) {
  if (!state.selectionMode) {
    return row;
  }
  const selected = state.selectedActivityIds.has(activityId);
  const box = document.createElement("span");
  row.classList.add("is-selectable");
  row.classList.toggle("is-selected", selected);
  row.setAttribute("aria-selected", selected ? "true" : "false");
  box.className = "activity-select-box";
  box.textContent = selected ? "✓" : "";
  box.setAttribute("aria-hidden", "true");
  row.prepend(box);
  row.addEventListener(
    "click",
    (event) => {
      if (!state.selectionMode) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      toggleActivitySelection(activityId);
    },
    { capture: true },
  );
  return row;
}

function createActiveScheduleRow(group) {
  const row = document.createElement("div");
  const main = document.createElement("button");
  const copy = document.createElement("span");
  const name = document.createElement("span");
  const rule = document.createElement("span");
  const next = document.createElement("span");
  const chevron = document.createElement("span");

  row.className = "activity-row";
  main.type = "button";
  main.className = "activity-main";
  copy.className = "activity-copy";
  name.className = "activity-name";
  name.textContent = group.activity.title;
  rule.className = "activity-rule";
  rule.textContent = activityRuleText(group.activity);
  next.className = "activity-next";
  next.textContent =
    `${formatShortDate(group.next.date)} ${group.activity.startTime}`;
  chevron.className = "activity-chevron";
  chevron.textContent = "›";
  copy.append(name, rule);
  main.append(copy, next, chevron);
  main.addEventListener("click", () => {
    openEditDialog(
      group.next.originalSeries,
      group.next.originalDate,
      { preferFuture: true },
    );
  });
  row.append(main);
  return configureSelectableActivityRow(row, group.activity.id);
}

function createTodoActivityRow(activity) {
  const row = document.createElement("div");
  const main = document.createElement("button");
  const copy = document.createElement("span");
  const name = document.createElement("span");
  const rule = document.createElement("span");
  const due = document.createElement("span");
  const complete = document.createElement("button");
  const overdue = isTodoOverdue(activity);
  row.className = "activity-row";
  main.type = "button";
  main.className = "activity-main";
  copy.className = "activity-copy";
  name.className = "activity-name";
  name.textContent = activity.title;
  rule.className = "activity-rule";
  rule.textContent =
    `${categoryName(state.categories, activity.categoryId)} · ` +
    reminderLabel(activity);
  due.className = `activity-next${overdue ? " is-overdue" : ""}`;
  due.textContent = overdue
    ? "已逾期"
    : `${formatShortDate(activity.deadlineDate)} ${activity.deadlineTime}`;
  complete.type = "button";
  complete.className = "activity-resume";
  complete.textContent = "完成";
  complete.addEventListener("click", () => completeTodo(activity));
  copy.append(name, rule);
  main.append(copy, due);
  main.addEventListener("click", () => openTodoEditDialog(activity));
  row.append(main, complete);
  return configureSelectableActivityRow(row, activity.id);
}

function createCheckinActivityRow(activity) {
  const row = document.createElement("div");
  const main = document.createElement("button");
  const copy = document.createElement("span");
  const name = document.createElement("span");
  const rule = document.createElement("span");
  const calendar = document.createElement("button");
  row.className = "activity-row";
  main.type = "button";
  main.className = "activity-main";
  copy.className = "activity-copy";
  name.className = "activity-name";
  name.textContent = activity.title;
  rule.className = "activity-rule";
  rule.textContent =
    `${categoryName(state.categories, activity.categoryId)} · ` +
    `今年已打卡 ${checkinDatesBetween(
      activity,
      `${activity.year}-01-01`,
      `${activity.year}-12-31`,
    ).length} 天` +
    (nativeApp ? ` · ${reminderLabel(activity)}` : "");
  copy.append(name, rule);
  main.append(copy);
  main.addEventListener("click", () => openCheckinEditDialog(activity));
  calendar.type = "button";
  calendar.className = "activity-resume";
  calendar.textContent = "月历";
  calendar.addEventListener("click", () => openCheckinCalendar(activity));
  row.append(main, calendar);
  return configureSelectableActivityRow(row, activity.id);
}

function createPausedActivityRow(activity) {
  const row = document.createElement("div");
  const main = document.createElement("button");
  const copy = document.createElement("span");
  const name = document.createElement("span");
  const rule = document.createElement("span");
  const resumeButton = document.createElement("button");
  const deleteButton = document.createElement("button");

  row.className = "activity-row is-paused";
  main.type = "button";
  main.className = "activity-main";
  copy.className = "activity-copy";
  name.className = "activity-name";
  name.textContent = activity.title;
  rule.className = "activity-rule";
  rule.textContent =
    `${ACTIVITY_KIND_LABELS[activity.kind]} · ` +
    categoryName(state.categories, activity.categoryId);
  resumeButton.type = "button";
  resumeButton.className = "activity-resume";
  resumeButton.textContent = "恢复";
  resumeButton.addEventListener("click", () => {
    snapshotBefore("恢复活动前");
    state.events = state.events.map((event) =>
      event.id === activity.id
        ? activity.kind === "schedule"
          ? resumeSeries([event], event.id, todayISO())[0]
          : resumeCheckin(event, todayISO())
        : event,
    );
    persistEvents();
    render();
    showToast("活动已恢复");
  });
  deleteButton.type = "button";
  deleteButton.className = "activity-delete";
  deleteButton.textContent = "删除";
  deleteButton.addEventListener("click", () => {
    openSeriesDeleteConfirmation(activity);
  });
  copy.append(name, rule);
  main.append(copy);
  main.addEventListener("click", () => {
    if (activity.kind === "schedule") {
      const next = occurrencesBetween(
        [{ ...activity, pauses: activity.pauses.filter((pause) => pause.endDate !== null) }],
        activity.date,
        `${activity.year}-12-31`,
      )[0];
      if (next) {
        openEditDialog(next.originalSeries, next.originalDate, {
          preferFuture: true,
        });
      }
    } else if (activity.kind === "checkin") {
      openCheckinEditDialog(activity);
    }
  });
  row.append(main, resumeButton, deleteButton);
  return configureSelectableActivityRow(row, activity.id);
}

function createArchivedActivityRow(activity) {
  const row = document.createElement("div");
  const main = document.createElement("div");
  const copy = document.createElement("span");
  const name = document.createElement("span");
  const rule = document.createElement("span");
  const last = document.createElement("span");
  const deleteButton = document.createElement("button");

  row.className = "activity-row is-inactive";
  row.dataset.seriesId = activity.id;
  main.className = "activity-main";
  copy.className = "activity-copy";
  name.className = "activity-name";
  name.textContent = activity.title;
  rule.className = "activity-rule";
  rule.textContent =
    `${ACTIVITY_KIND_LABELS[activity.kind]} · ` +
    categoryName(state.categories, activity.categoryId) +
    (activity.archiveReason ? ` · ${activity.archiveReason}` : "");
  last.className = "activity-next";
  last.textContent = activity.kind === "todo"
    ? `${formatShortDate(activity.deadlineDate)} 截止`
    : activity.kind === "checkin"
      ? `${activity.checkInDates.length} 次打卡`
      : `${activity.year}年`;
  const restoreButton = document.createElement("button");
  restoreButton.type = "button";
  restoreButton.className = "activity-resume";
  restoreButton.textContent = "恢复";
  restoreButton.addEventListener("click", () => restoreArchivedActivity(activity));
  deleteButton.type = "button";
  deleteButton.className = "activity-delete";
  deleteButton.textContent = "删除";
  deleteButton.setAttribute("aria-label", `删除归档活动 ${activity.title}`);
  deleteButton.addEventListener("click", () => {
    openSeriesDeleteConfirmation(activity);
  });
  copy.append(name, rule);
  main.append(copy, last);
  row.append(main, restoreButton, deleteButton);
  return row;
}

function renderArchiveGroups(archived) {
  const fragment = document.createDocumentFragment();
  if (archived.length === 0) {
    fragment.append(createListEmpty("这一年暂无归档项目"));
  } else {
    for (const kind of ["schedule", "todo", "checkin"]) {
      const items = archived.filter((activity) => activity.kind === kind);
      if (items.length === 0) {
        continue;
      }
      const group = document.createElement("section");
      const heading = document.createElement("h3");
      const list = document.createElement("div");
      group.className = "archive-group";
      heading.textContent = `${ACTIVITY_KIND_LABELS[kind]} · ${items.length}`;
      list.className = "activity-list";
      list.append(...items.map(createArchivedActivityRow));
      group.append(heading, list);
      fragment.append(group);
    }
  }
  elements.inactiveActivityList.replaceChildren(fragment);
}

function restoreArchivedActivity(activity) {
  state.restoringActivityId = activity.id;
  if (activity.kind === "todo") {
    openTodoEditDialog(activity);
  } else if (activity.kind === "checkin") {
    openCheckinEditDialog(activity);
  } else {
    openEditDialog(activity, activity.date, { preferFuture: true });
  }
}

function renderCategoryOptions() {
  const selected = state.activityCategoryFilter;
  const options = [document.createElement("option")];
  options[0].value = "";
  options[0].textContent = "全部分类";
  for (const category of state.categories) {
    const option = document.createElement("option");
    option.value = category.id;
    option.textContent = category.name;
    option.selected = category.id === selected;
    options.push(option);
  }
  elements.activityCategoryFilter.replaceChildren(...options);
  elements.activityCategoryFilter.value = state.categories.some(
    (category) => category.id === selected,
  )
    ? selected
    : "";
  if (!elements.activityCategoryFilter.value) {
    state.activityCategoryFilter = "";
  }
}

function renderProjectOptions(selectedId = "", selectedPhaseId = "") {
  const options = [document.createElement("option")];
  options[0].value = "";
  options[0].textContent = "不属于长期项目";
  for (const project of state.projects) {
    const option = document.createElement("option");
    option.value = project.id;
    option.textContent =
      project.status === "completed"
        ? `${project.title}（已完成）`
        : project.title;
    option.selected = project.id === selectedId;
    options.push(option);
  }
  elements.activityProject.replaceChildren(...options);
  elements.activityProject.value = state.projects.some(
    (project) => project.id === selectedId,
  )
    ? selectedId
    : "";
  const phaseOptions = [document.createElement("option")];
  phaseOptions[0].value = "";
  phaseOptions[0].textContent = "不指定阶段";
  for (const phase of state.projectPhases.filter(
    (item) => item.projectId === elements.activityProject.value,
  )) {
    const option = document.createElement("option");
    option.value = phase.id;
    option.textContent = phase.title;
    option.selected = phase.id === selectedPhaseId;
    phaseOptions.push(option);
  }
  elements.activityProjectPhase.replaceChildren(...phaseOptions);
}

async function handleReviewReminderToggle() {
  if (!nativeApp) {
    return;
  }
  const enabled = elements.reviewReminderToggle.checked;
  if (enabled) {
    try {
      const permission = await requestNotificationPermission();
      if (!permission.granted) {
        elements.reviewReminderToggle.checked = false;
        showToast("通知权限未开启，无法启用每日回顾提醒");
        return;
      }
    } catch (error) {
      elements.reviewReminderToggle.checked = false;
      showToast(error.message || "无法请求通知权限");
      return;
    }
  }
  state.reviewReminder = normalizeReviewReminder({
    enabled,
    time: elements.reviewReminderTime.value || state.reviewReminder.time,
  });
  persistEvents();
  renderReview();
  showToast(enabled ? "每日回顾提醒已开启" : "每日回顾提醒已关闭");
}

function handleReviewReminderTimeChange() {
  if (timeToMinutes(elements.reviewReminderTime.value) === null) {
    elements.reviewReminderTime.value = state.reviewReminder.time;
    showToast("请选择有效的提醒时间");
    return;
  }
  state.reviewReminder = normalizeReviewReminder({
    enabled: state.reviewReminder.enabled,
    time: elements.reviewReminderTime.value,
  });
  persistEvents();
  renderReview();
  showToast("每日回顾提醒时间已更新");
}

function oldReviewEntries() {
  const currentYear = Number(todayISO().slice(0, 4));
  return state.reviewEntries.filter(
    (entry) => Number(entry.date.slice(0, 4)) < currentYear,
  );
}

function openReviewArchiveDialog() {
  const entries = oldReviewEntries();
  if (entries.length === 0) {
    return;
  }
  const years = [
    ...new Set(entries.map((entry) => entry.date.slice(0, 4))),
  ];
  state.pendingReviewArchiveMode = null;
  elements.reviewArchiveDialogMessage.textContent =
    `${years.join("、")} 年共有 ${entries.length} 天回顾。` +
    "跨年清理已经开始，请导出回顾册，或明确放弃后清除。";
  elements.reviewArchiveConfirm.hidden = true;
  elements.exportReviewArchiveButton.disabled = false;
  elements.reviewArchiveDialog.showModal();
}

let reviewArchivePromptedThisSession = false;

function maybePromptReviewArchive() {
  if (
    reviewArchivePromptedThisSession ||
    oldReviewEntries().length === 0 ||
    (nativeApp && !state.authenticated)
  ) {
    return;
  }
  reviewArchivePromptedThisSession = true;
  openReviewArchiveDialog();
}

async function exportReviewArchive() {
  const entries = oldReviewEntries();
  if (entries.length === 0) {
    elements.reviewArchiveDialog.close();
    return;
  }
  const years = [
    ...new Set(entries.map((entry) => entry.date.slice(0, 4))),
  ];
  const filename =
    years.length === 1
      ? `daily-route-review-${years[0]}.xlsx`
      : `daily-route-review-${years[0]}-${years.at(-1)}.xlsx`;
  const startDate = `${years[0]}-01-01`;
  const endDate = `${years.at(-1)}-12-31`;
  const options = {
    startDate,
    endDate,
    title: "Daily Route 跨年回顾",
    projects: state.projects,
    projectUpdates: state.projectUpdates,
    projectPhases: state.projectPhases,
    projectMilestones: state.projectMilestones,
    projectFocusRuns: state.projectFocusRuns,
  };
  const bytes = createXlsx(
    buildReviewWorkbook(entries, options).sheets,
  );
  elements.exportReviewArchiveButton.disabled = true;
  try {
    if (nativeApp) {
      const shared = await shareNativeBinaryFile(filename, bytes, {
        title: "Daily Route 跨年回顾",
        text: "Daily Route 跨年回顾",
        dialogTitle: "导出跨年回顾",
      });
      if (!shared) {
        throw new Error("当前设备无法打开系统分享面板");
      }
    } else {
      downloadBytesFile(
        filename,
        bytes,
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      );
    }
    state.pendingReviewArchiveMode = "export";
    elements.reviewArchiveConfirmMessage.textContent =
      `回顾册 ${filename} 已生成。确认已经保存文件后，再清除应用中的旧回顾。`;
    elements.confirmReviewArchiveButton.textContent = "已保存，清除旧回顾";
    elements.reviewArchiveConfirm.hidden = false;
  } catch (error) {
    showToast(error.message || "导出回顾册失败");
  } finally {
    elements.exportReviewArchiveButton.disabled = false;
  }
}

function requestDiscardReviewArchive() {
  if (oldReviewEntries().length === 0) {
    elements.reviewArchiveDialog.close();
    return;
  }
  state.pendingReviewArchiveMode = "discard";
  elements.reviewArchiveConfirmMessage.textContent =
    "此操作会永久清除去年的回顾和仍包含这些记录的本地恢复点，且无法撤销。";
  elements.confirmReviewArchiveButton.textContent = "确认永久放弃";
  elements.reviewArchiveConfirm.hidden = false;
}

function confirmReviewArchiveClear() {
  if (!state.pendingReviewArchiveMode) {
    return;
  }
  const mode = state.pendingReviewArchiveMode;
  const currentYear = Number(todayISO().slice(0, 4));
  state.reviewEntries = removeReviewsBeforeYear(
    state.reviewEntries,
    currentYear,
  );
  if (nativeApp) {
    removeReviewsBeforeYearFromRecovery(currentYear);
  }
  state.pendingReviewArchiveMode = null;
  state.reviewLoadedDate = null;
  persistEvents();
  elements.reviewArchiveDialog.close();
  render();
  showToast(
    mode === "discard" ? "旧回顾已放弃" : "旧回顾已清除",
  );
}

function migrationTargetYear(now = new Date()) {
  return getMigrationTargetYear(now);
}

function migrationIsDue(now = new Date()) {
  return (
    nativeApp &&
    migrationWindowIsDue(state.yearMigrationCompletedFor, now)
  );
}

function renderMigrationBanner() {
  const now = new Date();
  const due = migrationIsDue(now);
  elements.yearMigrationBanner.hidden = !due;
  if (!due) {
    return;
  }
  const target = migrationTargetYear(now);
  elements.yearMigrationTitle.textContent = `${target}年度迁移`;
  elements.yearMigrationMessage.textContent =
    now.getMonth() === 11
      ? `请选择要保留到 ${target} 年的定期和打卡项目，并导出今年回顾。`
      : "新年度尚未完成迁移；现在可补选要沿用的项目。";
}

function createListEmpty(message) {
  const empty = document.createElement("div");
  empty.className = "activity-list-empty";
  empty.textContent = message;
  return empty;
}

function currentActivityKind() {
  return (
    [...elements.activityKindInputs].find((input) => input.checked)?.value ??
    "schedule"
  );
}

function setActivityKind(kind) {
  for (const input of elements.activityKindInputs) {
    input.checked = input.value === kind;
  }
  populateFormCategories();
  updateActivityFormUi();
}

function currentTodoReminderMode() {
  return (
    [...elements.todoReminderModeInputs].find((input) => input.checked)
      ?.value ?? "none"
  );
}

function setTodoReminderMode(mode) {
  for (const input of elements.todoReminderModeInputs) {
    input.checked = input.value === mode;
  }
  updateTodoReminderUi();
}

function updateTodoReminderUi() {
  const enabled = currentTodoReminderMode() !== "none";
  elements.todoReminderDaysBefore.disabled = !enabled;
  elements.todoReminderDaysBefore.required = enabled;
  elements.todoReminderDaysField.classList.toggle("is-disabled", !enabled);
  elements.todoReminderField.classList.toggle("is-disabled", !enabled);
}

function currentCheckinReminderMode() {
  return (
    [...elements.checkinReminderModeInputs].find((input) => input.checked)
      ?.value ?? "none"
  );
}

function setCheckinReminderMode(mode) {
  for (const input of elements.checkinReminderModeInputs) {
    input.checked = input.value === mode;
  }
  updateCheckinReminderUi();
}

function updateCheckinReminderUi() {
  const enabled = currentCheckinReminderMode() !== "none";
  elements.checkinReminderTime.disabled = !enabled;
  elements.checkinReminderTime.required = enabled;
  elements.checkinReminderTimeField.classList.toggle(
    "is-disabled",
    !enabled,
  );
  elements.checkinReminderField.classList.toggle(
    "is-disabled",
    !enabled,
  );
}

function populateFormCategories(
  selectedId = null,
  projectId = null,
  projectPhaseId = null,
) {
  const options = [document.createElement("option")];
  options[0].value = "";
  options[0].textContent = "未分类";
  for (const category of state.categories) {
    const option = document.createElement("option");
    option.value = category.id;
    option.textContent = category.name;
    option.selected = category.id === selectedId;
    options.push(option);
  }
  elements.activityCategory.replaceChildren(...options);
  elements.activityCategory.value = selectedId ?? "";
  renderProjectOptions(projectId, projectPhaseId);
}

function readDraftForm(kind) {
  return {
    kind,
    title: elements.eventName.value,
    categoryId: elements.activityCategory.value,
    projectId: elements.activityProject.value,
    date: elements.eventDate.value,
    startTime: elements.startTime.value,
    endTime: elements.endTime.value,
    repeatMode: currentRepeatMode(),
    repeatEvery: elements.repeatEvery.value,
    repeatCount: elements.repeatCount.value,
    scheduleRepeatType: currentScheduleRepeatType(),
    weeklyDays: [...elements.weeklyDayInputs]
      .filter((input) => input.checked)
      .map((input) => Number(input.value)),
    repeatEveryWeeks: elements.repeatEveryWeeks.value,
    repeatEndDate: elements.repeatEndDate.value,
    reminderMode: currentReminderMode(),
    reminderMinutesBefore: elements.reminderMinutesBefore.value,
    deadlineDate: elements.todoDeadlineDate.value,
    deadlineTime: elements.todoDeadlineTime.value,
    todoReminderMode: currentTodoReminderMode(),
    todoReminderDaysBefore: elements.todoReminderDaysBefore.value,
    checkinReminderMode: currentCheckinReminderMode(),
    checkinReminderTime: elements.checkinReminderTime.value,
    notes: elements.eventNotes.value,
  };
}

function refreshDraftStatus() {
  const visible =
    !state.editing &&
    state.draftTouched &&
    Boolean(state.activityDrafts[currentActivityKind()]);
  elements.eventDraftStatus.hidden = !visible;
  elements.discardDraftButton.hidden = !visible;
  if (visible) {
    elements.eventDraftStatus.textContent = "草稿已自动保存";
  }
}

function flushActivityDraft(
  kind = currentActivityKind(),
  allowClosed = false,
) {
  if (
    state.editing ||
    (!allowClosed && !elements.eventDialog.open) ||
    !state.draftTouched
  ) {
    return;
  }
  window.clearTimeout(state.draftSaveTimer);
  state.draftSaveTimer = null;
  state.activityDrafts = writeActivityDraft(
    kind,
    readDraftForm(kind),
  );
  state.draftKind = kind;
  refreshDraftStatus();
}

function scheduleActivityDraftSave() {
  if (state.editing) {
    return;
  }
  state.draftTouched = true;
  elements.eventDraftStatus.hidden = false;
  elements.eventDraftStatus.textContent = "正在保存草稿…";
  elements.discardDraftButton.hidden = false;
  window.clearTimeout(state.draftSaveTimer);
  state.draftSaveTimer = window.setTimeout(
    flushActivityDraft,
    300,
  );
}

function clearSavedActivityDraft(kind) {
  state.activityDrafts = removeActivityDraft(kind);
  state.draftTouched = false;
  elements.eventDraftStatus.hidden = true;
  elements.discardDraftButton.hidden = true;
}

function applyDraftToForm(draft) {
  if (!draft) {
    return false;
  }
  const window = getScheduleWindow();
  elements.eventName.value = draft.title;
  elements.activityCategory.value = state.categories.some(
    (category) => category.id === draft.categoryId,
  )
    ? draft.categoryId
    : "";
  elements.activityProject.value = state.projects.some(
    (project) => project.id === draft.projectId,
  )
    ? draft.projectId
    : "";
  elements.eventDate.value =
    draft.date >= window.startDate ? draft.date : todayISO();
  elements.startTime.value = draft.startTime;
  elements.endTime.value = draft.endTime;
  elements.repeatEvery.value = draft.repeatEvery || "1";
  elements.repeatCount.value = draft.repeatCount || "1";
  elements.scheduleRepeatType.value = draft.scheduleRepeatType || "days";
  for (const input of elements.weeklyDayInputs) {
    input.checked = draft.weeklyDays?.includes(Number(input.value));
  }
  elements.repeatEveryWeeks.value = draft.repeatEveryWeeks || "1";
  elements.repeatEndDate.value = draft.repeatEndDate || draft.date;
  elements.reminderMinutesBefore.value =
    draft.reminderMinutesBefore || "5";
  elements.todoDeadlineDate.value =
    draft.deadlineDate >= window.startDate
      ? draft.deadlineDate
      : todayISO();
  elements.todoDeadlineTime.value = draft.deadlineTime || "18:00";
  elements.todoReminderDaysBefore.value =
    draft.todoReminderDaysBefore || "0";
  elements.checkinReminderTime.value =
    draft.checkinReminderTime || DEFAULT_CHECKIN_REMINDER_TIME;
  elements.eventNotes.value = draft.notes;
  setRepeatMode(draft.repeatMode);
  setReminderMode(draft.reminderMode);
  setTodoReminderMode(draft.todoReminderMode);
  setCheckinReminderMode(draft.checkinReminderMode);
  state.draftTouched = true;
  refreshDraftStatus();
  return true;
}

function clearNewActivityFields() {
  const defaults = defaultTimes(todayISO());
  elements.eventName.value = "";
  elements.activityCategory.value = "";
  elements.activityProject.value = "";
  elements.eventDate.value = todayISO();
  elements.todoDeadlineDate.value = todayISO();
  elements.todoDeadlineTime.value = "18:00";
  elements.startTime.value = defaults.startTime;
  elements.endTime.value = defaults.endTime;
  elements.repeatEvery.value = "1";
  elements.repeatCount.value = "1";
  elements.scheduleRepeatType.value = "days";
  for (const input of elements.weeklyDayInputs) input.checked = false;
  elements.repeatEveryWeeks.value = "1";
  elements.repeatEndDate.value = "";
  elements.reminderMinutesBefore.value = "5";
  elements.todoReminderDaysBefore.value = "0";
  elements.checkinReminderTime.value = DEFAULT_CHECKIN_REMINDER_TIME;
  elements.eventNotes.value = "";
  setReminderMode("none");
  setRepeatMode("limited");
  setTodoReminderMode("none");
  setCheckinReminderMode("none");
  state.draftTouched = false;
  elements.eventDraftStatus.hidden = true;
  elements.discardDraftButton.hidden = true;
}

function updateActivityFormUi() {
  const kind = currentActivityKind();
  const editing = Boolean(state.editing);
  elements.activityKindField.hidden = editing;
  const schedule = kind === "schedule";
  const todo = kind === "todo";
  const checkin = kind === "checkin";
  elements.eventDateField.hidden = !schedule;
  elements.startTimeField.hidden = !schedule;
  elements.endTimeField.hidden = !schedule;
  elements.repeatModeField.hidden = !schedule;
  elements.repeatEveryField.hidden = !schedule;
  elements.repeatCountField.hidden = !schedule || currentRepeatMode() === "infinite";
  elements.scheduleRepeatTypeField.hidden = !schedule || editing && currentEditScope() === "single";
  elements.reminderField.hidden = !nativeApp || !schedule;
  elements.todoDeadlineDateField.hidden = !todo;
  elements.todoDeadlineTimeField.hidden = !todo;
  elements.todoReminderField.hidden = !nativeApp || !todo;
  elements.checkinFormNote.hidden = !checkin;
  elements.checkinReminderField.hidden = !nativeApp || !checkin;
  elements.editScopeField.hidden = !editing || !schedule;
  elements.editScopeNote.hidden = !editing || !schedule;
  const archived = state.editing?.archived === true;
  elements.pauseEventButton.hidden =
    !editing || archived || (!schedule && !checkin);
  elements.archiveEventButton.hidden = !editing || archived;
  elements.archiveEventButton.textContent =
    todo || checkin ? "完成并归档" : "归档活动";
  elements.deleteEventButton.hidden = !editing;
  elements.skipOccurrenceButton.hidden =
    !editing || archived || !schedule;
  if (!editing || !schedule) {
    elements.activityCategory.disabled = false;
    elements.activityProject.disabled = false;
    elements.activityProjectPhase.disabled = false;
  }
  if (schedule && editing) {
    updateEditScopeUi();
  }
  if (schedule && (!editing || currentEditScope() !== "single")) {
    updateScheduleRepeatUi();
  }
}

function openAddDialog(date = state.selectedDate, projectId = null) {
  projectId =
    projectId ||
    state.projectFilterId ||
    (state.projectDetailOpen ? state.activeProjectId : null) ||
    null;
  const window = getScheduleWindow();
  if (date < window.startDate || date > window.endDate) {
    date = window.startDate;
  }
  if (date < todayISO()) {
    date = todayISO();
  }

  const defaults = defaultTimes(date);
  state.batchFormContext = false;
  elements.batchFormRepeatNote.hidden = true;
  elements.repeatCount.disabled = false;
  const recent = mostRecentDraft(state.activityDrafts);
  const initialKind = recent?.kind ?? "schedule";
  const restored = Boolean(state.restoringActivityId);
  state.editing = null;
  state.draftKind = initialKind;
  state.draftTouched = false;
  state.restoringActivityId = null;
  if (restored) {
    state.archiveMode = false;
  }
  elements.eventForm.reset();
  elements.eventDialogKicker.textContent = "新活动";
  elements.eventDialogTitle.textContent = "添加活动";
  elements.eventName.value = "";
  elements.eventDate.min = todayISO();
  elements.eventDate.max = window.endDate;
  elements.eventDate.value = date;
  elements.todoDeadlineDate.min = todayISO();
  elements.todoDeadlineDate.max = window.endDate;
  elements.todoDeadlineDate.value = todayISO();
  elements.todoDeadlineTime.value = "18:00";
  elements.startTime.value = defaults.startTime;
  elements.endTime.value = defaults.endTime;
  elements.repeatEvery.value = "1";
  elements.repeatCount.value = "1";
  elements.scheduleRepeatType.value = "days";
  for (const input of elements.weeklyDayInputs) input.checked = false;
  elements.repeatEveryWeeks.value = "1";
  elements.repeatEndDate.value = elements.eventDate.value;
  elements.reminderMinutesBefore.value = "5";
  elements.todoReminderDaysBefore.value = "0";
  elements.checkinReminderTime.value = DEFAULT_CHECKIN_REMINDER_TIME;
  elements.eventNotes.value = "";
  setReminderMode("none");
  setRepeatMode("limited");
  setTodoReminderMode("none");
  setCheckinReminderMode("none");
  populateFormCategories(null, projectId);
  setActivityKind(initialKind);
  updateReminderUi();
  elements.formError.hidden = true;
  if (recent) {
    applyDraftToForm(recent);
  } else {
    elements.eventDraftStatus.hidden = true;
    elements.discardDraftButton.hidden = true;
  }
  if (projectId) {
    renderProjectOptions(projectId);
  }
  elements.eventDialog.showModal();
  requestAnimationFrame(() => elements.eventName.focus());
}

function slotTimeLabel(slot) {
  const minutes = slot * 30;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

function openBatchSchedule(mode = "day") {
  state.batchSchedule = true;
  state.batchMode = mode;
  state.batchAnchor = null;
  state.batchSelection = null;
  state.batchPending = [];
  if (!elements.batchViewStart.options.length) {
    fillSlotSelect(elements.batchViewStart);
    fillSlotSelect(elements.batchViewEnd, { includeEnd: true });
    state.batchViewStart = 0;
    state.batchViewEnd = 48;
  }
  state.batchReturnView = state.view;
  state.batchDate = state.projectFilterId ? todayISO() : state.selectedDate;
  const yearStart = `${todayISO().slice(0, 4)}-01-01`;
  const proposedWeek = startOfWeek(state.batchDate);
  state.batchWeek =
    proposedWeek < yearStart ? addDays(proposedWeek, 7) : proposedWeek;
  elements.addMenuDialog.close();
  elements.batchDate.value = state.batchDate;
  elements.batchWeek.value = state.batchWeek;
  elements.batchRepeatEndDate.value = getScheduleWindow().endDate;
  renderBatchSchedule();
  elements.batchScheduleDialog.showModal();
}

function closeBatchSchedule() {
  if (state.batchPending.length > 0) {
    openGenericConfirmation({
      title: "放弃尚未加入的活动？",
      message: `当前有 ${state.batchPending.length} 项暂存活动尚未加入正式计划。`,
      confirmText: "放弃并关闭",
      danger: true,
      action: () => {
        state.batchPending = [];
        state.batchSchedule = false;
        state.batchFormContext = false;
        state.batchAnchor = null;
        state.batchSelection = null;
        elements.batchScheduleDialog.close();
        render();
      },
    });
    return;
  }
  state.batchSchedule = false;
  state.batchFormContext = false;
  state.batchAnchor = null;
  state.batchSelection = null;
  state.batchPanelPosition = null;
  elements.batchScheduleDialog.close();
  render();
}

function renderBatchScheduleLegacy() {
  const weekly = state.batchMode === "week";
  elements.batchModeKicker.textContent = weekly ? "每周批量安排" : "每天时间格";
  elements.batchScheduleTitle.textContent = weekly
    ? `星期 ${formatShortDate(state.batchWeek)} 所在周`
    : formatDayTitle(state.batchDate);
  elements.batchDayModeButton.classList.toggle("is-active", !weekly);
  elements.batchWeekModeButton.classList.toggle("is-active", weekly);
  elements.batchDateField.hidden = weekly;
  elements.batchWeekField.hidden = !weekly;
  elements.batchRepeatField.hidden = !weekly;
  elements.batchWeek.classList.toggle("is-active", weekly);
  elements.batchDayModeButton.classList.toggle("is-active", !weekly);
  elements.batchDate.value = state.batchDate;
  elements.batchWeek.value = startOfWeek(state.batchWeek);
  const repeatMode = elements.batchRepeatMode.value;
  elements.batchWeeksField.hidden = !weekly || repeatMode === "once";
  elements.batchEndDateField.hidden = !weekly || repeatMode === "once";
  elements.batchScheduleHint.textContent =
    "点选时间格的对角两个格子，可选择一个连续时间段；每周模式会同时选择中间的星期列。";

  const grid = document.createDocumentFragment();
  const dates = weekly
    ? Array.from({ length: 7 }, (_, index) => addDays(state.batchWeek, index))
    : [state.batchDate];
  const header = document.createElement("div");
  header.className = `batch-grid-header ${weekly ? "is-week" : ""}`;
  const spacer = document.createElement("span");
  header.append(spacer);
  for (const date of dates) {
    const label = document.createElement("strong");
    const weekday = ["一", "二", "三", "四", "五", "六", "日"][mondayBasedWeekday(date)];
    label.textContent = weekly ? `周${weekday} ${date.slice(5)}` : formatShortDate(date);
    header.append(label);
  }
  grid.append(header);
  for (let slot = 0; slot < 48; slot += 1) {
    const row = document.createElement("div");
    row.className = `batch-grid-row ${weekly ? "is-week" : ""}`;
    const time = document.createElement("span");
    time.className = "batch-slot-label";
    time.textContent = slotTimeLabel(slot);
    row.append(time);
    for (const [dayIndex, date] of dates.entries()) {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "batch-slot-cell";
      const existing = occurrencesOnDate(scopedEvents(), date).find(
        (item) =>
          timeToMinutes(item.series.startTime) <= slot * 30 &&
          timeToMinutes(item.series.endTime) > slot * 30,
      );
      if (state.batchAnchor) {
        const day = weekly ? dayIndex : 0;
        const startDay = state.batchAnchor.day;
        const endDay = day;
        const startSlot = Math.min(state.batchAnchor.slot, slot);
        const endSlot = Math.max(state.batchAnchor.slot, slot);
        cell.classList.toggle(
          "is-selected",
          day >= Math.min(startDay, endDay) &&
            day <= Math.max(startDay, endDay) &&
            slot >= startSlot &&
            slot <= endSlot,
        );
      }
      if (existing) {
        cell.classList.add("is-occupied");
        cell.title = `${existing.series.title} ${existing.series.startTime}–${existing.series.endTime}`;
      }
      cell.addEventListener("click", () => {
        if (existing) {
          elements.batchScheduleDialog.close();
          openEditDialog(
            existing.originalSeries,
            existing.originalDate,
            { preferFuture: false },
          );
          return;
        }
        if (!state.batchAnchor) {
          state.batchAnchor = { day: weekly ? dayIndex : 0, slot };
          renderBatchSchedule();
          return;
        }
        const first = state.batchAnchor;
        const startDay = Math.min(first.day, weekly ? dayIndex : 0);
        const endDay = Math.max(first.day, weekly ? dayIndex : 0);
        const startSlot = Math.min(first.slot, slot);
        const endSlot = Math.max(first.slot, slot) + 1;
        state.batchAnchor = null;
        elements.batchScheduleDialog.close();
        const selectedDate = weekly
          ? addDays(state.batchWeek, startDay)
          : state.batchDate;
        openAddDialog(selectedDate, state.projectFilterId);
        setActivityKind("schedule");
        elements.startTime.value = slotTimeLabel(startSlot);
        elements.endTime.value =
          endSlot === 48 ? "23:59" : slotTimeLabel(endSlot);
        if (weekly) {
          elements.scheduleRepeatType.value = "weekly";
          for (const input of elements.weeklyDayInputs) {
            const day = Number(input.value);
            input.checked = day >= startDay && day <= endDay;
          }
          elements.repeatEveryWeeks.value =
            elements.batchRepeatMode.value === "weeks"
              ? elements.batchEveryWeeks.value
              : "1";
          elements.repeatEndDate.value =
            elements.batchRepeatMode.value === "once"
              ? addDays(state.batchWeek, 6)
              : elements.batchRepeatEndDate.value;
        } else {
          elements.scheduleRepeatType.value = "days";
          elements.repeatCount.value = "1";
          setRepeatMode("limited");
        }
        updateScheduleRepeatUi();
      });
      row.append(cell);
    }
    grid.append(row);
  }
  elements.batchScheduleGrid.replaceChildren(grid);
}

function fillSlotSelect(select, { includeEnd = false } = {}) {
  const options = [];
  for (let slot = 0; slot <= (includeEnd ? 48 : 47); slot += 1) {
    const option = document.createElement("option");
    option.value = String(slot);
    option.textContent = slot === 48 ? "24:00" : slotTimeLabel(slot);
    options.push(option);
  }
  select.replaceChildren(...options);
}

function configureBatchRepeatOptions(weekly) {
  const choices = weekly
    ? [["once", "只安排本周"], ["weekly", "每周重复"], ["weeks", "每隔 N 周"]]
    : [["once", "只安排当天"], ["daily", "每天重复"], ["days", "每隔 N 天"]];
  const current =
    choices.some(([value]) => value === elements.batchRepeatMode.value)
      ? elements.batchRepeatMode.value
      : "once";
  elements.batchRepeatMode.replaceChildren(
    ...choices.map(([value, label]) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      return option;
    }),
  );
  elements.batchRepeatMode.value = current;
}

function batchDates() {
  return state.batchMode === "week"
    ? Array.from({ length: 7 }, (_, index) => addDays(state.batchWeek, index))
    : [state.batchDate];
}

function batchPendingAt(dayIndex, slot) {
  const date = batchDates()[dayIndex];
  for (const [index, item] of state.batchPending.entries()) {
    const candidate = item.candidate;
    const context = item.context;
    const dateMatches = context.weeklyDays.length > 0
      ? startOfWeek(date) === startOfWeek(context.selectedDate) &&
        context.weeklyDays.includes(mondayBasedWeekday(date))
      : date === context.selectedDate;
    if (
      dateMatches &&
      timeToMinutes(candidate.startTime) <= slot * 30 &&
      timeToMinutes(candidate.endTime) > slot * 30
    ) {
      return { item, index };
    }
  }
  return null;
}

function batchCellOccupied(dayIndex, slot) {
  const date = batchDates()[dayIndex];
  return Boolean(batchPendingAt(dayIndex, slot)) || occurrencesOnDate(scopedEvents(), date).some(
    (item) =>
      timeToMinutes(item.series.startTime) <= slot * 30 &&
      timeToMinutes(item.series.endTime) > slot * 30,
  );
}

function batchSelectionHasConflict(selection) {
  if (!selection) return false;
  for (let day = selection.startDay; day <= selection.endDay; day += 1) {
    for (let slot = selection.startSlot; slot < selection.endSlot; slot += 1) {
      if (batchCellOccupied(day, slot)) return true;
    }
  }
  return false;
}

function selectionInCell(selection, day, slot) {
  return Boolean(
    selection &&
      day >= selection.startDay &&
      day <= selection.endDay &&
      slot >= selection.startSlot &&
      slot < selection.endSlot,
  );
}

function batchSelectionLabel() {
  const selection = state.batchSelection;
  if (!selection) return "";
  const time = `${slotTimeLabel(selection.startSlot)}–${slotTimeLabel(selection.endSlot)}`;
  if (state.batchMode !== "week") {
    return `${formatDayTitle(state.batchDate)} · ${time}`;
  }
  const weekdays = ["一", "二", "三", "四", "五", "六", "日"];
  const days =
    selection.startDay === selection.endDay
      ? `周${weekdays[selection.startDay]}`
      : `周一至周${weekdays[selection.endDay]}`;
  return `${days} · ${time}`;
}

function setBatchSelection(selection, message = null) {
  if (selection && batchSelectionHasConflict(selection)) {
    showToast(message || "选中区域占用了已有活动，请缩小范围");
    return false;
  }
  state.batchSelection = selection;
  renderBatchSchedule();
  return true;
}

function renderBatchSchedule() {
  const weekly = state.batchMode === "week";
  configureBatchRepeatOptions(weekly);
  elements.batchModeKicker.textContent = weekly ? "每周批量安排" : "每天时间格";
  elements.batchScheduleTitle.textContent = weekly
    ? `星期 ${formatShortDate(state.batchWeek)} 所在周`
    : formatDayTitle(state.batchDate);
  elements.batchDayModeButton.classList.toggle("is-active", !weekly);
  elements.batchWeekModeButton.classList.toggle("is-active", weekly);
  elements.batchDateField.hidden = weekly;
  elements.batchWeekField.hidden = !weekly;
  elements.batchRepeatField.hidden = false;
  const repeatMode = elements.batchRepeatMode.value;
  elements.batchWeeksField.hidden = repeatMode === "once";
  elements.batchWeeksField.querySelector("span:first-child").textContent =
    weekly ? "间隔周数" : "间隔天数";
  elements.batchEveryWeeks.max = weekly ? "4" : "14";
  elements.batchEndDateField.hidden = repeatMode === "once";
  elements.batchSelectionBar.hidden =
    !state.batchSelection && state.batchPending.length === 0;
  if (state.batchPanelPosition && !elements.batchSelectionBar.hidden) {
    elements.batchSelectionBar.style.left = `${state.batchPanelPosition.left}px`;
    elements.batchSelectionBar.style.top = `${state.batchPanelPosition.top}px`;
    elements.batchSelectionBar.style.right = "auto";
    elements.batchSelectionBar.style.bottom = "auto";
  }
  elements.batchSelectionSummary.textContent = state.batchSelection
    ? batchSelectionLabel()
    : "";
  elements.batchPendingSummary.textContent =
    state.batchPending.length > 0
      ? `已暂存 ${state.batchPending.length} 项，尚未加入正式活动`
      : "请确认当前矩形";
  const pendingList = document.createDocumentFragment();
  for (const [index, item] of state.batchPending.entries()) {
    const row = document.createElement("div");
    row.className = "batch-pending-row";
    const label = document.createElement("span");
    label.textContent =
      `${item.candidate.title} · ${formatShortDate(item.context.selectedDate)} ` +
      `${item.candidate.startTime}–${item.candidate.endTime}`;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "text-button danger-text";
    remove.textContent = "移除";
    remove.addEventListener("click", () => {
      state.batchPending.splice(index, 1);
      renderBatchSchedule();
    });
    row.append(label, remove);
    pendingList.append(row);
  }
  elements.batchPendingList.replaceChildren(pendingList);
  elements.batchSelectionResetButton.hidden = !state.batchSelection;
  elements.batchSelectionConfirmButton.hidden = !state.batchSelection;
  elements.batchCommitButton.hidden = state.batchPending.length === 0;
  elements.batchCommitButton.textContent =
    `确认加入正式活动（${state.batchPending.length}）`;
  if (elements.batchFloatingRepeat.childElementCount === 0) {
    elements.batchFloatingRepeat.append(
      elements.batchRepeatField,
      elements.batchWeeksField,
      elements.batchEndDateField,
    );
  }
  elements.batchScheduleHint.textContent = state.batchSelection
    ? "连续矩形已确定。可重新选择，或确认并填写活动。"
    : state.batchAnchor
      ? "请选择结束位置，形成连续矩形。"
      : "第一步点选起点；第二步点选结束位置；调整满意后再填写活动。";

  elements.batchViewStart.value = String(state.batchViewStart);
  elements.batchViewEnd.value = String(state.batchViewEnd);
  const dates = batchDates();
  const grid = document.createDocumentFragment();
  const header = document.createElement("div");
  header.className = `batch-grid-header ${weekly ? "is-week" : ""}`;
  const spacer = document.createElement("span");
  spacer.textContent = "时间";
  header.append(spacer);
  for (const date of dates) {
    const label = document.createElement("strong");
    const weekday = ["一", "二", "三", "四", "五", "六", "日"][mondayBasedWeekday(date)];
    label.textContent = weekly ? `周${weekday} ${date.slice(5)}` : formatShortDate(date);
    header.append(label);
  }
  grid.append(header);
  for (let slot = state.batchViewStart; slot < state.batchViewEnd; slot += 1) {
    const row = document.createElement("div");
    row.className = `batch-grid-row ${weekly ? "is-week" : ""}`;
    const time = document.createElement("span");
    time.className = "batch-slot-label";
    time.textContent = slotTimeLabel(slot);
    row.append(time);
    for (const [dayIndex, date] of dates.entries()) {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "batch-slot-cell";
      cell.dataset.day = String(dayIndex);
      cell.dataset.slot = String(slot);
      const pendingEntry = batchPendingAt(dayIndex, slot);
      const realExisting = occurrencesOnDate(scopedEvents(), date).find(
        (item) =>
          timeToMinutes(item.series.startTime) <= slot * 30 &&
          timeToMinutes(item.series.endTime) > slot * 30,
      );
      const occupied = Boolean(pendingEntry || realExisting);
      cell.classList.toggle("is-occupied", occupied);
      cell.classList.toggle("is-pending", Boolean(pendingEntry));
      cell.classList.toggle(
        "is-anchor",
        state.batchAnchor?.day === dayIndex && state.batchAnchor?.slot === slot,
      );
      cell.classList.toggle(
        "is-selected",
        selectionInCell(state.batchSelection, dayIndex, slot),
      );
      const selection = state.batchSelection;
      cell.classList.toggle(
        "is-selection-edge",
        Boolean(
          selection &&
            selectionInCell(selection, dayIndex, slot) &&
            (dayIndex === selection.startDay ||
              dayIndex === selection.endDay ||
              slot === selection.startSlot ||
              slot === selection.endSlot - 1),
        ),
      );
      if (pendingEntry) {
        cell.textContent = pendingEntry.item.candidate.title;
        cell.title = `暂存：${cell.textContent} ${pendingEntry.item.candidate.startTime}–${pendingEntry.item.candidate.endTime}`;
      } else if (realExisting) {
        cell.textContent = realExisting.series.title;
        cell.title = `${cell.textContent} ${realExisting.series.startTime}–${realExisting.series.endTime}`;
      }
      cell.addEventListener("click", () => {
        if (occupied) {
          if (pendingEntry) {
            showToast("这是尚未加入的暂存活动，可在悬浮面板中移除");
          } else if (!state.batchSelection) {
            elements.batchScheduleDialog.close();
            openEditDialog(realExisting.originalSeries, realExisting.originalDate, {
              preferFuture: false,
            });
          } else {
            showToast("调整阶段不能选择已有活动格");
          }
          return;
        }
        if (state.batchSelection) {
          showToast("请选择“重新选择”或“确认并填写活动”");
          return;
        }
        if (!state.batchAnchor) {
          state.batchAnchor = { day: dayIndex, slot };
          renderBatchSchedule();
          return;
        }
        const anchor = state.batchAnchor;
        const selection = {
          startDay: Math.min(anchor.day, dayIndex),
          endDay: Math.max(anchor.day, dayIndex),
          startSlot: Math.min(anchor.slot, slot),
          endSlot: Math.max(anchor.slot, slot) + 1,
        };
        if (!batchSelectionHasConflict(selection)) {
          state.batchAnchor = null;
          state.batchSelection = selection;
        } else {
          showToast("两点之间包含已有活动，请重新选择");
        }
        renderBatchSchedule();
      });
      row.append(cell);
    }
    grid.append(row);
  }
  elements.batchScheduleGrid.replaceChildren(grid);
}

function confirmBatchSelection() {
  const selection = state.batchSelection;
  if (!selection || batchSelectionHasConflict(selection)) return;
  const dates = batchDates();
  const selectedDate = dates[selection.startDay];
  elements.batchScheduleDialog.close();
  openAddDialog(selectedDate, state.projectFilterId);
  state.batchFormContext = true;
  state.batchPendingContext = {
    selectedDate,
    weeklyDays:
      state.batchMode === "week"
        ? Array.from(
            { length: selection.endDay - selection.startDay + 1 },
            (_, index) => selection.startDay + index,
          )
        : [],
    weekEndDate:
      state.batchMode === "week"
        ? addDays(state.batchWeek, 6)
        : null,
  };
  setActivityKind("schedule");
  elements.startTime.value = slotTimeLabel(selection.startSlot);
  elements.endTime.value = slotTimeLabel(selection.endSlot);
  elements.activityKindField.hidden = true;
  elements.scheduleRepeatType.value = "days";
  elements.repeatCount.value = "1";
  setRepeatMode("limited");
  elements.batchFormRepeatNote.hidden = false;
  elements.batchFormRepeatNote.textContent =
    "先暂存这个时间段；完成当天或本周安排后，再在悬浮面板统一设置重复并确认加入正式活动。";
  updateActivityFormUi();
}

function applyBatchRepeatToCandidate(item, repeatMode) {
  const candidate = { ...item.candidate };
  const weekly = item.context.weeklyDays.length > 0;
  if (weekly) {
    candidate.repeatMode = "weekly";
    candidate.repeatEvery = 1;
    candidate.repeatCount = null;
    candidate.weeklyDays = [...item.context.weeklyDays];
    candidate.repeatEveryWeeks =
      repeatMode === "weeks" ? Number(elements.batchEveryWeeks.value) : 1;
    candidate.repeatEndDate =
      repeatMode === "once"
        ? item.context.weekEndDate
        : elements.batchRepeatEndDate.value;
  } else if (repeatMode === "once") {
    candidate.repeatMode = "days";
    candidate.repeatEvery = 1;
    candidate.repeatCount = 1;
    candidate.weeklyDays = [];
    candidate.repeatEndDate = null;
  } else {
    candidate.repeatMode = "days";
    candidate.repeatEvery =
      repeatMode === "daily" ? 1 : Number(elements.batchEveryWeeks.value);
    candidate.repeatCount = null;
    candidate.weeklyDays = [];
    candidate.repeatEndDate = elements.batchRepeatEndDate.value;
  }
  return candidate;
}

function commitBatchPending() {
  if (state.batchPending.length === 0) return;
  const repeatMode = elements.batchRepeatMode.value;
  const additions = state.batchPending.map((item) =>
    applyBatchRepeatToCandidate(item, repeatMode),
  );
  for (const candidate of additions) {
    if (!candidate.repeatEndDate && candidate.repeatMode === "weekly") {
      showToast("请选择每周重复的结束日期");
      return;
    }
    if (
      (repeatMode === "daily" || repeatMode === "days" || repeatMode === "weekly" || repeatMode === "weeks") &&
      !elements.batchRepeatEndDate.value
    ) {
      showToast("请选择重复结束日期");
      return;
    }
  }
  snapshotBefore("批量加入定期活动前");
  state.events = [...state.events, ...additions];
  state.batchPending = [];
  state.batchSelection = null;
  state.batchAnchor = null;
  state.batchSchedule = false;
  state.batchFormContext = false;
  persistEvents();
  elements.batchScheduleDialog.close();
  render();
  showToast(`已加入 ${additions.length} 项定期活动`);
}

function openEditDialog(series, occurrenceDate, { preferFuture = false } = {}) {
  const window = getScheduleWindow(`${series.year}-01-01`);
  const remaining = remainingRepeatCount(series, occurrenceDate);
  const initialScope = preferFuture ? "future" : "single";
  if (getOccurrenceIndex(series, occurrenceDate) === null) {
    showToast("这条活动已无法编辑");
    return;
  }

  state.editing = {
    kind: "schedule",
    seriesId: series.id,
    occurrenceDate,
    scope: initialScope,
    archived: Boolean(series.archivedAt),
  };
  state.draftTouched = false;
  elements.eventDraftStatus.hidden = true;
  elements.discardDraftButton.hidden = true;

  const occurrence = occurrencesBetween(
    [series],
    window.startDate,
    window.endDate,
  ).find((item) => item.originalDate === occurrenceDate);
  const displaySeries = occurrence?.series ?? series;

  elements.eventForm.reset();
  elements.eventDialogKicker.textContent = "编辑活动";
  elements.eventDialogTitle.textContent = "编辑活动";
  state.activityKind = "schedule";
  setActivityKind("schedule");
  elements.eventName.value = displaySeries.title;
  populateFormCategories(
    displaySeries.categoryId,
    displaySeries.projectId,
    displaySeries.projectPhaseId,
  );
  elements.eventDate.min = todayISO();
  elements.eventDate.max = window.endDate;
  elements.eventDate.value = displaySeries.date;
  elements.startTime.value = displaySeries.startTime;
  elements.endTime.value = displaySeries.endTime;
  elements.repeatEvery.value = String(series.repeatEvery);
  elements.scheduleRepeatType.value =
    series.repeatMode === "weekly" ? "weekly" : "days";
  for (const input of elements.weeklyDayInputs) {
    input.checked = series.weeklyDays?.includes(Number(input.value));
  }
  elements.repeatEveryWeeks.value = String(series.repeatEveryWeeks ?? 1);
  elements.repeatEndDate.value =
    series.repeatEndDate ?? series.date;
  setReminderMode(displaySeries.reminderMode);
  elements.reminderMinutesBefore.value = String(
    displaySeries.reminderMinutesBefore ?? 5,
  );

  if (remaining === null) {
    elements.repeatCount.value = "1";
    setRepeatMode("infinite");
  } else {
    elements.repeatCount.value = String(Math.max(1, remaining));
    setRepeatMode("limited");
  }

  elements.eventNotes.value = displaySeries.notes ?? "";
  setEditScope(initialScope);
  updateReminderUi();
  updateActivityFormUi();
  elements.formError.hidden = true;
  elements.eventDialog.showModal();
  requestAnimationFrame(() => elements.eventName.focus());
}

function openTodoEditDialog(activity) {
  state.editing = {
    kind: "todo",
    activityId: activity.id,
    archived: Boolean(activity.archivedAt),
  };
  state.draftTouched = false;
  elements.eventDraftStatus.hidden = true;
  elements.discardDraftButton.hidden = true;
  elements.eventForm.reset();
  elements.eventDialogKicker.textContent = "编辑待办";
  elements.eventDialogTitle.textContent = "编辑待办";
  state.editing = {
    kind: "todo",
    activityId: activity.id,
    archived: Boolean(activity.archivedAt),
  };
  state.draftTouched = false;
  elements.eventDraftStatus.hidden = true;
  elements.discardDraftButton.hidden = true;
  setActivityKind("todo");
  elements.eventName.value = activity.title;
  populateFormCategories(
    activity.categoryId,
    activity.projectId,
    activity.projectPhaseId,
  );
  elements.todoDeadlineDate.min = todayISO();
  elements.todoDeadlineDate.max = getScheduleWindow().endDate;
  elements.todoDeadlineDate.value = activity.deadlineDate;
  elements.todoDeadlineTime.value = activity.deadlineTime;
  elements.todoReminderDaysBefore.value = String(
    activity.reminderDaysBefore,
  );
  setTodoReminderMode(activity.reminderMode);
  elements.eventNotes.value = activity.notes;
  elements.formError.hidden = true;
  updateActivityFormUi();
  elements.eventDialog.showModal();
}

function openCheckinEditDialog(activity) {
  state.editing = {
    kind: "checkin",
    activityId: activity.id,
    archived: Boolean(activity.archivedAt),
  };
  elements.eventForm.reset();
  elements.eventDialogKicker.textContent = "编辑打卡";
  elements.eventDialogTitle.textContent = "编辑打卡";
  setActivityKind("checkin");
  populateFormCategories(
    activity.categoryId,
    activity.projectId,
    activity.projectPhaseId,
  );
  elements.eventName.value = activity.title;
  elements.eventNotes.value = activity.notes;
  elements.checkinReminderTime.value =
    activity.reminderTime ?? DEFAULT_CHECKIN_REMINDER_TIME;
  setCheckinReminderMode(activity.reminderMode ?? "none");
  elements.formError.hidden = true;
  updateActivityFormUi();
  elements.eventDialog.showModal();
}

function setEditScope(scope) {
  if (state.editing) {
    state.editing.scope = scope;
  }
  for (const input of elements.editScopeInputs) {
    input.checked = input.value === scope;
  }
  updateEditScopeUi();
}

function currentEditScope() {
  return (
    [...elements.editScopeInputs].find((input) => input.checked)?.value ??
    "single"
  );
}

function updateEditScopeUi() {
  if (!state.editing) {
    return;
  }

  const single = currentEditScope() === "single";
  const future = currentEditScope() === "future";
  state.editing.scope = currentEditScope();
  for (const field of [
    elements.scheduleRepeatTypeField,
    elements.repeatModeField,
    elements.repeatEveryField,
    elements.repeatCountField,
    elements.weeklyRepeatField,
    elements.repeatEveryWeeksField,
    elements.repeatEndDateField,
  ]) {
    field.hidden = single;
  }
  if (!single) {
    updateRepeatModeUI();
  }
  elements.eventDate.min = single
    ? todayISO()
    : future
      ? state.editing.occurrenceDate
      : `${state.editing.year ?? Number(todayISO().slice(0, 4))}-01-01`;
  elements.activityCategory.disabled = single;
  elements.activityProject.disabled = single;
  elements.activityProjectPhase.disabled = single;
  elements.editScopeNote.textContent = single
    ? "只修改所选这一次；原日期会被跳过，其他安排保持不变。"
    : future
      ? "保存后修改本次及以后，之前的安排保持不变；保存前会先显示受影响的发生记录。"
      : "重新计算整个系列，包括历史发生；已保存的每日回顾快照不会被改写。保存前会先显示预览。";
}

function setRepeatMode(mode) {
  for (const input of elements.repeatModeInputs) {
    input.checked = input.value === mode;
  }
  updateRepeatModeUI();
}

function currentRepeatMode() {
  return (
    [...elements.repeatModeInputs].find((input) => input.checked)?.value ??
    "limited"
  );
}

function currentScheduleRepeatType() {
  return elements.scheduleRepeatType.value === "weekly" ? "weekly" : "days";
}

function updateScheduleRepeatUi() {
  if (state.batchFormContext) {
    for (const field of [
      elements.scheduleRepeatTypeField,
      elements.repeatModeField,
      elements.repeatEveryField,
      elements.repeatCountField,
      elements.weeklyRepeatField,
      elements.repeatEveryWeeksField,
      elements.repeatEndDateField,
    ]) {
      field.hidden = true;
    }
    elements.batchFormRepeatNote.hidden = false;
    return;
  }
  const weekly = currentScheduleRepeatType() === "weekly";
  for (const field of [
    elements.repeatModeField,
    elements.repeatEveryField,
    elements.repeatCountField,
  ]) {
    field.hidden = weekly;
  }
  for (const field of [
    elements.weeklyRepeatField,
    elements.repeatEveryWeeksField,
    elements.repeatEndDateField,
  ]) {
    field.hidden = !weekly;
  }
  elements.repeatEndDate.min = elements.eventDate.value;
  elements.repeatEndDate.max = elements.eventDate.max;
}

function updateRepeatModeUI() {
  const isInfinite = currentRepeatMode() === "infinite";
  elements.repeatCountField.hidden = isInfinite;
  elements.repeatCount.disabled = isInfinite;
  elements.repeatEvery.closest(".field").classList.toggle("field-full", isInfinite);
}

function readFormInput() {
  return {
    title: elements.eventName.value,
    date: elements.eventDate.value,
    startTime: elements.startTime.value,
    endTime: elements.endTime.value,
    repeatEvery: Number(elements.repeatEvery.value),
    repeatCount:
      currentRepeatMode() === "infinite"
        ? null
        : Number(elements.repeatCount.value),
    repeatMode: currentScheduleRepeatType(),
    weeklyDays: [...elements.weeklyDayInputs]
      .filter((input) => input.checked)
      .map((input) => Number(input.value)),
    repeatEveryWeeks: Number(elements.repeatEveryWeeks.value || 1),
    repeatEndDate: elements.repeatEndDate.value || null,
    reminderMode: nativeApp ? currentReminderMode() : "none",
    reminderMinutesBefore:
      elements.reminderMinutesBefore.value === ""
        ? null
        : Number(elements.reminderMinutesBefore.value),
    notes: elements.eventNotes.value.trim(),
    categoryId: elements.activityCategory.value || null,
    projectId: elements.activityProject.value || null,
    projectPhaseId:
      elements.activityProjectPhase.value || null,
  };
}

async function handleReminderToggle() {
  updateReminderUi();
  if (!nativeApp || currentReminderMode() === "none") {
    return;
  }

  try {
    const permission = await requestNotificationPermission();
    if (!permission.granted) {
      showToast("通知权限未开启，提醒可能无法送达");
    }
    if (currentReminderMode() === "alarm") {
      const currentExact = await getExactAlarmPermissionState();
      const exact = currentExact.granted
        ? currentExact
        : await requestExactAlarmPermission();
      if (!exact.granted) {
        showToast("精确闹钟权限未开启，保存后将按普通通知降级");
      }
    }
    await refreshNativeNotifications();
  } catch (error) {
    console.error("请求通知权限失败", error);
    showToast("无法请求通知权限，请检查系统设置");
  }
}

function handleFormSubmit(event) {
  event.preventDefault();
  const kind = state.editing?.kind ?? currentActivityKind();
  if (kind === "todo") {
    handleTodoSubmit();
    return;
  }
  if (kind === "checkin") {
    handleCheckinSubmit();
    return;
  }
  handleScheduleSubmit();
}

function handleScheduleSubmit() {
  const editingSeries = state.editing
    ? state.events.find((event) => event.id === state.editing.seriesId)
    : null;
  const window = getScheduleWindow(
    `${editingSeries?.year ?? Number(todayISO().slice(0, 4))}-01-01`,
  );
  const input = readFormInput();
  if (!state.editing && !input.projectId) {
    input.projectId = state.projectDetailOpen ? state.activeProjectId : null;
  }
  const wasEditing = Boolean(state.editing);
  const editScope = state.editing ? currentEditScope() : null;
  const singleEdit = editScope === "single";
  const minimumDate = singleEdit
    ? todayISO()
    : editScope === "future"
      ? state.editing.occurrenceDate
      : editScope === "series"
        ? `${editingSeries?.year ?? Number(todayISO().slice(0, 4))}-01-01`
        : todayISO();
  const error = validateActivityInput(input, {
    ...window,
    minimumDate,
  });

  if (error) {
    elements.formError.textContent = error;
    elements.formError.hidden = false;
    return;
  }

  const eventStartMinutes = timeToMinutes(input.startTime);
  const candidate = seriesFromInput(
    singleEdit
      ? { ...input, repeatEvery: 1, repeatCount: 1 }
      : input,
    {
    id: editingSeries?.id,
    createdAt: editingSeries?.createdAt,
    },
  );

  if (!candidate) {
    elements.formError.textContent = "活动内容不完整，请重新检查";
    elements.formError.hidden = false;
    return;
  }

  if (state.editing) {
    try {
      const preview = previewScheduleEdit(
        state.events,
        state.editing.seriesId,
        state.editing.occurrenceDate,
        input,
        editScope,
      );
      if (preview.conflict) {
        throw new Error(
          `修改后与「${preview.conflict.secondSeries.title}」时间重叠，请调整日期、时间或重复规则`,
        );
      }
      const changedText =
        preview.changed.length === 0
          ? "本次修改不会改变可见的发生记录。"
          : `将影响 ${preview.changed.length} 次发生记录：` +
            preview.changed
              .slice(0, 5)
              .map(
                (item) =>
                  `${formatShortDate(item.date)} ${item.action === "added" ? "新增" : item.action === "removed" ? "移除" : "更新"} ${item.title} ${item.startTime}–${item.endTime}`,
              )
              .join("；") +
            (preview.changed.length > 5 ? "……" : "") +
            "。";
      state.pendingSeriesEdit = {
        input,
        preview,
        eventStartMinutes,
      };
      elements.overrideDiscardMessage.textContent =
        changedText +
        (preview.invalidOverrides.length > 0
          ? `另有 ${preview.invalidOverrides.length} 次单次调整将不再匹配，确认后会移除。`
          : "") +
        (preview.invalidSkipped.length > 0
          ? `另有 ${preview.invalidSkipped.length} 条跳过记录将不再匹配，确认后会移除。`
          : "");
      elements.overrideDiscardDialog.showModal();
      return;
    } catch (saveError) {
      elements.formError.textContent = saveError.message;
      elements.formError.hidden = false;
      return;
    }
  }

  if (state.batchSchedule && !wasEditing) {
    const conflictWithPending = findScheduleConflict(
      [...state.events, ...state.batchPending.map((item) => item.candidate)],
      candidate,
      window.startDate,
      window.endDate,
    );
    if (conflictWithPending) {
      elements.formError.textContent =
        `与「${conflictWithPending.existingSeries.title}」时间重叠，请重新调整时间段`;
      elements.formError.hidden = false;
      return;
    }
    state.batchPending.push({
      candidate,
      context: state.batchPendingContext,
    });
    state.batchPendingContext = null;
    state.editing = null;
    state.batchSelection = null;
    state.batchAnchor = null;
    clearSavedActivityDraft("schedule");
    elements.eventDialog.close();
    renderBatchSchedule();
    if (!elements.batchScheduleDialog.open) {
      elements.batchScheduleDialog.showModal();
    }
    showToast("已暂存，继续选择下一个时间段");
    return;
  }

  const conflict = findScheduleConflict(
    state.batchSchedule
      ? [...state.events, ...state.batchPending.map((item) => item.candidate)]
      : state.events,
    candidate,
    window.startDate,
    window.endDate,
  );
  if (conflict) {
    elements.formError.textContent =
      `${formatShortDate(conflict.date)} ${conflict.candidateSeries.startTime}–${conflict.candidateSeries.endTime} 与「${conflict.existingSeries.title}」时间重叠，请调整时间或日期`;
    elements.formError.hidden = false;
    return;
  }
  state.events = [...state.events, candidate];
  showToast("活动已添加");

  state.selectedDate = input.date;
  state.monthCursor = startOfMonth(input.date);
  state.view = "day";
  state.autoScrollDay = true;
  state.dayScrollTarget = eventStartMinutes - 60;
  state.editing = null;
  state.restoringActivityId = null;
  if (!wasEditing) {
    clearSavedActivityDraft("schedule");
  }
  persistEvents();
  elements.eventDialog.close();
  render();
}

function handleTodoSubmit() {
  const input = {
    title: elements.eventName.value,
    deadlineDate: elements.todoDeadlineDate.value,
    deadlineTime: elements.todoDeadlineTime.value,
    reminderMode: nativeApp ? currentTodoReminderMode() : "none",
    reminderDaysBefore: Number(elements.todoReminderDaysBefore.value),
    notes: elements.eventNotes.value.trim(),
    categoryId: elements.activityCategory.value || null,
    projectId: elements.activityProject.value || null,
    projectPhaseId:
      elements.activityProjectPhase.value || null,
  };
  if (!state.editing && !input.projectId) {
    input.projectId = state.projectDetailOpen ? state.activeProjectId : null;
  }
  const error = validateTodoInput(input, {
    year: Number(todayISO().slice(0, 4)),
  });
  if (error) {
    elements.formError.textContent = error;
    elements.formError.hidden = false;
    return;
  }
  const existing =
    state.editing?.kind === "todo"
      ? state.events.find(
          (activity) => activity.id === state.editing.activityId,
        )
      : null;
  const candidate = todoFromInput(input, {
    id: existing?.id,
    createdAt: existing?.createdAt,
    categoryId: input.categoryId,
    projectId: input.projectId,
    projectPhaseId: input.projectPhaseId,
  });
  if (!candidate) {
    elements.formError.textContent = "待办内容不完整";
    elements.formError.hidden = false;
    return;
  }
  snapshotBefore(existing ? "修改待办前" : "添加待办前");
  state.events = existing
    ? state.events.map((activity) =>
        activity.id === existing.id
          ? { ...candidate, archivedAt: null, archiveReason: null, completedAt: null }
          : activity,
      )
    : [...state.events, candidate];
  finishActivitySave(
    candidate.deadlineDate,
    timeToMinutes(candidate.deadlineTime) - 60,
    existing ? "待办已更新" : "待办已添加",
    existing ? null : "todo",
  );
}

function handleCheckinSubmit() {
  const input = {
    title: elements.eventName.value,
    reminderMode: nativeApp ? currentCheckinReminderMode() : "none",
    reminderTime:
      elements.checkinReminderTime.value ||
      DEFAULT_CHECKIN_REMINDER_TIME,
  };
  if (!state.editing && !input.projectId) {
    input.projectId = state.projectDetailOpen ? state.activeProjectId : null;
  }
  const error = validateCheckinInput(input);
  if (error) {
    elements.formError.textContent = error;
    elements.formError.hidden = false;
    return;
  }
  const existing =
    state.editing?.kind === "checkin"
      ? state.events.find(
          (activity) => activity.id === state.editing.activityId,
        )
      : null;
  const currentYear =
    existing?.year ?? Number(todayISO().slice(0, 4));
  const candidate = checkinFromInput(
    {
      title: input.title,
      notes: elements.eventNotes.value.trim(),
      checkInDates:
        existing?.year === currentYear ? existing.checkInDates : [],
      pauses: existing?.year === currentYear ? existing.pauses : [],
      reminderMode: input.reminderMode,
      reminderTime: input.reminderTime,
    },
    {
      year: currentYear,
      id: existing?.id,
      createdAt: existing?.createdAt,
      categoryId: elements.activityCategory.value || null,
      projectId: elements.activityProject.value || null,
      projectPhaseId:
        elements.activityProjectPhase.value || null,
    },
  );
  if (!candidate) {
    elements.formError.textContent = "打卡内容不完整";
    elements.formError.hidden = false;
    return;
  }
  snapshotBefore(existing ? "修改打卡前" : "添加打卡前");
  state.events = existing
    ? state.events.map((activity) =>
        activity.id === existing.id
          ? { ...candidate, archivedAt: null, archiveReason: null, completedAt: null }
          : activity,
      )
    : [...state.events, candidate];
  finishActivitySave(
    todayISO(),
    undefined,
    existing ? "打卡已更新" : "打卡已添加",
    existing ? null : "checkin",
  );
}

function finishActivitySave(
  date,
  scrollMinutes,
  message,
  newActivityKind = null,
) {
  const restored = Boolean(state.restoringActivityId);
  if (state.batchSchedule) {
    state.editing = null;
    state.restoringActivityId = null;
    state.batchSelection = null;
    state.batchAnchor = null;
    if (newActivityKind) clearSavedActivityDraft(newActivityKind);
    persistEvents();
    elements.eventDialog.close();
    renderBatchSchedule();
    if (!elements.batchScheduleDialog.open) {
      elements.batchScheduleDialog.showModal();
    }
    showToast(message);
    return;
  }
  state.selectedDate = date;
  state.monthCursor = startOfMonth(date);
  state.view = "day";
  state.autoScrollDay = true;
  state.dayScrollTarget =
    Number.isFinite(scrollMinutes) ? scrollMinutes : null;
  state.editing = null;
  state.restoringActivityId = null;
  if (restored) {
    state.archiveMode = false;
  }
  if (newActivityKind) {
    clearSavedActivityDraft(newActivityKind);
  }
  persistEvents();
  elements.eventDialog.close();
  render();
  showToast(message);
}

function confirmOverrideDiscard() {
  const pending = state.pendingSeriesEdit;
  if (!pending || !state.editing) {
    elements.overrideDiscardDialog.close();
    return;
  }
  snapshotBefore("修改活动前");
  state.events = pending.preview.nextEvents;
  elements.overrideDiscardDialog.close();
  state.pendingSeriesEdit = null;
  finishActivitySave(
    pending.input.date,
    pending.eventStartMinutes - 60,
    "活动已更新",
  );
}

function showConfirmationAfterEdit(dialog) {
  const show = () => {
    window.setTimeout(() => {
      if (!dialog.open) {
        dialog.showModal();
      }
    }, 40);
  };
  if (elements.eventDialog.open) {
    elements.eventDialog.addEventListener("close", show, { once: true });
    elements.eventDialog.close();
  } else {
    show();
  }
}

function openDeleteConfirmation() {
  if (!state.editing) {
    return;
  }
  const activityId =
    state.editing.kind === "schedule"
      ? state.editing.seriesId
      : state.editing.activityId;
  const activity = state.events.find((event) => event.id === activityId);
  if (!activity) {
    showToast("找不到要删除的活动");
    return;
  }

  state.pendingDelete = {
    kind: "series",
    seriesId: activity.id,
  };
  elements.deleteDialogMessage.textContent =
    `将永久删除「${activity.title}」的整个活动及全部历史记录，且无法撤销。`;
  showConfirmationAfterEdit(elements.deleteDialog);
}

function openSeriesDeleteConfirmation(series) {
  state.pendingDelete = {
    kind: "series",
    seriesId: series.id,
  };
  elements.deleteDialogMessage.textContent =
    "将永久删除这个活动，且无法撤销。";
  elements.deleteDialog.showModal();
}

function confirmDelete() {
  if (!state.pendingDelete) {
    elements.deleteDialog.close();
    return;
  }

  try {
    snapshotBefore("删除活动前");
    state.events = state.events.filter(
      (event) => event.id !== state.pendingDelete.seriesId,
    );
    state.editing = null;
    state.pendingDelete = null;
    persistEvents();
    elements.deleteDialog.close();
    render();
    showToast("活动已删除");
  } catch (error) {
    state.pendingDelete = null;
    elements.deleteDialog.close();
    showToast(error.message);
  }
}

function openPauseConfirmation() {
  if (!state.editing) {
    return;
  }
  const activityId =
    state.editing.kind === "schedule"
      ? state.editing.seriesId
      : state.editing.activityId;
  const activity = state.events.find((event) => event.id === activityId);
  if (!activity) {
    showToast("找不到要暂停的活动");
    return;
  }

  state.pendingPause = {
    kind: activity.kind,
    seriesId: activity.id,
    occurrenceDate: state.editing.occurrenceDate,
  };
  elements.pauseDialogMessage.textContent =
    activity.kind === "checkin"
      ? `将从今天起暂停「${activity.title}」的打卡和提醒，之后可随时恢复。`
      : `将从 ${formatShortDate(state.editing.occurrenceDate)} 起暂停「${activity.title}」。` +
        "暂停期间不提醒，也不消耗有限次数；恢复后会从下一个原周期日期继续。";
  showConfirmationAfterEdit(elements.pauseDialog);
}

function confirmPause() {
  if (!state.pendingPause) {
    elements.pauseDialog.close();
    return;
  }

  try {
    snapshotBefore("暂停活动前");
    if (state.pendingPause.kind === "checkin") {
      state.events = state.events.map((event) =>
        event.id === state.pendingPause.seriesId
          ? pauseCheckin(event, todayISO())
          : event,
      );
    } else {
      state.events = pauseSeries(
        state.events,
        state.pendingPause.seriesId,
        state.pendingPause.occurrenceDate,
      );
    }
    state.pendingPause = null;
    state.editing = null;
    state.restoringActivityId = null;
    persistEvents();
    elements.pauseDialog.close();
    render();
    showToast("活动已暂停");
  } catch (error) {
    state.pendingPause = null;
    elements.pauseDialog.close();
    showToast(error.message);
  }
}

function openArchiveConfirmation() {
  if (!state.editing) {
    return;
  }
  const activityId =
    state.editing.kind === "schedule"
      ? state.editing.seriesId
      : state.editing.activityId;
  const activity = state.events.find((event) => event.id === activityId);
  if (!activity) {
    return;
  }
  state.pendingArchive = { activityId: activity.id };
  const completed =
    activity.kind === "todo" || activity.kind === "checkin";
  elements.archiveDialogTitle.textContent = completed
    ? "完成并归档？"
    : "归档整个活动？";
  elements.archiveDialogMessage.textContent = completed
    ? `「${activity.title}」将标记为已完成并移入归档，未来提醒会停止。`
    : `「${activity.title}」将立即停止后续安排和提醒，并移入归档；之后可恢复编辑。`;
  elements.confirmArchiveButton.textContent = completed
    ? "完成并归档"
    : "归档活动";
  showConfirmationAfterEdit(elements.archiveDialog);
}

function confirmArchive() {
  if (!state.pendingArchive) {
    elements.archiveDialog.close();
    return;
  }
  const activity = state.events.find(
    (event) => event.id === state.pendingArchive.activityId,
  );
  if (!activity) {
    state.pendingArchive = null;
    elements.archiveDialog.close();
    return;
  }
  snapshotBefore("完成活动前");
  state.events = archiveActivity(
    state.events,
    activity.id,
    activity.kind === "schedule" ? "已归档" : "已完成",
  );
  state.pendingArchive = null;
  state.editing = null;
  state.restoringActivityId = null;
  persistEvents();
  elements.eventDialog.close();
  elements.archiveDialog.close();
  state.archiveMode = true;
  state.archiveYear = activity.year;
  state.view = "activity";
  render();
  showToast(
    activity.kind === "schedule"
      ? "活动已归档"
      : "活动已完成并归档",
  );
}

function renderCategoryManager() {
  const fragment = document.createDocumentFragment();
  const items = state.categories;
  if (items.length === 0) {
    fragment.append(createListEmpty("还没有自定义分类"));
  }
  for (const category of items) {
    const row = document.createElement("div");
    const input = document.createElement("input");
    const remove = document.createElement("button");
    row.className = "category-row";
    input.value = category.name;
    input.maxLength = 24;
    input.setAttribute("aria-label", "分类名称");
    input.addEventListener("change", () => {
      const nextName = input.value.trim();
      if (!nextName) {
        input.value = category.name;
        return;
      }
      state.categories = renameCategory(
        state.categories,
        category.id,
        nextName,
      );
      persistEvents();
      renderCategoryManager();
      render();
    });
    remove.type = "button";
    remove.className = "activity-delete";
    remove.textContent = "删除";
    remove.addEventListener("click", () => {
      snapshotBefore("删除分类前");
      state.categories = deleteCategory(
        state.categories,
        category.id,
      );
      state.events = state.events.map((activity) =>
        activity.categoryId === category.id
          ? { ...activity, categoryId: null }
          : activity,
      );
      if (state.activityCategoryFilter === category.id) {
        state.activityCategoryFilter = "";
      }
      persistEvents();
      renderCategoryManager();
      render();
    });
    row.append(input, remove);
    fragment.append(row);
  }
  elements.categoryList.replaceChildren(fragment);
}

function selectedActivities() {
  return state.events.filter((activity) =>
    state.selectedActivityIds.has(activity.id),
  );
}

function openBulkActionsDialog() {
  const selected = selectedActivities();
  if (selected.length === 0) {
    return;
  }
  const canPause = selected.every(
    (activity) =>
      ["schedule", "checkin"].includes(activity.kind) &&
      !isActivityPaused(activity),
  );
  elements.bulkDialogSummary.textContent =
    `已选择 ${selected.length} 个活动系列。操作只影响当前选中项目，不会处理筛选结果之外的活动。`;
  elements.bulkPauseButton.disabled = !canPause;
  elements.bulkPauseButton.title = canPause
    ? ""
    : "仅当所选项目都是未暂停的定期或打卡时才可批量暂停";
  elements.bulkDialog.showModal();
}

function openBulkCategoryDialog() {
  const options = [document.createElement("option")];
  options[0].value = "";
  options[0].textContent = "未分类";
  for (const category of state.categories) {
    const option = document.createElement("option");
    option.value = category.id;
    option.textContent = category.name;
    options.push(option);
  }
  elements.bulkCategorySelect.replaceChildren(...options);
  elements.bulkDialog.close();
  elements.bulkCategoryDialog.showModal();
}

function finishBulkAction(message) {
  state.selectionMode = false;
  state.selectedActivityIds.clear();
  state.pendingBulkAction = null;
  persistEvents();
  render();
  showToast(message);
}

function confirmBulkCategory() {
  const categoryId = elements.bulkCategorySelect.value || null;
  const ids = new Set(state.selectedActivityIds);
  snapshotBefore("批量归类前");
  state.events = state.events.map((activity) =>
    ids.has(activity.id)
      ? {
          ...activity,
          categoryId,
          updatedAt: new Date().toISOString(),
        }
      : activity,
  );
  elements.bulkCategoryDialog.close();
  finishBulkAction(`已更新 ${ids.size} 个活动的分类`);
}

function requestBulkAction(action) {
  const selected = selectedActivities();
  const count = selected.length;
  if (count === 0) {
    return;
  }
  const labels = {
    pause: "批量暂停",
    archive: "批量归档",
    delete: "永久删除",
  };
  state.pendingBulkAction = action;
  elements.bulkDialog.close();
  elements.bulkConfirmTitle.textContent = `${labels[action]}？`;
  elements.bulkConfirmMessage.textContent =
    action === "delete"
      ? `将永久删除 ${count} 个活动系列及其历史，无法撤销。`
      : action === "archive"
        ? `将归档 ${count} 个活动系列。待办和打卡不会因此标记为已完成。`
        : `将从今天起暂停 ${count} 个定期或打卡项目。`;
  elements.confirmBulkActionButton.textContent =
    action === "delete" ? "确认永久删除" : "确认";
  elements.confirmBulkActionButton.classList.toggle(
    "danger-solid-button",
    action === "delete",
  );
  elements.bulkConfirmDialog.showModal();
}

function openGenericConfirmation({
  title,
  message,
  confirmText,
  danger = false,
  action,
}) {
  state.pendingGenericConfirm = action;
  elements.bulkConfirmTitle.textContent = title;
  elements.bulkConfirmMessage.textContent = message;
  elements.confirmBulkActionButton.textContent = confirmText;
  elements.confirmBulkActionButton.classList.toggle(
    "danger-solid-button",
    danger,
  );
  elements.bulkConfirmDialog.showModal();
}

function applyBulkAction() {
  const action = state.pendingBulkAction;
  const ids = new Set(state.selectedActivityIds);
  if (!action || ids.size === 0) {
    return;
  }
  snapshotBefore("批量操作前");
  const now = new Date().toISOString();
  if (action === "delete") {
    state.events = state.events.filter(
      (activity) => !ids.has(activity.id),
    );
  } else if (action === "archive") {
    state.events = state.events.map((activity) =>
      ids.has(activity.id)
        ? {
            ...activity,
            archivedAt: now,
            archiveReason: "批量归档",
            updatedAt: now,
          }
        : activity,
    );
  } else if (action === "pause") {
    state.events = state.events.map((activity) => {
      if (!ids.has(activity.id)) {
        return activity;
      }
      if (activity.kind === "checkin") {
        return pauseCheckin(activity, todayISO());
      }
      return pauseSeries(
        [activity],
        activity.id,
        todayISO(),
      )[0];
    });
  }
  elements.bulkConfirmDialog.close();
  const messages = {
    delete: "已永久删除选中活动",
    archive: "选中活动已归档",
    pause: "选中活动已暂停",
  };
  finishBulkAction(messages[action]);
}

function handleBulkConfirm() {
  if (state.pendingGenericConfirm) {
    const action = state.pendingGenericConfirm;
    state.pendingGenericConfirm = null;
    elements.bulkConfirmDialog.close();
    action();
    return;
  }
  applyBulkAction();
}

function openCheckinCalendar(
  activity,
  date = todayISO(),
  { editableDate = null } = {},
) {
  state.checkinCalendarId = activity.id;
  state.checkinEditableDate = editableDate;
  const currentMonth = startOfMonth(date);
  state.checkinMonthCursor =
    currentMonth >= `${activity.year}-01-01` &&
    currentMonth <= `${activity.year}-12-01`
      ? currentMonth
      : `${activity.year}-01-01`;
  elements.checkinCalendarTitle.textContent = activity.title;
  elements.checkinCalendarNote.textContent = editableDate
    ? "只能修改今天的打卡状态；历史日期仅供查看。"
    : "打卡月历仅供查看；如需打卡，请回到今天页。";
  elements.checkinCalendarDialog.showModal();
  renderCheckinCalendar();
}

function renderCheckinCalendar() {
  const activity = state.events.find(
    (item) => item.id === state.checkinCalendarId,
  );
  if (!activity || activity.kind !== "checkin") {
    elements.checkinCalendarDialog.close();
    return;
  }
  const monthStart = startOfMonth(state.checkinMonthCursor);
  const monthEnd = endOfMonth(monthStart);
  const firstMonth = `${activity.year}-01-01`;
  const lastMonth = `${activity.year}-12-01`;
  const gridStart = addDays(
    monthStart,
    -mondayBasedWeekday(monthStart),
  );
  const today = todayISO();
  const fragment = document.createDocumentFragment();
  elements.checkinMonthTitle.textContent = formatMonthTitle(monthStart);
  elements.previousCheckinMonth.disabled = monthStart <= firstMonth;
  elements.nextCheckinMonth.disabled = monthStart >= lastMonth;
  elements.currentCheckinMonth.disabled =
    monthStart === startOfMonth(today);

  for (let offset = 0; offset < 42; offset += 1) {
    const date = addDays(gridStart, offset);
    const button = document.createElement("button");
    const checked = activity.checkInDates.includes(date);
    const inMonth = date >= monthStart && date <= monthEnd;
    const inYear = date.startsWith(`${activity.year}-`);
    const paused = isDatePausedForCheckin(activity, date);
    button.type = "button";
    button.className = "checkin-day";
    button.textContent = String(parseISODate(date).getDate());
    button.classList.toggle("is-outside", !inMonth);
    button.classList.toggle("is-checked", checked);
    button.classList.toggle("is-today", date === today);
    button.disabled =
      !inMonth ||
      !inYear ||
      date > today ||
      paused ||
      date !== state.checkinEditableDate;
    button.setAttribute(
      "aria-label",
      `${formatDayTitle(date)}${checked ? "，已打卡" : "，未打卡"}`,
    );
    if (!button.disabled) {
      button.addEventListener("click", () => {
        try {
          state.events = state.events.map((item) =>
            item.id === activity.id
              ? toggleCheckin(item, date)
              : item,
          );
          persistEvents();
          renderCheckinCalendar();
          if (state.view === "day" || state.view === "week") {
            render();
          }
        } catch (error) {
          showToast(error.message);
        }
      });
    }
    fragment.append(button);
  }
  elements.checkinCalendarGrid.replaceChildren(fragment);
}

function migrationIsMandatory(now = new Date()) {
  return (
    nativeApp &&
    now.getMonth() === 0 &&
    state.yearMigrationCompletedFor < now.getFullYear()
  );
}

function openMigrationDialog() {
  const targetYear = migrationTargetYear();
  state.migrationSelections = new Map();
  for (const activity of migrationCandidates(state.events, targetYear)) {
    state.migrationSelections.set(activity.id, true);
  }
  elements.migrationDialogTitle.textContent = `${targetYear}年度迁移`;
  elements.confirmMigrationButton.textContent =
    `保存到 ${targetYear} 年`;
  elements.skipMigrationButton.textContent = migrationIsMandatory()
    ? "明确跳过本年迁移"
    : "稍后处理";
  elements.migrationError.hidden = true;
  renderMigrationRows();
  elements.migrationDialog.showModal();
}

function renderMigrationRows() {
  const fragment = document.createDocumentFragment();
  const targetYear = migrationTargetYear();
  const groups = migrationCategoryGroups(
    state.events,
    state.categories,
    targetYear,
  );
  if (groups.length === 0) {
    fragment.append(
      createListEmpty("没有可迁移的定期或打卡项目"),
    );
  }
  for (const group of groups) {
    const section = document.createElement("section");
    const heading = document.createElement("label");
    const groupCheckbox = document.createElement("input");
    const groupTitle = document.createElement("strong");
    const groupCount = document.createElement("small");
    const list = document.createElement("div");
    section.className = "migration-category";
    heading.className = "migration-category-heading";
    groupCheckbox.type = "checkbox";
    const selectedCount = group.activities.filter(
      (activity) =>
        state.migrationSelections.get(activity.id) !== false,
    ).length;
    groupCheckbox.checked = selectedCount === group.activities.length;
    groupCheckbox.indeterminate =
      selectedCount > 0 && selectedCount < group.activities.length;
    groupCheckbox.addEventListener("change", () => {
      for (const activity of group.activities) {
        state.migrationSelections.set(
          activity.id,
          groupCheckbox.checked,
        );
      }
      renderMigrationRows();
    });
    groupTitle.textContent = group.categoryName;
    groupCount.textContent = `${group.activities.length} 项`;
    heading.append(groupCheckbox, groupTitle, groupCount);
    list.className = "migration-list";
    for (const activity of group.activities) {
      const row = document.createElement("label");
      const checkbox = document.createElement("input");
      const copy = document.createElement("span");
      const title = document.createElement("strong");
      const detail = document.createElement("small");
      const edit = document.createElement("button");
      row.className = "migration-row";
      checkbox.type = "checkbox";
      checkbox.checked =
        state.migrationSelections.get(activity.id) !== false;
      checkbox.addEventListener("change", () => {
        state.migrationSelections.set(activity.id, checkbox.checked);
        renderMigrationRows();
      });
      title.textContent = activity.title;
      detail.textContent =
        activity.kind === "schedule"
          ? `${isActivityPaused(activity) ? "已暂停 · " : ""}` +
            `${formatRecurrenceRule(activity)} · ${activity.startTime}–${activity.endTime}`
          : `打卡项目 · 今年 ${activity.checkInDates.length} 次` +
            (isActivityPaused(activity) ? " · 已暂停" : "");
      copy.append(title, detail);
      edit.type = "button";
      edit.className = "activity-resume";
      edit.textContent = "编辑";
      edit.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        elements.migrationDialog.close();
        if (activity.kind === "schedule") {
          const next = occurrencesBetween(
            [activity],
            activity.date,
            `${activity.year}-12-31`,
          )[0];
          if (next) {
            openEditDialog(next.originalSeries, next.originalDate, {
              preferFuture: true,
            });
          }
        } else {
          openCheckinEditDialog(activity);
        }
      });
      row.append(checkbox, copy, edit);
      list.append(row);
    }
    section.append(heading, list);
    fragment.append(section);
  }
  elements.migrationList.replaceChildren(fragment);
}

function finishMigration(targetYear) {
  state.yearMigrationCompletedFor = targetYear;
  state.events = finalizePreviousYears(
    state.events,
    Math.min(targetYear, Number(todayISO().slice(0, 4))),
  );
  persistEvents();
  elements.migrationDialog.close();
  render();
  requestAnimationFrame(maybePromptReviewArchive);
}

function skipMigration() {
  const targetYear = migrationTargetYear();
  const mandatory = migrationIsMandatory();
  if (mandatory) {
    finishMigration(targetYear);
  } else {
    elements.migrationDialog.close();
  }
  showToast(
    mandatory
      ? `已跳过 ${targetYear} 年度迁移`
      : "已收起迁移提示，可稍后继续",
  );
}

function confirmMigration() {
  const targetYear = migrationTargetYear();
  const selectedIds = [...state.migrationSelections.entries()]
    .filter(([, selected]) => selected)
    .map(([id]) => id);
  const copies = buildMigrationCopies(
    state.events,
    selectedIds,
    targetYear,
  );
  if (copies.length === 0 && selectedIds.length > 0) {
    elements.migrationError.textContent = "没有可迁移的活动";
    elements.migrationError.hidden = false;
    return;
  }
  snapshotBefore("年度迁移前");
  state.events = [...state.events, ...copies];
  finishMigration(targetYear);
  showToast(`已迁移 ${copies.length} 个项目到 ${targetYear} 年`);
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    elements.toast.classList.remove("is-visible");
  }, 2200);
}

function bindEvents() {
  elements.authForm.addEventListener("submit", handleAuthSubmit);
  elements.forgotPasswordButton.addEventListener("click", openResetDialog);
  elements.cancelResetButton.addEventListener("click", () => {
    elements.resetAccountDialog.close();
  });
  elements.confirmResetButton.addEventListener(
    "click",
    confirmAccountReset,
  );

  elements.accountButton.addEventListener("click", openAccountDialog);
  elements.closeAccountDialog.addEventListener("click", () => {
    elements.accountDialog.close();
  });
  elements.changePasswordButton.addEventListener("click", () => {
    elements.passwordForm.reset();
    elements.passwordError.hidden = true;
    elements.accountDialog.close();
    elements.passwordDialog.showModal();
  });
  elements.closePasswordDialog.addEventListener("click", () => {
    elements.passwordDialog.close();
  });
  elements.cancelPasswordButton.addEventListener("click", () => {
    elements.passwordDialog.close();
  });
  elements.passwordForm.addEventListener(
    "submit",
    handlePasswordChange,
  );
  elements.logoutButton.addEventListener("click", logout);
  elements.exportDataButton.addEventListener("click", exportActivities);
  elements.importDataButton.addEventListener(
    "click",
    openImportFilePicker,
  );
  elements.recoveryButton.addEventListener("click", () => {
    renderRecoveryDialog();
    elements.recoveryDialog.showModal();
  });
  elements.closeRecoveryDialog.addEventListener("click", () => {
    elements.recoveryDialog.close();
  });
  elements.checkUpdateButton.addEventListener("click", handleUpdateCheck);
  elements.closeUpdateButton.addEventListener("click", () => {
    elements.updateDialog.close();
  });
  elements.openUpdateButton.addEventListener("click", () => {
    if (state.pendingUpdate?.apkUrl) {
      void openExternalUrl(state.pendingUpdate.apkUrl);
    }
    elements.updateDialog.close();
  });
  elements.testNotificationButton.addEventListener("click", async () => {
    try {
      await scheduleTestReminder("notification");
      showToast("测试通知将在约 5 秒后发送");
    } catch (error) {
      showToast(error.message);
    }
  });
  elements.testAlarmButton.addEventListener("click", async () => {
    try {
      const result = await scheduleTestReminder("alarm");
      showToast(
        result.exact
          ? "测试闹钟将在约 5 秒后发送"
          : result.channelFallback
            ? "闹钟通道已关闭，测试已改用普通通知发送"
            : "精确闹钟未授权，测试已降级为普通通知",
      );
    } catch (error) {
      showToast(error.message);
    }
  });
  elements.openNotificationSettingsButton.addEventListener("click", async () => {
    try {
      await openReminderChannelSettings("app");
    } catch (error) {
      showToast(error.message);
    }
  });
  elements.openAlarmChannelSettingsButton.addEventListener("click", async () => {
    try {
      await openReminderChannelSettings("alarm");
    } catch (error) {
      showToast(error.message);
    }
  });
  elements.openAlarmSettingsButton.addEventListener("click", async () => {
    await requestExactAlarmPermission();
    await refreshNativeNotifications();
    if (!elements.accountDialog.open) {
      elements.accountDialog.showModal();
    }
  });
  elements.importFileInput.addEventListener(
    "change",
    handleImportFile,
  );
  elements.cancelImportButton.addEventListener("click", () => {
    state.pendingImportEvents = null;
    elements.importDialog.close();
  });
  elements.confirmImportButton.addEventListener(
    "click",
    confirmImport,
  );
  elements.webExportButton.addEventListener(
    "click",
    exportActivities,
  );

  elements.dayNavButton.addEventListener("click", () =>
    requestReviewLeave(() => setView("day")),
  );
  elements.weekNavButton.addEventListener("click", () =>
    requestReviewLeave(() => setView("week")),
  );
  elements.monthNavButton.addEventListener("click", () =>
    requestReviewLeave(() => setView("month")),
  );
  elements.focusNavButton.addEventListener("click", () =>
    requestReviewLeave(() => {
      setView("focus");
      void refreshFocusLockStatus();
    }),
  );
  elements.reviewNavButton.addEventListener("click", () =>
    requestReviewLeave(() => setView("review")),
  );
  elements.activityNavButton.addEventListener("click", () =>
    requestReviewLeave(() => setView("activity")),
  );
  elements.projectNavButton.addEventListener("click", () =>
    requestReviewLeave(() => setView("project")),
  );
  elements.projectSubnav.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-project-tab]");
    if (!button) return;
    const tab = button.dataset.projectTab;
    if (["today", "week", "month"].includes(tab)) {
      state.view = tab === "today" ? "day" : tab;
      render();
      return;
    }
    state.projectDetailTab = tab;
    state.view = "project";
    render();
  });
  elements.clearProjectFilterButton.addEventListener("click", () => {
    state.projectFilterId = null;
    state.projectDetailOpen = false;
    state.view = "project";
    render();
  });

  elements.helpButton.addEventListener("click", openTutorial);
  elements.closeTutorialDialog.addEventListener("click", () => {
    elements.tutorialDialog.close();
  });
  elements.addFocusProjectButton.addEventListener("click", () =>
    openFocusProjectDialog(),
  );
  elements.addFocusFlowButton.addEventListener("click", () =>
    openFocusFlowDialog(),
  );
  elements.focusProjectForm.addEventListener(
    "submit",
    handleFocusProjectSubmit,
  );
  for (const button of [
    elements.cancelFocusProjectButton,
    document.querySelector("#cancelFocusProjectButton2"),
  ]) {
    button?.addEventListener("click", () => {
      state.editingFocusProjectId = null;
      elements.focusProjectDialog.close();
    });
  }
  elements.focusFlowForm.addEventListener(
    "submit",
    handleFocusFlowSubmit,
  );
  elements.focusFlowProject.addEventListener("change", () => {
    const options = [document.createElement("option")];
    options[0].value = "";
    options[0].textContent = "不指定阶段";
    for (const phase of state.projectPhases.filter(
      (item) => item.projectId === elements.focusFlowProject.value,
    )) {
      const option = document.createElement("option");
      option.value = phase.id;
      option.textContent = phase.title;
      options.push(option);
    }
    elements.focusFlowProjectPhase.replaceChildren(...options);
  });
  for (const button of [
    elements.cancelFocusFlowButton,
    document.querySelector("#cancelFocusFlowButton2"),
  ]) {
    button?.addEventListener("click", () => {
      state.editingFocusFlowId = null;
      state.focusFlowDraftSteps = [];
      elements.focusFlowDialog.close();
    });
  }
  elements.focusFlowStepSelect.addEventListener("change", () => {
    const project = focusProjectById(elements.focusFlowStepSelect.value);
    elements.focusFlowStepMinutes.value = String(
      project?.durationMinutes ?? 25,
    );
  });
  elements.addFocusFlowStepButton.addEventListener(
    "click",
    addFocusFlowStep,
  );
  elements.configureFocusPasswordButton.addEventListener(
    "click",
    openFocusPasswordDialog,
  );
  elements.focusPasswordForm.addEventListener(
    "submit",
    handleFocusPasswordSubmit,
  );
  elements.cancelFocusPasswordButton.addEventListener("click", () => {
    elements.focusPasswordDialog.close();
  });
  document
    .querySelector("#cancelFocusPasswordButton2")
    ?.addEventListener("click", () => {
      elements.focusPasswordDialog.close();
    });
  elements.clearFocusPasswordButton.addEventListener(
    "click",
    openFocusPasswordResetDialog,
  );
  elements.cancelFocusPasswordResetButton.addEventListener(
    "click",
    () => {
      elements.focusPasswordResetDialog.close();
    },
  );
  elements.confirmFocusPasswordResetButton.addEventListener(
    "click",
    confirmClearFocusPassword,
  );
  elements.openFocusLockSettingsButton.addEventListener("click", async () => {
    try {
      await globalThis.DailyRouteNative?.DailyRouteDevice
        ?.openFocusLockSettings?.();
    } catch (error) {
      showToast(error.message || "无法打开无障碍设置");
    }
  });
  elements.configureFocusAllowedAppsButton.addEventListener(
    "click",
    openFocusAllowlistDialog,
  );
  elements.closeFocusAllowlistDialog.addEventListener("click", () => {
    elements.focusAllowlistDialog.close();
  });
  elements.cancelFocusAllowlistButton.addEventListener("click", () => {
    elements.focusAllowlistDialog.close();
  });
  elements.focusAllowlistSearch.addEventListener(
    "input",
    renderFocusAllowlistRows,
  );
  elements.saveFocusAllowlistButton.addEventListener(
    "click",
    saveFocusAllowlist,
  );
  elements.closeFocusCalendarDialog.addEventListener("click", () => {
    elements.focusProjectCalendarDialog.close();
  });
  elements.closeFocusCalendarButton.addEventListener("click", () => {
    elements.focusProjectCalendarDialog.close();
  });
  elements.previousFocusCalendarMonth.addEventListener("click", () => {
    state.focusCalendarMonth = addMonthsToMonth(
      state.focusCalendarMonth,
      -1,
    );
    state.focusCalendarSelectedDate = null;
    renderFocusProjectCalendar();
  });
  elements.nextFocusCalendarMonth.addEventListener("click", () => {
    state.focusCalendarMonth = addMonthsToMonth(
      state.focusCalendarMonth,
      1,
    );
    state.focusCalendarSelectedDate = null;
    renderFocusProjectCalendar();
  });
  elements.currentFocusCalendarMonth.addEventListener("click", () => {
    state.focusCalendarMonth = startOfMonth(todayISO());
    state.focusCalendarSelectedDate = null;
    renderFocusProjectCalendar();
  });
  elements.openFocusAllowedAppsButton.addEventListener(
    "click",
    openFocusAllowedAppsPanel,
  );
  elements.closeFocusAllowedAppsButton.addEventListener(
    "click",
    closeFocusAllowedAppsPanel,
  );
  elements.addFocusQuoteButton.addEventListener("click", addFocusQuote);
  elements.focusQuoteInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      void addFocusQuote();
    }
  });
  elements.focusWallpaperInput.addEventListener(
    "change",
    handleFocusWallpaperUpload,
  );
  elements.exitFocusButton.addEventListener(
    "click",
    openFocusExitDialog,
  );
  elements.pauseFocusButton.addEventListener("click", pauseFocusRun);
  elements.cancelFocusExitButton.addEventListener("click", () => {
    elements.focusExitDialog.close();
    resumeFocusRun();
  });
  elements.confirmFocusExitButton.addEventListener(
    "click",
    confirmFocusExit,
  );
  elements.continueFocusButton.addEventListener(
    "click",
    resumeFocusRun,
  );
  elements.endPausedFocusButton.addEventListener(
    "click",
    openFocusExitDialog,
  );

  elements.previousReviewDayButton.addEventListener("click", () => {
    const date = addDays(state.reviewDate, -1);
    requestReviewLeave(() => {
      state.reviewDate = date;
      state.reviewLoadedDate = null;
      render();
    });
  });
  elements.nextReviewDayButton.addEventListener("click", () => {
    const date = addDays(state.reviewDate, 1);
    if (date > todayISO()) {
      return;
    }
    requestReviewLeave(() => {
      state.reviewDate = date;
      state.reviewLoadedDate = null;
      render();
    });
  });
  elements.goTodayReviewButton.addEventListener("click", () =>
    requestReviewLeave(() => {
      state.reviewDate = todayISO();
      state.reviewLoadedDate = null;
      render();
    }),
  );
  elements.reviewForm.addEventListener("submit", handleReviewSubmit);
  for (const field of [
    elements.reviewSummary,
    elements.reviewReflection,
    elements.reviewInspiration,
  ]) {
    field.maxLength = REVIEW_TEXT_MAX;
    field.addEventListener("input", markReviewDirty);
  }
  elements.reviewReminderToggle.addEventListener(
    "change",
    handleReviewReminderToggle,
  );
  elements.reviewReminderTime.addEventListener(
    "change",
    handleReviewReminderTimeChange,
  );
  elements.openReviewArchiveButton.addEventListener(
    "click",
    openReviewArchiveDialog,
  );
  elements.openReviewExportButton.addEventListener("click", () =>
    openReviewExportDialog("week"),
  );
  elements.exportCurrentYearReviewButton.addEventListener("click", () =>
    openReviewExportDialog("year"),
  );
  for (const input of elements.reviewExportScopeInputs) {
    input.addEventListener("change", () => {
      state.reviewExportScope = currentReviewExportScope();
      refreshReviewExportDialog();
    });
  }
  elements.closeReviewExportDialog.addEventListener("click", () => {
    elements.reviewExportDialog.close();
  });
  elements.cancelReviewExportButton.addEventListener("click", () => {
    elements.reviewExportDialog.close();
  });
  elements.confirmReviewExportButton.addEventListener(
    "click",
    exportSelectedReviewRange,
  );
  elements.exportReviewArchiveButton.addEventListener(
    "click",
    exportReviewArchive,
  );
  elements.discardReviewArchiveButton.addEventListener(
    "click",
    requestDiscardReviewArchive,
  );
  elements.reviewArchiveDialog.addEventListener("cancel", (event) => {
    if (oldReviewEntries().length > 0) {
      event.preventDefault();
    }
  });
  elements.cancelReviewArchiveConfirmButton.addEventListener("click", () => {
    state.pendingReviewArchiveMode = null;
    elements.reviewArchiveConfirm.hidden = true;
  });
  elements.confirmReviewArchiveButton.addEventListener(
    "click",
    confirmReviewArchiveClear,
  );
  elements.cancelLeaveReviewButton.addEventListener("click", () => {
    state.pendingReviewNavigation = null;
    elements.unsavedReviewDialog.close();
  });
  elements.discardReviewChangesButton.addEventListener("click", () => {
    const callback = state.pendingReviewNavigation;
    state.pendingReviewNavigation = null;
    state.reviewDirty = false;
    state.reviewLoadedDate = null;
    elements.unsavedReviewDialog.close();
    callback?.();
  });

  elements.previousDayButton.addEventListener("click", () => {
    const window = getScheduleWindow();
    if (state.selectedDate > window.startDate) {
      state.selectedDate = addDays(state.selectedDate, -1);
      state.autoScrollDay = true;
      render();
    }
  });

  elements.nextDayButton.addEventListener("click", () => {
    const window = getScheduleWindow();
    if (state.selectedDate < window.endDate) {
      state.selectedDate = addDays(state.selectedDate, 1);
      state.autoScrollDay = true;
      render();
    }
  });

  elements.goTodayButton.addEventListener("click", () => {
    state.selectedDate = todayISO();
    state.autoScrollDay = true;
    render();
  });

  elements.previousWeekButton.addEventListener("click", () => {
    const window = getScheduleWindow();
    const firstWeek = startOfWeek(window.startDate);
    if (state.weekCursor > firstWeek) {
      state.weekCursor = addDays(state.weekCursor, -7);
      render();
    }
  });

  elements.nextWeekButton.addEventListener("click", () => {
    const window = getScheduleWindow();
    const lastWeek = startOfWeek(window.endDate);
    if (state.weekCursor < lastWeek) {
      state.weekCursor = addDays(state.weekCursor, 7);
      render();
    }
  });

  elements.goCurrentWeekButton.addEventListener("click", () => {
    state.weekCursor = startOfWeek(todayISO());
    render();
  });

  elements.previousMonthButton.addEventListener("click", () => {
    const window = getScheduleWindow();
    const firstMonth = startOfMonth(window.startDate);
    if (state.monthCursor > firstMonth) {
      state.monthCursor = addMonthsToMonth(state.monthCursor, -1);
      render();
    }
  });

  elements.nextMonthButton.addEventListener("click", () => {
    const window = getScheduleWindow();
    const lastMonth = startOfMonth(window.endDate);
    if (state.monthCursor < lastMonth) {
      state.monthCursor = addMonthsToMonth(state.monthCursor, 1);
      render();
    }
  });

  elements.goCurrentMonthButton.addEventListener("click", () => {
    state.monthCursor = startOfMonth(todayISO());
    render();
  });

  for (const button of [elements.addFab, elements.emptyAddButton]) {
    button.addEventListener("click", () => elements.addMenuDialog.showModal());
  }
  elements.cancelAddMenuButton.addEventListener("click", () =>
    elements.addMenuDialog.close(),
  );
  elements.addSingleActivityButton.addEventListener("click", () => {
    elements.addMenuDialog.close();
    openAddDialog(state.selectedDate, state.projectFilterId);
  });
  elements.openWeeklyBatchButton.addEventListener("click", () =>
    openBatchSchedule("week"),
  );
  elements.openDailyBatchButton.addEventListener("click", () =>
    openBatchSchedule("day"),
  );
  elements.closeBatchScheduleButton.addEventListener(
    "click",
    closeBatchSchedule,
  );
  elements.batchDayModeButton.addEventListener("click", () => {
    state.batchMode = "day";
    state.batchAnchor = null;
    state.batchSelection = null;
    renderBatchSchedule();
  });
  elements.batchWeekModeButton.addEventListener("click", () => {
    state.batchMode = "week";
    state.batchAnchor = null;
    state.batchSelection = null;
    renderBatchSchedule();
  });
  elements.batchDate.addEventListener("change", () => {
    state.batchDate = elements.batchDate.value;
    state.batchAnchor = null;
    state.batchSelection = null;
    renderBatchSchedule();
  });
  elements.batchWeek.addEventListener("change", () => {
    const yearStart = `${todayISO().slice(0, 4)}-01-01`;
    const proposedWeek = startOfWeek(elements.batchWeek.value);
    state.batchWeek =
      proposedWeek < yearStart ? addDays(proposedWeek, 7) : proposedWeek;
    state.batchAnchor = null;
    state.batchSelection = null;
    renderBatchSchedule();
  });
  elements.batchRepeatMode.addEventListener(
    "change",
    renderBatchSchedule,
  );
  elements.batchSelectionResetButton.addEventListener("click", () =>
    setBatchSelection(null),
  );
  elements.batchSelectionConfirmButton.addEventListener(
    "click",
    confirmBatchSelection,
  );
  elements.batchCommitButton.addEventListener("click", commitBatchPending);
  let batchDrag = null;
  elements.batchPanelDragHandle.addEventListener("pointerdown", (event) => {
    const rect = elements.batchSelectionBar.getBoundingClientRect();
    batchDrag = {
      pointerId: event.pointerId,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
    };
    elements.batchPanelDragHandle.setPointerCapture(event.pointerId);
  });
  elements.batchPanelDragHandle.addEventListener("pointermove", (event) => {
    if (!batchDrag || event.pointerId !== batchDrag.pointerId) return;
    const width = elements.batchSelectionBar.offsetWidth;
    const height = elements.batchSelectionBar.offsetHeight;
    const left = Math.min(
      window.innerWidth - width - 8,
      Math.max(8, event.clientX - batchDrag.offsetX),
    );
    const top = Math.min(
      window.innerHeight - height - 8,
      Math.max(8, event.clientY - batchDrag.offsetY),
    );
    state.batchPanelPosition = { left, top };
    elements.batchSelectionBar.style.left = `${left}px`;
    elements.batchSelectionBar.style.top = `${top}px`;
    elements.batchSelectionBar.style.right = "auto";
    elements.batchSelectionBar.style.bottom = "auto";
  });
  elements.batchPanelDragHandle.addEventListener("pointerup", () => {
    batchDrag = null;
  });
  elements.batchPanelDragHandle.addEventListener("pointercancel", () => {
    batchDrag = null;
  });
  for (const select of [elements.batchViewStart, elements.batchViewEnd]) {
    select.addEventListener("change", () => {
      let start = Number(elements.batchViewStart.value);
      let end = Number(elements.batchViewEnd.value);
      if (end <= start) {
        if (select === elements.batchViewStart) end = Math.min(48, start + 1);
        else start = Math.max(0, end - 1);
      }
      state.batchViewStart = start;
      state.batchViewEnd = end;
      if (state.batchAnchor || state.batchSelection) {
        state.batchAnchor = null;
        state.batchSelection = null;
        showToast("显示范围已更新，临时选择已清空");
      }
      renderBatchSchedule();
    });
  }
  elements.dayReviewEntry.addEventListener("click", () => {
    state.reviewDate = state.selectedDate;
    state.reviewLoadedDate = null;
    state.view = "review";
    render();
  });

  elements.addProjectButton.addEventListener("click", () =>
    openProjectDialog(),
  );
  elements.projectForm.addEventListener("submit", saveProject);
  elements.closeProjectDialog.addEventListener("click", () =>
    elements.projectDialog.close(),
  );
  elements.cancelProjectButton.addEventListener("click", () =>
    elements.projectDialog.close(),
  );
  elements.projectUpdateForm.addEventListener("submit", saveProjectUpdate);
  elements.closeProjectUpdateDialog.addEventListener("click", () =>
    elements.projectUpdateDialog.close(),
  );
  elements.cancelProjectUpdateButton.addEventListener("click", () =>
    elements.projectUpdateDialog.close(),
  );
  elements.cancelProjectMemberButton.addEventListener("click", () =>
    elements.projectMemberDialog.close(),
  );
  elements.confirmProjectMemberButton.addEventListener(
    "click",
    saveProjectMembers,
  );
  elements.projectPhaseForm.addEventListener("submit", saveProjectPhase);
  elements.addPhaseMilestoneButton.addEventListener("click", () =>
    appendPhaseMilestoneRow(),
  );
  elements.closeProjectPhaseDialog.addEventListener("click", () =>
    elements.projectPhaseDialog.close(),
  );
  elements.cancelProjectPhaseButton.addEventListener("click", () =>
    elements.projectPhaseDialog.close(),
  );
  elements.projectMilestoneForm.addEventListener("submit", saveProjectMilestone);
  elements.closeProjectMilestoneDialog.addEventListener("click", () =>
    elements.projectMilestoneDialog.close(),
  );
  elements.cancelProjectMilestoneButton.addEventListener("click", () =>
    elements.projectMilestoneDialog.close(),
  );

  elements.closeEventDialog.addEventListener("click", () => {
    flushActivityDraft();
    elements.eventDialog.close();
  });
  elements.cancelEventButton.addEventListener("click", () => {
    flushActivityDraft();
    elements.eventDialog.close();
  });
  elements.discardDraftButton.addEventListener("click", () => {
    const kind = currentActivityKind();
    state.activityDrafts = removeActivityDraft(kind);
    state.draftTouched = false;
    state.editing = null;
    elements.eventDialog.close();
    showToast("草稿已丢弃");
  });
  elements.eventDialog.addEventListener("close", () => {
    if (!state.editing) {
      flushActivityDraft(state.draftKind ?? currentActivityKind(), true);
    }
    state.editing = null;
    state.restoringActivityId = null;
    state.draftKind = null;
    if (state.batchSchedule && !elements.batchScheduleDialog.open) {
      window.setTimeout(() => {
        if (state.batchSchedule && !elements.batchScheduleDialog.open) {
          renderBatchSchedule();
          elements.batchScheduleDialog.showModal();
        }
      }, 20);
    }
  });
  elements.eventForm.addEventListener("submit", handleFormSubmit);
  elements.activityProject.addEventListener("change", () => {
    renderProjectOptions(
      elements.activityProject.value,
      elements.activityProjectPhase.value,
    );
  });
  for (const eventName of ["input", "change"]) {
    elements.eventForm.addEventListener(eventName, (event) => {
      if (
        state.editing ||
        event.target.name === "activityKind"
      ) {
        return;
      }
      scheduleActivityDraftSave();
    });
  }
  elements.repeatModeInputs.forEach((input) => {
    input.addEventListener("change", () => {
      updateRepeatModeUI();
      updateActivityFormUi();
    });
  });
  elements.activityKindInputs.forEach((input) => {
    input.addEventListener("change", () => {
      if (!state.editing && state.draftTouched) {
        flushActivityDraft(state.draftKind ?? currentActivityKind());
      }
      setActivityKind(input.value);
      if (!state.editing) {
        state.draftKind = input.value;
        const draft = state.activityDrafts[input.value];
        if (draft) {
          applyDraftToForm(draft);
        } else {
          clearNewActivityFields();
          updateActivityFormUi();
        }
      }
    });
  });
  elements.editScopeInputs.forEach((input) => {
    input.addEventListener("change", updateEditScopeUi);
  });
  elements.scheduleRepeatType.addEventListener(
    "change",
    updateScheduleRepeatUi,
  );
  elements.reminderModeInputs.forEach((input) => {
    input.addEventListener("change", handleReminderToggle);
  });
  elements.todoReminderModeInputs.forEach((input) => {
    input.addEventListener("change", () => {
      updateTodoReminderUi();
      if (!nativeApp || currentTodoReminderMode() === "none") {
        return;
      }
      void (async () => {
        const permission = await requestNotificationPermission();
        if (!permission.granted) {
          showToast("通知权限未开启，待办提醒可能无法送达");
        }
        if (currentTodoReminderMode() === "alarm") {
          const currentExact = await getExactAlarmPermissionState();
          if (!currentExact.granted) {
            await requestExactAlarmPermission();
          }
        }
      })();
    });
  });
  elements.checkinReminderModeInputs.forEach((input) => {
    input.addEventListener("change", () => {
      updateCheckinReminderUi();
      if (!nativeApp || currentCheckinReminderMode() === "none") {
        return;
      }
      void (async () => {
        const permission = await requestNotificationPermission();
        if (!permission.granted) {
          showToast("通知权限未开启，打卡提醒可能无法送达");
        }
        if (currentCheckinReminderMode() === "alarm") {
          const currentExact = await getExactAlarmPermissionState();
          if (!currentExact.granted) {
            await requestExactAlarmPermission();
          }
        }
      })();
    });
  });
  elements.pauseEventButton.addEventListener(
    "click",
    openPauseConfirmation,
  );
  elements.skipOccurrenceButton.addEventListener("click", () => {
    if (
      !state.editing ||
      state.editing.kind !== "schedule" ||
      !state.editing.occurrenceDate
    ) {
      return;
    }
    snapshotBefore("跳过活动本次发生前");
    state.events = skipOccurrence(
      state.events,
      state.editing.seriesId,
      state.editing.occurrenceDate,
    );
    state.editing = null;
    persistEvents();
    elements.eventDialog.close();
    render();
    showToast("已跳过本次发生");
  });
  elements.cancelPauseButton.addEventListener("click", () => {
    state.pendingPause = null;
    elements.pauseDialog.close();
  });
  elements.confirmPauseButton.addEventListener("click", confirmPause);
  elements.archiveEventButton.addEventListener(
    "click",
    openArchiveConfirmation,
  );
  elements.cancelArchiveButton.addEventListener("click", () => {
    state.pendingArchive = null;
    elements.archiveDialog.close();
  });
  elements.confirmArchiveButton.addEventListener(
    "click",
    confirmArchive,
  );
  elements.cancelOverrideDiscardButton.addEventListener("click", () => {
    state.pendingSeriesEdit = null;
    elements.overrideDiscardDialog.close();
  });
  elements.confirmOverrideDiscardButton.addEventListener(
    "click",
    confirmOverrideDiscard,
  );
  elements.deleteEventButton.addEventListener(
    "click",
    openDeleteConfirmation,
  );
  elements.cancelDeleteButton.addEventListener("click", () => {
    state.pendingDelete = null;
    elements.deleteDialog.close();
  });
  elements.confirmDeleteButton.addEventListener("click", confirmDelete);

  elements.activitySearch.addEventListener("input", () => {
    state.activityQuery = elements.activitySearch.value;
    if (state.selectionMode) {
      state.selectionMode = false;
      state.selectedActivityIds.clear();
    }
    if (state.view === "activity") {
      renderActivities(getScheduleWindow());
    }
  });
  elements.activityCategoryFilter.addEventListener("change", () => {
    state.activityCategoryFilter = elements.activityCategoryFilter.value;
    state.selectionMode = false;
    state.selectedActivityIds.clear();
    render();
  });
  elements.activitySelectModeButton.addEventListener("click", () => {
    state.selectionMode = !state.selectionMode;
    state.selectedActivityIds.clear();
    renderActivities(getScheduleWindow());
  });
  elements.clearActivitySelectionButton.addEventListener("click", () => {
    state.selectionMode = false;
    state.selectedActivityIds.clear();
    renderActivities(getScheduleWindow());
  });
  elements.selectAllActivitiesButton.addEventListener("click", () => {
    const allVisibleSelected =
      state.visibleActivityIds.length > 0 &&
      state.visibleActivityIds.every((id) =>
        state.selectedActivityIds.has(id),
      );
    state.selectedActivityIds = allVisibleSelected
      ? new Set()
      : new Set(state.visibleActivityIds);
    renderActivities(getScheduleWindow());
  });
  elements.openBulkActionsButton.addEventListener(
    "click",
    openBulkActionsDialog,
  );
  elements.cancelBulkDialogButton.addEventListener("click", () => {
    elements.bulkDialog.close();
  });
  elements.bulkCategorizeButton.addEventListener(
    "click",
    openBulkCategoryDialog,
  );
  elements.bulkPauseButton.addEventListener("click", () =>
    requestBulkAction("pause"),
  );
  elements.bulkArchiveButton.addEventListener("click", () =>
    requestBulkAction("archive"),
  );
  elements.bulkDeleteButton.addEventListener("click", () =>
    requestBulkAction("delete"),
  );
  elements.cancelBulkCategoryButton.addEventListener("click", () => {
    elements.bulkCategoryDialog.close();
  });
  elements.confirmBulkCategoryButton.addEventListener(
    "click",
    confirmBulkCategory,
  );
  elements.cancelBulkConfirmButton.addEventListener("click", () => {
    state.pendingBulkAction = null;
    state.pendingGenericConfirm = null;
    elements.bulkConfirmDialog.close();
  });
  elements.confirmBulkActionButton.addEventListener(
    "click",
    handleBulkConfirm,
  );
  elements.archiveToggleButton.addEventListener("click", () => {
    state.archiveMode = !state.archiveMode;
    state.selectionMode = false;
    state.selectedActivityIds.clear();
    if (!state.archiveMode) {
      state.view = "activity";
    }
    render();
  });
  elements.archiveYearSelect.addEventListener("change", () => {
    state.archiveYear = Number(elements.archiveYearSelect.value);
    render();
  });
  elements.manageCategoriesButton.addEventListener("click", () => {
    renderCategoryManager();
    elements.categoryDialog.showModal();
  });
  elements.closeCategoryDialog.addEventListener("click", () => {
    elements.categoryDialog.close();
  });
  elements.addCategoryButton.addEventListener("click", () => {
    const next = addCategory(
      state.categories,
      elements.newCategoryName.value,
    );
    if (next.length === state.categories.length) {
      showToast("请输入不重复的分类名称");
      return;
    }
    state.categories = next;
    elements.newCategoryName.value = "";
    persistEvents();
    renderCategoryManager();
    render();
  });
  elements.closeCheckinCalendar.addEventListener("click", () => {
    elements.checkinCalendarDialog.close();
    state.checkinCalendarId = null;
    state.checkinEditableDate = null;
  });
  elements.previousCheckinMonth.addEventListener("click", () => {
    state.checkinMonthCursor = addMonthsToMonth(
      state.checkinMonthCursor,
      -1,
    );
    renderCheckinCalendar();
  });
  elements.nextCheckinMonth.addEventListener("click", () => {
    state.checkinMonthCursor = addMonthsToMonth(
      state.checkinMonthCursor,
      1,
    );
    renderCheckinCalendar();
  });
  elements.currentCheckinMonth.addEventListener("click", () => {
    state.checkinMonthCursor = startOfMonth(todayISO());
    renderCheckinCalendar();
  });
  elements.openMigrationButton.addEventListener("click", openMigrationDialog);
  elements.closeMigrationDialog.addEventListener("click", () => {
    if (migrationIsMandatory()) {
      return;
    }
    elements.migrationDialog.close();
  });
  elements.migrationDialog.addEventListener("cancel", (event) => {
    if (migrationIsMandatory()) {
      event.preventDefault();
    }
  });
  elements.skipMigrationButton.addEventListener("click", skipMigration);
  elements.confirmMigrationButton.addEventListener(
    "click",
    confirmMigration,
  );
  elements.exportMigrationReviewButton.addEventListener("click", () => {
    elements.migrationDialog.close();
    requestAnimationFrame(() => openReviewExportDialog("year"));
  });

  elements.timelineScroll.addEventListener(
    "scroll",
    () => {
      state.dayScrollTarget = null;
    },
    { passive: true },
  );

  window.addEventListener("beforeunload", (event) => {
    if (elements.eventDialog.open && !state.editing) {
      flushActivityDraft(
        state.draftKind ?? currentActivityKind(),
        true,
      );
    }
    if (state.focusRun?.status === "running") {
      persistFocusRunProgress();
    }
    if (state.view === "review" && state.reviewDirty) {
      event.preventDefault();
      event.returnValue = "";
    }
  });

  window.addEventListener("storage", (event) => {
    if (!nativeApp && event.key === WEB_STORAGE_KEY) {
      const loaded = readWebState();
      state.events = loaded.events;
      state.categories = loaded.categories;
      state.yearMigrationCompletedFor =
        loaded.yearMigrationCompletedFor;
      state.reviewEntries = loaded.reviewEntries;
      state.reviewReminder = loaded.reviewReminder;
      state.focusProjects = loaded.focusProjects;
      state.focusFlows = loaded.focusFlows;
      state.focusQuotes = loaded.focusQuotes;
      state.focusWallpapers = loaded.focusWallpapers;
      state.focusPassword = loaded.focusPassword;
      render();
    } else if (nativeApp && event.key === NATIVE_STORAGE_KEY) {
      const loaded = readNativeState();
      if (loaded.status === "ok") {
        state.account = loaded.state.account;
        state.authenticated = loaded.state.sessionActive;
        state.events = loaded.state.events;
        state.categories = loaded.state.categories;
        state.yearMigrationCompletedFor =
          loaded.state.yearMigrationCompletedFor;
        state.reviewEntries = loaded.state.reviewEntries;
        state.reviewReminder = loaded.state.reviewReminder;
        state.focusProjects = loaded.state.focusProjects;
        state.focusFlows = loaded.state.focusFlows;
        state.focusQuotes = loaded.state.focusQuotes;
        state.focusWallpapers = loaded.state.focusWallpapers;
        state.focusPassword = loaded.state.focusPassword;
        state.storageCorrupt = false;
      } else if (loaded.status === "corrupt") {
        state.storageCorrupt = true;
        state.authenticated = false;
      }
      updateAppAccess();
      if (state.authenticated) {
        render();
      }
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (state.focusRun?.status === "running") {
        persistFocusRunProgress();
      }
      closeFocusAllowedAppsPanel();
      return;
    }
    if (!document.hidden && (!nativeApp || state.authenticated)) {
      if (state.focusRun) {
        tickFocusRun();
        void setFocusRunnerVisuals({ reload: true });
      } else {
        render();
      }
      void refreshFocusLockStatus();
      void refreshNativeNotifications();
      void syncNativeWidgetSnapshot(state.events);
      void handleWidgetLaunch();
      maybePromptReviewArchive();
    }
  });
}

async function preparePersistentStorage() {
  try {
    await navigator.storage?.persist?.();
  } catch {
    // The browser may decline; localStorage still works for normal use.
  }
}

function registerServiceWorker() {
  if (
    !nativeApp &&
    "serviceWorker" in navigator &&
    window.isSecureContext
  ) {
    navigator.serviceWorker.register("./sw.js").catch((error) => {
      console.error("离线缓存注册失败", error);
    });
  }
}

buildTimeLabels();
configurePlatformControls();
bindEvents();
updateAppAccess();
state.events = finalizePreviousYears(
  state.events,
  Number(todayISO().slice(0, 4)),
);
render({ scrollTargetMinutes: undefined });
if (!nativeApp) {
  persistEvents();
}
preparePersistentStorage();
registerServiceWorker();
if (nativeApp) {
  void registerNotificationActionListener(handleNotificationAction).catch(
    (error) => {
      console.error("注册通知点击监听失败", error);
    },
  );
}
if (nativeApp && state.authenticated) {
  void refreshFocusLockStatus();
  void refreshNativeNotifications();
  void syncNativeWidgetSnapshot(state.events);
  void handleWidgetLaunch();
  void handleAlarmLaunch();
}

if (nativeApp) {
  void registerWidgetLaunchListener((target) => {
    if (state.authenticated) {
      openOccurrenceFromExternal(target);
    }
  }).catch((error) => {
    console.error("注册桌面组件点击监听失败", error);
  });
  void registerAlarmLaunchListener((target) => {
    if (state.authenticated) {
      openOccurrenceFromExternal(target);
    }
  }).catch((error) => {
    console.error("注册闹钟点击监听失败", error);
  });
  globalThis.DailyRouteNative?.App?.addListener?.(
    "appStateChange",
    ({ isActive }) => {
      if (!isActive) {
        if (state.focusRun?.status === "running") {
          persistFocusRunProgress();
        }
        closeFocusAllowedAppsPanel();
        return;
      }
      if (isActive && state.authenticated) {
        if (state.focusRun) {
          tickFocusRun();
          void setFocusRunnerVisuals({ reload: true });
        }
        void refreshFocusLockStatus();
        void refreshNativeNotifications();
        void handleWidgetLaunch();
        void handleAlarmLaunch();
        maybePromptReviewArchive();
      }
    },
  );
  globalThis.DailyRouteNative?.App?.addListener?.(
    "backButton",
    ({ canGoBack }) => {
      if (state.focusRun) {
        if (!elements.focusAllowedAppsPanel.hidden) {
          closeFocusAllowedAppsPanel();
          return;
        }
        openFocusExitDialog();
        return;
      }
      if (canGoBack) {
        window.history.back();
      } else {
        void globalThis.DailyRouteNative?.App?.exitApp?.();
      }
    },
  );
}

requestAnimationFrame(() => {
  if (
    (!nativeApp || state.authenticated) &&
    maybeRestoreFocusSession()
  ) {
    return;
  }
  if ((!nativeApp || state.authenticated) && migrationIsMandatory()) {
    openMigrationDialog();
  } else {
    maybePromptReviewArchive();
  }
});

