import React, { useState, useEffect } from "react";
import { PiggyBank, X, Sparkles, CheckCircle2 } from "lucide-react";
import { formatThousands, parseThousands, handleNumericChange } from "../../utils/format";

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

const fmtVND = (n) => Math.round(Number(n) || 0).toLocaleString("vi-VN") + " đ";

export default function SavingsPromptModal({
  isOpen,
  incomeTx,
  savingsPercent = 20,
  priorityGoal = null,
  onConfirm,
  onSkip,
  onClose,
}) {
  const [customAmt, setCustomAmt] = useState("");
  const [allocMode, setAllocMode] = useState("priority_1"); // "priority_1" | "free_reserve"
  const [submitting, setSubmitting] = useState(false);

  const incomeAmount = Number(incomeTx?.amount) || 0;
  const pct = Math.min(100, Math.max(1, Number(savingsPercent) || 20));
  const suggestedAmount = Math.round((incomeAmount * pct) / 100);
  const lightAmount = Math.round((incomeAmount * 10) / 100);

  useEffect(() => {
    setCustomAmt("");
    setAllocMode(priorityGoal ? "priority_1" : "free_reserve");
  }, [incomeTx, priorityGoal]);

  if (!isOpen || !incomeTx || incomeAmount <= 0) return null;

  async function handleDeposit(amt) {
    if (!amt || amt <= 0) return;
    setSubmitting(true);
    try {
      const label = incomeTx.note && incomeTx.note !== "(không ghi chú)"
        ? incomeTx.note
        : "Thu nhập mới";
      await onConfirm(amt, `Trích từ thu nhập: ${label}`, {
        autoAllocatePriority1: Boolean(priorityGoal && allocMode === "priority_1"),
      });
    } finally {
      setSubmitting(false);
    }
  }

  const parsedCustom = parseThousands(customAmt);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(18, 63, 56, 0.65)",
        backdropFilter: "blur(3px)",
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        zIndex: 10002,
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
          padding: "18px 18px 20px",
          boxShadow: "0 -8px 32px rgba(0,0,0,0.25)",
          animation: "scaleInModal 0.2s ease-out",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 11,
                background: "rgba(217, 164, 65, 0.2)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <PiggyBank size={20} color={T.goldDark} />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, fontFamily: "'Space Grotesk',sans-serif", color: T.tealDark }}>
                Gợi ý trích vào Hũ tiết kiệm
              </div>
              <div style={{ fontSize: 11.5, color: T.inkSoft }}>
                Vừa nhận khoản thu <strong style={{ color: "#16A34A" }}>+{fmtVND(incomeAmount)}</strong>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: "none", border: "none", cursor: "pointer", color: T.inkSoft, padding: 2 }}
          >
            <X size={18} />
          </button>
        </div>

        <div
          style={{
            background: T.card,
            border: `1px solid ${T.border}`,
            borderRadius: 12,
            padding: "10px 12px",
            marginBottom: 12,
            fontSize: 12,
            color: T.ink,
            lineHeight: 1.45,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 5, fontWeight: 700, color: T.tealDark, marginBottom: 3 }}>
            <Sparkles size={14} color={T.goldDark} />
            <span>Trả cho mình trước (Pay Yourself First)</span>
          </div>
          Theo kế hoạch ngân sách đang áp dụng (<strong>{pct}% Tiết kiệm</strong>), bạn nên cất ngay{" "}
          <strong style={{ color: T.goldDark }}>{fmtVND(suggestedAmount)}</strong> vào Hũ tiết kiệm để tách khỏi hạn mức tiêu hàng ngày.
        </div>

        {/* Tùy chọn phân bổ vào Quỹ mục tiêu ưu tiên 1 hoặc giữ ở Dự phòng tự do */}
        {priorityGoal && (
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: T.tealDark, marginBottom: 5 }}>
              Điểm đến trong Hũ tiết kiệm:
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <button
                type="button"
                onClick={() => setAllocMode("priority_1")}
                style={{
                  flex: 1.2,
                  padding: "7px 8px",
                  borderRadius: 9,
                  border: `1.5px solid ${allocMode === "priority_1" ? T.teal : T.border}`,
                  background: allocMode === "priority_1" ? "rgba(31, 111, 99, 0.12)" : T.card,
                  color: allocMode === "priority_1" ? T.tealDark : T.ink,
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                🎯 Chia vào Quỹ ưu tiên 1
                <div style={{ fontSize: 10, fontWeight: 500, opacity: 0.85, marginTop: 1 }}>
                  {priorityGoal.icon} {priorityGoal.name}
                </div>
              </button>
              <button
                type="button"
                onClick={() => setAllocMode("free_reserve")}
                style={{
                  flex: 1,
                  padding: "7px 8px",
                  borderRadius: 9,
                  border: `1.5px solid ${allocMode === "free_reserve" ? T.goldDark : T.border}`,
                  background: allocMode === "free_reserve" ? "rgba(217, 164, 65, 0.18)" : T.card,
                  color: allocMode === "free_reserve" ? T.goldDark : T.ink,
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                🐷 Giữ ở Dự phòng tự do
                <div style={{ fontSize: 10, fontWeight: 500, opacity: 0.85, marginTop: 1 }}>
                  Chưa gán mục tiêu
                </div>
              </button>
            </div>
          </div>
        )}

        {/* 1. Nút chính */}
        <button
          type="button"
          disabled={submitting}
          onClick={() => handleDeposit(suggestedAmount)}
          style={{
            width: "100%",
            background: T.teal,
            color: "#fff",
            border: "none",
            borderRadius: 11,
            padding: "11px 14px",
            fontSize: 13,
            fontWeight: 700,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            marginBottom: 8,
          }}
        >
          <CheckCircle2 size={16} />
          <span>Trích {fmtVND(suggestedAmount)} ({pct}%) vào Hũ tiết kiệm</span>
        </button>

        {/* 2. Nút phụ linh hoạt (10% + nhập tùy ý) */}
        <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
          {pct !== 10 && (
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleDeposit(lightAmount)}
              style={{
                flex: 1,
                background: "rgba(217, 164, 65, 0.18)",
                color: T.goldDark,
                border: `1px solid ${T.gold}`,
                borderRadius: 10,
                padding: "8px 10px",
                fontSize: 11.5,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Mức nhẹ hơn (10%): {fmtVND(lightAmount)}
            </button>
          )}
        </div>

        <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
          <input
            type="text"
            inputMode="numeric"
            placeholder="Hoặc nhập số tiền tùy ý (đ)"
            value={customAmt}
            onChange={(e) => handleNumericChange(e, (f) => setCustomAmt(f))}
            style={{
              flex: 1,
              padding: "8px 10px",
              borderRadius: 9,
              border: `1px solid ${T.border}`,
              background: T.card,
              fontSize: 12.5,
              color: T.ink,
            }}
          />
          <button
            type="button"
            disabled={submitting || !parsedCustom || parsedCustom <= 0}
            onClick={() => handleDeposit(parsedCustom)}
            style={{
              background: parsedCustom > 0 ? T.gold : "#E2DDD0",
              color: parsedCustom > 0 ? "#3A2A08" : T.inkSoft,
              border: "none",
              borderRadius: 9,
              padding: "8px 12px",
              fontSize: 12,
              fontWeight: 700,
              cursor: parsedCustom > 0 ? "pointer" : "default",
              whiteSpace: "nowrap",
            }}
          >
            Trích số này
          </button>
        </div>

        {/* 3. Nút bỏ qua */}
        <button
          type="button"
          onClick={() => (onSkip ? onSkip() : onClose())}
          style={{
            width: "100%",
            background: "none",
            border: `1px solid ${T.border}`,
            borderRadius: 10,
            padding: "8px 12px",
            fontSize: 12,
            fontWeight: 600,
            color: T.inkSoft,
            cursor: "pointer",
          }}
        >
          Để sau, giữ toàn bộ để chi tiêu
        </button>
      </div>
    </div>
  );
}
