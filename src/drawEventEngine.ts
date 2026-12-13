// Bộ điều phối Sự kiện Đuổi Hình Bắt Chữ (22:00) cho Tiệm Bán Trái Cây Sài Gòn
// Tương thích 100% với draw-v4.js (Launcher) và live-v2.js (Khung sự kiện trực tiếp) của tiemnetco.com
// Hỗ trợ đồng bộ nhiều người chơi qua Firebase Realtime Database (serverEvent/draw_{day}) + đám đông sôi động

import { getDatabase, ref } from 'firebase/database';
import { rtdbTrackedGet, rtdbTrackedSet, rtdbTrackedUpdate, ttcCloud } from './firebaseCloud';
import { DrawQuestionDef, getQuestionsForDay } from './drawQuestions';
import { grantTrustedFruit } from './homeUI';
import { WORKER_API_BASE, claimDrawRewardsApi } from './workerApi';

const TOTAL_QUESTIONS = 20;
const PREP_MS = 3000;
const DRAW_MS = 22000;
const REVEAL_WAIT_MS = 1000;
const REVEAL_SHOW_MS = 6000;
const QUESTION_CYCLE_MS = PREP_MS + DRAW_MS + REVEAL_WAIT_MS + REVEAL_SHOW_MS; // 32.000ms / câu
const MATCH_DURATION_MS = TOTAL_QUESTIONS * QUESTION_CYCLE_MS; // 640.000ms (~10 phút 40 giây)

const TIER_PTS = (sec12: number): [number, number] =>
  sec12 <= 3 ? [500, -170] : sec12 <= 6 ? [350, -120] : sec12 <= 9 ? [200, -70] : [100, -35];

interface PlayerAnsRecord {
  choice: number;
  sec12: number;
  stage: number;
  lens: boolean;
  at: number;
}

interface RtdbPlayerEntry {
  n: string; // tên tiệm
  s: number; // tổng điểm hiện tại
  st: number; // streak hiện tại
  u: number; // thời điểm cập nhật
  q?: number; // câu vừa trả lời
  c?: number; // đáp án chọn ở câu q
  a?: Record<number, number>; // lịch sử đáp án các câu (q -> choice)
  em?: { q: number; c: number[] }; // cảm xúc người chơi thả ở câu q
}

function getVnDateParts(ms: number): {
  dayStr: string;
  startAtMs: number;
  regOpenMs: number;
} {
  // Sự kiện diễn ra lúc 22:00 tối hàng ngày (UTC+7), trùng lịch ngày VN từ 00:00 đến 23:59
  const vnMs = ms + 7 * 3600 * 1000;
  const d = new Date(vnMs);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth();
  const day = d.getUTCDate();
  const dayStr = `${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  // Sự kiện 22:00 tối giờ Việt Nam (tức 15:00 UTC cùng ngày)
  const startAtMs = Date.UTC(y, m, day, 22 - 7, 0, 0, 0);
  // Mở đăng ký và hiện thông báo nhắc từ 21:30 tối giờ Việt Nam (30 phút trước giờ thi, khớp cửa sổ 1800000ms của draw-v4.js)
  const regOpenMs = startAtMs - 30 * 60 * 1000;
  return { dayStr, startAtMs, regOpenMs };
}

class DrawEventEngine {
  private sockets = new Set<any>();
  private claimInFlight: Promise<{ applied: boolean; fruit: number }> | null = null;
  private tickTimer: ReturnType<typeof setInterval> | null = null;
  private emoTimer: ReturnType<typeof setInterval> | null = null;

  private currentDay = '';
  private customStartAt = 0; // Dùng khi người chơi hoặc dev test thử, hoặc 0 để chạy theo lịch 22:00
  private questions: DrawQuestionDef[] = [];

  // Trạng thái người chơi trong trận hôm nay
  private myAnswers: Record<number, PlayerAnsRecord> = {};
  private lensUsedQuestion = 0; // 0 = chưa dùng, 1..20 = câu đã bật Soi
  private socketStates = new WeakMap<
    any,
    {
      sentQuestionIdx: number;
      sentStages: Record<number, number>;
      revealedQuestions: Set<number>;
      finalSent: boolean;
      lastLobbyCount?: number;
    }
  >();

  // Điểm & lịch sử của người chơi
  private myScore = 0;
  private myRank = 0;
  private myPrevRank = 0;
  private rankBaselineQuestion = 0;
  private rankBeforeCurrentReveal = 0;
  private myStreak = 0;
  private myHist: Array<'ok' | 'no' | 'none'> = [];

  // Cảm xúc trong câu hiện tại (chỉ từ người chơi thật + RTDB)
  private emoQ = 0;
  private myEmoCounts = [0, 0, 0, 0, 0];
  private lastBroadcastEmoCounts = [0, 0, 0, 0, 0];
  private emoSyncTimer: ReturnType<typeof setTimeout> | null = null;

  // Đồng bộ người chơi thật qua Firebase RTDB (ảnh chụp one-shot theo mốc + trạng thái hiển thị)
  private rtdbPlayers: Record<string, RtdbPlayerEntry> = {};
  private overlayActive = false;
  private pageHidden = false;
  private playersFetchInFlight: Promise<void> | null = null;
  private playersFetchDay = '';
  private lastPlayersFetchAt = 0;
  private fetchedRevealQuestions = new Set<number>();
  private finalSnapshotFetched = false;
  private rtdbSyncedDay = '';
  private rtdbSyncedName = '';
  private rtdbSyncedScore = -1;
  private rtdbSyncedStreak = -1;
  private rtdbSyncedQ = 0;
  private rtdbLiveSyncTimer: ReturnType<typeof setTimeout> | null = null;
  private snapshotJitterTimer: ReturnType<typeof setTimeout> | null = null;
  private finalSnapshotTimer: ReturnType<typeof setTimeout> | null = null;
  private cleanedOldDrawDays = false;
  private lastDeliveredRevealSig = '';
  private lastDeliveredFinalSig = '';
  private lastOverrideSig = '';
  private lastAuthUid = '';
  private pendingAdminUrlTest = false;

  constructor() {
    this.initHudBridge();
    this.initVisibilityLifecycle();
    this.initFetchInterceptor();
    this.lastAuthUid = ttcCloud?.user?.uid || '';
    if (typeof window !== 'undefined') {
      try {
        const params = new URLSearchParams(window.location.search);
        if (params.get('drawTest') === '1') {
          this.pendingAdminUrlTest = true;
        }
      } catch {}
    }
    try {
      ttcCloud.subscribe(() => this.onCloudUpdated());
      this.onCloudUpdated();
    } catch {}
  }

  private getActiveAdminOverride(nowMs: number): {
    active: boolean;
    id: string;
    startAt: number;
    updatedAt: number;
  } | null {
    const ov = ttcCloud?.drawEventOverride;
    if (!ov || !ov.active || !ov.id || !(ov.startAt > 0)) return null;
    const endAt = ov.startAt + MATCH_DURATION_MS;
    if (nowMs >= endAt + 10 * 60 * 1000) return null;
    return ov;
  }

  private onCloudUpdated() {
    const authUid = ttcCloud?.user?.uid || '';
    if (this.pendingAdminUrlTest && ttcCloud?.isCurrentUserAdmin?.()) {
      this.pendingAdminUrlTest = false;
      setTimeout(() => this.startTestMatch(8), 1200);
    }
    const authChanged = authUid !== this.lastAuthUid;
    if (authChanged) {
      this.lastAuthUid = authUid;
      if (!authUid) {
        this.rtdbPlayers = {};
        this.playersFetchDay = '';
        this.lastPlayersFetchAt = 0;
        this.fetchedRevealQuestions.clear();
        this.finalSnapshotFetched = false;
      } else if (this.isUiVisible() && this.currentDay) {
        void this.fetchPlayersSnapshot(this.currentDay, true);
      }
    }

    const ov = ttcCloud?.drawEventOverride;
    const sig = ov && ov.active ? `1:${ov.id}:${ov.startAt}` : `0:${ov?.updatedAt || 0}`;
    const prevSig = this.lastOverrideSig;
    const ovChanged = sig !== prevSig;
    if (ovChanged) {
      this.lastOverrideSig = sig;
    }

    if (
      typeof window !== 'undefined' &&
      (authChanged || (ovChanged && (prevSig !== '' || (ov && ov.active))))
    ) {
      try {
        window.dispatchEvent(new CustomEvent('netco:draw-override', { detail: { sig, authUid } }));
      } catch {}
    }
  }

  public getServerNow(): number {
    try {
      const t = ttcCloud?.getServerNow?.();
      if (typeof t === 'number' && t > 1700000000000) return t;
    } catch {}
    return Date.now();
  }

  private isLoggedIn(): boolean {
    return Boolean(ttcCloud?.user?.uid);
  }

  private isEligible(): boolean {
    return this.isLoggedIn() && this.hasActiveShop();
  }

  private getMyUid(): string {
    return ttcCloud?.user?.uid || 'local_player';
  }

  private getMyShopName(): string {
    try {
      const info = (ttcCloud as any)?.bridge?.getShopInfo?.();
      if (info?.shopName) return String(info.shopName).trim().slice(0, 24);
    } catch {}
    return ttcCloud?.user?.displayName || 'Tiệm Trái Cây';
  }

  private hasActiveShop(): boolean {
    try {
      const has = (ttcCloud as any)?.bridge?.hasActiveShop?.();
      if (typeof has === 'boolean') return has;
    } catch {}
    return true;
  }

  private loadDayStorage(dayStr: string) {
    if (this.currentDay === dayStr && this.questions.length === TOTAL_QUESTIONS) return;
    this.currentDay = dayStr;
    this.questions = getQuestionsForDay(dayStr);
    this.myAnswers = {};
    this.lensUsedQuestion = 0;
    this.socketStates = new WeakMap();
    this.myScore = 0;
    this.myRank = 0;
    this.myPrevRank = 0;
    this.rankBaselineQuestion = 0;
    this.rankBeforeCurrentReveal = 0;
    this.myStreak = 0;
    this.myHist = [];
    this.emoQ = 0;
    this.myEmoCounts = [0, 0, 0, 0, 0];
    this.lastBroadcastEmoCounts = [0, 0, 0, 0, 0];
    this.rtdbPlayers = {};
    this.playersFetchDay = '';
    this.playersFetchInFlight = null;
    this.lastPlayersFetchAt = 0;
    this.fetchedRevealQuestions.clear();
    this.finalSnapshotFetched = false;
    this.rtdbSyncedDay = '';
    this.rtdbSyncedName = '';
    this.rtdbSyncedScore = -1;
    this.rtdbSyncedStreak = -1;
    this.rtdbSyncedQ = 0;
    this.lastDeliveredRevealSig = '';
    this.lastDeliveredFinalSig = '';
    if (this.rtdbLiveSyncTimer) {
      clearTimeout(this.rtdbLiveSyncTimer);
      this.rtdbLiveSyncTimer = null;
    }
    if (this.snapshotJitterTimer) {
      clearTimeout(this.snapshotJitterTimer);
      this.snapshotJitterTimer = null;
    }
    if (this.finalSnapshotTimer) {
      clearTimeout(this.finalSnapshotTimer);
      this.finalSnapshotTimer = null;
    }

    try {
      const raw = localStorage.getItem(`ttc_draw_progress_${dayStr}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          this.myAnswers = parsed.answers || {};
          this.lensUsedQuestion = Number(parsed.lensUsedQuestion) || 0;
        }
      }
    } catch {}

    this.recomputeScoresUpTo(this.getCompletedQuestionCount());
  }

  private saveDayStorage() {
    if (!this.currentDay) return;
    try {
      localStorage.setItem(
        `ttc_draw_progress_${this.currentDay}`,
        JSON.stringify({
          answers: this.myAnswers,
          lensUsedQuestion: this.lensUsedQuestion,
          score: this.myScore,
          rank: this.myRank,
          hist: this.myHist,
        }),
      );
    } catch {}
  }

  private getSchedule(nowMs: number): {
    dayStr: string;
    startAt: number;
    endAt: number;
    regOpenAt: number;
    phase: 'off' | 'register' | 'live' | 'ended';
    isAdminOverride?: boolean;
  } {
    const adminOv = !this.customStartAt ? this.getActiveAdminOverride(nowMs) : null;
    if (adminOv) {
      const { dayStr: baseDayStr } = getVnDateParts(adminOv.startAt);
      const dayStr = `${baseDayStr}_adm_${adminOv.id}`;
      const startAt = adminOv.startAt;
      const endAt = startAt + MATCH_DURATION_MS;
      const regOpenAt = Math.min(startAt - 30 * 60 * 1000, adminOv.updatedAt > 0 ? adminOv.updatedAt : nowMs);
      let phase: 'off' | 'register' | 'live' | 'ended' = 'register';
      if (nowMs < startAt) {
        phase = 'register';
      } else if (nowMs < endAt + 12000) {
        phase = 'live';
      } else {
        phase = 'ended';
      }
      return { dayStr, startAt, endAt, regOpenAt, phase, isAdminOverride: true };
    }

    const { dayStr, startAtMs, regOpenMs } = getVnDateParts(nowMs);
    if (this.customStartAt > 0) {
      const startAt = this.customStartAt;
      const endAt = startAt + MATCH_DURATION_MS;
      const regOpenAt = Math.min(startAt - 30 * 60 * 1000, nowMs);
      let phase: 'off' | 'register' | 'live' | 'ended' = 'register';
      if (nowMs < startAt) {
        phase = 'register';
      } else if (nowMs < endAt + 12000) {
        phase = 'live';
      } else {
        phase = 'ended';
      }
      return { dayStr, startAt, endAt, regOpenAt, phase, isAdminOverride: false };
    }

    const startAt = startAtMs;
    const endAt = startAt + MATCH_DURATION_MS;
    const regOpenAt = regOpenMs;
    let phase: 'off' | 'register' | 'live' | 'ended' = 'off';
    if (nowMs < regOpenAt) {
      phase = 'off';
    } else if (nowMs < startAt) {
      phase = 'register';
    } else if (nowMs < endAt + 12000) {
      phase = 'live';
    } else {
      phase = 'ended';
    }
    return { dayStr, startAt, endAt, regOpenAt, phase, isAdminOverride: false };
  }

  private isRegistered(dayStr: string): boolean {
    if (!this.isLoggedIn()) return false;
    try {
      return localStorage.getItem(`ttc_draw_reg_${dayStr}`) === '1';
    } catch {
      return false;
    }
  }

  private setRegistered(dayStr: string, val: boolean) {
    try {
      localStorage.setItem(`ttc_draw_reg_${dayStr}`, val ? '1' : '0');
    } catch {}
  }

  private getCompletedQuestionCount(): number {
    const nowMs = this.getServerNow();
    const { startAt } = this.getSchedule(nowMs);
    if (startAt <= 0 || nowMs < startAt) return 0;
    const elapsed = nowMs - startAt;
    let count = 0;
    for (let q = 1; q <= TOTAL_QUESTIONS; q++) {
      const qStart = startAt + (q - 1) * QUESTION_CYCLE_MS;
      const revealAt = qStart + PREP_MS + DRAW_MS + REVEAL_WAIT_MS;
      if (nowMs >= revealAt) count = q;
    }
    return Math.min(TOTAL_QUESTIONS, count);
  }

  private computeScoreStateUpTo(maxQ: number): {
    score: number;
    streak: number;
    hist: Array<'ok' | 'no' | 'none'>;
  } {
    let score = 0;
    let streak = 0;
    const hist: Array<'ok' | 'no' | 'none'> = [];

    for (let q = 1; q <= maxQ; q++) {
      const qDef = this.questions[q - 1];
      if (!qDef) continue;

      const ans = this.myAnswers[q];
      const usedLens = this.lensUsedQuestion === q || !!ans?.lens;
      if (!ans || typeof ans.choice !== 'number' || ans.choice < 0) {
        streak = 0;
        hist.push('none');
      } else if (ans.choice === qDef.ok) {
        const [g] = TIER_PTS(ans.sec12);
        const mult = 1 + 0.1 * Math.min(streak, 5);
        const gain = Math.round(g * mult * (usedLens ? 0.5 : 1));
        score += gain;
        streak += 1;
        hist.push('ok');
      } else {
        const [, l] = TIER_PTS(ans.sec12);
        const loss = usedLens ? 0 : l;
        score = Math.max(0, score + loss);
        streak = 0;
        hist.push('no');
      }
    }

    return { score, streak, hist };
  }

  private getCurrentActiveSyncQuestion(): number {
    const completed = this.getCompletedQuestionCount();
    const nowMs = this.getServerNow();
    const { startAt } = this.getSchedule(nowMs);
    if (startAt <= 0 || nowMs < startAt) return completed;
    const elapsed = nowMs - startAt;
    if (elapsed >= MATCH_DURATION_MS) return TOTAL_QUESTIONS;
    const currentQ = Math.min(TOTAL_QUESTIONS, Math.floor(elapsed / QUESTION_CYCLE_MS) + 1);
    if (currentQ > completed && this.myAnswers[currentQ]) {
      return currentQ;
    }
    return completed;
  }

  private recomputeScoresUpTo(completedQ: number) {
    // Tính lại từ câu 1..completedQ để đảm bảo tuyệt đối chính xác kể cả khi tải lại trang giữa trận
    const state = this.computeScoreStateUpTo(completedQ);
    this.myScore = state.score;
    this.myStreak = state.streak;
    this.myHist = state.hist;

    this.updateLeaderboardRank(completedQ);
  }

  private getCombinedLeaderboard(
    myEffectiveScore = this.myScore,
  ): Array<{ id: string; name: string; score: number; rank: number; isMe: boolean }> {
    const myUid = this.getMyUid();
    const entries: Array<{ id: string; name: string; score: number; isMe: boolean }> = [];

    // 1. Chính người chơi
    entries.push({
      id: myUid,
      name: this.getMyShopName(),
      score: myEffectiveScore,
      isMe: true,
    });

    // 2. Người chơi thật khác trên Firebase RTDB
    for (const [uid, data] of Object.entries(this.rtdbPlayers)) {
      if (!uid || uid === myUid || !data || typeof data !== 'object') continue;
      entries.push({
        id: uid,
        name: String(data.n || 'Tiệm Trái Cây').slice(0, 24),
        score: Math.max(0, Math.round(Number(data.s) || 0)),
        isMe: false,
      });
    }

    // Thứ tự sắp xếp xác định hoàn toàn giống nhau trên mọi thiết bị kể cả khi bằng điểm
    entries.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
    return entries.map((e, idx) => ({
      ...e,
      rank: idx + 1,
    }));
  }

  private updateLeaderboardRank(forQuestion = 0): {
    board: Array<{ id: string; name: string; score: number; rank: number; isMe: boolean }>;
    delta: number;
  } {
    const board = this.getCombinedLeaderboard();
    const meEntry = board.find((x) => x.isMe);
    const newRank = meEntry ? meEntry.rank : 1;

    if (forQuestion > 0 && forQuestion !== this.rankBaselineQuestion) {
      this.rankBeforeCurrentReveal = this.myRank > 0 ? this.myRank : newRank;
      this.rankBaselineQuestion = forQuestion;
    }

    const baseRank = forQuestion > 0 ? this.rankBeforeCurrentReveal : this.myPrevRank;
    const delta = baseRank > 0 ? baseRank - newRank : 0;
    this.myPrevRank = this.myRank > 0 ? this.myRank : newRank;
    this.myRank = newRank;
    return { board, delta };
  }

  private isUiVisible(): boolean {
    return this.sockets.size > 0 && this.overlayActive && !this.pageHidden;
  }

  private hasAnyAnswers(): boolean {
    return Object.keys(this.myAnswers).length > 0;
  }

  public setOverlayActive(active: boolean) {
    const next = Boolean(active);
    if (this.overlayActive === next) return;
    this.overlayActive = next;
    if (next && this.sockets.size > 0 && !this.pageHidden) {
      try {
        (ttcCloud as any)?.syncEventServerTime?.();
      } catch {}
      const nowMs = this.getServerNow();
      const { dayStr, startAt } = this.getSchedule(nowMs);
      this.loadDayStorage(dayStr);
      if (startAt <= 0) return;
      const elapsed = nowMs - startAt;
      const needForce =
        (nowMs >= startAt && elapsed >= MATCH_DURATION_MS && !this.finalSnapshotFetched) ||
        Date.now() - this.lastPlayersFetchAt > 12000;
      if (needForce) {
        if (nowMs >= startAt && elapsed >= MATCH_DURATION_MS) {
          this.finalSnapshotFetched = true;
        }
        void this.fetchPlayersSnapshot(dayStr, true);
      } else {
        this.scheduleLiveSync();
      }
    }
  }

  private initVisibilityLifecycle() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    this.pageHidden = Boolean(document.hidden);
    document.addEventListener('visibilitychange', () => {
      const hidden = Boolean(document.hidden);
      const wasHidden = this.pageHidden;
      this.pageHidden = hidden;
      if (!hidden && wasHidden && this.isUiVisible()) {
        const nowMs = this.getServerNow();
        const { dayStr, startAt } = this.getSchedule(nowMs);
        this.loadDayStorage(dayStr);
        if (startAt > 0 && Date.now() - this.lastPlayersFetchAt > 15000) {
          void this.fetchPlayersSnapshot(dayStr, false);
        }
      }
    });
  }

  private cleanupExpiredDrawDays(nowMs: number) {
    if (this.cleanedOldDrawDays || !this.isLoggedIn() || this.customStartAt > 0) return;
    this.cleanedOldDrawDays = true;
    try {
      const db = getDatabase();
      for (let d = 4; d <= 8; d++) {
        const { dayStr: oldDay } = getVnDateParts(nowMs - d * 86400000);
        if (!oldDay || this.currentDay === oldDay || this.currentDay.startsWith(`${oldDay}_`)) continue;
        rtdbTrackedSet(ref(db, `serverEvent/draw_${oldDay}`), null).catch(() => {});
      }
    } catch {}
  }

  private fetchPlayersSnapshot(dayStr: string, force = false): Promise<void> {
    if (!this.isLoggedIn() || !dayStr) return Promise.resolve();
    if (this.playersFetchInFlight && this.playersFetchDay === dayStr) {
      return this.playersFetchInFlight;
    }
    if (!force && this.playersFetchDay === dayStr && Date.now() - this.lastPlayersFetchAt < 15000) {
      return Promise.resolve();
    }
    this.playersFetchDay = dayStr;
    const p = (async () => {
      try {
        const db = getDatabase();
        const snap = await rtdbTrackedGet(ref(db, `serverEvent/draw_${dayStr}/players`));
        if (this.currentDay !== dayStr) return;
        const val = snap.exists() ? snap.val() : null;
        this.rtdbPlayers = val && typeof val === 'object' ? val : {};
        this.lastPlayersFetchAt = Date.now();
        this.scheduleLiveSync();
      } catch {}
    })().finally(() => {
      if (this.playersFetchInFlight === p) {
        this.playersFetchInFlight = null;
      }
    });
    this.playersFetchInFlight = p;
    return p;
  }

  private scheduleLiveSync() {
    if (this.sockets.size === 0 || this.rtdbLiveSyncTimer) return;
    this.rtdbLiveSyncTimer = setTimeout(() => {
      this.rtdbLiveSyncTimer = null;
      this.flushLiveSync();
    }, 120);
  }

  private flushLiveSync() {
    if (this.sockets.size === 0 || !this.currentDay) return;
    const nowMs = this.getServerNow();
    const { dayStr, startAt } = this.getSchedule(nowMs);
    if (dayStr !== this.currentDay || startAt <= 0) return;
    if (nowMs < startAt) {
      const count = this.getCombinedLeaderboard().length;
      for (const ws of this.sockets) {
        const sockState = this.getSocketSyncState(ws);
        if (sockState.lastLobbyCount !== count) {
          sockState.lastLobbyCount = count;
          ws._deliver({
            t: 'lobby',
            serverNow: nowMs,
            q0: startAt,
            startAt,
            count,
          });
        }
      }
      return;
    }

    const elapsed = nowMs - startAt;
    if (elapsed >= MATCH_DURATION_MS) {
      const payload = this.buildFinalPayload(nowMs, false);
      const sig = `${payload.total}|${payload.me.rank}|${payload.reward.money}|${payload.top.map((r) => `${r.rank}:${r.name}:${r.score}`).join(';')}|${payload.review.map((r) => r.pct).join(',')}`;
      if (sig === this.lastDeliveredFinalSig) return;
      this.lastDeliveredFinalSig = sig;
      const syncMsg = { ...payload, t: 'final_sync' };
      for (const ws of this.sockets) {
        const sockState = this.socketStates.get(ws);
        if (sockState?.finalSent) {
          ws._deliver(syncMsg);
        }
      }
      return;
    }

    const qNum = Math.min(TOTAL_QUESTIONS, Math.floor(elapsed / QUESTION_CYCLE_MS) + 1);
    const qStart = startAt + (qNum - 1) * QUESTION_CYCLE_MS;
    const revealAt = qStart + PREP_MS + DRAW_MS + REVEAL_WAIT_MS;
    if (nowMs < revealAt) return;

    const qDef = this.questions[qNum - 1];
    if (!qDef) return;

    this.recomputeScoresUpTo(qNum);
    const { board, delta } = this.updateLeaderboardRank(qNum);
    const counts = this.computeRealVoteCountsForQuestion(qNum);
    const totalVotes = counts[0] + counts[1] + counts[2] + counts[3];
    const pct = totalVotes > 0 ? counts.map((c) => Math.round((c / totalVotes) * 100)) : [0, 0, 0, 0];
    const fooled = totalVotes > 0 ? Math.max(0, Math.min(100, 100 - pct[qDef.ok])) : 0;
    const top = board.slice(0, 3).map((r) => ({ rank: r.rank, name: r.name, score: r.score }));
    const sig = `${qNum}|${board.length}|${this.myRank}|${delta}|${pct.join(',')}|${top.map((r) => `${r.rank}:${r.name}:${r.score}`).join(';')}`;
    if (sig === this.lastDeliveredRevealSig) return;
    this.lastDeliveredRevealSig = sig;

    const syncMsg = {
      t: 'reveal_sync',
      serverNow: nowMs,
      n: qNum,
      pct,
      fooled,
      rank: this.myRank,
      delta,
      total: board.length,
      top,
    };
    for (const ws of this.sockets) {
      const sockState = this.socketStates.get(ws);
      if (sockState?.revealedQuestions.has(qNum)) {
        ws._deliver(syncMsg);
      }
    }
  }

  private syncMyScoreToRtdb(opts?: {
    qNum?: number;
    choice?: number;
    targetQ?: number;
    force?: boolean;
  }): Promise<void> {
    try {
      const uid = ttcCloud?.user?.uid;
      if (!uid || !this.currentDay) return Promise.resolve();
      const targetQ =
        typeof opts?.targetQ === 'number' ? opts.targetQ : this.getCurrentActiveSyncQuestion();
      const state = this.computeScoreStateUpTo(targetQ);
      const shopName = this.getMyShopName();
      const existing = this.rtdbPlayers[uid];
      const isNewDayOrMissing = this.rtdbSyncedDay !== this.currentDay || !existing;
      const nameChanged = !existing?.n || this.rtdbSyncedName !== shopName || existing.n !== shopName;
      const scoreChanged =
        this.rtdbSyncedScore !== state.score ||
        this.rtdbSyncedStreak !== state.streak ||
        (existing ? Number(existing.s) !== state.score : true);
      const hasAnswerUpdate = typeof opts?.qNum === 'number' && typeof opts?.choice === 'number';

      if (!opts?.force && !isNewDayOrMissing && !nameChanged && !scoreChanged && !hasAnswerUpdate) {
        return Promise.resolve();
      }

      const db = getDatabase();
      const myRef = ref(db, `serverEvent/draw_${this.currentDay}/players/${uid}`);
      const patch: Record<string, any> = {
        s: state.score,
        st: state.streak,
        u: this.getServerNow(),
      };
      if (isNewDayOrMissing || nameChanged) {
        patch.n = shopName;
      }
      if (typeof opts?.qNum === 'number') {
        patch.q = opts.qNum;
      }
      if (typeof opts?.choice === 'number') {
        patch.c = opts.choice;
        if (typeof opts?.qNum === 'number') {
          patch[`a/${opts.qNum}`] = opts.choice;
        }
      } else if (isNewDayOrMissing) {
        const answerMap: Record<number, number> = {};
        for (const [k, rec] of Object.entries(this.myAnswers)) {
          if (rec && typeof rec.choice === 'number' && rec.choice >= 0 && rec.choice < 4) {
            answerMap[Number(k)] = rec.choice;
          }
        }
        if (Object.keys(answerMap).length > 0 && !existing?.a) {
          patch.a = answerMap;
        }
      }

      this.rtdbSyncedDay = this.currentDay;
      this.rtdbSyncedName = shopName;
      this.rtdbSyncedScore = state.score;
      this.rtdbSyncedStreak = state.streak;
      if (typeof opts?.qNum === 'number') {
        this.rtdbSyncedQ = Math.max(this.rtdbSyncedQ, opts.qNum);
      }

      const prevLocal = this.rtdbPlayers[uid] || ({} as RtdbPlayerEntry);
      const nextLocal: RtdbPlayerEntry = {
        ...prevLocal,
        n: patch.n || prevLocal.n || shopName,
        s: state.score,
        st: state.streak,
        u: patch.u,
      };
      if (typeof opts?.qNum === 'number') {
        nextLocal.q = opts.qNum;
      }
      if (typeof opts?.choice === 'number') {
        nextLocal.c = opts.choice;
        if (typeof opts?.qNum === 'number') {
          nextLocal.a = { ...(prevLocal.a || {}), [opts.qNum]: opts.choice };
        }
      } else if (patch.a) {
        nextLocal.a = patch.a;
      }
      this.rtdbPlayers[uid] = nextLocal;

      return rtdbTrackedUpdate(myRef, patch).then(() => undefined, () => undefined);
    } catch {
      return Promise.resolve();
    }
  }

  // Kết nối với FakeDrawSocket trong iframe /draw/live.html
  public attachSocket(ws: any) {
    this.sockets.add(ws);
    if (typeof window !== 'undefined') {
      const nd = (window as any).NetcoDraw;
      this.overlayActive = nd ? Boolean(nd.overlayOn) : true;
    } else {
      this.overlayActive = true;
    }
    if (typeof document !== 'undefined') {
      this.pageHidden = Boolean(document.hidden);
    }
    try {
      (ttcCloud as any)?.syncEventServerTime?.();
    } catch {}
    const nowMs = this.getServerNow();
    const { dayStr, startAt, phase } = this.getSchedule(nowMs);
    this.loadDayStorage(dayStr);
    this.cleanupExpiredDrawDays(nowMs);
    if (startAt > 0) {
      if (this.isLoggedIn() && !this.isRegistered(dayStr)) {
        this.setRegistered(dayStr, true);
      }
      this.syncMyScoreToRtdb();
      if (this.isUiVisible()) {
        void this.fetchPlayersSnapshot(dayStr, true);
      }
    }

    const totalPlayers = this.getCombinedLeaderboard().length;
    ws._deliver({
      t: 'hello',
      serverNow: nowMs,
      phase: phase === 'register' ? 'lobby' : phase,
      q0: startAt,
      startAt,
      total: TOTAL_QUESTIONS,
      count: totalPlayers,
    });

    // Đồng bộ ngay lập tức trạng thái hiện tại cho socket vừa kết nối
    this.tickSingleSocket(ws, nowMs, true);

    if (!this.tickTimer) {
      this.tickTimer = setInterval(() => this.onEngineTick(), 250);
    }
  }

  public detachSocket(ws: any) {
    this.sockets.delete(ws);
    if (this.sockets.size === 0) {
      if (this.tickTimer) {
        clearInterval(this.tickTimer);
        this.tickTimer = null;
      }
      if (this.emoTimer) {
        clearInterval(this.emoTimer);
        this.emoTimer = null;
      }
      if (this.emoSyncTimer) {
        clearTimeout(this.emoSyncTimer);
        this.emoSyncTimer = null;
      }
      if (this.rtdbLiveSyncTimer) {
        clearTimeout(this.rtdbLiveSyncTimer);
        this.rtdbLiveSyncTimer = null;
      }
      if (this.snapshotJitterTimer) {
        clearTimeout(this.snapshotJitterTimer);
        this.snapshotJitterTimer = null;
      }
      if (this.finalSnapshotTimer) {
        clearTimeout(this.finalSnapshotTimer);
        this.finalSnapshotTimer = null;
      }
    }
  }

  public onSocketClientMsg(ws: any, msg: any) {
    if (!msg || typeof msg !== 'object') return;
    const nowMs = this.getServerNow();
    if (msg.t === 'ping') {
      ws._deliver({ t: 'pong', serverNow: nowMs });
      return;
    }
    if (msg.t === 'emo') {
      // Chức năng thả emoji đang tạm vô hiệu hóa
      return;
    }
    if (msg.t === 'lens') {
      const res = this.handleUseLens(Number(msg.n), nowMs);
      ws._deliver({ t: 'lens', n: Number(msg.n), ok: res.ok, msg: res.msg, serverNow: nowMs });
      return;
    }
    if (msg.t === 'ans') {
      const res = this.handleLockAnswer(Number(msg.n), Number(msg.choice), nowMs);
      if (res.ok) {
        ws._deliver({
          t: 'picked',
          n: Number(msg.n),
          choice: Number(msg.choice),
          lens: this.lensUsedQuestion === Number(msg.n),
          serverNow: nowMs,
        });
      } else {
        ws._deliver({ t: 'err', msg: res.msg, serverNow: nowMs });
      }
    }
  }

  private handleUseLens(qNum: number, nowMs: number): { ok: boolean; msg?: string } {
    const { startAt } = this.getSchedule(nowMs);
    if (startAt <= 0) {
      return { ok: false, msg: 'Chưa tới giờ bắt đầu sự kiện!' };
    }
    const qStart = startAt + (qNum - 1) * QUESTION_CYCLE_MS;
    const drawAt = qStart + PREP_MS;
    const deadline = drawAt + DRAW_MS;
    if (qNum < 1 || qNum > TOTAL_QUESTIONS || nowMs < drawAt || nowMs >= deadline) {
      return { ok: false, msg: 'Chỉ dùng được Soi trong lúc đang vẽ!' };
    }
    if (this.myAnswers[qNum]) {
      return { ok: false, msg: 'Bạn đã chốt đáp án câu này rồi!' };
    }
    if (this.lensUsedQuestion > 0 && this.lensUsedQuestion !== qNum) {
      return { ok: false, msg: 'Mỗi trận chỉ có 1 lần Soi toàn cảnh!' };
    }
    this.lensUsedQuestion = qNum;
    this.saveDayStorage();
    return { ok: true };
  }

  private handleLockAnswer(qNum: number, choice: number, nowMs: number): { ok: boolean; msg?: string } {
    const { startAt } = this.getSchedule(nowMs);
    if (startAt <= 0) {
      return { ok: false, msg: 'Chưa tới giờ bắt đầu sự kiện!' };
    }
    const qStart = startAt + (qNum - 1) * QUESTION_CYCLE_MS;
    const drawAt = qStart + PREP_MS;
    const deadline = drawAt + DRAW_MS;
    if (qNum < 1 || qNum > TOTAL_QUESTIONS) {
      return { ok: false, msg: 'Câu hỏi không hợp lệ' };
    }
    if (this.myAnswers[qNum]) {
      return { ok: true };
    }
    if (nowMs < drawAt) {
      return { ok: false, msg: 'Chưa bắt đầu vẽ mà!' };
    }
    if (nowMs > deadline + 1200) {
      return { ok: false, msg: 'Đã hết giờ chốt câu này!' };
    }
    if (!(choice >= 0 && choice < 4)) {
      return { ok: false, msg: 'Đáp án không hợp lệ' };
    }
    const elapsedDraw = Math.max(0, Math.min(DRAW_MS, nowMs - drawAt));
    const stageDur = DRAW_MS / 4;
    const stage = Math.max(0, Math.min(3, Math.floor(elapsedDraw / stageDur)));
    const sec12 = Math.max(0, Math.min(12, (elapsedDraw / DRAW_MS) * 12));

    this.myAnswers[qNum] = {
      choice,
      sec12,
      stage,
      lens: this.lensUsedQuestion === qNum,
      at: nowMs,
    };
    this.saveDayStorage();
    // Gửi sớm kết quả câu qNum + điểm đã tính trước lên RTDB (chưa cập nhật this.myScore trên UI cho tới revealAt)
    // Nhờ đó chỉ ghi 1 lần/câu và mọi máy đều có sẵn điểm mới trước khi mở bảng xếp hạng
    this.syncMyScoreToRtdb({ qNum, choice, targetQ: qNum });
    return { ok: true };
  }

  private getRoomEmoCountsForQuestion(qIdx: number): number[] {
    const sum = this.emoQ === qIdx ? this.myEmoCounts.slice() : [0, 0, 0, 0, 0];
    const myUid = this.getMyUid();
    for (const [uid, rp] of Object.entries(this.rtdbPlayers)) {
      if (!uid || uid === myUid || !rp || !rp.em || rp.em.q !== qIdx || !Array.isArray(rp.em.c)) continue;
      for (let i = 0; i < 5; i++) {
        sum[i] += Math.max(0, Math.floor(Number(rp.em.c[i]) || 0));
      }
    }
    return sum;
  }

  private onEmoBroadcastTick() {
    if (this.sockets.size === 0) return;
    const nowMs = this.getServerNow();
    const { startAt, phase } = this.getSchedule(nowMs);
    if (phase !== 'live' || startAt <= 0 || nowMs < startAt) return;

    const elapsed = nowMs - startAt;
    const qIdx = Math.floor(elapsed / QUESTION_CYCLE_MS) + 1;
    if (qIdx < 1 || qIdx > TOTAL_QUESTIONS) return;

    if (this.emoQ !== qIdx) {
      this.emoQ = qIdx;
      this.myEmoCounts = [0, 0, 0, 0, 0];
      this.lastBroadcastEmoCounts = [0, 0, 0, 0, 0];
    }

    const totalSum = this.getRoomEmoCountsForQuestion(qIdx);
    const delta = totalSum.map((v, i) => Math.max(0, v - (this.lastBroadcastEmoCounts[i] || 0)));
    if (!delta.some((x) => x > 0)) return;

    this.lastBroadcastEmoCounts = totalSum.slice();
    for (const ws of this.sockets) {
      ws._deliver({ t: 'emo', d: delta, s: totalSum, serverNow: nowMs });
    }
  }

  private onEngineTick() {
    const nowMs = this.getServerNow();
    for (const ws of this.sockets) {
      this.tickSingleSocket(ws, nowMs, false);
    }
  }

  private computeRealVoteCountsForQuestion(qNum: number): number[] {
    const counts = [0, 0, 0, 0];
    const myAns = this.myAnswers[qNum];
    if (myAns && myAns.choice >= 0 && myAns.choice < 4) {
      counts[myAns.choice]++;
    }
    const myUid = this.getMyUid();
    for (const [uid, rp] of Object.entries(this.rtdbPlayers)) {
      if (!uid || uid === myUid || !rp) continue;
      const recordedChoice =
        rp.a && typeof rp.a[qNum] === 'number'
          ? rp.a[qNum]
          : rp.q === qNum && typeof rp.c === 'number'
            ? rp.c
            : -1;
      if (recordedChoice >= 0 && recordedChoice < 4) {
        counts[recordedChoice]++;
      }
    }
    return counts;
  }

  private buildRevealPayload(qNum: number, qStart: number, nowMs: number) {
    const qDef = this.questions[qNum - 1];
    this.recomputeScoresUpTo(qNum);
    const { board, delta } = this.updateLeaderboardRank(qNum);
    // Chỉ đồng bộ RTDB nếu câu này chưa được sync lúc chốt (ví dụ bỏ qua câu khi đang có streak) hoặc RTDB chưa khớp điểm
    this.syncMyScoreToRtdb({ targetQ: qNum });
    this.saveDayStorage();

    // Tính tỷ lệ chọn 4 đáp án A, B, C, D chỉ từ người chơi thật
    const counts = this.computeRealVoteCountsForQuestion(qNum);
    const totalVotes = counts[0] + counts[1] + counts[2] + counts[3];
    const pct = totalVotes > 0 ? counts.map((c) => Math.round((c / totalVotes) * 100)) : [0, 0, 0, 0];
    const fooled = totalVotes > 0 ? Math.max(0, Math.min(100, 100 - pct[qDef.ok])) : 0;

    // Tính điểm cộng/trừ câu này của người chơi
    let res: 'ok' | 'no' | 'none' = 'none';
    let gain = 0;
    const myAns = this.myAnswers[qNum];
    const usedLens = this.lensUsedQuestion === qNum || !!myAns?.lens;
    if (myAns && typeof myAns.choice === 'number') {
      const [g, l] = TIER_PTS(myAns.sec12);
      if (myAns.choice === qDef.ok) {
        res = 'ok';
        const prevStreak = Math.max(0, this.myStreak - 1);
        const mult = 1 + 0.1 * Math.min(prevStreak, 5);
        gain = Math.round(g * mult * (usedLens ? 0.5 : 1));
      } else {
        res = 'no';
        gain = usedLens ? 0 : l;
      }
    }

    const top = board.slice(0, 3).map((r) => ({ rank: r.rank, name: r.name, score: r.score }));
    this.lastDeliveredRevealSig = `${qNum}|${board.length}|${this.myRank}|${delta}|${pct.join(',')}|${top.map((r) => `${r.rank}:${r.name}:${r.score}`).join(';')}`;

    return {
      t: 'reveal',
      serverNow: nowMs,
      n: qNum,
      ok: qDef.ok,
      opts: qDef.opts,
      res,
      picked: myAns ? { choice: myAns.choice, lens: usedLens } : null,
      lens: usedLens,
      pct,
      lure: qDef.lure,
      fooled,
      gain,
      score: this.myScore,
      rank: this.myRank,
      delta,
      streak: this.myStreak,
      total: board.length,
      why: qDef.why,
      quip: qDef.quip,
      nextAt: qStart + QUESTION_CYCLE_MS,
      top,
    };
  }

  private buildFinalPayload(nowMs: number, syncRtdb = true) {
    this.recomputeScoresUpTo(TOTAL_QUESTIONS);
    const { board } = this.updateLeaderboardRank(TOTAL_QUESTIONS);
    if (syncRtdb) {
      this.syncMyScoreToRtdb({ targetQ: TOTAL_QUESTIONS });
      this.saveDayStorage();
    }

    const hist: Array<'ok' | 'no' | 'none'> = [];
    const review: any[] = [];
    let answered = 0;
    let correct = 0;

    for (let q = 1; q <= TOTAL_QUESTIONS; q++) {
      const qDef = this.questions[q - 1];
      const ans = this.myAnswers[q];
      let res: 'ok' | 'no' | 'none' = 'none';
      if (ans && typeof ans.choice === 'number') {
        answered++;
        if (ans.choice === qDef.ok) {
          res = 'ok';
          correct++;
        } else {
          res = 'no';
        }
      }
      hist.push(res);

      // Tỷ lệ bị lừa thực tế của câu q từ người chơi thật
      const counts = this.computeRealVoteCountsForQuestion(q);
      const totalVotes = counts[0] + counts[1] + counts[2] + counts[3];
      const okPct = totalVotes > 0 ? Math.round((counts[qDef.ok] / totalVotes) * 100) : 0;
      const fooledPct = totalVotes > 0 ? Math.max(0, Math.min(100, 100 - okPct)) : 0;
      review.push({
        n: q,
        ok: qDef.ok,
        pick: ans ? ans.choice : -1,
        res,
        pct: fooledPct,
        why: qDef.why,
        quip: qDef.quip,
      });
    }

    const fruitReward =
      answered > 0
        ? (this.myRank === 1
            ? 1000
            : this.myRank <= 3
              ? 600
              : this.myRank <= 10
                ? 300
                : 100) +
          correct * (this.myRank === 1 ? 20 : this.myRank <= 3 ? 15 : 10)
        : 0;

    // Lưu phần thưởng Fruit chờ nhận cho /api/draw/claim
    try {
      const claimKey = `ttc_draw_claimed_${this.currentDay}`;
      if (localStorage.getItem(claimKey) !== '1' && fruitReward > 0) {
        localStorage.setItem(
          `ttc_draw_pending_reward_${this.currentDay}`,
          JSON.stringify({
            day: this.currentDay,
            fruit: fruitReward,
            coupon: fruitReward,
            rank: this.myRank,
            score: this.myScore,
          }),
        );
      }
    } catch {}

    const top = board.slice(0, 10).map((r) => ({ rank: r.rank, name: r.name, score: r.score }));
    this.lastDeliveredFinalSig = `${board.length}|${this.myRank}|${fruitReward}|${top.map((r) => `${r.rank}:${r.name}:${r.score}`).join(';')}|${review.map((r) => r.pct).join(',')}`;

    return {
      t: 'final',
      serverNow: nowMs,
      total: board.length,
      total_q: TOTAL_QUESTIONS,
      me: {
        score: this.myScore,
        rank: this.myRank,
        total: TOTAL_QUESTIONS,
        answered,
        correct,
        champion: this.myRank === 1,
        fruit: fruitReward,
        coupon: fruitReward,
        money: fruitReward,
      },
      reward: {
        fruit: fruitReward,
        coupon: fruitReward,
        money: fruitReward,
      },
      top,
      hist,
      review,
    };
  }

  private getSocketSyncState(ws: any) {
    let st = this.socketStates.get(ws);
    if (!st) {
      st = {
        sentQuestionIdx: 0,
        sentStages: {},
        revealedQuestions: new Set<number>(),
        finalSent: false,
      };
      this.socketStates.set(ws, st);
    }
    return st;
  }

  private tickSingleSocket(ws: any, nowMs: number, isInitialSync: boolean) {
    const { dayStr, startAt } = this.getSchedule(nowMs);
    this.loadDayStorage(dayStr);
    if (startAt <= 0) return;
    const sockState = this.getSocketSyncState(ws);

    if (nowMs < startAt) {
      // Đang ở sảnh chờ: chỉ làm mới số người thật mỗi 15 giây khi người chơi thực sự đang xem giao diện
      if (this.isUiVisible() && Date.now() - this.lastPlayersFetchAt >= 15000) {
        void this.fetchPlayersSnapshot(dayStr, false);
      }
      const count = this.getCombinedLeaderboard().length;
      if (isInitialSync || sockState.lastLobbyCount !== count) {
        sockState.lastLobbyCount = count;
        ws._deliver({
          t: 'lobby',
          serverNow: nowMs,
          q0: startAt,
          startAt,
          count,
        });
      }
      return;
    }

    const elapsed = nowMs - startAt;
    if (elapsed >= MATCH_DURATION_MS) {
      // Đã xong cả 20 câu -> Chụp 1 lần dữ liệu tổng kết cuối (giãn nhịp ngẫu nhiên để tránh nghẽn đồng loạt)
      if (!this.finalSnapshotFetched && (this.isUiVisible() || this.hasAnyAnswers())) {
        this.finalSnapshotFetched = true;
        if (isInitialSync) {
          void this.fetchPlayersSnapshot(dayStr, true);
        } else {
          if (this.finalSnapshotTimer) clearTimeout(this.finalSnapshotTimer);
          this.finalSnapshotTimer = setTimeout(() => {
            this.finalSnapshotTimer = null;
            if (this.currentDay === dayStr) {
              void this.fetchPlayersSnapshot(dayStr, true);
            }
          }, 200 + Math.floor(Math.random() * 1400));
        }
      }
      // Gửi bảng tổng kết
      if (isInitialSync) {
        // Nạp lại dữ liệu nhóm nét vẽ cho S.log để mục "Xem lại từng cú lừa" có đủ hình SVG
        for (let q = 1; q <= TOTAL_QUESTIONS; q++) {
          const qDef = this.questions[q - 1];
          const qStart = startAt + (q - 1) * QUESTION_CYCLE_MS;
          const drawAt = qStart + PREP_MS;
          const deadline = drawAt + DRAW_MS;
          ws._deliver({
            t: 'q',
            serverNow: nowMs,
            n: q,
            total: TOTAL_QUESTIONS,
            opts: qDef.opts,
            prepAt: qStart,
            drawAt,
            deadline,
            lensUsed: this.lensUsedQuestion > 0,
          });
          for (let s = 1; s <= 4; s++) {
            const st = qDef.stages[s - 1];
            ws._deliver({
              t: 'stage',
              n: q,
              s,
              at: drawAt + ((s - 1) * DRAW_MS) / 4,
              cam: st.cam,
              art: st.art,
              z: st.z,
            });
          }
        }
      }
      if (isInitialSync || !sockState.finalSent) {
        sockState.finalSent = true;
        ws._deliver(this.buildFinalPayload(nowMs));
      }
      return;
    }

    // Đang ở câu qNum (1..20) — chặn nhảy lùi câu nếu đồng hồ HTTP Date lệch nhẹ < 1s
    const rawQNum = Math.min(TOTAL_QUESTIONS, Math.floor(elapsed / QUESTION_CYCLE_MS) + 1);
    const qNum =
      sockState.sentQuestionIdx > 0 && rawQNum < sockState.sentQuestionIdx
        ? sockState.sentQuestionIdx
        : rawQNum;
    const qDef = this.questions[qNum - 1];
    const qStart = startAt + (qNum - 1) * QUESTION_CYCLE_MS;
    const drawAt = qStart + PREP_MS;
    const deadline = drawAt + DRAW_MS;
    const revealAt = deadline + REVEAL_WAIT_MS;

    // Nếu vừa sang câu mới hoặc socket mới vào phòng
    if (isInitialSync || sockState.sentQuestionIdx !== qNum) {
      if (qNum > 1) {
        this.recomputeScoresUpTo(qNum - 1);
      }
      sockState.sentQuestionIdx = qNum;
      const myAns = this.myAnswers[qNum];
      const usedLensThisQ = this.lensUsedQuestion === qNum;
      const usedLensBefore = this.lensUsedQuestion > 0 && this.lensUsedQuestion < qNum;

      ws._deliver({
        t: 'q',
        serverNow: nowMs,
        n: qNum,
        total: TOTAL_QUESTIONS,
        opts: qDef.opts,
        prepAt: qStart,
        drawAt,
        deadline,
        picked: myAns ? { choice: myAns.choice, lens: usedLensThisQ } : null,
        lens: usedLensThisQ,
        lensUsed: usedLensBefore,
        me: {
          score: this.myScore,
          rank: this.myRank,
          streak: this.myStreak,
        },
      });
    }

    // Phát các giai đoạn nét vẽ (Stage 1..4) khi tới giờ
    if (nowMs >= drawAt - 200) {
      const stageDur = DRAW_MS / 4;
      const currentMaxStage = Math.min(4, Math.max(1, Math.floor((nowMs - drawAt) / stageDur) + 1));
      const alreadySent = isInitialSync ? 0 : sockState.sentStages[qNum] || 0;
      for (let s = alreadySent + 1; s <= currentMaxStage; s++) {
        const st = qDef.stages[s - 1];
        const stageAt = drawAt + (s - 1) * stageDur;
        ws._deliver({
          t: 'stage',
          serverNow: nowMs,
          n: qNum,
          s,
          at: stageAt,
          cam: st.cam,
          art: st.art,
          z: st.z,
        });
      }
      sockState.sentStages[qNum] = Math.max(sockState.sentStages[qNum] || 0, currentMaxStage);
    }

    // Chụp dữ liệu người chơi tại các câu mốc (1, 4, 8, 12, 16, 20) kèm giãn nhịp ngẫu nhiên để giảm tải đọc đồng loạt
    if (
      this.isUiVisible() &&
      nowMs >= deadline + 350 &&
      (qNum === 1 || qNum % 4 === 0 || qNum === TOTAL_QUESTIONS) &&
      !this.fetchedRevealQuestions.has(qNum)
    ) {
      this.fetchedRevealQuestions.add(qNum);
      if (this.snapshotJitterTimer) clearTimeout(this.snapshotJitterTimer);
      this.snapshotJitterTimer = setTimeout(() => {
        this.snapshotJitterTimer = null;
        if (this.currentDay === dayStr && this.isUiVisible()) {
          void this.fetchPlayersSnapshot(dayStr, true);
        }
      }, 100 + Math.floor(Math.random() * 1000));
    }

    // Tới pha công bố đáp án câu qNum
    if (nowMs >= revealAt) {
      if (isInitialSync || !sockState.revealedQuestions.has(qNum)) {
        sockState.revealedQuestions.add(qNum);
        ws._deliver(this.buildRevealPayload(qNum, qStart, nowMs));
      }
    }
  }

  // Xử lý các request fetch('/api/draw/...') từ cả draw-v4.js và live-v2.js
  public async handleFetch(url: string, init?: RequestInit): Promise<Response> {
    const nowMs = this.getServerNow();
    const { dayStr, startAt, endAt, regOpenAt, phase, isAdminOverride } = this.getSchedule(nowMs);
    this.loadDayStorage(dayStr);

    const jsonRes = (obj: any, status = 200) =>
      new Response(JSON.stringify(obj), {
        status,
        headers: { 'content-type': 'application/json' },
      });

    if (url.indexOf('/api/draw/state') >= 0) {
      const reg = this.isRegistered(dayStr);
      return jsonRes({
        enabled: true,
        serverNow: nowMs,
        day: dayStr,
        startAt,
        endAt,
        regOpenAt,
        phase,
        registered: reg,
        eligible: true,
        adminOverride: !!isAdminOverride,
      });
    }

    if (url.indexOf('/api/draw/register') >= 0) {
      if (!this.isLoggedIn()) {
        return jsonRes(
          {
            ok: false,
            error: 'vui lòng đăng nhập tài khoản để tham gia',
          },
          401,
        );
      }
      if (!this.customStartAt && (phase === 'ended' || phase === 'off')) {
        return jsonRes(
          {
            ok: false,
            error: phase === 'ended' ? 'sự kiện hôm nay đã kết thúc' : 'chưa tới giờ mở đăng ký',
          },
          400,
        );
      }
      this.setRegistered(dayStr, true);
      this.syncMyScoreToRtdb();
      return jsonRes({
        ok: true,
        registered: true,
        day: dayStr,
        startAt,
        serverNow: nowMs,
      });
    }

    if (url.indexOf('/api/draw/answer') >= 0) {
      if (!this.isLoggedIn()) {
        return jsonRes({ ok: false, msg: 'Vui lòng đăng nhập để tham gia sự kiện.' }, 401);
      }
      let body: any = {};
      try {
        if (init?.body && typeof init.body === 'string') {
          body = JSON.parse(init.body);
        }
      } catch {}
      const n = Number(body.n);
      if (body.lens) {
        const res = this.handleUseLens(n, nowMs);
        return jsonRes({ ok: res.ok, msg: res.msg });
      }
      const res = this.handleLockAnswer(n, Number(body.choice), nowMs);
      return jsonRes({ ok: res.ok, msg: res.msg });
    }

    if (url.indexOf('/api/draw/claim') >= 0) {
      if (!this.isLoggedIn() || this.customStartAt > 0) {
        return jsonRes({ applied: false });
      }
      if (this.claimInFlight) {
        const res = await this.claimInFlight;
        return jsonRes(
          res.applied
            ? { applied: true, fruit: res.fruit, coupon: res.fruit, money: res.fruit }
            : { applied: false },
        );
      }
      const runClaim = async (): Promise<{ applied: boolean; fruit: number }> => {
        try {
          const candidateSet = new Set<string>();
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (!k || !k.startsWith('ttc_draw_pending_reward_')) continue;
            const targetDay = k.slice('ttc_draw_pending_reward_'.length);
            if (localStorage.getItem(`ttc_draw_claimed_${targetDay}`) === '1') {
              localStorage.removeItem(k);
              continue;
            }
            if (/^\d{4}-\d{2}-\d{2}(?:_adm_[A-Za-z0-9_]+)?$/.test(targetDay)) {
              candidateSet.add(targetDay);
            }
          }

          if (
            this.currentDay &&
            endAt > 0 &&
            nowMs >= endAt &&
            this.hasAnyAnswers() &&
            localStorage.getItem(`ttc_draw_claimed_${this.currentDay}`) !== '1' &&
            /^\d{4}-\d{2}-\d{2}(?:_adm_[A-Za-z0-9_]+)?$/.test(this.currentDay)
          ) {
            candidateSet.add(this.currentDay);
          }

          const candidateDays = Array.from(candidateSet).slice(0, 7);
          if (candidateDays.length === 0) {
            return { applied: false, fruit: 0 };
          }

          // Đảm bảo đáp án câu cuối đã đồng bộ xong lên RTDB trước khi Worker chấm điểm
          if (this.currentDay && candidateSet.has(this.currentDay) && this.hasAnyAnswers()) {
            await this.syncMyScoreToRtdb({ targetQ: TOTAL_QUESTIONS, force: true });
          }

          const apiRes = await claimDrawRewardsApi(candidateDays);
          if (!apiRes || !apiRes.ok) {
            return { applied: false, fruit: 0 };
          }

          const claimedSet = new Set<string>(
            Array.isArray(apiRes.claimedDays) ? apiRes.claimedDays : [],
          );
          for (const d of candidateDays) {
            if (claimedSet.has(d) || d !== this.currentDay || (endAt > 0 && nowMs >= endAt + 15000)) {
              localStorage.setItem(`ttc_draw_claimed_${d}`, '1');
              localStorage.removeItem(`ttc_draw_pending_reward_${d}`);
            }
          }

          const totalFruit = Math.max(0, Math.round(Number(apiRes.fruit) || 0));
          if (!apiRes.applied || totalFruit <= 0) {
            return { applied: false, fruit: 0 };
          }

          try {
            grantTrustedFruit(totalFruit, 'draw_reward');
            (ttcCloud as any)?.bridge?.playSound?.('cash');
          } catch {}
          return { applied: true, fruit: totalFruit };
        } catch {
          return { applied: false, fruit: 0 };
        }
      };

      this.claimInFlight = runClaim().finally(() => {
        this.claimInFlight = null;
      });
      const result = await this.claimInFlight;
      if (!result.applied || result.fruit <= 0) {
        return jsonRes({ applied: false });
      }
      return jsonRes({
        applied: true,
        fruit: result.fruit,
        coupon: result.fruit,
        money: result.fruit,
      });
    }

    return jsonRes({ ok: true });
  }

  // Đồng bộ thẻ #hud cho draw-v4.js placeChip() để chip đếm ngược nằm gọn bên dưới thanh HUD của Tiệm Bán Trái Cây
  private initHudBridge() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const syncHudId = () => {
      if (document.hidden || document.getElementById('hud')) return;
      const shopHud = document.querySelector('header.shop-hud') as HTMLElement | null;
      if (shopHud && !shopHud.id) {
        shopHud.id = 'hud';
      }
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', syncHudId);
    } else {
      syncHudId();
    }
    setInterval(syncHudId, 1000);

    // Lắng nghe sự kiện netco:event-pause từ draw-v4.js khi mở/thu nhỏ/đóng khung sự kiện
    window.addEventListener('netco:event-pause', (ev: any) => {
      try {
        (window as any).__TTC_EVENT_PAUSED = !!(ev && ev.detail && ev.detail.on);
      } catch {}
    });

    // Lắng nghe sự kiện netco-wallet-refresh từ draw-v4.js khi nhận thưởng
    window.addEventListener('netco-wallet-refresh', () => {
      try {
        (ttcCloud as any)?.bridge?.refreshUI?.();
      } catch {}
    });
  }

  private initFetchInterceptor() {
    if (typeof window === 'undefined' || !window.fetch) return;
    const origFetch = window.fetch.bind(window);
    const self = this;
    const wrappedFetch = function (input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
      const url =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.href
            : (input && (input as Request).url) || '';
      const isWorkerUrl = Boolean(WORKER_API_BASE && url.startsWith(WORKER_API_BASE));
      const isCrossOrigin =
        /^https?:\/\//i.test(url) &&
        typeof window !== 'undefined' &&
        window.location?.origin &&
        !url.startsWith(window.location.origin);
      if (!isWorkerUrl && !isCrossOrigin && url.indexOf('/api/draw/') >= 0) {
        return self.handleFetch(url, init);
      }
      return origFetch(input as any, init);
    };
    try {
      Object.defineProperty(window, 'fetch', {
        value: wrappedFetch,
        configurable: true,
        writable: true,
      });
    } catch {
      try {
        (window as any).fetch = wrappedFetch;
      } catch {}
    }
  }

  // Chỉ cho phép Admin kiểm thử nhanh trận Đuổi Hình Bắt Chữ (?drawTest=1 hoặc window.__TTC_DRAW_BRIDGE.startTestMatch())
  public startTestMatch(delaySeconds = 10) {
    if (!ttcCloud?.isCurrentUserAdmin?.()) return;
    const nowMs = this.getServerNow();
    const { dayStr } = getVnDateParts(nowMs);
    this.customStartAt = nowMs + delaySeconds * 1000;
    try {
      localStorage.removeItem(`dq-done-${dayStr}`);
      localStorage.removeItem(`dq-dismiss-${dayStr}`);
      localStorage.removeItem(`dq-dismissL-${dayStr}`);
      localStorage.removeItem(`ttc_draw_progress_${dayStr}`);
      localStorage.removeItem(`ttc_draw_claimed_${dayStr}`);
    } catch {}
    this.currentDay = '';
    this.loadDayStorage(dayStr);
    const d = (window as any).NetcoDraw;
    if (d) {
      d.closed = false;
      d.autoOpened = false;
      d.dead = false;
    }
    this.handleFetch('/api/draw/state')
      .then((r) => r.json())
      .then((st) => {
        if (d) {
          d.st = st;
          d.startAt = st.startAt;
          d.day = st.day;
        }
      })
      .catch(() => {});
  }
}

export const drawEventEngine = new DrawEventEngine();
if (typeof window !== 'undefined') {
  (window as any).__TTC_DRAW_BRIDGE = Object.freeze({
    handleFetch: (url: string, init?: RequestInit) => drawEventEngine.handleFetch(url, init),
    getServerNow: () => drawEventEngine.getServerNow(),
    setOverlayActive: (active: boolean) => drawEventEngine.setOverlayActive(active),
    attachSocket: (sock: any) => drawEventEngine.attachSocket(sock),
    detachSocket: (sock: any) => drawEventEngine.detachSocket(sock),
    onSocketClientMsg: (sock: any, msg: any) => drawEventEngine.onSocketClientMsg(sock, msg),
    startTestMatch: (delaySeconds?: number) => drawEventEngine.startTestMatch(delaySeconds),
  });
}
