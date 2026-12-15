import React, { useState } from "react";
import { Wallet, Calendar, Sparkles, ChevronRight, Bell, CheckCircle2, ShieldCheck } from "lucide-react";
import { formatThousands, parseThousands, handleNumericChange } from "../../utils/format";
import { BUDGET_METHODS } from "../../utils/budgetMethods";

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

const QUICK_CHIPS = [
  { amount: 2000000, label: "2 triệu" },
  { amount: 3000000, label: "3 triệu" },
  { amount: 4000000, label: "4 triệu" },
  { amount: 5000000, label: "5 triệu" },
];

export default function OnboardingModal({ isOpen, onSkip, onComplete }) {
  const [step, setStep] = useState(1);
  const [budgetText, setBudgetText] = useState("");
  const [payday, setPayday] = useState(1);
  const [selectedMethod, setSelectedMethod] = useState("method3_need_want_save");
  const [enableHabitReminder, setEnableHabitReminder] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const parsedAmount = parseThousands(budgetText) || 0;
  const canContinue = parsedAmount > 0;
  const todayDay = new Date().getDate();

  async function handleFinish(openVirtualSurvey = false) {
    if (submitting || parsedAmount <= 0) return;
    setSubmitting(true);
    try {
      await onComplete({
        totalBudget: parsedAmount,
        payday_day: Math.min(31, Math.max(1, parseInt(payday, 10) || 1)),
        method: selectedMethod,
        enableHabitReminder,
        openVirtualSurvey,
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(32, 48, 44, 0.78)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 10000,
        padding: 16,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 390,
          maxHeight: "92vh",
          overflowY: "auto",
          backgroundColor: T.paper,
          border: `1px solid ${T.border}`,
          borderRadius: 20,
          padding: "22px 18px 18px",
          boxShadow: "0 16px 40px rgba(0,0,0,0.32)",
          fontFamily: "'Inter', sans-serif",
        }}
      >
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 14 }}>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: 12,
              background: T.teal,
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 9px",
              boxShadow: "0 4px 12px rgba(31,111,99,0.28)",
            }}
          >
            <Sparkles size={22} />
          </div>
          <h2
            style={{
              margin: 0,
              fontSize: 17.5,
              fontWeight: 700,
              color: T.tealDark,
              fontFamily: "'Space Grotesk', sans-serif",
            }}
          >
            {step === 1 ? "Bạn đang có bao nhiêu cho tháng này?" : "Chọn cách chia ngân sách"}
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: 12, color: T.inkSoft }}>
            {step === 1
              ? "Thiết lập nhanh trong 20 giây để tính đúng Hạn mức ngày."
              : "Có thể thay đổi bất cứ lúc nào trong tab Ngân sách."}
          </p>
        </div>

        {/* 2-Step Progress */}
        <div style={{ display: "flex", gap: 6, marginBottom: 18 }}>
          {[1, 2].map((s) => (
            <div
              key={s}
              style={{
                flex: 1,
                height: 4,
                borderRadius: 2,
                backgroundColor: s <= step ? T.teal : T.border,
                transition: "background-color 0.25s ease",
              }}
            />
          ))}
        </div>

        {/* Bước 1: Nhập số tiền hiện có / Ngân sách kỳ này */}
        {step === 1 && (
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 8 }}>
              <Wallet size={16} color={T.teal} />
              <span style={{ fontSize: 12.5, fontWeight: 700, color: T.ink }}>
                Số tiền hiện có / Ngân sách kỳ này
              </span>
            </div>

            <div style={{ position: "relative", marginBottom: 10 }}>
              <input
                type="text"
                inputMode="numeric"
                placeholder="VD: 3.000.000"
                value={budgetText}
                onChange={(e) => handleNumericChange(e, (formatted) => setBudgetText(formatted))}
                autoFocus
                style={{
                  width: "100%",
                  padding: "13px 36px 13px 14px",
                  borderRadius: 12,
                  border: `1.5px solid ${canContinue ? T.teal : T.border}`,
                  fontSize: 19,
                  fontWeight: 700,
                  backgroundColor: T.card,
                  color: T.tealDark,
                  boxSizing: "border-box",
                  fontFamily: "'Space Grotesk', sans-serif",
                }}
              />
              <span
                style={{
                  position: "absolute",
                  right: 14,
                  top: "50%",
                  transform: "translateY(-50%)",
                  fontSize: 14,
                  color: T.inkSoft,
                  fontWeight: 700,
                }}
              >
                đ
              </span>
            </div>

            {/* 4 nút chip chọn nhanh */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, marginBottom: 16 }}>
              {QUICK_CHIPS.map((chip) => {
                const active = parsedAmount === chip.amount;
                return (
                  <button
                    key={chip.amount}
                    type="button"
                    onClick={() => setBudgetText(formatThousands(chip.amount))}
                    style={{
                      padding: "7px 4px",
                      borderRadius: 10,
                      border: `1px solid ${active ? T.teal : T.border}`,
                      background: active ? "rgba(31,111,99,0.12)" : T.card,
                      fontSize: 12,
                      fontWeight: 700,
                      color: active ? T.tealDark : T.teal,
                      cursor: "pointer",
                    }}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>

            {/* Tùy chọn gọn Ngày bắt đầu chu kỳ */}
            <div
              style={{
                background: T.card,
                border: `1px solid ${T.border}`,
                borderRadius: 12,
                padding: "10px 12px",
                marginBottom: 16,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <Calendar size={14} color={T.goldDark} />
                  <span style={{ fontSize: 12, fontWeight: 600, color: T.ink }}>
                    Ngày bắt đầu chu kỳ
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <button
                    type="button"
                    onClick={() => setPayday(1)}
                    style={{
                      padding: "4px 8px",
                      borderRadius: 8,
                      border: `1px solid ${payday === 1 ? T.teal : T.border}`,
                      background: payday === 1 ? "rgba(31,111,99,0.1)" : T.paper,
                      color: payday === 1 ? T.tealDark : T.inkSoft,
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Ngày 01
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayday(todayDay)}
                    style={{
                      padding: "4px 8px",
                      borderRadius: 8,
                      border: `1px solid ${payday === todayDay && todayDay !== 1 ? T.teal : T.border}`,
                      background: payday === todayDay && todayDay !== 1 ? "rgba(31,111,99,0.1)" : T.paper,
                      color: payday === todayDay && todayDay !== 1 ? T.tealDark : T.inkSoft,
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Hôm nay ({todayDay})
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={payday}
                    onChange={(e) => setPayday(Math.min(31, Math.max(1, parseInt(e.target.value, 10) || 1)))}
                    style={{
                      width: 44,
                      padding: "4px 5px",
                      borderRadius: 8,
                      border: `1px solid ${T.border}`,
                      fontSize: 12,
                      fontWeight: 700,
                      textAlign: "center",
                      background: T.paper,
                      color: T.tealDark,
                    }}
                  />
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={!canContinue}
              onClick={() => setStep(2)}
              style={{
                width: "100%",
                background: canContinue ? T.teal : "#9BB7B2",
                color: "#fff",
                border: "none",
                borderRadius: 12,
                padding: "12px 0",
                fontSize: 13.5,
                fontWeight: 700,
                cursor: canContinue ? "pointer" : "not-allowed",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                marginBottom: 8,
              }}
            >
              <span>Tiếp tục</span>
              <ChevronRight size={16} />
            </button>

            <button
              type="button"
              onClick={() => onSkip?.()}
              style={{
                width: "100%",
                background: "none",
                border: "none",
                padding: "6px 0",
                fontSize: 12,
                fontWeight: 600,
                color: T.inkSoft,
                cursor: "pointer",
              }}
            >
              Để sau
            </button>
          </div>
        )}

        {/* Bước 2: Chọn nhanh cách chia ngân sách & Bật nhắc ghi chép */}
        {step === 2 && (
          <div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 14 }}>
              {BUDGET_METHODS.map((m) => {
                const active = selectedMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMethod(m.id)}
                    style={{
                      textAlign: "left",
                      padding: "10px 12px",
                      borderRadius: 12,
                      border: `1.5px solid ${active ? T.teal : T.border}`,
                      background: active ? "rgba(31, 111, 99, 0.1)" : T.card,
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: active ? T.tealDark : T.ink }}>
                        {m.shortName}
                      </span>
                      {active && <CheckCircle2 size={15} color={T.teal} />}
                    </div>
                    <div style={{ fontSize: 11.5, color: T.inkSoft, marginTop: 3, lineHeight: 1.4 }}>
                      {m.groups.map((g) => `${g.label} ${g.defaultPct}%`).join(" · ")}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Công tắc nhỏ mặc định Bật: Nhắc ghi chép 7 ngày đầu */}
            <label
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                background: "rgba(217, 164, 65, 0.12)",
                border: `1px solid ${T.gold}66`,
                borderRadius: 11,
                padding: "9px 11px",
                marginBottom: 16,
                cursor: "pointer",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 12, fontWeight: 600, color: T.ink, lineHeight: 1.35 }}>
                <Bell size={15} color={T.goldDark} style={{ flexShrink: 0 }} />
                <span>Nhắc mình ghi chép nhẹ trong 7 ngày đầu để tạo thói quen</span>
              </div>
              <input
                type="checkbox"
                checked={enableHabitReminder}
                onChange={(e) => setEnableHabitReminder(e.target.checked)}
                style={{ accentColor: T.teal, width: 17, height: 17, cursor: "pointer", flexShrink: 0 }}
              />
            </label>

            <button
              type="button"
              disabled={submitting}
              onClick={() => handleFinish(false)}
              style={{
                width: "100%",
                background: T.teal,
                color: "#fff",
                border: "none",
                borderRadius: 12,
                padding: "12px 0",
                fontSize: 13.5,
                fontWeight: 700,
                cursor: submitting ? "wait" : "pointer",
                marginBottom: 8,
              }}
            >
              {submitting ? "Đang lưu..." : "Hoàn tất & Vào EduFin"}
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => handleFinish(true)}
              style={{
                width: "100%",
                background: T.card,
                color: T.tealDark,
                border: `1px solid ${T.teal}55`,
                borderRadius: 12,
                padding: "10px 10px",
                fontSize: 12,
                fontWeight: 700,
                cursor: submitting ? "wait" : "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 5,
                marginBottom: 6,
              }}
            >
              <ShieldCheck size={14} color={T.teal} />
              <span>Thiết lập thêm khoản cố định (Tiền trọ, điện...)</span>
            </button>

            <button
              type="button"
              onClick={() => setStep(1)}
              style={{
                width: "100%",
                background: "none",
                border: "none",
                padding: "4px 0",
                fontSize: 11.5,
                fontWeight: 600,
                color: T.inkSoft,
                cursor: "pointer",
              }}
            >
              Quay lại bước 1
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
