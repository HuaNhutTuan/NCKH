import React, { useState, useMemo, useRef, useEffect, useCallback } from "react";
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RTooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from "recharts";
import {
  Wallet, TrendingUp, TrendingDown, Plus, Send, MessageCircle,
  PiggyBank, AlertTriangle, X, Trash2, GraduationCap, Sparkles,
  Utensils, Bus, BookOpen, Gamepad2, Home, ShoppingBag, HeartPulse,
  MoreHorizontal, Coins, ChevronRight, ChevronLeft, Lightbulb, Target, CheckCircle2, LogOut,
  Mic, MicOff, Camera, Type, Loader2, Users, Edit3, ImagePlus, Wand2,
  ShieldCheck, ShieldAlert, Settings, Calendar, Info, Search, Pencil, User,
  Eye, EyeOff, ChevronDown, ChevronUp, Check,
  HelpCircle, MoreVertical, Globe, ChevronsRight, Car, Receipt,
  SwitchCamera, RotateCcw, Upload, Brain, Bell, Landmark,
} from "lucide-react";
import { useAuth } from "./AuthContext";
import { transactionsApi, budgetsApi, chatApi, multimodalApi, settingsApi, knowledgeApi, personalizationApi, remindersApi, weeklyReportsApi, weeklyMilestonesApi, virtualDeductionsApi, budgetPlanApi } from "./api";
import Toast from "./components/ui/Toast";
import ConfirmModal from "./components/ui/ConfirmModal";
import OnboardingModal from "./components/onboarding/OnboardingModal";
import EditTxModal from "./components/modals/EditTxModal";
import SavingsPromptModal from "./components/modals/SavingsPromptModal";
import ProfileModal from "./components/ui/ProfileModal";
import LearnTab from "./components/learn/LearnTab";
import WeeklyReportContent from "./components/weekly/WeeklyReportContent";
import WeeklyFocusModal from "./components/weekly/WeeklyFocusModal";
import MilestoneToast from "./components/weekly/MilestoneToast";
import TesterSandbox from "./components/weekly/TesterSandbox";
import VirtualDeductionsSection from "./components/budget/VirtualDeductionsSection";
import FlexibleBudgetPlanner from "./components/budget/FlexibleBudgetPlanner";
import SavingsJarCard from "./components/budget/SavingsJarCard";
import SavingsGoalsSection from "./components/budget/SavingsGoalsSection";
import WeeklyMilestonesCard from "./components/budget/WeeklyMilestonesCard";
import { getSavingsPercent, getDefaultAllocations } from "./utils/budgetMethods";
import {
  isMondayInVN,
  getLastCompletedWeekId,
  getMondayOfWeek,
  getTodayVN,
  addDaysYMD,
  normalizeTxDate,
  getLocalAck,
  setLocalAck,
  computeWeeklyReport,
  computeLoggingStreak,
  getAvailableWeeks,
} from "./utils/weeklyReport";
import {
  MILESTONE_BY_ID,
  loadLocalMilestones,
  saveLocalMilestones,
  loadLocalNoSpendDays,
  saveLocalNoSpendDays,
  loadLocalSavingActionDates,
  saveLocalSavingActionDates,
  loadResetEpoch,
  saveResetEpoch,
  clearAllLocalMilestoneData,
  buildMilestoneDataSignature,
  evaluateAllWeeklyMilestones,
  buildSimulatedFullWeekRecord,
  computeMilestoneCabinetStats,
} from "./utils/weeklyMilestones";
import {
  computeBudgetThresholds,
  evaluateAndDeduplicateAlerts,
  dispatchBudgetAlertNotification,
  getThresholdVisual,
  isBudgetAlertEnabled,
  setBudgetAlertEnabled,
} from "./utils/budgetThresholdEngine";
import { formatThousands, parseThousands, handleNumericChange } from "./utils/format";
import {
  loadAiUserProfile,
  saveAiUserProfile,
  syncDerivedSignals,
  isProfileStale,
} from "./utils/aiUserProfile";
import {
  evaluateMicroProfilingPrompt,
  applyQuickReplySelection,
} from "./utils/chatMicroProfiler";
import {
  registerServiceWorker,
  requestNotificationPermission,
  evaluateAndScheduleReminders,
  cancelAllReminders,
  markSlotSent,
} from "./utils/smartReminder";
import {
  BORROWING_PURPOSES,
  computeBorrowingAnalytics,
  saveBorrowingAnalytics,
} from "./utils/borrowingAnalytics";
import {
  createDefaultJiteAnalytics,
  loadJiteAnalytics,
  saveJiteAnalytics,
  recomputeJiteAnalyticsSummary,
  markTopicCompletedInAnalytics,
  evaluateJiteTriggers,
  JITE_GUARDRAIL_MS,
} from "./utils/jiteEducationEngine";
import tuanAvatar from "./assets/tuan_avatar.jpg";

// ---------- Design tokens (ledger / student notebook theme) ----------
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

const EXPENSE_CATS = [
  { id: "food", label: "Ăn uống", color: "#334155", bg: "#334155", iconColor: "#FFFFFF", Icon: Utensils },
  { id: "transport", label: "Di chuyển", color: "#D97706", bg: "#FDE68A", iconColor: "#D97706", Icon: Car },
  { id: "study", label: "Giáo dục", color: "#0F766E", bg: "#99F6E4", iconColor: "#0F766E", Icon: GraduationCap },
  { id: "entertainment", label: "Giải trí", color: "#7C3AED", bg: "#EDE9FE", iconColor: "#7C3AED", Icon: Gamepad2 },
  { id: "housing", label: "Nhà ở", color: "#B45309", bg: "#FEF3C7", iconColor: "#B45309", Icon: Home },
  { id: "shopping", label: "Mua sắm", color: "#BE185D", bg: "#FCE7F3", iconColor: "#BE185D", Icon: ShoppingBag },
  { id: "health", label: "Sức khỏe", color: "#DC2626", bg: "#FEE2E2", iconColor: "#DC2626", Icon: HeartPulse },
  { id: "borrowing", label: "Vay mượn", color: "#EA580C", bg: "#FFEDD5", iconColor: "#EA580C", Icon: Landmark },
  { id: "other", label: "Khác", color: "#4B5563", bg: "#F3F4F6", iconColor: "#4B5563", Icon: MoreHorizontal },
];

const INCOME_CATS = [
  { id: "scholarship", label: "Học bổng", color: "#0F766E", bg: "#99F6E4", iconColor: "#0F766E", Icon: GraduationCap },
  { id: "allowance", label: "Trợ cấp gia đình", color: "#D97706", bg: "#FEF3C7", iconColor: "#D97706", Icon: Wallet },
  { id: "parttime", label: "Làm thêm", color: "#16A34A", bg: "#DCFCE7", iconColor: "#16A34A", Icon: Coins },
  { id: "other_income", label: "Khác", color: "#4B5563", bg: "#F3F4F6", iconColor: "#4B5563", Icon: MoreHorizontal },
];

const ALL_CATS = [...EXPENSE_CATS, ...INCOME_CATS];
const catMeta = (id) => {
  if (id === "education") id = "study";
  return ALL_CATS.find((c) => c.id === id) || EXPENSE_CATS[7];
};

const fmtVND = (n) =>
  Math.round(n).toLocaleString("vi-VN") + " đ";

const todayStr = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());

function formatDateVN(dateInput) {
  if (!dateInput) return "";
  if (typeof dateInput === "string") {
    // Nếu là chuỗi ISO từ server (có T như 2026-09-10T17:00:00.000Z)
    if (dateInput.includes("T")) {
      const d = new Date(dateInput);
      if (!isNaN(d.getTime())) {
        return new Intl.DateTimeFormat("vi-VN", {
          timeZone: "Asia/Ho_Chi_Minh",
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        }).format(d);
      }
    }
    // Nếu là dạng chuỗi chuẩn YYYY-MM-DD
    const match = dateInput.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      return `${match[3]}/${match[2]}/${match[1]}`;
    }
  }
  return String(dateInput);
}

const monthKey = (d) => {
  if (!d) return "";
  if (typeof d === "string" && d.includes("T")) {
    const dt = new Date(d);
    if (!isNaN(dt.getTime())) {
      const vnStr = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(dt);
      return vnStr.slice(0, 7);
    }
  }
  return String(d).slice(0, 7);
};
const THIS_MONTH = monthKey(todayStr());

const LESSONS = [
  { title: "Quy tắc 50/30/20 cho sinh viên", desc: "50% chi tiêu thiết yếu, 30% mong muốn, 20% tiết kiệm — cách chia thu nhập đơn giản để không bao giờ cháy túi.", tag: "Ngân sách" },
  { title: "Quỹ khẩn cấp là gì?", desc: "Một khoản tiền nhỏ dự phòng (1-3 triệu) giúp bạn không vay nóng khi xe hỏng hay ốm đau đột xuất.", tag: "Tiết kiệm" },
  { title: "Lãi kép hoạt động thế nào?", desc: "Tiền sinh lời rồi lời lại sinh lời tiếp. Gửi tiết kiệm sớm, dù ít, vẫn tạo khác biệt lớn sau nhiều năm.", tag: "Đầu tư" },
  { title: "Bẫy nợ thẻ tín dụng sinh viên", desc: "Lãi suất trả chậm có thể lên đến 20-40%/năm. Chỉ quẹt thẻ khi chắc chắn trả đủ trước hạn.", tag: "Nợ" },
  { title: "Theo dõi chi tiêu 7 ngày", desc: "Ghi lại mọi khoản chi trong một tuần — hầu hết mọi người bất ngờ vì các khoản nhỏ lặt vặt cộng lại rất nhiều.", tag: "Thói quen" },
];

const TIP_OF_DAY = "Trước khi mua món gì trên 200.000đ, hãy đợi 24 giờ. Nếu vẫn muốn mua sau một ngày, đó có thể là nhu cầu thật.";

const SUGGESTED_PROMPTS = [
  "Làm sao để giảm tiền ăn uống mỗi tháng?",
  "Giải thích lãi kép cho mình như mình 10 tuổi",
  "Đánh giá chi tiêu tháng này của mình",
  "Sinh viên nên tiết kiệm bao nhiêu phần trăm thu nhập?",
];

// ---------- small UI atoms ----------
function IconBadge({ Icon, color, size = 36 }) {
  return (
    <div
      style={{
        width: size, height: size, borderRadius: 10,
        background: color + "22", color, display: "flex",
        alignItems: "center", justifyContent: "center", flexShrink: 0,
      }}
    >
      <Icon size={size * 0.52} strokeWidth={2} />
    </div>
  );
}

function ProgressBar({ value, max, color }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  const over = value > max;
  return (
    <div style={{ background: "#E7E2D2", borderRadius: 6, height: 8, overflow: "hidden" }}>
      <div
        style={{
          width: pct + "%", height: "100%",
          background: over ? T.brick : color,
          transition: "width .4s ease",
        }}
      />
    </div>
  );
}

export default function LocApp() {
  const { token, user, logout, updateUser } = useAuth();
  const [tab, setTab] = useState("home");
  const [previousTab, setPreviousTab] = useState("home");
  const [showTuấnPill, setShowTuấnPill] = useState(true);

  // Hiển thị chữ "Trợ lý Tuấn" trong 3 giây đầu khi mở app rồi tự biến mất
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowTuấnPill(false);
    }, 3000);
    return () => clearTimeout(timer);
  }, []);
  const [showProfile, setShowProfile] = useState(false);
  const [profileInitialTab, setProfileInitialTab] = useState("account");
  const openProfileModal = (initialTab = "account") => {
    setProfileInitialTab(initialTab);
    if (isProfileStale(aiUserProfileRef.current)) {
      triggerProfileSync();
    }
    setShowProfile(true);
  };
  const [aiUserProfile, setAiUserProfile] = useState(() => loadAiUserProfile(user?.id));
  const aiUserProfileRef = useRef(aiUserProfile);
  useEffect(() => {
    aiUserProfileRef.current = aiUserProfile;
  }, [aiUserProfile]);
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState({});
  const [userSettings, setUserSettings] = useState({ payday_day: 1 });
  const [reminderState, setReminderState] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [initialAddTab, setInitialAddTab] = useState("manual");
  const [form, setForm] = useState({ type: "expense", cat: "", nature: "need", is_borrowing: false, borrowing_purpose: "", amount: "", note: "", date: todayStr() });

  const openAddModal = (tab = "manual") => {
    setForm({ type: "expense", cat: "", nature: "need", is_borrowing: false, borrowing_purpose: "", amount: "", note: "", date: todayStr() });
    setInitialAddTab(tab);
    setShowAdd(true);
  };
  const [editingTx, setEditingTx] = useState(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [autoOpenVirtualSurvey, setAutoOpenVirtualSurvey] = useState(false);
  const [weeklyReportRecords, setWeeklyReportRecords] = useState({});
  const [virtualDeductions, setVirtualDeductions] = useState([]);
  const [recurringAiState, setRecurringAiState] = useState(null);
  const [budgetPlan, setBudgetPlan] = useState({
    method: "method2_60_10_5_5_20",
    total_budget: 0,
    allocations: { essential: 60, gift: 10, hobby: 5, charity: 5, savings: 20 },
    priority_items: [],
  });
  const [savingsJar, setSavingsJar] = useState({ balance: 0, allocated_total: 0, free_reserve: 0, history: [] });
  const [savingsGoals, setSavingsGoals] = useState([]);
  const [savingsPromptTx, setSavingsPromptTx] = useState(null);
  const [budgetAlertEnabled, setBudgetAlertEnabledState] = useState(() => isBudgetAlertEnabled(user?.id));
  const [weeklyFocusOpen, setWeeklyFocusOpen] = useState(false);
  const [weeklyMilestones, setWeeklyMilestones] = useState(() => loadLocalMilestones(user?.id));
  const weeklyMilestonesRef = useRef(weeklyMilestones);
  const [noSpendDays, setNoSpendDays] = useState(() => loadLocalNoSpendDays(user?.id));
  const [savingActionDates, setSavingActionDates] = useState(() => loadLocalSavingActionDates(user?.id));
  const [milestonesResetEpoch, setMilestonesResetEpoch] = useState(() => loadResetEpoch(user?.id));
  const [milestoneToastQueue, setMilestoneToastQueue] = useState([]);
  const [showSandbox, setShowSandbox] = useState(false);
  const homeTapRef = useRef({ count: 0, timer: null });
  const [jiteAnalytics, setJiteAnalytics] = useState(() => loadJiteAnalytics(user?.id));
  const jiteAnalyticsRef = useRef(jiteAnalytics);
  useEffect(() => {
    jiteAnalyticsRef.current = jiteAnalytics;
  }, [jiteAnalytics]);
  const [jiteBubble, setJiteBubble] = useState(null);
  const [pendingJiteDot, setPendingJiteDot] = useState(false);
  const jiteTimerRef = useRef(null);
  const pendingJiteTopicRef = useRef(null);
  const jiteBgCheckedRef = useRef(false);
  const [toast, setToast] = useState(null);
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, title: "", message: "", confirmText: "Đồng ý", onConfirm: null, isDanger: false });

  // Tải giao dịch + ngân sách + cài đặt Safe-to-Spend + cài đặt nhắc nhở thông minh
  useEffect(() => {
    let cancelled = false;
    setDataLoading(true);
    Promise.all([
      transactionsApi.list(token),
      budgetsApi.list(token),
      settingsApi.get(token),
      remindersApi.status(token).catch(() => null),
      weeklyReportsApi.list(token).catch(() => ({ reports: [] })),
      weeklyMilestonesApi.list(token).catch(() => null),
      virtualDeductionsApi.list(token).catch(() => ({ deductions: [], ai_state: null })),
      budgetPlanApi.get(token).catch(() => null),
      personalizationApi.getAiProfile(token).catch(() => null),
    ])
      .then(([txData, budgetData, settingsData, reminderData, weeklyData, milestoneData, virtualData, planData, aiProfileData]) => {
        if (cancelled) return;
        const loadedTxs = txData.transactions.map((t) => {
          let cleanDate = t.date;
          if (typeof cleanDate === "string" && cleanDate.includes("T")) {
            const d = new Date(cleanDate);
            if (!isNaN(d.getTime())) {
              cleanDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(d);
            }
          }
          return {
            ...t,
            cat: t.category,
            amount: Number(t.amount),
            nature: t.nature || (["entertainment", "shopping"].includes(t.category) ? "want" : "need"),
            date: cleanDate,
            transaction_date: t.transaction_date || cleanDate,
            logged_date: t.logged_date || cleanDate,
            is_virtual_deduction: Boolean(t.is_virtual_deduction),
            is_goal_disbursement: Boolean(t.is_goal_disbursement),
          };
        });
        setTransactions(loadedTxs);
        setBudgets(budgetData.budgets);
        if (settingsData?.settings) {
          setUserSettings(settingsData.settings);
        }
        if (reminderData) {
          setReminderState(reminderData);
        }
        if (weeklyData?.reports) {
          const map = {};
          weeklyData.reports.forEach((r) => {
            map[r.week_id] = { acknowledged: Boolean(r.acknowledged), insights: r.insights || null };
          });
          setWeeklyReportRecords(map);
        }
        if (milestoneData) {
          const dbMilestones = milestoneData.weekly_milestones || {};
          const localMilestones = loadLocalMilestones(user?.id);
          const mergedMilestones = { ...localMilestones };
          Object.entries(dbMilestones).forEach(([wid, dbRec]) => {
            const localRec = mergedMilestones[wid];
            if (!localRec) {
              mergedMilestones[wid] = dbRec;
            } else {
              const mergedMs = { ...(localRec.milestones || {}) };
              Object.entries(dbRec.milestones || {}).forEach(([k, dbM]) => {
                const locM = mergedMs[k];
                mergedMs[k] = {
                  ...dbM,
                  unlocked: Boolean(dbM.unlocked || locM?.unlocked),
                  notified: Boolean(dbM.notified || locM?.notified),
                  is_simulated: Boolean(dbM.is_simulated || locM?.is_simulated),
                  unlocked_at: dbM.unlocked_at || locM?.unlocked_at || null,
                };
              });
              mergedMilestones[wid] = { ...localRec, ...dbRec, milestones: mergedMs };
            }
          });
          weeklyMilestonesRef.current = mergedMilestones;
          setWeeklyMilestones(mergedMilestones);
          saveLocalMilestones(user?.id, mergedMilestones);

          if (Array.isArray(milestoneData.no_spend_days)) {
            const mergedNoSpend = [...new Set([...loadLocalNoSpendDays(user?.id), ...milestoneData.no_spend_days])];
            setNoSpendDays(mergedNoSpend);
            saveLocalNoSpendDays(user?.id, mergedNoSpend);
          }
        }
        if (virtualData?.deductions) {
          setVirtualDeductions(virtualData.deductions);
        }
        if (virtualData?.ai_state) {
          setRecurringAiState(virtualData.ai_state);
        }
        if (planData?.budget_plan) {
          setBudgetPlan(planData.budget_plan);
        }
        if (planData?.savings_jar) {
          setSavingsJar(planData.savings_jar);
        }
        if (Array.isArray(planData?.savings_goals)) {
          setSavingsGoals(planData.savings_goals);
        }
        if (aiProfileData?.ai_user_profile) {
          const savedLocal = saveAiUserProfile(user?.id, aiProfileData.ai_user_profile);
          setAiUserProfile(savedLocal);
          const dbJite = aiProfileData.ai_user_profile.learning_and_jite_analytics;
          if (dbJite && typeof dbJite === "object") {
            const localJite = loadJiteAnalytics(user?.id);
            const mergedTopics = { ...(localJite.topics || {}) };
            Object.entries(dbJite.topics || {}).forEach(([k, dbT]) => {
              const locT = mergedTopics[k] || {};
              const completed = Boolean(locT.completed || dbT?.completed);
              const completedVia = locT.completed
                ? locT.completed_via
                : dbT?.completed
                ? dbT.completed_via || "learn_tab"
                : null;
              mergedTopics[k] = {
                ...locT,
                ...dbT,
                completed,
                completed_via: completedVia,
                completed_at: locT.completed_at || dbT?.completed_at || null,
                jite_summary: locT.jite_summary || dbT?.jite_summary || null,
                triggered_count: Math.max(Number(locT.triggered_count) || 0, Number(dbT?.triggered_count) || 0),
                opened_count: Math.max(Number(locT.opened_count) || 0, Number(dbT?.opened_count) || 0),
                completed_count: Math.max(Number(locT.completed_count) || 0, Number(dbT?.completed_count) || 0),
                last_triggered_at: Math.max(Number(locT.last_triggered_at) || 0, Number(dbT?.last_triggered_at) || 0) || null,
              };
            });
            const mergedAnalytics = saveJiteAnalytics(user?.id, {
              ...localJite,
              topics: mergedTopics,
              fatigue_guardrails: {
                ...(dbJite.fatigue_guardrails || {}),
                ...(localJite.fatigue_guardrails || {}),
              },
            });
            jiteAnalyticsRef.current = mergedAnalytics;
            setJiteAnalytics(mergedAnalytics);
          }
        }

        // Kiểm tra cờ has_completed_initial_setup từ DB và localStorage
        const localSetupDone = (() => {
          try {
            return localStorage.getItem(`edufin_initial_setup_done_${user?.id || "anon"}`) === "true";
          } catch {
            return false;
          }
        })();
        const dbSetupDone = Boolean(settingsData?.settings?.has_completed_initial_setup);
        const totalBudgetVal = Number(planData?.budget_plan?.total_budget) || 0;
        if (!localSetupDone && !dbSetupDone && totalBudgetVal <= 0) {
          setShowOnboarding(true);
        }
      })
      .catch((err) => console.error("Không thể tải dữ liệu:", err.message))
      .finally(() => !cancelled && setDataLoading(false));
    return () => { cancelled = true; };
  }, [token]);

  // Đăng ký Service Worker & xử lý điều hướng khi chạm vào Web Notification (?action=add)
  useEffect(() => {
    registerServiceWorker();

    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("action") === "add") {
        openAddModal("manual");
        window.history.replaceState({}, "", window.location.pathname || "/");
        if (token) {
          remindersApi.reportInteraction(token, "interacted").catch(() => {});
        }
      }
    } catch {}

    const handleSwMessage = (event) => {
      const msg = event.data || {};
      if (msg.type === "OPEN_ADD_TX") {
        openAddModal("manual");
        if (token) {
          remindersApi.reportInteraction(token, "interacted").catch(() => {});
        }
      } else if (msg.type === "REMINDER_SENT" && msg.dateStr && msg.slot) {
        markSlotSent(msg.dateStr, msg.slot);
      }
    };

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener("message", handleSwMessage);
    }
    return () => {
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.removeEventListener("message", handleSwMessage);
      }
    };
  }, [token]);

  // Đánh giá trạng thái Recovery Mode / Ngủ đông & tự hủy khi đã có giao dịch
  useEffect(() => {
    if (dataLoading || !token || !reminderState) return;
    evaluateAndScheduleReminders({ token, transactions, reminderState });

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        evaluateAndScheduleReminders({ token, transactions, reminderState });
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [dataLoading, token, transactions, reminderState]);

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Chào bạn, mình là Tuấn — trợ lý tài chính đồng hành cùng sinh viên NCKH. Mình có thể giúp bạn phân tích chi tiêu, gợi ý tiết kiệm hoặc giải đáp các khái niệm tài chính. Bạn muốn bắt đầu từ đâu?",
    },
  ]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef(null);
  const lastAutoRecordedTxRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, chatLoading, tab]);

  // ---------- derived stats ----------
  const stats = useMemo(() => {
    const monthTx = transactions.filter((t) => monthKey(t.date) === THIS_MONTH);
    const income = monthTx.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
    const expense = monthTx.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
    const byCat = {};
    monthTx.filter((t) => t.type === "expense").forEach((t) => {
      byCat[t.cat] = (byCat[t.cat] || 0) + t.amount;
    });
    const balance = transactions.reduce((s, t) => s + (t.type === "income" ? t.amount : -t.amount), 0);
    // Phân loại giáo dục Nhu cầu (Needs) vs Mong muốn (Wants) theo chuẩn 50/30/20
    const monthExpenses = monthTx.filter((t) => t.type === "expense");
    const needsExpense = monthExpenses.filter((t) => t.nature !== "want").reduce((s, t) => s + t.amount, 0);
    const wantsExpense = monthExpenses.filter((t) => t.nature === "want").reduce((s, t) => s + t.amount, 0);
    const needsPercent = expense > 0 ? Math.round((needsExpense / expense) * 100) : 50;
    const wantsPercent = expense > 0 ? Math.round((wantsExpense / expense) * 100) : 0;

    let disciplineScore = 80;
    if (expense > 0) {
      if (wantsPercent > 45) disciplineScore -= 30;
      else if (wantsPercent > 35) disciplineScore -= 15;
      else if (wantsPercent <= 30) disciplineScore += 10;
    }
    if (balance < 0) disciplineScore -= 20;
    else if (balance > 500000) disciplineScore += 10;
    disciplineScore = Math.max(20, Math.min(100, disciplineScore));

    return {
      income, expense, byCat, balance, monthTx,
      needsExpense, wantsExpense, needsPercent, wantsPercent, disciplineScore
    };
  }, [transactions]);

  const pieData = Object.entries(stats.byCat).map(([id, val]) => ({
    name: catMeta(id).label, value: val, color: catMeta(id).color,
  }));

  const overBudgetCats = Object.entries(budgets)
    .filter(([id, limit]) => (stats.byCat[id] || 0) > limit)
    .map(([id]) => catMeta(id).label);

  // ---------- Ngân sách khả dụng thực tế (Actual_Available) theo Bảng X ----------
  const budgetOverview = useMemo(() => {
    const nowVN = getTodayVN();
    const monthPrefix = nowVN.slice(0, 7);
    const totalBudget = Math.max(0, Number(budgetPlan?.total_budget) || 0);
    const savingsAllocated = Math.max(0, Number(savingsJar?.balance) || 0);
    const virtualReserved = virtualDeductions
      .filter((d) => d.status === "reserved")
      .reduce((s, d) => s + (Number(d.expected_amount) || 0), 0);

    const cycleExpenses = transactions
      .filter((t) => {
        if (t.type !== "expense" || t.is_virtual_deduction || t.is_goal_disbursement) return false;
        const d = String(t.transaction_date || t.date || "").slice(0, 10);
        return d.startsWith(monthPrefix);
      })
      .reduce((s, t) => s + (Number(t.amount) || 0), 0);

    const availableBeforeSpend = Math.max(0, totalBudget - savingsAllocated - virtualReserved);
    const actualAvailable = Math.max(0, availableBeforeSpend - cycleExpenses);
    const isVirtualOverBudget = totalBudget > 0 && (savingsAllocated + virtualReserved) > totalBudget;

    return {
      totalBudget,
      savingsAllocated,
      virtualReserved,
      cycleExpenses,
      availableBeforeSpend,
      actualAvailable,
      isVirtualOverBudget,
    };
  }, [transactions, budgetPlan?.total_budget, virtualDeductions, savingsJar?.balance]);

  // ---------- Multi-Tier Budget Threshold Engine (75% - 90% - 100%) ----------
  const budgetThresholds = useMemo(
    () =>
      computeBudgetThresholds({
        transactions,
        budgets,
        budgetPlan,
        budgetOverview,
        catMetaFn: catMeta,
      }),
    [transactions, budgets, budgetPlan, budgetOverview]
  );

  useEffect(() => {
    if (dataLoading || !budgetAlertEnabled) return;
    const alerts = evaluateAndDeduplicateAlerts(user?.id, budgetThresholds);
    if (alerts.length > 0) {
      alerts.forEach((al) => {
        dispatchBudgetAlertNotification(al);
      });
      triggerProfileSync();
    }
  }, [dataLoading, budgetAlertEnabled, budgetThresholds, user?.id]);

  // ---------- In-App Analytics (Mục 2.6: Nhận diện & Thống kê khoản Vay mượn) ----------
  const borrowingAnalytics = useMemo(
    () => computeBorrowingAnalytics({ transactions, budgetPlan }),
    [transactions, budgetPlan]
  );

  useEffect(() => {
    if (dataLoading) return;
    saveBorrowingAnalytics(user?.id, borrowingAnalytics);
  }, [dataLoading, borrowingAnalytics, user?.id]);

  // ---------- Báo cáo tóm tắt tuần (Pop-up Sáng Thứ Hai) ----------
  const currentWeekId = useMemo(() => getMondayOfWeek(getTodayVN()), []);
  const currentWeekReport = useMemo(
    () => computeWeeklyReport(transactions, currentWeekId, catMeta, budgetOverview, noSpendDays),
    [transactions, currentWeekId, budgetOverview, noSpendDays]
  );
  const loggingStreak = useMemo(() => computeLoggingStreak(transactions), [transactions]);

  const lastCompletedWeekId = useMemo(() => getLastCompletedWeekId(), []);
  const lastCompletedWeekReport = useMemo(
    () => computeWeeklyReport(transactions, lastCompletedWeekId, catMeta, budgetOverview, noSpendDays),
    [transactions, lastCompletedWeekId, budgetOverview, noSpendDays]
  );

  // ---------- Weekly Milestones Engine (Mục 3.2: Bộ 5 huy hiệu cột mốc tuần) ----------
  const todayLoggedOrConfirmed = useMemo(() => {
    const todayVN = getTodayVN();
    if (noSpendDays.includes(todayVN)) return true;
    return transactions.some(
      (t) => normalizeTxDate(t.logged_date || t.transaction_date || t.date) === todayVN
    );
  }, [transactions, noSpendDays]);

  const milestoneSummary = useMemo(() => {
    const stats = computeMilestoneCabinetStats(weeklyMilestones, currentWeekId, lastCompletedWeekId);
    return {
      currentWeekUnlocked: stats.currentWeekUnlockedCount,
      totalEarned: stats.totalEarnedCount,
      weeklyWinStreak: stats.weeklyWinStreak,
    };
  }, [weeklyMilestones, currentWeekId, lastCompletedWeekId]);

  useEffect(() => {
    if (dataLoading) return;
    const { nextMap, newlyUnlockedForToast, changedItems } = evaluateAllWeeklyMilestones({
      transactions,
      noSpendDays,
      savingsJar,
      savingActionDates,
      budgetOverview,
      budgets,
      existingMap: weeklyMilestonesRef.current,
      resetEpoch: milestonesResetEpoch,
    });

    if (changedItems.length > 0 || Object.keys(nextMap).length !== Object.keys(weeklyMilestonesRef.current || {}).length) {
      weeklyMilestonesRef.current = nextMap;
      setWeeklyMilestones(nextMap);
      saveLocalMilestones(user?.id, nextMap);
      if (token && changedItems.length > 0) {
        weeklyMilestonesApi.sync(token, changedItems).catch(() => {});
      }
    }

    if (newlyUnlockedForToast.length > 0) {
      setMilestoneToastQueue((prev) => [
        ...prev,
        ...newlyUnlockedForToast.map((item) => ({
          id: `${item.weekId}_${item.milestone.id}_${Date.now()}`,
          title: item.milestone.toastTitle,
          message: item.milestone.toastMessage,
          iconName: item.milestone.iconName,
          duration: 4000,
        })),
      ]);
    }
  }, [
    dataLoading,
    transactions,
    noSpendDays,
    savingsJar,
    savingActionDates,
    budgetOverview,
    budgets,
    milestonesResetEpoch,
    token,
    user?.id,
  ]);

  function recordSavingActionForMilestones() {
    const todayVN = getTodayVN();
    setSavingActionDates((prev) => {
      if (prev.includes(todayVN)) return prev;
      const next = [...prev, todayVN];
      saveLocalSavingActionDates(user?.id, next);
      return next;
    });
  }

  async function handleConfirmNoSpendToday() {
    const todayVN = getTodayVN();
    if (!noSpendDays.includes(todayVN)) {
      const next = [...noSpendDays, todayVN];
      setNoSpendDays(next);
      saveLocalNoSpendDays(user?.id, next);
      if (token) {
        weeklyMilestonesApi.confirmNoSpend(token, todayVN).catch(() => {});
      }
    }
    setToast({
      message: "Đã xác nhận hôm nay không phát sinh chi tiêu — giữ vững kỷ luật ghi chép!",
      type: "success",
    });
  }

  async function handleSimulateFullWeekMilestones() {
    const targetWeekId = lastCompletedWeekId;
    const simRecord = buildSimulatedFullWeekRecord(targetWeekId);
    const nextMap = {
      ...(weeklyMilestonesRef.current || {}),
      [targetWeekId]: simRecord,
    };
    weeklyMilestonesRef.current = nextMap;
    setWeeklyMilestones(nextMap);
    saveLocalMilestones(user?.id, nextMap);

    if (token) {
      const syncItems = Object.values(simRecord.milestones).map((m) => ({
        week_id: targetWeekId,
        milestone_key: m.id,
        unlocked: true,
        unlocked_at: m.unlocked_at,
        notified: true,
        progress_value: m.progress_value,
        progress_target: m.progress_target,
        is_simulated: true,
      }));
      await weeklyMilestonesApi.sync(token, syncItems).catch(() => {});
    }

    setWeeklyFocusOpen(true);
  }

  function handleTestSevenDayToast() {
    const def = MILESTONE_BY_ID.logging_discipline;
    setMilestoneToastQueue((prev) => [
      ...prev,
      {
        id: `test_7day_${Date.now()}`,
        title: def.toastTitle,
        message: def.toastMessage,
        iconName: def.iconName,
        duration: 4000,
      },
    ]);
  }

  async function handleResetMilestones() {
    const epoch = {
      ts: Date.now(),
      date: getTodayVN(),
      sig: buildMilestoneDataSignature({
        transactions,
        noSpendDays,
        savingsJar,
        savingActionDates: [],
      }),
    };
    saveResetEpoch(user?.id, epoch);
    setMilestonesResetEpoch(epoch);
    weeklyMilestonesRef.current = {};
    setWeeklyMilestones({});
    clearAllLocalMilestoneData(user?.id);
    setSavingActionDates([]);
    saveLocalSavingActionDates(user?.id, []);
    if (token) {
      await weeklyMilestonesApi.reset(token).catch(() => {});
    }
  }

  function persistAiUserProfile(nextProfile) {
    const saved = saveAiUserProfile(user?.id, {
      ...nextProfile,
      learning_and_jite_analytics: nextProfile?.learning_and_jite_analytics || jiteAnalyticsRef.current,
    });
    setAiUserProfile(saved);
    aiUserProfileRef.current = saved;
    if (token) {
      personalizationApi.saveAiProfile(token, saved).catch(() => {});
    }
    return saved;
  }

  function persistJiteAnalytics(nextAnalytics) {
    const saved = saveJiteAnalytics(user?.id, nextAnalytics);
    jiteAnalyticsRef.current = saved;
    setJiteAnalytics(saved);
    const curProfile = aiUserProfileRef.current;
    if (curProfile) {
      const nextProfile = saveAiUserProfile(user?.id, {
        ...curProfile,
        learning_and_jite_analytics: saved,
      });
      aiUserProfileRef.current = nextProfile;
      setAiUserProfile(nextProfile);
      if (token) {
        personalizationApi.saveAiProfile(token, nextProfile).catch(() => {});
      }
    }
    return saved;
  }

  function appendJiteOpeningToChat(payload) {
    if (!payload) return;
    setMessages((prev) => {
      const alreadyExists = prev.some(
        (m) => m.isJiteScenario && m.jiteTriggerId && m.jiteTriggerId === payload.triggeredAt
      );
      if (alreadyExists) return prev;
      return [
        ...prev,
        {
          role: "assistant",
          text: payload.openingText,
          quick_replies: payload.quickReplies,
          isJiteScenario: true,
          jiteTopicId: payload.topicId,
          jiteContextSnapshot: payload.contextSnapshot,
          jiteTriggerId: payload.triggeredAt,
        },
      ];
    });
  }

  function runJiteTriggerEvaluation(eventContext = {}, stateOverrides = {}) {
    const now = Date.now();
    const curAnalytics = recomputeJiteAnalyticsSummary(jiteAnalyticsRef.current);
    const result = evaluateJiteTriggers(
      { ...eventContext, now },
      {
        transactions: stateOverrides.transactions ?? transactions,
        savingsJar: stateOverrides.savingsJar ?? savingsJar,
        savingsGoals: stateOverrides.savingsGoals ?? savingsGoals,
        virtualDeductions: stateOverrides.virtualDeductions ?? virtualDeductions,
        budgetPlan: stateOverrides.budgetPlan ?? budgetPlan,
        aiUserProfile: stateOverrides.aiUserProfile ?? aiUserProfileRef.current,
        analytics: curAnalytics,
        learningProgress: curAnalytics.topics,
      }
    );

    const nextFg = { ...curAnalytics.fatigue_guardrails };
    if (eventContext.eventType === "transaction_saved") {
      nextFg.last_tx_saved_at = now;
    }
    if (result.matchedBranch === "4B_jar_over_1m_first_time") {
      nextFg.jar_1m_milestone_triggered = true;
    }

    if (!result.triggered) {
      if (eventContext.eventType === "transaction_saved" || result.matchedBranch === "4B_jar_over_1m_first_time") {
        persistJiteAnalytics({ ...curAnalytics, fatigue_guardrails: nextFg });
      }
      return result;
    }

    const topicKey = String(result.topicId);
    const prevTopicStats = curAnalytics.topics[topicKey] || {};
    const nextTopics = {
      ...curAnalytics.topics,
      [topicKey]: {
        ...prevTopicStats,
        triggered_count: (prevTopicStats.triggered_count || 0) + 1,
        last_triggered_at: eventContext.bypassGuardrails ? prevTopicStats.last_triggered_at : now,
      },
    };

    if (!eventContext.bypassGuardrails && result.mode === "bubble") {
      nextFg.last_bubble_shown_at = now;
    }

    const updatedAnalytics = persistJiteAnalytics({
      ...curAnalytics,
      topics: nextTopics,
      fatigue_guardrails: nextFg,
    });

    const triggeredAt = now;
    const payload = { ...result, triggeredAt };

    if (result.mode === "silent_dot") {
      // Chế độ im lặng 7 ngày: chỉ hiện chấm nhỏ màu vàng hổ phách trên avatar & lưu sẵn câu mở đầu vào khung chat
      setPendingJiteDot(true);
      pendingJiteTopicRef.current = { topicId: result.topicId, triggeredAt };
      appendJiteOpeningToChat(payload);
      return payload;
    }

    // Không tự động bung khung chat; chỉ hiển thị bong bóng thoại 6 giây cạnh avatar
    if (jiteTimerRef.current) clearTimeout(jiteTimerRef.current);
    setShowTuấnPill(false);
    setJiteBubble(payload);

    jiteTimerRef.current = setTimeout(() => {
      setJiteBubble(null);
      jiteTimerRef.current = null;

      // Trạng thái chờ thụ động: gắn chấm vàng hổ phách + lưu sẵn câu mở đầu vào chat
      setPendingJiteDot(true);
      pendingJiteTopicRef.current = { topicId: result.topicId, triggeredAt };
      appendJiteOpeningToChat(payload);

      if (!eventContext.bypassGuardrails) {
        const latest = recomputeJiteAnalyticsSummary(jiteAnalyticsRef.current);
        const nextIgnored = (latest.fatigue_guardrails.consecutive_ignored_count || 0) + 1;
        const silentUntil =
          nextIgnored >= 2
            ? Date.now() + JITE_GUARDRAIL_MS.SILENT_MODE
            : latest.fatigue_guardrails.silent_until;
        persistJiteAnalytics({
          ...latest,
          fatigue_guardrails: {
            ...latest.fatigue_guardrails,
            consecutive_ignored_count: nextIgnored,
            silent_until: silentUntil,
          },
        });
      }
    }, 6000);

    return { ...payload, analytics: updatedAnalytics };
  }

  function handleTapJiteBubble() {
    if (!jiteBubble) return;
    const payload = jiteBubble;
    if (jiteTimerRef.current) {
      clearTimeout(jiteTimerRef.current);
      jiteTimerRef.current = null;
    }
    setJiteBubble(null);
    setPendingJiteDot(false);
    pendingJiteTopicRef.current = null;

    const cur = recomputeJiteAnalyticsSummary(jiteAnalyticsRef.current);
    const k = String(payload.topicId);
    persistJiteAnalytics({
      ...cur,
      topics: {
        ...cur.topics,
        [k]: {
          ...cur.topics[k],
          opened_count: (cur.topics[k]?.opened_count || 0) + 1,
        },
      },
      fatigue_guardrails: {
        ...cur.fatigue_guardrails,
        consecutive_ignored_count: 0,
        silent_until: null,
      },
    });

    appendJiteOpeningToChat(payload);
    setPreviousTab(tab);
    setTab("chat");
  }

  function handleDismissJiteBubble(e) {
    e?.stopPropagation?.();
    if (!jiteBubble) return;
    const payload = jiteBubble;
    if (jiteTimerRef.current) {
      clearTimeout(jiteTimerRef.current);
      jiteTimerRef.current = null;
    }
    setJiteBubble(null);

    // Lưu sẵn câu mở đầu vào chat & gắn chấm vàng hổ phách thụ động, đồng thời ghi nhận 1 lần bấm ×
    setPendingJiteDot(true);
    pendingJiteTopicRef.current = { topicId: payload.topicId, triggeredAt: payload.triggeredAt };
    appendJiteOpeningToChat(payload);

    const cur = recomputeJiteAnalyticsSummary(jiteAnalyticsRef.current);
    const nextIgnored = (cur.fatigue_guardrails.consecutive_ignored_count || 0) + 1;
    const silentUntil =
      nextIgnored >= 2
        ? Date.now() + JITE_GUARDRAIL_MS.SILENT_MODE
        : cur.fatigue_guardrails.silent_until;
    persistJiteAnalytics({
      ...cur,
      fatigue_guardrails: {
        ...cur.fatigue_guardrails,
        consecutive_ignored_count: nextIgnored,
        silent_until: silentUntil,
      },
    });
  }

  function handleOpenChatFromAvatar() {
    if (jiteBubble) {
      handleTapJiteBubble();
      return;
    }
    if (pendingJiteDot && pendingJiteTopicRef.current) {
      const { topicId } = pendingJiteTopicRef.current;
      setPendingJiteDot(false);
      pendingJiteTopicRef.current = null;
      const cur = recomputeJiteAnalyticsSummary(jiteAnalyticsRef.current);
      const k = String(topicId);
      persistJiteAnalytics({
        ...cur,
        topics: {
          ...cur.topics,
          [k]: {
            ...cur.topics[k],
            opened_count: (cur.topics[k]?.opened_count || 0) + 1,
          },
        },
        fatigue_guardrails: {
          ...cur.fatigue_guardrails,
          consecutive_ignored_count: 0,
          silent_until: null,
        },
      });
    }
    setPreviousTab(tab);
    setTab("chat");
  }

  function handleCompleteLearningTopic(topicId) {
    const nextAnalytics = markTopicCompletedInAnalytics(jiteAnalyticsRef.current, topicId, {
      via: "learn_tab",
    });
    const saved = persistJiteAnalytics(nextAnalytics);
    setToast({
      message: `Đã hoàn thành Chủ đề ${topicId} (${saved.completed_count}/7 chủ đề - ${saved.completion_percent}%).`,
      type: "success",
    });
  }

  function handleResetJiteAnalytics() {
    if (jiteTimerRef.current) {
      clearTimeout(jiteTimerRef.current);
      jiteTimerRef.current = null;
    }
    setJiteBubble(null);
    setPendingJiteDot(false);
    pendingJiteTopicRef.current = null;
    persistJiteAnalytics(createDefaultJiteAnalytics());
  }

  useEffect(() => {
    return () => {
      if (jiteTimerRef.current) clearTimeout(jiteTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (dataLoading || showOnboarding || tab === "chat" || jiteBgCheckedRef.current) return;
    jiteBgCheckedRef.current = true;
    runJiteTriggerEvaluation({ eventType: "background_check" });
  }, [dataLoading, showOnboarding, tab]);

  function triggerProfileSync(overrides = {}) {
    const baseProfile = overrides.baseProfile || aiUserProfileRef.current;
    const synced = syncDerivedSignals(baseProfile, {
      reminderSettings: overrides.reminderSettings ?? reminderState?.settings,
      loggingStreak: overrides.loggingStreak ?? loggingStreak,
      weeklyReport: overrides.weeklyReport ?? (currentWeekReport?.hasTransactions ? currentWeekReport : lastCompletedWeekReport),
      virtualDeductions: overrides.virtualDeductions ?? virtualDeductions,
      budgetThresholds: overrides.budgetThresholds ?? budgetThresholds,
      budgetPlan: overrides.budgetPlan ?? budgetPlan,
      savingsJar: overrides.savingsJar ?? savingsJar,
    });
    return persistAiUserProfile(synced);
  }

  // Event-driven sync khi mở tab Chat mà dữ liệu cũ hơn 6 giờ
  useEffect(() => {
    if (dataLoading) return;
    if (tab === "chat" && isProfileStale(aiUserProfileRef.current)) {
      triggerProfileSync();
    }
  }, [tab, dataLoading]);

  // Event-driven sync khi Khấu trừ ảo (virtual_deductions) thay đổi
  const vdInitRef = useRef(true);
  useEffect(() => {
    if (dataLoading) return;
    if (vdInitRef.current) {
      vdInitRef.current = false;
      return;
    }
    triggerProfileSync({ virtualDeductions });
  }, [virtualDeductions, dataLoading]);

  function handleHomeSecretTap() {
    if (tab !== "home") return;
    const ref = homeTapRef.current;
    ref.count += 1;
    if (ref.timer) clearTimeout(ref.timer);
    if (ref.count >= 10) {
      ref.count = 0;
      setShowSandbox(true);
      return;
    }
    ref.timer = setTimeout(() => {
      ref.count = 0;
    }, 2500);
  }

  async function handleSimulateBackfillYesterday() {
    const yesterdayYMD = addDaysYMD(getTodayVN(), -1);
    const { transaction } = await transactionsApi.create(token, {
      type: "expense",
      category: "food",
      amount: 45000,
      nature: "need",
      note: "[Sandbox] Ghi bù ăn sáng hôm qua",
      date: yesterdayYMD,
      transaction_date: yesterdayYMD,
    });
    const todayLog = getTodayVN();
    setTransactions((prev) => [
      {
        ...transaction,
        cat: transaction.category,
        nature: transaction.nature || "need",
        amount: Number(transaction.amount),
        transaction_date: transaction.transaction_date || transaction.date,
        logged_date: transaction.logged_date || todayLog,
      },
      ...prev,
    ]);
  }

  async function handleSimulateBorrowing(targetNature = "need") {
    const todayYMD = getTodayVN();
    const isWant = targetNature === "want";
    const { transaction } = await transactionsApi.create(token, {
      type: "expense",
      category: isWant ? "entertainment" : "food",
      amount: isWant ? 45000 : 50000,
      nature: isWant ? "want" : "need",
      is_borrowing: true,
      borrowing_purpose: isWant ? "Ăn vặt / Trà sữa" : "Ăn uống hàng ngày",
      is_repaid: false,
      note: isWant ? "[Sandbox] Vay mua trà sữa (Mong muốn)" : "[Sandbox] Vay ăn uống (Thiết yếu)",
      date: todayYMD,
      transaction_date: todayYMD,
    });
    setTransactions((prev) => [
      {
        ...transaction,
        cat: transaction.category,
        nature: transaction.nature || (isWant ? "want" : "need"),
        is_borrowing: true,
        borrowing_purpose: transaction.borrowing_purpose || (isWant ? "Ăn vặt / Trà sữa" : "Ăn uống hàng ngày"),
        is_repaid: Boolean(transaction.is_repaid),
        amount: Number(transaction.amount),
        transaction_date: transaction.transaction_date || transaction.date,
        logged_date: transaction.logged_date || todayYMD,
      },
      ...prev,
    ]);
  }

  useEffect(() => {
    if (dataLoading || showOnboarding) return;
    if (!isMondayInVN()) return;
    if (!lastCompletedWeekReport?.hasTransactions) return;

    const ackedLocal = getLocalAck(user?.id, lastCompletedWeekId);
    const ackedDb = Boolean(weeklyReportRecords?.[lastCompletedWeekId]?.acknowledged);
    if (!ackedLocal && !ackedDb) {
      setWeeklyFocusOpen(true);
    }
  }, [dataLoading, showOnboarding, lastCompletedWeekId, lastCompletedWeekReport, weeklyReportRecords, user?.id]);

  async function handleAcknowledgeWeeklyReport(weekId) {
    setLocalAck(user?.id, weekId);
    setWeeklyReportRecords((prev) => ({
      ...prev,
      [weekId]: { ...(prev[weekId] || {}), acknowledged: true },
    }));
    setWeeklyFocusOpen(false);
    triggerProfileSync();
    try {
      await weeklyReportsApi.acknowledge(token, weekId);
    } catch {
      // Đã lưu localStorage nên không bật lại pop-up
    }
  }

  // ---------- actions ----------
  async function updateSettings(newSettings, reminderPayload = null) {
    try {
      const res = await settingsApi.update(token, newSettings);
      setUserSettings(res.settings);
      if (reminderPayload) {
        const remRes = await remindersApi.updateSettings(token, reminderPayload);
        setReminderState(remRes);
      }
      setShowSettings(false);
      setToast({ message: "Đã lưu cài đặt!", type: "success" });
    } catch (err) {
      setToast({ message: "Không thể lưu cài đặt: " + err.message, type: "error" });
    }
  }

  function markInitialSetupCompleted(paydayDay = 1) {
    try {
      localStorage.setItem(`edufin_initial_setup_done_${user?.id || "anon"}`, "true");
    } catch {}
    setUserSettings((prev) => ({ ...prev, payday_day: paydayDay, has_completed_initial_setup: true }));
    settingsApi.update(token, {
      payday_day: paydayDay,
      emergency_reserve: 0,
      has_completed_initial_setup: true,
    }).catch(() => {});
  }

  function handleOnboardingSkip() {
    setShowOnboarding(false);
    markInitialSetupCompleted(userSettings?.payday_day || 1);
  }

  async function handleOnboardingComplete({
    totalBudget,
    payday_day,
    method = "method3_need_want_save",
    enableHabitReminder = true,
    openVirtualSurvey = false,
  }) {
    setShowOnboarding(false);
    markInitialSetupCompleted(payday_day);
    try {
      const planRes = await budgetPlanApi.savePlan(token, {
        method,
        total_budget: totalBudget,
        allocations: getDefaultAllocations(method),
        priority_items: budgetPlan?.priority_items || [],
      });
      if (planRes?.budget_plan) {
        setBudgetPlan(planRes.budget_plan);
      }

      if (transactions.length === 0 && totalBudget > 0) {
        const { transaction } = await transactionsApi.create(token, {
          type: "income",
          category: "allowance",
          amount: totalBudget,
          note: "Ngân sách ban đầu tháng này",
          date: todayStr(),
          transaction_date: todayStr(),
        });
        setTransactions([{
          ...transaction,
          cat: transaction.category,
          amount: Number(transaction.amount),
          transaction_date: transaction.transaction_date || transaction.date,
          logged_date: transaction.logged_date || getTodayVN(),
        }]);
      }

      if (enableHabitReminder) {
        const perm = await requestNotificationPermission();
        if (perm === "granted") {
          const remRes = await remindersApi.updateSettings(token, { enabled: true }).catch(() => null);
          if (remRes) setReminderState(remRes);
        }
      }

      triggerProfileSync({
        budgetPlan: planRes?.budget_plan || { ...budgetPlan, method, total_budget: totalBudget },
      });

      if (openVirtualSurvey) {
        setPreviousTab(tab);
        setTab("budget");
        setAutoOpenVirtualSurvey(true);
      }

      setToast({ message: "Thiết lập thành công! Hạn mức ngày đã sẵn sàng.", type: "success" });
    } catch (err) {
      setToast({ message: "Lỗi lưu thiết lập: " + err.message, type: "error" });
    }
  }

  async function addTransaction() {
    const amt = parseThousands(form.amount);
    if (!amt || amt <= 0) return;
    if (!form.cat) {
      setToast({ message: "Vui lòng chọn danh mục cho giao dịch!", type: "error" });
      return;
    }
    const isBorrowing = form.type === "expense" && (Boolean(form.is_borrowing) || form.cat === "borrowing");
    const txNature = form.nature || (["entertainment", "shopping"].includes(form.cat) ? "want" : "need");
    const payload = {
      type: form.type,
      category: form.cat,
      amount: amt,
      nature: txNature,
      is_borrowing: isBorrowing,
      borrowing_purpose: isBorrowing ? (form.borrowing_purpose || "") : "",
      is_repaid: false,
      note: form.note || "(không ghi chú)",
      date: form.date,
      transaction_date: form.date,
    };
    try {
      const { transaction } = await transactionsApi.create(token, payload);
      const todayLog = getTodayVN();
      const newTx = {
        ...transaction,
        cat: transaction.category,
        nature: transaction.nature || txNature,
        is_borrowing: Boolean(transaction.is_borrowing ?? isBorrowing),
        borrowing_purpose: transaction.borrowing_purpose ?? payload.borrowing_purpose,
        is_repaid: Boolean(transaction.is_repaid),
        amount: Number(transaction.amount),
        transaction_date: transaction.transaction_date || transaction.date,
        logged_date: transaction.logged_date || todayLog,
      };
      const nextTransactions = [newTx, ...transactions];
      setTransactions(nextTransactions);
      setForm({ type: "expense", cat: "", nature: "need", is_borrowing: false, borrowing_purpose: "", amount: "", note: "", date: todayStr() });
      setShowAdd(false);
      // Auto-Stop: Lập tức hủy toàn bộ mốc nhắc nhở còn lại trong ngày khi đã ghi giao dịch
      cancelAllReminders();
      setReminderState((prev) => prev ? {
        ...prev,
        settings: { ...prev.settings, consecutive_ignored_days: 0 },
      } : prev);
      if (form.type === "income") {
        setSavingsPromptTx({
          id: transaction.id,
          amount: amt,
          note: payload.note,
          category: payload.category,
        });
        setToast({ message: `Đã lưu khoản thu: ${fmtVND(amt)}!`, type: "success" });
        runJiteTriggerEvaluation(
          { eventType: "transaction_saved", transaction: newTx },
          { transactions: nextTransactions }
        );
      } else {
        // Ghi nhận friction_override_count nếu người dùng vẫn lưu khoản Mong muốn dù đang gặp cảnh báo 90%
        if (txNature === "want") {
          const overallPct = budgetThresholds?.overall?.usagePercent || 0;
          const catScope = (budgetThresholds?.categories || []).find((c) => c.catId === form.cat);
          const catPct = catScope?.usagePercent || 0;
          if (overallPct >= 90 || catPct >= 90) {
            const cur = aiUserProfileRef.current;
            triggerProfileSync({
              baseProfile: {
                ...cur,
                derived_signals: {
                  ...cur.derived_signals,
                  friction_override_count: (cur.derived_signals?.friction_override_count || 0) + 1,
                },
              },
            });
          }
        }
        setToast({ message: `Đã lưu giao dịch: ${fmtVND(amt)}!`, type: "success" });
        runJiteTriggerEvaluation(
          { eventType: "transaction_saved", transaction: newTx },
          { transactions: nextTransactions }
        );
      }
    } catch (err) {
      setToast({ message: err.message, type: "error" });
    }
  }

  async function handleSaveBudgetPlan(planPayload) {
    try {
      const res = await budgetPlanApi.savePlan(token, planPayload);
      if (res?.budget_plan) {
        setBudgetPlan(res.budget_plan);
        triggerProfileSync({ budgetPlan: res.budget_plan });
      }
      setToast({ message: "Đã lưu kế hoạch ngân sách!", type: "success" });
    } catch (err) {
      setToast({ message: "Lỗi lưu kế hoạch: " + err.message, type: "error" });
    }
  }

  async function handleDepositSavings(amount, source, options = {}) {
    try {
      const prevBal = Number(savingsJar?.balance) || 0;
      const res = await budgetPlanApi.depositSavings(token, {
        amount,
        source,
        goal_id: options?.goalId || undefined,
        auto_allocate_priority_1: Boolean(options?.autoAllocatePriority1),
      });
      if (res?.savings_jar) {
        setSavingsJar(res.savings_jar);
        triggerProfileSync({ savingsJar: res.savings_jar });
      }
      if (Array.isArray(res?.savings_goals)) {
        setSavingsGoals(res.savings_goals);
      }
      recordSavingActionForMilestones();
      const allocMsg = res?.allocated_goal
        ? ` (đã chia ${fmtVND(res.allocated_goal.amount)} vào Quỹ "${res.allocated_goal.name}")`
        : "";
      setToast({ message: `Đã trích ${fmtVND(amount)} vào Hũ tiết kiệm${allocMsg}!`, type: "success" });
      const nextJar = res?.savings_jar || savingsJar;
      const nextGoals = Array.isArray(res?.savings_goals) ? res.savings_goals : savingsGoals;
      runJiteTriggerEvaluation(
        {
          eventType: "savings_deposit",
          depositAmount: amount,
          previousJarBalance: prevBal,
          newJarBalance: Number(nextJar?.balance) || 0,
        },
        { savingsJar: nextJar, savingsGoals: nextGoals }
      );
    } catch (err) {
      setToast({ message: err.message, type: "error" });
      throw err;
    }
  }

  async function handleWithdrawSavings(amount, source) {
    try {
      const res = await budgetPlanApi.withdrawSavings(token, { amount, source });
      if (res?.savings_jar) {
        setSavingsJar(res.savings_jar);
        triggerProfileSync({ savingsJar: res.savings_jar });
      }
      if (Array.isArray(res?.savings_goals)) {
        setSavingsGoals(res.savings_goals);
      }
      setToast({ message: `Đã rút ${fmtVND(amount)} từ Dự phòng tự do.`, type: "info" });
    } catch (err) {
      setToast({ message: err.message, type: "error" });
      throw err;
    }
  }

  async function handleCreateGoal(payload) {
    try {
      const res = await budgetPlanApi.createGoal(token, payload);
      if (res?.savings_jar) setSavingsJar(res.savings_jar);
      if (Array.isArray(res?.savings_goals)) setSavingsGoals(res.savings_goals);
      setToast({ message: `Đã tạo quỹ "${payload.name}"!`, type: "success" });
      const nextGoals = Array.isArray(res?.savings_goals) ? res.savings_goals : savingsGoals;
      const createdGoal = res?.goal || nextGoals[nextGoals.length - 1] || payload;
      runJiteTriggerEvaluation(
        { eventType: "goal_created", goal: createdGoal },
        { savingsJar: res?.savings_jar || savingsJar, savingsGoals: nextGoals }
      );
    } catch (err) {
      setToast({ message: err.message, type: "error" });
      throw err;
    }
  }

  async function handleAllocateGoal(goalId, amount) {
    try {
      const res = await budgetPlanApi.allocateGoal(token, goalId, amount);
      if (res?.savings_jar) setSavingsJar(res.savings_jar);
      if (Array.isArray(res?.savings_goals)) setSavingsGoals(res.savings_goals);
      recordSavingActionForMilestones();
      setToast({ message: `Đã nạp ${fmtVND(amount)} vào Quỹ mục tiêu!`, type: "success" });
      const nextJar = res?.savings_jar || savingsJar;
      const nextGoals = Array.isArray(res?.savings_goals) ? res.savings_goals : savingsGoals;
      const targetGoal = nextGoals.find((g) => g.id === goalId) || null;
      runJiteTriggerEvaluation(
        { eventType: "goal_allocated", goal: targetGoal, allocatedAmount: amount },
        { savingsJar: nextJar, savingsGoals: nextGoals }
      );
    } catch (err) {
      setToast({ message: err.message, type: "error" });
      throw err;
    }
  }

  async function handleTransferGoal(payload) {
    try {
      const res = await budgetPlanApi.transferGoal(token, payload);
      if (res?.savings_jar) setSavingsJar(res.savings_jar);
      if (Array.isArray(res?.savings_goals)) setSavingsGoals(res.savings_goals);
      setToast({ message: `Đã chuyển ${fmtVND(payload.amount)} giữa các quỹ!`, type: "success" });
    } catch (err) {
      setToast({ message: err.message, type: "error" });
      throw err;
    }
  }

  async function handleDisburseGoal(goalId) {
    try {
      const res = await budgetPlanApi.disburseGoal(token, goalId);
      if (res?.savings_jar) setSavingsJar(res.savings_jar);
      if (Array.isArray(res?.savings_goals)) setSavingsGoals(res.savings_goals);
      if (res?.transaction) {
        const tx = res.transaction;
        setTransactions((prev) => [
          {
            ...tx,
            cat: tx.category,
            amount: Number(tx.amount),
            is_virtual_deduction: false,
            is_goal_disbursement: true,
          },
          ...prev,
        ]);
      }
      setToast({
        message: "Đã giải ngân Quỹ mục tiêu! Đã ghi Sổ giao dịch (không trừ Hạn mức ngày).",
        type: "success",
      });
    } catch (err) {
      setToast({ message: err.message, type: "error" });
      throw err;
    }
  }

  async function handleDeleteGoal(goal) {
    try {
      const res = await budgetPlanApi.deleteGoal(token, goal.id);
      if (res?.savings_jar) setSavingsJar(res.savings_jar);
      if (Array.isArray(res?.savings_goals)) setSavingsGoals(res.savings_goals);
      setToast({ message: `Đã xóa quỹ "${goal.name}".`, type: "info" });
    } catch (err) {
      setToast({ message: err.message, type: "error" });
    }
  }

  async function editTransaction(updatedTx) {
    try {
      const res = await transactionsApi.update(token, updatedTx.id, {
        type: updatedTx.type,
        category: updatedTx.category || updatedTx.cat,
        amount: updatedTx.amount,
        nature: updatedTx.nature || "need",
        is_borrowing: updatedTx.is_borrowing,
        borrowing_purpose: updatedTx.borrowing_purpose,
        is_repaid: updatedTx.is_repaid,
        note: updatedTx.note,
        date: updatedTx.date,
      });
      const saved = res.transaction;
      setTransactions((prev) =>
        prev.map((t) => (t.id === saved.id ? {
          ...saved,
          cat: saved.category,
          nature: saved.nature || updatedTx.nature || "need",
          is_borrowing: Boolean(saved.is_borrowing),
          borrowing_purpose: saved.borrowing_purpose || "",
          is_repaid: Boolean(saved.is_repaid),
          amount: Number(saved.amount),
        } : t))
      );
      setToast({ message: "Đã cập nhật giao dịch thành công!", type: "success" });
    } catch (err) {
      setToast({ message: "Lỗi cập nhật: " + err.message, type: "error" });
      throw err;
    }
  }

  async function markTransactionRepaid(tx) {
    try {
      const res = await transactionsApi.update(token, tx.id, { is_repaid: true });
      const saved = res.transaction;
      setTransactions((prev) =>
        prev.map((t) => (t.id === saved.id ? { ...t, ...saved, cat: saved.category, is_repaid: true, amount: Number(saved.amount) } : t))
      );
      setToast({ message: "Đã đánh dấu đã trả nợ! (Lịch sử vay mượn vẫn được giữ nguyên)", type: "success" });
    } catch (err) {
      setToast({ message: "Lỗi cập nhật trạng thái trả nợ: " + err.message, type: "error" });
    }
  }

  // Lưu nhiều giao dịch cùng lúc (từ kết quả AI)
  async function addMultipleTransactions(txList) {
    const results = [];
    for (const tx of txList) {
      try {
        const isBorrowing = Boolean(tx.is_borrowing) || tx.category === "borrowing";
        const payload = {
          type: tx.type,
          category: tx.category,
          amount: tx.amount,
          nature: tx.nature || (["entertainment", "shopping"].includes(tx.category) ? "want" : "need"),
          is_borrowing: isBorrowing,
          borrowing_purpose: isBorrowing ? (tx.borrowing_purpose || "") : "",
          is_repaid: Boolean(tx.is_repaid),
          note: tx.note || "(không ghi chú)",
          date: tx.date,
        };
        const { transaction } = await transactionsApi.create(token, payload);
        results.push({
          ...transaction,
          cat: transaction.category,
          is_borrowing: Boolean(transaction.is_borrowing ?? isBorrowing),
          borrowing_purpose: transaction.borrowing_purpose ?? payload.borrowing_purpose,
          is_repaid: Boolean(transaction.is_repaid),
          amount: Number(transaction.amount),
        });
      } catch (err) {
        console.error("Lỗi lưu giao dịch:", err.message);
      }
    }
    if (results.length > 0) {
      const nextTxs = [...results.slice().reverse(), ...transactions];
      setTransactions(nextTxs);
      setShowAdd(false);
      cancelAllReminders();
      setReminderState((prev) => prev ? {
        ...prev,
        settings: { ...prev.settings, consecutive_ignored_days: 0 },
      } : prev);
      runJiteTriggerEvaluation(
        { eventType: "transaction_saved", transaction: results[results.length - 1] },
        { transactions: nextTxs }
      );
      setToast({
        message: `Đã ghi nhận ${results.length} giao dịch!`,
        type: "success",
        undoLabel: "Hoàn tác",
        duration: 6000,
        onUndo: async () => {
          for (const item of results) {
            try {
              await transactionsApi.remove(token, item.id);
            } catch (e) {}
          }
          setTransactions((prev) => prev.filter((t) => !results.some((r) => r.id === t.id)));
          setToast({ message: "Đã hoàn tác các giao dịch vừa tạo.", type: "info" });
        },
      });
    }
  }

  async function deleteTx(id) {
    const txToDelete = transactions.find((t) => t.id === id);
    if (!txToDelete) return;
    try {
      await transactionsApi.remove(token, id);
      setTransactions((prev) => prev.filter((t) => t.id !== id));
      setToast({
        message: `Đã xóa "${txToDelete.note || catMeta(txToDelete.cat).label}" (${fmtVND(txToDelete.amount)})`,
        type: "info",
        undoLabel: "Hoàn tác",
        duration: 6000,
        onUndo: async () => {
          try {
            const { transaction } = await transactionsApi.create(token, {
              type: txToDelete.type,
              category: txToDelete.cat || txToDelete.category,
              amount: txToDelete.amount,
              note: txToDelete.note,
              date: txToDelete.date,
            });
            setTransactions((prev) => [{ ...transaction, cat: transaction.category, amount: Number(transaction.amount) }, ...prev]);
            setToast({ message: "Đã khôi phục giao dịch!", type: "success" });
          } catch (e) {
            setToast({ message: "Không thể khôi phục: " + e.message, type: "error" });
          }
        },
      });
    } catch (err) {
      setToast({ message: "Không thể xoá giao dịch: " + err.message, type: "error" });
    }
  }

  async function updateBudget(category, limit) {
    try {
      await budgetsApi.update(token, category, limit);
      setBudgets((prev) => ({ ...prev, [category]: limit }));
      setToast({ message: "Đã cập nhật ngân sách danh mục!", type: "success" });
    } catch (err) {
      setToast({ message: err.message, type: "error" });
    }
  }

  async function sendChat(textOverride) {
    const text = (textOverride ?? chatInput).trim();
    if (!text || chatLoading) return;
    setChatInput("");
    setChatLoading(true);

    // 1. Tự động nhận diện thu/chi hoặc đính chính/sửa đổi/hủy bỏ từ câu nói hoặc tin nhắn chat
    let autoRecorded = [];
    let updatedAction = null;
    try {
      const lastTx = lastAutoRecordedTxRef.current || (transactions && transactions.length > 0 ? transactions[0] : null);
      const parseResult = await multimodalApi.parseText(token, text, lastTx);

      if (parseResult.action === "update" && parseResult.targetTransaction) {
        const target = parseResult.targetTransaction;
        try {
          const payload = {
            type: target.type || "expense",
            category: target.category || "food",
            amount: target.amount,
            note: target.note,
          };
          const { transaction } = await transactionsApi.update(token, target.id, payload);
          const updatedTx = { ...transaction, cat: transaction.category, amount: Number(transaction.amount) };

          setTransactions((prev) => prev.map((t) => (t.id === target.id ? updatedTx : t)));
          lastAutoRecordedTxRef.current = updatedTx;

          updatedAction = {
            type: "update",
            tx: updatedTx,
            oldAmount: target.oldAmount,
            newAmount: target.amount,
            note: target.note,
          };

          setToast({
            message: `⚡ Đã cập nhật khoản "${target.note}" thành ${fmtVND(target.amount)} (thay vì ${fmtVND(target.oldAmount)})!`,
            type: "success",
            duration: 5000,
          });
        } catch (updateErr) {
          console.error("Lỗi cập nhật giao dịch:", updateErr);
        }
      } else if (parseResult.action === "delete" && parseResult.targetTransaction) {
        const target = parseResult.targetTransaction;
        try {
          await transactionsApi.remove(token, target.id);
          setTransactions((prev) => prev.filter((t) => t.id !== target.id));
          lastAutoRecordedTxRef.current = null;

          updatedAction = {
            type: "delete",
            tx: target,
            amount: target.amount,
            note: target.note,
          };

          setToast({
            message: `🗑️ Đã xóa khoản "${target.note}" (${fmtVND(target.amount)}) khỏi Sổ giao dịch.`,
            type: "info",
            duration: 5000,
          });
        } catch (delErr) {
          console.error("Lỗi xóa giao dịch:", delErr);
        }
      } else if (parseResult && Array.isArray(parseResult.transactions) && parseResult.transactions.length > 0) {
        for (const item of parseResult.transactions) {
          try {
            const isBorrowing = Boolean(item.is_borrowing) || item.category === "borrowing";
            const payload = {
              type: item.type,
              category: item.category,
              amount: item.amount,
              nature: item.nature || (["entertainment", "shopping"].includes(item.category) ? "want" : "need"),
              is_borrowing: isBorrowing,
              borrowing_purpose: isBorrowing ? (item.borrowing_purpose || "") : "",
              note: item.note || "(từ tin nhắn chat)",
              date: item.date || todayStr(),
            };
            const { transaction } = await transactionsApi.create(token, payload);
            const recorded = {
              ...transaction,
              cat: transaction.category,
              is_borrowing: Boolean(transaction.is_borrowing ?? isBorrowing),
              borrowing_purpose: transaction.borrowing_purpose ?? payload.borrowing_purpose,
              is_repaid: Boolean(transaction.is_repaid),
              amount: Number(transaction.amount),
            };
            autoRecorded.push(recorded);
            lastAutoRecordedTxRef.current = recorded;
          } catch (createErr) {
            console.error("Lỗi lưu giao dịch tự động:", createErr);
            const localFallback = {
              id: Date.now() + Math.floor(Math.random() * 1000),
              type: item.type,
              category: item.category,
              cat: item.category,
              amount: Number(item.amount),
              note: item.note || "(từ tin nhắn chat)",
              date: item.date || todayStr(),
            };
            autoRecorded.push(localFallback);
            lastAutoRecordedTxRef.current = localFallback;
          }
        }

        if (autoRecorded.length > 0) {
          setTransactions((prev) => [...autoRecorded.slice().reverse(), ...prev]);
          setToast({
            message: `⚡ Đã tự động cập nhật ${autoRecorded.length} khoản thu/chi vào Sổ giao dịch!`,
            type: "success",
            duration: 6000,
            undoLabel: "Hoàn tác",
            onUndo: async () => {
              for (const item of autoRecorded) {
                try {
                  await transactionsApi.remove(token, item.id);
                } catch (e) {}
              }
              setTransactions((prev) => prev.filter((t) => !autoRecorded.some((r) => r.id === t.id)));
              setToast({ message: "Đã hoàn tác các khoản vừa ghi nhận.", type: "info" });
            },
          });
        }
      }
    } catch (parseErr) {
      console.warn("Không nhận diện được giao dịch từ chat:", parseErr.message);
    }

    const userMsg = {
      role: "user",
      text,
      recordedTransactions: autoRecorded.length > 0 ? autoRecorded : undefined,
      updatedAction: updatedAction || undefined,
    };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);

    // Backend tự tổng hợp toàn bộ hồ sơ cá nhân, năng lực tài chính, thói quen chi tiêu và trí nhớ dài hạn theo userId.
    // Client chỉ gửi kèm thông báo hành động giao dịch vừa phát sinh (nếu có).
    let actionContext = "";
    if (updatedAction && updatedAction.type === "update") {
      actionContext = `THÔNG BÁO TỰ ĐỘNG TỪ HỆ THỐNG: Người dùng vừa đính chính/sửa lại thông tin. Hệ thống đã CẬP NHẬT giao dịch "${updatedAction.note}" từ ${fmtVND(updatedAction.oldAmount)} thành ${fmtVND(updatedAction.newAmount)} (Hệ thống CHỈ tính đúng ${fmtVND(updatedAction.newAmount)}, tuyệt đối KHÔNG cộng dồn thành ${fmtVND(updatedAction.oldAmount + updatedAction.newAmount)}). Trong câu trả lời, hãy xác nhận rõ ràng, thân thiện với bạn ấy rằng bạn đã cập nhật lại đúng ${fmtVND(updatedAction.newAmount)} vào sổ rồi (nhấn mạnh là tổng chỉ tính đúng ${fmtVND(updatedAction.newAmount)} chứ không bị trừ ${fmtVND(updatedAction.oldAmount + updatedAction.newAmount)}), sau đó tiếp tục phản hồi hoặc gợi mở phù hợp.`;
    } else if (updatedAction && updatedAction.type === "delete") {
      actionContext = `THÔNG BÁO TỰ ĐỘNG TỪ HỆ THỐNG: Người dùng vừa yêu cầu hủy/xóa khoản "${updatedAction.note}" (${fmtVND(updatedAction.amount)}). Hệ thống đã XÓA hoàn toàn khoản này khỏi Sổ giao dịch và hoàn lại số dư. Hãy xác nhận bạn đã hủy khoản này giúp bạn ấy.`;
    } else if (autoRecorded.length > 0) {
      const summaryList = autoRecorded.map(t => `${t.note}: ${fmtVND(t.amount)} (${t.type === "income" ? "Khoản thu" : "Khoản chi"})`).join(", ");
      actionContext = `THÔNG BÁO TỰ ĐỘNG TỪ HỆ THỐNG: Hệ thống vừa tự động ghi nhận ${autoRecorded.length} giao dịch sau vào Sổ giao dịch & Ngân sách của người dùng: [${summaryList}]. Trong câu trả lời, hãy xác nhận bạn đã ghi chép lại các khoản này vào sổ chi tiêu, đối chiếu nhanh với ngân sách khả dụng/thói quen của bạn ấy, rồi đưa ra lời khuyên hoặc câu hỏi phù hợp.`;
    }

    let hasAddedBotMsg = false;

    try {
      let finalReplyText = "";
      // Dùng streaming để chữ hiển thị tức thì sau ~0.5s theo thời gian thực
      await chatApi.sendStream(
        token,
        { messages: nextMessages, actionContext },
        (chunk, fullText) => {
          finalReplyText = fullText;
          if (!hasAddedBotMsg) {
            hasAddedBotMsg = true;
            setMessages((prev) => [...prev, { role: "assistant", text: fullText }]);
          } else {
            setMessages((prev) => {
              const updated = [...prev];
              updated[updated.length - 1] = { role: "assistant", text: fullText };
              return updated;
            });
          }
        }
      );
      const microPrompt = evaluateMicroProfilingPrompt(aiUserProfileRef.current, {
        lastUserText: text,
        transactions,
      });
      if (microPrompt && hasAddedBotMsg) {
        setMessages((prev) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          updated[updated.length - 1] = {
            ...last,
            text: `${finalReplyText}\n\n${microPrompt.questionText}`,
            quick_replies: microPrompt.quickReplies,
          };
          return updated;
        });
      }
    } catch (streamErr) {
      console.warn("Lỗi stream, chuyển sang gọi API thường:", streamErr.message);
      // Fallback gọi API thường nếu stream gặp trục trặc
      if (!hasAddedBotMsg) {
        try {
          const data = await chatApi.send(token, { messages: nextMessages, actionContext });
          const reply = data.reply || "Xin lỗi, mình chưa nhận được phản hồi rõ ràng. Bạn thử hỏi lại nhé.";
          const microPrompt = evaluateMicroProfilingPrompt(aiUserProfileRef.current, {
            lastUserText: text,
            transactions,
          });
          setMessages((prev) => [
            ...prev,
            microPrompt
              ? {
                  role: "assistant",
                  text: `${reply}\n\n${microPrompt.questionText}`,
                  quick_replies: microPrompt.quickReplies,
                }
              : { role: "assistant", text: reply },
          ]);
        } catch (fallbackErr) {
          setMessages((prev) => [
            ...prev,
            { role: "assistant", text: fallbackErr.message || "Có lỗi kết nối, bạn thử gửi lại tin nhắn nhé." },
          ]);
        }
      }
    } finally {
      setChatLoading(false);
    }
  }

  function handleSelectQuickReply(msgIndex, replyOption) {
    if (!replyOption) return;

    // ── Chiều 1: Đồng bộ hoàn thành từ Quick-Reply Chip tình huống JITE -> Trang Học tập
    if (replyOption.isJiteReply) {
      const targetMsg = messages[msgIndex];
      setMessages((prev) => {
        const next = prev.map((m, idx) =>
          idx === msgIndex ? { ...m, quick_replies: undefined } : m
        );
        return [
          ...next,
          { role: "user", text: replyOption.label },
          { role: "assistant", text: replyOption.followUpText },
        ];
      });

      const nextAnalytics = markTopicCompletedInAnalytics(
        jiteAnalyticsRef.current,
        replyOption.topicId,
        {
          via: "jite_assistant",
          jiteSummary: replyOption.lessonSummary,
          contextLabel: replyOption.contextLabel || targetMsg?.jiteContextSnapshot,
        }
      );
      persistJiteAnalytics(nextAnalytics);
      return;
    }

    const { updatedProfile, confirmationText } = applyQuickReplySelection(
      aiUserProfileRef.current,
      replyOption
    );
    persistAiUserProfile(updatedProfile);

    // Ẩn các nút chọn nhanh của tin nhắn đó & thêm phản hồi xác nhận ngắn 1 câu từ Tuấn
    setMessages((prev) => {
      const next = prev.map((m, idx) =>
        idx === msgIndex ? { ...m, quick_replies: undefined } : m
      );
      return [
        ...next,
        ...(replyOption.skip ? [] : [{ role: "user", text: replyOption.label }]),
        { role: "assistant", text: confirmationText },
      ];
    });

    if (!replyOption.skip && token) {
      personalizationApi
        .extractBehaviorMemories(token, { summaryText: replyOption.label, force: true })
        .then((res) => {
          if (res?.ai_user_profile) {
            const saved = saveAiUserProfile(user?.id, res.ai_user_profile);
            setAiUserProfile(saved);
          }
        })
        .catch(() => {});
    }
  }

  // NAV gồm 4 tab học phần + FAB nổi ở giữa
  const NAV_LEFT = [
    { id: "home", label: "Trang chủ", Icon: Wallet },
    { id: "transactions", label: "Sổ giao dịch", Icon: Receipt },
  ];
  const NAV_RIGHT = [
    { id: "learn", label: "Học tập", Icon: GraduationCap },
    { id: "budget", label: "Ngân sách", Icon: PiggyBank },
  ];

  const currentDateVN = useMemo(() => {
    const now = new Date();
    const days = [
      "Chủ nhật",
      "Thứ hai",
      "Thứ ba",
      "Thứ tư",
      "Thứ năm",
      "Thứ sáu",
      "Thứ bảy",
    ];
    const dayName = days[now.getDay()];
    return `${dayName}, ngày ${now.getDate()} tháng ${now.getMonth() + 1}`;
  }, []);

  return (
    <div className="loc-shell-wrapper" style={{ fontFamily: "'Space Grotesk','Inter',sans-serif", color: T.ink, background: "transparent" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&display=swap');
        .loc-shell { font-family: 'Inter', sans-serif; }
        .loc-shell * { box-sizing: border-box; }
        .loc-scroll::-webkit-scrollbar { width: 6px; }
        .loc-scroll::-webkit-scrollbar-thumb { background: ${T.border}; border-radius: 4px; }
        .ledger-row { border-bottom: 1px solid ${T.paperLine}; }
        .ledger-row:last-child { border-bottom: none; }
        .send-btn:disabled { opacity: .45; cursor: default; }
        input, select, textarea { font-family: inherit; }
        .fab-btn { transition: transform 0.15s, box-shadow 0.15s; }
        .fab-btn:active { transform: scale(0.93); }
        .fab-btn:hover { transform: translateY(-2px); box-shadow: 0 8px 22px rgba(217,164,65,0.55) !important; }
      `}</style>

      <div
        className="loc-shell"
        style={{
          background: T.paper,
          position: "relative",
          backgroundImage: `repeating-linear-gradient(to bottom, transparent, transparent 27px, rgba(218, 213, 196, 0.42) 28px)`,
        }}
      >
        {/* Header — Ngày & Người dùng */}
        {tab !== "chat" && (
          <div className="loc-shell-header" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: T.paper, flexShrink: 0 }}>
          <div
            onClick={handleHomeSecretTap}
            style={{ minWidth: 0, flex: 1, paddingRight: 8, cursor: tab === "home" ? "default" : undefined }}
          >
            <div style={{ fontSize: 11, color: T.inkSoft, fontWeight: 500, letterSpacing: 0.3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Xin chào, {user?.name || "bạn"}</div>
            <div style={{ fontSize: 18, fontWeight: 700, fontFamily: "'Space Grotesk',sans-serif", color: T.tealDark, lineHeight: 1.2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {currentDateVN}
            </div>
          </div>
          <button
            onClick={() => openProfileModal("account")}
            title="Hồ sơ cá nhân"
            className="btn-profile"
            style={{
              width: 38,
              height: 38,
              borderRadius: "50%",
              background: user?.avatar_url ? "transparent" : `linear-gradient(135deg, ${T.teal}, ${T.tealDark})`,
              border: `2px solid ${T.teal}`,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 2px 8px rgba(31,111,99,0.3)",
              flexShrink: 0,
              padding: 0,
              overflow: "hidden",
            }}
          >
            {user?.avatar_url ? (
              <img
                src={user.avatar_url}
                alt="avatar"
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            ) : (
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  color: "#fff",
                  fontFamily: "'Space Grotesk', sans-serif",
                }}
              >
                {user?.name
                  ? user.name.trim().split(" ").filter(Boolean).slice(-2).map((w) => w[0].toUpperCase()).join("")
                  : <User size={18} color="#fff" />}
              </span>
            )}
          </button>
        </div>
        )}

        {/* Body */}
        {tab !== "chat" ? (
          <div className="loc-scroll" style={{ flex: 1, overflowY: "auto" }}>
            {dataLoading && (
              <div style={{ textAlign: "center", padding: "40px 0", color: T.inkSoft, fontSize: 13 }}>Đang tải dữ liệu của bạn...</div>
            )}
            {!dataLoading && tab === "home" && (
              <HomeTab
                stats={stats}
                pieData={pieData}
                overBudgetCats={overBudgetCats}
                onAdd={() => openAddModal("manual")}
                onOpenVoice={() => openAddModal("voice")}
                onOpenImage={() => openAddModal("image")}
                transactions={transactions}
                budgetOverview={budgetOverview}
                budgetThresholds={budgetThresholds}
                onOpenSettings={() => setShowSettings(true)}
                onEditTx={(tx) => setEditingTx(tx)}
                onDeleteTx={deleteTx}
              />
            )}
            {!dataLoading && tab === "transactions" && (
              <div style={{ paddingBottom: 20 }}>
                <TransactionsTab
                  transactions={transactions}
                  balance={stats.balance}
                  onDelete={deleteTx}
                  onEdit={(tx) => setEditingTx(tx)}
                  onMarkRepaid={markTransactionRepaid}
                  onAdd={() => openAddModal("manual")}
                  onOpenProfile={() => openProfileModal("account")}
                  token={token}
                  userId={user?.id}
                  budgetOverview={budgetOverview}
                  weeklyReportRecords={weeklyReportRecords}
                />
              </div>
            )}
            {!dataLoading && tab === "budget" && (
              <div style={{ paddingBottom: 20 }}>
                <BudgetTab
                  autoOpenVirtualSurvey={autoOpenVirtualSurvey}
                  onAutoOpenHandled={() => setAutoOpenVirtualSurvey(false)}
                  budgets={budgets}
                  onUpdateBudget={updateBudget}
                  byCat={stats.byCat}
                  userSettings={userSettings}
                  onUpdateSettings={updateSettings}
                  budgetOverview={budgetOverview}
                  budgetThresholds={budgetThresholds}
                  token={token}
                  userId={user?.id}
                  transactions={transactions}
                  virtualDeductions={virtualDeductions}
                  setVirtualDeductions={setVirtualDeductions}
                  recurringAiState={recurringAiState}
                  onVirtualTxCreated={(tx) => {
                    setTransactions((prev) => [
                      {
                        ...tx,
                        cat: tx.category,
                        amount: Number(tx.amount),
                        is_virtual_deduction: true,
                      },
                      ...prev,
                    ]);
                  }}
                  onVirtualDeductionPaid={({ deduction, actualAmount, expectedAmount }) => {
                    runJiteTriggerEvaluation({
                      eventType: "virtual_deduction_paid",
                      deduction,
                      actualAmount,
                      expectedAmount,
                    });
                  }}
                  budgetPlan={budgetPlan}
                  savingsJar={savingsJar}
                  savingsGoals={savingsGoals}
                  onSaveBudgetPlan={handleSaveBudgetPlan}
                  onDepositSavings={handleDepositSavings}
                  onWithdrawSavings={handleWithdrawSavings}
                  onCreateGoal={handleCreateGoal}
                  onAllocateGoal={handleAllocateGoal}
                  onTransferGoal={handleTransferGoal}
                  onDisburseGoal={handleDisburseGoal}
                  onDeleteGoal={handleDeleteGoal}
                  onToast={setToast}
                  weeklyMilestones={weeklyMilestones}
                  currentWeekId={currentWeekId}
                  lastCompletedWeekId={lastCompletedWeekId}
                  todayLoggedOrConfirmed={todayLoggedOrConfirmed}
                  onConfirmNoSpendToday={handleConfirmNoSpendToday}
                />
              </div>
            )}
            {!dataLoading && tab === "learn" && (
              <LearnTab
                onAsk={(q) => { setPreviousTab(tab); setTab("chat"); setChatInput(q); }}
                stats={stats}
                transactions={transactions}
                learningAnalytics={jiteAnalytics}
                onCompleteTopic={handleCompleteLearningTopic}
              />
            )}
          </div>
        ) : (
          <div className="loc-chat-wrapper">
            {dataLoading ? (
              <div style={{ textAlign: "center", padding: "40px 0", color: T.inkSoft, fontSize: 13 }}>Đang tải dữ liệu của bạn...</div>
            ) : (
              <ChatTab
                messages={messages}
                chatInput={chatInput}
                setChatInput={setChatInput}
                chatLoading={chatLoading}
                sendChat={sendChat}
                onSelectQuickReply={handleSelectQuickReply}
                chatEndRef={chatEndRef}
                user={user}
                token={token}
                onOpenPersonalization={() => openProfileModal("personalization")}
                onClose={() => setTab(previousTab && previousTab !== "chat" ? previousTab : "home")}
              />
            )}
          </div>
        )}

        {/* Bottom nav — 4 tab + FAB nổi ở giữa */}
        <div
          className="loc-bottom-nav"
          style={{
            position: "absolute", bottom: 0, left: 0, right: 0, background: T.card,
            borderTop: `1px solid ${T.border}`, display: "flex", alignItems: "center",
            zIndex: 10,
          }}
        >
          {/* 2 tab trái */}
          {NAV_LEFT.map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                onClick={() => {
                  if (id === "home" && tab === "home") {
                    handleHomeSecretTap();
                  } else {
                    setPreviousTab(id);
                    setTab(id);
                  }
                }}
                style={{
                  flex: 1, background: "none", border: "none", cursor: "pointer",
                  display: "flex", flexDirection: "column", alignItems: "center", gap: 2,
                  padding: "4px 2px", color: active ? T.teal : T.inkSoft,
                }}
              >
                <Icon size={19} strokeWidth={active ? 2.4 : 2} />
                <span style={{ fontSize: 10, fontWeight: active ? 700 : 500 }}>{label}</span>
              </button>
            );
          })}

          {/* Nút FAB nổi [ + ] ở chính giữa */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end" }}>
            <button
              className="fab-btn"
              onClick={() => openAddModal("manual")}
              title="Thêm giao dịch"
              style={{
                width: 46, height: 46, borderRadius: "50%",
                background: `linear-gradient(135deg, ${T.gold}, #C8922A)`,
                border: "3px solid " + T.card,
                cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                boxShadow: "0 4px 14px rgba(217,164,65,0.45)",
                marginTop: -22,
                marginBottom: 2,
              }}
            >
              <Plus size={24} color="#3A2A08" strokeWidth={2.8} />
            </button>
            <span style={{ fontSize: 10, fontWeight: 700, color: T.gold, lineHeight: 1.2 }}>Thêm</span>
          </div>

          {/* 2 tab phải */}
          {NAV_RIGHT.map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                onClick={() => { setPreviousTab(id); setTab(id); }}
                style={{
                  flex: 1, background: "none", border: "none", cursor: "pointer",
                  display: "flex", flexDirection: "column", alignItems: "center", gap: 2,
                  padding: "4px 2px", color: active ? T.teal : T.inkSoft,
                }}
              >
                <Icon size={19} strokeWidth={active ? 2.4 : 2} />
                <span style={{ fontSize: 10, fontWeight: active ? 700 : 500 }}>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Modal: Thêm giao dịch */}
        {showAdd && (
          <AddTxModal
            form={form}
            setForm={setForm}
            onClose={() => {
              setShowAdd(false);
              setForm({ type: "expense", cat: "", nature: "need", is_borrowing: false, borrowing_purpose: "", amount: "", note: "", date: todayStr() });
            }}
            onSubmit={addTransaction}
            token={token}
            onSaveMultiple={addMultipleTransactions}
            budgetThresholds={budgetThresholds}
            initialTab={initialAddTab}
            todayLoggedOrConfirmed={todayLoggedOrConfirmed}
            onConfirmNoSpendToday={handleConfirmNoSpendToday}
          />
        )}

        {/* Modal: Chỉnh sửa giao dịch */}
        {editingTx && (
          <EditTxModal
            tx={editingTx}
            onClose={() => setEditingTx(null)}
            onSave={editTransaction}
            onDelete={deleteTx}
          />
        )}

        {/* Modal: Cài đặt */}
        {showSettings && (
          <SettingsModal
            userSettings={userSettings}
            reminderSettings={reminderState?.settings}
            taperingStatus={reminderState?.tapering}
            budgetAlertEnabled={budgetAlertEnabled}
            onToggleBudgetAlert={(nextVal) => {
              setBudgetAlertEnabledState(nextVal);
              setBudgetAlertEnabled(user?.id, nextVal);
            }}
            onClose={() => setShowSettings(false)}
            onSave={updateSettings}
          />
        )}

        {/* Onboarding wizard */}
        <OnboardingModal
          isOpen={showOnboarding}
          onSkip={handleOnboardingSkip}
          onComplete={handleOnboardingComplete}
        />

        {/* Modal: Profile người dùng */}
        {showProfile && (
          <ProfileModal
            user={user}
            token={token}
            initialTab={profileInitialTab}
            aiUserProfile={aiUserProfile}
            onUpdateAiProfile={persistAiUserProfile}
            onResyncAiProfile={triggerProfileSync}
            onClose={() => setShowProfile(false)}
            onLogout={logout}
            onUserUpdate={(updated) => updateUser?.(updated)}
            onClearData={() => {
              setTransactions([]);
              setBudgets({});
              setUserSettings({ payday_day: 1 });
              setSavingsJar({ balance: 0, allocated_total: 0, free_reserve: 0, history: [] });
            setSavingsGoals([]);
              weeklyMilestonesRef.current = {};
              setWeeklyMilestones({});
              clearAllLocalMilestoneData(user?.id);
              setNoSpendDays([]);
              saveLocalNoSpendDays(user?.id, []);
              setSavingActionDates([]);
              saveLocalSavingActionDates(user?.id, []);
              saveResetEpoch(user?.id, null);
              setMilestonesResetEpoch(null);
              setToast({
                message: "Đã xóa toàn bộ dữ liệu giao dịch và ngân sách thành công.",
                type: "info",
              });
            }}
          />
        )}

        {/* ConfirmModal (dùng thay thế window.confirm) */}
        <ConfirmModal
          isOpen={confirmModal.isOpen}
          title={confirmModal.title}
          message={confirmModal.message}
          confirmText={confirmModal.confirmText}
          isDanger={confirmModal.isDanger}
          onConfirm={() => {
            confirmModal.onConfirm?.();
            setConfirmModal((prev) => ({ ...prev, isOpen: false }));
          }}
          onCancel={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
        />

        {/* Bottom Sheet gợi ý trích khoản thu vào Hũ tiết kiệm */}
        <SavingsPromptModal
          isOpen={Boolean(savingsPromptTx)}
          incomeTx={savingsPromptTx}
          savingsPercent={getSavingsPercent(budgetPlan)}
          priorityGoal={
            savingsGoals.find((g) => g.status === "active" && g.current_amount < g.target_amount) || null
          }
          onConfirm={async (amount, source, options) => {
            const pct = getSavingsPercent(budgetPlan);
            const suggested = Math.round(((Number(savingsPromptTx?.amount) || 0) * pct) / 100);
            const habit = amount >= suggested ? "full" : "reduced";
            const curJite = recomputeJiteAnalyticsSummary(jiteAnalyticsRef.current);
            if ((curJite.fatigue_guardrails?.consecutive_savings_prompt_skips || 0) > 0) {
              persistJiteAnalytics({
                ...curJite,
                fatigue_guardrails: {
                  ...curJite.fatigue_guardrails,
                  consecutive_savings_prompt_skips: 0,
                },
              });
            }
            await handleDepositSavings(amount, source, options);
            const cur = aiUserProfileRef.current;
            triggerProfileSync({
              baseProfile: {
                ...cur,
                derived_signals: {
                  ...cur.derived_signals,
                  income_saving_habit: habit,
                },
              },
            });
            setSavingsPromptTx(null);
          }}
          onSkip={() => {
            const skippedAmt = Number(savingsPromptTx?.amount) || 0;
            const cur = aiUserProfileRef.current;
            triggerProfileSync({
              baseProfile: {
                ...cur,
                derived_signals: {
                  ...cur.derived_signals,
                  income_saving_habit: "skipped",
                },
              },
            });
            setSavingsPromptTx(null);
            const curJite = recomputeJiteAnalyticsSummary(jiteAnalyticsRef.current);
            const nextSkips = (curJite.fatigue_guardrails?.consecutive_savings_prompt_skips || 0) + 1;
            const updatedJite = persistJiteAnalytics({
              ...curJite,
              fatigue_guardrails: {
                ...curJite.fatigue_guardrails,
                consecutive_savings_prompt_skips: nextSkips,
              },
            });
            if (nextSkips >= 2) {
              runJiteTriggerEvaluation(
                { eventType: "savings_prompt_skipped", skippedIncomeAmount: skippedAmt },
                { analytics: updatedJite, learningProgress: updatedJite.topics }
              );
            }
          }}
          onClose={() => {
            const cur = aiUserProfileRef.current;
            triggerProfileSync({
              baseProfile: {
                ...cur,
                derived_signals: {
                  ...cur.derived_signals,
                  income_saving_habit: "skipped",
                },
              },
            });
            setSavingsPromptTx(null);
          }}
        />

        {/* Toast chúc mừng tức thì khi chạm cột mốc tuần (Điểm chạm 3) */}
        <MilestoneToast
          toast={milestoneToastQueue[0] || null}
          onClose={() => setMilestoneToastQueue((prev) => prev.slice(1))}
        />

        {/* Toast notification với Undo */}
        <Toast toast={toast} onClose={() => setToast(null)} />

        {/* Pop-up Sáng Thứ Hai: Báo cáo tóm tắt tuần thông minh (Focus Overlay) */}
        <WeeklyFocusModal
          isOpen={weeklyFocusOpen}
          report={lastCompletedWeekReport}
          token={token}
          userId={user?.id}
          cachedDbInsights={weeklyReportRecords?.[lastCompletedWeekId]?.insights}
          milestoneRecord={weeklyMilestones?.[lastCompletedWeekId] || null}
          currentWeekMetrics={weeklyMilestones?.[currentWeekId]?.metrics || null}
          onAcknowledge={handleAcknowledgeWeeklyReport}
        />

        {/* Tester Sandbox (mở bằng 10 lần chạm Trang chủ) */}
        <TesterSandbox
          isOpen={showSandbox}
          onClose={() => setShowSandbox(false)}
          onSimulateBackfillYesterday={handleSimulateBackfillYesterday}
          onSimulateBorrowingEssential={() => handleSimulateBorrowing("need")}
          onSimulateBorrowingDesire={() => handleSimulateBorrowing("want")}
          borrowingAnalytics={borrowingAnalytics}
          onPreviewMondayModal={() => setWeeklyFocusOpen(true)}
          loggingStreak={loggingStreak}
          currentWeekRecordedDays={currentWeekReport?.recordedDays || 0}
          onSimulateFullWeekMilestones={handleSimulateFullWeekMilestones}
          onTestSevenDayToast={handleTestSevenDayToast}
          onResetMilestones={handleResetMilestones}
          milestoneSummary={milestoneSummary}
          jiteAnalytics={jiteAnalytics}
          onTriggerJiteTopic={(topicId) => {
            setShowSandbox(false);
            runJiteTriggerEvaluation({
              eventType: "sandbox_force",
              forceTopicId: topicId,
              bypassGuardrails: true,
            });
          }}
          onResetJiteAnalytics={handleResetJiteAnalytics}
        />

        {/* ── Bong bóng chat Trợ lý Tuấn nổi ở góc dưới màn hình (ẩn khi đang ở tab Chat) ── */}
        {tab !== "chat" && (
          <div
            className="loc-floating-chat-container"
            style={{
              position: "absolute",
              right: 16,
              bottom: "calc(66px + env(safe-area-inset-bottom, 0px))",
              zIndex: 35,
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
              gap: 8,
            }}
          >
            {/* Bong bóng thoại JITE 6 giây (không bung khung chat che màn hình) */}
            {jiteBubble && (
              <div
                role="status"
                onClick={handleTapJiteBubble}
                className="jite-speech-bubble"
                style={{
                  position: "relative",
                  width: "min(276px, calc(100vw - 44px))",
                  background: "#FBFAF4",
                  border: `1.5px solid ${T.tealDark}`,
                  borderRadius: 16,
                  padding: "10px 28px 10px 12px",
                  boxShadow: "0 10px 26px rgba(18, 63, 56, 0.22)",
                  cursor: "pointer",
                  color: T.ink,
                }}
              >
                <button
                  type="button"
                  onClick={handleDismissJiteBubble}
                  aria-label="Đóng gợi ý Trợ lý Tuấn"
                  style={{
                    position: "absolute",
                    top: 6,
                    right: 6,
                    width: 20,
                    height: 20,
                    borderRadius: "50%",
                    border: "none",
                    background: "rgba(32, 48, 44, 0.08)",
                    color: T.inkSoft,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  <X size={12} />
                </button>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 5,
                    fontSize: 10,
                    fontWeight: 700,
                    color: T.goldDark,
                    marginBottom: 3,
                    textTransform: "uppercase",
                    letterSpacing: 0.3,
                  }}
                >
                  <Sparkles size={11} color={T.goldDark} />
                  <span>Gợi ý nhanh · Chủ đề {jiteBubble.topicId}</span>
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 600, lineHeight: 1.4, color: T.tealDark }}>
                  {jiteBubble.bubbleText}
                </div>
                {/* Mũi tên trỏ xuống avatar Trợ lý Tuấn */}
                <div
                  style={{
                    position: "absolute",
                    bottom: -8,
                    right: 18,
                    width: 0,
                    height: 0,
                    borderLeft: "7px solid transparent",
                    borderRight: "7px solid transparent",
                    borderTop: `8px solid ${T.tealDark}`,
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    bottom: -6,
                    right: 19,
                    width: 0,
                    height: 0,
                    borderLeft: "6px solid transparent",
                    borderRight: "6px solid transparent",
                    borderTop: "7px solid #FBFAF4",
                  }}
                />
              </div>
            )}

            <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
              {!jiteBubble && (
                <div
                  className={`chat-bubble-pill ${!showTuấnPill ? "pill-hidden" : ""}`}
                  onClick={handleOpenChatFromAvatar}
                  title="Nhấn để trò chuyện cùng Trợ lý Tuấn"
                  style={{
                    background: T.card,
                    color: T.tealDark,
                    border: `1px solid ${T.teal}44`,
                    padding: "6px 11px",
                    borderRadius: 20,
                    fontSize: 11.5,
                    fontWeight: 700,
                    boxShadow: "0 3px 12px rgba(31,111,99,0.12)",
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                    display: "flex",
                    alignItems: "center",
                    gap: 5,
                  }}
                >
                  <Sparkles size={13} color={T.goldDark} />
                  <span>Trợ lý Tuấn</span>
                </div>
              )}
              <button
                className="loc-chat-bubble"
                onClick={handleOpenChatFromAvatar}
                title="Trò chuyện với Trợ lý Tuấn"
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: "50%",
                  background: "#FFFFFF",
                  border: `2.5px solid ${pendingJiteDot ? T.gold : "#FFFFFF"}`,
                  boxShadow: "0 4px 16px rgba(31, 111, 99, 0.35)",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  position: "relative",
                  flexShrink: 0,
                  padding: 0,
                }}
              >
                <img
                  src={tuanAvatar}
                  alt="Trợ lý Tuấn"
                  style={{
                    width: "100%",
                    height: "100%",
                    borderRadius: "50%",
                    objectFit: "cover",
                    objectPosition: "center 20%",
                    display: "block",
                  }}
                />
                {/* Chấm thông báo nhỏ màu vàng hổ phách khi ở trạng thái chờ thụ động / im lặng */}
                {pendingJiteDot && (
                  <span
                    className="jite-amber-dot"
                    title="Tuấn có tình huống gợi ý chờ bạn xem"
                    style={{
                      position: "absolute",
                      top: -1,
                      right: -1,
                      width: 13,
                      height: 13,
                      borderRadius: "50%",
                      background: T.gold,
                      border: "2px solid #FFFFFF",
                      zIndex: 3,
                    }}
                  />
                )}
                {/* Chấm xanh online */}
                <span
                  style={{
                    position: "absolute",
                    bottom: 1,
                    right: 1,
                    width: 12,
                    height: 12,
                    borderRadius: "50%",
                    background: "#22C55E",
                    border: "2px solid #FFFFFF",
                    boxShadow: "0 0 5px rgba(34,197,94,0.7)",
                    zIndex: 2,
                  }}
                />
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}


// ---------------- Home ----------------
function HomeTab({ stats, pieData, overBudgetCats, onAdd, onOpenVoice, onOpenImage, transactions, budgetOverview, budgetThresholds, onOpenSettings, onEditTx, onDeleteTx }) {
  const recent = transactions.slice(0, 4);

  const [hideBalance, setHideBalance] = useState(() => {
    try {
      return localStorage.getItem("loc_hide_balance") === "true";
    } catch {
      return false;
    }
  });

  const toggleHideBalance = () => {
    setHideBalance((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("loc_hide_balance", String(next));
      } catch {}
      return next;
    });
  };

  // ---------- Period filter for pie chart ----------
  const [period, setPeriod] = useState("month"); // "week" | "month" | "year"
  const [offset, setOffset] = useState(0); // 0 = current, -1 = previous, etc.

  const filteredPieData = useMemo(() => {
    const today = new Date();
    let filtered;
    if (period === "week") {
      // Start of current week (Monday-based), shifted by offset weeks
      const startOfWeek = new Date(today);
      const day = today.getDay(); // 0=Sun
      startOfWeek.setDate(today.getDate() - (day === 0 ? 6 : day - 1) + offset * 7);
      startOfWeek.setHours(0, 0, 0, 0);
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      endOfWeek.setHours(23, 59, 59, 999);
      filtered = transactions.filter((t) => {
        const d = new Date(t.date);
        return t.type === "expense" && d >= startOfWeek && d <= endOfWeek;
      });
    } else if (period === "month") {
      const targetYear = today.getFullYear() + Math.floor((today.getMonth() + offset) / 12);
      const targetMonth = ((today.getMonth() + offset) % 12 + 12) % 12;
      filtered = transactions.filter((t) => {
        const d = new Date(t.date);
        return t.type === "expense" && d.getFullYear() === targetYear && d.getMonth() === targetMonth;
      });
    } else {
      // year
      const targetYear = today.getFullYear() + offset;
      filtered = transactions.filter((t) => {
        const d = new Date(t.date);
        return t.type === "expense" && d.getFullYear() === targetYear;
      });
    }
    const byCat = {};
    filtered.forEach((t) => { byCat[t.cat] = (byCat[t.cat] || 0) + t.amount; });
    return Object.entries(byCat).map(([id, val]) => ({
      name: catMeta(id).label, value: val, color: catMeta(id).color,
    }));
  }, [period, offset, transactions]);

  // Label for current period window
  const periodLabel = useMemo(() => {
    const today = new Date();
    if (period === "week") {
      const startOfWeek = new Date(today);
      const day = today.getDay();
      startOfWeek.setDate(today.getDate() - (day === 0 ? 6 : day - 1) + offset * 7);
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      const fmt = (d) => `${d.getDate()}/${d.getMonth() + 1}`;
      return offset === 0 ? "Tuần này" : `${fmt(startOfWeek)}–${fmt(endOfWeek)}`;
    } else if (period === "month") {
      const d = new Date(today.getFullYear(), today.getMonth() + offset, 1);
      if (offset === 0) return "Tháng này";
      return `Tháng ${d.getMonth() + 1}/${d.getFullYear()}`;
    } else {
      const yr = today.getFullYear() + offset;
      return offset === 0 ? "Năm nay" : `Năm ${yr}`;
    }
  }, [period, offset]);

  return (
    <div>
      {/* ── Smart Wallet Card: Số dư ví + Ngân sách khả dụng kỳ này ── */}
      <div style={{
        marginTop: 10, background: `linear-gradient(145deg, ${T.tealDark}, #174b43)`,
        borderRadius: 18, padding: "18px 18px 14px",
        color: "#F1EEE3", position: "relative", overflow: "hidden",
        boxShadow: "0 6px 20px rgba(18, 63, 56, 0.22)",
      }}>
        {/* Số dư Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <span style={{ fontSize: 12, opacity: 0.82, fontWeight: 500 }}>Số dư hiện tại</span>
            <button
              type="button"
              onClick={toggleHideBalance}
              title={hideBalance ? "Hiện số dư" : "Ẩn số dư"}
              style={{
                background: "rgba(255,255,255,0.12)",
                border: "none",
                cursor: "pointer",
                padding: "3px 6px",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#F1EEE3",
                borderRadius: 6,
                transition: "background 0.15s",
              }}
            >
              {hideBalance ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </div>
          <button
            onClick={onOpenSettings}
            title="Cài đặt"
            style={{
              background: "rgba(255,255,255,0.12)",
              border: "none",
              cursor: "pointer",
              padding: "4px 8px",
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              color: "#F1EEE3",
              borderRadius: 6,
              fontSize: 11,
              transition: "background 0.15s",
            }}
          >
            <Settings size={12} />
            <span>Cài đặt</span>
          </button>
        </div>

        {/* Số dư to */}
        <div style={{
          fontSize: 28,
          fontWeight: 700,
          fontFamily: "'Space Grotesk',sans-serif",
          marginTop: 6,
          letterSpacing: hideBalance ? "2px" : "normal",
        }}>
          {hideBalance ? "••••••••" : fmtVND(stats.balance)}
        </div>

        {/* Thu vs Chi mini row */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "10px 16px", marginTop: 8, paddingBottom: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
            <TrendingUp size={14} color="#D9A441" style={{ flexShrink: 0 }} />
            <span style={{ fontSize: 12, opacity: 0.9, whiteSpace: "nowrap" }}>Thu: {fmtVND(stats.income)}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
            <TrendingDown size={14} color="#E08D7A" style={{ flexShrink: 0 }} />
            <span style={{ fontSize: 12, opacity: 0.9, whiteSpace: "nowrap" }}>Chi: {fmtVND(stats.expense)}</span>
          </div>
        </div>

        {/* Sub-Card: Ngân sách khả dụng thực tế kỳ này (không chia Safe-to-Spend theo ngày) */}
        {(() => {
          const overallScope = budgetThresholds?.overall;
          const overallVisual = getThresholdVisual(
            overallScope?.usagePercent || 0,
            overallScope?.overAmount || 0,
            { onDarkCard: true }
          );
          const hasPlan = (budgetOverview?.totalBudget || 0) > 0;
          const actualAvail = budgetOverview?.actualAvailable || 0;
          const availPct = overallScope?.limit > 0 ? Math.min(100, overallScope.usagePercent) : 0;
          return (
        <div style={{
          background: "rgba(0, 0, 0, 0.22)",
          borderRadius: 12,
          padding: "10px 12px",
          border: `1px solid ${overallVisual.tier >= 100 ? "rgba(220, 38, 38, 0.55)" : overallVisual.tier >= 90 ? "rgba(234, 88, 12, 0.5)" : "rgba(255, 255, 255, 0.12)"}`,
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6, gap: 6 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
              {overallVisual.tier >= 100 ? (
                <ShieldAlert size={15} color="#FCA5A5" style={{ flexShrink: 0 }} />
              ) : (
                <ShieldCheck size={15} color={overallVisual.tier >= 75 ? overallVisual.color : "#4C8C63"} style={{ flexShrink: 0 }} />
              )}
              <span style={{ fontSize: 11.5, opacity: 0.92, fontWeight: 600 }}>
                {hasPlan ? "Ngân sách khả dụng kỳ này:" : "Ngân sách kỳ này:"}
              </span>
              {overallVisual.tier >= 75 && (
                <span style={{
                  fontSize: 9.5,
                  fontWeight: 700,
                  padding: "1px 6px",
                  borderRadius: 8,
                  background: overallVisual.color,
                  color: "#FFFFFF",
                  whiteSpace: "nowrap",
                }}>
                  {overallVisual.shortLabel}
                </span>
              )}
            </div>
            <span style={{
              fontSize: 14, fontWeight: 700, fontFamily: "'Space Grotesk',sans-serif",
              color: overallVisual.tier >= 100 ? "#FCA5A5" : "#D9A441"
            }}>
              {hasPlan ? fmtVND(actualAvail) : "Chưa đặt"}
            </span>
          </div>

          {hasPlan && (
            <>
              <div style={{ marginBottom: 6 }}>
                <ProgressBar
                  value={overallScope?.spent || 0}
                  max={overallScope?.limit || 1}
                  color={overallVisual.tier >= 75 ? overallVisual.color : "#4C8C63"}
                />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 10.5, opacity: 0.82 }}>
                <span>Đã chi: {fmtVND(budgetOverview?.cycleExpenses || 0)}</span>
                <span>Mức dùng: {Math.round(availPct)}%</span>
              </div>
            </>
          )}

          {(budgetOverview?.virtualReserved || 0) > 0 && (
            <div style={{ marginTop: 5, paddingTop: 5, borderTop: "1px dashed rgba(255,255,255,0.14)", fontSize: 10.5, color: "#FDE68A", opacity: 0.92 }}>
              Đã giữ chỗ {fmtVND(budgetOverview.virtualReserved)} chi cố định
            </div>
          )}
        </div>
          );
        })()}
      </div>

      {/* ── Quick Action Pills (2 nút rút gọn: Nói để ghi & Chụp ảnh hóa đơn) ── */}
      <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
        <button
          onClick={onOpenVoice}
          style={{
            flex: 1, padding: "10px 12px", borderRadius: 13, fontSize: 12.5, fontWeight: 600,
            background: T.card, color: T.tealDark, border: `1px solid ${T.border}`,
            display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
            cursor: "pointer", whiteSpace: "nowrap", boxShadow: "0 2px 6px rgba(0,0,0,0.03)"
          }}
          title="Nói để ghi chép giao dịch nhanh"
        >
          <Mic size={15} color={T.teal} />
          <span>Nói để ghi</span>
        </button>

        <button
          onClick={onOpenImage}
          style={{
            flex: 1, padding: "10px 12px", borderRadius: 13, fontSize: 12.5, fontWeight: 600,
            background: T.card, color: T.tealDark, border: `1px solid ${T.border}`,
            display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
            cursor: "pointer", whiteSpace: "nowrap", boxShadow: "0 2px 6px rgba(0,0,0,0.03)"
          }}
          title="Chụp hình ảnh hóa đơn để lưu giao dịch"
        >
          <Camera size={15} color="#3E7CA6" />
          <span>Chụp ảnh hóa đơn</span>
        </button>
      </div>

      {overBudgetCats.length > 0 && (
        <div style={{
          marginTop: 10, background: "#F4E3DE", border: `1px solid ${T.brick}55`, borderRadius: 12,
          padding: "10px 12px", display: "flex", gap: 8, alignItems: "center",
        }}>
          <AlertTriangle size={16} color={T.brick} style={{ flexShrink: 0 }} />
          <div style={{ fontSize: 11.5, color: "#6E2E22" }}>
            Vượt ngân sách danh mục: <strong>{overBudgetCats.join(", ")}</strong>
          </div>
        </div>
      )}

      <div style={{ marginTop: 20 }}>
        {/* Header: title + period pills */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: T.tealDark }}>Chi tiêu theo danh mục</div>
          <div style={{ display: "flex", gap: 4 }}>
            {["week", "month", "year"].map((p) => (
              <button
                key={p}
                onClick={() => { setPeriod(p); setOffset(0); }}
                style={{
                  fontSize: 11, fontWeight: 600, padding: "3px 9px", borderRadius: 20, border: "none", cursor: "pointer",
                  background: period === p ? T.tealDark : T.border,
                  color: period === p ? "#fff" : T.inkSoft,
                  transition: "all 0.15s",
                }}
              >
                {p === "week" ? "Tuần" : p === "month" ? "Tháng" : "Năm"}
              </button>
            ))}
          </div>
        </div>

        {/* Sub-header: prev/next navigator */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <button onClick={() => setOffset((o) => o - 1)} style={{ background: "none", border: "none", cursor: "pointer", padding: 2, color: T.inkSoft, display: "flex" }}>
            <ChevronLeft size={16} />
          </button>
          <span style={{ fontSize: 12, fontWeight: 500, color: T.inkSoft }}>{periodLabel}</span>
          <button onClick={() => setOffset((o) => Math.min(o + 1, 0))} style={{ background: "none", border: "none", cursor: "pointer", padding: 2, color: offset >= 0 ? T.border : T.inkSoft, display: "flex" }} disabled={offset >= 0}>
            <ChevronRight size={16} />
          </button>
        </div>

        {filteredPieData.length === 0 ? (
          <EmptyNote text={`Chưa có khoản chi nào ${period === "week" ? "trong tuần" : period === "month" ? "trong tháng" : "trong năm"} này.`} />
        ) : (
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 112, height: 112, flexShrink: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={filteredPieData} dataKey="value" nameKey="name" innerRadius={28} outerRadius={50} paddingAngle={2}>
                    {filteredPieData.map((d, i) => <Cell key={i} fill={d.color} stroke={T.paper} strokeWidth={2} />)}
                  </Pie>
                  <RTooltip formatter={(v) => fmtVND(v)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 5 }}>
              {[...filteredPieData].sort((a, b) => b.value - a.value).slice(0, 5).map((d) => (
                <div key={d.name} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5 }}>
                  <div style={{ width: 7, height: 7, borderRadius: 2, background: d.color, flexShrink: 0 }} />
                  <span style={{ flex: 1, color: T.inkSoft, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.name}</span>
                  <span style={{ fontWeight: 600, flexShrink: 0, fontSize: 11.5 }}>{fmtVND(d.value)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div style={{ marginTop: 22, marginBottom: 8 }}>
        <SectionTitle label="Giao dịch gần đây" />
        <div style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 12, overflow: "hidden" }}>
          {recent.map((t) => <TxRow key={t.id} t={t} onEdit={onEditTx} onDelete={onDeleteTx} />)}
        </div>
      </div>
    </div>
  );
}

function SectionTitle({ label }) {
  return <div style={{ fontSize: 13, fontWeight: 600, color: T.tealDark, marginBottom: 10 }}>{label}</div>;
}

function EmptyNote({ text }) {
  return <div style={{ fontSize: 12.5, color: T.inkSoft, fontStyle: "italic", padding: "8px 0" }}>{text}</div>;
}

function TxRow({ t, onDelete, onEdit }) {
  const meta = catMeta(t.cat);
  const noteText = (t.note || "").trim() || meta.label;
  return (
    <div
      className="ledger-row"
      style={{
        display: "flex", alignItems: "center", gap: 8, padding: "8px 12px",
        borderBottom: `1px solid ${T.paperLine}`,
      }}
    >
      <IconBadge Icon={meta.Icon} color={meta.color} size={30} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 12.5, fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", color: T.ink }}>
          {noteText}
        </div>
        <div style={{ fontSize: 10.5, color: T.inkSoft, marginTop: 1, display: "flex", alignItems: "center", gap: 5 }}>
          <span>{meta.label} · {formatDateVN(t.date)}</span>
          {t.type === "expense" && (
            <span style={{
              fontSize: 9, fontWeight: 700, padding: "1px 5px", borderRadius: 4,
              background: t.nature === "want" ? "#FEF3C7" : "#D1FAE5",
              color: t.nature === "want" ? "#92400E" : "#065F46",
              border: `1px solid ${t.nature === "want" ? "#FDE68A" : "#A7F3D0"}`
            }}>
              {t.nature === "want" ? "Mong muốn" : "Thiết yếu"}
            </span>
          )}
          {t.is_goal_disbursement && (
            <span style={{
              fontSize: 9, fontWeight: 700, padding: "1px 5px", borderRadius: 4,
              background: "rgba(31, 111, 99, 0.12)",
              color: T.tealDark,
              border: `1px solid rgba(31, 111, 99, 0.3)`
            }}>
              🎯 Giải ngân quỹ
            </span>
          )}
        </div>
      </div>
      <div style={{ fontSize: 13, fontWeight: 700, color: t.type === "income" ? T.teal : T.brick, flexShrink: 0, marginLeft: 4 }}>
        {t.type === "income" ? "+" : "-"}{fmtVND(t.amount)}
      </div>
      {/* Nút Sửa */}
      {onEdit && (
        <button
          onClick={() => onEdit(t)}
          title="Sửa giao dịch"
          style={{ background: "none", border: "none", cursor: "pointer", color: T.inkSoft, padding: 4, borderRadius: 6, flexShrink: 0, marginLeft: 2 }}
        >
          <Pencil size={13} />
        </button>
      )}
      {/* Nút Xóa */}
      {onDelete && (
        <button
          onClick={() => onDelete(t.id)}
          title="Xóa giao dịch"
          style={{ background: "none", border: "none", cursor: "pointer", color: T.inkSoft, padding: 4, borderRadius: 6, flexShrink: 0, marginLeft: 0 }}
        >
          <Trash2 size={13} />
        </button>
      )}
    </div>
  );
}

// ---------------- Helpers for Transactions Journal ----------------
function parseTxDate(dateStr) {
  if (!dateStr) return { day: "", dayName: "", monthYear: "" };
  const clean = dateStr.includes("T") ? dateStr.split("T")[0] : dateStr;
  const parts = clean.split("-");
  if (parts.length < 3) return { day: "", dayName: "", monthYear: "" };
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  const d = parseInt(parts[2], 10);
  const dt = new Date(y, m - 1, d);
  const dayNames = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"];
  return {
    day: String(d).padStart(2, "0"),
    dayName: isNaN(dt.getTime()) ? "" : dayNames[dt.getDay()],
    monthYear: `Tháng ${m}/${y}`,
  };
}

// ---------------- Transactions (Sổ giao dịch / Nhật ký) ----------------
function TransactionsTab({
  transactions = [],
  balance = 0,
  onDelete,
  onEdit,
  onMarkRepaid,
  onAdd,
  onOpenProfile,
  token,
  userId,
  safeToSpend,
  budgetOverview,
  weeklyReportRecords = {},
}) {
  const availableWeeks = useMemo(() => getAvailableWeeks(transactions), [transactions]);
  const currentWeekId = useMemo(() => getMondayOfWeek(getTodayVN()), []);
  const [selectedWeekId, setSelectedWeekId] = useState(() => getMondayOfWeek(getTodayVN()));

  const [showWeeklyReport, setShowWeeklyReport] = useState(true);
  const [walletFilter, setWalletFilter] = useState("all"); // "all" | "expense" | "income" | "need" | "want"
  const [searchQuery, setSearchQuery] = useState("");
  const [showHelp, setShowHelp] = useState(false);
  const weekStripRef = useRef(null);
  const weekBtnRefs = useRef({});

  // Tự động cuộn thanh chọn tuần sát về phía bên phải khi mở Sổ giao dịch
  useEffect(() => {
    const el = weekStripRef.current;
    if (!el) return;
    requestAnimationFrame(() => {
      el.scrollLeft = el.scrollWidth;
    });
  }, []);

  // Cuộn nhẹ nút tuần đang chọn vào khung nhìn khi chuyển tuần
  useEffect(() => {
    const btn = weekBtnRefs.current[selectedWeekId];
    if (btn && typeof btn.scrollIntoView === "function") {
      btn.scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" });
    }
  }, [selectedWeekId]);

  const selectedWeekIdx = useMemo(
    () => availableWeeks.findIndex((w) => w.weekId === selectedWeekId),
    [availableWeeks, selectedWeekId]
  );
  const canStepPrevWeek = selectedWeekIdx > 0;
  const canStepNextWeek = selectedWeekIdx !== -1 && selectedWeekId !== currentWeekId && selectedWeekIdx < availableWeeks.length - 1;

  function stepWeek(delta) {
    if (selectedWeekIdx === -1) return;
    const nextIdx = selectedWeekIdx + delta;
    if (nextIdx >= 0 && nextIdx < availableWeeks.length) {
      setSelectedWeekId(availableWeeks[nextIdx].weekId);
    }
  }

  const selectedWeekMeta = useMemo(
    () => availableWeeks.find((w) => w.weekId === selectedWeekId) || availableWeeks[0],
    [availableWeeks, selectedWeekId]
  );

  const selectedWeekReport = useMemo(
    () => computeWeeklyReport(transactions, selectedWeekId, catMeta, budgetOverview),
    [transactions, selectedWeekId, budgetOverview]
  );

  // Lọc theo bộ lọc danh mục và tìm kiếm trong tuần đang chọn
  const filteredTransactions = useMemo(() => {
    let list = [...(selectedWeekReport?.weekTransactions || [])];
    if (walletFilter === "expense") {
      list = list.filter((t) => t.type === "expense");
    } else if (walletFilter === "income") {
      list = list.filter((t) => t.type === "income");
    } else if (walletFilter === "need") {
      list = list.filter((t) => t.type === "expense" && t.nature !== "want");
    } else if (walletFilter === "want") {
      list = list.filter((t) => t.type === "expense" && t.nature === "want");
    } else if (walletFilter === "borrowing") {
      list = list.filter((t) => Boolean(t.is_borrowing) || t.cat === "borrowing" || t.category === "borrowing");
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter((t) => {
        const meta = catMeta(t.cat);
        return (
          (t.note || "").toLowerCase().includes(q) ||
          meta.label.toLowerCase().includes(q) ||
          String(t.amount).includes(q) ||
          (t.date || "").includes(q)
        );
      });
    }

    return list;
  }, [selectedWeekReport, walletFilter, searchQuery]);

  // Gom nhóm theo ngày
  const groupedByDate = useMemo(() => {
    const map = {};
    filteredTransactions.forEach((t) => {
      const dStr = (t.date || "").split("T")[0];
      if (!map[dStr]) map[dStr] = [];
      map[dStr].push(t);
    });
    const sortedDates = Object.keys(map).sort((a, b) => (a < b ? 1 : a > b ? -1 : 0));
    return sortedDates.map((dateKey) => {
      const items = map[dateKey].sort((a, b) => (b.id || 0) - (a.id || 0));
      const dayTotal = items.reduce((sum, t) => sum + (t.type === "income" ? t.amount : -t.amount), 0);
      return {
        dateKey,
        items,
        dayTotal,
        parsed: parseTxDate(dateKey),
      };
    });
  }, [filteredTransactions]);

  const filterTabs = [
    { id: "all", label: "Tất cả" },
    { id: "borrowing", label: "Khoản vay mượn" },
    { id: "expense", label: "Chi tiêu" },
    { id: "income", label: "Thu nhập" },
    { id: "need", label: "Thiết yếu" },
    { id: "want", label: "Mong muốn" },
  ];

  return (
    <div>
      {/* ── Khu vực Lưu trữ Báo cáo tuần (Thay thế báo cáo tháng) ── */}
      <div
        style={{
          background: T.card,
          border: `1px solid ${T.border}`,
          borderRadius: 16,
          padding: "12px 12px",
          marginTop: 10,
          marginBottom: 14,
          boxShadow: "0 2px 10px rgba(0,0,0,0.03)",
        }}
      >
        {/* Hàng tiêu đề + nút Ghi chép & Trợ giúp */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            marginBottom: 10,
          }}
        >
          <div>
            <div
              style={{
                fontSize: 13.5,
                fontWeight: 700,
                color: T.tealDark,
                fontFamily: "'Space Grotesk', sans-serif",
              }}
            >
              Lưu trữ Báo cáo tuần
            </div>
            <div style={{ fontSize: 11, color: T.inkSoft }}>
              Số dư ví: <strong style={{ color: T.ink }}>{fmtVND(balance)}</strong>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <button
              onClick={() => setShowHelp(true)}
              title="Hướng dẫn sử dụng sổ giao dịch"
              style={{
                background: "rgba(31, 111, 99, 0.08)",
                border: "none",
                cursor: "pointer",
                padding: 7,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: T.tealDark,
                borderRadius: 8,
              }}
            >
              <HelpCircle size={15} />
            </button>

            <button
              onClick={onAdd}
              className="btn-gold"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 4,
                background: T.gold,
                color: "#1F2937",
                border: "none",
                borderRadius: 10,
                padding: "7px 11px",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
                boxShadow: "0 2px 8px rgba(217, 164, 65, 0.35)",
              }}
            >
              <Plus size={14} strokeWidth={2.4} />
              <span>Ghi chép</span>
            </button>
          </div>
        </div>

        {/* Bộ chọn tuần: Thanh trượt ngang có nút cuộn + thanh cuộn mỏng */}
        <style>{`
          .week-strip::-webkit-scrollbar { height: 4px; }
          .week-strip::-webkit-scrollbar-track { background: transparent; }
          .week-strip::-webkit-scrollbar-thumb { background: ${T.border}; border-radius: 99px; }
        `}</style>
        <div style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 8 }}>
          <button
            type="button"
            onClick={() => stepWeek(-1)}
            disabled={!canStepPrevWeek}
            aria-label="Lùi về tuần cũ hơn"
            title="Tuần cũ hơn"
            style={{
              width: 26,
              height: 28,
              borderRadius: 8,
              border: `1px solid ${T.border}`,
              background: "#F5F2E8",
              color: T.tealDark,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: canStepPrevWeek ? "pointer" : "not-allowed",
              opacity: canStepPrevWeek ? 1 : 0.35,
              flexShrink: 0,
              padding: 0,
            }}
          >
            <ChevronLeft size={14} />
          </button>

          <div
            ref={weekStripRef}
            className="week-strip"
            style={{
              display: "flex",
              gap: 6,
              overflowX: "auto",
              minWidth: 0,
              flex: 1,
              paddingBottom: 5,
              scrollbarWidth: "thin",
              scrollbarColor: `${T.border} transparent`,
            }}
          >
            {availableWeeks.map((w) => {
              const active = w.weekId === selectedWeekId;
              return (
                <button
                  key={w.weekId}
                  ref={(el) => {
                    if (el) weekBtnRefs.current[w.weekId] = el;
                  }}
                  type="button"
                  onClick={() => setSelectedWeekId(w.weekId)}
                  style={{
                    padding: "6px 10px",
                    borderRadius: 10,
                    border: active ? `1.5px solid ${T.teal}` : `1px solid ${T.border}`,
                    background: active ? T.tealDark : "#F5F2E8",
                    color: active ? "#F1EEE3" : T.ink,
                    fontSize: 11.5,
                    fontWeight: active ? 700 : 600,
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                    flexShrink: 0,
                  }}
                >
                  {w.shortTag ? `${w.shortTag} (${w.range})` : w.range}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => stepWeek(1)}
            disabled={!canStepNextWeek}
            aria-label="Tiến tới tuần mới hơn"
            title={canStepNextWeek ? "Tuần mới hơn" : "Đang ở tuần hiện tại"}
            style={{
              width: 26,
              height: 28,
              borderRadius: 8,
              border: `1px solid ${T.border}`,
              background: "#F5F2E8",
              color: T.tealDark,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: canStepNextWeek ? "pointer" : "not-allowed",
              opacity: canStepNextWeek ? 1 : 0.35,
              flexShrink: 0,
              padding: 0,
            }}
          >
            <ChevronRight size={14} />
          </button>
        </div>

        {/* Hàng chọn nhanh dropdown + nút thu gọn / mở rộng báo cáo tuần */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            marginBottom: showWeeklyReport ? 10 : 0,
          }}
        >
          <select
            aria-label="Chọn tuần xem báo cáo"
            value={selectedWeekId}
            onChange={(e) => setSelectedWeekId(e.target.value)}
            style={{
              padding: "7px 9px",
              borderRadius: 10,
              border: `1px solid ${T.border}`,
              background: "#FBFAF4",
              color: T.tealDark,
              fontSize: 11.5,
              fontWeight: 600,
              cursor: "pointer",
              minWidth: 0,
              flex: 1,
            }}
          >
            {availableWeeks.map((w) => (
              <option key={w.weekId} value={w.weekId}>
                {w.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowWeeklyReport((v) => !v)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 4,
              padding: "7px 10px",
              borderRadius: 10,
              border: `1px solid ${T.paperLine}`,
              background: "#F5F2E8",
              color: T.tealDark,
              fontSize: 11.5,
              fontWeight: 700,
              cursor: "pointer",
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}
          >
            <span>{showWeeklyReport ? "Thu gọn" : "Xem báo cáo"}</span>
            {showWeeklyReport ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>

        {showWeeklyReport && (
          <WeeklyReportContent
            report={selectedWeekReport}
            token={token}
            userId={userId}
            cachedDbInsights={weeklyReportRecords?.[selectedWeekId]?.insights}
          />
        )}
      </div>

      {/* ── Tìm kiếm & Bộ lọc ── */}
      <div style={{ marginBottom: 12 }}>
        {/* Hàng Search Input */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
          <div style={{ position: "relative", flex: 1, display: "flex", alignItems: "center" }}>
            <Search
              size={15}
              color={T.inkSoft}
              style={{ position: "absolute", left: 11, pointerEvents: "none" }}
            />
            <input
              type="text"
              placeholder="Tìm theo ghi chú, danh mục, số tiền..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 30px 8px 34px",
                borderRadius: 10,
                border: `1.5px solid ${T.border}`,
                background: T.card,
                fontSize: 12.5,
                outline: "none",
                boxSizing: "border-box",
                color: T.ink,
                fontFamily: "inherit",
                transition: "border-color 0.18s",
              }}
              onFocus={(e) => (e.target.style.borderColor = T.teal)}
              onBlur={(e) => (e.target.style.borderColor = T.border)}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                style={{
                  position: "absolute",
                  right: 8,
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  padding: 2,
                  display: "flex",
                  alignItems: "center",
                  color: T.inkSoft,
                }}
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Các chip phân loại (Tất cả, Chi tiêu, Thu nhập, Thiết yếu, Mong muốn) */}
        <div
          style={{
            display: "flex",
            gap: 6,
            overflowX: "auto",
            paddingBottom: 4,
            scrollbarWidth: "none",
          }}
        >
          {filterTabs.map((item) => {
            const isSelected = walletFilter === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setWalletFilter(item.id)}
                style={{
                  padding: "5px 12px",
                  fontSize: 12,
                  fontWeight: isSelected ? 700 : 500,
                  borderRadius: 16,
                  border: isSelected ? `1.5px solid ${T.teal}` : `1px solid ${T.border}`,
                  background: isSelected ? T.teal : T.card,
                  color: isSelected ? "#FFFFFF" : T.inkSoft,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                  transition: "all 0.15s ease",
                  boxShadow: isSelected ? "0 2px 6px rgba(31,111,99,0.22)" : "none",
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Danh sách giao dịch theo từng ngày ── */}
      {groupedByDate.length === 0 ? (
        <div
          style={{
            background: T.card,
            border: `1px solid ${T.border}`,
            borderRadius: 16,
            textAlign: "center",
            padding: "36px 20px",
            color: T.inkSoft,
            marginTop: 6,
            boxShadow: "0 2px 8px rgba(0,0,0,0.02)",
          }}
        >
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: "50%",
              background: "rgba(31, 111, 99, 0.08)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 12px",
              color: T.teal,
            }}
          >
            <Receipt size={26} strokeWidth={2} />
          </div>
          <div
            style={{
              fontSize: 15,
              fontWeight: 700,
              color: T.ink,
              marginBottom: 4,
              fontFamily: "'Space Grotesk', sans-serif",
            }}
          >
            {searchQuery ? "Không tìm thấy giao dịch" : `Chưa có giao dịch trong tuần ${selectedWeekReport?.rangeLabel || ""}`}
          </div>
          <div
            style={{
              fontSize: 12,
              color: T.inkSoft,
              maxWidth: 260,
              margin: "0 auto 16px",
              lineHeight: 1.4,
            }}
          >
            {searchQuery
              ? `Không có giao dịch nào khớp với "${searchQuery}". Hãy thử từ khóa khác.`
              : "Bạn chưa ghi chép khoản thu chi nào trong tuần này. Hãy thêm giao dịch để quản lý tài chính hiệu quả hơn!"}
          </div>
          {searchQuery ? (
            <button
              onClick={() => setSearchQuery("")}
              className="btn-teal"
              style={{
                background: T.teal,
                color: "#FFFFFF",
                border: "none",
                borderRadius: 10,
                padding: "8px 18px",
                fontSize: 12.5,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Xóa tìm kiếm
            </button>
          ) : (
            <button
              onClick={onAdd}
              className="btn-teal"
              style={{
                background: T.teal,
                color: "#FFFFFF",
                border: "none",
                borderRadius: 10,
                padding: "9px 20px",
                fontSize: 13,
                fontWeight: 700,
                cursor: "pointer",
                boxShadow: "0 2px 8px rgba(31,111,99,0.3)",
              }}
            >
              + Thêm giao dịch ngay
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {groupedByDate.map((group) => (
            <div
              key={group.dateKey}
              style={{
                background: T.card,
                border: `1px solid ${T.border}`,
                borderRadius: 16,
                overflow: "hidden",
                boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
              }}
            >
              {/* Day Header Row */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "10px 14px",
                  background: "rgba(31, 111, 99, 0.04)",
                  borderBottom: `1px solid ${T.paperLine}`,
                }}
              >
                <div style={{ display: "flex", alignItems: "center" }}>
                  {/* Large Day Number */}
                  <span
                    style={{
                      fontSize: 24,
                      fontWeight: 700,
                      fontFamily: "'Space Grotesk', sans-serif",
                      color: T.tealDark,
                      lineHeight: 1,
                      marginRight: 8,
                      minWidth: 30,
                    }}
                  >
                    {group.parsed.day}
                  </span>
                  {/* Day of Week & Month/Year */}
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: T.ink, lineHeight: 1.2 }}>
                      {group.parsed.dayName}
                    </span>
                    <span style={{ fontSize: 11, color: T.inkSoft, lineHeight: 1.2, marginTop: 1 }}>
                      {group.parsed.monthYear}
                    </span>
                  </div>
                </div>

                {/* Day Total */}
                <div
                  style={{
                    fontSize: 14,
                    fontWeight: 700,
                    fontFamily: "'Space Grotesk', sans-serif",
                    color: group.dayTotal > 0 ? T.teal : group.dayTotal < 0 ? T.brick : T.inkSoft,
                  }}
                >
                  {group.dayTotal > 0 ? `+${fmtVND(group.dayTotal)}` : group.dayTotal < 0 ? `-${fmtVND(Math.abs(group.dayTotal))}` : "0 đ"}
                </div>
              </div>

              {/* Transactions in Day */}
              <div>
                {group.items.map((t, idx) => {
                  const meta = catMeta(t.cat);
                  const isLast = idx === group.items.length - 1;
                  return (
                    <div
                      key={t.id || idx}
                      onClick={() => onEdit && onEdit(t)}
                      className="ledger-row"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        padding: "10px 14px",
                        borderBottom: isLast ? "none" : `1px solid ${T.paperLine}`,
                        cursor: "pointer",
                        transition: "background 0.14s ease",
                      }}
                    >
                      <IconBadge Icon={meta.Icon} color={meta.color} size={34} />

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: 13,
                            fontWeight: 500,
                            color: T.ink,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {(t.note && t.note.trim()) ? t.note.trim() : meta.label}
                        </div>
                        <div
                          style={{
                            fontSize: 10.5,
                            color: T.inkSoft,
                            marginTop: 2,
                            display: "flex",
                            alignItems: "center",
                            flexWrap: "wrap",
                            gap: 5,
                          }}
                        >
                          <span>{meta.label}</span>
                          {t.type === "expense" && !(Boolean(t.is_borrowing) || t.cat === "borrowing" || t.category === "borrowing") && (
                            <span
                              style={{
                                fontSize: 9,
                                fontWeight: 700,
                                padding: "1px 5px",
                                borderRadius: 4,
                                background: t.nature === "want" ? "#FEF3C7" : "#D1FAE5",
                                color: t.nature === "want" ? "#92400E" : "#065F46",
                                border: `1px solid ${t.nature === "want" ? "#FDE68A" : "#A7F3D0"}`,
                              }}
                            >
                              {t.nature === "want" ? "Mong muốn" : "Thiết yếu"}
                            </span>
                          )}
                          {(Boolean(t.is_borrowing) || t.cat === "borrowing" || t.category === "borrowing") && (
                            <>
                              <span
                                style={{
                                  fontSize: 9,
                                  fontWeight: 700,
                                  padding: "1px 6px",
                                  borderRadius: 4,
                                  background: t.nature === "want" ? "#EDE9FE" : "#FFEDD5",
                                  color: t.nature === "want" ? "#5B21B6" : "#C2410C",
                                  border: `1px solid ${t.nature === "want" ? "#DDD6FE" : "#FED7AA"}`,
                                }}
                              >
                                {t.nature === "want" ? "Vay · Mong muốn" : "Vay · Thiết yếu"}
                              </span>
                              <span
                                style={{
                                  fontSize: 9,
                                  fontWeight: 700,
                                  padding: "1px 5px",
                                  borderRadius: 4,
                                  background: t.is_repaid ? "#ECFDF5" : "#F3F4F6",
                                  color: t.is_repaid ? "#065F46" : "#4B5563",
                                  border: `1px solid ${t.is_repaid ? "#A7F3D0" : "#E5E7EB"}`,
                                }}
                              >
                                {t.is_repaid ? "Đã trả" : "Chưa trả"}
                              </span>
                              {!t.is_repaid && onMarkRepaid && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onMarkRepaid(t);
                                  }}
                                  style={{
                                    fontSize: 9.5,
                                    fontWeight: 700,
                                    padding: "2px 7px",
                                    borderRadius: 99,
                                    border: `1px solid ${T.teal}`,
                                    background: "rgba(31, 111, 99, 0.08)",
                                    color: T.tealDark,
                                    cursor: "pointer",
                                  }}
                                >
                                  Đánh dấu đã trả nợ
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>

                      <div
                        style={{
                          fontSize: 13.5,
                          fontWeight: 700,
                          fontFamily: "'Space Grotesk', sans-serif",
                          color: t.type === "income" ? T.teal : T.brick,
                          flexShrink: 0,
                          marginLeft: 6,
                        }}
                      >
                        {t.type === "income" ? `+${fmtVND(t.amount)}` : `-${fmtVND(t.amount)}`}
                      </div>

                      {/* Nút Sửa */}
                      {onEdit && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEdit(t);
                          }}
                          title="Sửa giao dịch"
                          style={{
                            background: "none",
                            border: "none",
                            cursor: "pointer",
                            color: T.inkSoft,
                            padding: 4,
                            borderRadius: 6,
                            flexShrink: 0,
                            display: "flex",
                            alignItems: "center",
                          }}
                        >
                          <Pencil size={13} />
                        </button>
                      )}

                      {/* Nút Xóa */}
                      {onDelete && (
                        <button
                          type="button"
                          title="Xóa giao dịch"
                          className="btn-delete"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (window.confirm("Bạn có chắc muốn xóa giao dịch này?")) {
                              onDelete(t.id);
                            }
                          }}
                          style={{
                            background: "none",
                            border: "none",
                            cursor: "pointer",
                            color: T.inkSoft,
                            padding: 4,
                            borderRadius: 6,
                            flexShrink: 0,
                            display: "flex",
                            alignItems: "center",
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Help Modal ── */}
      {showHelp && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(32, 48, 44, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
          onClick={() => setShowHelp(false)}
        >
          <div
            style={{
              background: T.card,
              border: `1px solid ${T.border}`,
              borderRadius: 20,
              padding: "22px 20px",
              maxWidth: 380,
              width: "100%",
              boxShadow: "0 16px 40px rgba(0,0,0,0.2)",
              color: T.ink,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    background: "rgba(31, 111, 99, 0.1)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: T.teal,
                  }}
                >
                  <Receipt size={20} />
                </div>
                <div style={{ fontSize: 16, fontWeight: 700, fontFamily: "'Space Grotesk', sans-serif", color: T.tealDark }}>
                  Sổ giao dịch (Nhật ký)
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowHelp(false)}
                className="btn-close"
                style={{ background: "none", border: "none", color: T.inkSoft, cursor: "pointer", padding: 4 }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ fontSize: 12.5, color: T.inkSoft, lineHeight: 1.55, marginBottom: 16 }}>
              Đây là nơi ghi chép và tổng hợp chi tiết các giao dịch tài chính hàng ngày của bạn theo từng tháng sổ tay.
              <br /><br />
              • <b style={{ color: T.ink }}>Số dư ví & Thu chi:</b> Thẻ đầu trang hiển thị tổng số dư và cán cân thu chi tháng.<br />
              • <b style={{ color: T.ink }}>Gom nhóm theo ngày:</b> Các khoản thu chi được nhóm rõ ràng theo từng ngày để bạn nắm chắc dòng tiền.<br />
              • <b style={{ color: T.ink }}>Phân loại Nhu cầu & Mong muốn:</b> Nhận biết các khoản chi Thiết yếu vs Mong muốn để rèn luyện kỷ luật tài chính.<br />
              • <b style={{ color: T.ink }}>Chỉnh sửa & Xóa:</b> Nhấp vào bất kỳ dòng nào để xem chi tiết hoặc chỉnh sửa.
            </div>

            <button
              onClick={() => setShowHelp(false)}
              className="btn-teal"
              style={{
                width: "100%",
                padding: "10px 0",
                borderRadius: 12,
                background: T.teal,
                color: "#FFFFFF",
                border: "none",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              ĐÃ HIỂU
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------- Budget ----------------
function BudgetTab({
  autoOpenVirtualSurvey = false,
  onAutoOpenHandled,
  budgets,
  onUpdateBudget,
  byCat,
  userSettings,
  onUpdateSettings,
  budgetOverview,
  budgetThresholds,
  token,
  userId,
  transactions,
  virtualDeductions,
  setVirtualDeductions,
  recurringAiState,
  onVirtualTxCreated,
  onVirtualDeductionPaid,
  budgetPlan,
  savingsJar,
  savingsGoals = [],
  onSaveBudgetPlan,
  onDepositSavings,
  onWithdrawSavings,
  onCreateGoal,
  onAllocateGoal,
  onTransferGoal,
  onDisburseGoal,
  onDeleteGoal,
  onToast,
  weeklyMilestones = {},
  currentWeekId,
  lastCompletedWeekId,
  todayLoggedOrConfirmed = false,
  onConfirmNoSpendToday,
}) {
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState("");
  const priorityGoal = savingsGoals.find((g) => g.status === "active" && g.current_amount < g.target_amount) || null;

  function startEdit(id) {
    setEditing(id);
    setDraft(formatThousands(budgets[id] || ""));
  }
  function saveEdit(id) {
    const v = parseThousands(draft);
    onUpdateBudget(id, v > 0 ? v : 0);
    setEditing(null);
  }

  const cats = EXPENSE_CATS.filter((c) => budgets[c.id] !== undefined || byCat[c.id]);
  const others = EXPENSE_CATS.filter((c) => !cats.includes(c));

  return (
    <div>
      {/* Hũ tiết kiệm (Pay Yourself First) */}
      <div id="savings-jar-card">
        <SavingsJarCard
          savingsJar={savingsJar}
          onDeposit={onDepositSavings}
          onWithdraw={onWithdrawSavings}
          onToast={onToast}
        />
      </div>

      {/* Điểm chạm 2 — Tủ Huy hiệu & Cột mốc tuần (cạnh Hũ tiết kiệm) */}
      <WeeklyMilestonesCard
        weeklyMilestones={weeklyMilestones}
        currentWeekId={currentWeekId}
        lastCompletedWeekId={lastCompletedWeekId}
        todayLoggedOrConfirmed={todayLoggedOrConfirmed}
        onConfirmNoSpendToday={onConfirmNoSpendToday}
      />

      {/* Quỹ mục tiêu (Ngắn hạn & Trung hạn) — ngăn con trong Hũ tiết kiệm */}
      <SavingsGoalsSection
        savingsJar={savingsJar}
        savingsGoals={savingsGoals}
        onCreateGoal={onCreateGoal}
        onAllocateGoal={onAllocateGoal}
        onTransferGoal={onTransferGoal}
        onDisburseGoal={onDisburseGoal}
        onDeleteGoal={onDeleteGoal}
        onToast={onToast}
      />

      {/* Khởi tạo ngân sách cá nhân linh hoạt (hợp nhất Nhóm cha -> Danh mục con) */}
      <FlexibleBudgetPlanner
        budgetPlan={budgetPlan}
        budgetOverview={budgetOverview}
        budgetThresholds={budgetThresholds}
        userSettings={userSettings}
        onUpdateSettings={onUpdateSettings}
        onSavePlan={onSaveBudgetPlan}
        transactions={transactions}
        virtualDeductions={virtualDeductions}
        savingsJar={savingsJar}
        priorityGoal={priorityGoal}
        catMetaFn={catMeta}
        onTransferSurplusToJar={onDepositSavings}
        onScrollToSavingsJar={() => {
          document.getElementById("savings-jar-card")?.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
        onToast={onToast}
      />

      {/* Khu vực Khấu trừ ảo (Khoản cố định) & AI phát hiện khoản chi định kỳ */}
      <VirtualDeductionsSection
        autoOpenSurvey={autoOpenVirtualSurvey}
        onAutoOpenHandled={onAutoOpenHandled}
        token={token}
        userId={userId}
        transactions={transactions}
        virtualDeductions={virtualDeductions}
        setVirtualDeductions={setVirtualDeductions}
        budgetOverview={budgetOverview}
        recurringAiState={recurringAiState}
        onVirtualTxCreated={onVirtualTxCreated}
        onVirtualDeductionPaid={onVirtualDeductionPaid}
        priorityGoal={priorityGoal}
        onPushSurplusToGoal={onDepositSavings}
        onToast={onToast}
      />
    </div>
  );
}

// ---------------- Knowledge Base Modal (Quản lý Tri thức AI dành cho Admin) ----------------
function KnowledgeBaseModal({ token, onClose, onRefresh }) {
  const [activeTab, setActiveTab] = useState("list"); // "list" | "add_faq" | "add_doc"
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");

  // Form thêm FAQ
  const [faqTitle, setFaqTitle] = useState("");
  const [faqQuestion, setFaqQuestion] = useState("");
  const [faqAnswer, setFaqAnswer] = useState("");

  // Form thêm tài liệu / upload
  const [docTitle, setDocTitle] = useState("");
  const [docContent, setDocContent] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);

  const loadData = useCallback(() => {
    setLoading(true);
    knowledgeApi.list(token)
      .then((data) => {
        setItems(data.knowledge || []);
        if (onRefresh) onRefresh(data.knowledge?.length || 0);
      })
      .catch((err) => console.error("Lỗi tải tri thức:", err))
      .finally(() => setLoading(false));
  }, [token, onRefresh]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleAddFaq(e) {
    e.preventDefault();
    if (!faqTitle.trim() || !faqAnswer.trim()) {
      alert("Vui lòng điền tiêu đề và nội dung trả lời.");
      return;
    }
    setSubmitting(true);
    try {
      const fullContent = `Câu hỏi: ${faqQuestion.trim() || faqTitle.trim()}\nTrả lời: ${faqAnswer.trim()}`;
      await knowledgeApi.create(token, {
        type: "faq",
        title: faqTitle.trim(),
        content: fullContent,
      });
      setNotice("Đã thêm câu hỏi FAQ thành công!");
      setFaqTitle("");
      setFaqQuestion("");
      setFaqAnswer("");
      loadData();
      setTimeout(() => { setNotice(""); setActiveTab("list"); }, 1200);
    } catch (err) {
      alert(err.message || "Không thể thêm FAQ.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddDocument(e) {
    e.preventDefault();
    if (selectedFile) {
      setSubmitting(true);
      try {
        await knowledgeApi.upload(token, selectedFile, docTitle.trim() || selectedFile.name);
        setNotice("Đã tải lên và nạp tài liệu thành công!");
        setSelectedFile(null);
        setDocTitle("");
        loadData();
        setTimeout(() => { setNotice(""); setActiveTab("list"); }, 1200);
      } catch (err) {
        alert(err.message || "Lỗi khi tải file lên.");
      } finally {
        setSubmitting(false);
      }
    } else {
      if (!docTitle.trim() || !docContent.trim()) {
        alert("Vui lòng nhập tiêu đề và nội dung văn bản.");
        return;
      }
      setSubmitting(true);
      try {
        await knowledgeApi.create(token, {
          type: "document",
          title: docTitle.trim(),
          content: docContent.trim(),
        });
        setNotice("Đã lưu tài liệu thành công!");
        setDocTitle("");
        setDocContent("");
        loadData();
        setTimeout(() => { setNotice(""); setActiveTab("list"); }, 1200);
      } catch (err) {
        alert(err.message || "Lỗi khi lưu tài liệu.");
      } finally {
        setSubmitting(false);
      }
    }
  }

  async function handleToggle(id) {
    try {
      const res = await knowledgeApi.toggle(token, id);
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, is_active: res.is_active } : item))
      );
    } catch (err) {
      alert("Không thể đổi trạng thái: " + err.message);
    }
  }

  async function handleDelete(id, title) {
    if (!window.confirm(`Bạn có chắc muốn xóa tài liệu "${title}" khỏi kho tri thức?`)) return;
    try {
      await knowledgeApi.remove(token, id);
      setItems((prev) => prev.filter((item) => item.id !== id));
      if (onRefresh) onRefresh(items.length - 1);
    } catch (err) {
      alert("Không thể xóa: " + err.message);
    }
  }

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(32,48,44,0.65)",
      display: "flex", alignItems: "center", justifyContent: "center",
      zIndex: 100, padding: 16, boxSizing: "border-box",
    }}>
      <div style={{
        width: "100%", maxWidth: 410, maxHeight: "88vh",
        background: T.card, borderRadius: 16, border: `1px solid ${T.border}`,
        boxShadow: "0 10px 30px rgba(0,0,0,0.25)", display: "flex", flexDirection: "column",
        overflow: "hidden", boxSizing: "border-box",
      }}>
        {/* Header modal */}
        <div style={{
          padding: "16px 18px", borderBottom: `1px solid ${T.border}`,
          display: "flex", alignItems: "center", justifyContent: "space-between", background: T.paper,
        }}>
          <div>
            <div style={{ fontSize: 11, color: T.teal, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5 }}>
              Dành cho Quản trị viên
            </div>
            <div style={{ fontSize: 16, fontWeight: 700, color: T.tealDark, fontFamily: "'Space Grotesk',sans-serif" }}>
              Kho Tri thức AI Chuẩn bị trước
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              width: 30, height: 30, borderRadius: "50%", border: "none",
              background: "rgba(0,0,0,0.06)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
            }}
          >
            <X size={16} color={T.inkSoft} />
          </button>
        </div>

        {/* Tab switcher */}
        <div style={{ display: "flex", borderBottom: `1px solid ${T.border}`, background: T.card, padding: "4px 8px" }}>
          {[
            { id: "list", label: `Đã nạp (${items.length})` },
            { id: "add_faq", label: "+ Thêm FAQ" },
            { id: "add_doc", label: "+ Nạp tài liệu" },
          ].map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => { setActiveTab(t.id); setNotice(""); }}
                style={{
                  flex: 1, padding: "8px 4px", border: "none", background: "transparent",
                  fontSize: 12, fontWeight: active ? 700 : 500,
                  color: active ? T.teal : T.inkSoft,
                  borderBottom: active ? `2px solid ${T.teal}` : "2px solid transparent",
                  cursor: "pointer",
                }}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {notice && (
          <div style={{
            margin: "10px 14px 0", padding: "8px 12px", borderRadius: 8,
            background: "rgba(31,111,99,0.12)", color: T.teal, fontSize: 12, fontWeight: 600,
            textAlign: "center",
          }}>
            {notice}
          </div>
        )}

        {/* Modal content body */}
        <div style={{ padding: 14, overflowY: "auto", flex: 1, boxSizing: "border-box" }}>
          {/* TAB 1: Danh sách tri thức */}
          {activeTab === "list" && (
            <div>
              <div style={{ fontSize: 11.5, color: T.inkSoft, marginBottom: 10, lineHeight: 1.4 }}>
                Dưới đây là các tài liệu và câu hỏi mà AI ("Tuấn") sẽ tự động tra cứu để trả lời cho mọi sinh viên.
              </div>

              {loading ? (
                <div style={{ textAlign: "center", padding: 24, fontSize: 12.5, color: T.inkSoft }}>Đang tải dữ liệu tri thức...</div>
              ) : items.length === 0 ? (
                <div style={{ textAlign: "center", padding: 30, color: T.inkSoft, fontSize: 12.5 }}>
                  Chưa có tài liệu nào. Bạn hãy bấm <b>+ Thêm FAQ</b> hoặc <b>+ Nạp tài liệu</b> để huấn luyện AI.
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {items.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        padding: "10px 12px", borderRadius: 10, border: `1px solid ${T.border}`,
                        background: item.is_active ? T.paper : "#E8E4D688",
                        opacity: item.is_active ? 1 : 0.65,
                        display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10,
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
                          <span style={{
                            fontSize: 10, fontWeight: 700, padding: "2px 6px", borderRadius: 4,
                            background: item.type === "faq" ? "rgba(217,164,65,0.2)" : "rgba(31,111,99,0.15)",
                            color: item.type === "faq" ? T.goldDark : T.teal,
                            textTransform: "uppercase",
                          }}>
                            {item.type === "faq" ? "FAQ" : "Tài liệu"}
                          </span>
                          {item.file_name && (
                            <span style={{ fontSize: 10.5, color: T.inkSoft, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              📎 {item.file_name}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: T.ink, marginBottom: 3 }}>
                          {item.title}
                        </div>
                        <div style={{
                          fontSize: 11.5, color: T.inkSoft, lineHeight: 1.4,
                          display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
                        }}>
                          {item.content}
                        </div>
                      </div>

                      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6, flexShrink: 0 }}>
                        <button
                          onClick={() => handleToggle(item.id)}
                          title={item.is_active ? "Bấm để tắt" : "Bấm để bật"}
                          style={{
                            padding: "3px 8px", borderRadius: 6, border: `1px solid ${item.is_active ? T.teal : T.border}`,
                            background: item.is_active ? T.teal : "transparent",
                            color: item.is_active ? "#fff" : T.inkSoft,
                            fontSize: 10.5, fontWeight: 600, cursor: "pointer",
                          }}
                        >
                          {item.is_active ? "Bật" : "Tắt"}
                        </button>
                        <button
                          onClick={() => handleDelete(item.id, item.title)}
                          title="Xóa tài liệu"
                          style={{
                            border: "none", background: "transparent", color: T.brick,
                            cursor: "pointer", padding: 2, display: "flex", alignItems: "center",
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Thêm FAQ */}
          {activeTab === "add_faq" && (
            <form onSubmit={handleAddFaq}>
              <div style={{ fontSize: 11.5, color: T.inkSoft, marginBottom: 12 }}>
                Tạo các câu hỏi - trả lời mẫu để AI ưu tiên trả lời chính xác khi sinh viên hỏi câu tương tự.
              </div>

              <div style={{ marginBottom: 10 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: T.ink, marginBottom: 4 }}>
                  Chủ đề / Tên câu hỏi:
                </label>
                <input
                  type="text"
                  value={faqTitle}
                  onChange={(e) => setFaqTitle(e.target.value)}
                  placeholder="Ví dụ: Quy định học bổng khuyến khích"
                  style={{ width: "100%", padding: "8px 10px", borderRadius: 8, border: `1px solid ${T.border}`, fontSize: 13, background: T.paper, boxSizing: "border-box" }}
                  required
                />
              </div>

              <div style={{ marginBottom: 10 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: T.ink, marginBottom: 4 }}>
                  Câu hỏi mẫu (tùy chọn):
                </label>
                <input
                  type="text"
                  value={faqQuestion}
                  onChange={(e) => setFaqQuestion(e.target.value)}
                  placeholder="Ví dụ: Điều kiện để nhận học bổng sinh viên là gì?"
                  style={{ width: "100%", padding: "8px 10px", borderRadius: 8, border: `1px solid ${T.border}`, fontSize: 13, background: T.paper, boxSizing: "border-box" }}
                />
              </div>

              <div style={{ marginBottom: 14 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: T.ink, marginBottom: 4 }}>
                  Câu trả lời chuẩn của hệ thống:
                </label>
                <textarea
                  rows={4}
                  value={faqAnswer}
                  onChange={(e) => setFaqAnswer(e.target.value)}
                  placeholder="Nhập nội dung câu trả lời chuẩn xác mà bạn muốn AI phản hồi cho sinh viên..."
                  style={{ width: "100%", padding: "8px 10px", borderRadius: 8, border: `1px solid ${T.border}`, fontSize: 12.5, background: T.paper, boxSizing: "border-box", resize: "vertical" }}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-gold"
                style={{
                  width: "100%", padding: "10px 0", borderRadius: 8, border: "none",
                  background: T.gold, color: "#3A2A08", fontSize: 13.5, fontWeight: 700, cursor: submitting ? "default" : "pointer",
                }}
              >
                {submitting ? "Đang lưu..." : "Lưu vào Kho Tri thức"}
              </button>
            </form>
          )}

          {/* TAB 3: Nạp tài liệu (File TXT/MD/PDF hoặc dán text) */}
          {activeTab === "add_doc" && (
            <form onSubmit={handleAddDocument}>
              <div style={{ fontSize: 11.5, color: T.inkSoft, marginBottom: 12 }}>
                Nạp cẩm nang, quy định, sổ tay sinh viên qua file (.pdf, .txt, .md) hoặc dán văn bản trực tiếp.
              </div>

              {/* Upload file box */}
              <div style={{
                border: `2px dashed ${T.border}`, borderRadius: 10, padding: "14px 12px",
                textAlign: "center", marginBottom: 12, background: selectedFile ? "rgba(31,111,99,0.06)" : T.paper,
              }}>
                <input
                  type="file"
                  id="kb-file-upload"
                  accept=".txt,.md,.pdf,text/plain,text/markdown,application/pdf"
                  onChange={(e) => {
                    if (e.target.files?.[0]) {
                      setSelectedFile(e.target.files[0]);
                      if (!docTitle) setDocTitle(e.target.files[0].name.replace(/\.[^/.]+$/, ""));
                    }
                  }}
                  style={{ display: "none" }}
                />
                <label htmlFor="kb-file-upload" style={{ cursor: "pointer", display: "block" }}>
                  <div style={{ fontSize: 24, marginBottom: 4 }}>📄</div>
                  <div style={{ fontSize: 12.5, fontWeight: 600, color: T.teal }}>
                    {selectedFile ? `Đã chọn: ${selectedFile.name}` : "Chọn file PDF, TXT hoặc MD"}
                  </div>
                  <div style={{ fontSize: 11, color: T.inkSoft, marginTop: 2 }}>
                    (Dung lượng tối đa 10MB — Hệ thống tự động đọc và trích xuất chữ)
                  </div>
                </label>
                {selectedFile && (
                  <button
                    type="button"
                    onClick={() => setSelectedFile(null)}
                    style={{ marginTop: 8, fontSize: 11, color: T.brick, background: "none", border: "none", cursor: "pointer", textDecoration: "underline" }}
                  >
                    Bỏ chọn file này
                  </button>
                )}
              </div>

              <div style={{ marginBottom: 10 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: T.ink, marginBottom: 4 }}>
                  Tên tài liệu / Sổ tay:
                </label>
                <input
                  type="text"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  placeholder="Ví dụ: Sổ tay quy chế sinh viên 2026"
                  style={{ width: "100%", padding: "8px 10px", borderRadius: 8, border: `1px solid ${T.border}`, fontSize: 13, background: T.paper, boxSizing: "border-box" }}
                  required={!selectedFile}
                />
              </div>

              {!selectedFile && (
                <div style={{ marginBottom: 14 }}>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: T.ink, marginBottom: 4 }}>
                    Hoặc dán nội dung văn bản trực tiếp:
                  </label>
                  <textarea
                    rows={5}
                    value={docContent}
                    onChange={(e) => setDocContent(e.target.value)}
                    placeholder="Dán toàn bộ nội dung văn bản, bài viết hướng dẫn hoặc sổ tay vào đây..."
                    style={{ width: "100%", padding: "8px 10px", borderRadius: 8, border: `1px solid ${T.border}`, fontSize: 12.5, background: T.paper, boxSizing: "border-box", resize: "vertical" }}
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || (!selectedFile && !docContent.trim())}
                className="btn-gold"
                style={{
                  width: "100%", padding: "10px 0", borderRadius: 8, border: "none",
                  background: T.gold, color: "#3A2A08", fontSize: 13.5, fontWeight: 700,
                  cursor: submitting || (!selectedFile && !docContent.trim()) ? "default" : "pointer",
                  opacity: submitting || (!selectedFile && !docContent.trim()) ? 0.6 : 1,
                }}
              >
                {submitting ? "Đang xử lý tải lên..." : selectedFile ? "Tải lên & Huấn luyện AI" : "Lưu tài liệu"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------- Chat ----------------
function ChatTab({ messages, chatInput, setChatInput, chatLoading, sendChat, onSelectQuickReply, chatEndRef, user, token, onClose, onOpenPersonalization }) {
  const isAdmin = user?.role === "admin";
  const [showKBModal, setShowKBModal] = useState(false);
  const [kbCount, setKbCount] = useState(4);

  useEffect(() => {
    if (isAdmin && token) {
      knowledgeApi.list(token)
        .then((data) => setKbCount(data.knowledge?.length || 0))
        .catch(() => {});
    }
  }, [isAdmin, token]);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
      {/* ── Header bar: Target & Tri thức AI ── */}
      <div style={{ marginTop: 10, marginBottom: 8, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, flex: 1, minWidth: 0 }}>
          {onClose && (
            <button
              onClick={onClose}
              title="Quay lại"
              style={{
                background: "rgba(31,111,99,0.08)", border: `1px solid ${T.teal}33`, cursor: "pointer",
                color: T.tealDark, display: "flex", alignItems: "center", gap: 3,
                fontSize: 12, fontWeight: 700, padding: "5px 10px 5px 6px", borderRadius: 16, flexShrink: 0,
              }}
            >
              <ChevronLeft size={16} />
              <span>Quay lại</span>
            </button>
          )}
          <div style={{ position: "relative", width: 24, height: 24, flexShrink: 0 }}>
            <img
              src={tuanAvatar}
              alt="Tuấn"
              style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover", objectPosition: "center 20%", border: `1.5px solid ${T.teal}` }}
            />
            <span style={{ position: "absolute", bottom: -1, right: -1, width: 7, height: 7, borderRadius: "50%", background: "#22C55E", border: "1.5px solid #fff" }} />
          </div>
          <div style={{ fontSize: 12, fontWeight: 700, color: T.tealDark, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            Trợ lý Tuấn • Đồng hành chi tiêu
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
          {onOpenPersonalization && (
            <button
              onClick={onOpenPersonalization}
              title="Cài đặt hồ sơ & trí nhớ cá nhân hóa AI"
              style={{
                display: "flex", alignItems: "center", gap: 4, padding: "5px 9px",
                borderRadius: 8, border: `1px solid ${T.gold}88`, background: "rgba(217,164,65,0.12)",
                color: T.goldDark, fontSize: 11.5, fontWeight: 700, cursor: "pointer", flexShrink: 0,
              }}
            >
              <Brain size={13} />
              <span>Hồ sơ AI</span>
            </button>
          )}
          {isAdmin && (
            <button
              onClick={() => setShowKBModal(true)}
              style={{
                display: "flex", alignItems: "center", gap: 5, padding: "5px 10px",
                borderRadius: 8, border: `1px solid ${T.teal}`, background: "rgba(31,111,99,0.08)",
                color: T.teal, fontSize: 11.5, fontWeight: 600, cursor: "pointer", flexShrink: 0,
              }}
            >
              <BookOpen size={13} />
              <span>Tri thức AI ({kbCount})</span>
            </button>
          )}

          {onClose && (
            <button
              onClick={onClose}
              title="Đóng chat, quay về trang chủ"
              style={{
                width: 28,
                height: 28,
                borderRadius: "50%",
                border: `1px solid ${T.border}`,
                background: T.card,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                color: T.inkSoft,
                flexShrink: 0,
              }}
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      {showKBModal && (
        <KnowledgeBaseModal
          token={token}
          onClose={() => setShowKBModal(false)}
          onRefresh={(count) => setKbCount(count)}
        />
      )}

      {/* ── Scrollable Messages Container (Carousel + Messages + scroll anchor) ── */}
      <div
        className="chat-messages-scroll"
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: 10,
          paddingRight: 4,
          paddingBottom: 12,
        }}
      >
        {/* Carousel Bí kíp & Mẹo tài chính sinh viên (Hợp nhất từ tab Học cũ) */}
        <div style={{ marginBottom: 4, flexShrink: 0 }}>
          <div style={{
            background: `linear-gradient(135deg, ${T.card}, #FFFBF0)`,
            border: `1px solid ${T.border}`,
            borderRadius: 12, padding: "10px 12px",
            boxShadow: "0 2px 6px rgba(0,0,0,0.02)",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 5 }}>
              <Lightbulb size={14} color={T.gold} />
              <span style={{ fontSize: 11, fontWeight: 700, color: T.tealDark, textTransform: "uppercase", letterSpacing: 0.5 }}>
                Mẹo tài chính hôm nay
              </span>
            </div>
            <div style={{ fontSize: 12, color: T.ink, lineHeight: 1.45, fontStyle: "italic" }}>
              "{TIP_OF_DAY}"
            </div>
          </div>

          {/* Danh sách chủ đề học nhanh — Scroll ngang */}
          <div style={{
            display: "flex", gap: 8, overflowX: "auto", padding: "8px 0 4px",
            scrollbarWidth: "none", msOverflowStyle: "none",
          }}>
            {LESSONS.map((l, idx) => (
              <div
                key={idx}
                onClick={() => {
                  const prompt = `Giải thích thêm cho mình về "${l.title}": ${l.desc}`;
                  sendChat(prompt);
                }}
                style={{
                  flexShrink: 0, width: 175, background: T.card,
                  border: `1px solid ${T.border}`, borderRadius: 10,
                  padding: "8px 10px", cursor: "pointer",
                  transition: "transform 0.15s, border-color 0.15s",
                }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = T.teal; e.currentTarget.style.transform = "translateY(-1px)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = T.border; e.currentTarget.style.transform = "none"; }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 3 }}>
                  <span style={{ fontSize: 9.5, fontWeight: 700, color: T.teal, background: "rgba(31,111,99,0.08)", padding: "1px 5px", borderRadius: 4 }}>
                    {l.tag}
                  </span>
                  <Sparkles size={11} color={T.gold} />
                </div>
                <div style={{ fontSize: 11, fontWeight: 600, color: T.ink, lineHeight: 1.3, marginBottom: 2 }}>
                  {l.title}
                </div>
                <div style={{ fontSize: 10, color: T.inkSoft, lineClamp: 2, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                  {l.desc}
                </div>
              </div>
            ))}
          </div>

          {/* Câu hỏi gợi ý nhanh */}
          <div style={{ display: "flex", gap: 5, overflowX: "auto", padding: "4px 0", scrollbarWidth: "none" }}>
            {SUGGESTED_PROMPTS.map((prompt, idx) => (
              <button
                key={idx}
                onClick={() => sendChat(prompt)}
                style={{
                  flexShrink: 0, background: "rgba(31,111,99,0.05)",
                  border: `1px solid rgba(31,111,99,0.2)`, borderRadius: 14,
                  padding: "4px 9px", fontSize: 10.5, color: T.tealDark,
                  cursor: "pointer", whiteSpace: "nowrap",
                }}
              >
                💬 {prompt}
              </button>
            ))}
          </div>
        </div>

        {/* Danh sách tin nhắn */}
        {messages.map((m, i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: m.role === "user" ? "flex-end" : "flex-start", gap: 4, flexShrink: 0 }}>
            <div style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start", alignItems: "flex-end", gap: 7 }}>
              {m.role === "assistant" && (
                <img
                  src={tuanAvatar}
                  alt="Tuấn"
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: "50%",
                    objectFit: "cover",
                    objectPosition: "center 20%",
                    border: `1.5px solid ${T.teal}44`,
                    flexShrink: 0,
                    marginBottom: 2,
                  }}
                />
              )}
              <div style={{
                maxWidth: "82%", padding: "9px 12px", borderRadius: 14,
                borderBottomRightRadius: m.role === "user" ? 3 : 14,
                borderBottomLeftRadius: m.role === "user" ? 14 : 3,
                background: m.role === "user" ? T.teal : T.card,
                color: m.role === "user" ? "#fff" : T.ink,
                border: m.role === "user" ? "none" : `1px solid ${T.border}`,
                fontSize: 13, lineHeight: 1.55, whiteSpace: "pre-wrap",
                wordBreak: "break-word",
              }}>
                {m.text}
              </div>
            </div>

            {/* Nút chọn nhanh (Contextual Micro-Profiling) */}
            {m.role === "assistant" && Array.isArray(m.quick_replies) && m.quick_replies.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginLeft: 35, maxWidth: "82%" }}>
                {m.quick_replies.map((qr) => (
                  <button
                    key={qr.id}
                    type="button"
                    onClick={() => onSelectQuickReply?.(i, qr)}
                    style={{
                      padding: "6px 11px",
                      borderRadius: 16,
                      border: qr.skip ? `1px solid ${T.border}` : `1px solid ${T.teal}`,
                      background: qr.skip ? T.paper : "rgba(31, 111, 99, 0.08)",
                      color: qr.skip ? T.inkSoft : T.tealDark,
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                      transition: "all 0.15s",
                    }}
                  >
                    {qr.label}
                  </button>
                ))}
              </div>
            )}

            {/* Thẻ tự động cập nhật vào Sổ giao dịch */}
            {m.recordedTransactions && m.recordedTransactions.length > 0 && (
              <div style={{
                maxWidth: "82%",
                padding: "8px 12px",
                background: "#ECFDF5",
                border: "1px solid #A7F3D0",
                borderRadius: 12,
                fontSize: 12,
                color: "#065F46",
                boxShadow: "0 2px 6px rgba(16,185,129,0.08)",
                marginLeft: m.role === "assistant" ? 35 : 0,
              }}>
                <div style={{ fontWeight: 700, display: "flex", alignItems: "center", gap: 5, marginBottom: 4 }}>
                  <CheckCircle2 size={14} color="#059669" />
                  Đã tự động ghi vào Sổ giao dịch ({m.recordedTransactions.length} khoản):
                </div>
                {m.recordedTransactions.map((tx, idx) => (
                  <div key={idx} style={{ display: "flex", justifyContent: "space-between", gap: 12, marginTop: 2, fontSize: 11.5 }}>
                    <span>• {tx.note} ({catMeta(tx.cat || tx.category).label})</span>
                    <strong style={{ color: tx.type === "income" ? "#047857" : "#B91C1C" }}>
                      {tx.type === "income" ? "+" : "-"}{fmtVND(tx.amount)}
                    </strong>
                  </div>
                ))}
              </div>
            )}

            {/* Thẻ đính chính / cập nhật lại giao dịch */}
            {m.updatedAction && m.updatedAction.type === "update" && (
              <div style={{
                maxWidth: "82%",
                padding: "8px 12px",
                background: "#EFF6FF",
                border: "1px solid #BFDBFE",
                borderRadius: 12,
                fontSize: 12,
                color: "#1E40AF",
                boxShadow: "0 2px 6px rgba(59,130,246,0.08)",
                marginLeft: m.role === "assistant" ? 35 : 0,
              }}>
                <div style={{ fontWeight: 700, display: "flex", alignItems: "center", gap: 5, marginBottom: 4 }}>
                  <RotateCcw size={14} color="#2563EB" />
                  Đã cập nhật lại giao dịch:
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginTop: 2, fontSize: 11.5 }}>
                  <span>• {m.updatedAction.note}</span>
                  <span>
                    <del style={{ color: "#9CA3AF", marginRight: 6 }}>{fmtVND(m.updatedAction.oldAmount)}</del>
                    <strong style={{ color: "#1D4ED8" }}>➔ {fmtVND(m.updatedAction.newAmount)}</strong>
                  </span>
                </div>
              </div>
            )}

            {/* Thẻ hủy / xóa giao dịch */}
            {m.updatedAction && m.updatedAction.type === "delete" && (
              <div style={{
                maxWidth: "82%",
                padding: "8px 12px",
                background: "#FEF2F2",
                border: "1px solid #FECACA",
                borderRadius: 12,
                fontSize: 12,
                color: "#991B1B",
                boxShadow: "0 2px 6px rgba(239,68,68,0.08)",
                marginLeft: m.role === "assistant" ? 35 : 0,
              }}>
                <div style={{ fontWeight: 700, display: "flex", alignItems: "center", gap: 5, marginBottom: 4 }}>
                  <Trash2 size={14} color="#DC2626" />
                  Đã hủy bỏ giao dịch:
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginTop: 2, fontSize: 11.5 }}>
                  <span>• {m.updatedAction.note}</span>
                  <strong style={{ color: "#DC2626" }}>-{fmtVND(m.updatedAction.amount)}</strong>
                </div>
              </div>
            )}
          </div>
        ))}
        {chatLoading && (
          <div style={{ display: "flex", justifyContent: "flex-start", alignItems: "flex-end", gap: 7, flexShrink: 0 }}>
            <img
              src={tuanAvatar}
              alt="Tuấn"
              style={{
                width: 28,
                height: 28,
                borderRadius: "50%",
                objectFit: "cover",
                objectPosition: "center 20%",
                border: `1.5px solid ${T.teal}44`,
                flexShrink: 0,
                marginBottom: 2,
              }}
            />
            <div style={{ padding: "9px 12px", borderRadius: 14, background: T.card, border: `1px solid ${T.border}`, fontSize: 13, color: T.inkSoft }}>
              Tuấn đang soạn câu trả lời…
            </div>
          </div>
        )}
        <div ref={chatEndRef} style={{ height: 1, flexShrink: 0 }} />
      </div>

      {/* ── Fixed Chat Input Bar at bottom (above bottom nav) ── */}
      <div
        className="chat-input-bar"
        style={{
          flexShrink: 0,
          background: T.paper,
          paddingTop: 8,
          paddingBottom: 6,
          borderTop: `1px solid ${T.border}`,
        }}
      >
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") sendChat(); }}
            placeholder="Hỏi Tuấn về tài chính của bạn..."
            style={{
              flex: 1, borderRadius: 20, border: `1px solid ${T.border}`, padding: "10px 14px",
              fontSize: 13, outline: "none", background: T.card, color: T.ink,
              boxShadow: "0 1px 4px rgba(0,0,0,0.03)",
            }}
          />
          <button
            className="send-btn"
            onClick={() => sendChat()}
            disabled={chatLoading || !chatInput.trim()}
            style={{
              width: 40, height: 40, borderRadius: "50%", border: "none", background: T.teal,
              color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0,
            }}
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------- Add transaction modal (4 tabs: manual / text / voice / image) ----------------
function AddTxModal({
  form,
  setForm,
  onClose,
  onSubmit,
  token,
  onSaveMultiple,
  budgetThresholds,
  initialTab = "manual",
  todayLoggedOrConfirmed = false,
  onConfirmNoSpendToday,
}) {
  const [inputTab, setInputTab] = useState(initialTab); // "manual" | "text" | "voice" | "image"
  const [showCatList, setShowCatList] = useState(false);
  const [catError, setCatError] = useState(false);
  const [nlText, setNlText] = useState(""); // natural language input
  const [isListening, setIsListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [autoDirectRecord, setAutoDirectRecord] = useState(true); // Tự động cộng/trừ trực tiếp vào sổ
  const [voiceStatus, setVoiceStatus] = useState("idle"); // "idle" | "listening" | "processing" | "done" | "error"
  const [voiceSuccessTx, setVoiceSuccessTx] = useState(null);
  const latestTranscriptRef = useRef("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null); // parsed result from AI
  const [aiError, setAiError] = useState("");
  const [editableTxs, setEditableTxs] = useState([]); // editable list in confirm panel
  const [splitPeople, setSplitPeople] = useState(2);
  const [saving, setSaving] = useState(false);
  const recognitionRef = useRef(null);
  const imageInputRef = useRef(null);

  // ── Camera trực tiếp trong Web App ──────────────────────────────────────────
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraFacing, setCameraFacing] = useState("environment"); // "environment" (sau) | "user" (trước)
  const [cameraError, setCameraError] = useState("");
  const [isCapturing, setIsCapturing] = useState(false);

  function handleManualSubmit() {
    const amt = parseThousands(form.amount);
    if (!amt || amt <= 0) {
      alert("Vui lòng nhập số tiền hợp lệ.");
      return;
    }
    if (!form.cat) {
      setCatError(true);
      setShowCatList(true);
      return;
    }
    onSubmit();
  }

  const TABS = [
    { id: "manual", label: "Thủ công", Icon: Edit3 },
    { id: "text", label: "Câu lệnh", Icon: Type },
    { id: "voice", label: "Giọng nói", Icon: Mic },
    { id: "image", label: "Hình ảnh", Icon: Camera },
  ];

  // Check browser support for Web Speech API
  const speechSupported = typeof window !== "undefined" && ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);

  // ── Voice: Tự động cộng trừ trực tiếp vào giao dịch ──────────────────────────
  async function handleVoiceFinished(spokenText) {
    const text = (spokenText || voiceTranscript || nlText).trim();
    if (!text) {
      setVoiceStatus("idle");
      return;
    }

    if (autoDirectRecord) {
      setVoiceStatus("processing");
      setAiLoading(true);
      setAiError("");

      try {
        const result = await multimodalApi.parseText(token, text, transactions?.[0]);
        if (result.action === "update" && result.targetTransaction) {
          const target = result.targetTransaction;
          const payload = {
            type: target.type || "expense",
            category: target.category || "food",
            amount: target.amount,
            note: target.note,
          };
          const { transaction } = await transactionsApi.update(token, target.id, payload);
          const updatedTx = { ...transaction, cat: transaction.category, amount: Number(transaction.amount) };
          setTransactions((prev) => prev.map((t) => (t.id === target.id ? updatedTx : t)));
          setVoiceSuccessTx(updatedTx);
          setVoiceStatus("done");
          return;
        }
        if (!result.transactions || result.transactions.length === 0) {
          setAiError("Không nhận diện được số tiền hoặc danh mục. Bạn thử nói lại nhé (VD: 'ăn sáng 50k').");
          setVoiceStatus("error");
          setAiLoading(false);
          return;
        }

        // Lưu trực tiếp vào cơ sở dữ liệu và cộng/trừ ngay vào số dư & giao dịch
        await onSaveMultiple(result.transactions);
        setVoiceSuccessTx(result.transactions[0]);
        setVoiceStatus("done");
      } catch (err) {
        setAiError(err.message || "Lỗi xử lý câu lệnh.");
        setVoiceStatus("error");
      } finally {
        setAiLoading(false);
      }
    } else {
      // Chế độ xem trước
      setNlText(text);
      runAiParse();
    }
  }

  function startListening() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    const recognition = new SpeechRecognition();
    recognition.lang = "vi-VN";
    recognition.continuous = false;
    recognition.interimResults = true;

    setVoiceTranscript("");
    latestTranscriptRef.current = "";
    setVoiceStatus("listening");
    setVoiceSuccessTx(null);
    setAiError("");

    recognition.onresult = (e) => {
      const transcript = Array.from(e.results).map((r) => r[0].transcript).join("");
      setVoiceTranscript(transcript);
      latestTranscriptRef.current = transcript;
      if (e.results[e.results.length - 1].isFinal) {
        setNlText(transcript);
      }
    };

    recognition.onerror = (e) => {
      setIsListening(false);
      if (e.error !== "no-speech") {
        setAiError("Không thu được âm thanh. Hãy thử lại.");
        setVoiceStatus("error");
      } else {
        setVoiceStatus("idle");
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      const text = latestTranscriptRef.current?.trim();
      if (text) {
        handleVoiceFinished(text);
      } else {
        setVoiceStatus("idle");
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setIsListening(true);
    } catch (e) {
      console.error(e);
      setIsListening(false);
    }
  }

  function stopListening() {
    recognitionRef.current?.stop();
    setIsListening(false);
  }

  // Tự động bật mic khi mở trực tiếp tab giọng nói
  useEffect(() => {
    if (initialTab === "voice" && speechSupported) {
      const timer = setTimeout(() => {
        startListening();
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [initialTab]);

  // ── Camera trực tiếp: Dừng & Khởi động ──────────────────────────────────────
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      try {
        streamRef.current.getTracks().forEach((track) => track.stop());
      } catch (e) {
        console.error("Lỗi dừng camera:", e);
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(async (facing = cameraFacing) => {
    setCameraError("");
    if (streamRef.current) {
      try {
        streamRef.current.getTracks().forEach((track) => track.stop());
      } catch (e) {}
      streamRef.current = null;
    }
    if (!navigator?.mediaDevices?.getUserMedia) {
      setCameraError("Trình duyệt không hỗ trợ mở camera trực tiếp. Bạn vui lòng tải ảnh từ thiết bị.");
      setCameraActive(false);
      return;
    }
    try {
      const constraints = {
        video: {
          facingMode: { ideal: facing },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      }
      setCameraActive(true);
    } catch (err) {
      console.warn("Không mở được camera với facingMode:", facing, err);
      try {
        const fallbackStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        streamRef.current = fallbackStream;
        if (videoRef.current) {
          videoRef.current.srcObject = fallbackStream;
          videoRef.current.play().catch(() => {});
        }
        setCameraActive(true);
      } catch (fallbackErr) {
        console.error("Lỗi truy cập camera:", fallbackErr);
        setCameraError("Không thể truy cập camera. Vui lòng cấp quyền camera trong cài đặt trình duyệt hoặc tải ảnh từ máy.");
        setCameraActive(false);
      }
    }
  }, [cameraFacing]);

  // Quản lý bật/tắt camera theo tab và trạng thái xem trước ảnh
  useEffect(() => {
    if (inputTab === "image" && !imagePreview && !aiResult) {
      startCamera(cameraFacing);
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [inputTab, imagePreview, aiResult, cameraFacing, startCamera, stopCamera]);

  function handleImageChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setAiResult(null);
    setAiError("");
    stopCamera();
  }

  const capturePhoto = () => {
    if (!videoRef.current) return;
    setIsCapturing(true);
    try {
      const video = videoRef.current;
      const w = video.videoWidth || 1280;
      const h = video.videoHeight || 720;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(video, 0, 0, w, h);
      canvas.toBlob((blob) => {
        if (blob) {
          const file = new File([blob], `receipt_${Date.now()}.jpg`, { type: "image/jpeg" });
          setImageFile(file);
          setImagePreview(URL.createObjectURL(blob));
          setAiResult(null);
          setAiError("");
          stopCamera();
        }
        setIsCapturing(false);
      }, "image/jpeg", 0.95);
    } catch (err) {
      console.error("Lỗi khi chụp ảnh từ camera:", err);
      setIsCapturing(false);
    }
  };

  const toggleCameraFacing = () => {
    const nextFacing = cameraFacing === "environment" ? "user" : "environment";
    setCameraFacing(nextFacing);
  };

  const handleModalClose = () => {
    stopCamera();
    onClose();
  };

  // ── AI parse ─────────────────────────────────────────────────────────────────
  async function runAiParse() {
    setAiLoading(true);
    setAiError("");
    setAiResult(null);
    try {
      let result;
      if (inputTab === "image" && imageFile) {
        result = await multimodalApi.parseImage(token, imageFile);
      } else {
        const text = inputTab === "voice" ? voiceTranscript || nlText : nlText;
        if (!text.trim()) { setAiError("Vui lòng nhập câu lệnh."); setAiLoading(false); return; }
        result = await multimodalApi.parseText(token, text, transactions?.[0]);
      }

      if (result.action === "update" && result.targetTransaction) {
        setAiResult(result);
        setEditableTxs([result.targetTransaction].map((t, i) => ({ ...t, _id: i })));
        return;
      }

      if (!result.transactions || result.transactions.length === 0) {
        setAiError("Không tìm thấy thông tin tài chính rõ ràng. Hãy thử mô tả cụ thể hơn.");
        setAiLoading(false);
        return;
      }

      setAiResult(result);
      setEditableTxs(result.transactions.map((t, i) => ({ ...t, _id: i })));
      if (result.groupExpense?.detected && result.groupExpense.suggestedPeople > 1) {
        setSplitPeople(result.groupExpense.suggestedPeople);
      }
    } catch (err) {
      setAiError(err.message || "Có lỗi xảy ra khi gọi AI.");
    } finally {
      setAiLoading(false);
    }
  }

  // ── Save confirmed transactions ───────────────────────────────────────────────
  async function saveConfirmed(useSplit = false) {
    setSaving(true);
    const toSave = editableTxs.map((t) => ({
      ...t,
      amount: useSplit ? Math.round(t.amount / splitPeople) : t.amount,
      note: useSplit ? `${t.note} (1/${splitPeople} người)` : t.note,
    }));
    await onSaveMultiple(toSave);
    setSaving(false);
  }

  const cats = form.type === "expense" ? EXPENSE_CATS : INCOME_CATS;

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(32, 48, 44, 0.7)", backdropFilter: "blur(3px)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 10000 }}>
      <div style={{ width: "100%", maxWidth: 440, background: T.paper, borderRadius: "20px 20px 0 0", border: `1px solid ${T.border}`, maxHeight: "90vh", overflowY: "auto", boxShadow: "0 -8px 30px rgba(0,0,0,0.2)" }}>

        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 20px 10px" }}>
          <div style={{ fontSize: 15, fontWeight: 700, fontFamily: "'Space Grotesk',sans-serif" }}>
            {inputTab === "voice"
              ? "Nói để ghi"
              : inputTab === "image"
              ? "Chụp ảnh hóa đơn"
              : inputTab === "text"
              ? "Nhập câu lệnh"
              : "Thêm giao dịch"}
          </div>
          <button onClick={handleModalClose} style={{ background: "none", border: "none", cursor: "pointer", color: T.inkSoft, padding: 4 }}>
            <X size={20} />
          </button>
        </div>

        {/* Input-mode tabs - ẩn khi mở trực tiếp tính năng Giọng nói, Chụp ảnh hóa đơn hoặc Thủ công */}
        {initialTab !== "manual" && initialTab !== "voice" && initialTab !== "image" && (
          <div style={{ display: "flex", gap: 5, padding: "0 16px 12px", borderBottom: `1px solid ${T.border}` }}>
            {TABS.map(({ id, label, Icon }) => {
              const isVoiceDisabled = id === "voice" && !speechSupported;
              const active = inputTab === id;
              return (
                <button
                  key={id}
                  disabled={isVoiceDisabled}
                  onClick={() => { setInputTab(id); setAiResult(null); setAiError(""); }}
                  title={isVoiceDisabled ? "Trình duyệt không hỗ trợ Voice" : label}
                  style={{
                    flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
                    padding: "7px 3px", borderRadius: 10, cursor: isVoiceDisabled ? "not-allowed" : "pointer",
                    border: `1px solid ${active ? T.teal : T.border}`,
                    background: active ? T.teal + "18" : T.card,
                    color: isVoiceDisabled ? T.border : active ? T.teal : T.inkSoft,
                    opacity: isVoiceDisabled ? 0.45 : 1,
                    fontSize: 10, fontWeight: active ? 700 : 500, minWidth: 0,
                  }}
                >
                  <Icon size={16} />
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", width: "100%", textAlign: "center" }}>{label}</span>
                </button>
              );
            })}
          </div>
        )}

        <div style={{ padding: "14px 18px 22px" }}>

          {/* ── TAB: Manual (original form) ────────────────────────── */}
          {inputTab === "manual" && (
            <>
              {/* Loại giao dịch: Chi tiêu / Thu nhập */}
              <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                {["expense", "income"].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setForm((f) => ({ ...f, type: t, cat: "" }));
                      setShowCatList(false);
                      setCatError(false);
                    }}
                    style={{
                      flex: 1, padding: "9px 0", borderRadius: 10, cursor: "pointer", fontSize: 13, fontWeight: 600,
                      border: `1px solid ${form.type === t ? T.teal : T.border}`,
                      background: form.type === t ? T.teal : T.card,
                      color: form.type === t ? "#fff" : T.ink,
                    }}
                  >
                    {t === "expense" ? "Chi tiêu" : "Thu nhập"}
                  </button>
                ))}
              </div>

              {/* Số tiền */}
              <div style={{ marginBottom: 10 }}>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="Số tiền (VND)"
                  value={form.amount}
                  onChange={(e) => handleNumericChange(e, (formatted) => setForm((f) => ({ ...f, amount: formatted })))}
                  style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: `1px solid ${T.border}`, fontSize: 14, marginBottom: 4, background: T.card, color: T.ink }}
                />
                {/* Format preview */}
                {Boolean(parseThousands(form.amount)) && (
                  <div style={{ fontSize: 11, color: T.tealDark, fontWeight: 600, padding: "0 4px 6px" }}>
                    👉 Bằng chữ: {fmtVND(parseThousands(form.amount))}
                  </div>
                )}
                {/* Quick amount chips */}
                <div style={{ display: "flex", gap: 5, overflowX: "auto", paddingBottom: 6, scrollbarWidth: "none" }}>
                  {[10000, 20000, 50000, 100000, 500000].map((quick) => (
                    <button
                      key={quick}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, amount: formatThousands((parseThousands(f.amount) || 0) + quick) }))}
                      style={{
                        background: "rgba(217,164,65,0.12)", border: `1px solid ${T.border}`,
                        borderRadius: 6, padding: "3px 7px", fontSize: 10.5, fontWeight: 600,
                        color: T.ink, cursor: "pointer", whiteSpace: "nowrap",
                      }}
                    >
                      +{quick >= 1000000 ? `${quick / 1000000}tr` : `${quick / 1000}k`}
                    </button>
                  ))}
                  {Boolean(form.amount) && (
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, amount: "" }))}
                      style={{
                        background: "rgba(186,45,37,0.08)", border: `1px solid rgba(186,45,37,0.2)`,
                        borderRadius: 6, padding: "3px 7px", fontSize: 10.5, fontWeight: 600,
                        color: T.brick, cursor: "pointer",
                      }}
                    >
                      Xóa
                    </button>
                  )}
                </div>
              </div>

              {/* Dòng chọn thuộc tính/danh mục dưới số tiền */}
              <div style={{ marginBottom: 12, position: "relative" }}>
                <div
                  onClick={() => setShowCatList((v) => !v)}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: 10,
                    border: `1px solid ${catError ? T.brick : (showCatList ? T.teal : T.border)}`,
                    background: T.card,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    cursor: "pointer",
                    userSelect: "none",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0 }}>
                    {(() => {
                      const selected = cats.find((c) => c.id === form.cat);
                      if (!selected) return <span style={{ fontSize: 13, color: T.inkSoft }}>Chọn danh mục</span>;
                      const IconComp = selected.Icon;
                      return (
                        <>
                          <div
                            style={{
                              width: 24,
                              height: 24,
                              borderRadius: 6,
                              background: selected.color + "22",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              flexShrink: 0,
                            }}
                          >
                            <IconComp size={15} color={selected.color} />
                          </div>
                          <span style={{ fontSize: 13, fontWeight: 600, color: T.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {selected.label}
                          </span>
                        </>
                      );
                    })()}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
                    {showCatList ? <ChevronUp size={18} color={T.inkSoft} /> : <ChevronDown size={18} color={T.inkSoft} />}
                  </div>
                </div>

                {catError && !form.cat && (
                  <div style={{ fontSize: 11, color: T.brick, marginTop: 4, paddingLeft: 4 }}>
                    Vui lòng chọn 1 danh mục
                  </div>
                )}

                {/* List các thuộc tính hiển thị khi bấm vào */}
                {showCatList && (
                  <div
                    style={{
                      marginTop: 6,
                      background: T.card,
                      border: `1px solid ${T.border}`,
                      borderRadius: 10,
                      padding: 6,
                      boxShadow: "0 6px 18px rgba(0,0,0,0.12)",
                      display: "grid",
                      gridTemplateColumns: "repeat(2, 1fr)",
                      gap: 6,
                      maxHeight: 220,
                      overflowY: "auto",
                    }}
                  >
                    {cats.map((c) => {
                      const isSelected = form.cat === c.id;
                      const IconComp = c.Icon;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setForm((f) => ({
                              ...f,
                              cat: c.id,
                              is_borrowing: c.id === "borrowing" ? true : f.is_borrowing,
                              nature: (c.id === "entertainment" || c.id === "shopping") ? "want" : (f.type === "expense" ? f.nature : "need"),
                            }));
                            setShowCatList(false);
                            setCatError(false);
                          }}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                            padding: "8px 10px",
                            borderRadius: 8,
                            border: `1px solid ${isSelected ? c.color : T.border}`,
                            background: isSelected ? c.color + "18" : "transparent",
                            cursor: "pointer",
                            textAlign: "left",
                            minWidth: 0,
                          }}
                        >
                          <div
                            style={{
                              width: 24,
                              height: 24,
                              borderRadius: 6,
                              background: c.color + "22",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              flexShrink: 0,
                            }}
                          >
                            <IconComp size={14} color={c.color} />
                          </div>
                          <span
                            style={{
                              fontSize: 12,
                              fontWeight: isSelected ? 700 : 500,
                              color: T.ink,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                              flex: 1,
                            }}
                          >
                            {c.label}
                          </span>
                          {isSelected && <Check size={14} color={c.color} />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Công tắc/Thẻ chọn nhanh Khoản vay mượn / Ứng trước */}
              {form.type === "expense" && (
                <div style={{ marginBottom: 12 }}>
                  <button
                    type="button"
                    onClick={() => setForm((f) => {
                      const nextBorrow = !(f.is_borrowing || f.cat === "borrowing");
                      return {
                        ...f,
                        is_borrowing: nextBorrow,
                        cat: !nextBorrow && f.cat === "borrowing" ? "" : f.cat,
                        borrowing_purpose: nextBorrow ? f.borrowing_purpose : "",
                      };
                    })}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: 10,
                      border: `1.5px solid ${(form.is_borrowing || form.cat === "borrowing") ? "#EA580C" : T.border}`,
                      background: (form.is_borrowing || form.cat === "borrowing") ? "#FFF7ED" : T.card,
                      color: (form.is_borrowing || form.cat === "borrowing") ? "#C2410C" : T.inkSoft,
                      fontSize: 12,
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      cursor: "pointer",
                    }}
                  >
                    <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <Landmark size={14} color={(form.is_borrowing || form.cat === "borrowing") ? "#EA580C" : T.inkSoft} />
                      <span>Khoản vay mượn / Ứng trước</span>
                    </span>
                    <span
                      style={{
                        fontSize: 10.5,
                        padding: "2px 8px",
                        borderRadius: 99,
                        background: (form.is_borrowing || form.cat === "borrowing") ? "#EA580C" : T.paperLine,
                        color: (form.is_borrowing || form.cat === "borrowing") ? "#FFFFFF" : T.inkSoft,
                      }}
                    >
                      {(form.is_borrowing || form.cat === "borrowing") ? "Đang bật" : "Không"}
                    </span>
                  </button>
                </div>
              )}

              {/* Bố cục Thiết yếu (Needs) & Mong muốn (Wants) */}
              {form.type === "expense" && (
                <div style={{ marginBottom: 12 }}>
                  {(form.is_borrowing || form.cat === "borrowing") && (
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#9A3412", marginBottom: 6 }}>
                      Mục đích khoản vay (Bắt buộc chọn nhóm):
                    </div>
                  )}
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, nature: "need" }))}
                      style={{
                        flex: 1, padding: "8px 6px", borderRadius: 8, fontSize: 11.5, fontWeight: 600,
                        border: `1.5px solid ${form.nature !== "want" ? "#10B981" : T.border}`,
                        background: form.nature !== "want" ? "#ECFDF5" : T.card,
                        color: form.nature !== "want" ? "#065F46" : T.inkSoft,
                        cursor: "pointer",
                      }}
                    >
                      🟢 Thiết yếu (Needs)
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, nature: "want" }))}
                      style={{
                        flex: 1, padding: "8px 6px", borderRadius: 8, fontSize: 11.5, fontWeight: 600,
                        border: `1.5px solid ${form.nature === "want" ? "#F59E0B" : T.border}`,
                        background: form.nature === "want" ? "#FFFBEB" : T.card,
                        color: form.nature === "want" ? "#92400E" : T.inkSoft,
                        cursor: "pointer",
                      }}
                    >
                      🟡 Mong muốn (Wants)
                    </button>
                  </div>

                  {/* Hàng thẻ gợi ý mục đích 1 chạm khi là Khoản vay mượn */}
                  {(form.is_borrowing || form.cat === "borrowing") && (
                    <div
                      style={{
                        marginTop: 8,
                        padding: "9px 10px",
                        borderRadius: 10,
                        background: "#FFF7ED",
                        border: "1px solid #FED7AA",
                      }}
                    >
                      <div style={{ fontSize: 10.5, fontWeight: 700, color: "#9A3412", marginBottom: 6 }}>
                        Chọn nhanh mục đích vay (1 chạm):
                      </div>
                      <div style={{ fontSize: 10, fontWeight: 600, color: "#065F46", marginBottom: 4 }}>
                        Nhóm Thiết yếu:
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 7 }}>
                        {BORROWING_PURPOSES.need.map((p) => {
                          const active = form.borrowing_purpose === p && form.nature !== "want";
                          return (
                            <button
                              key={p}
                              type="button"
                              onClick={() => setForm((f) => ({
                                ...f,
                                nature: "need",
                                borrowing_purpose: p,
                                note: f.note ? f.note : p,
                              }))}
                              style={{
                                fontSize: 10.5,
                                fontWeight: active ? 700 : 500,
                                padding: "4px 8px",
                                borderRadius: 99,
                                border: `1px solid ${active ? "#059669" : "#A7F3D0"}`,
                                background: active ? "#059669" : "#ECFDF5",
                                color: active ? "#FFFFFF" : "#065F46",
                                cursor: "pointer",
                              }}
                            >
                              {p}
                            </button>
                          );
                        })}
                      </div>
                      <div style={{ fontSize: 10, fontWeight: 600, color: "#92400E", marginBottom: 4 }}>
                        Nhóm Mong muốn:
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                        {BORROWING_PURPOSES.want.map((p) => {
                          const active = form.borrowing_purpose === p && form.nature === "want";
                          return (
                            <button
                              key={p}
                              type="button"
                              onClick={() => setForm((f) => ({
                                ...f,
                                nature: "want",
                                borrowing_purpose: p,
                                note: f.note ? f.note : p,
                              }))}
                              style={{
                                fontSize: 10.5,
                                fontWeight: active ? 700 : 500,
                                padding: "4px 8px",
                                borderRadius: 99,
                                border: `1px solid ${active ? "#D97706" : "#FDE68A"}`,
                                background: active ? "#D97706" : "#FFFBEB",
                                color: active ? "#FFFFFF" : "#92400E",
                                cursor: "pointer",
                              }}
                            >
                              {p}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <input
                type="text" placeholder="Ghi chú (vd: Ăn trưa với bạn)" value={form.note}
                onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
                style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: `1px solid ${T.border}`, fontSize: 13, marginBottom: 8, background: T.card, color: T.ink }}
              />
              <input
                type="date" value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: `1px solid ${T.border}`, fontSize: 13, marginBottom: 12, background: T.card, color: T.ink }}
              />
              {(() => {
                if (form.type !== "expense" || form.nature !== "want") return null;
                const overallPct = budgetThresholds?.overall?.usagePercent || 0;
                const catScope = (budgetThresholds?.categories || []).find((c) => c.catId === form.cat);
                const catPct = catScope?.usagePercent || 0;
                if (overallPct < 90 && catPct < 90) return null;
                return (
                  <div style={{
                    background: "rgba(234, 88, 12, 0.1)",
                    border: "1px solid rgba(234, 88, 12, 0.35)",
                    borderRadius: 9,
                    padding: "8px 10px",
                    marginBottom: 10,
                    fontSize: 11.5,
                    fontWeight: 600,
                    color: "#9A3412",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    lineHeight: 1.4,
                  }}>
                    <AlertTriangle size={14} color="#EA580C" style={{ flexShrink: 0 }} />
                    <span>Ngân sách đã chạm 90%, bạn chắc chắn muốn chi khoản Mong muốn này chứ?</span>
                  </div>
                );
              })()}
              <button
                onClick={handleManualSubmit}
                style={{ width: "100%", background: T.gold, border: "none", borderRadius: 10, padding: "12px 0", fontWeight: 700, fontSize: 14, color: "#3A2A08", cursor: "pointer" }}
              >
                Lưu giao dịch
              </button>
              {!todayLoggedOrConfirmed && onConfirmNoSpendToday && (
                <button
                  type="button"
                  onClick={async () => {
                    await onConfirmNoSpendToday();
                    onClose();
                  }}
                  style={{
                    width: "100%",
                    marginTop: 8,
                    background: "rgba(31, 111, 99, 0.08)",
                    border: `1px dashed rgba(31, 111, 99, 0.35)`,
                    borderRadius: 10,
                    padding: "9px 0",
                    fontWeight: 600,
                    fontSize: 12,
                    color: T.tealDark,
                    cursor: "pointer",
                  }}
                >
                  Hôm nay không phát sinh chi tiêu ✓
                </button>
              )}
            </>
          )}

          {/* ── TAB: Natural Language Text ──────────────────────────── */}
          {inputTab === "text" && !aiResult && (
            <>
              <div style={{ fontSize: 12, color: T.inkSoft, marginBottom: 8 }}>
                Mô tả giao dịch bằng lời tự nhiên, AI sẽ tự bóc tách:
              </div>
              <div style={{ fontSize: 11, color: T.teal, background: T.teal + "12", borderRadius: 8, padding: "6px 10px", marginBottom: 10 }}>
                Ví dụ: <em>"ăn bún bò 45k"</em> · <em>"nhận học bổng 2 triệu"</em> · <em>"lẩu cùng 4 người hết 480k"</em>
              </div>
              <textarea
                value={nlText}
                onChange={(e) => setNlText(e.target.value)}
                placeholder="Nhập câu lệnh tài chính của bạn..."
                rows={3}
                style={{
                  width: "100%", padding: "10px 12px", borderRadius: 10,
                  border: `1px solid ${T.border}`, fontSize: 13, resize: "none",
                  background: T.card, color: T.ink, marginBottom: 10, fontFamily: "inherit",
                }}
              />
              {aiError && <div style={{ color: T.brick, fontSize: 12, marginBottom: 8 }}>{aiError}</div>}
              <button
                onClick={runAiParse}
                disabled={aiLoading || !nlText.trim()}
                style={{
                  width: "100%", background: aiLoading || !nlText.trim() ? T.border : T.teal,
                  border: "none", borderRadius: 10, padding: "11px 0", fontWeight: 700,
                  fontSize: 13, color: "#fff", cursor: aiLoading || !nlText.trim() ? "default" : "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                }}
              >
                {aiLoading ? <><Loader2 size={15} style={{ animation: "spin 1s linear infinite" }} /> Đang phân tích...</> : <><Wand2 size={15} /> Phân tích với AI</>}
              </button>
            </>
          )}

          {/* ── TAB: Voice (Ghi nhận giọng nói trực tiếp vào sổ) ─────── */}
          {inputTab === "voice" && !aiResult && (
            <div>
              {/* Option toggle: Tự động cộng/trừ trực tiếp */}
              <div style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                background: T.teal + "12", border: `1px solid ${T.teal}33`, borderRadius: 10,
                padding: "8px 12px", marginBottom: 14
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <Sparkles size={15} color={T.teal} />
                  <span style={{ fontSize: 12, fontWeight: 600, color: T.tealDark }}>
                    Tự động cộng/trừ trực tiếp vào giao dịch
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={autoDirectRecord}
                  onChange={(e) => setAutoDirectRecord(e.target.checked)}
                  style={{ cursor: "pointer", width: 16, height: 16, accentColor: T.teal }}
                />
              </div>

              {/* Màn hình khi đã ghi nhận thành công */}
              {voiceStatus === "done" && voiceSuccessTx ? (
                <div style={{
                  background: "#E8F5E9", border: "1px solid #A5D6A7", borderRadius: 14,
                  padding: "18px 16px", textAlign: "center", marginBottom: 12
                }}>
                  <CheckCircle2 size={40} color="#2E7D32" style={{ margin: "0 auto 8px" }} />
                  <div style={{ fontSize: 15, fontWeight: 700, color: "#1B5E20", marginBottom: 4 }}>
                    Đã ghi nhận giao dịch thành công!
                  </div>
                  <div style={{ fontSize: 12, color: "#2E7D32", marginBottom: 14 }}>
                    {voiceSuccessTx.type === "expense"
                      ? "Đã trừ trực tiếp vào số dư và danh mục chi tiêu của bạn."
                      : "Đã cộng trực tiếp vào số dư và danh mục thu nhập của bạn."}
                  </div>

                  <div style={{
                    background: "#fff", borderRadius: 10, padding: "12px 14px", border: "1px solid #C8E6C9",
                    display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14
                  }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <IconBadge Icon={catMeta(voiceSuccessTx.category).Icon} color={catMeta(voiceSuccessTx.category).color} size={36} />
                      <div style={{ textAlign: "left" }}>
                        <div style={{ fontSize: 13.5, fontWeight: 600, color: T.ink }}>{voiceSuccessTx.note}</div>
                        <div style={{ fontSize: 11, color: T.inkSoft }}>
                          {catMeta(voiceSuccessTx.category).label} · {voiceSuccessTx.date}
                        </div>
                      </div>
                    </div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: voiceSuccessTx.type === "expense" ? T.brick : T.teal }}>
                      {voiceSuccessTx.type === "expense" ? "-" : "+"}{fmtVND(voiceSuccessTx.amount)}
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      onClick={startListening}
                      style={{
                        flex: 1.2, padding: "10px 0", borderRadius: 10, border: "none",
                        background: T.teal, color: "#fff", fontSize: 12.5, fontWeight: 600, cursor: "pointer",
                        display: "flex", alignItems: "center", justifyContent: "center", gap: 6
                      }}
                    >
                      <Mic size={15} /> Nói tiếp khoản khác
                    </button>
                    <button
                      onClick={onClose}
                      style={{
                        flex: 1, padding: "10px 0", borderRadius: 10, border: `1px solid ${T.border}`,
                        background: T.card, color: T.ink, fontSize: 12.5, fontWeight: 600, cursor: "pointer"
                      }}
                    >
                      Xem giao dịch
                    </button>
                  </div>
                </div>
              ) : (
                /* Màn hình ghi âm */
                <div style={{ textAlign: "center", padding: "10px 0 14px" }}>
                  <button
                    onClick={isListening ? stopListening : startListening}
                    disabled={voiceStatus === "processing"}
                    style={{
                      width: 76, height: 76, borderRadius: "50%", border: "none", cursor: voiceStatus === "processing" ? "default" : "pointer",
                      background: isListening ? T.brick : voiceStatus === "processing" ? T.border : T.teal,
                      color: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
                      margin: "0 auto 12px",
                      boxShadow: isListening ? `0 0 0 10px ${T.brick}33` : "0 4px 14px rgba(31,111,99,0.25)",
                      transition: "all 0.3s",
                    }}
                  >
                    {voiceStatus === "processing" ? (
                      <Loader2 size={32} style={{ animation: "spin 1s linear infinite" }} />
                    ) : isListening ? (
                      <MicOff size={32} />
                    ) : (
                      <Mic size={32} />
                    )}
                  </button>

                  <div style={{ fontSize: 13.5, fontWeight: 600, color: isListening ? T.brick : T.tealDark, marginBottom: 6 }}>
                    {voiceStatus === "processing"
                      ? "⚡ Đang xử lý & cộng trừ trực tiếp vào giao dịch..."
                      : isListening
                      ? "Đang nghe bạn nói… (nói xong dừng 1s hoặc nhấn micro)"
                      : "Nhấn vào micro để nói"}
                  </div>

                  <div style={{ fontSize: 11.5, color: T.inkSoft, marginBottom: 12 }}>
                    Ví dụ: <em>"ăn sáng 50k"</em> · <em>"uống cafe 25k"</em> · <em>"đổ xăng 50k"</em> · <em>"nhận lương 2 triệu"</em>
                  </div>

                  {voiceTranscript && (
                    <div style={{
                      background: T.card, border: `1px solid ${T.border}`, borderRadius: 10,
                      padding: "10px 14px", fontSize: 13, color: T.ink, textAlign: "left",
                      fontStyle: "italic", marginBottom: 10, boxShadow: "inset 0 1px 3px rgba(0,0,0,0.04)"
                    }}>
                      "{voiceTranscript}"
                    </div>
                  )}

                  {aiError && (
                    <div style={{
                      background: "#FFF2EE", border: `1px solid ${T.brick}66`, borderRadius: 8,
                      padding: "8px 10px", color: T.brick, fontSize: 12, marginBottom: 10
                    }}>
                      {aiError}
                    </div>
                  )}

                  {/* Nút phân tích nếu người dùng tắt tự động lưu */}
                  {!autoDirectRecord && (voiceTranscript || nlText) && !isListening && (
                    <button
                      onClick={runAiParse}
                      disabled={aiLoading}
                      style={{
                        width: "100%", background: aiLoading ? T.border : T.teal,
                        border: "none", borderRadius: 10, padding: "11px 0", fontWeight: 700,
                        fontSize: 13, color: "#fff", cursor: aiLoading ? "default" : "pointer",
                        display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                      }}
                    >
                      {aiLoading ? <><Loader2 size={15} style={{ animation: "spin 1s linear infinite" }} /> Đang phân tích...</> : <><Wand2 size={15} /> Xem lại với AI</>}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── TAB: Image / Camera Trực Tiếp & OCR ─────────────── */}
          {inputTab === "image" && !aiResult && (
            <>
              <input ref={imageInputRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleImageChange} />

              {!imagePreview ? (
                <div>
                  {/* Khung ngắm Camera trực tiếp */}
                  <div style={{
                    position: "relative",
                    width: "100%",
                    height: 280,
                    borderRadius: 14,
                    overflow: "hidden",
                    background: "#18221F",
                    marginBottom: 12,
                    boxShadow: "0 4px 16px rgba(0,0,0,0.15)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      onLoadedMetadata={() => videoRef.current?.play().catch(() => {})}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        display: cameraActive ? "block" : "none",
                      }}
                    />

                    {/* Lớp overlay khung ngắm căn chỉnh hóa đơn */}
                    {cameraActive && (
                      <div style={{
                        position: "absolute",
                        inset: 0,
                        pointerEvents: "none",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        padding: 16,
                      }}>
                        {/* 4 góc căn chỉnh */}
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <div style={{ width: 24, height: 24, borderTop: "3px solid #fff", borderLeft: "3px solid #fff", borderRadius: "4px 0 0 0" }} />
                          <div style={{ width: 24, height: 24, borderTop: "3px solid #fff", borderRight: "3px solid #fff", borderRadius: "0 4px 0 0" }} />
                        </div>
                        <div style={{
                          alignSelf: "center",
                          background: "rgba(0,0,0,0.5)",
                          color: "#fff",
                          fontSize: 11,
                          padding: "4px 10px",
                          borderRadius: 20,
                          backdropFilter: "blur(2px)",
                        }}>
                          Căn chỉnh hóa đơn vào giữa khung hình
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <div style={{ width: 24, height: 24, borderBottom: "3px solid #fff", borderLeft: "3px solid #fff", borderRadius: "0 0 0 4px" }} />
                          <div style={{ width: 24, height: 24, borderBottom: "3px solid #fff", borderRight: "3px solid #fff", borderRadius: "0 0 4px 0" }} />
                        </div>
                      </div>
                    )}

                    {/* Nút lật/đổi camera (góc trên bên phải) */}
                    {cameraActive && (
                      <button
                        type="button"
                        onClick={toggleCameraFacing}
                        title="Đổi camera trước/sau"
                        style={{
                          position: "absolute",
                          top: 10,
                          right: 10,
                          background: "rgba(0,0,0,0.55)",
                          color: "#fff",
                          border: "1px solid rgba(255,255,255,0.25)",
                          borderRadius: "50%",
                          width: 34,
                          height: 34,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: "pointer",
                          zIndex: 2,
                        }}
                      >
                        <SwitchCamera size={16} />
                      </button>
                    )}

                    {/* Màn hình chờ hoặc thông báo lỗi camera */}
                    {!cameraActive && (
                      <div style={{ padding: "16px 20px", textAlign: "center", color: "#DAD5C4" }}>
                        {cameraError ? (
                          <>
                            <AlertTriangle size={32} color={T.gold} style={{ margin: "0 auto 8px" }} />
                            <div style={{ fontSize: 12.5, marginBottom: 12, lineHeight: 1.4 }}>{cameraError}</div>
                            <button
                              type="button"
                              onClick={() => startCamera(cameraFacing)}
                              style={{
                                background: T.teal,
                                border: "none",
                                borderRadius: 8,
                                padding: "7px 14px",
                                color: "#fff",
                                fontSize: 12,
                                fontWeight: 600,
                                cursor: "pointer",
                              }}
                            >
                              Thử lại camera
                            </button>
                          </>
                        ) : (
                          <>
                            <Loader2 size={28} color={T.teal} style={{ animation: "spin 1s linear infinite", margin: "0 auto 8px" }} />
                            <div style={{ fontSize: 12 }}>Đang mở camera thiết bị...</div>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Nút chụp tròn to ở giữa & nút tải ảnh từ thiết bị */}
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
                    {cameraActive && (
                      <button
                        type="button"
                        onClick={capturePhoto}
                        disabled={isCapturing}
                        title="Chụp ảnh hóa đơn"
                        style={{
                          width: 66,
                          height: 66,
                          borderRadius: "50%",
                          background: "#fff",
                          border: `4px solid ${T.teal}`,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          boxShadow: "0 4px 14px rgba(31,111,99,0.35)",
                          transition: "transform 0.1s",
                        }}
                      >
                        <div style={{ width: 48, height: 48, borderRadius: "50%", background: T.teal }} />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => imageInputRef.current?.click()}
                      style={{
                        background: "none",
                        border: "none",
                        color: T.tealDark,
                        fontSize: 12.5,
                        fontWeight: 600,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        padding: "6px 12px",
                      }}
                    >
                      <Upload size={14} color={T.teal} /> Hoặc tải ảnh có sẵn từ thiết bị
                    </button>
                  </div>
                </div>
              ) : (
                /* Màn hình xem lại ảnh vừa chụp hoặc vừa chọn */
                <div>
                  <div style={{ position: "relative", marginBottom: 12, borderRadius: 14, overflow: "hidden", maxHeight: 300, background: "#18221F", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <img src={imagePreview} alt="preview" style={{ width: "100%", maxHeight: 300, objectFit: "contain", display: "block" }} />
                    <button
                      type="button"
                      onClick={() => {
                        setImageFile(null);
                        setImagePreview(null);
                        setAiResult(null);
                        setAiError("");
                      }}
                      title="Xóa và chụp lại"
                      style={{
                        position: "absolute",
                        top: 8,
                        right: 8,
                        background: "rgba(0,0,0,0.65)",
                        border: "none",
                        borderRadius: "50%",
                        width: 30,
                        height: 30,
                        cursor: "pointer",
                        color: "#fff",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <X size={15} />
                    </button>
                  </div>

                  {aiError && <div style={{ color: T.brick, fontSize: 12, marginBottom: 8, textAlign: "center" }}>{aiError}</div>}

                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => {
                        setImageFile(null);
                        setImagePreview(null);
                        setAiResult(null);
                        setAiError("");
                      }}
                      disabled={aiLoading}
                      style={{
                        flex: 1,
                        padding: "11px 0",
                        borderRadius: 10,
                        border: `1px solid ${T.border}`,
                        background: T.card,
                        color: T.ink,
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: aiLoading ? "default" : "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 5,
                      }}
                    >
                      <RotateCcw size={15} /> Chụp lại
                    </button>
                    <button
                      type="button"
                      onClick={runAiParse}
                      disabled={aiLoading}
                      style={{
                        flex: 2,
                        padding: "11px 0",
                        borderRadius: 10,
                        border: "none",
                        background: aiLoading ? T.border : T.teal,
                        color: "#fff",
                        fontSize: 13,
                        fontWeight: 700,
                        cursor: aiLoading ? "default" : "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                      }}
                    >
                      {aiLoading ? (
                        <><Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> Đang phân tích...</>
                      ) : (
                        <><Wand2 size={16} /> Phân tích hóa đơn</>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ── AI Confirm Panel (shared across text/voice/image tabs) ── */}
          {aiResult && (
            <AiConfirmPanel
              aiResult={aiResult}
              editableTxs={editableTxs}
              setEditableTxs={setEditableTxs}
              splitPeople={splitPeople}
              setSplitPeople={setSplitPeople}
              saving={saving}
              onBack={() => setAiResult(null)}
              onSave={saveConfirmed}
            />
          )}

        </div>
      </div>
      <style>{`@keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }`}</style>
    </div>
  );
}

// ── AI Confirm Panel component ────────────────────────────────────────────────
function AiConfirmPanel({ aiResult, editableTxs, setEditableTxs, splitPeople, setSplitPeople, saving, onBack, onSave }) {
  const { groupExpense, rawSummary, confidence } = aiResult;
  const showSplit = groupExpense?.detected;

  function updateTx(idx, field, value) {
    setEditableTxs((prev) => prev.map((t, i) => i === idx ? { ...t, [field]: value } : t));
  }
  function removeTx(idx) {
    setEditableTxs((prev) => prev.filter((_, i) => i !== idx));
  }

  const confidenceColor = confidence === "high" ? T.teal : confidence === "medium" ? T.gold : T.brick;
  const confidenceLabel = confidence === "high" ? "Độ chính xác cao" : confidence === "medium" ? "Độ chính xác trung bình" : "Độ chính xác thấp — vui lòng kiểm tra";

  function handleSaveClick(splitMode) {
    onSave(splitMode);
  }

  return (
    <div>
      {/* Summary */}
      <div style={{ background: T.teal + "15", border: `1px solid ${T.teal}44`, borderRadius: 10, padding: "10px 12px", marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
          <Sparkles size={14} color={T.teal} />
          <span style={{ fontSize: 12, fontWeight: 700, color: T.teal }}>Kết quả AI</span>
          <span style={{ fontSize: 10, color: confidenceColor, marginLeft: "auto", fontWeight: 600 }}>● {confidenceLabel}</span>
        </div>
        {rawSummary && <div style={{ fontSize: 12, color: T.inkSoft, lineHeight: 1.4 }}>{rawSummary}</div>}
      </div>

      {/* Editable transaction list */}
      <div style={{ fontSize: 12, fontWeight: 600, color: T.tealDark, marginBottom: 8 }}>Giao dịch phát hiện được ({editableTxs.length})</div>
      {editableTxs.map((t, idx) => {
        const meta = catMeta(t.category);
        return (
          <div key={t._id} style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 10, padding: "10px 12px", marginBottom: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <IconBadge Icon={meta.Icon} color={meta.color} size={28} />
              <div style={{ flex: 1 }}>
                <input
                  value={t.note}
                  onChange={(e) => updateTx(idx, "note", e.target.value)}
                  style={{ width: "100%", fontSize: 12, fontWeight: 600, background: "transparent", border: "none", outline: "none", color: T.ink, padding: 0 }}
                />
                <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 2 }}>
                  <select
                    value={t.type}
                    onChange={(e) => updateTx(idx, "type", e.target.value)}
                    style={{ fontSize: 10, border: "none", background: "transparent", color: T.inkSoft, cursor: "pointer" }}
                  >
                    <option value="expense">Chi tiêu</option>
                    <option value="income">Thu nhập</option>
                  </select>
                  <select
                    value={t.category}
                    onChange={(e) => updateTx(idx, "category", e.target.value)}
                    style={{ fontSize: 10, border: "none", background: "transparent", color: T.inkSoft, cursor: "pointer" }}
                  >
                    {ALL_CATS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatThousands(t.amount)}
                  onChange={(e) => handleNumericChange(e, (_, num) => updateTx(idx, "amount", Math.max(0, num)))}
                  style={{ width: 90, fontSize: 13, fontWeight: 700, color: t.type === "income" ? T.teal : T.brick, textAlign: "right", border: `1px solid ${T.border}`, borderRadius: 6, padding: "3px 6px", background: T.paper }}
                />
                <div style={{ fontSize: 10, color: T.inkSoft, marginTop: 2 }}>đ</div>
              </div>
              <button onClick={() => removeTx(idx)} style={{ background: "none", border: "none", cursor: "pointer", color: T.inkSoft, padding: 2 }}>
                <X size={13} />
              </button>
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
              <input
                type="date" value={t.date}
                onChange={(e) => updateTx(idx, "date", e.target.value)}
                style={{ fontSize: 11, border: "none", background: "transparent", color: T.inkSoft, cursor: "pointer" }}
              />
              {t.type === "expense" && (
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <button
                    type="button"
                    onClick={() => updateTx(idx, "is_borrowing", !t.is_borrowing)}
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      padding: "2px 7px",
                      borderRadius: 99,
                      border: `1px solid ${t.is_borrowing ? "#EA580C" : T.border}`,
                      background: t.is_borrowing ? "#FFEDD5" : T.paper,
                      color: t.is_borrowing ? "#C2410C" : T.inkSoft,
                      cursor: "pointer",
                    }}
                  >
                    {t.is_borrowing ? "💳 Khoản vay mượn" : "+ Đánh dấu vay"}
                  </button>
                  {t.is_borrowing && (
                    <button
                      type="button"
                      onClick={() => updateTx(idx, "nature", t.nature === "want" ? "need" : "want")}
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        padding: "2px 7px",
                        borderRadius: 99,
                        border: `1px solid ${t.nature === "want" ? "#DDD6FE" : "#FED7AA"}`,
                        background: t.nature === "want" ? "#EDE9FE" : "#FFF7ED",
                        color: t.nature === "want" ? "#5B21B6" : "#C2410C",
                        cursor: "pointer",
                      }}
                    >
                      {t.nature === "want" ? "Vay · Mong muốn" : "Vay · Thiết yếu"}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}

      {/* Group split section */}
      {showSplit && (
        <div style={{ background: "#FFF6E0", border: `1px solid ${T.gold}66`, borderRadius: 10, padding: "10px 12px", marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
            <Users size={14} color={T.goldDark} />
            <span style={{ fontSize: 12, fontWeight: 700, color: T.goldDark }}>Gợi ý chia tiền nhóm</span>
          </div>
          <div style={{ fontSize: 11.5, color: T.inkSoft, marginBottom: 8 }}>{groupExpense.reason}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 12, color: T.ink }}>Số người:</span>
            <input
              type="number" min={1} max={20} value={splitPeople}
              onChange={(e) => setSplitPeople(Math.max(1, Number(e.target.value)))}
              style={{ width: 56, padding: "4px 8px", borderRadius: 6, border: `1px solid ${T.border}`, fontSize: 13, textAlign: "center" }}
            />
            <span style={{ fontSize: 12, color: T.inkSoft, flex: 1 }}>
              → Mỗi người: <strong style={{ color: T.tealDark }}>{fmtVND(Math.round(editableTxs.reduce((s, t) => s + t.amount, 0) / splitPeople))}</strong>
            </span>
          </div>
        </div>
      )}

      {/* Action buttons */}
      <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
        <button
          onClick={onBack}
          style={{ flex: 1, padding: "10px 0", borderRadius: 10, border: `1px solid ${T.border}`, background: T.card, fontSize: 13, cursor: "pointer", color: T.inkSoft }}
        >
          ← Sửa lại
        </button>
        {showSplit && (
          <button
            onClick={() => handleSaveClick(true)}
            disabled={saving || editableTxs.length === 0}
            style={{
              flex: 1.5, padding: "10px 0", borderRadius: 10, border: "none",
              background: saving ? T.border : T.gold, fontSize: 12, fontWeight: 700,
              cursor: saving || editableTxs.length === 0 ? "default" : "pointer", color: "#3A2A08",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 5,
            }}
          >
            {saving ? <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> : <Users size={14} />}
            Lưu (phần tôi)
          </button>
        )}
        <button
          onClick={() => handleSaveClick(false)}
          disabled={saving || editableTxs.length === 0}
          style={{
            flex: 2, padding: "10px 0", borderRadius: 10, border: "none",
            background: saving || editableTxs.length === 0 ? T.border : T.teal,
            fontSize: 13, fontWeight: 700,
            cursor: saving || editableTxs.length === 0 ? "default" : "pointer", color: "#fff",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 5,
          }}
        >
          {saving ? <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> : <CheckCircle2 size={14} />}
          {showSplit ? "Lưu toàn bộ" : "Lưu giao dịch"}
        </button>
      </div>
    </div>
  );
}

// ── Cài đặt (Chu kỳ ngân sách & Nhắc nhở ghi chép thông minh) ──────────────────
function SettingsModal({ userSettings, reminderSettings, taperingStatus = null, budgetAlertEnabled = true, onToggleBudgetAlert, onClose, onSave }) {
  const [payday, setPayday] = useState(userSettings?.payday_day || 1);

  const [remEnabled, setRemEnabled] = useState(Boolean(reminderSettings?.enabled));
  const [aiAutoAdjust, setAiAutoAdjust] = useState(reminderSettings?.ai_auto_adjust !== false);
  const [morningTime, setMorningTime] = useState(reminderSettings?.morning_time || "08:45");
  const [morningEnabled, setMorningEnabled] = useState(reminderSettings?.morning_enabled !== false);
  const [noonTime, setNoonTime] = useState(reminderSettings?.noon_time || "12:45");
  const [noonEnabled, setNoonEnabled] = useState(reminderSettings?.noon_enabled !== false);
  const [eveningTime, setEveningTime] = useState(reminderSettings?.evening_time || "19:45");
  const [eveningEnabled, setEveningEnabled] = useState(reminderSettings?.evening_enabled !== false);
  const [permError, setPermError] = useState("");

  async function handleToggleReminder(checked) {
    setPermError("");
    if (checked) {
      const perm = await requestNotificationPermission();
      if (perm === "unsupported") {
        setPermError("Trình duyệt hiện tại không hỗ trợ Web Notification.");
        setRemEnabled(false);
        return;
      }
      if (perm !== "granted") {
        setPermError("Bạn chưa cấp quyền thông báo trong trình duyệt.");
        setRemEnabled(false);
        return;
      }
    }
    setRemEnabled(checked);
  }

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(32, 48, 44, 0.7)", backdropFilter: "blur(3px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 10000, padding: 16 }}>
      <div style={{ width: "100%", maxWidth: 380, maxHeight: "88vh", overflowY: "auto", background: T.paper, borderRadius: 18, border: `1px solid ${T.border}`, padding: "20px 18px", boxShadow: "0 12px 32px rgba(0,0,0,0.25)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <ShieldCheck size={18} color={T.teal} />
            <span style={{ fontSize: 15, fontWeight: 700, fontFamily: "'Space Grotesk',sans-serif", color: T.tealDark }}>
              Cài đặt
            </span>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: T.inkSoft, padding: 2 }}>
            <X size={18} />
          </button>
        </div>

        <div style={{ fontSize: 12, color: T.inkSoft, marginBottom: 14, lineHeight: 1.4 }}>
          Cấu hình ngày bắt đầu chu kỳ ngân sách (mặc định ngày 01) và nhắc nhở ghi chép.
        </div>

        <div style={{ marginBottom: 14 }}>
          <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: T.ink, marginBottom: 4 }}>
            Ngày nhận tiền định kỳ:
          </label>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 12, color: T.inkSoft }}>Ngày</span>
            <input
              type="number"
              min={1}
              max={31}
              value={payday}
              onChange={(e) => setPayday(Math.min(31, Math.max(1, parseInt(e.target.value) || 1)))}
              style={{ width: 60, padding: "6px 8px", borderRadius: 8, border: `1px solid ${T.border}`, fontSize: 13, textAlign: "center", background: T.card }}
            />
            <span style={{ fontSize: 12, color: T.inkSoft }}>hàng tháng</span>
          </div>
          <div style={{ fontSize: 10.5, color: T.inkSoft, marginTop: 3 }}>
            (Ví dụ: Ngày 1 nhận tiền gia đình gửi, hoặc ngày 5 hàng tháng)
          </div>
        </div>

        {/* Mục tối giản: Nhắc nhở ghi chép thông minh */}
        <div style={{ borderTop: `1px dashed ${T.border}`, paddingTop: 12, marginBottom: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
            <Bell size={14} color={T.teal} />
            <span style={{ fontSize: 12.5, fontWeight: 700, color: T.tealDark }}>
              Nhắc nhở ghi chép khi bỏ lỡ
            </span>
          </div>
          {taperingStatus?.label && (
            <div style={{ fontSize: 11, color: T.teal, fontWeight: 600, marginBottom: 8 }}>
              {taperingStatus.label}
            </div>
          )}

          <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, fontSize: 12, color: T.ink, marginBottom: 8, cursor: "pointer" }}>
            <span>Thông báo cảnh báo ngưỡng ngân sách (75%, 90%, 100%)</span>
            <input
              type="checkbox"
              checked={budgetAlertEnabled}
              onChange={async (e) => {
                const checked = e.target.checked;
                if (checked) {
                  await requestNotificationPermission();
                }
                onToggleBudgetAlert?.(checked);
              }}
              style={{ accentColor: T.teal, width: 16, height: 16, cursor: "pointer", flexShrink: 0 }}
            />
          </label>

          <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, fontSize: 12, color: T.ink, marginBottom: 8, cursor: "pointer" }}>
            <span>Bật thông báo Web Notification (nhắc ghi chép)</span>
            <input
              type="checkbox"
              checked={remEnabled}
              onChange={(e) => handleToggleReminder(e.target.checked)}
              style={{ accentColor: T.teal, width: 16, height: 16, cursor: "pointer" }}
            />
          </label>

          {permError && (
            <div style={{ fontSize: 11, color: T.brick, marginBottom: 8 }}>{permError}</div>
          )}

          <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, fontSize: 12, color: T.ink, marginBottom: 10, cursor: "pointer" }}>
            <span>AI tự chỉnh giờ nhắc theo thói quen</span>
            <input
              type="checkbox"
              checked={aiAutoAdjust}
              onChange={(e) => setAiAutoAdjust(e.target.checked)}
              style={{ accentColor: T.teal, width: 16, height: 16, cursor: "pointer" }}
            />
          </label>

          <div style={{ fontSize: 11, color: T.inkSoft, marginBottom: 6 }}>
            Khung giờ nhắc dự phòng (chỉ gửi khi hôm qua chưa ghi):
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 }}>
            {[
              { label: "Sáng", enabled: morningEnabled, setEnabled: setMorningEnabled, time: morningTime, setTime: setMorningTime },
              { label: "Trưa", enabled: noonEnabled, setEnabled: setNoonEnabled, time: noonTime, setTime: setNoonTime },
              { label: "Tối", enabled: eveningEnabled, setEnabled: setEveningEnabled, time: eveningTime, setTime: setEveningTime },
            ].map((slot) => (
              <div key={slot.label} style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 8, padding: "6px 7px" }}>
                <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 11, fontWeight: 600, color: T.ink, marginBottom: 4, cursor: "pointer" }}>
                  <span>{slot.label}</span>
                  <input
                    type="checkbox"
                    checked={slot.enabled}
                    onChange={(e) => slot.setEnabled(e.target.checked)}
                    style={{ accentColor: T.teal, cursor: "pointer" }}
                  />
                </label>
                <input
                  type="time"
                  min="07:00"
                  max="22:29"
                  value={slot.time}
                  disabled={!slot.enabled}
                  onChange={(e) => slot.setTime(e.target.value)}
                  style={{
                    width: "100%",
                    fontSize: 11.5,
                    padding: "3px 4px",
                    borderRadius: 6,
                    border: `1px solid ${T.border}`,
                    background: slot.enabled ? T.paper : "#EAE6DA",
                    color: T.ink,
                  }}
                />
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <button
            onClick={onClose}
            style={{ flex: 1, padding: "9px 0", borderRadius: 8, border: `1px solid ${T.border}`, background: T.card, fontSize: 12.5, cursor: "pointer", color: T.inkSoft }}
          >
            Hủy
          </button>
          <button
            onClick={() =>
              onSave(
                { payday_day: payday, emergency_reserve: 0 },
                {
                  enabled: remEnabled,
                  ai_auto_adjust: aiAutoAdjust,
                  morning_time: morningTime,
                  morning_enabled: morningEnabled,
                  noon_time: noonTime,
                  noon_enabled: noonEnabled,
                  evening_time: eveningTime,
                  evening_enabled: eveningEnabled,
                }
              )
            }
            style={{ flex: 1.5, padding: "9px 0", borderRadius: 8, border: "none", background: T.teal, fontSize: 12.5, fontWeight: 600, color: "#fff", cursor: "pointer" }}
          >
            Lưu cài đặt
          </button>
        </div>
      </div>
    </div>
  );
}

