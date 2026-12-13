export interface CloudLoadingSnapshot {
  authReady?: boolean;
  syncing?: boolean;
  authReconcilePending?: boolean;
  reconciling?: boolean;
  autoSyncInFlight?: boolean;
  uploading?: boolean;
  isDataLoading?: boolean;
}

export interface CloudLabelContext {
  authReady?: boolean;
  user?: unknown;
}

export function isCloudDataLoading(cloud?: CloudLoadingSnapshot | null): boolean {
  if (!cloud) return false;
  if (typeof cloud.isDataLoading === 'boolean') {
    return cloud.isDataLoading;
  }
  return (
    !cloud.authReady ||
    !!cloud.syncing ||
    !!cloud.authReconcilePending ||
    !!cloud.reconciling ||
    !!cloud.autoSyncInFlight ||
    !!cloud.uploading
  );
}

export function getCloudLoadingLabel(
  lang: string | null | undefined,
  cloud?: CloudLabelContext | null,
): string {
  const code = lang === 'en' || lang === 'id' ? lang : 'vi';
  if (!cloud?.authReady) {
    if (code === 'en') return 'Checking account…';
    if (code === 'id') return 'Memeriksa akun…';
    return 'Đang kiểm tra tài khoản…';
  }
  if (cloud?.user) {
    if (code === 'en') return 'Loading Cloud data…';
    if (code === 'id') return 'Memuat data Cloud…';
    return 'Đang tải dữ liệu Đám mây…';
  }
  if (code === 'en') return 'Connecting…';
  if (code === 'id') return 'Menghubungkan…';
  return 'Đang kết nối…';
}

export function isItemBusy(
  busyMap: Record<string, boolean> | null | undefined,
  id: string | number | null | undefined,
  globalBusy = false,
): boolean {
  if (globalBusy) return true;
  if (id === null || id === undefined || id === '') return false;
  return !!busyMap?.[String(id)];
}

export function shouldDisableAction(opts: {
  cloud?: CloudLoadingSnapshot | null;
  localBusy?: boolean;
}): boolean {
  return Boolean(opts.localBusy) || isCloudDataLoading(opts.cloud);
}
