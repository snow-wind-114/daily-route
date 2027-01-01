import { isNativeApp } from "./notifications.js";

function getPlugin(name) {
  if (!isNativeApp()) {
    return null;
  }
  return globalThis.DailyRouteNative?.[name] ?? null;
}

export async function shareNativeTextFile(
  filename,
  contents,
  {
    title = "每日安排活动备份",
    text = "Daily Route 活动备份",
    dialogTitle = "导出活动备份",
  } = {},
) {
  const filesystem = getPlugin("Filesystem");
  const share = getPlugin("Share");
  if (!filesystem || !share) {
    return false;
  }

  await filesystem.writeFile({
    path: filename,
    data: contents,
    directory: "CACHE",
    encoding: "utf8",
  });
  const result = await filesystem.getUri({
    path: filename,
    directory: "CACHE",
  });

  await share.share({
    title,
    text,
    files: [result.uri],
    dialogTitle,
  });
  return true;
}

export function shareNativeBackup(filename, contents) {
  return shareNativeTextFile(filename, contents);
}

export async function shareNativeBinaryFile(
  filename,
  bytes,
  {
    title = "Daily Route 回顾",
    text = "Daily Route 回顾",
    dialogTitle = "导出回顾",
  } = {},
) {
  const filesystem = getPlugin("Filesystem");
  const share = getPlugin("Share");
  if (!filesystem || !share) {
    return false;
  }
  let binary = "";
  for (let index = 0; index < bytes.length; index += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  }
  await filesystem.writeFile({
    path: filename,
    data: btoa(binary),
    directory: "CACHE",
    encoding: "base64",
  });
  const result = await filesystem.getUri({
    path: filename,
    directory: "CACHE",
  });
  await share.share({
    title,
    text,
    files: [result.uri],
    dialogTitle,
  });
  return true;
}
