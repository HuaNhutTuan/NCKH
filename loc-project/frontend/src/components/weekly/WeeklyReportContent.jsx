import React, { useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RTooltip,
  ReferenceLine,
  Cell,
} from "recharts";
import {
  CalendarCheck,
  TrendingDown,
  TrendingUp,
  Sparkles,
  Scale,
  Wallet,
  Flame,
  Loader2,
} from "lucide-react";
import { weeklyReportsApi } from "../../api";
import {
  buildRuleBasedInsights,
  getLocalInsights,
  setLocalInsights,
} from "../../utils/weeklyReport";

const T = {
  paper: "#F1EEE3",
  paperLine: "#DAD5C4",
  ink: "#20302C",
  inkSoft: "#5B6660",
  teal: "#1F6F63",
  tealDark: "#123F38",
  gold: "#D9A441",
  goldDark: "#8C6620",
  brick: "#AE4C3B",
  card: "#FBFAF4",
  border: "#D9D3C1",
};

const fmtVND = (n) => Math.round(Number(n) || 0).toLocaleString("vi-VN") + "đ";
const fmtCompactVND = (n) => {
  const val = Math.round(Number(n) || 0);
  if (val >= 1000000) return `${(val / 1000000).toFixed(1).replace(/\.0$/, "")}tr`;
  if (val >= 1000) return `${Math.round(val / 1000)}k`;
  return `${val}`;
};

export default function WeeklyReportContent({
  report,
  token,
  userId,
  cachedDbInsights = null,
  compact = false,
}) {
  const ruleInsights = useMemo(() => buildRuleBasedInsights(report), [report]);
  const [aiInsights, setAiInsights] = useState(null);
  const [loadingInsights, setLoadingInsights] = useState(false);

  useEffect(() => {
    if (!report || !report.weekId) return;

    // Tuần đang diễn ra: không gọi AI tạo nhận xét tổng kết khi tuần chưa kết thúc
    if (report.isCurrentWeek) {
      setAiInsights(null);
      setLoadingInsights(false);
      return;
    }

    // Nếu không có giao dịch trong tuần, dùng ruleInsights luôn
    if (!report.hasTransactions || report.totalExpense <= 0) {
      setAiInsights(null);
      setLoadingInsights(false);
      return;
    }

    // Ưu tiên cache từ DB hoặc localStorage (đối với tuần đã kết thúc)
    if (Array.isArray(cachedDbInsights) && cachedDbInsights.length > 0) {
      setAiInsights(cachedDbInsights);
      setLocalInsights(userId, report.weekId, cachedDbInsights);
      setLoadingInsights(false);
      return;
    }
    const localCached = getLocalInsights(userId, report.weekId);
    if (localCached) {
      setAiInsights(localCached);
      setLoadingInsights(false);
      return;
    }

    if (!token) {
      setAiInsights(null);
      return;
    }

    let cancelled = false;
    setLoadingInsights(true);

    const summaryPayload = {
      rangeLabel: report.rangeLabel,
      isCurrentWeek: report.isCurrentWeek,
      totalExpense: report.totalExpense,
      expenseChangePct: report.expenseChangePct,
      dailyAvg: report.dailyAvg,
      recordedDays: report.recordedDays,
      needsPct: report.needsPct,
      wantsPct: report.wantsPct,
      wantsExpense: report.wantsExpense,
      maxDay: report.maxDay
        ? { dayLabel: report.maxDay.fullDayName, amount: report.maxDay.amount }
        : null,
      topCategories: report.topCategories.map((c) => ({
        label: c.label,
        amount: c.amount,
        pct: c.pct,
      })),
      latteFactor: report.latteFactor,
      dailySafeLimit: report.dailySafeLimit,
      daysRemainingInCycle: report.daysRemainingInCycle,
      remainingBudget: report.remainingBudget,
    };

    weeklyReportsApi
      .getInsights(token, { week_id: report.weekId, summary: summaryPayload })
      .then((res) => {
        if (cancelled) return;
        if (res?.insights && Array.isArray(res.insights) && res.insights.length > 0) {
          setAiInsights(res.insights);
          if (!report.isCurrentWeek) {
            setLocalInsights(userId, report.weekId, res.insights);
          }
        } else {
          setAiInsights(null);
        }
      })
      .catch(() => {
        if (!cancelled) setAiInsights(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingInsights(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    report?.weekId,
    report?.txCount,
    report?.totalExpense,
    report?.isCurrentWeek,
    token,
    userId,
    cachedDbInsights,
  ]);

  if (!report) return null;

  const displayInsights = aiInsights || ruleInsights;
  const changePct = report.expenseChangePct;
  const isDecrease = changePct !== null && changePct <= 0;
  const isIncrease = changePct !== null && changePct > 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: compact ? 10 : 12 }}>
      {/* 1. Tiêu đề & Kỷ luật ghi chép */}
      <div
        style={{
          background: `linear-gradient(145deg, ${T.tealDark}, #174B43)`,
          borderRadius: 16,
          padding: compact ? "13px 14px" : "15px 16px",
          color: "#F1EEE3",
          boxShadow: "0 6px 18px rgba(18, 63, 56, 0.18)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          <div>
            <div
              style={{
                fontSize: 10.5,
                textTransform: "uppercase",
                letterSpacing: 0.7,
                color: T.gold,
                fontWeight: 700,
              }}
            >
              {report.isCurrentWeek ? "Tuần đang diễn ra" : "Tổng kết tuần"}
            </div>
            <div
              style={{
                fontSize: compact ? 16 : 17.5,
                fontWeight: 700,
                fontFamily: "'Space Grotesk', sans-serif",
                marginTop: 2,
                color: "#FFFFFF",
              }}
            >
              Báo cáo tuần {report.rangeLabel}
            </div>
          </div>

          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              background: "rgba(217, 164, 65, 0.18)",
              border: "1px solid rgba(217, 164, 65, 0.45)",
              color: "#FDE68A",
              padding: "5px 10px",
              borderRadius: 20,
              fontSize: 11.5,
              fontWeight: 700,
              whiteSpace: "nowrap",
            }}
          >
            <CalendarCheck size={13} />
            <span>Ghi chép {report.recordedDays}/7 ngày</span>
          </div>
        </div>
      </div>

      {/* 2. 3 Chỉ số tổng quan (KPI Cards) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 8,
        }}
      >
        {/* KPI 1: Tổng chi tiêu tuần */}
        <div
          style={{
            background: T.card,
            border: `1px solid ${T.border}`,
            borderRadius: 13,
            padding: "10px 9px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div style={{ fontSize: 10.5, color: T.inkSoft, fontWeight: 600 }}>
            Tổng chi tuần
          </div>
          <div
            style={{
              fontSize: 14,
              fontWeight: 700,
              color: T.ink,
              fontFamily: "'Space Grotesk', sans-serif",
              marginTop: 4,
              wordBreak: "break-word",
            }}
          >
            {fmtVND(report.totalExpense)}
          </div>
          <div
            style={{
              marginTop: 4,
              fontSize: 10.5,
              fontWeight: 700,
              display: "flex",
              alignItems: "center",
              gap: 3,
              color: isDecrease ? T.teal : isIncrease ? T.brick : T.inkSoft,
            }}
          >
            {changePct !== null ? (
              <>
                {isDecrease ? <TrendingDown size={12} /> : <TrendingUp size={12} />}
                <span>
                  {changePct > 0 ? `+${changePct}%` : `${changePct}%`} vs tuần trước
                </span>
              </>
            ) : (
              <span style={{ fontWeight: 500 }}>Chưa có tuần trước</span>
            )}
          </div>
        </div>

        {/* KPI 2: Trung bình mỗi ngày */}
        <div
          style={{
            background: T.card,
            border: `1px solid ${T.border}`,
            borderRadius: 13,
            padding: "10px 9px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div style={{ fontSize: 10.5, color: T.inkSoft, fontWeight: 600 }}>
            Trung bình/ngày
          </div>
          <div
            style={{
              fontSize: 14,
              fontWeight: 700,
              color: T.tealDark,
              fontFamily: "'Space Grotesk', sans-serif",
              marginTop: 4,
              wordBreak: "break-word",
            }}
          >
            {fmtVND(report.dailyAvg)}
          </div>
          <div
            style={{
              marginTop: 4,
              fontSize: 10,
              color: T.inkSoft,
              display: "flex",
              alignItems: "center",
              gap: 3,
            }}
          >
            <Wallet size={11} />
            <span>Chia {report.daysInScope} ngày</span>
          </div>
        </div>

        {/* KPI 3: Cân bằng Thiết yếu / Mong muốn */}
        <div
          style={{
            background: T.card,
            border: `1px solid ${T.border}`,
            borderRadius: 13,
            padding: "10px 9px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              fontSize: 10.5,
              color: T.inkSoft,
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              gap: 3,
            }}
          >
            <Scale size={11} />
            <span>Thiết yếu / Muốn</span>
          </div>
          <div
            style={{
              fontSize: 13.5,
              fontWeight: 700,
              fontFamily: "'Space Grotesk', sans-serif",
              marginTop: 4,
              color: T.ink,
            }}
          >
            <span style={{ color: T.teal }}>{report.needsPct}%</span>
            <span style={{ color: T.inkSoft, margin: "0 2px" }}>/</span>
            <span style={{ color: report.wantsPct > 40 ? T.brick : T.goldDark }}>
              {report.wantsPct}%
            </span>
          </div>
          <div
            style={{
              marginTop: 5,
              height: 5,
              borderRadius: 99,
              background: "#E8E3D5",
              overflow: "hidden",
              display: "flex",
            }}
          >
            <div
              style={{
                width: `${report.needsPct}%`,
                background: T.teal,
                height: "100%",
              }}
            />
            <div
              style={{
                width: `${report.wantsPct}%`,
                background: T.gold,
                height: "100%",
              }}
            />
          </div>
        </div>
      </div>

      {/* 3. 2 Biểu đồ trực quan */}
      {/* Biểu đồ 1: Nhịp chi tiêu 7 ngày (T2 -> CN) */}
      <div
        style={{
          background: T.card,
          border: `1px solid ${T.border}`,
          borderRadius: 14,
          padding: "12px 12px 10px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 8,
            gap: 6,
          }}
        >
          <div
            style={{
              fontSize: 13,
              fontWeight: 700,
              color: T.tealDark,
              fontFamily: "'Space Grotesk', sans-serif",
            }}
          >
            Nhịp chi tiêu 7 ngày (T2 → CN)
          </div>
          {report.maxDay && (
            <div
              style={{
                fontSize: 10.5,
                fontWeight: 700,
                color: "#9A5B13",
                background: "rgba(217, 164, 65, 0.2)",
                padding: "2px 8px",
                borderRadius: 10,
                display: "flex",
                alignItems: "center",
                gap: 3,
                whiteSpace: "nowrap",
              }}
            >
              <Flame size={11} color="#D97706" />
              <span>Đỉnh: {report.maxDay.dayLabel}</span>
            </div>
          )}
        </div>

        <div style={{ width: "100%", height: compact ? 150 : 170 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={report.dailySeries}
              margin={{ top: 8, right: 6, left: -18, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={T.paperLine} />
              <XAxis
                dataKey="dayLabel"
                tick={{ fontSize: 11, fill: T.inkSoft, fontWeight: 600 }}
                axisLine={{ stroke: T.paperLine }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={fmtCompactVND}
                tick={{ fontSize: 10, fill: T.inkSoft }}
                axisLine={false}
                tickLine={false}
              />
              <RTooltip
                cursor={{ fill: "rgba(31, 111, 99, 0.06)" }}
                contentStyle={{
                  background: T.tealDark,
                  border: "none",
                  borderRadius: 10,
                  color: "#F1EEE3",
                  fontSize: 11.5,
                  padding: "6px 10px",
                }}
                formatter={(value) => [fmtVND(value), "Chi tiêu"]}
                labelFormatter={(label, payload) => {
                  const item = payload?.[0]?.payload;
                  return item ? `${item.fullDayName} (${item.dateStr})` : label;
                }}
              />
              {report.dailyAvg > 0 && (
                <ReferenceLine
                  y={report.dailyAvg}
                  stroke={T.inkSoft}
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                />
              )}
              <Bar dataKey="amount" radius={[6, 6, 0, 0]} maxBarSize={28}>
                {report.dailySeries.map((entry, idx) => (
                  <Cell
                    key={`cell-${idx}`}
                    fill={entry.isMax ? T.gold : T.teal}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: 10.5,
            color: T.inkSoft,
            marginTop: 4,
            paddingTop: 4,
            borderTop: `1px dashed ${T.paperLine}`,
          }}
        >
          <span>--- Nét đứt: Trung bình ngày ({fmtVND(report.dailyAvg)})</span>
          <span style={{ color: "#9A5B13", fontWeight: 600 }}>■ Vàng: Ngày chi cao nhất</span>
        </div>
      </div>

      {/* Biểu đồ 2: Top danh mục tốn tiền nhất (Thanh tiến trình ngang) */}
      <div
        style={{
          background: T.card,
          border: `1px solid ${T.border}`,
          borderRadius: 14,
          padding: "12px 12px 10px",
        }}
      >
        <div
          style={{
            fontSize: 13,
            fontWeight: 700,
            color: T.tealDark,
            fontFamily: "'Space Grotesk', sans-serif",
            marginBottom: 10,
          }}
        >
          Top danh mục tốn tiền nhất
        </div>

        {report.topCategories.length === 0 ? (
          <div style={{ fontSize: 12, color: T.inkSoft, textAlign: "center", padding: "10px 0" }}>
            Chưa có khoản chi tiêu nào trong tuần này.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
            {report.topCategories.map((cat, idx) => {
              const Icon = cat.Icon;
              return (
                <div key={cat.id}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: 4,
                      fontSize: 12,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 0 }}>
                      <span
                        style={{
                          width: 22,
                          height: 22,
                          borderRadius: 7,
                          background: cat.bg || "rgba(31,111,99,0.12)",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        {Icon ? (
                          <Icon size={12} color={cat.iconColor || T.tealDark} />
                        ) : null}
                      </span>
                      <span
                        style={{
                          fontWeight: 600,
                          color: T.ink,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {cat.label}
                      </span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                      <span
                        style={{
                          fontWeight: 700,
                          color: T.ink,
                          fontFamily: "'Space Grotesk', sans-serif",
                        }}
                      >
                        {fmtVND(cat.amount)}
                      </span>
                      <span
                        style={{
                          fontSize: 10.5,
                          fontWeight: 700,
                          color: idx === 0 ? T.tealDark : T.inkSoft,
                          background: idx === 0 ? "rgba(31,111,99,0.12)" : "#ECE8DA",
                          padding: "1px 6px",
                          borderRadius: 8,
                          minWidth: 34,
                          textAlign: "center",
                        }}
                      >
                        {cat.pct}%
                      </span>
                    </div>
                  </div>
                  <div
                    style={{
                      height: 7,
                      borderRadius: 99,
                      background: "#EAE5D7",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.max(4, cat.pct)}%`,
                        height: "100%",
                        borderRadius: 99,
                        background: idx === 0 ? T.gold : T.teal,
                        transition: "width 0.35s ease",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Nhận xét chi tiêu thông minh (chỉ hiển thị sau khi kết thúc tuần) */}
      {report.isCurrentWeek ? (
        <div
          style={{
            background: "#F5F2E8",
            border: `1px dashed ${T.border}`,
            borderRadius: 12,
            padding: "10px 12px",
            fontSize: 11.5,
            lineHeight: 1.45,
            color: T.inkSoft,
            textAlign: "center",
          }}
        >
          Tuần này đang diễn ra. Nhận xét tổng kết từ Tuấn sẽ hiển thị sau khi kết thúc Chủ nhật.
        </div>
      ) : (
        <div
          style={{
            background: "linear-gradient(135deg, rgba(18, 63, 56, 0.06), rgba(217, 164, 65, 0.1))",
            border: `1.5px solid rgba(31, 111, 99, 0.22)`,
            borderRadius: 14,
            padding: "12px 13px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 8,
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
              }}
            >
              <Sparkles size={15} color={T.goldDark} />
              <span>Nhận xét thông minh từ Tuấn</span>
            </div>
            {loadingInsights && (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  fontSize: 10.5,
                  color: T.teal,
                  fontWeight: 600,
                }}
              >
                <Loader2 size={12} className="spin" style={{ animation: "spin 1s linear infinite" }} />
                <span>AI đang phân tích...</span>
              </span>
            )}
          </div>

          <ul
            style={{
              margin: 0,
              paddingLeft: 16,
              display: "flex",
              flexDirection: "column",
              gap: 6,
              fontSize: 12.2,
              lineHeight: 1.48,
              color: T.ink,
            }}
          >
            {displayInsights.slice(0, 3).map((text, i) => (
              <li key={i} style={{ paddingLeft: 2 }}>
                {text}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
