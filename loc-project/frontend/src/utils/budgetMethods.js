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
