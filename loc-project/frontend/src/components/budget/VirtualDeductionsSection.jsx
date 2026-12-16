import React, { useEffect, useMemo, useState } from "react";
import {
  ShieldCheck,
  Plus,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Sparkles,
  Trash2,
  X,
  Home,
  Building2,
  Users,
  Search,
  Loader2,
  Edit3,
} from "lucide-react";
import { virtualDeductionsApi } from "../../api";
import { formatThousands, parseThousands, handleNumericChange } from "../../utils/format";
import {
  addLocalDismissedAI,
  detectRecurringExpensesAI,
} from "../../utils/RecurringExpenseDetectorAI";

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
const fmtShortVND = (n) => {
  const v = Math.round(Number(n) || 0);
  if (v >= 1000000) return `${(v / 1000000).toFixed(2).replace(/\.?0+$/, "")}tr`;
  if (v >= 1000) return `${Math.round(v / 1000)}k`;
  return `${v}đ`;
};

const HOUSING_CONTEXTS = [
  {
    id: "boarding",
    label: "Ở trọ / Căn hộ dịch vụ",
    desc: "Gợi ý Tiền thuê trọ, Điện, Nước, Wifi/Rác, Gửi xe tháng",
    Icon: Home,
    recommendedIds: ["rent", "elec", "water", "wifi", "parking"],
  },
  {
    id: "dorm",
    label: "Ở Ký túc xá (KTX)",
    desc: "Gợi ý Phí KTX quy đổi tháng, Điện nước chia phòng, Gửi xe",
    Icon: Building2,
    recommendedIds: ["dorm_fee", "elec_water_shared", "parking"],
  },
  {
    id: "family",
    label: "Ở cùng gia đình",
    desc: "Ẩn chi phí nhà ở, gợi ý Xăng/Xe buýt, 4G, Ăn trưa tại trường",
    Icon: Users,
    recommendedIds: ["commute", "data4g", "school_lunch"],
  },
];

const CHIP_GROUPS = [
  {
    title: "Bắt buộc tối thiểu",
    items: [
      { id: "rent", name: "Tiền thuê trọ", category: "housing", defaultNature: "need", contexts: ["boarding"] },
      { id: "dorm_fee", name: "Phí KTX (quy đổi tháng)", category: "housing", defaultNature: "need", contexts: ["dorm"] },
      { id: "elec", name: "Tiền điện", category: "housing", defaultNature: "need", contexts: ["boarding"] },
      { id: "water", name: "Tiền nước", category: "housing", defaultNature: "need", contexts: ["boarding"] },
      { id: "elec_water_shared", name: "Điện nước chia phòng", category: "housing", defaultNature: "need", contexts: ["dorm"] },
      { id: "wifi", name: "Wifi / Rác", category: "housing", defaultNature: "need", contexts: ["boarding"] },
      { id: "parking", name: "Gửi xe tháng", category: "transport", defaultNature: "need", contexts: ["boarding", "dorm"] },
      { id: "commute", name: "Xăng / Vé xe buýt tháng", category: "transport", defaultNature: "need", contexts: ["boarding", "dorm", "family"] },
      { id: "school_lunch", name: "Ăn trưa tại trường", category: "food", defaultNature: "need", contexts: ["family"] },
    ],
  },
  {
    title: "Kết nối & Công cụ số",
    items: [
      { id: "data4g", name: "Gói cước 4G / Data", category: "other", defaultNature: "need", contexts: ["boarding", "dorm", "family"] },
      { id: "digital_sub", name: "Gói đăng ký (Spotify, iCloud, Canva, AI...)", category: "entertainment", defaultNature: "want", contexts: ["boarding", "dorm", "family"] },
      { id: "gym_club", name: "Phí Gym / CLB", category: "health", defaultNature: "want", contexts: ["boarding", "dorm", "family"] },
    ],
  },
  {
    title: "Cam kết & Tích lũy (Trả cho mình trước)",
    items: [
      { id: "installment", name: "Trả góp / Trả nợ định kỳ", category: "other", defaultNature: "need", contexts: ["boarding", "dorm", "family"] },
      { id: "class_fund", name: "Quỹ lớp / Đoàn – Hội", category: "study", defaultNature: "need", contexts: ["boarding", "dorm", "family"] },
      { id: "goal_saving", name: "Tiết kiệm mục tiêu hàng tháng", category: "other", defaultNature: "saving", contexts: ["boarding", "dorm", "family"] },
    ],
  },
];

const NATURE_LABELS = {
  need: { label: "Thiết yếu", bg: "#D1FAE5", color: "#065F46" },
  want: { label: "Mong muốn", bg: "#FEF3C7", color: "#92400E" },
  saving: { label: "Tiết kiệm", bg: "#E0F2FE", color: "#075985" },
};

// Nhóm hóa đơn có ngày chốt cụ thể (hiển thị ô Ngày đóng tùy chọn ngay)
const FIXED_DUE_DAY_CHIP_IDS = new Set([
  "rent",
  "dorm_fee",
  "elec",
  "water",
  "elec_water_shared",
  "wifi",
  "parking",
  "data4g",
  "digital_sub",
  "installment",
]);

function parseOptionalDueDay(val) {
  if (val === null || val === undefined || String(val).trim() === "") return null;
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.min(31, Math.max(1, Math.round(n)));
}

export default function VirtualDeductionsSection({
  token,
  userId,
  transactions = [],
  virtualDeductions = [],
  setVirtualDeductions,
  budgetOverview = null,
  recurringAiState,
  onVirtualTxCreated,
  onVirtualDeductionPaid,
  priorityGoal = null,
  onPushSurplusToGoal,
  onToast,
  autoOpenSurvey = false,
  onAutoOpenHandled,
}) {
  const [surveyOpen, setSurveyOpen] = useState(false);
  const [surveyStep, setSurveyStep] = useState(1);
  const [surveyGroupStep, setSurveyGroupStep] = useState(0); // 0: Nhóm 1/3, 1: Nhóm 2/3, 2: Nhóm 3/3, 3: Xác nhận
  const [housingContext, setHousingContext] = useState("boarding");
  const [selectedChips, setSelectedChips] = useState([]); // [{ id, name, category, expected_amount, due_day, nature }]
  const [activeChipId, setActiveChipId] = useState(null);
  const [customMode, setCustomMode] = useState(false);
  const [draftAmount, setDraftAmount] = useState("");
  const [draftDueDay, setDraftDueDay] = useState("");
  const [showOptionalDueDay, setShowOptionalDueDay] = useState(false);
  const [draftNature, setDraftNature] = useState("need");
  const [draftCustomName, setDraftCustomName] = useState("");
  const [savingSurvey, setSavingSurvey] = useState(false);

  // Pay confirmation modal state
  const [payingItem, setPayingItem] = useState(null);
  const [actualPayAmount, setActualPayAmount] = useState("");
  const [payingBusy, setPayingBusy] = useState(false);
  const [refundOffer, setRefundOffer] = useState(null); // { amount, name }

  // Edit modal state
  const [editingItem, setEditingItem] = useState(null);
  const [editAmount, setEditAmount] = useState("");
  const [editDueDay, setEditDueDay] = useState("1");
  const [editNature, setEditNature] = useState("need");

  // AI Recurring Detector state
  const [aiSuggestions, setAiSuggestions] = useState(recurringAiState?.suggestions || []);
  const [aiScanning, setAiScanning] = useState(false);
  const [aiExpanded, setAiExpanded] = useState(true);

  useEffect(() => {
    if (Array.isArray(recurringAiState?.suggestions)) {
      setAiSuggestions(recurringAiState.suggestions);
    }
  }, [recurringAiState]);

  // Tự động quét ngầm theo quy tắc cache (>= 3 giao dịch mới hoặc >= 24 giờ)
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    detectRecurringExpensesAI({
      token,
      userId,
      transactions,
      existingDeductions: virtualDeductions,
      dbAiState: recurringAiState,
      force: false,
    })
      .then((res) => {
        if (!cancelled && Array.isArray(res?.suggestions)) {
          setAiSuggestions(res.suggestions);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [token, userId, transactions.length]);

  useEffect(() => {
    if (autoOpenSurvey) {
      openSurvey();
      onAutoOpenHandled?.();
    }
  }, [autoOpenSurvey]);

  const { currentDayVN, daysInMonthVN } = useMemo(() => {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" })
      .format(new Date())
      .split("-");
    const y = Number(parts[0]) || new Date().getFullYear();
    const m = Number(parts[1]) || new Date().getMonth() + 1;
    const d = Number(parts[2]) || 1;
    return { currentDayVN: d, daysInMonthVN: new Date(y, m, 0).getDate() };
  }, []);

  const reservedTotal = budgetOverview?.virtualReserved || 0;
  const actualAvailable = budgetOverview?.availableBeforeSpend ?? budgetOverview?.actualAvailable ?? 0;
  const isOverBudget = Boolean(budgetOverview?.isVirtualOverBudget);

  function openSurvey() {
    setSurveyStep(1);
    setSurveyGroupStep(0);
    setSelectedChips([]);
    setActiveChipId(null);
    setCustomMode(false);
    setSurveyOpen(true);
  }

  function handleSelectChip(chip) {
    setCustomMode(false);
    setActiveChipId(chip.id);
    const existing = selectedChips.find((c) => c.id === chip.id);
    const hasFixedDueDay = FIXED_DUE_DAY_CHIP_IDS.has(chip.id);
    if (existing) {
      setDraftAmount(formatThousands(existing.expected_amount));
      setDraftDueDay(existing.due_day !== null && existing.due_day !== undefined ? String(existing.due_day) : "");
      setShowOptionalDueDay(hasFixedDueDay || (existing.due_day !== null && existing.due_day !== undefined));
      setDraftNature(existing.nature);
    } else {
      setDraftAmount("");
      setDraftDueDay("");
      setShowOptionalDueDay(hasFixedDueDay);
      setDraftNature(chip.defaultNature || "need");
    }
  }

  function handleAddChipDraft() {
    const amt = parseThousands(draftAmount);
    if (!amt || amt <= 0) {
      onToast?.({ message: "Vui lòng nhập số tiền dự kiến hợp lệ.", type: "error" });
      return;
    }
    const dueDay = parseOptionalDueDay(draftDueDay);

    if (customMode) {
      const cleanName = draftCustomName.trim();
      if (!cleanName) {
        onToast?.({ message: "Vui lòng nhập tên khoản chi cố định.", type: "error" });
        return;
      }
      const newId = `custom_${Date.now()}`;
      setSelectedChips((prev) => [
        ...prev,
        {
          id: newId,
          name: cleanName,
          category: "other",
          expected_amount: amt,
          due_day: dueDay,
          nature: draftNature,
          groupIdx: surveyGroupStep < 3 ? surveyGroupStep : 2,
        },
      ]);
      setCustomMode(false);
      setDraftCustomName("");
      setDraftAmount("");
      return;
    }

    const allChips = CHIP_GROUPS.flatMap((g) => g.items);
    const meta = allChips.find((c) => c.id === activeChipId);
    if (!meta) return;

    setSelectedChips((prev) => {
      const idx = prev.findIndex((c) => c.id === meta.id);
      const entry = {
        id: meta.id,
        name: meta.name,
        category: meta.category,
        expected_amount: amt,
        due_day: dueDay,
        nature: draftNature,
        groupIdx: surveyGroupStep < 3 ? surveyGroupStep : 2,
      };
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = entry;
        return copy;
      }
      return [...prev, entry];
    });
    setActiveChipId(null);
    setDraftAmount("");
  }

  async function handleSaveSurvey() {
    if (selectedChips.length === 0) {
      onToast?.({ message: "Vui lòng chọn và nhập ít nhất 1 khoản chi cố định.", type: "error" });
      return;
    }
    setSavingSurvey(true);
    try {
      const res = await virtualDeductionsApi.create(token, {
        items: selectedChips.map((c) => ({
          name: c.name,
          category: c.category,
          expected_amount: c.expected_amount,
          due_day: c.due_day,
          nature: c.nature,
          housing_context: housingContext,
          is_recurring: true,
        })),
      });
      setVirtualDeductions((prev) => [...prev, ...(res.deductions || [])]);
      setSurveyOpen(false);
      onToast?.({
        message: `Đã giữ chỗ ${res.deductions?.length || 1} khoản cố định vào Khấu trừ ảo!`,
        type: "success",
      });
    } catch (err) {
      onToast?.({ message: err.message, type: "error" });
    } finally {
      setSavingSurvey(false);
    }
  }

  async function handleConfirmPay() {
    if (!payingItem || payingBusy) return;
    const actualAmt = parseThousands(actualPayAmount);
    if (!actualAmt || actualAmt <= 0) {
      onToast?.({ message: "Số tiền thực trả phải lớn hơn 0.", type: "error" });
      return;
    }
    setPayingBusy(true);
    try {
      const res = await virtualDeductionsApi.pay(token, payingItem.id, actualAmt);
      setVirtualDeductions((prev) =>
        prev.map((d) => (d.id === payingItem.id ? res.deduction : d))
      );
      if (res.transaction) {
        onVirtualTxCreated?.(res.transaction);
      }
      onVirtualDeductionPaid?.({
        deduction: res.deduction || payingItem,
        actualAmount: actualAmt,
        expectedAmount: Number(payingItem.expected_amount) || 0,
      });
      setPayingItem(null);

      if (res.buffer_refund > 0) {
        setRefundOffer({ amount: res.buffer_refund, name: payingItem.name });
        onToast?.({
          message: `Đã hoàn ${fmtVND(res.buffer_refund)} phần dư vào hạn mức chi tiêu!`,
          type: "success",
        });
      } else {
        onToast?.({
          message: `Đã xác nhận đóng "${payingItem.name}" (${fmtVND(actualAmt)})!`,
          type: "success",
        });
      }
    } catch (err) {
      onToast?.({ message: err.message, type: "error" });
    } finally {
      setPayingBusy(false);
    }
  }

  async function handleSaveEdit() {
    if (!editingItem) return;
    const amt = parseThousands(editAmount);
    if (!amt || amt <= 0) {
      onToast?.({ message: "Số tiền phải lớn hơn 0.", type: "error" });
      return;
    }
    try {
      const res = await virtualDeductionsApi.update(token, editingItem.id, {
        expected_amount: amt,
        due_day: parseOptionalDueDay(editDueDay),
        nature: editNature,
      });
      setVirtualDeductions((prev) =>
        prev.map((d) => (d.id === editingItem.id ? res.deduction : d))
      );
      setEditingItem(null);
      onToast?.({ message: "Đã cập nhật khoản giữ chỗ!", type: "success" });
    } catch (err) {
      onToast?.({ message: err.message, type: "error" });
    }
  }

  async function handleDelete(item) {
    try {
      await virtualDeductionsApi.remove(token, item.id);
      setVirtualDeductions((prev) => prev.filter((d) => d.id !== item.id));
      onToast?.({ message: `Đã xóa "${item.name}" khỏi Khấu trừ ảo.`, type: "info" });
    } catch (err) {
      onToast?.({ message: err.message, type: "error" });
    }
  }

  async function handleManualScanAI() {
    if (aiScanning) return;
    setAiScanning(true);
    try {
      const res = await detectRecurringExpensesAI({
        token,
        userId,
        transactions,
        existingDeductions: virtualDeductions,
        dbAiState: recurringAiState,
        force: true,
      });
      setAiSuggestions(res.suggestions || []);
      setAiExpanded(true);
      if (!res.suggestions || res.suggestions.length === 0) {
        onToast?.({ message: "Chưa phát hiện khoản chi cố định mới nào trong Sổ giao dịch.", type: "info" });
      }
    } catch (err) {
      onToast?.({ message: "Không thể quét AI lúc này.", type: "error" });
    } finally {
      setAiScanning(false);
    }
  }

  async function handleAcceptAISuggestion(sug) {
    try {
      const res = await virtualDeductionsApi.create(token, {
        name: sug.name,
        category: "other",
        expected_amount: sug.suggested_amount,
        due_day: sug.estimated_due_day,
        nature: sug.tag === "Mong muốn" ? "want" : "need",
        is_recurring: true,
      });
      setVirtualDeductions((prev) => [...prev, ...(res.deductions || [])]);
      setAiSuggestions((prev) => prev.filter((s) => s.id !== sug.id));
      virtualDeductionsApi.dismissAI(token, { id: sug.id, name: sug.name }).catch(() => {});
      onToast?.({ message: `Đã thêm "${sug.name}" vào Khấu trừ ảo!`, type: "success" });
    } catch (err) {
      onToast?.({ message: err.message, type: "error" });
    }
  }

  function handleDismissAISuggestion(sug) {
    setAiSuggestions((prev) => prev.filter((s) => s.id !== sug.id));
    addLocalDismissedAI(userId, { id: sug.id, name: sug.name });
    virtualDeductionsApi.dismissAI(token, { id: sug.id, name: sug.name }).catch(() => {});
  }

  const contextObj = HOUSING_CONTEXTS.find((c) => c.id === housingContext) || HOUSING_CONTEXTS[0];

  return (
    <div
      style={{
        background: T.card,
        border: `1px solid ${T.border}`,
        borderRadius: 16,
        padding: "14px 14px",
        marginTop: 12,
        marginBottom: 16,
        boxShadow: "0 2px 10px rgba(0,0,0,0.03)",
      }}
    >
      {/* Header khu vực Khấu trừ ảo */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 10 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <ShieldCheck size={17} color={T.teal} />
            <span style={{ fontSize: 14.5, fontWeight: 700, fontFamily: "'Space Grotesk', sans-serif", color: T.tealDark }}>
              Khấu trừ ảo (Khoản cố định)
            </span>
          </div>
          <div style={{ fontSize: 11.5, color: T.inkSoft, marginTop: 2 }}>
            Giữ chỗ trước tiền trọ, điện nước, 4G để Hạn mức ngày không bị ảo.
          </div>
        </div>

        <button
          type="button"
          onClick={openSurvey}
          className="btn-gold"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 4,
            background: T.gold,
            color: T.ink,
            border: "none",
            borderRadius: 10,
            padding: "6px 10px",
            fontSize: 11.5,
            fontWeight: 700,
            cursor: "pointer",
            whiteSpace: "nowrap",
            flexShrink: 0,
          }}
        >
          <Plus size={14} strokeWidth={2.5} />
          <span>{virtualDeductions.length === 0 ? "Thiết lập" : "Thêm"}</span>
        </button>
      </div>

      {/* Thông báo 1 chạm hứng phần dư Khấu trừ ảo vào Quỹ mục tiêu / Hũ tiết kiệm */}
      {refundOffer && refundOffer.amount > 0 && (
        <div
          style={{
            background: "rgba(217, 164, 65, 0.16)",
            border: `1px solid ${T.gold}`,
            borderRadius: 11,
            padding: "9px 11px",
            marginBottom: 10,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          <div style={{ fontSize: 11.5, color: T.ink, flex: 1, minWidth: 160 }}>
            Dư <strong>{fmtVND(refundOffer.amount)}</strong> từ <em>{refundOffer.name}</em>.{" "}
            {priorityGoal ? `Đẩy thẳng vào Quỹ ${priorityGoal.icon} ${priorityGoal.name}?` : "Cất vào Hũ tiết kiệm?"}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <button
              type="button"
              onClick={async () => {
                if (!onPushSurplusToGoal) return;
                await onPushSurplusToGoal(
                  refundOffer.amount,
                  `Hoàn dư Khấu trừ ảo: ${refundOffer.name}`,
                  { autoAllocatePriority1: Boolean(priorityGoal) }
                );
                setRefundOffer(null);
              }}
              style={{
                background: T.tealDark,
                color: "#F1EEE3",
                border: "none",
                borderRadius: 8,
                padding: "6px 10px",
                fontSize: 11,
                fontWeight: 700,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              {priorityGoal ? "Đẩy vào quỹ 1 chạm" : "Cất vào hũ"}
            </button>
            <button
              type="button"
              onClick={() => setRefundOffer(null)}
              style={{ background: "none", border: "none", cursor: "pointer", color: T.inkSoft, padding: 2 }}
              title="Đóng"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Thanh tóm tắt 2 lớp số dư */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 8,
          background: T.paper,
          borderRadius: 12,
          padding: "9px 11px",
          marginBottom: 10,
        }}
      >
        <div>
          <div style={{ fontSize: 10.5, color: T.inkSoft }}>Đang giữ chỗ</div>
          <div style={{ fontSize: 14.5, fontWeight: 700, color: T.goldDark, fontFamily: "'Space Grotesk', sans-serif" }}>
            {fmtVND(reservedTotal)}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 10.5, color: T.inkSoft }}>Khả dụng thực tế</div>
          <div style={{ fontSize: 14.5, fontWeight: 700, color: isOverBudget ? T.brick : T.tealDark, fontFamily: "'Space Grotesk', sans-serif" }}>
            {fmtVND(actualAvailable)}
          </div>
        </div>
      </div>

      {/* Cảnh báo nếu Virtual_Reserved > Total_Budget */}
      {isOverBudget && (
        <div
          style={{
            background: "rgba(217, 119, 6, 0.12)",
            border: "1px solid rgba(217, 119, 6, 0.4)",
            color: "#9A3412",
            borderRadius: 10,
            padding: "8px 10px",
            fontSize: 11.5,
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            gap: 6,
            marginBottom: 10,
          }}
        >
          <AlertTriangle size={15} color="#D97706" style={{ flexShrink: 0 }} />
          <span>Tổng khoản cố định đang vượt quá ngân sách hiện có (Hạn mức ngày tạm giữ ở 0đ).</span>
        </div>
      )}

      {/* Danh sách khoản Khấu trừ ảo hoặc Thẻ mời thiết lập nhanh */}
      {virtualDeductions.length === 0 ? (
        <div
          style={{
            background: "#F5F2E8",
            border: `1px dashed ${T.border}`,
            borderRadius: 12,
            padding: "14px 12px",
            textAlign: "center",
            marginBottom: 10,
          }}
        >
          <div style={{ fontSize: 12.5, fontWeight: 700, color: T.tealDark, marginBottom: 4 }}>
            Chưa có khoản cố định nào được giữ chỗ
          </div>
          <div style={{ fontSize: 11.5, color: T.inkSoft, marginBottom: 10, lineHeight: 1.4 }}>
            Khảo sát nhanh 2 bước theo hoàn cảnh cư trú để tách riêng tiền trọ, điện nước khỏi chi tiêu hàng ngày.
          </div>
          <button
            type="button"
            onClick={openSurvey}
            className="btn-teal"
            style={{
              background: T.tealDark,
              color: "#F1EEE3",
              border: "none",
              borderRadius: 10,
              padding: "8px 14px",
              fontSize: 12,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Khảo sát khoản chi cố định
          </button>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 10 }}>
          {virtualDeductions.map((item) => {
            const isPaid = item.status === "paid";
            const hasDueDay = item.due_day !== null && item.due_day !== undefined;
            const daysDiff = hasDueDay ? item.due_day - currentDayVN : null;
            const isDueSoon = !isPaid && hasDueDay && daysDiff >= 0 && daysDiff <= 3;
            const isEndOfMonthReminder = !isPaid && !hasDueDay && currentDayVN >= daysInMonthVN - 2;
            const natMeta = NATURE_LABELS[item.nature] || NATURE_LABELS.need;
            const refund = isPaid && item.paid_amount !== null
              ? Math.max(0, item.expected_amount - item.paid_amount)
              : 0;

            return (
              <div
                key={item.id}
                style={{
                  background: isPaid ? "#F7F6F0" : "#FFFFFF",
                  border: `1px solid ${isDueSoon ? T.gold : T.border}`,
                  borderRadius: 12,
                  padding: "10px 11px",
                  opacity: isPaid ? 0.88 : 1,
                }}
              >
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: T.ink }}>
                        {item.name}
                      </span>
                      <span
                        style={{
                          fontSize: 9.5,
                          fontWeight: 700,
                          padding: "1px 6px",
                          borderRadius: 6,
                          background: natMeta.bg,
                          color: natMeta.color,
                        }}
                      >
                        {natMeta.label}
                      </span>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4, fontSize: 11, color: T.inkSoft, flexWrap: "wrap" }}>
                      <span>
                        {hasDueDay
                          ? `Ngày ${String(item.due_day).padStart(2, "0")} hàng tháng`
                          : "Dự phòng trong tháng"}
                      </span>
                      {isPaid ? (
                        <span style={{ color: T.teal, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 3 }}>
                          <CheckCircle2 size={12} /> Đã thanh toán
                          {refund > 0 ? ` (hoàn ${fmtVND(refund)})` : ""}
                        </span>
                      ) : isDueSoon ? (
                        <span style={{ color: "#B45309", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 3 }}>
                          <Clock size={12} /> Sắp đến hạn
                        </span>
                      ) : isEndOfMonthReminder ? (
                        <span style={{ color: "#B45309", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 3 }}>
                          <Clock size={12} /> Sắp hết tháng, nhớ đối chiếu nhé
                        </span>
                      ) : (
                        <span style={{ color: T.goldDark, fontWeight: 600 }}>Đang giữ chỗ</span>
                      )}
                    </div>
                  </div>

                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: isPaid ? T.inkSoft : T.tealDark, fontFamily: "'Space Grotesk', sans-serif" }}>
                      {fmtVND(isPaid && item.paid_amount !== null ? item.paid_amount : item.expected_amount)}
                    </div>
                    {isPaid && item.paid_amount !== null && item.paid_amount !== item.expected_amount && (
                      <div style={{ fontSize: 10, color: T.inkSoft, textDecoration: "line-through" }}>
                        {fmtVND(item.expected_amount)}
                      </div>
                    )}
                  </div>
                </div>

                {/* Hành động 1 chạm */}
                <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 6, marginTop: 8 }}>
                  {!isPaid && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingItem(item);
                          setEditAmount(formatThousands(item.expected_amount));
                          setEditDueDay(item.due_day !== null && item.due_day !== undefined ? String(item.due_day) : "");
                          setEditNature(item.nature || "need");
                        }}
                        title="Sửa"
                        style={{
                          background: "none",
                          border: `1px solid ${T.border}`,
                          borderRadius: 8,
                          padding: "4px 7px",
                          color: T.inkSoft,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                        }}
                      >
                        <Edit3 size={12} />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        title="Xóa"
                        style={{
                          background: "none",
                          border: `1px solid ${T.border}`,
                          borderRadius: 8,
                          padding: "4px 7px",
                          color: T.brick,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                        }}
                      >
                        <Trash2 size={12} />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setPayingItem(item);
                          setActualPayAmount(formatThousands(item.expected_amount));
                        }}
                        className="btn-teal-sm"
                        style={{
                          background: T.teal,
                          color: "#FFFFFF",
                          border: "none",
                          borderRadius: 8,
                          padding: "5px 10px",
                          fontSize: 11.5,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        Xác nhận đã đóng
                      </button>
                    </>
                  )}
                  {isPaid && (
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      title="Xóa khỏi danh sách"
                      style={{
                        background: "none",
                        border: "none",
                        color: T.inkSoft,
                        fontSize: 11,
                        cursor: "pointer",
                        padding: "2px 4px",
                      }}
                    >
                      Xóa
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Khu vực Gợi ý AI (RecurringExpenseDetectorAI) ngay bên trong Khấu trừ ảo */}
      <div
        style={{
          background: T.paper,
          border: `1.5px dashed ${T.teal}55`,
          borderRadius: 12,
          padding: "10px 11px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, fontWeight: 700, color: T.tealDark }}>
            <Sparkles size={14} color={T.goldDark} />
            <span>AI phát hiện khoản cố định</span>
          </div>

          <button
            type="button"
            onClick={handleManualScanAI}
            disabled={aiScanning}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              background: T.card,
              border: `1px solid ${T.border}`,
              borderRadius: 8,
              padding: "4px 8px",
              fontSize: 11,
              fontWeight: 700,
              color: T.tealDark,
              cursor: aiScanning ? "wait" : "pointer",
            }}
          >
            {aiScanning ? <Loader2 size={12} style={{ animation: "spin 1s linear infinite" }} /> : <Search size={12} />}
            <span>{aiScanning ? "Đang quét..." : "Quét từ Sổ giao dịch"}</span>
          </button>
        </div>

        {aiSuggestions.length > 0 && aiExpanded && (
          <div style={{ display: "flex", flexDirection: "column", gap: 7, marginTop: 9 }}>
            {aiSuggestions.map((sug) => (
              <div
                key={sug.id}
                style={{
                  background: T.card,
                  border: `1px solid ${T.border}`,
                  borderRadius: 10,
                  padding: "8px 10px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: T.ink }}>{sug.name}</span>
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: T.tealDark, fontFamily: "'Space Grotesk', sans-serif" }}>
                    {fmtVND(sug.suggested_amount)}
                  </span>
                </div>
                <div style={{ fontSize: 11, color: T.inkSoft, marginTop: 2 }}>
                  Ngày {String(sug.estimated_due_day).padStart(2, "0")} · {sug.tag} · {sug.reason}
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 6, marginTop: 7 }}>
                  <button
                    type="button"
                    onClick={() => handleDismissAISuggestion(sug)}
                    style={{
                      background: "none",
                      border: `1px solid ${T.border}`,
                      borderRadius: 7,
                      padding: "4px 9px",
                      fontSize: 11,
                      fontWeight: 600,
                      color: T.inkSoft,
                      cursor: "pointer",
                    }}
                  >
                    Bỏ qua
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAcceptAISuggestion(sug)}
                    style={{
                      background: T.tealDark,
                      border: "none",
                      borderRadius: 7,
                      padding: "4px 10px",
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#F1EEE3",
                      cursor: "pointer",
                    }}
                  >
                    Thêm giữ chỗ
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Khảo sát 2 bước */}
      {surveyOpen && (
        <div
          onClick={() => setSurveyOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(0,0,0,0.65)",
            backdropFilter: "blur(3px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 12,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: 420,
              maxHeight: "90vh",
              background: T.paper,
              borderRadius: 18,
              border: `1px solid ${T.border}`,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                background: T.tealDark,
                color: "#F1EEE3",
                padding: "12px 15px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div>
                <div style={{ fontSize: 10.5, color: T.gold, fontWeight: 700 }}>
                  Bước {surveyStep}/2
                </div>
                <div style={{ fontSize: 15, fontWeight: 700, fontFamily: "'Space Grotesk', sans-serif" }}>
                  {surveyStep === 1 ? "Hoàn cảnh cư trú của bạn" : "Chọn khoản cố định & Mức dự phòng"}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSurveyOpen(false)}
                style={{ background: "none", border: "none", color: "#F1EEE3", cursor: "pointer", padding: 4 }}
              >
                <X size={18} />
              </button>
            </div>

            <div className="loc-scroll" style={{ padding: 14, overflowY: "auto", flex: 1 }}>
              {surveyStep === 1 ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {HOUSING_CONTEXTS.map((ctx) => {
                    const active = housingContext === ctx.id;
                    const Icon = ctx.Icon;
                    return (
                      <button
                        key={ctx.id}
                        type="button"
                        onClick={() => {
                          setHousingContext(ctx.id);
                          setSurveyGroupStep(0);
                          setActiveChipId(null);
                          setCustomMode(false);
                          setSurveyStep(2);
                        }}
                        style={{
                          textAlign: "left",
                          padding: "12px 13px",
                          borderRadius: 13,
                          border: active ? `2px solid ${T.teal}` : `1px solid ${T.border}`,
                          background: T.card,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: 11,
                        }}
                      >
                        <div
                          style={{
                            width: 38,
                            height: 38,
                            borderRadius: 10,
                            background: active ? T.tealDark : "#EFECE0",
                            color: active ? T.gold : T.tealDark,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                          }}
                        >
                          <Icon size={19} />
                        </div>
                        <div>
                          <div style={{ fontSize: 13.5, fontWeight: 700, color: T.ink }}>{ctx.label}</div>
                          <div style={{ fontSize: 11.5, color: T.inkSoft, marginTop: 2 }}>{ctx.desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {/* Thanh chỉ báo tiến độ 3 nhóm + nút lùi nhóm trước */}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveChipId(null);
                        setCustomMode(false);
                        if (surveyGroupStep > 0) {
                          setSurveyGroupStep((s) => s - 1);
                        } else {
                          setSurveyStep(1);
                        }
                      }}
                      style={{
                        background: "none",
                        border: "none",
                        padding: 0,
                        fontSize: 11.5,
                        fontWeight: 600,
                        color: T.teal,
                        cursor: "pointer",
                      }}
                    >
                      {surveyGroupStep === 0 ? "← Hoàn cảnh cư trú" : "← Nhóm trước"}
                    </button>

                    <span style={{ fontSize: 11, fontWeight: 700, color: T.tealDark }}>
                      {surveyGroupStep < 3 ? `Nhóm ${surveyGroupStep + 1}/3` : "Xác nhận danh sách"}
                    </span>
                  </div>

                  {/* Thanh tiến trình 3 chặng */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 5 }}>
                    {[0, 1, 2].map((idx) => (
                      <div
                        key={idx}
                        style={{
                          height: 4,
                          borderRadius: 99,
                          background: idx <= surveyGroupStep ? T.teal : T.border,
                          transition: "background 0.25s ease",
                        }}
                      />
                    ))}
                  </div>

                  {/* Tóm tắt gọn các khoản đã chọn ở nhóm trước */}
                  {surveyGroupStep > 0 && surveyGroupStep < 3 && selectedChips.length > 0 && (
                    <div
                      style={{
                        display: "flex",
                        gap: 5,
                        overflowX: "auto",
                        paddingBottom: 2,
                        scrollbarWidth: "none",
                      }}
                    >
                      {selectedChips.map((c) => (
                        <span
                          key={c.id}
                          style={{
                            fontSize: 10.5,
                            fontWeight: 600,
                            padding: "3px 8px",
                            borderRadius: 12,
                            background: "rgba(31, 111, 99, 0.12)",
                            color: T.tealDark,
                            whiteSpace: "nowrap",
                            flexShrink: 0,
                          }}
                        >
                          ✓ {c.name} ({fmtShortVND(c.expected_amount)})
                        </span>
                      ))}
                    </div>
                  )}

                  {/* CHẶNG 1, 2, 3: Hiển thị tuần tự từng nhóm */}
                  {surveyGroupStep < 3 && (() => {
                    const group = CHIP_GROUPS[surveyGroupStep];
                    const visibleItems = group.items.filter((it) => it.contexts.includes(housingContext));
                    const itemsInCurrentGroup = selectedChips.filter((c) => c.groupIdx === surveyGroupStep);

                    return (
                      <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
                        <div>
                          <div style={{ fontSize: 13.5, fontWeight: 700, color: T.tealDark, fontFamily: "'Space Grotesk', sans-serif", marginBottom: 7 }}>
                            {group.title}
                          </div>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                            {visibleItems.map((chip) => {
                              const isAdded = selectedChips.some((c) => c.id === chip.id);
                              const isEditingNow = activeChipId === chip.id;
                              const isRecommended = contextObj.recommendedIds.includes(chip.id);
                              return (
                                <button
                                  key={chip.id}
                                  type="button"
                                  onClick={() => handleSelectChip(chip)}
                                  style={{
                                    padding: "6px 10px",
                                    borderRadius: 16,
                                    fontSize: 11.5,
                                    fontWeight: isAdded || isEditingNow ? 700 : 500,
                                    border: isEditingNow
                                      ? `1.5px solid ${T.gold}`
                                      : isAdded
                                      ? `1.5px solid ${T.teal}`
                                      : `1px solid ${T.border}`,
                                    background: isAdded ? T.tealDark : isEditingNow ? "#FEF3C7" : T.card,
                                    color: isAdded ? "#F1EEE3" : T.ink,
                                    cursor: "pointer",
                                  }}
                                >
                                  {isAdded ? "✓ " : isRecommended ? "★ " : ""}{chip.name}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {surveyGroupStep === 2 && (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveChipId(null);
                              setCustomMode(true);
                              setDraftCustomName("");
                              setDraftAmount("");
                              setDraftDueDay("");
                              setShowOptionalDueDay(false);
                              setDraftNature("need");
                            }}
                            style={{
                              alignSelf: "flex-start",
                              background: "none",
                              border: `1px dashed ${T.teal}`,
                              borderRadius: 10,
                              padding: "6px 11px",
                              fontSize: 12,
                              fontWeight: 700,
                              color: T.teal,
                              cursor: "pointer",
                            }}
                          >
                            + Thêm khoản khác
                          </button>
                        )}

                        {/* Ô nhập nhanh 3 trường khi chạm chip hoặc + Thêm khoản khác */}
                        {(activeChipId || customMode) && (
                          <div
                            style={{
                              background: T.card,
                              border: `1.5px solid ${T.teal}`,
                              borderRadius: 12,
                              padding: 11,
                              display: "flex",
                              flexDirection: "column",
                              gap: 8,
                            }}
                          >
                            {customMode && (
                              <input
                                type="text"
                                placeholder="Tên khoản cố định (vd: Học phí)"
                                value={draftCustomName}
                                onChange={(e) => setDraftCustomName(e.target.value)}
                                style={{ padding: "8px 10px", borderRadius: 8, border: `1px solid ${T.border}`, fontSize: 12.5 }}
                              />
                            )}
                            {showOptionalDueDay ? (
                              <div style={{ display: "grid", gridTemplateColumns: "1fr 110px", gap: 8 }}>
                                <div>
                                  <div style={{ fontSize: 10.5, color: T.inkSoft, marginBottom: 3 }}>Số tiền dự kiến (đ)</div>
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    placeholder="vd: 1.500.000"
                                    value={draftAmount}
                                    onChange={(e) => handleNumericChange(e, setDraftAmount)}
                                    style={{ width: "100%", padding: "8px 9px", borderRadius: 8, border: `1px solid ${T.border}`, fontSize: 12.5 }}
                                  />
                                </div>
                                <div>
                                  <div style={{ fontSize: 10.5, color: T.inkSoft, marginBottom: 3 }}>Ngày đóng (tùy chọn)</div>
                                  <input
                                    type="number"
                                    min={1}
                                    max={31}
                                    placeholder="Không bắt buộc"
                                    value={draftDueDay}
                                    onChange={(e) => setDraftDueDay(e.target.value)}
                                    style={{ width: "100%", padding: "8px 9px", borderRadius: 8, border: `1px solid ${T.border}`, fontSize: 12 }}
                                  />
                                </div>
                              </div>
                            ) : (
                              <div>
                                <div style={{ fontSize: 10.5, color: T.inkSoft, marginBottom: 3 }}>Số tiền dự kiến (đ)</div>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  placeholder="vd: 1.500.000"
                                  value={draftAmount}
                                  onChange={(e) => handleNumericChange(e, setDraftAmount)}
                                  style={{ width: "100%", padding: "8px 9px", borderRadius: 8, border: `1px solid ${T.border}`, fontSize: 12.5 }}
                                />
                                <button
                                  type="button"
                                  onClick={() => setShowOptionalDueDay(true)}
                                  style={{
                                    marginTop: 5,
                                    background: "none",
                                    border: "none",
                                    padding: 0,
                                    fontSize: 11,
                                    fontWeight: 600,
                                    color: T.teal,
                                    cursor: "pointer",
                                  }}
                                >
                                  + Thêm ngày dự kiến (nếu có)
                                </button>
                              </div>
                            )}

                            <div>
                              <div style={{ fontSize: 10.5, color: T.inkSoft, marginBottom: 4 }}>Loại khoản</div>
                              <div style={{ display: "flex", gap: 6 }}>
                                {["need", "want", "saving"].map((nat) => (
                                  <button
                                    key={nat}
                                    type="button"
                                    onClick={() => setDraftNature(nat)}
                                    style={{
                                      flex: 1,
                                      padding: "6px 4px",
                                      borderRadius: 8,
                                      fontSize: 11.5,
                                      fontWeight: draftNature === nat ? 700 : 500,
                                      border: draftNature === nat ? `1.5px solid ${T.teal}` : `1px solid ${T.border}`,
                                      background: draftNature === nat ? T.tealDark : T.paper,
                                      color: draftNature === nat ? "#F1EEE3" : T.ink,
                                      cursor: "pointer",
                                    }}
                                  >
                                    {NATURE_LABELS[nat].label}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={handleAddChipDraft}
                              className="btn-teal"
                              style={{
                                background: T.teal,
                                color: "#FFF",
                                border: "none",
                                borderRadius: 9,
                                padding: "8px 0",
                                fontSize: 12.5,
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              Đưa vào danh sách giữ chỗ
                            </button>
                          </div>
                        )}

                        {/* Điều hướng trong từng nhóm: Bỏ qua nhóm này (nhỏ màu xám) & Tiếp tục → */}
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 8,
                            paddingTop: 4,
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setActiveChipId(null);
                              setCustomMode(false);
                              setSurveyGroupStep((s) => s + 1);
                            }}
                            style={{
                              background: "none",
                              border: "none",
                              padding: "6px 4px",
                              fontSize: 12,
                              fontWeight: 500,
                              color: "#6B7280",
                              cursor: "pointer",
                            }}
                          >
                            Bỏ qua nhóm này
                          </button>

                          {itemsInCurrentGroup.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveChipId(null);
                                setCustomMode(false);
                                setSurveyGroupStep((s) => s + 1);
                              }}
                              className="btn-teal"
                              style={{
                                background: T.tealDark,
                                color: "#F1EEE3",
                                border: "none",
                                borderRadius: 10,
                                padding: "8px 14px",
                                fontSize: 12.5,
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              Tiếp tục →
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  {/* CHẶNG CUỐI (Xác nhận danh sách giữ chỗ) */}
                  {surveyGroupStep === 3 && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: T.tealDark, fontFamily: "'Space Grotesk', sans-serif" }}>
                        Xác nhận danh sách giữ chỗ ({selectedChips.length} khoản)
                      </div>

                      {selectedChips.length === 0 ? (
                        <div style={{ background: "#F5F2E8", borderRadius: 10, padding: "14px 12px", fontSize: 12, color: T.inkSoft, textAlign: "center" }}>
                          Bạn chưa chọn khoản cố định nào. Hãy bấm <strong>+ Thêm khoản khác</strong> hoặc <strong>Quay lại</strong> để chọn.
                        </div>
                      ) : (
                        <div style={{ background: "#F5F2E8", borderRadius: 10, padding: "9px 10px" }}>
                          {selectedChips.map((c) => {
                            const nat = NATURE_LABELS[c.nature] || NATURE_LABELS.need;
                            return (
                              <div
                                key={c.id}
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                  fontSize: 12,
                                  padding: "6px 0",
                                  borderBottom: `1px solid ${T.paperLine}`,
                                  gap: 8,
                                }}
                              >
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ fontWeight: 600, color: T.ink }}>{c.name}</div>
                                  <div style={{ fontSize: 10.5, color: T.inkSoft }}>
                                    {c.due_day !== null && c.due_day !== undefined ? `Ngày ${c.due_day}` : "Dự phòng trong tháng"} · {nat.label}
                                  </div>
                                </div>
                                <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                                  <strong style={{ color: T.tealDark }}>{fmtVND(c.expected_amount)}</strong>
                                  <button
                                    type="button"
                                    onClick={() => setSelectedChips((prev) => prev.filter((x) => x.id !== c.id))}
                                    style={{ background: "none", border: "none", color: T.brick, cursor: "pointer", padding: 2 }}
                                  >
                                    <X size={14} />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setActiveChipId(null);
                          setCustomMode(true);
                          setDraftCustomName("");
                          setDraftAmount("");
                          setDraftDueDay("");
                          setShowOptionalDueDay(false);
                          setDraftNature("need");
                        }}
                        style={{
                          alignSelf: "flex-start",
                          background: "none",
                          border: `1px dashed ${T.teal}`,
                          borderRadius: 10,
                          padding: "6px 11px",
                          fontSize: 12,
                          fontWeight: 700,
                          color: T.teal,
                          cursor: "pointer",
                        }}
                      >
                        + Thêm khoản khác
                      </button>

                      {customMode && (
                        <div
                          style={{
                            background: T.card,
                            border: `1.5px solid ${T.teal}`,
                            borderRadius: 12,
                            padding: 11,
                            display: "flex",
                            flexDirection: "column",
                            gap: 8,
                          }}
                        >
                          <input
                            type="text"
                            placeholder="Tên khoản cố định (vd: Học phí)"
                            value={draftCustomName}
                            onChange={(e) => setDraftCustomName(e.target.value)}
                            style={{ padding: "8px 10px", borderRadius: 8, border: `1px solid ${T.border}`, fontSize: 12.5 }}
                          />
                          {showOptionalDueDay ? (
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 110px", gap: 8 }}>
                              <input
                                type="text"
                                inputMode="numeric"
                                placeholder="Số tiền dự kiến"
                                value={draftAmount}
                                onChange={(e) => handleNumericChange(e, setDraftAmount)}
                                style={{ width: "100%", padding: "8px 9px", borderRadius: 8, border: `1px solid ${T.border}`, fontSize: 12.5 }}
                              />
                              <input
                                type="number"
                                min={1}
                                max={31}
                                placeholder="Không bắt buộc"
                                value={draftDueDay}
                                onChange={(e) => setDraftDueDay(e.target.value)}
                                style={{ width: "100%", padding: "8px 9px", borderRadius: 8, border: `1px solid ${T.border}`, fontSize: 12 }}
                              />
                            </div>
                          ) : (
                            <div>
                              <input
                                type="text"
                                inputMode="numeric"
                                placeholder="Số tiền dự kiến (đ)"
                                value={draftAmount}
                                onChange={(e) => handleNumericChange(e, setDraftAmount)}
                                style={{ width: "100%", padding: "8px 9px", borderRadius: 8, border: `1px solid ${T.border}`, fontSize: 12.5 }}
                              />
                              <button
                                type="button"
                                onClick={() => setShowOptionalDueDay(true)}
                                style={{
                                  marginTop: 5,
                                  background: "none",
                                  border: "none",
                                  padding: 0,
                                  fontSize: 11,
                                  fontWeight: 600,
                                  color: T.teal,
                                  cursor: "pointer",
                                }}
                              >
                                + Thêm ngày dự kiến (nếu có)
                              </button>
                            </div>
                          )}
                          <div style={{ display: "flex", gap: 6 }}>
                            {["need", "want", "saving"].map((nat) => (
                              <button
                                key={nat}
                                type="button"
                                onClick={() => setDraftNature(nat)}
                                style={{
                                  flex: 1,
                                  padding: "6px 4px",
                                  borderRadius: 8,
                                  fontSize: 11.5,
                                  fontWeight: draftNature === nat ? 700 : 500,
                                  border: draftNature === nat ? `1.5px solid ${T.teal}` : `1px solid ${T.border}`,
                                  background: draftNature === nat ? T.tealDark : T.paper,
                                  color: draftNature === nat ? "#F1EEE3" : T.ink,
                                  cursor: "pointer",
                                }}
                              >
                                {NATURE_LABELS[nat].label}
                              </button>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={handleAddChipDraft}
                            className="btn-teal"
                            style={{
                              background: T.teal,
                              color: "#FFF",
                              border: "none",
                              borderRadius: 9,
                              padding: "8px 0",
                              fontSize: 12.5,
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            Đưa vào danh sách giữ chỗ
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Chỉ hiển thị thanh nút đáy (Quay lại & Lưu giữ chỗ) khi đã hoàn tất cả 3 nhóm */}
            {surveyStep === 2 && surveyGroupStep === 3 && (
              <div
                style={{
                  padding: "10px 14px",
                  background: T.card,
                  borderTop: `1px solid ${T.border}`,
                  display: "flex",
                  gap: 8,
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setCustomMode(false);
                    setSurveyGroupStep(2);
                  }}
                  style={{
                    padding: "10px 14px",
                    borderRadius: 10,
                    border: `1px solid ${T.border}`,
                    background: T.paper,
                    color: T.ink,
                    fontWeight: 600,
                    fontSize: 12.5,
                    cursor: "pointer",
                  }}
                >
                  Quay lại
                </button>
                <button
                  type="button"
                  onClick={handleSaveSurvey}
                  disabled={savingSurvey || selectedChips.length === 0}
                  className="btn-gold"
                  style={{
                    flex: 1,
                    padding: "10px 14px",
                    borderRadius: 10,
                    border: "none",
                    background: T.gold,
                    color: T.ink,
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: savingSurvey ? "wait" : "pointer",
                    opacity: selectedChips.length === 0 ? 0.5 : 1,
                  }}
                >
                  {savingSurvey ? "Đang lưu..." : `Lưu giữ chỗ (${selectedChips.length})`}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Xác nhận đã đóng (1 chạm + chỉnh số tiền thực trả) */}
      {payingItem && (
        <div
          onClick={() => setPayingItem(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(0,0,0,0.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: 360,
              background: T.paper,
              borderRadius: 16,
              border: `1px solid ${T.border}`,
              padding: 16,
            }}
          >
            <div style={{ fontSize: 15, fontWeight: 700, color: T.tealDark, fontFamily: "'Space Grotesk', sans-serif" }}>
              Xác nhận đã đóng: {payingItem.name}
            </div>
            <div style={{ fontSize: 11.5, color: T.inkSoft, marginTop: 4, marginBottom: 12 }}>
              Mức dự kiến: <strong>{fmtVND(payingItem.expected_amount)}</strong>. Nếu hóa đơn thực tế thấp hơn, phần dư sẽ được hoàn lại vào Hạn mức ngày.
            </div>
            <input
              type="text"
              inputMode="numeric"
              value={actualPayAmount}
              onChange={(e) => handleNumericChange(e, setActualPayAmount)}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: 10,
                border: `1.5px solid ${T.teal}`,
                fontSize: 15,
                fontWeight: 700,
                background: T.card,
                marginBottom: 12,
              }}
            />
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                onClick={() => setPayingItem(null)}
                style={{
                  flex: 1,
                  padding: "9px 0",
                  borderRadius: 10,
                  border: `1px solid ${T.border}`,
                  background: T.card,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmPay}
                disabled={payingBusy}
                className="btn-gold"
                style={{
                  flex: 1.4,
                  padding: "9px 0",
                  borderRadius: 10,
                  border: "none",
                  background: T.gold,
                  color: T.ink,
                  fontWeight: 700,
                  cursor: payingBusy ? "wait" : "pointer",
                }}
              >
                {payingBusy ? "Đang xử lý..." : "Xác nhận đóng"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Sửa khoản khấu trừ ảo */}
      {editingItem && (
        <div
          onClick={() => setEditingItem(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(0,0,0,0.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: 360,
              background: T.paper,
              borderRadius: 16,
              border: `1px solid ${T.border}`,
              padding: 16,
            }}
          >
            <div style={{ fontSize: 14.5, fontWeight: 700, color: T.tealDark, marginBottom: 10 }}>
              Chỉnh sửa: {editingItem.name}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 115px", gap: 8, marginBottom: 10 }}>
              <input
                type="text"
                inputMode="numeric"
                value={editAmount}
                onChange={(e) => handleNumericChange(e, setEditAmount)}
                style={{ padding: "8px 10px", borderRadius: 8, border: `1px solid ${T.border}`, background: T.card }}
              />
              <input
                type="number"
                min={1}
                max={31}
                placeholder="Không bắt buộc"
                value={editDueDay}
                onChange={(e) => setEditDueDay(e.target.value)}
                style={{ padding: "8px 10px", borderRadius: 8, border: `1px solid ${T.border}`, background: T.card, fontSize: 12 }}
              />
            </div>
            <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
              {["need", "want", "saving"].map((nat) => (
                <button
                  key={nat}
                  type="button"
                  onClick={() => setEditNature(nat)}
                  style={{
                    flex: 1,
                    padding: "6px 4px",
                    borderRadius: 8,
                    fontSize: 11.5,
                    fontWeight: editNature === nat ? 700 : 500,
                    border: editNature === nat ? `1.5px solid ${T.teal}` : `1px solid ${T.border}`,
                    background: editNature === nat ? T.tealDark : T.card,
                    color: editNature === nat ? "#F1EEE3" : T.ink,
                    cursor: "pointer",
                  }}
                >
                  {NATURE_LABELS[nat].label}
                </button>
              ))}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                style={{ flex: 1, padding: "8px 0", borderRadius: 9, border: `1px solid ${T.border}`, background: T.card, cursor: "pointer" }}
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="btn-teal"
                style={{ flex: 1, padding: "8px 0", borderRadius: 9, border: "none", background: T.teal, color: "#FFF", fontWeight: 700, cursor: "pointer" }}
              >
                Lưu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
