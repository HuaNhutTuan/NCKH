import React, { useState, useMemo } from "react";
import {
  Target,
  Plus,
  ArrowLeftRight,
  CheckCircle2,
  Sparkles,
  AlertTriangle,
  Trash2,
  X,
  Clock,
  TrendingUp,
  ShieldCheck,
} from "lucide-react";
import { formatThousands, parseThousands, handleNumericChange } from "../../utils/format";
import {
  GOAL_TEMPLATES,
  getTodayVNStr,
  addDaysToDateStr,
  getDaysRemaining,
  classifyTermType,
  computeSavingPace,
  computePacingStatus,
  computeTransferTradeOff,
} from "../../utils/savingsGoals";

const T = {
  paper: "#F1EEE3",
  ink: "#20302C",
  inkSoft: "#5B6660",
  teal: "#1F6F63",
  tealDark: "#123F38",
  tealAccent: "#0D9488",
  gold: "#D9A441",
  goldDark: "#8C6620",
  brick: "#AE4C3B",
  card: "#FBFAF4",
  border: "#D9D3C1",
};

const fmtVND = (n) => Math.round(Number(n) || 0).toLocaleString("vi-VN") + " đ";

export default function SavingsGoalsSection({
  savingsJar,
  savingsGoals = [],
  onCreateGoal,
  onAllocateGoal,
  onTransferGoal,
  onDisburseGoal,
  onDeleteGoal,
  onToast,
}) {
  const [filterTab, setFilterTab] = useState("all"); // "all" | "short" | "medium"
  const [showCreate, setShowCreate] = useState(false);

  // Create Goal Modal state (4 bước chạm)
  const [selectedTemplate, setSelectedTemplate] = useState(GOAL_TEMPLATES[1]);
  const [goalName, setGoalName] = useState("");
  const [targetDraft, setTargetDraft] = useState("");
  const [deadlineDraft, setDeadlineDraft] = useState(() => addDaysToDateStr(getTodayVNStr(), 60));
  const [priorityDraft, setPriorityDraft] = useState(1);
  const [creating, setCreating] = useState(false);

  // Allocate Modal state (+ Nạp thêm từ Dự phòng tự do)
  const [allocGoal, setAllocGoal] = useState(null);
  const [allocDraft, setAllocDraft] = useState("");
  const [allocBusy, setAllocBusy] = useState(false);

  // Transfer Modal state (Chuyển quỹ + Cảnh báo đánh đổi)
  const [transferSource, setTransferSource] = useState(null);
  const [transferTargetId, setTransferTargetId] = useState("");
  const [transferDraft, setTransferDraft] = useState("");
  const [transferBusy, setTransferBusy] = useState(false);

  // Disburse Confirmation Modal state (Sử dụng quỹ khi đạt 100%)
  const [disburseGoalItem, setDisburseGoalItem] = useState(null);
  const [disburseBusy, setDisburseBusy] = useState(false);

  const todayStr = getTodayVNStr();
  const freeReserve = Math.max(0, Number(savingsJar?.free_reserve) || 0);

  const activeGoals = useMemo(
    () => savingsGoals.filter((g) => g.status === "active"),
    [savingsGoals]
  );

  const filteredGoals = useMemo(() => {
    if (filterTab === "short") return savingsGoals.filter((g) => g.term_type === "short");
    if (filterTab === "medium") return savingsGoals.filter((g) => g.term_type === "medium");
    return savingsGoals;
  }, [savingsGoals, filterTab]);

  const shortCount = savingsGoals.filter((g) => g.term_type === "short").length;
  const mediumCount = savingsGoals.filter((g) => g.term_type === "medium").length;

  // Live calculations for Create Goal Modal
  const parsedTarget = parseThousands(targetDraft);
  const previewDaysLeft = getDaysRemaining(deadlineDraft, todayStr);
  const previewTerm = classifyTermType(previewDaysLeft);
  const previewPace = computeSavingPace(parsedTarget, previewDaysLeft);

  function openCreateModal() {
    const defTpl = GOAL_TEMPLATES[1];
    setSelectedTemplate(defTpl);
    setGoalName("");
    setTargetDraft("");
    setDeadlineDraft(addDaysToDateStr(todayStr, 60));
    setPriorityDraft(1);
    setShowCreate(true);
  }

  async function handleCreateSubmit(e) {
    e.preventDefault();
    const finalName = goalName.trim() || selectedTemplate.defaultName;
    if (!finalName) {
      onToast?.({ message: "Vui lòng nhập tên quỹ mục tiêu.", type: "error" });
      return;
    }
    if (!parsedTarget || parsedTarget <= 0) {
      onToast?.({ message: "Vui lòng nhập số tiền đích hợp lệ.", type: "error" });
      return;
    }
    if (!deadlineDraft) {
      onToast?.({ message: "Vui lòng chọn ngày hoàn thành.", type: "error" });
      return;
    }
    setCreating(true);
    try {
      await onCreateGoal({
        name: finalName,
        icon: selectedTemplate.icon,
        template_key: selectedTemplate.key,
        target_amount: parsedTarget,
        deadline: deadlineDraft,
        priority: priorityDraft,
      });
      setShowCreate(false);
    } finally {
      setCreating(false);
    }
  }

  async function handleAllocateSubmit(e) {
    e.preventDefault();
    if (!allocGoal) return;
    const amt = parseThousands(allocDraft);
    if (!amt || amt <= 0) {
      onToast?.({ message: "Vui lòng nhập số tiền hợp lệ.", type: "error" });
      return;
    }
    if (amt > freeReserve) {
      onToast?.({
        message: `Dự phòng tự do chỉ còn ${fmtVND(freeReserve)}.`,
        type: "error",
      });
      return;
    }
    setAllocBusy(true);
    try {
      await onAllocateGoal(allocGoal.id, amt);
      setAllocGoal(null);
      setAllocDraft("");
    } finally {
      setAllocBusy(false);
    }
  }

  function openTransferModal(goal) {
    const others = activeGoals.filter((g) => g.id !== goal.id);
    if (others.length === 0) {
      onToast?.({
        message: "Cần ít nhất 2 quỹ mục tiêu đang hoạt động để chuyển quỹ.",
        type: "info",
      });
      return;
    }
    setTransferSource(goal);
    setTransferTargetId(String(others[0].id));
    setTransferDraft("");
  }

  const parsedTransferAmt = parseThousands(transferDraft);
  const tradeOff = useMemo(() => {
    if (!transferSource || !parsedTransferAmt || parsedTransferAmt <= 0) return null;
    return computeTransferTradeOff(transferSource, parsedTransferAmt, todayStr);
  }, [transferSource, parsedTransferAmt, todayStr]);

  async function handleTransferSubmit(e) {
    e.preventDefault();
    if (!transferSource || !transferTargetId) return;
    if (!parsedTransferAmt || parsedTransferAmt <= 0) {
      onToast?.({ message: "Vui lòng nhập số tiền chuyển hợp lệ.", type: "error" });
      return;
    }
    if (parsedTransferAmt > transferSource.current_amount) {
      onToast?.({ message: "Số tiền chuyển vượt quá số dư hiện có của quỹ.", type: "error" });
      return;
    }
    setTransferBusy(true);
    try {
      await onTransferGoal({
        from_goal_id: transferSource.id,
        to_goal_id: Number(transferTargetId),
        amount: parsedTransferAmt,
      });
      setTransferSource(null);
      setTransferDraft("");
    } finally {
      setTransferBusy(false);
    }
  }

  async function handleConfirmDisburse() {
    if (!disburseGoalItem || disburseBusy) return;
    setDisburseBusy(true);
    try {
      await onDisburseGoal(disburseGoalItem.id);
      setDisburseGoalItem(null);
    } finally {
      setDisburseBusy(false);
    }
  }

  return (
    <div
      style={{
        background: T.card,
        border: `1px solid ${T.border}`,
        borderRadius: 14,
        padding: "14px 14px 16px",
        marginBottom: 14,
      }}
    >
      {/* Header + Nút Tạo quỹ mới */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: 9,
              background: "rgba(31, 111, 99, 0.12)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Target size={16} color={T.teal} />
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, fontFamily: "'Space Grotesk',sans-serif", color: T.tealDark }}>
              Quỹ mục tiêu
            </div>
            <div style={{ fontSize: 10.5, color: T.inkSoft }}>
              Ngăn con trong Hũ tiết kiệm · Dự phòng tự do: <strong style={{ color: T.tealDark }}>{fmtVND(freeReserve)}</strong>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          style={{
            background: T.teal,
            color: "#fff",
            border: "none",
            borderRadius: 9,
            padding: "7px 11px",
            fontSize: 12,
            fontWeight: 700,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 4,
            whiteSpace: "nowrap",
          }}
        >
          <Plus size={14} /> Tạo quỹ mới
        </button>
      </div>

      {/* Thanh chuyển đổi lọc nhanh: Tất cả | Ngắn hạn | Trung hạn */}
      <div
        style={{
          display: "flex",
          gap: 6,
          background: T.paper,
          padding: 4,
          borderRadius: 10,
          marginBottom: 12,
        }}
      >
        {[
          { id: "all", label: `Tất cả (${savingsGoals.length})` },
          { id: "short", label: `Ngắn hạn (${shortCount})` },
          { id: "medium", label: `Trung hạn (${mediumCount})` },
        ].map((tab) => {
          const active = filterTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id)}
              style={{
                flex: 1,
                border: "none",
                borderRadius: 7,
                padding: "6px 8px",
                fontSize: 11.5,
                fontWeight: active ? 700 : 600,
                background: active ? T.tealDark : "transparent",
                color: active ? "#F1EEE3" : T.inkSoft,
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Danh sách thẻ Quỹ mục tiêu */}
      {filteredGoals.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            padding: "18px 12px",
            background: T.paper,
            borderRadius: 11,
            border: `1px dashed ${T.border}`,
          }}
        >
          <div style={{ fontSize: 12.5, fontWeight: 600, color: T.ink, marginBottom: 4 }}>
            {savingsGoals.length === 0
              ? "Chưa có quỹ mục tiêu nào"
              : "Không có quỹ nào trong nhóm kỳ hạn này"}
          </div>
          <div style={{ fontSize: 11, color: T.inkSoft, marginBottom: 10 }}>
            Tách riêng các mục tiêu như Lệ phí TOEIC, Đổi Laptop, Giáo trình... để về đích đúng hạn.
          </div>
          {savingsGoals.length === 0 && (
            <button
              type="button"
              onClick={openCreateModal}
              style={{
                background: T.gold,
                color: "#3A2A08",
                border: "none",
                borderRadius: 8,
                padding: "7px 14px",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              + Khởi tạo quỹ đầu tiên
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {filteredGoals.map((goal) => {
            const isShort = goal.term_type === "short";
            const isCompleted = goal.status === "completed";
            const isReadyToDisburse = !isCompleted && goal.current_amount >= goal.target_amount;
            const accentColor = isCompleted || isReadyToDisburse
              ? "#16A34A"
              : isShort
                ? T.teal
                : T.gold;
            const daysLeft = getDaysRemaining(goal.deadline, todayStr);
            const pacing = computePacingStatus(goal, todayStr);
            const pct = Math.min(100, Math.round((goal.current_amount / Math.max(1, goal.target_amount)) * 100));
            const paceInfo = computeSavingPace(Math.max(0, goal.target_amount - goal.current_amount), daysLeft);

            return (
              <div
                key={goal.id}
                style={{
                  background: isReadyToDisburse ? "#F0FDF4" : T.paper,
                  border: `1.5px solid ${isReadyToDisburse ? "#16A34A" : T.border}`,
                  borderRadius: 12,
                  padding: "12px 12px 11px",
                  opacity: isCompleted ? 0.82 : 1,
                }}
              >
                {/* Header thẻ */}
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, marginBottom: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                    <span style={{ fontSize: 20, lineHeight: 1 }}>{goal.icon || "🎯"}</span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: T.ink, wordBreak: "break-word" }}>
                        {goal.name}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap", marginTop: 2 }}>
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 700,
                            padding: "1px 7px",
                            borderRadius: 6,
                            background: isShort ? "rgba(31, 111, 99, 0.14)" : "rgba(217, 164, 65, 0.2)",
                            color: isShort ? T.tealDark : T.goldDark,
                          }}
                        >
                          {isShort ? "Ngắn hạn" : "Trung hạn"}
                        </span>
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 600,
                            color: T.inkSoft,
                            background: "rgba(32, 48, 44, 0.06)",
                            padding: "1px 6px",
                            borderRadius: 6,
                          }}
                        >
                          Ưu tiên {goal.priority}
                        </span>
                      </div>
                    </div>
                  </div>

                  {!isCompleted && (
                    <button
                      type="button"
                      onClick={() => onDeleteGoal(goal)}
                      title="Xóa quỹ mục tiêu"
                      style={{
                        background: "none",
                        border: "none",
                        color: T.inkSoft,
                        cursor: "pointer",
                        padding: 3,
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>

                {/* LỚP 1 — Thanh tiến độ phân chặng 25% – 50% – 75% – 100% */}
                <div style={{ marginBottom: 8 }}>
                  <div
                    style={{
                      position: "relative",
                      height: 10,
                      borderRadius: 99,
                      background: "rgba(32, 48, 44, 0.1)",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${pct}%`,
                        height: "100%",
                        background: accentColor,
                        borderRadius: 99,
                        transition: "width 0.3s ease",
                      }}
                    />
                    {[25, 50, 75].map((m) => (
                      <div
                        key={m}
                        style={{
                          position: "absolute",
                          left: `${m}%`,
                          top: 0,
                          bottom: 0,
                          width: 2,
                          background: pct >= m ? "rgba(255,255,255,0.75)" : "rgba(32,48,44,0.18)",
                        }}
                      />
                    ))}
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginTop: 3, fontSize: 9.5 }}>
                    {[0, 25, 50, 75, 100].map((m) => {
                      const reached = pct >= m && m > 0;
                      return (
                        <span
                          key={m}
                          style={{
                            fontWeight: reached ? 700 : 500,
                            color: reached ? accentColor : T.inkSoft,
                          }}
                        >
                          {m}%
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* LỚP 2 — Huy hiệu "Tốc độ về đích" (Pacing Badge) */}
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
                  {isCompleted ? (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                        fontSize: 10.5,
                        fontWeight: 700,
                        padding: "3px 8px",
                        borderRadius: 7,
                        background: "rgba(22, 163, 74, 0.14)",
                        color: "#15803D",
                      }}
                    >
                      <CheckCircle2 size={12} /> Đã hoàn thành & giải ngân
                    </span>
                  ) : (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                        fontSize: 10.5,
                        fontWeight: 700,
                        padding: "3px 8px",
                        borderRadius: 7,
                        background:
                          pacing.status === "behind"
                            ? "rgba(217, 164, 65, 0.22)"
                            : "rgba(22, 163, 74, 0.14)",
                        color: pacing.status === "behind" ? T.goldDark : "#15803D",
                      }}
                    >
                      <TrendingUp size={12} />
                      {pacing.label}
                    </span>
                  )}

                  {!isCompleted && !isReadyToDisburse && (
                    <span style={{ fontSize: 10.5, color: T.inkSoft }}>
                      Nhịp:{" "}
                      <strong style={{ color: T.ink }}>
                        {isShort
                          ? `${fmtVND(paceInfo.weeklyPace)}/tuần`
                          : `${fmtVND(paceInfo.monthlyPace)}/tháng`}
                      </strong>
                    </span>
                  )}
                </div>

                {/* LỚP 3 — Số liệu đối chiếu & Thao tác nhanh */}
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: isCompleted ? 0 : 9 }}>
                  <div style={{ fontSize: 12, color: T.ink }}>
                    <strong style={{ color: accentColor }}>{fmtVND(goal.current_amount)}</strong>
                    <span style={{ color: T.inkSoft }}> / {fmtVND(goal.target_amount)} ({pct}%)</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, fontWeight: 600, color: T.inkSoft }}>
                    <Clock size={12} />
                    <span>{isCompleted ? "Hoàn tất" : `Còn ${daysLeft} ngày`}</span>
                  </div>
                </div>

                {!isCompleted && (
                  isReadyToDisburse ? (
                    <button
                      type="button"
                      onClick={() => setDisburseGoalItem(goal)}
                      style={{
                        width: "100%",
                        background: "#16A34A",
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
                      }}
                    >
                      <CheckCircle2 size={15} />
                      <span>Đạt mục tiêu · Sử dụng quỹ</span>
                    </button>
                  ) : (
                    <div style={{ display: "flex", gap: 7 }}>
                      <button
                        type="button"
                        onClick={() => {
                          setAllocGoal(goal);
                          setAllocDraft("");
                        }}
                        style={{
                          flex: 1,
                          background: T.tealDark,
                          color: "#F1EEE3",
                          border: "none",
                          borderRadius: 8,
                          padding: "7px 10px",
                          fontSize: 11.5,
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 4,
                        }}
                      >
                        <Plus size={13} /> Nạp thêm
                      </button>
                      <button
                        type="button"
                        onClick={() => openTransferModal(goal)}
                        style={{
                          flex: 1,
                          background: "rgba(217, 164, 65, 0.18)",
                          color: T.goldDark,
                          border: `1px solid ${T.gold}`,
                          borderRadius: 8,
                          padding: "7px 10px",
                          fontSize: 11.5,
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 4,
                        }}
                      >
                        <ArrowLeftRight size={13} /> Chuyển quỹ
                      </button>
                    </div>
                  )
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 1. MODAL TẠO QUỸ MỤC TIÊU (4 BƯỚC CHẠM) */}
      {showCreate && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(18, 63, 56, 0.65)",
            backdropFilter: "blur(3px)",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            zIndex: 10005,
            padding: 12,
          }}
        >
          <form
            onSubmit={handleCreateSubmit}
            style={{
              width: "100%",
              maxWidth: 440,
              maxHeight: "90vh",
              overflowY: "auto",
              background: T.paper,
              borderRadius: "20px 20px 16px 16px",
              border: `1px solid ${T.border}`,
              padding: "16px 16px 18px",
              boxShadow: "0 -8px 32px rgba(0,0,0,0.25)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div style={{ fontSize: 15, fontWeight: 700, fontFamily: "'Space Grotesk',sans-serif", color: T.tealDark }}>
                Khởi tạo Quỹ mục tiêu mới
              </div>
              <button type="button" onClick={() => setShowCreate(false)} style={{ background: "none", border: "none", cursor: "pointer", color: T.inkSoft }}>
                <X size={18} />
              </button>
            </div>

            {/* Bước 1: Chọn nhanh thẻ mẫu sinh viên */}
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: T.tealDark, marginBottom: 6 }}>
                1. Chọn mẫu sinh viên hoặc tự đặt tên
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 7 }}>
                {GOAL_TEMPLATES.map((tpl) => {
                  const active = selectedTemplate.key === tpl.key;
                  return (
                    <button
                      key={tpl.key}
                      type="button"
                      onClick={() => {
                        setSelectedTemplate(tpl);
                        if (tpl.defaultName) setGoalName(tpl.defaultName);
                        else setGoalName("");
                      }}
                      style={{
                        padding: "5px 9px",
                        borderRadius: 8,
                        border: `1px solid ${active ? T.teal : T.border}`,
                        background: active ? "rgba(31, 111, 99, 0.14)" : T.card,
                        color: active ? T.tealDark : T.ink,
                        fontSize: 11.5,
                        fontWeight: active ? 700 : 500,
                        cursor: "pointer",
                      }}
                    >
                      {tpl.icon} {tpl.label}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                placeholder="VD: Lệ phí thi TOEIC, Đổi Laptop..."
                value={goalName}
                onChange={(e) => setGoalName(e.target.value)}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: "8px 10px",
                  borderRadius: 9,
                  border: `1px solid ${T.border}`,
                  background: T.card,
                  fontSize: 13,
                  color: T.ink,
                }}
              />
            </div>

            {/* Bước 2: Số tiền đích & Ngày hoàn thành */}
            <div style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: T.tealDark }}>
                  2. Số tiền đích & Ngày hoàn thành
                </span>
                <span
                  style={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    padding: "2px 8px",
                    borderRadius: 6,
                    background: previewTerm === "short" ? "rgba(31, 111, 99, 0.16)" : "rgba(217, 164, 65, 0.24)",
                    color: previewTerm === "short" ? T.tealDark : T.goldDark,
                  }}
                >
                  {previewTerm === "short" ? "Ngắn hạn (≤ 180 ngày)" : "Trung hạn (> 180 ngày)"} · {previewDaysLeft} ngày
                </span>
              </div>

              <div style={{ display: "flex", gap: 8, marginBottom: 7 }}>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="Số tiền đích (VND)"
                  value={targetDraft}
                  onChange={(e) => handleNumericChange(e, setTargetDraft)}
                  style={{
                    flex: 1.2,
                    padding: "8px 10px",
                    borderRadius: 9,
                    border: `1px solid ${T.border}`,
                    background: T.card,
                    fontSize: 13,
                    color: T.ink,
                  }}
                />
                <input
                  type="date"
                  value={deadlineDraft}
                  min={todayStr}
                  onChange={(e) => setDeadlineDraft(e.target.value)}
                  style={{
                    flex: 1,
                    padding: "8px 9px",
                    borderRadius: 9,
                    border: `1px solid ${T.border}`,
                    background: T.card,
                    fontSize: 12,
                    color: T.ink,
                  }}
                />
              </div>

              {/* Chọn nhanh số ngày */}
              <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                {[30, 60, 180, 300, 365].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDeadlineDraft(addDaysToDateStr(todayStr, d))}
                    style={{
                      padding: "3px 8px",
                      borderRadius: 7,
                      border: `1px solid ${previewDaysLeft === d ? T.teal : T.border}`,
                      background: previewDaysLeft === d ? "rgba(31, 111, 99, 0.12)" : T.card,
                      fontSize: 10.5,
                      fontWeight: 600,
                      color: T.ink,
                      cursor: "pointer",
                    }}
                  >
                    {d} ngày
                  </button>
                ))}
              </div>
            </div>

            {/* Bước 3: Tính toán ngược Nhịp tiết kiệm cần thiết theo thời gian thực */}
            <div
              style={{
                background: T.card,
                border: `1px solid ${T.border}`,
                borderRadius: 10,
                padding: "9px 11px",
                marginBottom: 12,
                fontSize: 12,
                color: T.ink,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 5, fontWeight: 700, color: T.tealDark, marginBottom: 3 }}>
                <Sparkles size={14} color={T.goldDark} />
                <span>3. Nhịp tiết kiệm cần thiết</span>
              </div>
              {parsedTarget > 0 ? (
                <span>
                  Cần dành khoảng <strong style={{ color: T.tealDark }}>{fmtVND(previewPace.weeklyPace)}/tuần</strong> (hoặc{" "}
                  <strong style={{ color: T.goldDark }}>{fmtVND(previewPace.monthlyPace)}/tháng</strong>) để về đích đúng hạn.
                </span>
              ) : (
                <span style={{ color: T.inkSoft }}>Nhập số tiền đích để xem gợi ý nhịp tiết kiệm hàng tuần/tháng.</span>
              )}
            </div>

            {/* Bước 4: Mức độ ưu tiên */}
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: T.tealDark, marginBottom: 6 }}>
                4. Mức độ ưu tiên
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                {[
                  { val: 1, label: "Ưu tiên 1 (Cao nhất)" },
                  { val: 2, label: "Ưu tiên 2" },
                  { val: 3, label: "Ưu tiên 3" },
                ].map((opt) => {
                  const active = priorityDraft === opt.val;
                  return (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setPriorityDraft(opt.val)}
                      style={{
                        flex: 1,
                        padding: "7px 6px",
                        borderRadius: 8,
                        border: `1px solid ${active ? T.goldDark : T.border}`,
                        background: active ? "rgba(217, 164, 65, 0.22)" : T.card,
                        color: active ? T.goldDark : T.ink,
                        fontSize: 11,
                        fontWeight: active ? 700 : 500,
                        cursor: "pointer",
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={creating}
              style={{
                width: "100%",
                background: T.tealDark,
                color: "#F1EEE3",
                border: "none",
                borderRadius: 11,
                padding: "11px 14px",
                fontSize: 13.5,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {creating ? "Đang tạo quỹ..." : "Xác nhận tạo Quỹ mục tiêu"}
            </button>
          </form>
        </div>
      )}

      {/* 2. MODAL NẠP THÊM TỪ DỰ PHÒNG TỰ DO */}
      {allocGoal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(18, 63, 56, 0.65)",
            backdropFilter: "blur(3px)",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            zIndex: 10005,
            padding: 12,
          }}
        >
          <form
            onSubmit={handleAllocateSubmit}
            style={{
              width: "100%",
              maxWidth: 420,
              background: T.paper,
              borderRadius: "20px 20px 16px 16px",
              border: `1px solid ${T.border}`,
              padding: "16px 16px 18px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div style={{ fontSize: 14.5, fontWeight: 700, color: T.tealDark }}>
                Nạp vào: {allocGoal.icon} {allocGoal.name}
              </div>
              <button type="button" onClick={() => setAllocGoal(null)} style={{ background: "none", border: "none", cursor: "pointer" }}>
                <X size={18} />
              </button>
            </div>
            <div style={{ fontSize: 12, color: T.inkSoft, marginBottom: 10 }}>
              Nguồn tiền: <strong>Dự phòng tự do</strong> trong Hũ tiết kiệm (hiện có{" "}
              <strong style={{ color: T.tealDark }}>{fmtVND(freeReserve)}</strong>).
            </div>

            <input
              type="text"
              inputMode="numeric"
              placeholder="Nhập số tiền muốn phân bổ (VND)"
              value={allocDraft}
              onChange={(e) => handleNumericChange(e, setAllocDraft)}
              style={{
                width: "100%",
                boxSizing: "border-box",
                padding: "9px 11px",
                borderRadius: 9,
                border: `1px solid ${T.border}`,
                background: T.card,
                fontSize: 13.5,
                marginBottom: 8,
              }}
            />

            <div style={{ display: "flex", gap: 6, marginBottom: 12, flexWrap: "wrap" }}>
              {[
                { label: "Đủ mục tiêu", val: Math.min(freeReserve, Math.max(0, allocGoal.target_amount - allocGoal.current_amount)) },
                { label: "Toàn bộ dự phòng", val: freeReserve },
              ]
                .filter((x) => x.val > 0)
                .map((q) => (
                  <button
                    key={q.label}
                    type="button"
                    onClick={() => setAllocDraft(formatThousands(q.val))}
                    style={{
                      padding: "4px 9px",
                      borderRadius: 7,
                      border: `1px solid ${T.border}`,
                      background: T.card,
                      fontSize: 11,
                      fontWeight: 600,
                      color: T.tealDark,
                      cursor: "pointer",
                    }}
                  >
                    {q.label}: {fmtVND(q.val)}
                  </button>
                ))}
            </div>

            <button
              type="submit"
              disabled={allocBusy || freeReserve <= 0}
              style={{
                width: "100%",
                background: freeReserve <= 0 ? "#9CA3AF" : T.teal,
                color: "#fff",
                border: "none",
                borderRadius: 10,
                padding: "10px 14px",
                fontSize: 13,
                fontWeight: 700,
                cursor: freeReserve <= 0 ? "not-allowed" : "pointer",
              }}
            >
              {allocBusy ? "Đang phân bổ..." : "Xác nhận nạp vào quỹ"}
            </button>
          </form>
        </div>
      )}

      {/* 3. MODAL CHUYỂN QUỸ KÈM CẢNH BÁO ĐÁNH ĐỔI (TRADE-OFF WARNING) */}
      {transferSource && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(18, 63, 56, 0.65)",
            backdropFilter: "blur(3px)",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            zIndex: 10005,
            padding: 12,
          }}
        >
          <form
            onSubmit={handleTransferSubmit}
            style={{
              width: "100%",
              maxWidth: 420,
              background: T.paper,
              borderRadius: "20px 20px 16px 16px",
              border: `1px solid ${T.border}`,
              padding: "16px 16px 18px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div style={{ fontSize: 14.5, fontWeight: 700, color: T.tealDark }}>
                Chuyển quỹ từ: {transferSource.icon} {transferSource.name}
              </div>
              <button type="button" onClick={() => setTransferSource(null)} style={{ background: "none", border: "none", cursor: "pointer" }}>
                <X size={18} />
              </button>
            </div>
            <div style={{ fontSize: 11.5, color: T.inkSoft, marginBottom: 10 }}>
              Số dư hiện có trong quỹ nguồn: <strong style={{ color: T.ink }}>{fmtVND(transferSource.current_amount)}</strong>
            </div>

            <div style={{ marginBottom: 9 }}>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: T.ink, marginBottom: 4 }}>Chuyển sang quỹ:</div>
              <select
                value={transferTargetId}
                onChange={(e) => setTransferTargetId(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: 9,
                  border: `1px solid ${T.border}`,
                  background: T.card,
                  fontSize: 12.5,
                  color: T.ink,
                }}
              >
                {activeGoals
                  .filter((g) => g.id !== transferSource.id)
                  .map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.icon} {g.name} ({fmtVND(g.current_amount)} / {fmtVND(g.target_amount)})
                    </option>
                  ))}
              </select>
            </div>

            <input
              type="text"
              inputMode="numeric"
              placeholder="Số tiền muốn chuyển (VND)"
              value={transferDraft}
              onChange={(e) => handleNumericChange(e, setTransferDraft)}
              style={{
                width: "100%",
                boxSizing: "border-box",
                padding: "9px 11px",
                borderRadius: 9,
                border: `1px solid ${T.border}`,
                background: T.card,
                fontSize: 13.5,
                marginBottom: 10,
              }}
            />

            {/* Cảnh báo đánh đổi (Trade-off Warning) */}
            {tradeOff && (
              <div
                style={{
                  background: "rgba(217, 164, 65, 0.2)",
                  border: `1px solid ${T.gold}`,
                  borderRadius: 10,
                  padding: "9px 11px",
                  marginBottom: 12,
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 8,
                  fontSize: 12,
                  color: "#5C410B",
                  lineHeight: 1.45,
                }}
              >
                <AlertTriangle size={16} color={T.goldDark} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  Chuyển <strong>{fmtVND(parsedTransferAmt)}</strong> khỏi <strong>{transferSource.name}</strong> sẽ làm mục tiêu này bị lùi lại khoảng{" "}
                  <strong>{tradeOff.delayLabel}</strong>.
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={transferBusy}
              style={{
                width: "100%",
                background: T.gold,
                color: "#3A2A08",
                border: "none",
                borderRadius: 10,
                padding: "10px 14px",
                fontSize: 13,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {transferBusy ? "Đang chuyển..." : "Xác nhận chuyển quỹ"}
            </button>
          </form>
        </div>
      )}

      {/* 4. MODAL XÁC NHẬN GIẢI NGÂN MỤC TIÊU (BẢO VỆ HẠN MỨC NGÀY) */}
      {disburseGoalItem && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(18, 63, 56, 0.65)",
            backdropFilter: "blur(3px)",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            zIndex: 10005,
            padding: 12,
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 420,
              background: T.paper,
              borderRadius: "20px 20px 16px 16px",
              border: `1px solid ${T.border}`,
              padding: "16px 16px 18px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: "#15803D" }}>
                🎉 Giải ngân: {disburseGoalItem.icon} {disburseGoalItem.name}
              </div>
              <button type="button" onClick={() => setDisburseGoalItem(null)} style={{ background: "none", border: "none", cursor: "pointer" }}>
                <X size={18} />
              </button>
            </div>

            <div
              style={{
                background: T.card,
                border: `1px solid ${T.border}`,
                borderRadius: 11,
                padding: "10px 12px",
                marginBottom: 12,
                fontSize: 12,
                color: T.ink,
                lineHeight: 1.5,
              }}
            >
              <div style={{ marginBottom: 5 }}>
                Số tiền giải ngân: <strong style={{ color: T.tealDark }}>{fmtVND(disburseGoalItem.current_amount)}</strong>
              </div>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 6, color: T.tealDark, fontWeight: 600 }}>
                <ShieldCheck size={15} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  Khoản chi này được ghi nhận vào Sổ giao dịch nhưng <strong>không trừ vào Hạn mức ngày</strong> và không kích hoạt cảnh báo vượt ngân sách.
                </span>
              </div>
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                onClick={() => setDisburseGoalItem(null)}
                style={{
                  flex: 1,
                  background: "transparent",
                  border: `1px solid ${T.border}`,
                  borderRadius: 10,
                  padding: "10px 12px",
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: T.ink,
                  cursor: "pointer",
                }}
              >
                Để sau
              </button>
              <button
                type="button"
                disabled={disburseBusy}
                onClick={handleConfirmDisburse}
                style={{
                  flex: 1.4,
                  background: "#16A34A",
                  color: "#fff",
                  border: "none",
                  borderRadius: 10,
                  padding: "10px 12px",
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {disburseBusy ? "Đang giải ngân..." : "Xác nhận sử dụng quỹ"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
