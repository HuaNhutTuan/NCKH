// Proactive Just-in-Time Education (JITE) Engine cho Trợ lý Tuấn
// Chuẩn 7 chủ đề OECD/INFE, hàng rào chống làm phiền (Zero-Friction UX), đồng bộ 2 chiều với trang Học tập.

import { OECD_TOPICS, getTopicById } from "../data/oecdCurriculum.js";
import { getTodayVN, getMondayOfWeek, addDaysYMD, normalizeTxDate } from "./weeklyReport.js";
import { getDaysRemaining, diffDays } from "./savingsGoals.js";

const ANALYTICS_STORAGE_PREFIX = "edufin_learning_and_jite_analytics_v1_";

export const JITE_GUARDRAIL_MS = {
  TX_SPACING: 3 * 60 * 1000,         // 3 phút giữa các lần lưu giao dịch
  GLOBAL_BUBBLE: 48 * 60 * 60 * 1000, // 48 giờ / 1 bong bóng chủ động
  TOPIC_COOLDOWN: 7 * 24 * 60 * 60 * 1000, // 7 ngày không lặp lại cùng 1 chủ đề
  SILENT_MODE: 7 * 24 * 60 * 60 * 1000,    // 7 ngày chế độ im lặng nếu tắt × hoặc bỏ qua 2 lần liên tiếp
};

const fmtVND = (n) => Math.round(Number(n) || 0).toLocaleString("vi-VN");

function getEssentialBudgetRatio(budgetPlan) {
  const method = budgetPlan?.method || "method2_60_10_5_5_20";
  const alloc = budgetPlan?.allocations || {};
  if (method === "method1_priority") return (Number(alloc.living) || 70) / 100;
  if (method === "method3_need_want_save") return (Number(alloc.need) || 65) / 100;
  return (Number(alloc.essential) || 60) / 100;
}

export function createDefaultJiteAnalytics() {
  const topics = {};
  for (const t of OECD_TOPICS) {
    topics[String(t.id)] = {
      topic_id: t.id,
      title: t.title,
      completed: false,
      completed_via: null, // "learn_tab" | "jite_assistant" | null
      completed_at: null,
      jite_summary: null,
      triggered_count: 0,
      opened_count: 0,
      completed_count: 0,
      last_triggered_at: null,
    };
  }
  return {
    total_topics: 7,
    completed_count: 0,
    completion_percent: 0,
    completed_via_learn_tab_count: 0,
    completed_via_jite_count: 0,
    topics,
    fatigue_guardrails: {
      last_tx_saved_at: null,
      last_bubble_shown_at: null,
      consecutive_ignored_count: 0,
      silent_until: null,
      consecutive_savings_prompt_skips: 0,
      jar_1m_milestone_triggered: false,
    },
    updated_at: null,
  };
}

export function recomputeJiteAnalyticsSummary(raw) {
  const base = createDefaultJiteAnalytics();
  const mergedTopics = { ...base.topics };
  const rawTopics = raw?.topics || {};

  for (const t of OECD_TOPICS) {
    const k = String(t.id);
    const item = rawTopics[k] || {};
    mergedTopics[k] = {
      ...base.topics[k],
      ...item,
      topic_id: t.id,
      title: t.title,
      completed: Boolean(item.completed),
      completed_via: item.completed ? (item.completed_via || "learn_tab") : null,
      completed_at: item.completed_at || null,
      jite_summary: item.jite_summary || null,
      triggered_count: Math.max(0, Number(item.triggered_count) || 0),
      opened_count: Math.max(0, Number(item.opened_count) || 0),
      completed_count: Math.max(0, Number(item.completed_count) || 0),
      last_triggered_at: item.last_triggered_at ? Number(item.last_triggered_at) : null,
    };
  }

  const list = Object.values(mergedTopics);
  const completedCount = list.filter((x) => x.completed).length;
  const viaJiteCount = list.filter((x) => x.completed && x.completed_via === "jite_assistant").length;
  const viaLearnCount = list.filter((x) => x.completed && x.completed_via !== "jite_assistant").length;

  const rawFg = raw?.fatigue_guardrails || {};
  return {
    total_topics: 7,
    completed_count: completedCount,
    completion_percent: Math.round((completedCount / 7) * 100),
    completed_via_learn_tab_count: viaLearnCount,
    completed_via_jite_count: viaJiteCount,
    topics: mergedTopics,
    fatigue_guardrails: {
      last_tx_saved_at: rawFg.last_tx_saved_at ? Number(rawFg.last_tx_saved_at) : null,
      last_bubble_shown_at: rawFg.last_bubble_shown_at ? Number(rawFg.last_bubble_shown_at) : null,
      consecutive_ignored_count: Math.max(0, Number(rawFg.consecutive_ignored_count) || 0),
      silent_until: rawFg.silent_until ? Number(rawFg.silent_until) : null,
      consecutive_savings_prompt_skips: Math.max(0, Number(rawFg.consecutive_savings_prompt_skips) || 0),
      jar_1m_milestone_triggered: Boolean(rawFg.jar_1m_milestone_triggered),
    },
    updated_at: raw?.updated_at || new Date().toISOString(),
  };
}

export function loadJiteAnalytics(userId) {
  try {
    const raw = localStorage.getItem(`${ANALYTICS_STORAGE_PREFIX}${userId || "anon"}`);
    if (!raw) return createDefaultJiteAnalytics();
    return recomputeJiteAnalyticsSummary(JSON.parse(raw));
  } catch {
    return createDefaultJiteAnalytics();
  }
}

export function saveJiteAnalytics(userId, analytics) {
  const normalized = recomputeJiteAnalyticsSummary({
    ...analytics,
    updated_at: new Date().toISOString(),
  });
  try {
    localStorage.setItem(`${ANALYTICS_STORAGE_PREFIX}${userId || "anon"}`, JSON.stringify(normalized));
  } catch {}
  return normalized;
}

/**
 * Đánh dấu hoàn thành 1 chủ đề (đồng bộ 2 chiều: từ Học tập hoặc từ Trợ lý Tuấn)
 */
export function markTopicCompletedInAnalytics(analytics, topicId, { via = "learn_tab", jiteSummary = null, contextLabel = null } = {}) {
  const base = recomputeJiteAnalyticsSummary(analytics);
  const k = String(topicId);
  const cur = base.topics[k];
  if (!cur) return base;

  const nowISO = new Date().toISOString();
  const nextTopic = { ...cur };

  if (via === "jite_assistant") {
    nextTopic.completed_count = (cur.completed_count || 0) + 1;
    if (jiteSummary) {
      nextTopic.jite_summary = {
        text: jiteSummary,
        contextLabel: contextLabel || cur.title,
        savedAt: nowISO,
      };
    }
    if (!cur.completed) {
      nextTopic.completed = true;
      nextTopic.completed_via = "jite_assistant";
      nextTopic.completed_at = nowISO;
    }
  } else {
    if (!cur.completed) {
      nextTopic.completed = true;
      nextTopic.completed_via = "learn_tab";
      nextTopic.completed_at = nowISO;
    }
  }

  return recomputeJiteAnalyticsSummary({
    ...base,
    topics: {
      ...base.topics,
      [k]: nextTopic,
    },
  });
}

// -----------------------------------------------------------------------------
// Xây dựng nội dung Bong bóng 6s + Mở đầu tình huống + Quick-Reply Chips
// -----------------------------------------------------------------------------
function buildTopicPayload(topicId, matchDetail, isAlreadyCompleted) {
  const topic = getTopicById(topicId);
  const amt = Math.max(0, Number(matchDetail?.amount) || 0);
  const amtText = amt > 0 ? fmtVND(amt) : "này";
  const reviewPrefix = isAlreadyCompleted
    ? "Bạn đã học bài này rồi, áp dụng ngay vào khoản vừa nhập nhé! "
    : "";

  switch (Number(topicId)) {
    case 1: {
      const bubbleText = "Khoản tiền để yên không sinh lời sẽ giảm sức mua theo thời gian, Tuấn chỉ cách tối ưu nhé?";
      const ctxDesc = matchDetail?.goalName
        ? `Quỹ trung hạn "${matchDetail.goalName}" (${matchDetail.daysRemaining || ">180"} ngày)`
        : amt > 0
        ? `khoản tiền ${amtText}đ đang nằm yên`
        : "khoản tiền chưa được phân bổ";
      return {
        topicId: 1,
        topicTitle: topic.title,
        bubbleText,
        contextSnapshot: ctxDesc,
        openingText: `${reviewPrefix}Tuấn nhận thấy bạn đang có ${ctxDesc}. Theo nguyên tắc Giá trị thời gian của tiền, 1 đồng hôm nay giá trị hơn 1 đồng ngày mai vì có thể sinh lời và tránh trượt giá. Bạn muốn mình gợi ý hướng phân bổ nào?`,
        quickReplies: [
          {
            id: "jite_t1_split",
            isJiteReply: true,
            topicId: 1,
            label: "Chỉ mình cách chia 15–20% ngay",
            contextLabel: ctxDesc,
            lessonSummary: `Đã trao đổi với Tuấn về ${ctxDesc}: áp dụng tách 15–20% vào Hũ tiết kiệm / Quỹ trung hạn ngay khi có nguồn thu để tránh mất chi phí cơ hội.`,
            followUpText: `Rất chuẩn! Với ${ctxDesc}, bạn chỉ cần trích ngay 15–20% (${amt > 0 ? `${fmtVND(amt * 0.2)}đ` : "khoản cố định"}) sang Hũ tiết kiệm hoặc Quỹ mục tiêu trung hạn ngay lúc nhận tiền, phần còn lại mới dùng cho chi tiêu hằng ngày.\n\n✅ Đã ghi nhận hoàn thành Chủ đề 1 trên trang Học tập!`,
          },
          {
            id: "jite_t1_why",
            isJiteReply: true,
            topicId: 1,
            label: "Vì sao để yên lại mất sức mua?",
            contextLabel: ctxDesc,
            lessonSummary: `Đã tìm hiểu cùng Tuấn vì sao tiền nằm yên 0% lãi suất bị giảm sức mua theo thời gian (${ctxDesc}).`,
            followUpText: `Khi tiền nằm yên trong ví hoặc tài khoản thanh toán (~0,1–0,5%/năm), trong khi giá sinh hoạt tăng trung bình 3–4%/năm, sức mua thực tế sẽ giảm dần — đồng thời rất dễ bị tiêu vặt ăn mòn.\n\n✅ Đã ghi nhận hoàn thành Chủ đề 1 trên trang Học tập!`,
          },
        ],
      };
    }

    case 2: {
      const bubbleAmountPart = amt > 0 ? `${amtText}đ` : "[này]";
      const bubbleText = amt > 0
        ? `Khoản ${amtText}đ này tính lãi đơn hay có phí ẩn ra sao? Tuấn kiểm tra nhanh giúp bạn nhé?`
        : "Khoản vay/trả góp này tính lãi đơn hay có phí ẩn ra sao? Tuấn kiểm tra nhanh nhé?";
      const ctxDesc = matchDetail?.goalName
        ? `Quỹ ngắn hạn "${matchDetail.goalName}" (${matchDetail.daysRemaining} ngày)`
        : amt > 0
        ? `khoản ${amtText}đ (${matchDetail?.note || "vay/trả góp"})`
        : `giao dịch "${matchDetail?.note || "vay/trả góp"}"`;
      const estSimpleInterest = amt > 0 ? Math.round(amt * 0.015 * 6) : 90000;
      return {
        topicId: 2,
        topicTitle: topic.title,
        bubbleText,
        contextSnapshot: ctxDesc,
        openingText: `${reviewPrefix}Về ${ctxDesc}, nhiều gói vay hoặc trả góp '0%' thường tính lãi đơn trên gốc ban đầu hoặc kèm phí chuyển đổi 2–5%. Bạn muốn Tuấn bóc tách phần nào trước?`,
        quickReplies: [
          {
            id: "jite_t2_hidden_fee",
            isJiteReply: true,
            topicId: 2,
            label: "Kiểm tra bẫy phí ẩn 0%",
            contextLabel: ctxDesc,
            lessonSummary: `Đã cùng Tuấn kiểm tra phí ẩn trả góp và cách tính lãi thực tế cho ${ctxDesc}.`,
            followUpText: `Lưu ý quan trọng với ${ctxDesc}: dù quảng cáo 0% lãi, nếu có phí chuyển đổi 3–4% hoặc phí quản lý hằng tháng thì chi phí thực tế vẫn đội lên đáng kể. Với lãi đơn 1,5%/tháng trong 6 tháng trên ${bubbleAmountPart}, tiền lãi đã khoảng ${fmtVND(estSimpleInterest)}đ.\n\n✅ Đã ghi nhận hoàn thành Chủ đề 2 trên trang Học tập!`,
          },
          {
            id: "jite_t2_short_term",
            isJiteReply: true,
            topicId: 2,
            label: "So sánh lãi đơn & dư nợ giảm dần",
            contextLabel: ctxDesc,
            lessonSummary: `Đã nắm cách phân biệt lãi đơn cố định trên gốc ban đầu và dư nợ giảm dần qua ${ctxDesc}.`,
            followUpText: `Lãi đơn trên dư nợ gốc ban đầu luôn tính lãi trên 100% số tiền vay suốt kỳ hạn, nên tổng lãi thực cao gần gấp đôi so với dư nợ giảm dần. Khi gửi tiết kiệm ngắn hạn (≤180 ngày) cũng ưu tiên kỳ hạn rõ ràng để hưởng trọn lãi.\n\n✅ Đã ghi nhận hoàn thành Chủ đề 2 trên trang Học tập!`,
          },
        ],
      };
    }

    case 3: {
      const baseAmt = amt > 0 ? amt : 200000;
      const yearlyCompound = Math.round(baseAmt * 12 * 1.032); // Tích lũy đều mỗi tháng ~6%/năm
      const bubbleText = amt > 0
        ? `Số tiền ${amtText}đ này nếu tái tích lũy đều đặn sẽ sinh lãi kép bao nhiêu sau 1 năm nhỉ?`
        : "Số tiền tiết kiệm này nếu tái tích lũy đều đặn sẽ sinh lãi kép bao nhiêu sau 1 năm nhỉ?";
      const ctxDesc = matchDetail?.reasonLabel || `khoản tái tích lũy ${fmtVND(baseAmt)}đ`;
      return {
        topicId: 3,
        topicTitle: topic.title,
        bubbleText,
        contextSnapshot: ctxDesc,
        openingText: `${reviewPrefix}Tuấn ghi nhận tín hiệu tích cực từ ${ctxDesc}. Nếu bạn duy trì đều đặn mức ${fmtVND(baseAmt)}đ/tháng với lãi suất 6%/năm ghép lãi hàng tháng, sau 1 năm gốc 12 tháng (${fmtVND(baseAmt * 12)}đ) sẽ thành khoảng ${fmtVND(yearlyCompound)}đ nhờ lãi kép. Bạn muốn thử góc nhìn nào?`,
        quickReplies: [
          {
            id: "jite_t3_calc",
            isJiteReply: true,
            topicId: 3,
            label: "Xem hiệu ứng sau 3 năm",
            contextLabel: ctxDesc,
            lessonSummary: `Đã tính sức mạnh lãi kép với Tuấn từ ${ctxDesc}: tái tích lũy ${fmtVND(baseAmt)}đ/tháng giúp tiền lãi tự sinh thêm lãi theo hàm mũ.`,
            followUpText: `Nếu giữ nhịp ${fmtVND(baseAmt)}đ/tháng trong 3 năm ở mức 6%/năm, tổng gốc là ${fmtVND(baseAmt * 36)}đ nhưng nhờ lãi kép (lãi nhập gốc mỗi kỳ), số dư thực nhận lên tới khoảng ${fmtVND(baseAmt * 36 * 1.095)}đ — phần chênh lệch tăng nhanh hơn hẳn ở năm thứ 2 và 3!\n\n✅ Đã ghi nhận hoàn thành Chủ đề 3 trên trang Học tập!`,
          },
          {
            id: "jite_t3_habit",
            isJiteReply: true,
            topicId: 3,
            label: "Cách giữ nhịp tái tích lũy",
            contextLabel: ctxDesc,
            lessonSummary: `Đã trao đổi chiến lược giữ nhịp tích lũy đều và giảm chi Mong muốn lặp lại (${ctxDesc}).`,
            followUpText: `Bí quyết của lãi kép là tính đều đặn: chỉ cần chuyển 1–2 khoản chi nhóm Mong muốn mỗi tuần sang Hũ tiết kiệm hoặc Quỹ trung hạn, bạn đã nuôi dưỡng được vốn gốc tăng liên tục.\n\n✅ Đã ghi nhận hoàn thành Chủ đề 3 trên trang Học tập!`,
          },
        ],
      };
    }

    case 4: {
      const bubbleText = "Mức sinh lời cao luôn đi kèm rủi ro tương xứng — Tuấn phân tích nhanh lựa chọn này giúp bạn nhé?";
      const ctxDesc = matchDetail?.label || (amt > 0 ? `Hũ tiết kiệm vượt mốc ${fmtVND(amt)}đ` : "lựa chọn đầu tư/tích lũy mới");
      return {
        topicId: 4,
        topicTitle: topic.title,
        bubbleText,
        contextSnapshot: ctxDesc,
        openingText: `${reviewPrefix}Chúc mừng hoặc lưu ý bạn về ${ctxDesc}! Nguyên tắc vàng trong tài chính là Lợi nhuận kỳ vọng cao luôn đi kèm Rủi ro tương xứng. Bạn muốn Tuấn rà soát điều gì cho tình huống này?`,
        quickReplies: [
          {
            id: "jite_t4_check",
            isJiteReply: true,
            topicId: 4,
            label: "Kiểm tra mức độ an toàn vốn",
            contextLabel: ctxDesc,
            lessonSummary: `Đã phân tích cân bằng Rủi ro – Lợi nhuận với Tuấn cho tình huống: ${ctxDesc}.`,
            followUpText: `Với sinh viên, lớp tiền đầu tiên (như khi Hũ tiết kiệm vừa vượt 1.000.000đ) nên ưu tiên giữ an toàn trong Quỹ dự phòng hoặc kênh ít biến động. Tuyệt đối tránh các lời mời 'lãi cao 3–10%/tháng, không rủi ro' vì trái quy luật thị trường.\n\n✅ Đã ghi nhận hoàn thành Chủ đề 4 trên trang Học tập!`,
          },
          {
            id: "jite_t4_rule",
            isJiteReply: true,
            topicId: 4,
            label: "Nguyên tắc trích vốn thử nghiệm",
            contextLabel: ctxDesc,
            lessonSummary: `Đã học quy tắc chỉ dùng vốn nhàn rỗi thực sự và bảo toàn tiền sinh hoạt/học phí (${ctxDesc}).`,
            followUpText: `Nếu muốn tìm hiểu đầu tư sinh lời, chỉ trích phần tiền nhàn rỗi thực sự mà nếu giảm giá ngắn hạn cũng KHÔNG ảnh hưởng tiền ăn, tiền trọ hay học phí của bạn.\n\n✅ Đã ghi nhận hoàn thành Chủ đề 4 trên trang Học tập!`,
          },
        ],
      };
    }

    case 5: {
      const bubbleText = "Cùng khoản chi quen thuộc nhưng giá nhích lên rồi — Tuấn giải thích nhanh về lạm phát nhé?";
      const ctxDesc = matchDetail?.diffPct
        ? `khoản ${matchDetail.catLabel || "Thiết yếu"} (${fmtVND(amt)}đ, cao hơn ~${matchDetail.diffPct}% TB 14 ngày)`
        : `khoản chi "${matchDetail?.note || "tăng giá"}" (${fmtVND(amt)}đ)`;
      return {
        topicId: 5,
        topicTitle: topic.title,
        bubbleText,
        contextSnapshot: ctxDesc,
        openingText: `${reviewPrefix}Tuấn để ý ${ctxDesc}. Khi nhiều mặt hàng thiết yếu cùng tăng giá liên tục, kinh tế học gọi đó là Lạm phát (đo bằng chỉ số CPI). Theo bạn điều này nên được hiểu thế nào?`,
        quickReplies: [
          {
            id: "jite_t5_cpi",
            isJiteReply: true,
            topicId: 5,
            label: "Phân biệt tăng giá cục bộ & lạm phát",
            contextLabel: ctxDesc,
            lessonSummary: `Đã phân biệt tăng giá cục bộ 1 lần và xu hướng lạm phát CPI qua ${ctxDesc}.`,
            followUpText: `Một bữa ăn đắt hơn 10–15% có thể do đổi quán hoặc phụ thu nhất thời. Chỉ khi rổ hàng hóa thiết yếu (ăn uống, đi lại, điện nước) đồng loạt thiết lập mặt bằng giá mới liên tục thì đó mới là lạm phát làm giảm sức mua tiền.\n\n✅ Đã ghi nhận hoàn thành Chủ đề 5 trên trang Học tập!`,
          },
          {
            id: "jite_t5_track",
            isJiteReply: true,
            topicId: 5,
            label: "Theo dõi giá thiết yếu thế nào?",
            contextLabel: ctxDesc,
            lessonSummary: `Đã trao đổi cách theo dõi biến động chi phí thiết yếu 14 ngày để nhận diện sớm áp lực giá (${ctxDesc}).`,
            followUpText: `Việc ghi chép đều trên EduFin giúp bạn phát hiện ngay khi đơn giá thiết yếu tăng >10% so với 14 ngày trước, từ đó chủ động điều chỉnh quán ăn/lịch đi lại trước khi bị hụt ngân sách cuối tháng.\n\n✅ Đã ghi nhận hoàn thành Chủ đề 5 trên trang Học tập!`,
          },
        ],
      };
    }

    case 6: {
      const bubbleText = "Chi phí sinh hoạt tăng đang thu hẹp sức mua trợ cấp của bạn, Tuấn gợi ý cách cân đối lại nhé?";
      const ctxDesc = matchDetail?.deductionName
        ? `Khấu trừ ảo "${matchDetail.deductionName}" thực trả ${fmtVND(matchDetail.actualAmount)}đ vượt trần ${fmtVND(matchDetail.expectedAmount)}đ`
        : `nhóm Thiết yếu đã chạm ${matchDetail?.essentialPct || 80}% ngân sách kỳ này`;
      return {
        topicId: 6,
        topicTitle: topic.title,
        bubbleText,
        contextSnapshot: ctxDesc,
        openingText: `${reviewPrefix}Tuấn thấy ${ctxDesc} trong khi nguồn trợ cấp/thu nhập kỳ này cố định. Đây là tác động trực tiếp của lạm phát làm thu hẹp sức mua thực tế. Bạn muốn Tuấn gợi ý cách xử lý ngay không?`,
        quickReplies: [
          {
            id: "jite_t6_rebalance",
            isJiteReply: true,
            topicId: 6,
            label: "Cách cân đối lại Hạn mức ngày",
            contextLabel: ctxDesc,
            lessonSummary: `Đã cùng Tuấn lên phương án cân đối lại ngân sách khi sức mua trợ cấp bị thu hẹp (${ctxDesc}).`,
            followUpText: `Để không bị cháy túi cuối tháng: (1) Cập nhật lại mức trần Khấu trừ ảo sát hóa đơn thực tế cho kỳ sau; (2) Tạm siết nhẹ nhóm Mong muốn tuần này để bù phần thiết yếu tăng thêm mà không đụng vào Hũ tiết kiệm hay đi vay.\n\n✅ Đã ghi nhận hoàn thành Chủ đề 6 trên trang Học tập!`,
          },
          {
            id: "jite_t6_purchasing_power",
            isJiteReply: true,
            topicId: 6,
            label: "Hiểu tác động lên trợ cấp cố định",
            contextLabel: ctxDesc,
            lessonSummary: `Đã nắm tác động của chi phí sinh hoạt tăng lên trợ cấp cố định qua tình huống ${ctxDesc}.`,
            followUpText: `Khi trợ cấp cố định nhưng hóa đơn thiết yếu nhích lên, tỷ trọng Thiết yếu sẽ lấn sang phần tiết kiệm. Nhận diện sớm ở mốc 80% giúp bạn xoay chuyển trước khi chạm trần 100%.\n\n✅ Đã ghi nhận hoàn thành Chủ đề 6 trên trang Học tập!`,
          },
        ],
      };
    }

    case 7:
    default: {
      const bubbleText = "Bạn đang dồn toàn bộ nguồn lực vào một chỗ rồi — xem cách chia nhỏ rủi ro với Tuấn nhé?";
      const ctxDesc = matchDetail?.reasonLabel || "cơ cấu Hũ tiết kiệm và Quỹ mục tiêu hiện tại";
      return {
        topicId: 7,
        topicTitle: topic.title,
        bubbleText,
        contextSnapshot: ctxDesc,
        openingText: `${reviewPrefix}Qua ${ctxDesc}, bạn đang tập trung toàn bộ nguồn lực mà chưa có lớp đệm Dự phòng / Quỹ khẩn cấp riêng. Nguyên tắc Đa dạng hóa rủi ro khuyên không 'bỏ hết trứng vào một giỏ'. Bạn muốn xem cách chia lại an toàn chứ?`,
        quickReplies: [
          {
            id: "jite_t7_split",
            isJiteReply: true,
            topicId: 7,
            label: "Xem tỷ lệ tách Quỹ khẩn cấp",
            contextLabel: ctxDesc,
            lessonSummary: `Đã học cách đa dạng hóa Hũ tiết kiệm với Tuấn (${ctxDesc}): giữ 20–30% làm Dự phòng tự do / Quỹ khẩn cấp.`,
            followUpText: `Cách đơn giản nhất: hãy giữ lại khoảng 20–30% Hũ tiết kiệm ở ngăn Dự phòng tự do hoặc tạo riêng 1 'Quỹ khẩn cấp' nhỏ. Nhờ vậy, nếu gặp việc đột xuất như sửa xe/y tế, bạn không phải phá vỡ Quỹ mục tiêu đang theo đuổi.\n\n✅ Đã ghi nhận hoàn thành Chủ đề 7 trên trang Học tập!`,
          },
          {
            id: "jite_t7_why",
            isJiteReply: true,
            topicId: 7,
            label: "Tại sao 1 mục tiêu lại rủi ro?",
            contextLabel: ctxDesc,
            lessonSummary: `Đã hiểu rủi ro khi dồn 100% tiền vào 1 giỏ mục tiêu mà thiếu quỹ dự phòng (${ctxDesc}).`,
            followUpText: `Khi Dự phòng tự do = 0đ và chưa có Quỹ khẩn cấp, chỉ một sự cố nhỏ cũng có thể buộc bạn rút non quỹ mục tiêu hoặc đi vay nóng. Chia đa tầng giúp kế hoạch tài chính đứng vững hơn nhiều.\n\n✅ Đã ghi nhận hoàn thành Chủ đề 7 trên trang Học tập!`,
          },
        ],
      };
    }
  }
}

// -----------------------------------------------------------------------------
// Bộ định tuyến kích hoạt đa điểm chạm 7 chủ đề (Multi-Signal Trigger Engine)
// -----------------------------------------------------------------------------
export function evaluateJiteTriggers(eventContext = {}, userState = {}) {
  const now = Number(eventContext.now) || Date.now();
  const todayVN = getTodayVN();
  const monthPrefix = todayVN.slice(0, 7);
  const weekStart = getMondayOfWeek(todayVN);
  const weekEnd = addDaysYMD(weekStart, 6);

  const transactions = Array.isArray(userState.transactions) ? userState.transactions : [];
  const savingsJar = userState.savingsJar || { balance: 0, allocated_total: 0, free_reserve: 0, history: [] };
  const savingsGoals = Array.isArray(userState.savingsGoals) ? userState.savingsGoals : [];
  const budgetPlan = userState.budgetPlan || { total_budget: 0 };
  const aiUserProfile = userState.aiUserProfile || {};
  const analytics = recomputeJiteAnalyticsSummary(userState.analytics);
  const learningProgress = userState.learningProgress || analytics.topics || {};
  const fg = analytics.fatigue_guardrails;

  const bypassGuardrails = Boolean(eventContext.bypassGuardrails);
  const forceTopicId = eventContext.forceTopicId ? Number(eventContext.forceTopicId) : null;

  // Chế độ TestSandbox: Cho phép kích hoạt thẳng 1 trong 7 chủ đề, bỏ qua 48h/3p/7ngày
  if (forceTopicId && forceTopicId >= 1 && forceTopicId <= 7) {
    const isCompleted = Boolean(learningProgress[String(forceTopicId)]?.completed);
    const sampleDetail = {
      amount: eventContext.sampleAmount || (forceTopicId === 2 ? 450000 : forceTopicId === 3 ? 300000 : 500000),
      note: "Giao dịch kiểm thử JITE",
      goalName: "Quỹ thử nghiệm",
      daysRemaining: forceTopicId === 2 ? 90 : 240,
      diffPct: 15,
      catLabel: "Ăn uống",
      deductionName: "Tiền điện",
      actualAmount: 420000,
      expectedAmount: 350000,
      essentialPct: 84,
      reasonLabel: "kiểm thử phân bổ 100% vào 1 mục tiêu",
    };
    const payload = buildTopicPayload(forceTopicId, sampleDetail, isCompleted);
    return {
      triggered: true,
      mode: "bubble",
      isReview: isCompleted,
      matchedTopics: [{ topicId: forceTopicId, branch: "Sandbox", detail: sampleDetail }],
      ...payload,
    };
  }

  const eventType = eventContext.eventType || "background_check";
  const tx = eventContext.transaction || null;
  const txNote = String(tx?.note || "").toLowerCase();
  const txAmt = Math.max(0, Number(tx?.amount) || 0);
  const goal = eventContext.goal || null;
  const goalName = String(goal?.name || "").toLowerCase();

  const matches = [];

  // ── CHỦ ĐỀ 1: Giá trị thời gian của tiền (Time value of money)
  {
    const depositHistory = (savingsJar.history || []).filter((h) => h.type === "deposit");
    const idleLargeIncome = transactions.find((t) => {
      if (t.type !== "income" || Number(t.amount) < 500000) return false;
      const d = normalizeTxDate(t.transaction_date || t.date);
      if (!d || diffDays(d, todayVN) < 4) return false;
      const hasDepositAfter = depositHistory.some((h) => {
        const hd = normalizeTxDate(h.created_at);
        return hd && hd >= d;
      });
      return !hasDepositAfter;
    });

    const goalDays = goal
      ? goal.daysRemaining ?? getDaysRemaining(goal.deadline, todayVN)
      : 0;
    const isMediumGoalCreated =
      eventType === "goal_created" &&
      (goal?.term_type === "medium" || goalDays > 180);

    const skippedTwice =
      (eventType === "savings_prompt_skipped" || eventType === "background_check") &&
      Number(fg.consecutive_savings_prompt_skips || 0) >= 2;

    if (idleLargeIncome) {
      matches.push({
        topicId: 1,
        branch: "1A_idle_income_4d",
        detail: { amount: Number(idleLargeIncome.amount), note: idleLargeIncome.note },
      });
    } else if (skippedTwice) {
      matches.push({
        topicId: 1,
        branch: "1B_skipped_savings_2x",
        detail: { amount: Number(eventContext.skippedIncomeAmount) || 0 },
      });
    } else if (isMediumGoalCreated) {
      matches.push({
        topicId: 1,
        branch: "1C_medium_goal_created",
        detail: { amount: Number(goal.target_amount) || 0, goalName: goal.name, daysRemaining: goalDays },
      });
    }
  }

  // ── CHỦ ĐỀ 2: Lãi suất và lãi đơn (Interest / Simple interest)
  {
    const kwBorrow = /(trả góp|ví trả sau|ứng tiền|\bvay\b|\bnợ\b)/i;
    const kwShortTerm = /(gửi ngắn hạn|kỳ hạn ngắn)/i;
    const kwInterest = /(lãi suất|%\/tháng|phí chuyển đổi|lãi cố định|lãi thả nổi)/i;

    const isBorrowTx =
      eventType === "transaction_saved" &&
      tx &&
      (Boolean(tx.is_borrowing) || tx.category === "borrowing" || tx.cat === "borrowing" || kwBorrow.test(txNote));

    const goalDays = goal
      ? goal.daysRemaining ?? getDaysRemaining(goal.deadline, todayVN)
      : 0;
    const isShortGoalOrNote =
      (eventType === "goal_created" && (goal?.term_type === "short" || (goalDays > 0 && goalDays <= 180))) ||
      (eventType === "transaction_saved" && kwShortTerm.test(txNote));

    const hasInterestKeywords = eventType === "transaction_saved" && kwInterest.test(txNote);

    if (isBorrowTx) {
      matches.push({
        topicId: 2,
        branch: "2A_borrowing_or_bnpl",
        detail: { amount: txAmt, note: tx.note },
      });
    } else if (isShortGoalOrNote) {
      matches.push({
        topicId: 2,
        branch: "2B_short_term_goal",
        detail: { amount: goal ? Number(goal.target_amount) : txAmt, goalName: goal?.name, daysRemaining: goalDays },
      });
    } else if (hasInterestKeywords) {
      matches.push({
        topicId: 2,
        branch: "2C_interest_keywords",
        detail: { amount: txAmt, note: tx.note },
      });
    }
  }

  // ── CHỦ ĐỀ 3: Lãi kép (Compound interest)
  {
    const monthDepositsCount = (savingsJar.history || []).filter((h) => {
      if (h.type !== "deposit") return false;
      const d = normalizeTxDate(h.created_at);
      return d.startsWith(monthPrefix);
    }).length;

    const isSecondDepositInMonth =
      (eventType === "savings_deposit" || eventType === "goal_allocated") &&
      (monthDepositsCount >= 2 ||
        (eventType === "goal_allocated" && goal?.term_type === "medium" && monthDepositsCount >= 1));

    const weekWantCount = transactions.filter((t) => {
      if (t.type !== "expense" || t.nature !== "want") return false;
      const d = normalizeTxDate(t.transaction_date || t.date);
      return d >= weekStart && d <= weekEnd;
    }).length;
    const isThirdWantInWeek =
      eventType === "transaction_saved" && tx?.type === "expense" && tx?.nature === "want" && weekWantCount >= 3;

    const lastWeekStart = addDaysYMD(weekStart, -7);
    const lastWeekEnd = addDaysYMD(weekStart, -1);
    const lastWeekTxs = transactions.filter((t) => {
      const d = normalizeTxDate(t.transaction_date || t.date);
      return d >= lastWeekStart && d <= lastWeekEnd;
    });
    const lastWeekIncome = lastWeekTxs.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.amount || 0), 0);
    const lastWeekExpense = lastWeekTxs.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.amount || 0), 0);
    const weeklyBudgetShare = Number(budgetPlan?.total_budget || 0) > 0 ? Math.round((Number(budgetPlan.total_budget) / 30) * 7) : 0;
    const savedMoneyLastWeek = lastWeekTxs.length > 0
      ? Math.max(lastWeekIncome - lastWeekExpense, weeklyBudgetShare > 0 ? weeklyBudgetShare - lastWeekExpense : 0)
      : 0;

    if (isSecondDepositInMonth) {
      const amtVal = Number(eventContext.depositAmount || eventContext.allocatedAmount) || 0;
      matches.push({
        topicId: 3,
        branch: "3A_repeat_savings_deposit",
        detail: { amount: amtVal, reasonLabel: `lần nạp thứ ${Math.max(2, monthDepositsCount)} trong tháng` },
      });
    } else if (isThirdWantInWeek) {
      matches.push({
        topicId: 3,
        branch: "3B_repeat_want_3x_week",
        detail: { amount: txAmt, reasonLabel: `khoản chi Mong muốn thứ ${weekWantCount} trong tuần` },
      });
    } else if (savedMoneyLastWeek > 0) {
      matches.push({
        topicId: 3,
        branch: "3C_weekly_saved_positive",
        detail: { amount: savedMoneyLastWeek, reasonLabel: `số tiền giữ lại ${fmtVND(savedMoneyLastWeek)}đ tuần qua` },
      });
    }
  }

  // ── CHỦ ĐỀ 4: Rủi ro và lợi nhuận (Risk and return)
  {
    const kwInvest = /(đầu tư|cổ phiếu|chứng khoán|crypto|coin|vàng|quỹ mở|góp vốn|sinh lời)/i;
    const investMatchTx = eventType === "transaction_saved" && kwInvest.test(txNote);
    const investMatchGoal = eventType === "goal_created" && kwInvest.test(goalName);

    const newBalance = Number(eventContext.newJarBalance ?? savingsJar.balance) || 0;
    const prevBalance = Number(eventContext.previousJarBalance ?? 0);
    const hit1MFirstTime =
      !fg.jar_1m_milestone_triggered &&
      newBalance >= 1000000 &&
      (eventType === "savings_deposit" ? prevBalance < 1000000 : true);

    if (investMatchTx || investMatchGoal) {
      matches.push({
        topicId: 4,
        branch: "4A_investment_keyword",
        detail: {
          amount: investMatchGoal ? Number(goal.target_amount) : txAmt,
          label: investMatchGoal ? `Quỹ "${goal.name}"` : `giao dịch "${tx.note}"`,
        },
      });
    } else if (hit1MFirstTime) {
      matches.push({
        topicId: 4,
        branch: "4B_jar_over_1m_first_time",
        detail: { amount: newBalance, label: `Hũ tiết kiệm lần đầu vượt mốc ${fmtVND(newBalance)}đ` },
      });
    }
  }

  // ── CHỦ ĐỀ 5: Định nghĩa lạm phát (Definition of inflation)
  {
    const kwPriceUp = /(tăng giá|lên giá|đắt hơn|phụ thu)/i;
    const essentialCats = new Set(["food", "transport", "housing"]);
    const txCat = tx?.category || tx?.cat;

    let priceSpikePct = 0;
    if (
      eventType === "transaction_saved" &&
      tx &&
      tx.type === "expense" &&
      tx.nature !== "want" &&
      essentialCats.has(txCat)
    ) {
      const start14d = addDaysYMD(todayVN, -14);
      const historySameCat = transactions.filter((item) => {
        if (item.id && tx.id && item.id === tx.id) return false;
        const c = item.category || item.cat;
        const d = normalizeTxDate(item.transaction_date || item.date);
        return item.type === "expense" && c === txCat && d >= start14d && d <= todayVN && Number(item.amount) > 0;
      });
      if (historySameCat.length >= 1) {
        const avg14 = historySameCat.reduce((s, x) => s + Number(x.amount), 0) / historySameCat.length;
        if (avg14 > 0 && txAmt >= avg14 * 1.1) {
          priceSpikePct = Math.round(((txAmt - avg14) / avg14) * 100);
        }
      }
    }

    const catLabels = { food: "Ăn uống", transport: "Di chuyển", housing: "Nhà ở" };
    if (priceSpikePct >= 10) {
      matches.push({
        topicId: 5,
        branch: "5A_essential_unit_price_up_10pct",
        detail: { amount: txAmt, diffPct: priceSpikePct, catLabel: catLabels[txCat] || "Thiết yếu", note: tx.note },
      });
    } else if (eventType === "transaction_saved" && kwPriceUp.test(txNote)) {
      matches.push({
        topicId: 5,
        branch: "5B_price_increase_keyword",
        detail: { amount: txAmt, note: tx.note },
      });
    }
  }

  // ── CHỦ ĐỀ 6: Tác động của lạm phát (Impact of inflation)
  {
    const isVdOver =
      eventType === "virtual_deduction_paid" &&
      Number(eventContext.actualAmount) > Number(eventContext.expectedAmount);

    const totalBudget = Math.max(0, Number(budgetPlan?.total_budget) || 0);
    const essentialBudget = Math.round(totalBudget * getEssentialBudgetRatio(budgetPlan));
    const monthlyEssentialSpent = transactions
      .filter((t) => {
        if (t.type !== "expense" || t.is_goal_disbursement) return false;
        const d = normalizeTxDate(t.transaction_date || t.date);
        return d.startsWith(monthPrefix) && t.nature !== "want";
      })
      .reduce((s, t) => s + Number(t.amount || 0), 0);

    const essentialRatioPct = essentialBudget > 0 ? Math.round((monthlyEssentialSpent / essentialBudget) * 100) : 0;
    const isFixedIncome =
      aiUserProfile?.chat_facts?.income_stability === "fixed" ||
      (aiUserProfile?.chat_facts?.income_stability !== "irregular" && totalBudget > 0);

    if (isVdOver) {
      matches.push({
        topicId: 6,
        branch: "6A_virtual_deduction_exceeded",
        detail: {
          deductionName: eventContext.deduction?.name || "Khoản cố định",
          actualAmount: Number(eventContext.actualAmount),
          expectedAmount: Number(eventContext.expectedAmount),
        },
      });
    } else if (isFixedIncome && essentialRatioPct >= 80) {
      matches.push({
        topicId: 6,
        branch: "6B_essential_over_80pct",
        detail: { essentialPct: essentialRatioPct },
      });
    }
  }

  // ── CHỦ ĐỀ 7: Đa dạng hóa rủi ro (Risk diversification)
  {
    const jarBal = Math.max(0, Number(savingsJar?.balance) || 0);
    const freeRes = savingsJar?.free_reserve !== undefined
      ? Math.max(0, Number(savingsJar.free_reserve) || 0)
      : Math.max(0, jarBal - (Number(savingsJar?.allocated_total) || 0));
    const activeGoalsWithFunds = savingsGoals.filter((g) => g.status === "active" && Number(g.current_amount) > 0);

    const allInOneGoal = jarBal > 0 && freeRes === 0 && activeGoalsWithFunds.length === 1;
    const hasEmergencyGoal = savingsGoals.some(
      (g) => g.template_key === "emergency" || /(khẩn cấp|dự phòng)/i.test(String(g.name || ""))
    );
    const multiGoalsNoEmergency = savingsGoals.length >= 2 && !hasEmergencyGoal;

    if (allInOneGoal) {
      matches.push({
        topicId: 7,
        branch: "7A_all_in_one_goal_zero_free_reserve",
        detail: { reasonLabel: `toàn bộ ${fmtVND(jarBal)}đ đang nằm trong duy nhất 1 quỹ mục tiêu (Dự phòng tự do = 0đ)` },
      });
    } else if (multiGoalsNoEmergency) {
      matches.push({
        topicId: 7,
        branch: "7B_multi_goals_no_emergency",
        detail: { reasonLabel: `đã tạo ${savingsGoals.length} quỹ mục tiêu nhưng chưa có Quỹ khẩn cấp / Dự phòng` },
      });
    }
  }

  if (matches.length === 0) {
    return { triggered: false, reason: "no_signal_matched", matchedTopics: [] };
  }

  // Lọc các chủ đề đang trong thời gian chờ 7 ngày (không lặp lại cùng 1 chủ đề trong 7 ngày)
  const eligibleMatches = bypassGuardrails
    ? matches
    : matches.filter((m) => {
        const lastT = analytics.topics?.[String(m.topicId)]?.last_triggered_at;
        return !lastT || now - lastT >= JITE_GUARDRAIL_MS.TOPIC_COOLDOWN;
      });

  if (eligibleMatches.length === 0) {
    return { triggered: false, reason: "topic_cooldown_7d", matchedTopics: matches };
  }

  // Chiều 2: Ưu tiên chọn chủ đề CHƯA hoàn thành trên trang Học tập (completed === false) trước
  eligibleMatches.sort((a, b) => {
    const aDone = Boolean(learningProgress?.[String(a.topicId)]?.completed);
    const bDone = Boolean(learningProgress?.[String(b.topicId)]?.completed);
    if (aDone !== bDone) return aDone ? 1 : -1;
    return a.topicId - b.topicId;
  });

  const chosen = eligibleMatches[0];
  const isCompleted = Boolean(learningProgress?.[String(chosen.topicId)]?.completed);
  const payload = buildTopicPayload(chosen.topicId, chosen.detail, isCompleted);

  // Kiểm tra Hàng rào chống làm phiền (Fatigue Guardrails)
  if (!bypassGuardrails) {
    // 1. Vừa lưu giao dịch khác trong vòng 3 phút trước đó -> không bật bong bóng
    const isTxEvent = eventType === "transaction_saved";
    if (isTxEvent && fg.last_tx_saved_at && now - fg.last_tx_saved_at < JITE_GUARDRAIL_MS.TX_SPACING) {
      return {
        triggered: false,
        reason: "tx_spacing_3m",
        matchedTopics: eligibleMatches,
      };
    }

    // 2. Tối đa 1 bong bóng chủ động / 48 giờ
    if (fg.last_bubble_shown_at && now - fg.last_bubble_shown_at < JITE_GUARDRAIL_MS.GLOBAL_BUBBLE) {
      return {
        triggered: false,
        reason: "cooldown_48h",
        matchedTopics: eligibleMatches,
      };
    }

    // 3. Chế độ im lặng 7 ngày nếu đã tắt × hoặc bỏ qua 2 bong bóng liên tiếp -> chỉ hiện chấm nhỏ trên avatar
    if (fg.silent_until && now < fg.silent_until) {
      return {
        triggered: true,
        mode: "silent_dot",
        isReview: isCompleted,
        matchedBranch: chosen.branch,
        matchedTopics: eligibleMatches,
        ...payload,
      };
    }
  }

  return {
    triggered: true,
    mode: "bubble",
    isReview: isCompleted,
    matchedBranch: chosen.branch,
    matchedTopics: eligibleMatches,
    ...payload,
  };
}
