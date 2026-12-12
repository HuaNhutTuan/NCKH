import React, { useState } from "react";
import { X, FlaskConical, CalendarClock, Sparkles, CheckCircle2 } from "lucide-react";
import { addDaysYMD, getTodayVN } from "../../utils/weeklyReport";

const T = {
  paper: "#F1EEE3",
  ink: "#20302C",
  inkSoft: "#5B6660",
  teal: "#1F6F63",
  tealDark: "#123F38",
  gold: "#D9A441",
  card: "#FBFAF4",
  border: "#D9D3C1",
};

interface TesterSandboxProps {
  isOpen: boolean;
  onClose: () => void;
  onSimulateBackfillYesterday: () => Promise<void>;
  onPreviewMondayModal?: () => void;
  loggingStreak?: number;
  currentWeekRecordedDays?: number;
}

export default function TesterSandbox({
  isOpen,
  onClose,
  onSimulateBackfillYesterday,
  onPreviewMondayModal,
  loggingStreak = 0,
  currentWeekRecordedDays = 0,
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
          background: T.paper,
          borderRadius: 18,
          border: `1.5px solid ${T.border}`,
          boxShadow: "0 20px 50px rgba(0,0,0,0.35)",
          overflow: "hidden",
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

        <div style={{ padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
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
        </div>
      </div>
    </div>
  );
}
