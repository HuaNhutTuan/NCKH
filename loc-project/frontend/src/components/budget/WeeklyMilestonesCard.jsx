import React from "react";
import {
  Award,
  Flame,
  CalendarCheck,
  ShieldCheck,
  Wallet,
  Scale,
  PiggyBank,
  CheckCircle2,
  Lock,
} from "lucide-react";
import {
  MILESTONE_DEFINITIONS,
  computeMilestoneCabinetStats,
} from "../../utils/weeklyMilestones";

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

const ICON_MAP = {
  CalendarCheck,
  ShieldCheck,
  Wallet,
  Scale,
  PiggyBank,
};

function getCurrentProgressLabel(defId, currentWeekRecord) {
  const m = currentWeekRecord?.milestones?.[defId];
  const metrics = currentWeekRecord?.metrics;
  if (!m && !metrics) return null;
  if (m?.unlocked) return "Đã đạt tuần này";

  switch (defId) {
    case "logging_discipline": {
      const val = Math.min(7, Number(m?.progress_value ?? metrics?.recordedDays ?? 0));
      return `Tuần này: ${val}/7 ngày`;
    }
    case "controlled_wants": {
      const streak = Math.min(2, Number(m?.progress_value ?? metrics?.maxConsecutiveNoWant ?? 0));
      return `Chuỗi không Mong muốn: ${streak}/2 ngày`;
    }
    case "safe_to_spend": {
      if ((metrics?.dailySafeLimit || 0) <= 0) return "Cần đặt ngân sách kỳ";
      const over = metrics?.overLimitDays || 0;
      return over === 0 ? "Đang giữ 0 ngày vượt" : `${over} ngày vượt mức`;
    }
    case "positive_week":
      return "Chốt vào cuối tuần";
    case "active_saving":
      return "Chưa trích tuần này";
    default:
      return null;
  }
}

/**
 * Điểm chạm 2 — Tủ Huy hiệu & Chuỗi tuần thành công (đặt trong tab Ngân sách cạnh Hũ tiết kiệm)
 */
export default function WeeklyMilestonesCard({
  weeklyMilestones = {},
  currentWeekId,
  lastCompletedWeekId,
  todayLoggedOrConfirmed = false,
  onConfirmNoSpendToday,
}) {
  const cabinet = computeMilestoneCabinetStats(
    weeklyMilestones,
    currentWeekId,
    lastCompletedWeekId
  );

  return (
    <div
      style={{
        background: T.card,
        border: `1px solid ${T.border}`,
        borderRadius: 14,
        padding: "14px 14px 15px",
        marginBottom: 14,
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          marginBottom: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 10,
              background: "linear-gradient(135deg, rgba(217, 164, 65, 0.24), rgba(31, 111, 99, 0.14))",
              border: "1px solid rgba(217, 164, 65, 0.45)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <Award size={17} color={T.goldDark} />
          </div>
          <div>
            <div
              style={{
                fontSize: 14,
                fontWeight: 700,
                fontFamily: "'Space Grotesk', sans-serif",
                color: T.tealDark,
              }}
            >
              Huy hiệu & Cột mốc tuần
            </div>
            <div style={{ fontSize: 10.5, color: T.inkSoft }}>
              Ghi nhận kỷ luật & thói quen tài chính tích cực
            </div>
          </div>
        </div>

        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: T.tealDark,
            background: "rgba(31, 111, 99, 0.1)",
            border: "1px solid rgba(31, 111, 99, 0.22)",
            padding: "3px 9px",
            borderRadius: 99,
            whiteSpace: "nowrap",
          }}
        >
          Tuần này: {cabinet.currentWeekUnlockedCount}/5
        </span>
      </div>

      {/* 2 Chỉ số tổng quan: Tổng huy hiệu & Chuỗi tuần thành công (Weekly Win Streak) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 8,
          marginBottom: 12,
        }}
      >
        <div
          style={{
            background: `linear-gradient(145deg, ${T.tealDark}, #174b43)`,
            borderRadius: 11,
            padding: "9px 11px",
            color: "#F1EEE3",
          }}
        >
          <div style={{ fontSize: 10.5, opacity: 0.84 }}>Huy hiệu đã mở khóa</div>
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              gap: 5,
              marginTop: 3,
            }}
          >
            <span
              style={{
                fontSize: 18,
                fontWeight: 700,
                fontFamily: "'Space Grotesk', sans-serif",
                color: T.gold,
              }}
            >
              {cabinet.totalEarnedCount}
            </span>
            <span style={{ fontSize: 10.5, opacity: 0.85 }}>
              lượt ({cabinet.uniqueUnlockedCount}/5 loại)
            </span>
          </div>
        </div>

        <div
          style={{
            background:
              cabinet.weeklyWinStreak > 0
                ? "linear-gradient(135deg, rgba(217, 164, 65, 0.2), rgba(217, 164, 65, 0.08))"
                : T.paper,
            border: `1px solid ${cabinet.weeklyWinStreak > 0 ? "rgba(217, 164, 65, 0.55)" : T.border}`,
            borderRadius: 11,
            padding: "9px 11px",
          }}
        >
          <div style={{ fontSize: 10.5, color: T.inkSoft, fontWeight: 600 }}>
            Chuỗi tuần thành công
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 5,
              marginTop: 3,
            }}
          >
            <Flame
              size={16}
              color={cabinet.weeklyWinStreak > 0 ? "#D97706" : T.inkSoft}
              fill={cabinet.weeklyWinStreak > 0 ? "#FDE68A" : "none"}
            />
            <span
              style={{
                fontSize: 17,
                fontWeight: 700,
                fontFamily: "'Space Grotesk', sans-serif",
                color: cabinet.weeklyWinStreak > 0 ? T.goldDark : T.inkSoft,
              }}
            >
              {cabinet.weeklyWinStreak} tuần
            </span>
          </div>
        </div>
      </div>

      {/* Lưới 5 huy hiệu */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: 8,
        }}
      >
        {MILESTONE_DEFINITIONS.map((def, idx) => {
          const Icon = ICON_MAP[def.iconName] || Award;
          const earnedCount = cabinet.earnedCountByBadge[def.id] || 0;
          const isUnlockedEver = earnedCount > 0;
          const unlockedThisWeek = Boolean(
            cabinet.currentWeekRecord?.milestones?.[def.id]?.unlocked
          );
          const progressLabel = getCurrentProgressLabel(def.id, cabinet.currentWeekRecord);
          const isLastOdd = idx === MILESTONE_DEFINITIONS.length - 1;

          return (
            <div
              key={def.id}
              style={{
                gridColumn: isLastOdd ? "1 / -1" : undefined,
                background: isUnlockedEver
                  ? "linear-gradient(145deg, rgba(217, 164, 65, 0.14), rgba(31, 111, 99, 0.06))"
                  : "#F4F1E7",
                border: isUnlockedEver
                  ? `1.5px solid ${T.gold}`
                  : `1px dashed ${T.border}`,
                borderRadius: 12,
                padding: "10px 10px",
                opacity: isUnlockedEver ? 1 : 0.78,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: 6,
                transition: "all 0.2s ease",
              }}
            >
              <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 10,
                    background: isUnlockedEver
                      ? `linear-gradient(135deg, ${T.tealDark}, ${T.teal})`
                      : "rgba(32, 48, 44, 0.08)",
                    border: isUnlockedEver
                      ? `1.5px solid ${T.gold}`
                      : "1px solid rgba(32, 48, 44, 0.1)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: isUnlockedEver ? "#FDE68A" : T.inkSoft,
                    flexShrink: 0,
                  }}
                >
                  <Icon size={16} />
                </div>

                <div style={{ minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      fontSize: 12.2,
                      fontWeight: 700,
                      color: isUnlockedEver ? T.tealDark : T.inkSoft,
                      lineHeight: 1.25,
                      fontFamily: "'Space Grotesk', sans-serif",
                    }}
                  >
                    {def.title}
                  </div>
                  <div
                    style={{
                      fontSize: 10.5,
                      fontWeight: 600,
                      color: isUnlockedEver ? T.goldDark : T.inkSoft,
                      marginTop: 1,
                    }}
                  >
                    {def.shortBadge}
                  </div>
                </div>
              </div>

              {isUnlockedEver ? (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 4,
                    flexWrap: "wrap",
                    paddingTop: 2,
                  }}
                >
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 3,
                      fontSize: 10.5,
                      fontWeight: 700,
                      color: "#7C5814",
                      background: "rgba(217, 164, 65, 0.26)",
                      padding: "2px 7px",
                      borderRadius: 7,
                    }}
                  >
                    <Award size={11} />
                    Đạt {earnedCount} lần
                  </span>
                  {unlockedThisWeek ? (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 3,
                        fontSize: 10,
                        fontWeight: 700,
                        color: T.teal,
                      }}
                    >
                      <CheckCircle2 size={11} /> Tuần này
                    </span>
                  ) : progressLabel ? (
                    <span style={{ fontSize: 10, color: T.inkSoft }}>{progressLabel}</span>
                  ) : null}
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 4,
                      fontSize: 10.5,
                      lineHeight: 1.35,
                      color: T.inkSoft,
                    }}
                  >
                    <Lock size={11} style={{ flexShrink: 0, marginTop: 2, opacity: 0.7 }} />
                    <span>{def.conditionText}</span>
                  </div>
                  {progressLabel && (
                    <div
                      style={{
                        fontSize: 10,
                        fontWeight: 600,
                        color: T.teal,
                      }}
                    >
                      {progressLabel}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Nút phụ xác nhận hôm nay không phát sinh chi tiêu (hỗ trợ cột mốc 7/7 ngày) */}
      {!todayLoggedOrConfirmed && onConfirmNoSpendToday && (
        <div
          style={{
            marginTop: 10,
            paddingTop: 9,
            borderTop: `1px dashed ${T.border}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          <span style={{ fontSize: 11, color: T.inkSoft }}>
            Hôm nay chưa có giao dịch nào?
          </span>
          <button
            type="button"
            onClick={onConfirmNoSpendToday}
            style={{
              background: "rgba(31, 111, 99, 0.12)",
              color: T.tealDark,
              border: `1px solid rgba(31, 111, 99, 0.28)`,
              borderRadius: 8,
              padding: "5px 9px",
              fontSize: 11,
              fontWeight: 700,
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            Xác nhận không chi tiêu
          </button>
        </div>
      )}
    </div>
  );
}
