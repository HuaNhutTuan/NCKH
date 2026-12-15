import React, { useEffect, useState } from "react";
import {
  Award,
  CalendarCheck,
  ShieldCheck,
  Wallet,
  Scale,
  PiggyBank,
  Sparkles,
  X,
} from "lucide-react";

const ICON_MAP = {
  CalendarCheck,
  ShieldCheck,
  Wallet,
  Scale,
  PiggyBank,
};

/**
 * Điểm chạm 3 — Instant Positive Toast ở đầu màn hình
 * - Tông xanh rêu đậm – vàng hổ phách
 * - Tự ẩn sau 4 giây (4000ms)
 * - Không chặn thao tác người dùng (pointerEvents: "none")
 */
export default function MilestoneToast({ toast, onClose }) {
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    if (!toast) return;
    setProgress(100);
    const duration = toast.duration || 4000;
    const intervalTime = 50;
    const step = (intervalTime / duration) * 100;

    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev <= step) {
          clearInterval(timer);
          onClose?.();
          return 0;
        }
        return prev - step;
      });
    }, intervalTime);

    return () => clearInterval(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  const Icon = ICON_MAP[toast.iconName] || Award;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: "fixed",
        top: "calc(12px + env(safe-area-inset-top, 0px))",
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 10050,
        width: "92%",
        maxWidth: 400,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          position: "relative",
          background: "linear-gradient(135deg, #123F38 0%, #1F6F63 100%)",
          color: "#F1EEE3",
          borderRadius: 15,
          border: "1.5px solid #D9A441",
          padding: "11px 13px 13px",
          boxShadow: "0 12px 32px rgba(18, 63, 56, 0.36), 0 0 0 1px rgba(217, 164, 65, 0.25)",
          display: "flex",
          alignItems: "center",
          gap: 10,
          overflow: "hidden",
          animation: "milestoneSlideDown 0.28s cubic-bezier(0.2, 0.9, 0.25, 1)",
        }}
      >
        <div
          style={{
            width: 38,
            height: 38,
            borderRadius: 12,
            background: "linear-gradient(135deg, rgba(217, 164, 65, 0.28), rgba(217, 164, 65, 0.12))",
            border: "1px solid rgba(217, 164, 65, 0.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            color: "#FDE68A",
          }}
        >
          <Icon size={20} strokeWidth={2.2} />
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 5,
              fontSize: 12.5,
              fontWeight: 700,
              color: "#FDE68A",
              fontFamily: "'Space Grotesk', sans-serif",
            }}
          >
            <Sparkles size={13} color="#D9A441" />
            <span>{toast.title || "Chạm cột mốc tuần!"}</span>
          </div>
          <div
            style={{
              fontSize: 12,
              lineHeight: 1.38,
              color: "#F8F6EE",
              marginTop: 2,
              fontFamily: "'Inter', sans-serif",
            }}
          >
            {toast.message}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng thông báo cột mốc"
          style={{
            pointerEvents: "auto",
            background: "rgba(255,255,255,0.12)",
            border: "none",
            color: "#F1EEE3",
            borderRadius: 7,
            width: 24,
            height: 24,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            flexShrink: 0,
          }}
        >
          <X size={13} />
        </button>

        {/* Thanh đếm ngược 4 giây */}
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            height: 3,
            width: `${progress}%`,
            background: "linear-gradient(90deg, #D9A441, #FDE68A)",
            transition: "width 50ms linear",
          }}
        />
      </div>

      <style>{`
        @keyframes milestoneSlideDown {
          from { opacity: 0; transform: translateY(-16px) scale(0.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </div>
  );
}
