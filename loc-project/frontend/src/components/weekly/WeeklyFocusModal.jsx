import React, { useState } from "react";
import { CheckCircle2, Sparkles } from "lucide-react";
import WeeklyReportContent from "./WeeklyReportContent";

const T = {
  paper: "#F1EEE3",
  teal: "#1F6F63",
  tealDark: "#123F38",
  gold: "#D9A441",
  ink: "#20302C",
  inkSoft: "#5B6660",
  border: "#D9D3C1",
};

/**
 * Pop-up Sáng Thứ Hai (Focus Overlay)
 * - Phủ nền đen mờ (bg-black/75 backdrop-blur-xs)
 * - Không cho phép tắt bằng cách bấm ra ngoài hoặc vuốt xuống
 * - Chỉ đóng khi người dùng bấm nút "Đã nhận"
 */
export default function WeeklyFocusModal({
  isOpen,
  report,
  token,
  userId,
  cachedDbInsights,
  onAcknowledge,
}) {
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen || !report) return null;

  async function handleAck() {
    if (submitting) return;
    setSubmitting(true);
    try {
      await onAcknowledge(report.weekId);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Báo cáo tóm tắt tuần thông minh"
      // Không gắn onClick đóng modal trên backdrop để đảm bảo Focus Mode
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        backgroundColor: "rgba(0, 0, 0, 0.75)",
        backdropFilter: "blur(4px)",
        WebkitBackdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "14px 12px",
        overscrollBehavior: "contain",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 420,
          maxHeight: "90vh",
          background: T.paper,
          borderRadius: 20,
          border: `1.5px solid ${T.border}`,
          boxShadow: "0 24px 60px rgba(0, 0, 0, 0.45)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          animation: "modalPopIn 0.24s cubic-bezier(0.2, 0.8, 0.2, 1)",
        }}
      >
        <style>{`
          @keyframes modalPopIn {
            from { opacity: 0; transform: scale(0.95) translateY(10px); }
            to { opacity: 1; transform: scale(1) translateY(0); }
          }
          @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
        `}</style>

        {/* Banner nhỏ trên cùng */}
        <div
          style={{
            padding: "11px 16px 9px",
            borderBottom: `1px solid ${T.border}`,
            background: "#FBFAF4",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <Sparkles size={15} color={T.gold} />
            <span
              style={{
                fontSize: 12.5,
                fontWeight: 700,
                color: T.tealDark,
                fontFamily: "'Space Grotesk', sans-serif",
              }}
            >
              Chào tuần mới! Điểm lại tuần qua nhé
            </span>
          </div>
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: T.inkSoft,
              background: "#ECE8DA",
              padding: "2px 7px",
              borderRadius: 8,
            }}
          >
            Sáng Thứ 2
          </span>
        </div>

        {/* Nội dung báo cáo có thể cuộn mượt trên màn hình nhỏ */}
        <div
          className="loc-scroll"
          style={{
            padding: "12px 14px",
            overflowY: "auto",
            overscrollBehavior: "contain",
            flex: 1,
          }}
        >
          <WeeklyReportContent
            report={report}
            token={token}
            userId={userId}
            cachedDbInsights={cachedDbInsights}
            compact
          />
        </div>

        {/* Footer cố định với nút "Đã nhận" nổi bật */}
        <div
          style={{
            padding: "11px 14px calc(12px + env(safe-area-inset-bottom, 0px))",
            background: "#FBFAF4",
            borderTop: `1px solid ${T.border}`,
            flexShrink: 0,
          }}
        >
          <button
            type="button"
            onClick={handleAck}
            disabled={submitting}
            className="btn-gold"
            style={{
              width: "100%",
              padding: "13px 16px",
              borderRadius: 13,
              border: "none",
              background: `linear-gradient(135deg, ${T.gold}, #C8922A)`,
              color: "#20302C",
              fontSize: 15,
              fontWeight: 700,
              fontFamily: "'Space Grotesk', sans-serif",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              cursor: submitting ? "wait" : "pointer",
              boxShadow: "0 4px 16px rgba(217, 164, 65, 0.42)",
            }}
          >
            <CheckCircle2 size={18} strokeWidth={2.5} />
            <span>{submitting ? "Đang lưu..." : "Đã nhận"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
