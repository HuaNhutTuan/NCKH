import React, { useState } from "react";
import { PiggyBank, Plus, Minus, History, ChevronDown, ChevronUp, ShieldCheck } from "lucide-react";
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

export default function SavingsJarCard({
  savingsJar,
  onDeposit,
  onWithdraw,
  onToast,
}) {
  const [mode, setMode] = useState(null); // "deposit" | "withdraw" | null
  const [amountDraft, setAmountDraft] = useState("");
  const [noteDraft, setNoteDraft] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const balance = Number(savingsJar?.balance) || 0;
  const allocatedTotal = Number(savingsJar?.allocated_total) || 0;
  const freeReserve = savingsJar?.free_reserve !== undefined
    ? Math.max(0, Number(savingsJar.free_reserve) || 0)
    : Math.max(0, balance - allocatedTotal);
  const history = Array.isArray(savingsJar?.history) ? savingsJar.history : [];

  async function handleSubmit(e) {
    e.preventDefault();
    const amt = parseThousands(amountDraft);
    if (!amt || amt <= 0) {
      onToast?.({ message: "Vui lòng nhập số tiền hợp lệ!", type: "error" });
      return;
    }
    if (mode === "withdraw" && amt > freeReserve) {
      onToast?.({
        message: `Dự phòng tự do chỉ còn ${fmtVND(freeReserve)} (phần còn lại đang nằm trong Quỹ mục tiêu).`,
        type: "error",
      });
      return;
    }
    setSubmitting(true);
    try {
      if (mode === "deposit") {
        await onDeposit(amt, noteDraft.trim() || "Nạp thủ công vào Hũ tiết kiệm");
      } else {
        await onWithdraw(amt, noteDraft.trim() || "Rút khẩn cấp từ Hũ tiết kiệm");
      }
      setAmountDraft("");
      setNoteDraft("");
      setMode(null);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      style={{
        background: `linear-gradient(145deg, ${T.tealDark}, #174b43)`,
        borderRadius: 14,
        padding: "14px 16px",
        marginBottom: 14,
        color: "#F1EEE3",
        boxShadow: "0 4px 14px rgba(18, 63, 56, 0.16)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 10,
              background: "rgba(217, 164, 65, 0.2)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <PiggyBank size={18} color={T.gold} />
          </div>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 700, fontFamily: "'Space Grotesk',sans-serif" }}>
              Hũ tiết kiệm (Pay Yourself First)
            </div>
            <div style={{ fontSize: 10.5, opacity: 0.82 }}>
              Tách biệt hoàn toàn khỏi Hạn mức ngày
            </div>
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 18, fontWeight: 700, fontFamily: "'Space Grotesk',sans-serif", color: T.gold }}>
            {fmtVND(balance)}
          </div>
        </div>
      </div>

      {/* Cân bằng dòng tiền Hũ mẹ – Quỹ con */}
      <div
        style={{
          display: "flex",
          gap: 8,
          marginTop: 10,
          padding: "7px 10px",
          borderRadius: 9,
          background: "rgba(0, 0, 0, 0.18)",
          fontSize: 11,
        }}
      >
        <div style={{ flex: 1 }}>
          <div style={{ opacity: 0.78 }}>Đang trong Quỹ mục tiêu</div>
          <div style={{ fontWeight: 700, color: "#A7F3D0" }}>{fmtVND(allocatedTotal)}</div>
        </div>
        <div style={{ width: 1, background: "rgba(255,255,255,0.16)" }} />
        <div style={{ flex: 1, textAlign: "right" }}>
          <div style={{ opacity: 0.78 }}>Dự phòng tự do</div>
          <div style={{ fontWeight: 700, color: "#FDE68A" }}>{fmtVND(freeReserve)}</div>
        </div>
      </div>

      {/* Action buttons */}
      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <button
          type="button"
          onClick={() => setMode(mode === "deposit" ? null : "deposit")}
          style={{
            flex: 1,
            background: mode === "deposit" ? T.gold : "rgba(255,255,255,0.14)",
            color: mode === "deposit" ? "#3A2A08" : "#F1EEE3",
            border: "none",
            borderRadius: 9,
            padding: "7px 10px",
            fontSize: 12,
            fontWeight: 600,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 5,
          }}
        >
          <Plus size={14} /> Nạp vào hũ
        </button>
        <button
          type="button"
          onClick={() => setMode(mode === "withdraw" ? null : "withdraw")}
          style={{
            flex: 1,
            background: mode === "withdraw" ? "#FCA5A5" : "rgba(255,255,255,0.1)",
            color: mode === "withdraw" ? "#7F1D1D" : "#F1EEE3",
            border: "none",
            borderRadius: 9,
            padding: "7px 10px",
            fontSize: 12,
            fontWeight: 600,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 5,
          }}
        >
          <Minus size={14} /> Rút khẩn cấp
        </button>
        {history.length > 0 && (
          <button
            type="button"
            onClick={() => setShowHistory((s) => !s)}
            style={{
              background: "rgba(255,255,255,0.1)",
              color: "#F1EEE3",
              border: "none",
              borderRadius: 9,
              padding: "7px 10px",
              fontSize: 11.5,
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 4,
            }}
            title="Xem lịch sử trích tiết kiệm"
          >
            <History size={13} />
            {showHistory ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
        )}
      </div>

      {/* Inline Deposit / Withdraw Form */}
      {mode && (
        <form
          onSubmit={handleSubmit}
          style={{
            marginTop: 10,
            background: "rgba(0, 0, 0, 0.2)",
            borderRadius: 10,
            padding: "10px 11px",
            display: "flex",
            flexDirection: "column",
            gap: 7,
          }}
        >
          <div style={{ fontSize: 11.5, fontWeight: 600, color: mode === "deposit" ? "#FDE68A" : "#FCA5A5" }}>
            {mode === "deposit" ? "Nạp tiền vào Hũ tiết kiệm:" : "Rút tiền từ Hũ tiết kiệm (khẩn cấp):"}
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <input
              type="text"
              inputMode="numeric"
              placeholder="Số tiền (VND)"
              value={amountDraft}
              onChange={(e) => handleNumericChange(e, (f) => setAmountDraft(f))}
              style={{
                flex: 1,
                padding: "7px 9px",
                borderRadius: 7,
                border: "1px solid rgba(255,255,255,0.2)",
                background: "rgba(255,255,255,0.95)",
                color: T.ink,
                fontSize: 12.5,
                fontWeight: 600,
              }}
            />
            <button
              type="submit"
              disabled={submitting}
              style={{
                background: mode === "deposit" ? T.gold : "#DC2626",
                color: mode === "deposit" ? "#3A2A08" : "#fff",
                border: "none",
                borderRadius: 7,
                padding: "7px 14px",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              {submitting ? "Đang lưu..." : mode === "deposit" ? "Xác nhận nạp" : "Xác nhận rút"}
            </button>
          </div>
          <input
            type="text"
            placeholder={mode === "deposit" ? "Ghi chú (VD: Tiết kiệm tuần này)" : "Lý do rút (VD: Sửa xe đột xuất)"}
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            style={{
              width: "100%",
              padding: "6px 9px",
              borderRadius: 7,
              border: "1px solid rgba(255,255,255,0.18)",
              background: "rgba(255,255,255,0.1)",
              color: "#F1EEE3",
              fontSize: 11.5,
              boxSizing: "border-box",
            }}
          />
        </form>
      )}

      {/* History list */}
      {showHistory && history.length > 0 && (
        <div
          style={{
            marginTop: 10,
            paddingTop: 8,
            borderTop: "1px dashed rgba(255,255,255,0.18)",
            maxHeight: 150,
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: 6,
          }}
        >
          {history.slice(0, 10).map((item) => {
            const isDep = item.type === "deposit";
            const dStr = item.created_at
              ? new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit" }).format(new Date(item.created_at))
              : "";
            return (
              <div
                key={item.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: 11,
                  background: "rgba(0,0,0,0.16)",
                  padding: "5px 8px",
                  borderRadius: 7,
                }}
              >
                <div style={{ minWidth: 0, flex: 1, paddingRight: 8 }}>
                  <div style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {item.source || (isDep ? "Nạp tiết kiệm" : "Rút khẩn cấp")}
                  </div>
                  {dStr && <div style={{ fontSize: 9.5, opacity: 0.7 }}>{dStr}</div>}
                </div>
                <span style={{ fontWeight: 700, color: isDep ? "#86EFAC" : "#FCA5A5", whiteSpace: "nowrap" }}>
                  {isDep ? "+" : "-"}{fmtVND(item.amount)}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div style={{ marginTop: 8, fontSize: 10, opacity: 0.78, display: "flex", alignItems: "center", gap: 4 }}>
        <ShieldCheck size={12} color="#86EFAC" />
        <span>Hũ tiết kiệm được trừ khỏi Ngân sách khả dụng để bạn không tiêu lạm.</span>
      </div>
    </div>
  );
}
