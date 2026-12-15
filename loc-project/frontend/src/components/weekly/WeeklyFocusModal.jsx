import React, { useState } from "react";
import {
  CheckCircle2,
  Sparkles,
  Award,
  CalendarCheck,
  ShieldCheck,
  Wallet,
  Scale,
  PiggyBank,
  Compass,
} from "lucide-react";
import WeeklyReportContent from "./WeeklyReportContent";
import {
  MILESTONE_DEFINITIONS,
  getNewWeekStarterGoal,
} from "../../utils/weeklyMilestones";

const T = {
  paper: "#F1EEE3",
  teal: "#1F6F63",
  tealDark: "#123F38",
  gold: "#D9A441",
  goldDark: "#8C6620",
  ink: "#20302C",
  inkSoft: "#5B6660",
  border: "#D9D3C1",
  card: "#FBFAF4",
};

const ICON_MAP = {
  CalendarCheck,
  ShieldCheck,
  Wallet,
  Scale,
  PiggyBank,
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
  milestoneRecord = null,
  currentWeekMetrics = null,
  onAcknowledge,
}) {
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen || !report) return null;

  const unlockedBadges = MILESTONE_DEFINITIONS.filter(
    (def) => milestoneRecord?.milestones?.[def.id]?.unlocked
  );
  const starterGoalText = getNewWeekStarterGoal(report, currentWeekMetrics);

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
          {/* Điểm chạm 1 — Vinh danh Cột mốc tuần vừa chinh phục (hoặc Khởi động tuần mới) */}
          <div style={{ marginBottom: 11 }}>
            {unlockedBadges.length > 0 ? (
              <div
                style={{
                  background: `linear-gradient(145deg, ${T.tealDark}, #174B43)`,
                  borderRadius: 16,
                  border: `1.5px solid ${T.gold}`,
                  padding: "12px 13px",
                  color: "#F1EEE3",
                  boxShadow: "0 8px 22px rgba(18, 63, 56, 0.22)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                    marginBottom: 9,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Award size={16} color={T.gold} />
                    <span
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        fontFamily: "'Space Grotesk', sans-serif",
                        color: "#FDE68A",
                      }}
                    >
                      Cột mốc tuần vừa chinh phục
                    </span>
                  </div>
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: 700,
                      background: "rgba(217, 164, 65, 0.22)",
                      border: "1px solid rgba(217, 164, 65, 0.55)",
                      color: "#FDE68A",
                      padding: "2px 8px",
                      borderRadius: 99,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {unlockedBadges.length}/5 huy hiệu
                  </span>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                  {unlockedBadges.map((badge) => {
                    const Icon = ICON_MAP[badge.iconName] || Award;
                    return (
                      <div
                        key={badge.id}
                        style={{
                          background: "rgba(251, 250, 244, 0.09)",
                          border: "1px solid rgba(217, 164, 65, 0.35)",
                          borderRadius: 11,
                          padding: "8px 10px",
                          display: "flex",
                          alignItems: "flex-start",
                          gap: 9,
                        }}
                      >
                        <div
                          style={{
                            width: 30,
                            height: 30,
                            borderRadius: 9,
                            background: "linear-gradient(135deg, rgba(217, 164, 65, 0.3), rgba(217, 164, 65, 0.12))",
                            border: `1px solid ${T.gold}`,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "#FDE68A",
                            flexShrink: 0,
                          }}
                        >
                          <Icon size={15} />
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 6,
                              flexWrap: "wrap",
                            }}
                          >
                            <span
                              style={{
                                fontSize: 12.2,
                                fontWeight: 700,
                                color: "#FFFFFF",
                                fontFamily: "'Space Grotesk', sans-serif",
                              }}
                            >
                              {badge.title}
                            </span>
                            <span
                              style={{
                                fontSize: 9.8,
                                fontWeight: 700,
                                color: "#FDE68A",
                                background: "rgba(217, 164, 65, 0.22)",
                                padding: "1px 6px",
                                borderRadius: 6,
                              }}
                            >
                              {badge.shortBadge}
                            </span>
                          </div>
                          <div
                            style={{
                              fontSize: 11.2,
                              lineHeight: 1.4,
                              color: "rgba(241, 238, 227, 0.9)",
                              marginTop: 2,
                            }}
                          >
                            {badge.affirmation}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div
                style={{
                  background: "linear-gradient(135deg, rgba(217, 164, 65, 0.16), rgba(31, 111, 99, 0.08))",
                  border: `1.5px solid rgba(217, 164, 65, 0.5)`,
                  borderRadius: 15,
                  padding: "11px 13px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 13,
                    fontWeight: 700,
                    color: T.tealDark,
                    fontFamily: "'Space Grotesk', sans-serif",
                    marginBottom: 4,
                  }}
                >
                  <Compass size={16} color={T.goldDark} />
                  <span>Khởi động tuần mới</span>
                </div>
                <div style={{ fontSize: 12, lineHeight: 1.45, color: T.ink }}>
                  {starterGoalText}
                </div>
              </div>
            )}
          </div>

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
