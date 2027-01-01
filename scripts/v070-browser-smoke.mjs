const pages = await fetch("http://127.0.0.1:9222/json").then((response) =>
  response.json(),
);
const page = pages.find(
  (item) =>
    item.type === "page" && item.url.startsWith("http://localhost:4173"),
);
if (!page) throw new Error("找不到本地 Daily Route 测试页");

const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener("open", resolve, { once: true });
  socket.addEventListener("error", reject, { once: true });
});
let nextId = 1;
const pending = new Map();
const exceptions = [];
socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const handlers = pending.get(message.id);
    pending.delete(message.id);
    message.error
      ? handlers.reject(new Error(message.error.message))
      : handlers.resolve(message.result);
  } else if (message.method === "Runtime.exceptionThrown") {
    exceptions.push(
      message.params.exceptionDetails?.exception?.description ??
        message.params.exceptionDetails?.text,
    );
  }
});
function send(method, params = {}) {
  const id = nextId++;
  socket.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) =>
    pending.set(id, { resolve, reject }),
  );
}
async function evaluate(expression) {
  const result = await send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (result.exceptionDetails) {
    throw new Error(
      result.exceptionDetails.exception?.description ??
        result.exceptionDetails.text,
    );
  }
  return result.result.value;
}
await send("Runtime.enable");
await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", {
  width: 390,
  height: 844,
  deviceScaleFactor: 1,
  mobile: true,
});
await evaluate(`(async () => {
  localStorage.clear();
  const registrations = await navigator.serviceWorker?.getRegistrations?.() ?? [];
  await Promise.all(registrations.map((registration) => registration.unregister()));
  const keys = await caches?.keys?.() ?? [];
  await Promise.all(keys.map((key) => caches.delete(key)));
})()`);
await send("Page.reload", { ignoreCache: true });
await new Promise((resolve) => setTimeout(resolve, 700));

const result = await evaluate(`(async () => {
  const wait = (ms = 80) => new Promise((resolve) => setTimeout(resolve, ms));
  const clickText = (text) => {
    const button = [...document.querySelectorAll("button")].find(
      (item) => item.textContent.trim() === text,
    );
    if (!button) throw new Error("找不到按钮：" + text);
    button.click();
  };
  document.querySelector("#projectNavButton").click();
  await wait();
  const projectModeVisible = !document.querySelector("#projectView").hidden;
  document.querySelector("#addProjectButton").click();
  document.querySelector("#projectTitle").value = "考研计划";
  document.querySelector("#projectDescription").value = "全年学习项目";
  document.querySelector("#projectForm").requestSubmit();
  await wait();
  const projectCreated = document.querySelector("#projectList").textContent;
  document.querySelector(".project-card").click();
  await wait();
  document.querySelector('[data-project-tab="activities"]').click();
  await wait();
  clickText("新建活动");
  await wait();
  const selectedProject = document.querySelector("#activityProject").value;
  document.querySelector("#eventName").value = "每日单词";
  document.querySelector("#eventForm").requestSubmit();
  await wait(150);
  document.querySelector('[data-project-tab="activities"]').click();
  await wait();
  const projectWithMember = document.querySelector("#projectDetail").textContent;
  document.querySelector('[data-project-tab="progress"]').click();
  await wait();
  clickText("记录进展");
  document.querySelector("#projectUpdateTitle").value = "第一阶段";
  document.querySelector("#projectUpdateContent").value = "完成第一轮复习";
  document.querySelector("#projectUpdateForm").requestSubmit();
  await wait();
  const projectWithUpdate = document.querySelector("#projectDetail").textContent;
  const member = document.querySelector(".project-member-row");
  if (!member) {
    throw new Error(
      "项目成员未创建：" +
        "selectedProject=" + selectedProject + " / " +
        document.body.textContent.slice(0, 300) +
        " / " +
        localStorage.getItem("daily-route.storage.v1"),
    );
  }
  member.click();
  await wait();
  const seriesScope = document.querySelector('input[name="editScope"][value="series"]');
  seriesScope.checked = true;
  seriesScope.dispatchEvent(new Event("change", { bubbles: true }));
  document.querySelector("#startTime").value = "10:00";
  document.querySelector("#endTime").value = "11:00";
  document.querySelector("#eventForm").requestSubmit();
  await wait();
  const previewOpen = document.querySelector("#overrideDiscardDialog").open;
  const previewText = document.querySelector("#overrideDiscardMessage").textContent;
  document.querySelector("#confirmOverrideDiscardButton").click();
  await wait(150);
  const stored = JSON.parse(localStorage.getItem("daily-route.storage.v1"));
  document.querySelector("#weekNavButton").click();
  await wait();
  const weekText = document.querySelector("#weekView").textContent;
  document.querySelector("#reviewNavButton").click();
  await wait();
  document.querySelector("#reviewSummary").value = "浏览器回顾";
  document.querySelector("#reviewForm").requestSubmit();
  await wait();
  document.querySelector("#openReviewExportButton").click();
  await wait();
  const exportDialogOpen = document.querySelector("#reviewExportDialog").open;
  const exportFormat = document.querySelector(
    'input[name="reviewExportFormat"]:checked',
  )?.value;
  const exportCount = document.querySelector("#reviewExportCount").textContent;
  document.querySelector("#cancelReviewExportButton").click();
  document.querySelector("#projectNavButton").click();
  await wait();
  clickText("新增阶段");
  document.querySelector("#projectPhaseTitle").value = "基础阶段";
  const milestoneRow = document.querySelector(".project-phase-milestone-row");
  milestoneRow.querySelector("input:not([type='date'])").value = "完成一轮";
  document.querySelector("#projectPhaseForm").requestSubmit();
  await wait();
  const timelineText = document.querySelector("#projectDetail").textContent;
  const detailHeaderHidden =
    document.querySelector(".project-detail-header").hidden;
  const persisted = JSON.parse(localStorage.getItem("daily-route.storage.v1"));
  document.querySelector("#focusNavButton").click();
  await wait();
  document.querySelector("#addFocusProjectButton").click();
  document.querySelector("#focusProjectName").value = "项目刷题";
  document.querySelector("#focusProjectForm").requestSubmit();
  await wait();
  document.querySelector("#projectNavButton").click();
  await wait();
  clickText("新建周期专注");
  document.querySelector("#focusFlowName").value = "项目学习流程";
  document.querySelector("#addFocusFlowStepButton").click();
  document.querySelector("#focusFlowForm").requestSubmit();
  await wait();
  const flowProjectLinked =
    JSON.parse(localStorage.getItem("daily-route.storage.v1"))
      .focusFlows?.[0]?.projectId === persisted.projects[0]?.id;
  clickText("开始");
  await wait(150);
  const runStarted = !document.querySelector("#focusRunner").hidden;
  document.querySelector("#exitFocusButton").click();
  await wait();
  document.querySelector("#confirmFocusExitButton").click();
  await wait(100);
  document.querySelector("#projectNavButton").click();
  await wait();
  document.querySelector('[data-project-tab="today"]').click();
  await wait();
  document.querySelector(".project-member-actions .secondary-button").click();
  await wait();
  const projectFilterShown =
    !document.querySelector("#projectFilterBanner").hidden;
  document.querySelector("#addFab").click();
  await wait();
  document.querySelector("#openDailyBatchButton").click();
  await wait();
  const batchDate = new Date();
  batchDate.setDate(batchDate.getDate() + 1);
  const batchDateValue = [
    batchDate.getFullYear(),
    String(batchDate.getMonth() + 1).padStart(2, "0"),
    String(batchDate.getDate()).padStart(2, "0"),
  ].join("-");
  const batchDateInput = document.querySelector("#batchDate");
  batchDateInput.value = batchDateValue;
  batchDateInput.dispatchEvent(new Event("change", { bubbles: true }));
  await wait();
  const viewStart = document.querySelector("#batchViewStart");
  const viewEnd = document.querySelector("#batchViewEnd");
  viewStart.value = "18";
  viewStart.dispatchEvent(new Event("change", { bubbles: true }));
  viewEnd.value = "34";
  viewEnd.dispatchEvent(new Event("change", { bubbles: true }));
  await wait();
  const dayCells = [...document.querySelectorAll(".batch-slot-cell")];
  const rangeRowCount = dayCells.length;
  dayCells[0].click();
  dayCells[1].click();
  await wait();
  const selectionVisible =
    !document.querySelector("#batchSelectionBar").hidden &&
    document.querySelector("#batchSelectionSummary").textContent.includes("09:00–10:00");
  const adjustmentButtonsRemoved =
    !document.querySelector("#batchEndLaterButton") &&
    !document.querySelector("#batchStartDayLaterButton");
  document.querySelector("#batchSelectionConfirmButton").click();
  await wait();
  const batchPrefill = {
    start: document.querySelector("#startTime").value,
    end: document.querySelector("#endTime").value,
    repeatHidden:
      document.querySelector("#scheduleRepeatTypeField").hidden &&
      !document.querySelector("#batchFormRepeatNote").hidden,
  };
  document.querySelector("#eventName").value = "批量日间安排";
  document.querySelector("#eventForm").requestSubmit();
  await wait(120);
  const batchReturned = document.querySelector("#batchScheduleDialog").open;
  const batchStaged =
    !JSON.parse(localStorage.getItem("daily-route.storage.v1")).events.some(
      (item) => item.title === "批量日间安排",
    ) &&
    !document.querySelector("#batchCommitButton").hidden;
  const floatingRepeatPanel =
    !document.querySelector("#batchSelectionBar").hidden &&
    document.querySelector("#batchFloatingRepeat").contains(
      document.querySelector("#batchRepeatMode"),
    );
  const pendingVisibleInGrid =
    [...document.querySelectorAll(".batch-slot-cell.is-pending")].some(
      (cell) => cell.textContent.includes("批量日间安排"),
    ) &&
    document.querySelector("#batchPendingList").textContent.includes(
      "批量日间安排",
    );
  document.querySelector("#batchCommitButton").click();
  await wait();
  const batchStored = JSON.parse(
    localStorage.getItem("daily-route.storage.v1"),
  ).events.some((item) => item.title === "批量日间安排");
  document.querySelector("#addFab").click();
  await wait();
  document.querySelector("#openWeeklyBatchButton").click();
  await wait();
  const weekStart = document.querySelector("#batchViewStart");
  const weekEnd = document.querySelector("#batchViewEnd");
  weekStart.value = "0";
  weekStart.dispatchEvent(new Event("change", { bubbles: true }));
  weekEnd.value = "48";
  weekEnd.dispatchEvent(new Event("change", { bubbles: true }));
  await wait();
  const weekCells = [...document.querySelectorAll(".batch-slot-cell")];
  weekCells[38 * 7].click();
  weekCells[39 * 7 + 4].click();
  await wait();
  document.querySelector("#batchSelectionConfirmButton").click();
  await wait();
  const weeklyPrefill = {
    start: document.querySelector("#startTime").value,
    end: document.querySelector("#endTime").value,
    type: document.querySelector("#scheduleRepeatType").value,
    days: [...document.querySelectorAll('input[name="weeklyDay"]:checked')]
      .map((input) => input.value),
  };
  document.querySelector("#eventName").value = "批量周安排";
  document.querySelector("#eventForm").requestSubmit();
  await wait(120);
  document.querySelector("#batchCommitButton").click();
  await wait();
  const weeklyStored = JSON.parse(
    localStorage.getItem("daily-route.storage.v1"),
  ).events.find((item) => item.title === "批量周安排");
  return {
    projectCreated,
    selectedProject: Boolean(selectedProject),
    projectWithMember,
    projectWithUpdate,
    previewOpen,
    previewText,
    storedVersion: stored.version,
    storedProjectId: stored.projects[0]?.id,
    storedMemberProjectId: stored.events[0]?.projectId,
    storedUpdateCount: stored.projectUpdates?.length,
    weekUpdated: weekText.includes("10:00–11:00"),
    exportDialogOpen,
    exportFormat,
    exportCount,
    projectModeVisible,
    activitySearchHidden: projectModeVisible,
    timelineText,
    detailHeaderHidden,
    phaseCount: persisted.projectPhases?.length,
    milestoneCount: persisted.projectMilestones?.length,
    projectFilterShown,
    navCount: [...document.querySelectorAll(".bottom-nav .nav-button")]
      .filter((button) => button.getClientRects().length > 0).length,
    flowProjectLinked,
    runStarted,
    batchPrefill,
    selectionVisible,
    adjustmentButtonsRemoved,
    rangeRowCount,
    batchReturned,
    batchStaged,
    floatingRepeatPanel,
    pendingVisibleInGrid,
    batchStored,
    weeklyPrefill,
    weeklyStored,
    documentWidth: document.documentElement.scrollWidth,
    viewportWidth: window.innerWidth,
  };
})()`);

await send("Emulation.setDeviceMetricsOverride", {
  width: 320,
  height: 740,
  deviceScaleFactor: 1,
  mobile: true,
});
await new Promise((resolve) => setTimeout(resolve, 120));
const compact = await evaluate(`({
  documentWidth: document.documentElement.scrollWidth,
  viewportWidth: window.innerWidth,
  projectModeVisible: true,
})`);
console.log(
  JSON.stringify(
    {
      ...result,
      projectCreated: result.projectCreated.includes("考研计划"),
      projectWithMember: result.projectWithMember.includes("每日单词"),
      projectWithUpdate: result.projectWithUpdate.includes("完成第一轮复习"),
      compact,
      exceptions,
    },
    null,
    2,
  ),
);
if (
  !result.projectCreated.includes("考研计划") ||
  !result.projectWithMember.includes("每日单词") ||
  !result.projectWithUpdate.includes("完成第一轮复习") ||
  !result.previewOpen ||
  result.storedVersion !== 9 ||
  !result.storedMemberProjectId ||
  !result.weekUpdated ||
  !result.exportDialogOpen ||
  result.exportFormat !== "xlsx" ||
  !result.exportCount.includes("1 条项目进展") ||
  !result.activitySearchHidden ||
  !result.timelineText.includes("基础阶段") ||
  !result.timelineText.includes("完成一轮") ||
  !result.detailHeaderHidden ||
  result.phaseCount !== 1 ||
  result.milestoneCount !== 1 ||
  !result.projectFilterShown ||
  result.navCount !== 6 ||
  !result.flowProjectLinked ||
  !result.runStarted ||
  result.batchPrefill.start !== "09:00" ||
  result.batchPrefill.end !== "10:00" ||
  !result.batchPrefill.repeatHidden ||
  !result.batchReturned ||
  !result.batchStored ||
  !result.batchStaged ||
  !result.floatingRepeatPanel ||
  !result.pendingVisibleInGrid ||
  !result.selectionVisible ||
  !result.adjustmentButtonsRemoved ||
  result.rangeRowCount !== 16 ||
  result.weeklyPrefill.start !== "19:00" ||
  result.weeklyPrefill.end !== "20:00" ||
  result.weeklyPrefill.type !== "days" ||
  result.weeklyPrefill.days.length !== 0 ||
  result.weeklyStored?.repeatMode !== "weekly" ||
  result.documentWidth > result.viewportWidth ||
  compact.documentWidth > compact.viewportWidth ||
  exceptions.length > 0
) {
  process.exitCode = 1;
}
socket.close();
