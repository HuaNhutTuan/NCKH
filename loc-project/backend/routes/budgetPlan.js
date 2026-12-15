const express = require("express");
const pool = require("../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

const DEFAULT_METHOD = "method2_60_10_5_5_20";
const DEFAULT_ALLOCATIONS = {
  method1_priority: { living: 70, savings: 20, share: 10 },
  method2_60_10_5_5_20: { essential: 60, gift: 10, hobby: 5, charity: 5, savings: 20 },
  method3_need_want_save: { need: 65, want: 20, savings: 15 },
};

let tablesInitialized = false;
async function ensureBudgetPlanTables() {
  if (tablesInitialized) return;
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS budget_plans (
        user_id INT PRIMARY KEY,
        method VARCHAR(40) NOT NULL DEFAULT 'method2_60_10_5_5_20',
        total_budget DECIMAL(14,2) NOT NULL DEFAULT 0,
        allocations JSON,
        priority_items JSON,
        category_caps JSON,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);
    try {
      await pool.query("ALTER TABLE budget_plans ADD COLUMN category_caps JSON");
    } catch { /* Đã có cột */ }
    await pool.query(`
      CREATE TABLE IF NOT EXISTS savings_jars (
        user_id INT PRIMARY KEY,
        balance DECIMAL(14,2) NOT NULL DEFAULT 0,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS savings_jar_history (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        type ENUM('deposit', 'withdraw') NOT NULL DEFAULT 'deposit',
        amount DECIMAL(14,2) NOT NULL,
        source VARCHAR(160) DEFAULT '',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS savings_goals (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        name VARCHAR(120) NOT NULL,
        icon VARCHAR(16) NOT NULL DEFAULT '🎯',
        template_key VARCHAR(40) NOT NULL DEFAULT 'custom',
        target_amount DECIMAL(14,2) NOT NULL,
        current_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
        deadline DATE NOT NULL,
        term_type ENUM('short','medium') NOT NULL DEFAULT 'short',
        priority TINYINT NOT NULL DEFAULT 1,
        status ENUM('active','completed') NOT NULL DEFAULT 'active',
        completed_at TIMESTAMP NULL DEFAULT NULL,
        disbursed_tx_id INT DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_user_goals (user_id, status, priority)
      ) ENGINE=InnoDB;
    `);
    try {
      await pool.query("ALTER TABLE transactions ADD COLUMN is_goal_disbursement TINYINT(1) DEFAULT 0");
    } catch { /* Đã có cột */ }
    tablesInitialized = true;
  } catch (err) {
    console.error("Lỗi khởi tạo bảng budget_plans / savings_jars:", err.message);
  }
}

function parseJsonField(val, fallback) {
  if (!val) return fallback;
  if (typeof val === "object") return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

function getTodayVN() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
}

function computeTermType(deadlineStr) {
  const todayStr = getTodayVN();
  const [y1, m1, d1] = todayStr.split("-").map(Number);
  const [y2, m2, d2] = String(deadlineStr || "").slice(0, 10).split("-").map(Number);
  if (!y2 || !m2 || !d2) return "short";
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  const days = Math.max(0, Math.round((t2 - t1) / 86400000));
  return days <= 180 ? "short" : "medium";
}

function mapGoalCategory(templateKey) {
  switch (templateKey) {
    case "device":
      return "shopping";
    case "tuition":
      return "study";
    case "emergency":
      return "health";
    case "home":
      return "transport";
    default:
      return "other";
  }
}

async function getSavingsGoalsData(userId) {
  const [goalRows] = await pool.query(
    `SELECT id, name, icon, template_key, target_amount, current_amount,
            DATE_FORMAT(deadline, '%Y-%m-%d') AS deadline,
            term_type, priority, status, completed_at, disbursed_tx_id,
            DATE_FORMAT(COALESCE(DATE(CONVERT_TZ(created_at, '+00:00', '+07:00')), CURDATE()), '%Y-%m-%d') AS created_date,
            created_at
     FROM savings_goals
     WHERE user_id = ?
     ORDER BY FIELD(status, 'active', 'completed'), priority ASC, deadline ASC, id DESC`,
    [userId]
  );
  return goalRows.map((g) => ({
    id: g.id,
    name: g.name,
    icon: g.icon || "🎯",
    template_key: g.template_key || "custom",
    target_amount: Number(g.target_amount) || 0,
    current_amount: Number(g.current_amount) || 0,
    deadline: g.deadline,
    term_type: g.term_type === "medium" ? "medium" : "short",
    priority: Number(g.priority) || 1,
    status: g.status === "completed" ? "completed" : "active",
    completed_at: g.completed_at,
    disbursed_tx_id: g.disbursed_tx_id,
    created_date: g.created_date,
    created_at: g.created_at,
  }));
}

async function getSavingsJarData(userId) {
  const [jarRows] = await pool.query(
    "SELECT balance FROM savings_jars WHERE user_id = ?",
    [userId]
  );
  const [histRows] = await pool.query(
    "SELECT id, type, amount, source, created_at FROM savings_jar_history WHERE user_id = ? ORDER BY id DESC LIMIT 30",
    [userId]
  );
  const goals = await getSavingsGoalsData(userId);
  const balance = jarRows.length > 0 ? Number(jarRows[0].balance) || 0 : 0;
  const allocated_total = goals
    .filter((g) => g.status === "active")
    .reduce((sum, g) => sum + g.current_amount, 0);
  const free_reserve = Math.max(0, balance - allocated_total);

  return {
    savings_jar: {
      balance,
      allocated_total,
      free_reserve,
      history: histRows.map((h) => ({
        id: h.id,
        type: h.type,
        amount: Number(h.amount) || 0,
        source: h.source || "",
        created_at: h.created_at,
      })),
    },
    savings_goals: goals,
  };
}

// GET /api/budget-plan — Lấy kế hoạch ngân sách đa phương pháp, Hũ tiết kiệm & Quỹ mục tiêu
router.get("/", async (req, res) => {
  try {
    await ensureBudgetPlanTables();
    const [planRows] = await pool.query(
      "SELECT method, total_budget, allocations, priority_items, category_caps FROM budget_plans WHERE user_id = ?",
      [req.userId]
    );

    // Di trú (migrate) hạn mức danh mục cũ từ bảng budgets sang category_caps nếu chưa có
    let legacyCaps = {};
    try {
      const [legacyRows] = await pool.query(
        "SELECT category, monthly_limit FROM budgets WHERE user_id = ? AND monthly_limit > 0",
        [req.userId]
      );
      for (const lr of legacyRows) {
        const key = lr.category === "education" ? "study" : lr.category;
        legacyCaps[key] = Number(lr.monthly_limit) || 0;
      }
    } catch {}

    let budget_plan;
    if (planRows.length === 0) {
      budget_plan = {
        method: DEFAULT_METHOD,
        total_budget: 0,
        allocations: { ...DEFAULT_ALLOCATIONS[DEFAULT_METHOD] },
        priority_items: [],
        category_caps: legacyCaps,
      };
    } else {
      const row = planRows[0];
      const method = DEFAULT_ALLOCATIONS[row.method] ? row.method : DEFAULT_METHOD;
      const storedCaps = parseJsonField(row.category_caps, null);
      const hasStoredCaps = storedCaps && typeof storedCaps === "object" && Object.keys(storedCaps).length > 0;
      const category_caps = hasStoredCaps ? storedCaps : legacyCaps;

      // Lưu lại bản di trú vào budget_plans nếu vừa migrate từ budgets cũ
      if (!hasStoredCaps && Object.keys(legacyCaps).length > 0) {
        await pool.query(
          "UPDATE budget_plans SET category_caps = ? WHERE user_id = ?",
          [JSON.stringify(legacyCaps), req.userId]
        ).catch(() => {});
      }

      budget_plan = {
        method,
        total_budget: Number(row.total_budget) || 0,
        allocations: parseJsonField(row.allocations, { ...DEFAULT_ALLOCATIONS[method] }),
        priority_items: parseJsonField(row.priority_items, []),
        category_caps,
      };
    }

    const { savings_jar, savings_goals } = await getSavingsJarData(req.userId);
    res.json({ budget_plan, savings_jar, savings_goals });
  } catch (err) {
    console.error("Lỗi tải budget-plan:", err);
    res.status(500).json({ error: "Không thể tải kế hoạch ngân sách." });
  }
});

// PUT /api/budget-plan — Lưu kế hoạch ngân sách & danh sách ưu tiên
router.put("/", async (req, res) => {
  try {
    await ensureBudgetPlanTables();
    const method = DEFAULT_ALLOCATIONS[req.body.method] ? req.body.method : DEFAULT_METHOD;
    const total_budget = Math.max(0, Number(req.body.total_budget) || 0);
    const allocations = req.body.allocations && typeof req.body.allocations === "object"
      ? req.body.allocations
      : { ...DEFAULT_ALLOCATIONS[method] };
    const priority_items = Array.isArray(req.body.priority_items) ? req.body.priority_items : [];
    const rawCaps = req.body.category_caps && typeof req.body.category_caps === "object"
      ? req.body.category_caps
      : {};
    const category_caps = {};
    for (const [k, v] of Object.entries(rawCaps)) {
      const num = Math.round(Number(v) || 0);
      if (num > 0) category_caps[String(k)] = num;
    }

    await pool.query(
      `INSERT INTO budget_plans (user_id, method, total_budget, allocations, priority_items, category_caps)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         method = VALUES(method),
         total_budget = VALUES(total_budget),
         allocations = VALUES(allocations),
         priority_items = VALUES(priority_items),
         category_caps = VALUES(category_caps)`,
      [
        req.userId,
        method,
        total_budget,
        JSON.stringify(allocations),
        JSON.stringify(priority_items),
        JSON.stringify(category_caps),
      ]
    );

    res.json({
      budget_plan: { method, total_budget, allocations, priority_items, category_caps },
    });
  } catch (err) {
    console.error("Lỗi lưu budget-plan:", err);
    res.status(500).json({ error: "Không thể lưu kế hoạch ngân sách." });
  }
});

// POST /api/budget-plan/savings/deposit — Trích tiền vào Hũ tiết kiệm (tùy chọn phân bổ thẳng vào Quỹ ưu tiên 1 hoặc 1 Quỹ cụ thể)
router.post("/savings/deposit", async (req, res) => {
  try {
    await ensureBudgetPlanTables();
    const amount = Math.round(Number(req.body.amount) || 0);
    const source = String(req.body.source || "Trích vào Hũ tiết kiệm").slice(0, 160);
    const goalId = req.body.goal_id ? Number(req.body.goal_id) : null;
    const autoAllocatePriority1 = Boolean(req.body.auto_allocate_priority_1);

    if (amount <= 0) {
      return res.status(400).json({ error: "Số tiền trích phải lớn hơn 0." });
    }

    await pool.query(
      `INSERT INTO savings_jars (user_id, balance)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE balance = balance + VALUES(balance)`,
      [req.userId, amount]
    );

    let allocatedGoal = null;
    if (goalId || autoAllocatePriority1) {
      const [goalRows] = goalId
        ? await pool.query(
            "SELECT id, name, target_amount, current_amount FROM savings_goals WHERE id = ? AND user_id = ? AND status = 'active'",
            [goalId, req.userId]
          )
        : await pool.query(
            "SELECT id, name, target_amount, current_amount FROM savings_goals WHERE user_id = ? AND status = 'active' AND current_amount < target_amount ORDER BY priority ASC, deadline ASC, id ASC LIMIT 1",
            [req.userId]
          );

      if (goalRows.length > 0) {
        const g = goalRows[0];
        const need = Math.max(0, Number(g.target_amount) - Number(g.current_amount));
        const allocAmt = Math.min(amount, need);
        if (allocAmt > 0) {
          await pool.query(
            "UPDATE savings_goals SET current_amount = current_amount + ? WHERE id = ? AND user_id = ?",
            [allocAmt, g.id, req.userId]
          );
          allocatedGoal = { id: g.id, name: g.name, amount: allocAmt };
        }
      }
    }

    const histSource = allocatedGoal
      ? `${source} (→ ${allocatedGoal.name})`.slice(0, 160)
      : source;

    await pool.query(
      "INSERT INTO savings_jar_history (user_id, type, amount, source) VALUES (?, 'deposit', ?, ?)",
      [req.userId, amount, histSource]
    );

    const { savings_jar, savings_goals } = await getSavingsJarData(req.userId);
    res.json({ savings_jar, savings_goals, allocated_goal: allocatedGoal });
  } catch (err) {
    console.error("Lỗi nạp Hũ tiết kiệm:", err);
    res.status(500).json({ error: "Không thể nạp tiền vào Hũ tiết kiệm." });
  }
});

// POST /api/budget-plan/savings/withdraw — Rút tiền từ Dự phòng tự do của Hũ tiết kiệm khi khẩn cấp
router.post("/savings/withdraw", async (req, res) => {
  try {
    await ensureBudgetPlanTables();
    const amount = Math.round(Number(req.body.amount) || 0);
    const source = String(req.body.source || "Rút từ Hũ tiết kiệm").slice(0, 160);
    if (amount <= 0) {
      return res.status(400).json({ error: "Số tiền rút phải lớn hơn 0." });
    }

    const { savings_jar: currentJar } = await getSavingsJarData(req.userId);
    if (amount > currentJar.balance) {
      return res.status(400).json({ error: "Số dư Hũ tiết kiệm không đủ để rút." });
    }
    if (amount > currentJar.free_reserve) {
      return res.status(400).json({
        error: `Dự phòng tự do chỉ còn ${currentJar.free_reserve.toLocaleString("vi-VN")} đ. Phần tiền còn lại đang nằm trong các Quỹ mục tiêu.`,
      });
    }

    await pool.query(
      "UPDATE savings_jars SET balance = GREATEST(0, balance - ?) WHERE user_id = ?",
      [amount, req.userId]
    );
    await pool.query(
      "INSERT INTO savings_jar_history (user_id, type, amount, source) VALUES (?, 'withdraw', ?, ?)",
      [req.userId, amount, source]
    );

    const { savings_jar, savings_goals } = await getSavingsJarData(req.userId);
    res.json({ savings_jar, savings_goals });
  } catch (err) {
    console.error("Lỗi rút Hũ tiết kiệm:", err);
    res.status(500).json({ error: "Không thể rút tiền từ Hũ tiết kiệm." });
  }
});

// GET /api/budget-plan/goals — Danh sách Quỹ mục tiêu
router.get("/goals", async (req, res) => {
  try {
    await ensureBudgetPlanTables();
    const { savings_jar, savings_goals } = await getSavingsJarData(req.userId);
    res.json({ savings_jar, savings_goals });
  } catch (err) {
    console.error("Lỗi tải Quỹ mục tiêu:", err);
    res.status(500).json({ error: "Không thể tải danh sách Quỹ mục tiêu." });
  }
});

// POST /api/budget-plan/goals — Tạo Quỹ mục tiêu mới
router.post("/goals", async (req, res) => {
  try {
    await ensureBudgetPlanTables();
    const name = String(req.body.name || "").trim().slice(0, 120);
    const icon = String(req.body.icon || "🎯").slice(0, 16);
    const template_key = String(req.body.template_key || "custom").slice(0, 40);
    const target_amount = Math.round(Number(req.body.target_amount) || 0);
    const deadline = String(req.body.deadline || "").slice(0, 10);
    const priority = Math.min(3, Math.max(1, Number(req.body.priority) || 1));

    if (!name) {
      return res.status(400).json({ error: "Vui lòng nhập tên quỹ mục tiêu." });
    }
    if (target_amount <= 0) {
      return res.status(400).json({ error: "Số tiền mục tiêu phải lớn hơn 0." });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline)) {
      return res.status(400).json({ error: "Ngày hoàn thành không hợp lệ." });
    }

    const term_type = computeTermType(deadline);

    const [result] = await pool.query(
      `INSERT INTO savings_goals (user_id, name, icon, template_key, target_amount, current_amount, deadline, term_type, priority, status)
       VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, 'active')`,
      [req.userId, name, icon, template_key, target_amount, deadline, term_type, priority]
    );

    const { savings_jar, savings_goals } = await getSavingsJarData(req.userId);
    const created = savings_goals.find((g) => g.id === result.insertId) || null;
    res.status(201).json({ savings_jar, savings_goals, goal: created });
  } catch (err) {
    console.error("Lỗi tạo Quỹ mục tiêu:", err);
    res.status(500).json({ error: "Không thể tạo Quỹ mục tiêu." });
  }
});

// POST /api/budget-plan/goals/:id/allocate — Nạp thêm vào Quỹ mục tiêu từ Dự phòng tự do
router.post("/goals/:id/allocate", async (req, res) => {
  try {
    await ensureBudgetPlanTables();
    const goalId = Number(req.params.id);
    const amount = Math.round(Number(req.body.amount) || 0);
    if (amount <= 0) {
      return res.status(400).json({ error: "Số tiền phân bổ phải lớn hơn 0." });
    }

    const { savings_jar: currentJar, savings_goals: currentGoals } = await getSavingsJarData(req.userId);
    const goal = currentGoals.find((g) => g.id === goalId && g.status === "active");
    if (!goal) {
      return res.status(404).json({ error: "Không tìm thấy quỹ mục tiêu đang hoạt động." });
    }
    if (amount > currentJar.free_reserve) {
      return res.status(400).json({
        error: `Dự phòng tự do trong Hũ tiết kiệm chỉ còn ${currentJar.free_reserve.toLocaleString("vi-VN")} đ.`,
      });
    }

    await pool.query(
      "UPDATE savings_goals SET current_amount = current_amount + ? WHERE id = ? AND user_id = ?",
      [amount, goalId, req.userId]
    );

    const { savings_jar, savings_goals } = await getSavingsJarData(req.userId);
    res.json({ savings_jar, savings_goals });
  } catch (err) {
    console.error("Lỗi phân bổ vào Quỹ mục tiêu:", err);
    res.status(500).json({ error: "Không thể nạp tiền vào Quỹ mục tiêu." });
  }
});

// POST /api/budget-plan/goals/transfer — Chuyển tiền giữa 2 Quỹ mục tiêu (nội bộ Hũ tiết kiệm)
router.post("/goals/transfer", async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await ensureBudgetPlanTables();
    const fromGoalId = Number(req.body.from_goal_id);
    const toGoalId = Number(req.body.to_goal_id);
    const amount = Math.round(Number(req.body.amount) || 0);

    if (!fromGoalId || !toGoalId || fromGoalId === toGoalId) {
      return res.status(400).json({ error: "Vui lòng chọn 2 quỹ khác nhau để chuyển." });
    }
    if (amount <= 0) {
      return res.status(400).json({ error: "Số tiền chuyển phải lớn hơn 0." });
    }

    await conn.beginTransaction();
    const [rows] = await conn.query(
      "SELECT id, name, current_amount, status FROM savings_goals WHERE user_id = ? AND id IN (?, ?) FOR UPDATE",
      [req.userId, fromGoalId, toGoalId]
    );
    const fromGoal = rows.find((r) => r.id === fromGoalId && r.status === "active");
    const toGoal = rows.find((r) => r.id === toGoalId && r.status === "active");

    if (!fromGoal || !toGoal) {
      await conn.rollback();
      return res.status(404).json({ error: "Không tìm thấy quỹ nguồn hoặc quỹ đích đang hoạt động." });
    }
    if (amount > Number(fromGoal.current_amount)) {
      await conn.rollback();
      return res.status(400).json({ error: "Số dư quỹ nguồn không đủ để chuyển." });
    }

    await conn.query(
      "UPDATE savings_goals SET current_amount = GREATEST(0, current_amount - ?) WHERE id = ? AND user_id = ?",
      [amount, fromGoalId, req.userId]
    );
    await conn.query(
      "UPDATE savings_goals SET current_amount = current_amount + ? WHERE id = ? AND user_id = ?",
      [amount, toGoalId, req.userId]
    );
    await conn.commit();

    const { savings_jar, savings_goals } = await getSavingsJarData(req.userId);
    res.json({ savings_jar, savings_goals });
  } catch (err) {
    await conn.rollback().catch(() => {});
    console.error("Lỗi chuyển quỹ:", err);
    res.status(500).json({ error: "Không thể chuyển tiền giữa các quỹ." });
  } finally {
    conn.release();
  }
});

// POST /api/budget-plan/goals/:id/disburse — Giải ngân mục tiêu khi đạt 100% (không trừ Hạn mức ngày)
router.post("/goals/:id/disburse", async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await ensureBudgetPlanTables();
    const goalId = Number(req.params.id);

    await conn.beginTransaction();
    const [goalRows] = await conn.query(
      "SELECT * FROM savings_goals WHERE id = ? AND user_id = ? FOR UPDATE",
      [goalId, req.userId]
    );
    if (goalRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: "Không tìm thấy Quỹ mục tiêu." });
    }

    const goal = goalRows[0];
    if (goal.status === "completed") {
      await conn.rollback();
      return res.status(400).json({ error: "Quỹ mục tiêu này đã được giải ngân trước đó." });
    }

    const currentAmt = Math.round(Number(goal.current_amount) || 0);
    const targetAmt = Math.round(Number(goal.target_amount) || 0);
    if (currentAmt < targetAmt) {
      await conn.rollback();
      return res.status(400).json({ error: "Quỹ mục tiêu chưa đạt 100% để giải ngân." });
    }

    const todayVN = getTodayVN();
    const txCategory = mapGoalCategory(goal.template_key);
    const txNote = `Giải ngân quỹ mục tiêu: ${goal.name}`.slice(0, 255);

    // 1. Trừ tiền khỏi tổng số dư Hũ tiết kiệm
    await conn.query(
      "UPDATE savings_jars SET balance = GREATEST(0, balance - ?) WHERE user_id = ?",
      [currentAmt, req.userId]
    );
    await conn.query(
      "INSERT INTO savings_jar_history (user_id, type, amount, source) VALUES (?, 'withdraw', ?, ?)",
      [req.userId, currentAmt, txNote.slice(0, 160)]
    );

    // 2. Tự động ghi nhận 1 giao dịch chi tiêu vào Sổ giao dịch (gắn cờ is_goal_disbursement = 1)
    const [txResult] = await conn.query(
      `INSERT INTO transactions (user_id, type, category, amount, note, nature, tx_date, logged_date, is_virtual_deduction, is_goal_disbursement)
       VALUES (?, 'expense', ?, ?, ?, 'need', ?, ?, 0, 1)`,
      [req.userId, txCategory, currentAmt, txNote, todayVN, todayVN]
    );

    // 3. Đánh dấu quỹ đã hoàn thành
    await conn.query(
      "UPDATE savings_goals SET status = 'completed', completed_at = NOW(), disbursed_tx_id = ? WHERE id = ? AND user_id = ?",
      [txResult.insertId, goalId, req.userId]
    );

    await conn.commit();

    const { savings_jar, savings_goals } = await getSavingsJarData(req.userId);
    res.json({
      savings_jar,
      savings_goals,
      transaction: {
        id: txResult.insertId,
        type: "expense",
        category: txCategory,
        amount: currentAmt,
        note: txNote,
        nature: "need",
        date: todayVN,
        transaction_date: todayVN,
        logged_date: todayVN,
        is_virtual_deduction: false,
        is_goal_disbursement: true,
      },
    });
  } catch (err) {
    await conn.rollback().catch(() => {});
    console.error("Lỗi giải ngân Quỹ mục tiêu:", err);
    res.status(500).json({ error: "Không thể giải ngân Quỹ mục tiêu." });
  } finally {
    conn.release();
  }
});

// DELETE /api/budget-plan/goals/:id — Xóa Quỹ mục tiêu (tiền còn lại tự trả về Dự phòng tự do)
router.delete("/goals/:id", async (req, res) => {
  try {
    await ensureBudgetPlanTables();
    const goalId = Number(req.params.id);
    const [result] = await pool.query(
      "DELETE FROM savings_goals WHERE id = ? AND user_id = ?",
      [goalId, req.userId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Không tìm thấy Quỹ mục tiêu." });
    }
    const { savings_jar, savings_goals } = await getSavingsJarData(req.userId);
    res.json({ savings_jar, savings_goals });
  } catch (err) {
    console.error("Lỗi xóa Quỹ mục tiêu:", err);
    res.status(500).json({ error: "Không thể xóa Quỹ mục tiêu." });
  }
});

module.exports = router;
