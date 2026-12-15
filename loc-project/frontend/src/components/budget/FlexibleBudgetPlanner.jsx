import React, { useState, useEffect, useMemo } from "react";
import {
  Sliders, CheckCircle2, Plus, Trash2, ArrowUp, ArrowDown,
  PiggyBank, RotateCcw, ListOrdered, Table2, Layers,
} from "lucide-react";
import {
  BUDGET_METHODS,
  getMethodDef,
  getDefaultAllocations,
  normalizeAllocations,
  rebalanceAllocations,
} from "../../utils/budgetMethods";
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

const fmtVND = (n) => Math.round(Number(n) || 0).toLocaleString("vi-VN") + " đ";

export default function FlexibleBudgetPlanner({
  budgetPlan,
  onSavePlan,
  transactions = [],
  priorityGoal = null,
  onTransferSurplusToJar,
  onToast,
}) {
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
  const [customMode, setCustomMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);

  // Method 1: New priority item form
  const [newItemName, setNewItemName] = useState("");
  const [newItemAmt, setNewItemAmt] = useState("");

  useEffect(() => {
    if (!budgetPlan) return;
    const m = budgetPlan.method || "method2_60_10_5_5_20";
    setMethod(m);
    setTotalBudgetStr(formatThousands(budgetPlan.total_budget || 0));
    setAllocations(normalizeAllocations(m, budgetPlan.allocations));
    setPriorityItems(
      Array.isArray(budgetPlan.priority_items) ? budgetPlan.priority_items : []
    );
  }, [budgetPlan]);

  const methodDef = getMethodDef(method);
  const totalBudget = parseThousands(totalBudgetStr) || 0;

  // Khi chuyển phương pháp -> nạp tỷ lệ mặc định của phương pháp đó
  function handleSelectMethod(nextMethodId) {
    setMethod(nextMethodId);
    setAllocations(getDefaultAllocations(nextMethodId));
    setSavedFlash(false);
  }

  function handleSliderChange(groupKey, newVal) {
    setAllocations((prev) => rebalanceAllocations(method, prev, groupKey, newVal));
    setSavedFlash(false);
  }

  function handleResetDefault() {
    setAllocations(getDefaultAllocations(method));
    setSavedFlash(false);
  }

  async function persistPlan(nextItems = priorityItems) {
    setSaving(true);
    try {
      await onSavePlan({
        method,
        total_budget: totalBudget,
        allocations,
        priority_items: nextItems,
      });
      setSavedFlash(true);
      setTimeout(() => setSavedFlash(false), 2200);
    } finally {
      setSaving(false);
    }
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
    persistPlan(updated);
  }

  function togglePriorityDone(id) {
    const updated = priorityItems.map((it) =>
      it.id === id ? { ...it, done: !it.done } : it
    );
    setPriorityItems(updated);
    persistPlan(updated);
  }

  function movePriorityItem(index, dir) {
    const target = index + dir;
    if (target < 0 || target >= priorityItems.length) return;
    const updated = [...priorityItems];
    const [moved] = updated.splice(index, 1);
    updated.splice(target, 0, moved);
    setPriorityItems(updated);
    persistPlan(updated);
  }

  function removePriorityItem(id) {
    const updated = priorityItems.filter((it) => it.id !== id);
    setPriorityItems(updated);
    persistPlan(updated);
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
      {/* Header */}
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
            onChange={(e) => {
              handleNumericChange(e, (f) => setTotalBudgetStr(f));
              setSavedFlash(false);
            }}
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
        {/* Quick presets */}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
          {[2000000, 3000000, 4000000, 5000000].map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => {
                setTotalBudgetStr(formatThousands(val));
                setSavedFlash(false);
              }}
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

      {/* Stacked Allocation Bar */}
      <div
        style={{
          height: 10,
          borderRadius: 99,
          overflow: "hidden",
          display: "flex",
          background: "#EAE6DA",
          marginBottom: 10,
        }}
      >
        {methodDef.groups.map((g) => {
          const pct = Number(allocations[g.key]) || 0;
          if (pct <= 0) return null;
          return (
            <div
              key={g.key}
              style={{
                width: `${pct}%`,
                background: g.color,
                transition: "width 0.2s ease",
              }}
              title={`${g.label}: ${pct}%`}
            />
          );
        })}
      </div>

      {/* Chi tiết các nhóm + Thanh trượt tùy chỉnh 100% */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 12 }}>
        {methodDef.groups.map((g) => {
          const pct = Number(allocations[g.key]) || 0;
          const amount = Math.round((totalBudget * pct) / 100);
          return (
            <div
              key={g.key}
              style={{
                background: T.paper,
                borderRadius: 9,
                padding: "8px 10px",
                border: `1px solid ${T.border}`,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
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
                  <span style={{ fontSize: 12, fontWeight: 700, color: T.ink }}>{g.label}</span>
                  <span style={{ fontSize: 10.5, color: T.inkSoft }}>({pct}%)</span>
                </div>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: T.tealDark, whiteSpace: "nowrap" }}>
                  {fmtVND(amount)}
                </span>
              </div>
              <div style={{ fontSize: 10, color: T.inkSoft, marginTop: 2 }}>{g.hint}</div>

              {customMode && (
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6 }}>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={pct}
                    aria-label={`Tỷ lệ ${g.label}`}
                    onChange={(e) => handleSliderChange(g.key, e.target.value)}
                    style={{ flex: 1, accentColor: g.color, cursor: "pointer" }}
                  />
                  <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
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
                    <span style={{ fontSize: 11, color: T.inkSoft }}>%</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {customMode && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11, color: T.inkSoft }}>
            <span>
              Tổng tỷ lệ:{" "}
              <strong style={{ color: totalPct === 100 ? T.tealDark : T.brick }}>{totalPct}%</strong>{" "}
              (tự động cân bằng 100%)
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
        )}
      </div>

      {/* Tính năng đặc trưng Phương pháp 1: Thứ tự ưu tiên món cần mua trong tháng */}
      {method === "method1_priority" && (
        <div
          style={{
            background: T.paper,
            borderRadius: 10,
            padding: "10px 11px",
            border: `1px dashed ${T.teal}`,
            marginBottom: 12,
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
            marginBottom: 12,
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

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, fontSize: 11.5, marginBottom: 8 }}>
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

      {/* Nút Lưu kế hoạch */}
      <button
        type="button"
        disabled={saving}
        onClick={() => persistPlan(priorityItems)}
        style={{
          width: "100%",
          background: savedFlash ? "#388E3C" : T.teal,
          color: "#fff",
          border: "none",
          borderRadius: 9,
          padding: "9px 12px",
          fontSize: 12.5,
          fontWeight: 700,
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
          transition: "background 0.2s",
        }}
      >
        <CheckCircle2 size={15} />
        <span>{saving ? "Đang lưu..." : savedFlash ? "Đã lưu kế hoạch ngân sách!" : "Lưu kế hoạch ngân sách"}</span>
      </button>
    </div>
  );
}
