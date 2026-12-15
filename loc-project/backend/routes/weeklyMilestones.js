const express = require("express");
const pool = require("../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

const VALID_MILESTONE_KEYS = new Set([
  "logging_discipline",
  "safe_to_spend",
  "positive_week",
  "controlled_wants",
  "active_saving",
]);

let tablesInitialized = false;
async function ensureWeeklyMilestoneTables() {
  if (tablesInitialized) return;
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS weekly_milestones (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        week_id VARCHAR(20) NOT NULL,
        milestone_key VARCHAR(50) NOT NULL,
        unlocked TINYINT(1) DEFAULT 0,
        unlocked_at DATETIME NULL DEFAULT NULL,
        notified TINYINT(1) DEFAULT 0,
        progress_value DECIMAL(14,2) DEFAULT 0,
        progress_target DECIMAL(14,2) DEFAULT 0,
        is_simulated TINYINT(1) DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE KEY uniq_user_week_milestone (user_id, week_id, milestone_key),
        INDEX idx_user_week (user_id, week_id)
      ) ENGINE=InnoDB;
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS no_spend_days (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        day_date DATE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE KEY uniq_user_no_spend_day (user_id, day_date)
      ) ENGINE=InnoDB;
    `);
    tablesInitialized = true;
  } catch (err) {
    console.error("Lỗi khởi tạo bảng weekly_milestones:", err.message);
  }
}

// GET /api/weekly-milestones — Lấy lịch sử huy hiệu cột mốc tuần và ngày không chi tiêu
router.get("/", async (req, res) => {
  try {
    await ensureWeeklyMilestoneTables();
    const [rows] = await pool.query(
      `SELECT week_id, milestone_key, unlocked, unlocked_at, notified,
              progress_value, progress_target, is_simulated
       FROM weekly_milestones
       WHERE user_id = ?
       ORDER BY week_id ASC`,
      [req.userId]
    );
    const [noSpendRows] = await pool.query(
      `SELECT DATE_FORMAT(day_date, '%Y-%m-%d') AS day_date
       FROM no_spend_days
       WHERE user_id = ?
       ORDER BY day_date ASC`,
      [req.userId]
    );

    const milestonesByWeek = {};
    for (const r of rows) {
      if (!VALID_MILESTONE_KEYS.has(r.milestone_key)) continue;
      if (!milestonesByWeek[r.week_id]) {
        milestonesByWeek[r.week_id] = { week_id: r.week_id, milestones: {} };
      }
      milestonesByWeek[r.week_id].milestones[r.milestone_key] = {
        id: r.milestone_key,
        unlocked: Boolean(r.unlocked),
        unlocked_at: r.unlocked_at || null,
        notified: Boolean(r.notified),
        progress_value: Number(r.progress_value) || 0,
        progress_target: Number(r.progress_target) || 0,
        is_simulated: Boolean(r.is_simulated),
      };
    }

    res.json({
      weekly_milestones: milestonesByWeek,
      no_spend_days: noSpendRows.map((d) => d.day_date),
    });
  } catch (err) {
    console.error("Lỗi tải weekly_milestones:", err.message);
    res.status(500).json({ error: "Không thể tải dữ liệu huy hiệu cột mốc tuần." });
  }
});

// PUT /api/weekly-milestones/sync — Đồng bộ trạng thái huy hiệu & cờ notified
router.put("/sync", async (req, res) => {
  try {
    await ensureWeeklyMilestoneTables();
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    if (items.length === 0) {
      return res.json({ updated: 0 });
    }

    let updated = 0;
    for (const item of items.slice(0, 60)) {
      const weekId = String(item?.week_id || "").slice(0, 20);
      const key = String(item?.milestone_key || item?.id || "").slice(0, 50);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(weekId) || !VALID_MILESTONE_KEYS.has(key)) {
        continue;
      }
      const unlocked = item.unlocked ? 1 : 0;
      const notified = item.notified ? 1 : 0;
      const isSimulated = item.is_simulated ? 1 : 0;
      const progressValue = Number(item.progress_value) || 0;
      const progressTarget = Number(item.progress_target) || 0;
      const unlockedAt = unlocked
        ? (item.unlocked_at ? String(item.unlocked_at).slice(0, 19).replace("T", " ") : null)
        : null;

      await pool.query(
        `INSERT INTO weekly_milestones
           (user_id, week_id, milestone_key, unlocked, unlocked_at, notified, progress_value, progress_target, is_simulated)
         VALUES (?, ?, ?, ?, COALESCE(?, IF(? = 1, NOW(), NULL)), ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           unlocked = VALUES(unlocked),
           unlocked_at = COALESCE(unlocked_at, VALUES(unlocked_at)),
           notified = GREATEST(notified, VALUES(notified)),
           progress_value = VALUES(progress_value),
           progress_target = VALUES(progress_target),
           is_simulated = GREATEST(is_simulated, VALUES(is_simulated))`,
        [
          req.userId,
          weekId,
          key,
          unlocked,
          unlockedAt,
          unlocked,
          notified,
          progressValue,
          progressTarget,
          isSimulated,
        ]
      );
      updated += 1;
    }

    res.json({ updated });
  } catch (err) {
    console.error("Lỗi đồng bộ weekly_milestones:", err.message);
    res.status(500).json({ error: "Không thể đồng bộ huy hiệu tuần." });
  }
});

// POST /api/weekly-milestones/no-spend — Xác nhận một ngày không phát sinh chi tiêu
router.post("/no-spend", async (req, res) => {
  try {
    await ensureWeeklyMilestoneTables();
    const dayDate = String(req.body?.day_date || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dayDate)) {
      return res.status(400).json({ error: "Ngày xác nhận không hợp lệ." });
    }
    await pool.query(
      `INSERT IGNORE INTO no_spend_days (user_id, day_date) VALUES (?, ?)`,
      [req.userId, dayDate]
    );
    res.json({ day_date: dayDate, confirmed: true });
  } catch (err) {
    console.error("Lỗi lưu no_spend_days:", err.message);
    res.status(500).json({ error: "Không thể lưu xác nhận ngày không chi tiêu." });
  }
});

// DELETE /api/weekly-milestones — Reset toàn bộ tủ huy hiệu tuần (QA / TesterSandbox)
router.delete("/", async (req, res) => {
  try {
    await ensureWeeklyMilestoneTables();
    await pool.query("DELETE FROM weekly_milestones WHERE user_id = ?", [req.userId]);
    res.json({ reset: true });
  } catch (err) {
    console.error("Lỗi reset weekly_milestones:", err.message);
    res.status(500).json({ error: "Không thể reset tủ huy hiệu." });
  }
});

module.exports = router;
