// ChatMicroProfiler — Câu hỏi tìm hiểu tự nhiên trong Chat (Contextual Micro-Profiling)
// Tích hợp trực tiếp vào luồng dữ liệu Chat với kỷ luật chống làm phiền (4-day cooldown)

import { upsertMemoryChip } from "./aiUserProfile";

const COOLDOWN_MS = 4 * 24 * 60 * 60 * 1000; // 4 ngày

/**
 * Kiểm tra xem tin nhắn người dùng có phải câu hỏi tính toán/tra cứu gấp không
 */
function isUrgentOrCalculationQuery(userText = "") {
  const t = String(userText || "").toLowerCase();
  if (!t) return false;
  const urgentPatterns = [
    /bao nhiêu/i,
    /còn lại/i,
    /tính hộ/i,
    /tính giúp/i,
    /chia tiền/i,
    /gấp/i,
    /khẩn/i,
    /hết bao/i,
    /đủ không/i,
    /tổng cộng/i,
  ];
  return urgentPatterns.some((rx) => rx.test(t));
}

/**
 * Ngân hàng chủ đề tìm hiểu có điều kiện:
 * Chỉ kích hoạt khi thông tin còn thiếu / "unknown" và chưa bị hỏi/bỏ qua gần đây.
 */
const TOPIC_BANK = [
  {
    key: "income_stability",
    isEligible: (profile, context) => {
      const hasIncomeTx = Boolean(context?.hasIncomeTransaction);
      return (
        profile?.chat_facts?.income_stability === "unknown" &&
        hasIncomeTx
      );
    },
    questionText:
      "À nhân tiện, khoản thu bạn vừa ghi thường về đều hằng tháng hay thay đổi tùy đợt vậy?",
    quickReplies: (topicKey) => [
      {
        id: `${topicKey}_fixed`,
        label: "Đều hằng tháng",
        topicKey,
        profilePatch: { income_stability: "fixed" },
        memoryChip: { key: "income_stability", label: "Thu nhập đều hằng tháng", source: "chat" },
      },
      {
        id: `${topicKey}_irregular`,
        label: "Không cố định",
        topicKey,
        profilePatch: { income_stability: "irregular" },
        memoryChip: { key: "income_stability", label: "Thu nhập không cố định", source: "chat" },
      },
      {
        id: `${topicKey}_skip`,
        label: "Để sau",
        topicKey,
        skip: true,
      },
    ],
  },
  {
    key: "leak_context",
    isEligible: (profile) => {
      const topLeak = profile?.derived_signals?.top_leak_category;
      const notes = profile?.chat_facts?.spending_context_notes || [];
      return Boolean(topLeak) && notes.length === 0;
    },
    questionText: (profile) => {
      const leak = profile?.derived_signals?.top_leak_category || "khoản chi nhỏ";
      return `Mình thấy tuần rồi bạn hay chi cho "${leak}" — thường là để chạy deadline học tập hay giao lưu bạn bè vậy?`;
    },
    quickReplies: (topicKey, profile) => {
      const leak = profile?.derived_signals?.top_leak_category || "Khoản nhỏ";
      return [
        {
          id: `${topicKey}_study`,
          label: "Học tập / Deadline",
          topicKey,
          profilePatch: { spending_context_note: `${leak}: chạy deadline/học tập` },
          memoryChip: { key: "leak_context", label: `${leak} để học/chạy deadline`, source: "chat" },
        },
        {
          id: `${topicKey}_social`,
          label: "Giao lưu bạn bè",
          topicKey,
          profilePatch: { spending_context_note: `${leak}: giao lưu bạn bè` },
          memoryChip: { key: "leak_context", label: `${leak} khi gặp bạn bè`, source: "chat" },
        },
        {
          id: `${topicKey}_skip`,
          label: "Để sau",
          topicKey,
          skip: true,
        },
      ];
    },
  },
  {
    key: "short_term_goal",
    isEligible: (profile) => {
      const cf = profile?.chat_facts || {};
      const ds = profile?.derived_signals || {};
      return (
        !cf.primary_goal_focus &&
        Number(ds.savings_jar_balance || 0) > 0 &&
        (!Array.isArray(ds.priority_wishlist) || ds.priority_wishlist.length === 0)
      );
    },
    questionText:
      "Thấy Hũ tiết kiệm của bạn đang có số dư rồi nè, kỳ này bạn đang nhắm tới dự định gì ưu tiên nhất vậy?",
    quickReplies: (topicKey) => [
      {
        id: `${topicKey}_device`,
        label: "Mua đồ học tập",
        topicKey,
        profilePatch: { primary_goal_focus: "Mua thiết bị / đồ học tập" },
        memoryChip: { key: "primary_goal", label: "Mục tiêu: Đồ học tập", source: "chat" },
      },
      {
        id: `${topicKey}_reserve`,
        label: "Quỹ dự phòng",
        topicKey,
        profilePatch: { primary_goal_focus: "Xây quỹ dự phòng an toàn" },
        memoryChip: { key: "primary_goal", label: "Mục tiêu: Quỹ dự phòng", source: "chat" },
      },
      {
        id: `${topicKey}_skip`,
        label: "Để sau",
        topicKey,
        skip: true,
      },
    ],
  },
];

/**
 * Quyết định có chèn câu hỏi tìm hiểu tự nhiên kèm quick_replies vào phản hồi Chat hay không.
 * Trả về { topicKey, questionText, quickReplies } hoặc null.
 */
export function evaluateMicroProfilingPrompt(profile, { lastUserText = "", transactions = [] } = {}) {
  if (!profile || profile.auto_learn_enabled === false) return null;

  // Không hỏi khi đang ở trạng thái cảnh báo 100%
  if (profile.derived_signals?.current_budget_tier === "100") return null;

  // Không hỏi khi người dùng đang hỏi gấp câu hỏi tính toán
  if (isUrgentOrCalculationQuery(lastUserText)) return null;

  // Kỷ luật Cooldown: tối đa 1 câu hỏi sau mỗi 4 ngày
  const lastAsked = Number(profile.micro_profiling_meta?.last_asked_at || 0);
  if (lastAsked > 0 && Date.now() - lastAsked < COOLDOWN_MS) {
    return null;
  }

  const askedSet = new Set(profile.micro_profiling_meta?.asked_topic_keys || []);
  const skippedSet = new Set(profile.micro_profiling_meta?.skipped_topic_keys || []);
  const hasIncomeTransaction = Array.isArray(transactions)
    ? transactions.some((t) => t.type === "income")
    : false;

  for (const topic of TOPIC_BANK) {
    if (askedSet.has(topic.key) || skippedSet.has(topic.key)) continue;
    if (topic.isEligible(profile, { hasIncomeTransaction })) {
      const questionText =
        typeof topic.questionText === "function"
          ? topic.questionText(profile)
          : topic.questionText;
      return {
        topicKey: topic.key,
        questionText,
        quickReplies: topic.quickReplies(topic.key, profile),
      };
    }
  }

  return null;
}

/**
 * Xử lý khi người dùng chạm 1 nút quick_reply trong Chat
 */
export function applyQuickReplySelection(profile, replyOption) {
  const now = Date.now();
  const meta = profile.micro_profiling_meta || {
    last_asked_at: null,
    asked_topic_keys: [],
    skipped_topic_keys: [],
  };

  if (replyOption.skip) {
    const skipped = [...new Set([...(meta.skipped_topic_keys || []), replyOption.topicKey])];
    return {
      updatedProfile: {
        ...profile,
        micro_profiling_meta: {
          ...meta,
          last_asked_at: now,
          skipped_topic_keys: skipped,
        },
      },
      confirmationText: "Ok bạn, khi nào tiện mình trao đổi tiếp nhé!",
    };
  }

  const patch = replyOption.profilePatch || {};
  const nextChatFacts = { ...(profile.chat_facts || {}) };

  if (patch.income_stability) {
    nextChatFacts.income_stability = patch.income_stability;
  }
  if (patch.primary_goal_focus) {
    nextChatFacts.primary_goal_focus = patch.primary_goal_focus;
  }
  if (patch.spending_context_note) {
    const prevNotes = Array.isArray(nextChatFacts.spending_context_notes)
      ? nextChatFacts.spending_context_notes
      : [];
    nextChatFacts.spending_context_notes = [
      patch.spending_context_note,
      ...prevNotes.filter((n) => n !== patch.spending_context_note),
    ].slice(0, 3);
  }

  const asked = [...new Set([...(meta.asked_topic_keys || []), replyOption.topicKey])];
  let updated = {
    ...profile,
    chat_facts: nextChatFacts,
    micro_profiling_meta: {
      ...meta,
      last_asked_at: now,
      asked_topic_keys: asked,
    },
  };

  if (replyOption.memoryChip) {
    updated = upsertMemoryChip(updated, replyOption.memoryChip);
  }

  const confirmationMap = {
    income_stability: "Mình đã ghi nhớ nhịp thu nhập của bạn để chia hạn mức sát thực tế hơn nhé.",
    leak_context: "Hiểu rồi! Mình đã lưu bối cảnh chi này để gợi ý cân đối hợp lý hơn cho bạn.",
    short_term_goal: "Tuyệt quá, mình đã ghi nhớ mục tiêu kỳ này để đồng hành cùng Hũ tiết kiệm của bạn!",
  };

  return {
    updatedProfile: updated,
    confirmationText:
      confirmationMap[replyOption.topicKey] || "Cảm ơn bạn, mình đã ghi nhớ thông tin này rồi!",
  };
}
