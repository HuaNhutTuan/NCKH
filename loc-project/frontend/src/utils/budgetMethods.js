// Cấu hình 4 chế độ phân bổ ngân sách cá nhân linh hoạt & hàm tự cân bằng 100%

export const BUDGET_METHODS = [
  {
    id: "method1_priority",
    shortName: "3 nhóm & Ưu tiên",
    title: "Phương pháp 1 — Chia nhóm mục đích & Thứ tự ưu tiên",
    description: "Chia 3 nhóm Sinh hoạt (70%), Tiết kiệm (20%), Chia sẻ (10%) kèm danh sách ưu tiên món cần mua 1, 2, 3...",
    groups: [
      { key: "living", label: "Sinh hoạt", defaultPct: 70, color: "#1F6F63", hint: "Ăn uống, nhà ở, đi lại, học tập" },
      { key: "savings", label: "Tiết kiệm", defaultPct: 20, color: "#D9A441", hint: "Trích thẳng vào Hũ tiết kiệm" },
      { key: "share", label: "Chia sẻ", defaultPct: 10, color: "#7C3AED", hint: "Quà tặng, giao tiếp, cộng đồng" },
    ],
  },
  {
    id: "method2_60_10_5_5_20",
    shortName: "60/10/5/5/20",
    title: "Phương pháp 2 — Phân bổ đa nhóm 60/10/5/5/20",
    description: "Tự động chia 5 ngăn chuyên biệt: Thiết yếu 60%, Tiết kiệm 20%, Quà tặng 10%, Sở thích 5%, Từ thiện 5%.",
    groups: [
      { key: "essential", label: "Thiết yếu", defaultPct: 60, color: "#1F6F63", hint: "Ăn uống, nhà ở, đi lại, học tập" },
      { key: "savings", label: "Tiết kiệm", defaultPct: 20, color: "#D9A441", hint: "Trích thẳng vào Hũ tiết kiệm" },
      { key: "gift", label: "Quà tặng", defaultPct: 10, color: "#BE185D", hint: "Sinh nhật bạn bè, hiếu hỉ, lễ Tết" },
      { key: "hobby", label: "Sở thích", defaultPct: 5, color: "#7C3AED", hint: "Cà phê, trà sữa, giải trí cá nhân" },
      { key: "charity", label: "Từ thiện", defaultPct: 5, color: "#0F766E", hint: "Đóng góp cộng đồng, thiện nguyện" },
    ],
  },
  {
    id: "method3_need_want_save",
    shortName: "Cần – Muốn & Thu–Chi–Tồn",
    title: "Phương pháp 3 — Cần thiết – Mong muốn & Thu–Chi–Tồn",
    description: "Ưu tiên Cần thiết (65%) trước Mong muốn (20%) & Tiết kiệm (15%), kèm bảng Thu – Chi – Tồn theo tháng.",
    groups: [
      { key: "need", label: "Cần thiết", defaultPct: 65, color: "#1F6F63", hint: "Ưu tiên đáp ứng đủ trước Mong muốn" },
      { key: "want", label: "Mong muốn", defaultPct: 20, color: "#D97706", hint: "Giải trí, mua sắm không thiết yếu" },
      { key: "savings", label: "Tiết kiệm", defaultPct: 15, color: "#D9A441", hint: "Trích vào Hũ tiết kiệm" },
    ],
  },
];

export function getMethodDef(methodId) {
  return BUDGET_METHODS.find((m) => m.id === methodId) || BUDGET_METHODS[1];
}

export function getDefaultAllocations(methodId) {
  const def = getMethodDef(methodId);
  const res = {};
  def.groups.forEach((g) => {
    res[g.key] = g.defaultPct;
  });
  return res;
}

/**
 * Đảm bảo allocations khớp đúng keys của method và có tổng = 100%
 */
export function normalizeAllocations(methodId, rawAllocations) {
  const def = getMethodDef(methodId);
  const defaults = getDefaultAllocations(methodId);
  if (!rawAllocations || typeof rawAllocations !== "object") return defaults;

  const hasAllKeys = def.groups.every((g) => typeof rawAllocations[g.key] === "number");
  if (!hasAllKeys) return defaults;

  const sum = def.groups.reduce((s, g) => s + (Number(rawAllocations[g.key]) || 0), 0);
  if (Math.round(sum) !== 100) return defaults;

  const clean = {};
  def.groups.forEach((g) => {
    clean[g.key] = Math.max(0, Math.min(100, Math.round(Number(rawAllocations[g.key]) || 0)));
  });
  return clean;
}

/**
 * Tự động cân bằng các nhóm còn lại khi người dùng kéo thanh trượt 1 nhóm,
 * khóa tổng tỷ lệ luôn bằng đúng 100%.
 */
export function rebalanceAllocations(methodId, currentAllocations, changedKey, rawNewValue) {
  const def = getMethodDef(methodId);
  const keys = def.groups.map((g) => g.key);
  const newValue = Math.max(0, Math.min(100, Math.round(Number(rawNewValue) || 0)));
  const otherKeys = keys.filter((k) => k !== changedKey);

  const next = { ...currentAllocations, [changedKey]: newValue };
  const targetRemaining = 100 - newValue;

  if (otherKeys.length === 0) {
    next[changedKey] = 100;
    return next;
  }

  const currentOtherSum = otherKeys.reduce((s, k) => s + (Number(currentAllocations[k]) || 0), 0);

  if (targetRemaining === 0) {
    otherKeys.forEach((k) => {
      next[k] = 0;
    });
    return next;
  }

  if (currentOtherSum <= 0) {
    // Chia đều nếu các nhóm khác đang bằng 0
    const base = Math.floor(targetRemaining / otherKeys.length);
    let rem = targetRemaining - base * otherKeys.length;
    otherKeys.forEach((k) => {
      next[k] = base + (rem > 0 ? 1 : 0);
      if (rem > 0) rem -= 1;
    });
    return next;
  }

  // Phân bổ theo tỷ lệ hiện tại của các nhóm còn lại và làm tròn chuẩn để tổng = 100
  const exactShares = otherKeys.map((k) => {
    const exact = ((Number(currentAllocations[k]) || 0) / currentOtherSum) * targetRemaining;
    const floored = Math.floor(exact);
    return { key: k, floored, frac: exact - floored };
  });

  let allocated = exactShares.reduce((s, item) => s + item.floored, 0);
  let diff = targetRemaining - allocated;

  // Ưu tiên cộng phần dư cho nhóm có phần thập phân lớn nhất
  const sortedByFrac = [...exactShares].sort((a, b) => b.frac - a.frac);
  exactShares.forEach((item) => {
    next[item.key] = item.floored;
  });
  for (let i = 0; i < sortedByFrac.length && diff > 0; i++) {
    next[sortedByFrac[i].key] += 1;
    diff -= 1;
  }

  return next;
}

export function getSavingsPercent(budgetPlan) {
  if (!budgetPlan?.allocations) return 20;
  const pct = Number(budgetPlan.allocations.savings);
  if (isNaN(pct) || pct <= 0) return 20;
  return Math.min(100, Math.max(1, Math.round(pct)));
}

const CHARITY_KEYWORDS_RX = /từ thiện|quyên góp|ủng hộ|cộng đồng|thiện nguyện/i;

export function normalizeCatId(raw) {
  const c = String(raw || "other").trim();
  return c === "education" ? "study" : c;
}

export function isCharityTx(tx) {
  return CHARITY_KEYWORDS_RX.test(String(tx?.note || ""));
}

export const METHOD1_LIVING_CATS = ["food", "transport", "housing", "study", "health"];
export const METHOD1_SHARE_CATS = ["entertainment", "shopping", "other"];
export const METHOD2_ESSENTIAL_CATS = ["food", "transport", "housing", "study", "health"];
export const METHOD2_HOBBY_CATS = ["entertainment", "shopping"];
export const METHOD3_NEED_PRIORITY = ["food", "transport", "housing", "study", "health", "entertainment", "shopping", "other"];
export const METHOD3_WANT_PRIORITY = ["entertainment", "shopping", "other", "food", "transport", "housing", "study", "health"];

/**
 * Tính toán phân bổ & chi tiêu thực tế theo mô hình Nhóm cha -> Danh mục con cho cả 3 phương pháp.
 * Đảm bảo không tính trùng giao dịch giữa các nhóm.
 */
export function computeMethodGroupBreakdown({
  method = "method2_60_10_5_5_20",
  totalBudget = 0,
  allocations = {},
  transactions = [],
  categoryCaps = {},
  savingsJar = null,
}) {
  const def = getMethodDef(method);
  const normAlloc = normalizeAllocations(method, allocations);
  const nowVN = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
  const monthPrefix = nowVN.slice(0, 7);

  const byCat = {};
  const needByCat = {};
  const wantByCat = {};
  let otherGiftSpent = 0;
  let otherCharitySpent = 0;

  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    if (tx.is_goal_disbursement) continue;
    const d = String(tx.transaction_date || tx.date || "").slice(0, 10);
    if (!d.startsWith(monthPrefix)) continue;

    const amt = Number(tx.amount) || 0;
    const cid = normalizeCatId(tx.cat || tx.category);
    byCat[cid] = (byCat[cid] || 0) + amt;

    if (cid === "other") {
      if (isCharityTx(tx)) otherCharitySpent += amt;
      else otherGiftSpent += amt;
    }

    const nat = tx.nature || (["entertainment", "shopping"].includes(cid) ? "want" : "need");
    if (nat === "want") {
      wantByCat[cid] = (wantByCat[cid] || 0) + amt;
    } else {
      needByCat[cid] = (needByCat[cid] || 0) + amt;
    }
  }

  // Số tiền đã trích vào Hũ tiết kiệm trong kỳ hiện tại
  const jarHistory = Array.isArray(savingsJar?.history) ? savingsJar.history : [];
  const jarDepositedThisMonth = jarHistory
    .filter((h) => h.type === "deposit" && String(h.created_at || "").slice(0, 7) === monthPrefix)
    .reduce((s, h) => s + (Number(h.amount) || 0), 0);
  const savingsCurrent = jarDepositedThisMonth > 0
    ? jarDepositedThisMonth
    : Math.max(0, Number(savingsJar?.balance) || 0);

  return def.groups.map((g) => {
    const pct = Number(normAlloc[g.key]) || 0;
    const limit = Math.round((Math.max(0, Number(totalBudget) || 0) * pct) / 100);

    if (g.key === "savings") {
      return {
        ...g,
        pct,
        limit,
        spent: savingsCurrent,
        isSavingsGroup: true,
        children: [],
      };
    }

    let children = [];
    let groupSpent = 0;

    if (method === "method1_priority") {
      const catIds = g.key === "living" ? METHOD1_LIVING_CATS : METHOD1_SHARE_CATS;
      children = catIds.map((cid) => ({
        catId: cid,
        spent: byCat[cid] || 0,
        cap: Number(categoryCaps?.[cid]) || 0,
      }));
      groupSpent = children.reduce((s, c) => s + c.spent, 0);
    } else if (method === "method2_60_10_5_5_20") {
      if (g.key === "essential") {
        children = METHOD2_ESSENTIAL_CATS.map((cid) => ({
          catId: cid,
          spent: byCat[cid] || 0,
          cap: Number(categoryCaps?.[cid]) || 0,
        }));
        groupSpent = children.reduce((s, c) => s + c.spent, 0);
      } else if (g.key === "hobby") {
        children = METHOD2_HOBBY_CATS.map((cid) => ({
          catId: cid,
          spent: byCat[cid] || 0,
          cap: Number(categoryCaps?.[cid]) || 0,
        }));
        groupSpent = children.reduce((s, c) => s + c.spent, 0);
      } else if (g.key === "gift") {
        children = [
          {
            catId: "other",
            subLabel: "Quà tặng & giao tiếp",
            spent: otherGiftSpent,
            cap: Number(categoryCaps?.other) || 0,
          },
        ];
        groupSpent = otherGiftSpent;
      } else if (g.key === "charity") {
        children = [
          {
            catId: "other",
            subLabel: "Từ thiện / cộng đồng",
            spent: otherCharitySpent,
            cap: 0,
            readOnlyCap: true,
          },
        ];
        groupSpent = otherCharitySpent;
      }
    } else {
      const sourceMap = g.key === "need" ? needByCat : wantByCat;
      const priorityOrder = g.key === "need" ? METHOD3_NEED_PRIORITY : METHOD3_WANT_PRIORITY;
      const activeCats = priorityOrder.filter((cid) => (sourceMap[cid] || 0) > 0 || ((Number(categoryCaps?.[cid]) || 0) > 0 && (
        g.key === "need" ? METHOD1_LIVING_CATS.includes(cid) : METHOD1_SHARE_CATS.includes(cid)
      )));
      const listToShow = activeCats.length > 0
        ? activeCats
        : (g.key === "need" ? METHOD1_LIVING_CATS : METHOD1_SHARE_CATS);
      children = listToShow.map((cid) => ({
        catId: cid,
        spent: sourceMap[cid] || 0,
        cap: Number(categoryCaps?.[cid]) || 0,
      }));
      groupSpent = Object.values(sourceMap).reduce((s, v) => s + v, 0);
    }

    return {
      ...g,
      pct,
      limit,
      spent: groupSpent,
      isSavingsGroup: false,
      children,
    };
  });
}
