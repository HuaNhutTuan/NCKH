import React, { useState } from "react";
import {
  X,
  FlaskConical,
  CalendarClock,
  Sparkles,
  CheckCircle2,
  Landmark,
  Award,
  BellRing,
  RotateCcw,
  GraduationCap,
} from "lucide-react";
import { addDaysYMD, getTodayVN } from "../../utils/weeklyReport";
import { OECD_TOPICS } from "../../data/oecdCurriculum";

const T = {
  paper: "#F1EEE3",
  ink: "#20302C",
  inkSoft: "#5B6660",
  teal: "#1F6F63",
  tealDark: "#123F38",
  gold: "#D9A441",
  goldDark: "#8C6620",
  card: "#FBFAF4",
  border: "#D9D3C1",
};

interface BorrowingAnalytics {
  essential_borrowing_count: number;
  essential_borrowing_amount: number;
  desire_borrowing_count?: number;
  essential_positive_balance: boolean;
}

interface MilestoneSummary {
  currentWeekUnlocked: number;
  totalEarned: number;
  weeklyWinStreak: number;
}

interface JiteTopicStat {
  topic_id: number;
  title: string;
  completed: boolean;
  completed_via: "learn_tab" | "jite_assistant" | null;
  triggered_count: number;
  opened_count: number;
  completed_count: number;
}

interface JiteAnalytics {
  total_topics: number;
  completed_count: number;
  completion_percent: number;
  completed_via_learn_tab_count: number;
  completed_via_jite_count: number;
  topics: Record<string, JiteTopicStat>;
}

interface TesterSandboxProps {
  isOpen: boolean;
  onClose: () => void;
  onSimulateBackfillYesterday: () => Promise<void>;
  onSimulateBorrowingEssential?: () => Promise<void>;
  onSimulateBorrowingDesire?: () => Promise<void>;
  borrowingAnalytics?: BorrowingAnalytics;
  onPreviewMondayModal?: () => void;
  loggingStreak?: number;
  currentWeekRecordedDays?: number;
  onSimulateFullWeekMilestones?: () => Promise<void> | void;
  onTestSevenDayToast?: () => void;
  onResetMilestones?: () => Promise<void> | void;
  milestoneSummary?: MilestoneSummary;
  jiteAnalytics?: JiteAnalytics;
  onTriggerJiteTopic?: (topicId: number) => void;
  onResetJiteAnalytics?: () => void;
}

export default function TesterSandbox({
  isOpen,
  onClose,
  onSimulateBackfillYesterday,
  onSimulateBorrowingEssential,
  onSimulateBorrowingDesire,
  borrowingAnalytics,
  onPreviewMondayModal,
  loggingStreak = 0,
  currentWeekRecordedDays = 0,
  onSimulateFullWeekMilestones,
  onTestSevenDayToast,
  onResetMilestones,
  milestoneSummary,
  jiteAnalytics,
  onTriggerJiteTopic,
  onResetJiteAnalytics,
}: TesterSandboxProps) {
  const [busy, setBusy] = useState(false);
  const [resultMsg, setResultMsg] = useState("");

  if (!isOpen) return null;

  const todayVN = getTodayVN();
  const yesterdayVN = addDaysYMD(todayVN, -1);

  async function handleBackfill() {
    if (busy) return;
    setBusy(true);
    setResultMsg("");
    try {
      await onSimulateBackfillYesterday();
      setResultMsg(
        `Đã tạo giao dịch 45.000đ với transaction_date = ${yesterdayVN} (hôm qua) và logged_date = ${todayVN} (hôm nay).`
      );
    } catch (err: any) {
      setResultMsg(`Lỗi: ${err?.message || "Không thể tạo giao dịch giả lập."}`);
    } finally {
      setBusy(false);
    }
  }

  async function handleSimBorrow(kind: "need" | "want") {
    if (busy) return;
    setBusy(true);
    setResultMsg("");
    try {
      if (kind === "need" && onSimulateBorrowingEssential) {
        await onSimulateBorrowingEssential();
        setResultMsg("Đã tạo giao dịch giả lập Vay mượn · Thiết yếu (50.000đ - Ăn uống hàng ngày).");
      } else if (kind === "want" && onSimulateBorrowingDesire) {
        await onSimulateBorrowingDesire();
        setResultMsg("Đã tạo giao dịch giả lập Vay mượn · Mong muốn (45.000đ - Ăn vặt / Trà sữa).");
      }
    } catch (err: any) {
      setResultMsg(`Lỗi: ${err?.message || "Không thể tạo giao dịch vay giả lập."}`);
    } finally {
      setBusy(false);
    }
  }

  async function handleSimFullWeekMilestones() {
    if (busy || !onSimulateFullWeekMilestones) return;
    setBusy(true);
    setResultMsg("");
    try {
      await onSimulateFullWeekMilestones();
      onClose();
    } catch (err: any) {
      setResultMsg(`Lỗi: ${err?.message || "Không thể giả lập bộ 5 huy hiệu tuần."}`);
    } finally {
      setBusy(false);
    }
  }

  async function handleResetMilestones() {
    if (busy || !onResetMilestones) return;
    setBusy(true);
    setResultMsg("");
    try {
      await onResetMilestones();
      setResultMsg("Đã xóa toàn bộ lịch sử huy hiệu tuần (reset về 0) để test lại từ đầu.");
    } catch (err: any) {
      setResultMsg(`Lỗi: ${err?.message || "Không thể reset tủ huy hiệu."}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tester Sandbox"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9998,
        backgroundColor: "rgba(0, 0, 0, 0.72)",
        backdropFilter: "blur(4px)",
        WebkitBackdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 390,
          maxHeight: "90vh",
          background: T.paper,
          borderRadius: 18,
          border: `1.5px solid ${T.border}`,
          boxShadow: "0 20px 50px rgba(0,0,0,0.35)",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          style={{
            background: T.tealDark,
            color: "#F1EEE3",
            padding: "13px 16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <FlaskConical size={18} color={T.gold} />
            <span style={{ fontWeight: 700, fontSize: 14.5, fontFamily: "'Space Grotesk', sans-serif" }}>
              Tester Sandbox (QA)
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng Tester Sandbox"
            style={{
              background: "rgba(255,255,255,0.12)",
              border: "none",
              color: "#F1EEE3",
              borderRadius: 8,
              width: 28,
              height: 28,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <X size={16} />
          </button>
        </div>

        <div
          className="loc-scroll"
          style={{
            padding: 14,
            display: "flex",
            flexDirection: "column",
            gap: 10,
            overflowY: "auto",
            overscrollBehavior: "contain",
          }}
        >
          <div
            style={{
              background: T.card,
              border: `1px solid ${T.border}`,
              borderRadius: 12,
              padding: "10px 12px",
              fontSize: 12,
              color: T.ink,
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 8,
            }}
          >
            <div>
              <div style={{ color: T.inkSoft, fontSize: 10.5 }}>Ghi chép tuần này (logged_date)</div>
              <div style={{ fontWeight: 700, fontSize: 15, color: T.tealDark, marginTop: 2 }}>
                {currentWeekRecordedDays}/7 ngày
              </div>
            </div>
            <div>
              <div style={{ color: T.inkSoft, fontSize: 10.5 }}>Chuỗi liên tục (Streak)</div>
              <div style={{ fontWeight: 700, fontSize: 15, color: T.tealDark, marginTop: 2 }}>
                {loggingStreak} ngày
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleBackfill}
            disabled={busy}
            className="btn-gold"
            style={{
              width: "100%",
              padding: "11px 14px",
              borderRadius: 12,
              border: "none",
              background: T.gold,
              color: T.ink,
              fontSize: 13,
              fontWeight: 700,
              cursor: busy ? "wait" : "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 7,
            }}
          >
            <CalendarClock size={16} />
            <span>{busy ? "Đang tạo giao dịch..." : "Giả lập ghi bù giao dịch hôm qua"}</span>
          </button>

          {onPreviewMondayModal && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onPreviewMondayModal();
              }}
              style={{
                width: "100%",
                padding: "10px 14px",
                borderRadius: 12,
                border: `1px solid ${T.teal}`,
                background: T.card,
                color: T.tealDark,
                fontSize: 12.5,
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
            >
              <Sparkles size={15} color={T.gold} />
              <span>Xem thử Pop-up Sáng Thứ 2</span>
            </button>
          )}

          {/* Nhóm nút Test Mục 3.2 (Khen thưởng cột mốc tuần) */}
          {(onSimulateFullWeekMilestones || onTestSevenDayToast || onResetMilestones) && (
            <div
              style={{
                background: T.card,
                border: `1.5px solid rgba(217, 164, 65, 0.55)`,
                borderRadius: 12,
                padding: "10px 12px",
                display: "flex",
                flexDirection: "column",
                gap: 7,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 6,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 11.5,
                    fontWeight: 700,
                    color: T.tealDark,
                  }}
                >
                  <Award size={14} color={T.goldDark} />
                  <span>Test Mục 3.2 (Khen thưởng cột mốc tuần)</span>
                </div>
                {milestoneSummary && (
                  <span style={{ fontSize: 10, fontWeight: 700, color: T.goldDark }}>
                    {milestoneSummary.totalEarned} lượt · {milestoneSummary.weeklyWinStreak}w
                  </span>
                )}
              </div>

              {onSimulateFullWeekMilestones && (
                <button
                  type="button"
                  onClick={handleSimFullWeekMilestones}
                  disabled={busy}
                  style={{
                    width: "100%",
                    padding: "9px 10px",
                    borderRadius: 10,
                    border: `1px solid ${T.gold}`,
                    background: `linear-gradient(135deg, ${T.tealDark}, ${T.teal})`,
                    color: "#FDE68A",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: busy ? "wait" : "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                  }}
                >
                  <Sparkles size={14} color={T.gold} />
                  <span>Giả lập đạt trọn bộ 5 huy hiệu tuần</span>
                </button>
              )}

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7 }}>
                {onTestSevenDayToast && (
                  <button
                    type="button"
                    onClick={() => {
                      onTestSevenDayToast();
                      setResultMsg("Đã bắn Toast chúc mừng chạm mốc 7/7 ngày (tự ẩn sau 4 giây).");
                    }}
                    style={{
                      padding: "9px 8px",
                      borderRadius: 10,
                      border: `1px solid rgba(31, 111, 99, 0.35)`,
                      background: "rgba(31, 111, 99, 0.1)",
                      color: T.tealDark,
                      fontSize: 11.5,
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 5,
                      textAlign: "center",
                    }}
                  >
                    <BellRing size={13} color={T.teal} />
                    <span>Test Toast chạm mốc 7/7 ngày</span>
                  </button>
                )}
                {onResetMilestones && (
                  <button
                    type="button"
                    onClick={handleResetMilestones}
                    disabled={busy}
                    style={{
                      padding: "9px 8px",
                      borderRadius: 10,
                      border: "1px solid rgba(174, 76, 59, 0.35)",
                      background: "rgba(174, 76, 59, 0.08)",
                      color: "#9A3412",
                      fontSize: 11.5,
                      fontWeight: 700,
                      cursor: busy ? "wait" : "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 5,
                      textAlign: "center",
                    }}
                  >
                    <RotateCcw size={13} />
                    <span>Reset tủ huy hiệu</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Nhóm nút Test Mục 2.6 (Vay mượn) */}
          {(onSimulateBorrowingEssential || onSimulateBorrowingDesire) && (
            <div
              style={{
                background: T.card,
                border: `1px solid ${T.border}`,
                borderRadius: 12,
                padding: "10px 12px",
                display: "flex",
                flexDirection: "column",
                gap: 7,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, fontWeight: 700, color: T.tealDark }}>
                <Landmark size={14} color="#EA580C" />
                <span>Test Mục 2.6 (Vay mượn)</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7 }}>
                {onSimulateBorrowingEssential && (
                  <button
                    type="button"
                    onClick={() => handleSimBorrow("need")}
                    disabled={busy}
                    style={{
                      padding: "9px 8px",
                      borderRadius: 10,
                      border: "1px solid #FED7AA",
                      background: "#FFF7ED",
                      color: "#C2410C",
                      fontSize: 11.5,
                      fontWeight: 700,
                      cursor: busy ? "wait" : "pointer",
                      textAlign: "center",
                    }}
                  >
                    Giả lập vay mục đích Thiết yếu
                  </button>
                )}
                {onSimulateBorrowingDesire && (
                  <button
                    type="button"
                    onClick={() => handleSimBorrow("want")}
                    disabled={busy}
                    style={{
                      padding: "9px 8px",
                      borderRadius: 10,
                      border: "1px solid #DDD6FE",
                      background: "#EDE9FE",
                      color: "#5B21B6",
                      fontSize: 11.5,
                      fontWeight: 700,
                      cursor: busy ? "wait" : "pointer",
                      textAlign: "center",
                    }}
                  >
                    Giả lập vay mục đích Mong muốn
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Bộ 7 nút Test nhanh JITE Trợ lý Tuấn (bỏ qua giới hạn 48h) */}
          {onTriggerJiteTopic && (
            <div
              style={{
                background: T.card,
                border: `1.5px solid ${T.teal}`,
                borderRadius: 12,
                padding: "10px 12px",
                display: "flex",
                flexDirection: "column",
                gap: 7,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 6,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 11.5,
                    fontWeight: 700,
                    color: T.tealDark,
                  }}
                >
                  <GraduationCap size={14} color={T.teal} />
                  <span>Test JITE Trợ lý Tuấn (7 Chủ đề OECD/INFE)</span>
                </div>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: T.goldDark }}>
                  {jiteAnalytics?.completed_count ?? 0}/7 ({jiteAnalytics?.completion_percent ?? 0}%)
                </span>
              </div>

              <div style={{ fontSize: 10.5, color: T.inkSoft, lineHeight: 1.4 }}>
                Bỏ qua giới hạn 48 giờ để bật ngay bong bóng thoại 6 giây cạnh avatar Tuấn & kiểm tra đồng bộ sang trang Học tập.
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                {OECD_TOPICS.map((topic) => {
                  const st = jiteAnalytics?.topics?.[String(topic.id)];
                  const done = Boolean(st?.completed);
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => onTriggerJiteTopic(topic.id)}
                      style={{
                        padding: "8px 8px",
                        borderRadius: 9,
                        border: `1px solid ${done ? T.teal : T.border}`,
                        background: done ? "rgba(31, 111, 99, 0.1)" : T.paper,
                        color: T.ink,
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: "pointer",
                        textAlign: "left",
                        display: "flex",
                        flexDirection: "column",
                        gap: 2,
                      }}
                    >
                      <span style={{ color: T.tealDark }}>
                        {topic.iconSymbol} Test Chủ đề {topic.id} {done ? "✓" : ""}
                      </span>
                      <span style={{ fontSize: 10, fontWeight: 500, color: T.inkSoft }}>
                        {topic.title}
                      </span>
                    </button>
                  );
                })}
                {onResetJiteAnalytics && (
                  <button
                    type="button"
                    onClick={() => {
                      onResetJiteAnalytics();
                      setResultMsg("Đã reset tiến độ học tập 7 chủ đề & bộ đếm JITE về 0.");
                    }}
                    style={{
                      padding: "8px 8px",
                      borderRadius: 9,
                      border: "1px solid rgba(174, 76, 59, 0.35)",
                      background: "rgba(174, 76, 59, 0.08)",
                      color: "#9A3412",
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 5,
                    }}
                  >
                    <RotateCcw size={12} />
                    <span>Reset JITE & Học tập</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {resultMsg && (
            <div
              style={{
                background: "rgba(31, 111, 99, 0.1)",
                border: `1px solid rgba(31, 111, 99, 0.28)`,
                borderRadius: 10,
                padding: "9px 11px",
                fontSize: 11.5,
                lineHeight: 1.45,
                color: T.tealDark,
                display: "flex",
                alignItems: "flex-start",
                gap: 6,
              }}
            >
              <CheckCircle2 size={15} color={T.teal} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{resultMsg}</span>
            </div>
          )}

          {/* Mini Diagnostics: Log kỹ thuật Mục 2.6 */}
          <div
            style={{
              background: "#1B2925",
              color: "#E2E8F0",
              borderRadius: 10,
              padding: "9px 11px",
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
              fontSize: 11,
              lineHeight: 1.5,
            }}
          >
            <div style={{ color: T.gold, fontWeight: 700, marginBottom: 3 }}>
              Mini Diagnostics · borrowing_analytics
            </div>
            <div>essential_borrowing_count: <strong>{borrowingAnalytics?.essential_borrowing_count ?? 0}</strong></div>
            <div>
              essential_borrowing_amount:{" "}
              <strong>{(borrowingAnalytics?.essential_borrowing_amount ?? 0).toLocaleString("vi-VN")} đ</strong>
            </div>
            <div>
              essential_positive_balance:{" "}
              <strong style={{ color: borrowingAnalytics?.essential_positive_balance !== false ? "#34D399" : "#F87171" }}>
                {String(borrowingAnalytics?.essential_positive_balance ?? true)}
              </strong>
            </div>
          </div>

          {/* Mini Diagnostics: learning_and_jite_analytics */}
          {jiteAnalytics && (
            <div
              style={{
                background: "#1B2925",
                color: "#E2E8F0",
                borderRadius: 10,
                padding: "9px 11px",
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                fontSize: 10.5,
                lineHeight: 1.5,
              }}
            >
              <div style={{ color: T.gold, fontWeight: 700, marginBottom: 3 }}>
                Mini Diagnostics · learning_and_jite_analytics
              </div>
              <div>
                completion:{" "}
                <strong>
                  {jiteAnalytics.completed_count}/7 ({jiteAnalytics.completion_percent}%)
                </strong>{" "}
                | learn_tab: <strong>{jiteAnalytics.completed_via_learn_tab_count}</strong> | jite_assistant:{" "}
                <strong>{jiteAnalytics.completed_via_jite_count}</strong>
              </div>
              <div style={{ marginTop: 4, display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2px 8px" }}>
                {OECD_TOPICS.map((t) => {
                  const st = jiteAnalytics.topics?.[String(t.id)];
                  return (
                    <div key={t.id}>
                      CĐ{t.id}: T={st?.triggered_count ?? 0}/O={st?.opened_count ?? 0}/C={st?.completed_count ?? 0}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
