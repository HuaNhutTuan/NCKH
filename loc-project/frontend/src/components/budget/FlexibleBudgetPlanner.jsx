import React, { useState, useEffect, useMemo } from "react";
import {
  Sliders, CheckCircle2, Plus, Trash2, ArrowUp, ArrowDown,
  PiggyBank, RotateCcw, ListOrdered, Table2, Layers,
  ChevronDown, ChevronUp, AlertTriangle, Edit3, ArrowUpRight,
} from "lucide-react";
import {
  BUDGET_METHODS,
  getMethodDef,
  getDefaultAllocations,
  normalizeAllocations,
  rebalanceAllocations,
  computeMethodGroupBreakdown,
} from "../../utils/budgetMethods";
import { getThresholdVisual } from "../../utils/budgetThresholdEngine";
import { formatThousands, parseThousands, handleNumericChange } from "../../utils/format";

const T = {
  paper: "#F1EEE3",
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

const HOUSING_VD_RX = /trọ|thuê nhà|điện|nước|wifi|rác|ktx|ký túc/i;

export default function FlexibleBudgetPlanner({
  budgetPlan,
  budgetOverview = null,
  budgetThresholds = null,
  userSettings = null,
  onUpdateSettings = null,
  onSavePlan,
  transactions = [],
  virtualDeductions = [],
  savingsJar = null,
  priorityGoal = null,
  catMetaFn = null,
  onTransferSurplusToJar,
  onScrollToSavingsJar,
  onToast,
}) {
  const hasSavedPlan = Number(budgetPlan?.total_budget) > 0;
  const [isEditingPlan, setIsEditingPlan] = useState(!hasSavedPlan);

  const [method, setMethod] = useState(budgetPlan?.method || "method2_60_10_5_5_20");
  const [totalBudgetStr, setTotalBudgetStr] = useState(
    formatThousands(budgetPlan?.total_budget || 0)
  );
  const [allocations, setAllocations] = useState(() =>
    normalizeAllocations(
      budgetPlan?.method || "method2_60_10_5_5_20",
      budgetPlan?.allocations
    )
  );
  const [priorityItems, setPriorityItems] = useState(
    Array.isArray(budgetPlan?.priority_items) ? budgetPlan.priority_items : []
  );
  const [categoryCaps, setCategoryCaps] = useState(
    budgetPlan?.category_caps && typeof budgetPlan.category_caps === "object"
      ? budgetPlan.category_caps
      : {}
  );
  const [customMode, setCustomMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [paydayDraft, setPaydayDraft] = useState(userSettings?.payday_day || 1);
  useEffect(() => {
    setPaydayDraft(userSettings?.payday_day || 1);
  }, [userSettings?.payday_day]);

  // Accordion & inline category cap editor states
  const [expandedGroups, setExpandedGroups] = useState({});
  const [editingCapKey, setEditingCapKey] = useState(null); // `${groupKey}:${catId}`
  const [capDraftStr, setCapDraftStr] = useState("");

  // Method 1: New priority item form
  const [newItemName, setNewItemName] = useState("");
  const [newItemAmt, setNewItemAmt] = useState("");

  useEffect(() => {
    if (!budgetPlan) return;
    const m = budgetPlan.method || "method2_60_10_5_5_20";
    const tb = Number(budgetPlan.total_budget) || 0;
    setMethod(m);
    setTotalBudgetStr(formatThousands(tb));
    setAllocations(normalizeAllocations(m, budgetPlan.allocations));
    setPriorityItems(
      Array.isArray(budgetPlan.priority_items) ? budgetPlan.priority_items : []
    );
    setCategoryCaps(
      budgetPlan.category_caps && typeof budgetPlan.category_caps === "object"
        ? budgetPlan.category_caps
        : {}
    );
    if (tb > 0) {
      setIsEditingPlan(false);
    }
  }, [budgetPlan]);

  const methodDef = getMethodDef(method);
  const totalBudget = parseThousands(totalBudgetStr) || 0;

  // Tổng số tiền đã giữ chỗ cho nhà ở / điện nước trong Khấu trừ ảo (chống đặt trùng)
  const housingVirtualReserved = useMemo(() => {
    return (virtualDeductions || [])
      .filter(
        (vd) =>
          vd.category === "housing" || HOUSING_VD_RX.test(String(vd.name || ""))
      )
      .reduce((s, vd) => s + (Number(vd.expected_amount) || 0), 0);
  }, [virtualDeductions]);

  // Phân tích Nhóm cha -> Danh mục con theo phương pháp đang chọn
  const groupBreakdown = useMemo(
    () =>
      computeMethodGroupBreakdown({
        method,
        totalBudget,
        allocations,
        transactions,
        categoryCaps,
        savingsJar,
      }),
    [method, totalBudget, allocations, transactions, categoryCaps, savingsJar]
  );

  function handleSelectMethod(nextMethodId) {
    setMethod(nextMethodId);
    setAllocations(getDefaultAllocations(nextMethodId));
    setEditingCapKey(null);
  }

  function handleSliderChange(groupKey, newVal) {
    setAllocations((prev) => rebalanceAllocations(method, prev, groupKey, newVal));
  }

  function handleResetDefault() {
    setAllocations(getDefaultAllocations(method));
  }

  async function persistPlan({
    nextItems = priorityItems,
    nextCaps = categoryCaps,
    collapseAfter = false,
  } = {}) {
    if (totalBudget <= 0) {
      onToast?.({ message: "Vui lòng nhập tổng ngân sách lớn hơn 0đ.", type: "error" });
      return;
    }
    setSaving(true);
    try {
      await onSavePlan({
        method,
        total_budget: totalBudget,
        allocations,
        priority_items: nextItems,
        category_caps: nextCaps,
      });
      if (collapseAfter && onUpdateSettings && paydayDraft !== (userSettings?.payday_day || 1)) {
        onUpdateSettings({ payday_day: paydayDraft, emergency_reserve: 0 });
      }
      if (collapseAfter) {
        setIsEditingPlan(false);
        setCustomMode(false);
      }
    } finally {
      setSaving(false);
    }
  }

  function handleCancelEditPlan() {
    if (!hasSavedPlan) return;
    const m = budgetPlan.method || "method2_60_10_5_5_20";
    setMethod(m);
    setTotalBudgetStr(formatThousands(budgetPlan.total_budget || 0));
    setAllocations(normalizeAllocations(m, budgetPlan.allocations));
    setCustomMode(false);
    setIsEditingPlan(false);
  }

  function toggleGroupAccordion(groupKey) {
    setExpandedGroups((prev) => ({ ...prev, [groupKey]: !prev[groupKey] }));
  }

  function openCapEditor(groupKey, catId, currentCap) {
    setEditingCapKey(`${groupKey}:${catId}`);
    setCapDraftStr(currentCap > 0 ? formatThousands(currentCap) : "");
  }

  async function handleSaveCategoryCap(group, catId) {
    const val = parseThousands(capDraftStr) || 0;
    if (val <= 0) {
      await handleRemoveCategoryCap(catId);
      return;
    }
    const nextCaps = { ...categoryCaps, [catId]: val };
    setCategoryCaps(nextCaps);
    setEditingCapKey(null);
    await persistPlan({ nextCaps });
  }

  async function handleRemoveCategoryCap(catId) {
    const nextCaps = { ...categoryCaps };
    delete nextCaps[catId];
    setCategoryCaps(nextCaps);
    setEditingCapKey(null);
    await persistPlan({ nextCaps });
  }

  // Method 1: Priority Shopping List handlers
  function addPriorityItem(e) {
    e.preventDefault();
    const name = newItemName.trim();
    if (!name) return;
    const updated = [
      ...priorityItems,
      {
        id: Date.now().toString(),
        name,
        estimated_amount: parseThousands(newItemAmt) || 0,
        done: false,
      },
    ];
    setPriorityItems(updated);
    setNewItemName("");
    setNewItemAmt("");
    persistPlan({ nextItems: updated });
  }

  function togglePriorityDone(id) {
    const updated = priorityItems.map((it) =>
      it.id === id ? { ...it, done: !it.done } : it
    );
    setPriorityItems(updated);
    persistPlan({ nextItems: updated });
  }

  function movePriorityItem(index, dir) {
    const target = index + dir;
    if (target < 0 || target >= priorityItems.length) return;
    const updated = [...priorityItems];
    const [moved] = updated.splice(index, 1);
    updated.splice(target, 0, moved);
    setPriorityItems(updated);
    persistPlan({ nextItems: updated });
  }

  function removePriorityItem(id) {
    const updated = priorityItems.filter((it) => it.id !== id);
    setPriorityItems(updated);
    persistPlan({ nextItems: updated });
  }

  // Method 3: Monthly Thu - Chi - Tồn summary
  const monthlyStats = useMemo(() => {
    const nowVN = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Ho_Chi_Minh",
    }).format(new Date());
    const monthPrefix = nowVN.slice(0, 7);

    let income = 0;
    let spentNeed = 0;
    let spentWant = 0;

    transactions.forEach((t) => {
      const d = String(t.transaction_date || t.date || "").slice(0, 10);
      if (!d.startsWith(monthPrefix)) return;
      const amt = Number(t.amount) || 0;
      if (t.type === "income") {
        income += amt;
      } else if (t.type === "expense") {
        const nat = t.nature || (["entertainment", "shopping"].includes(t.cat || t.category) ? "want" : "need");
        if (nat === "want") spentWant += amt;
        else spentNeed += amt;
      }
    });

    const baseIncome = income > 0 ? income : totalBudget;
    const surplus = baseIncome - spentNeed - spentWant;
    return {
      monthLabel: `${monthPrefix.slice(5, 7)}/${monthPrefix.slice(0, 4)}`,
      income,
      baseIncome,
      usingPlannedBudget: income === 0 && totalBudget > 0,
      spentNeed,
      spentWant,
      surplus,
    };
  }, [transactions, totalBudget]);

  const totalPct = methodDef.groups.reduce(
    (s, g) => s + (Number(allocations[g.key]) || 0),
    0
  );

  return (
    <div
      style={{
        background: T.card,
        border: `1px solid ${T.border}`,
        borderRadius: 14,
        padding: "14px 15px",
        marginBottom: 16,
      }}
    >
      {/* ── TRẠNG THÁI 1: CHẾ ĐỘ XEM GỌN ── */}
      {!isEditingPlan ? (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap", minWidth: 0 }}>
            <Layers size={16} color={T.teal} style={{ flexShrink: 0 }} />
            <span style={{ fontSize: 14, fontWeight: 700, fontFamily: "'Space Grotesk',sans-serif", color: T.tealDark }}>
              Ngân sách kỳ này · {fmtVND(totalBudget)}
            </span>
            <span
              style={{
                fontSize: 10.5,
                fontWeight: 700,
                padding: "2px 8px",
                borderRadius: 10,
                background: "rgba(31,111,99,0.1)",
                color: T.tealDark,
                whiteSpace: "nowrap",
              }}
            >
              {methodDef.shortName}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsEditingPlan(true)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              padding: "5px 10px",
              borderRadius: 9,
              border: `1px solid ${T.border}`,
              background: T.paper,
              color: T.tealDark,
              fontSize: 11.5,
              fontWeight: 700,
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            <Edit3 size={12} />
            <span>Điều chỉnh</span>
          </button>
        </div>
      ) : (
        /* ── TRẠNG THÁI 2: CHẾ ĐỘ ĐIỀU CHỈNH ── */
        <div style={{ marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
              <Layers size={17} color={T.teal} />
              <span style={{ fontSize: 14, fontWeight: 700, fontFamily: "'Space Grotesk',sans-serif", color: T.tealDark }}>
                Thiết lập / Điều chỉnh Ngân sách kỳ này
              </span>
            </div>
          </div>

          {/* Tổng ngân sách / Nguồn thu dự kiến */}
          <div style={{ marginBottom: 12 }}>
            <label style={{ display: "block", fontSize: 11.5, fontWeight: 600, color: T.ink, marginBottom: 5 }}>
              Tổng ngân sách / Nguồn thu dự kiến tháng này:
            </label>
            <div style={{ position: "relative" }}>
              <input
                type="text"
                inputMode="numeric"
                placeholder="VD: 4.000.000"
                value={totalBudgetStr}
                onChange={(e) => handleNumericChange(e, (f) => setTotalBudgetStr(f))}
                style={{
                  width: "100%",
                  padding: "9px 36px 9px 11px",
                  borderRadius: 9,
                  border: `1px solid ${T.border}`,
                  background: T.paper,
                  fontSize: 14,
                  fontWeight: 700,
                  color: T.tealDark,
                  boxSizing: "border-box",
                }}
              />
              <span
                style={{
                  position: "absolute",
                  right: 12,
                  top: "50%",
                  transform: "translateY(-50%)",
                  fontSize: 12,
                  fontWeight: 600,
                  color: T.inkSoft,
                }}
              >
                đ
              </span>
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
              {[2000000, 3000000, 4000000, 5000000].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setTotalBudgetStr(formatThousands(val))}
                  style={{
                    padding: "3px 9px",
                    borderRadius: 10,
                    border: `1px solid ${totalBudget === val ? T.teal : T.border}`,
                    background: totalBudget === val ? "rgba(31, 111, 99, 0.12)" : T.paper,
                    color: totalBudget === val ? T.tealDark : T.inkSoft,
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {(val / 1000000).toFixed(0)} triệu
                </button>
              ))}
            </div>
          </div>

          {/* Chọn 1 trong 3 phương pháp phân bổ */}
          <div style={{ marginBottom: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600, color: T.ink }}>
                Chọn phương pháp phân bổ:
              </span>
              <button
                type="button"
                onClick={() => setCustomMode((c) => !c)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  padding: "3px 9px",
                  borderRadius: 8,
                  border: `1px solid ${customMode ? T.goldDark : T.border}`,
                  background: customMode ? "rgba(217, 164, 65, 0.18)" : T.paper,
                  color: customMode ? T.goldDark : T.inkSoft,
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <Sliders size={12} />
                <span>{customMode ? "Đang tùy chỉnh %" : "Tùy chỉnh tỷ lệ %"}</span>
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, marginBottom: 8 }}>
              {BUDGET_METHODS.map((m) => {
                const active = method === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleSelectMethod(m.id)}
                    style={{
                      padding: "7px 6px",
                      borderRadius: 9,
                      border: `1.5px solid ${active ? T.teal : T.border}`,
                      background: active ? "rgba(31, 111, 99, 0.1)" : T.paper,
                      color: active ? T.tealDark : T.inkSoft,
                      fontSize: 11,
                      fontWeight: active ? 700 : 600,
                      cursor: "pointer",
                      textAlign: "center",
                      lineHeight: 1.25,
                    }}
                  >
                    {m.shortName}
                  </button>
                );
              })}
            </div>

            <div
              style={{
                fontSize: 11.5,
                color: T.inkSoft,
                background: T.paper,
                borderRadius: 8,
                padding: "7px 10px",
                lineHeight: 1.4,
              }}
            >
              <strong style={{ color: T.tealDark }}>{methodDef.title}:</strong> {methodDef.description}
            </div>
          </div>

          {customMode && (
            <div style={{ display: "flex", flexDirection: "column", gap: 7, marginBottom: 10 }}>
              {methodDef.groups.map((g) => {
                const pct = Number(allocations[g.key]) || 0;
                return (
                  <div
                    key={g.key}
                    style={{
                      background: T.paper,
                      borderRadius: 9,
                      padding: "7px 10px",
                      border: `1px solid ${T.border}`,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                      <span style={{ fontSize: 11.5, fontWeight: 700, color: T.ink }}>
                        {g.label} ({pct}%)
                      </span>
                      <span style={{ fontSize: 11.5, fontWeight: 700, color: T.tealDark }}>
                        {fmtVND(Math.round((totalBudget * pct) / 100))}
                      </span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={pct}
                        aria-label={`Tỷ lệ ${g.label}`}
                        onChange={(e) => handleSliderChange(g.key, e.target.value)}
                        style={{ flex: 1, accentColor: g.color, cursor: "pointer" }}
                      />
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={pct}
                        onChange={(e) => handleSliderChange(g.key, e.target.value)}
                        style={{
                          width: 44,
                          padding: "3px 4px",
                          borderRadius: 6,
                          border: `1px solid ${T.border}`,
                          fontSize: 11.5,
                          textAlign: "center",
                          background: T.card,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11, color: T.inkSoft }}>
                <span>
                  Tổng tỷ lệ: <strong style={{ color: totalPct === 100 ? T.tealDark : T.brick }}>{totalPct}%</strong> (khóa 100%)
                </span>
                <button
                  type="button"
                  onClick={handleResetDefault}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    background: "none",
                    border: "none",
                    color: T.teal,
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <RotateCcw size={12} /> Mặc định
                </button>
              </div>
            </div>
          )}

          {/* Tùy chọn gọn Ngày bắt đầu chu kỳ (mặc định ngày 01) */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, background: T.paper, borderRadius: 9, padding: "7px 10px", marginBottom: 10, border: `1px solid ${T.border}` }}>
            <span style={{ fontSize: 11.5, fontWeight: 600, color: T.ink }}>Ngày bắt đầu chu kỳ:</span>
            <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <span style={{ fontSize: 11, color: T.inkSoft }}>Ngày</span>
              <input
                type="number"
                min={1}
                max={31}
                value={paydayDraft}
                onChange={(e) => setPaydayDraft(Math.min(31, Math.max(1, parseInt(e.target.value, 10) || 1)))}
                style={{ width: 46, padding: "3px 5px", borderRadius: 6, border: `1px solid ${T.border}`, fontSize: 12, textAlign: "center", background: T.card, fontWeight: 700, color: T.tealDark }}
              />
              <span style={{ fontSize: 11, color: T.inkSoft }}>hàng tháng</span>
            </div>
          </div>

          {/* Nút Lưu & Hủy trong Chế độ Điều chỉnh */}
          <div style={{ display: "flex", gap: 8 }}>
            {hasSavedPlan && (
              <button
                type="button"
                onClick={handleCancelEditPlan}
                style={{
                  flex: 1,
                  background: T.paper,
                  color: T.inkSoft,
                  border: `1px solid ${T.border}`,
                  borderRadius: 9,
                  padding: "9px 10px",
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Hủy
              </button>
            )}
            <button
              type="button"
              disabled={saving || totalBudget <= 0}
              onClick={() => persistPlan({ collapseAfter: true })}
              style={{
                flex: 2,
                background: totalBudget > 0 ? T.teal : "#9BB7B2",
                color: "#fff",
                border: "none",
                borderRadius: 9,
                padding: "9px 12px",
                fontSize: 12.5,
                fontWeight: 700,
                cursor: totalBudget > 0 ? "pointer" : "not-allowed",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
            >
              <CheckCircle2 size={15} />
              <span>{saving ? "Đang lưu..." : "Lưu kế hoạch ngân sách"}</span>
            </button>
          </div>
        </div>
      )}

      {/* ── THANH TIẾN TRÌNH CẢNH BÁO ĐA NGƯỠNG (75% - 90% - 100%) NGAY TRONG THẺ NGÂN SÁCH KỲ NÀY ── */}
      {totalBudget > 0 && budgetThresholds?.overall && (() => {
        const ov = budgetThresholds.overall;
        const vis = ov.visual;
        const pctWidth = Math.min(100, Math.max(0, Number(ov.usagePercent) || 0));
        const showRecovery = ov.usagePercent >= 100 && (budgetOverview?.actualAvailable || 0) <= 0;
        return (
          <div style={{ marginBottom: 12 }}>
            <div style={{ background: T.paper, borderRadius: 10, padding: "9px 11px", border: `1px solid ${vis.tier >= 100 ? "rgba(220,38,38,0.4)" : T.border}` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5, gap: 6 }}>
                <span style={{ fontSize: 11.5, fontWeight: 600, color: T.ink }}>
                  Ngân sách khả dụng thực tế: <strong style={{ color: T.tealDark }}>{fmtVND(budgetOverview?.actualAvailable || 0)}</strong>
                </span>
                <span style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  padding: "2px 7px",
                  borderRadius: 8,
                  background: vis.badgeBg,
                  color: vis.badgeText,
                }}>
                  {vis.label}
                </span>
              </div>
              <div style={{ height: 7, borderRadius: 99, background: "#E5E0D0", overflow: "hidden" }}>
                <div style={{ width: `${pctWidth}%`, height: "100%", background: vis.color, borderRadius: 99, transition: "width 0.25s ease, background 0.25s ease" }} />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: T.inkSoft, marginTop: 4 }}>
                <span>Đã chi: {fmtVND(ov.spent)}</span>
                <span>Khả dụng trước chi: {fmtVND(ov.limit)}</span>
              </div>
            </div>

            {showRecovery && (
              <div style={{
                background: "#FEF2F2",
                border: "1px solid rgba(220, 38, 38, 0.35)",
                borderRadius: 10,
                padding: "9px 11px",
                marginTop: 8,
              }}>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: "#991B1B", display: "flex", alignItems: "center", gap: 5, marginBottom: 3 }}>
                  <AlertTriangle size={13} color="#DC2626" />
                  <span>Giải pháp phục hồi ngân sách</span>
                </div>
                <div style={{ fontSize: 11, color: "#7F1D1D", lineHeight: 1.45 }}>
                  • Tạm dừng các khoản chi <strong>Mong muốn</strong> đến hết kỳ.<br />
                  • Mở nhóm bên dưới để điều chỉnh lại trần danh mục hoặc tăng ngân sách kỳ này.
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* ── THANH PHÂN BỔ TỔNG QUAN ── */}
      <div
        style={{
          height: 9,
          borderRadius: 99,
          overflow: "hidden",
          display: "flex",
          background: "#EAE6DA",
          marginBottom: 10,
        }}
      >
        {groupBreakdown.map((g) => {
          if (g.pct <= 0) return null;
          return (
            <div
              key={g.key}
              style={{
                width: `${g.pct}%`,
                background: g.color,
                transition: "width 0.2s ease",
              }}
              title={`${g.label}: ${g.pct}%`}
            />
          );
        })}
      </div>

      {/* ── DANH SÁCH NHÓM CHA -> DANH MỤC CON (ACCORDION) ── */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 12 }}>
        {groupBreakdown.map((g) => {
          const isExpanded = Boolean(expandedGroups[g.key]);
          const pctUsed = g.limit > 0 ? (g.spent / g.limit) * 100 : 0;
          const overAmt = g.limit > 0 ? Math.max(0, g.spent - g.limit) : 0;
          const vis = g.isSavingsGroup
            ? { color: g.color, tier: 0 }
            : getThresholdVisual(pctUsed, overAmt);

          return (
            <div
              key={g.key}
              style={{
                background: T.paper,
                borderRadius: 11,
                border: `1px solid ${!g.isSavingsGroup && vis.tier >= 100 ? "rgba(220,38,38,0.45)" : T.border}`,
                overflow: "hidden",
              }}
            >
              {/* Header Nhóm cha (chạm để mở/đóng) */}
              <div
                onClick={() => toggleGroupAccordion(g.key)}
                style={{
                  padding: "9px 11px",
                  cursor: "pointer",
                  userSelect: "none",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, marginBottom: 5 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
                    <span
                      style={{
                        width: 9,
                        height: 9,
                        borderRadius: "50%",
                        background: g.color,
                        flexShrink: 0,
                      }}
                    />
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: T.ink }}>
                      {g.label} <span style={{ fontWeight: 500, color: T.inkSoft }}>({g.pct}%)</span>
                    </span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: !g.isSavingsGroup && vis.tier >= 90 ? vis.badgeText : T.tealDark }}>
                      {fmtVND(g.spent)} / {fmtVND(g.limit)}
                    </span>
                    {isExpanded ? <ChevronUp size={15} color={T.inkSoft} /> : <ChevronDown size={15} color={T.inkSoft} />}
                  </div>
                </div>

                {/* Thanh tiến trình mảnh đổi màu động theo ngưỡng 75-90-100% */}
                <div style={{ height: 5, borderRadius: 99, background: "#E5E0D0", overflow: "hidden" }}>
                  <div
                    style={{
                      width: `${Math.min(100, pctUsed)}%`,
                      height: "100%",
                      background: vis.color,
                      borderRadius: 99,
                      transition: "width 0.25s ease, background 0.25s ease",
                    }}
                  />
                </div>
              </div>

              {/* Nội dung bên trong Accordion khi mở */}
              {isExpanded && (
                <div
                  style={{
                    borderTop: `1px dashed ${T.border}`,
                    background: "#FAF8F1",
                    padding: "8px 11px",
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                  }}
                >
                  {g.isSavingsGroup ? (
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                      <div style={{ fontSize: 11.5, color: T.inkSoft, lineHeight: 1.4 }}>
                        Đã trích vào hũ kỳ này: <strong style={{ color: T.tealDark }}>{fmtVND(g.spent)}</strong> / Mục tiêu <strong style={{ color: T.ink }}>{fmtVND(g.limit)}</strong>
                      </div>
                      {onScrollToSavingsJar && (
                        <button
                          type="button"
                          onClick={onScrollToSavingsJar}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 3,
                            padding: "4px 9px",
                            borderRadius: 8,
                            border: `1px solid ${T.gold}`,
                            background: "rgba(217,164,65,0.16)",
                            color: T.goldDark,
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          <span>Xem Hũ tiết kiệm</span>
                          <ArrowUpRight size={12} />
                        </button>
                      )}
                    </div>
                  ) : (
                    g.children.map((child) => {
                      const meta = catMetaFn ? catMetaFn(child.catId) : { label: child.catId, color: T.teal };
                      const IconComp = meta.Icon;
                      const cap = Number(child.cap) || 0;
                      const hasCap = cap > 0;
                      const childPct = hasCap ? (child.spent / cap) * 100 : 0;
                      const childOver = hasCap ? Math.max(0, child.spent - cap) : 0;
                      const childVis = hasCap ? getThresholdVisual(childPct, childOver) : null;
                      const rowKey = `${g.key}:${child.catId}`;
                      const isEditingThis = editingCapKey === rowKey;
                      const isHousingReserved = child.catId === "housing" && housingVirtualReserved > 0;

                      // Tính tổng trần các danh mục con khác trong cùng Nhóm cha
                      const otherCapsSum = g.children
                        .filter((c) => c.catId !== child.catId && !c.readOnlyCap)
                        .reduce((s, c) => s + (Number(c.cap) || 0), 0);
                      const maxAllowed = Math.max(0, g.limit - otherCapsSum);
                      const draftVal = parseThousands(capDraftStr) || 0;
                      const isExceedingGroup = g.limit > 0 && draftVal > maxAllowed;

                      return (
                        <div key={rowKey} style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 0, flex: 1 }}>
                              {IconComp && (
                                <span
                                  style={{
                                    width: 24,
                                    height: 24,
                                    borderRadius: 7,
                                    background: meta.bg || "#EFECE0",
                                    color: meta.iconColor || meta.color,
                                    display: "inline-flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    flexShrink: 0,
                                  }}
                                >
                                  <IconComp size={13} />
                                </span>
                              )}
                              <div style={{ minWidth: 0, flex: 1 }}>
                                <div style={{ display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap" }}>
                                  <span style={{ fontSize: 12, fontWeight: 600, color: T.ink }}>
                                    {child.subLabel || meta.label}
                                  </span>
                                  {isHousingReserved && (
                                    <span
                                      style={{
                                        fontSize: 9.5,
                                        fontWeight: 700,
                                        padding: "1px 6px",
                                        borderRadius: 6,
                                        background: "rgba(31,111,99,0.12)",
                                        color: T.tealDark,
                                      }}
                                    >
                                      Đã giữ chỗ cố định
                                    </span>
                                  )}
                                </div>
                                <div style={{ fontSize: 11, color: childVis && childVis.tier >= 90 ? childVis.badgeText : T.inkSoft }}>
                                  {hasCap ? `${fmtVND(child.spent)} / ${fmtVND(cap)}` : fmtVND(child.spent)}
                                </div>
                              </div>
                            </div>

                            {!child.readOnlyCap && !isEditingThis && (
                              <button
                                type="button"
                                onClick={() => openCapEditor(g.key, child.catId, cap)}
                                style={{
                                  background: "none",
                                  border: hasCap ? `1px solid ${T.border}` : "none",
                                  borderRadius: 7,
                                  padding: hasCap ? "3px 8px" : "3px 4px",
                                  fontSize: 11,
                                  fontWeight: 600,
                                  color: hasCap ? T.inkSoft : T.teal,
                                  cursor: "pointer",
                                  flexShrink: 0,
                                }}
                              >
                                {hasCap ? "Sửa" : "Đặt trần"}
                              </button>
                            )}
                          </div>

                          {/* Thanh tiến trình siêu mảnh cho danh mục đã đặt trần */}
                          {hasCap && (
                            <div style={{ height: 4, borderRadius: 99, background: "#E5E0D0", overflow: "hidden", marginLeft: 31 }}>
                              <div
                                style={{
                                  width: `${Math.min(100, childPct)}%`,
                                  height: "100%",
                                  background: childVis?.color || T.teal,
                                  borderRadius: 99,
                                }}
                              />
                            </div>
                          )}

                          {/* Ô nhập trần tại chỗ (Inline Popover) */}
                          {isEditingThis && (
                            <div
                              style={{
                                marginLeft: 31,
                                background: T.card,
                                border: `1px solid ${T.teal}`,
                                borderRadius: 9,
                                padding: "8px 9px",
                                display: "flex",
                                flexDirection: "column",
                                gap: 6,
                              }}
                            >
                              {isHousingReserved && (
                                <div style={{ fontSize: 10.5, color: T.tealDark, lineHeight: 1.35 }}>
                                  Lưu ý: Bạn đã giữ chỗ <strong>{fmtVND(housingVirtualReserved)}</strong> trong Khấu trừ ảo cho tiền nhà/điện nước.
                                </div>
                              )}
                              <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
                                <input
                                  autoFocus
                                  type="text"
                                  inputMode="numeric"
                                  placeholder="Nhập trần tối đa (đ)"
                                  value={capDraftStr}
                                  onChange={(e) => handleNumericChange(e, (f) => setCapDraftStr(f))}
                                  style={{
                                    flex: 1,
                                    padding: "5px 8px",
                                    borderRadius: 7,
                                    border: `1px solid ${isExceedingGroup ? T.gold : T.border}`,
                                    fontSize: 12,
                                    background: T.paper,
                                  }}
                                />
                                <button
                                  type="button"
                                  disabled={isExceedingGroup || saving}
                                  onClick={() => handleSaveCategoryCap(g, child.catId)}
                                  style={{
                                    padding: "5px 9px",
                                    borderRadius: 7,
                                    border: "none",
                                    background: isExceedingGroup ? "#9BB7B2" : T.teal,
                                    color: "#fff",
                                    fontSize: 11.5,
                                    fontWeight: 700,
                                    cursor: isExceedingGroup ? "not-allowed" : "pointer",
                                  }}
                                >
                                  Lưu
                                </button>
                                {hasCap && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveCategoryCap(child.catId)}
                                    style={{
                                      padding: "5px 8px",
                                      borderRadius: 7,
                                      border: `1px solid ${T.border}`,
                                      background: T.paper,
                                      color: T.brick,
                                      fontSize: 11,
                                      fontWeight: 600,
                                      cursor: "pointer",
                                    }}
                                  >
                                    Gỡ trần
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setEditingCapKey(null)}
                                  style={{
                                    padding: "5px 6px",
                                    borderRadius: 7,
                                    border: "none",
                                    background: "none",
                                    color: T.inkSoft,
                                    fontSize: 11,
                                    cursor: "pointer",
                                  }}
                                >
                                  Hủy
                                </button>
                              </div>

                              {/* Cảnh báo chống vượt hạn mức Nhóm cha */}
                              {isExceedingGroup && (
                                <div
                                  style={{
                                    background: "rgba(217, 164, 65, 0.16)",
                                    border: `1px solid ${T.gold}`,
                                    borderRadius: 7,
                                    padding: "6px 8px",
                                    fontSize: 11,
                                    color: T.goldDark,
                                    lineHeight: 1.4,
                                  }}
                                >
                                  <div style={{ display: "flex", alignItems: "flex-start", gap: 5, marginBottom: 4 }}>
                                    <AlertTriangle size={13} color={T.goldDark} style={{ flexShrink: 0, marginTop: 1 }} />
                                    <span>
                                      Tổng trần các mục con đang vượt hạn mức nhóm <strong>{g.label}</strong> ({fmtVND(g.limit)}). Cân nhắc giảm xuống tối đa <strong>{fmtVND(maxAllowed)}</strong>.
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => setCapDraftStr(formatThousands(maxAllowed))}
                                    style={{
                                      padding: "3px 8px",
                                      borderRadius: 6,
                                      border: `1px solid ${T.goldDark}`,
                                      background: T.card,
                                      color: T.goldDark,
                                      fontSize: 10.5,
                                      fontWeight: 700,
                                      cursor: "pointer",
                                    }}
                                  >
                                    Đặt bằng mức tối đa còn lại ({fmtVND(maxAllowed)})
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Tính năng đặc trưng Phương pháp 1: Thứ tự ưu tiên món cần mua trong tháng */}
      {method === "method1_priority" && (
        <div
          style={{
            background: T.paper,
            borderRadius: 10,
            padding: "10px 11px",
            border: `1px dashed ${T.teal}`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
            <ListOrdered size={15} color={T.teal} />
            <span style={{ fontSize: 12, fontWeight: 700, color: T.tealDark }}>
              Thứ tự ưu tiên món cần mua trong tháng
            </span>
          </div>
          <div style={{ fontSize: 10.5, color: T.inkSoft, marginBottom: 8 }}>
            Ưu tiên giải quyết món số 1 trước khi chi cho các món tiếp theo.
          </div>

          <form onSubmit={addPriorityItem} style={{ display: "flex", gap: 6, marginBottom: 8 }}>
            <input
              type="text"
              placeholder="Tên món cần mua..."
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              style={{
                flex: 1.5,
                padding: "6px 8px",
                borderRadius: 7,
                border: `1px solid ${T.border}`,
                fontSize: 11.5,
                background: T.card,
              }}
            />
            <input
              type="text"
              inputMode="numeric"
              placeholder="Dự kiến (đ)"
              value={newItemAmt}
              onChange={(e) => handleNumericChange(e, (f) => setNewItemAmt(f))}
              style={{
                flex: 1,
                minWidth: 75,
                padding: "6px 8px",
                borderRadius: 7,
                border: `1px solid ${T.border}`,
                fontSize: 11.5,
                background: T.card,
              }}
            />
            <button
              type="submit"
              style={{
                background: T.teal,
                color: "#fff",
                border: "none",
                borderRadius: 7,
                padding: "6px 10px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
              }}
              title="Thêm vào danh sách ưu tiên"
            >
              <Plus size={14} />
            </button>
          </form>

          {priorityItems.length === 0 ? (
            <div style={{ fontSize: 11, color: T.inkSoft, fontStyle: "italic" }}>
              Chưa có món nào. Thêm món ưu tiên số 1 ở trên!
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              {priorityItems.map((item, idx) => (
                <div
                  key={item.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    background: T.card,
                    padding: "6px 8px",
                    borderRadius: 7,
                    border: `1px solid ${T.border}`,
                  }}
                >
                  <span
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: "50%",
                      background: item.done ? "#388E3C" : T.teal,
                      color: "#fff",
                      fontSize: 10.5,
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    {idx + 1}
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(item.done)}
                    onChange={() => togglePriorityDone(item.id)}
                    style={{ accentColor: T.teal, cursor: "pointer" }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 11.5,
                        fontWeight: 600,
                        color: item.done ? T.inkSoft : T.ink,
                        textDecoration: item.done ? "line-through" : "none",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {item.name}
                    </div>
                    {item.estimated_amount > 0 && (
                      <div style={{ fontSize: 10, color: T.inkSoft }}>
                        {fmtVND(item.estimated_amount)}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => movePriorityItem(idx, -1)}
                    disabled={idx === 0}
                    style={{ background: "none", border: "none", cursor: idx === 0 ? "default" : "pointer", opacity: idx === 0 ? 0.3 : 0.8, padding: 2 }}
                  >
                    <ArrowUp size={13} color={T.ink} />
                  </button>
                  <button
                    type="button"
                    onClick={() => movePriorityItem(idx, 1)}
                    disabled={idx === priorityItems.length - 1}
                    style={{ background: "none", border: "none", cursor: idx === priorityItems.length - 1 ? "default" : "pointer", opacity: idx === priorityItems.length - 1 ? 0.3 : 0.8, padding: 2 }}
                  >
                    <ArrowDown size={13} color={T.ink} />
                  </button>
                  <button
                    type="button"
                    onClick={() => removePriorityItem(item.id)}
                    style={{ background: "none", border: "none", cursor: "pointer", padding: 2 }}
                  >
                    <Trash2 size={13} color={T.brick} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tính năng đặc trưng Phương pháp 3: Bảng theo dõi Thu – Chi – Tồn theo tháng */}
      {method === "method3_need_want_save" && (
        <div
          style={{
            background: T.paper,
            borderRadius: 10,
            padding: "10px 11px",
            border: `1px solid ${T.border}`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Table2 size={15} color={T.teal} />
              <span style={{ fontSize: 12, fontWeight: 700, color: T.tealDark }}>
                Bảng Thu – Chi – Tồn tháng {monthlyStats.monthLabel}
              </span>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, fontSize: 11.5, marginBottom: monthlyStats.surplus > 0 ? 8 : 0 }}>
            <div style={{ background: T.card, padding: "7px 9px", borderRadius: 7, border: `1px solid ${T.border}` }}>
              <div style={{ fontSize: 10, color: T.inkSoft }}>
                {monthlyStats.usingPlannedBudget ? "Ngân sách dự kiến" : "Tổng Thu tháng này"}
              </div>
              <div style={{ fontWeight: 700, color: T.tealDark }}>{fmtVND(monthlyStats.baseIncome)}</div>
            </div>
            <div style={{ background: T.card, padding: "7px 9px", borderRadius: 7, border: `1px solid ${T.border}` }}>
              <div style={{ fontSize: 10, color: T.inkSoft }}>Số Tồn hiện tại</div>
              <div style={{ fontWeight: 700, color: monthlyStats.surplus >= 0 ? "#16A34A" : T.brick }}>
                {fmtVND(monthlyStats.surplus)}
              </div>
            </div>
            <div style={{ background: T.card, padding: "7px 9px", borderRadius: 7, border: `1px solid ${T.border}` }}>
              <div style={{ fontSize: 10, color: T.inkSoft }}>Đã Chi Cần thiết</div>
              <div style={{ fontWeight: 700, color: T.ink }}>{fmtVND(monthlyStats.spentNeed)}</div>
            </div>
            <div style={{ background: T.card, padding: "7px 9px", borderRadius: 7, border: `1px solid ${T.border}` }}>
              <div style={{ fontSize: 10, color: T.inkSoft }}>Đã Chi Mong muốn</div>
              <div style={{ fontWeight: 700, color: "#D97706" }}>{fmtVND(monthlyStats.spentWant)}</div>
            </div>
          </div>

          {monthlyStats.surplus > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {priorityGoal && (
                <button
                  type="button"
                  onClick={() => {
                    onTransferSurplusToJar?.(
                      monthlyStats.surplus,
                      `Chuyển số Tồn tháng ${monthlyStats.monthLabel}`,
                      { autoAllocatePriority1: true }
                    );
                  }}
                  style={{
                    width: "100%",
                    background: T.tealDark,
                    color: "#F1EEE3",
                    border: "none",
                    borderRadius: 8,
                    padding: "8px 10px",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                  }}
                >
                  <PiggyBank size={15} />
                  <span>Đẩy Tồn ({fmtVND(monthlyStats.surplus)}) vào Quỹ {priorityGoal.icon} {priorityGoal.name}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onTransferSurplusToJar?.(
                    monthlyStats.surplus,
                    `Chuyển số Tồn tháng ${monthlyStats.monthLabel}`,
                    { autoAllocatePriority1: false }
                  );
                }}
                style={{
                  width: "100%",
                  background: T.gold,
                  color: "#3A2A08",
                  border: "none",
                  borderRadius: 8,
                  padding: "8px 10px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                }}
              >
                <PiggyBank size={15} />
                <span>
                  {priorityGoal
                    ? `Giữ Tồn (${fmtVND(monthlyStats.surplus)}) ở Dự phòng tự do`
                    : `Chuyển số Tồn (${fmtVND(monthlyStats.surplus)}) vào Hũ tiết kiệm`}
                </span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
