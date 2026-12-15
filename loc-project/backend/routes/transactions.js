const express = require("express");
const pool = require("../db");
const { requireAuth } = require("../middleware/auth");
const { logTransactionTime } = require("../services/habitSchedulerAI");

const router = express.Router();
router.use(requireAuth); // mọi route bên dưới đều yêu cầu đăng nhập

// GET /api/transactions — danh sách giao dịch của người dùng hiện tại
router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, type, category, amount, note, COALESCE(nature, 'need') AS nature,
              COALESCE(is_virtual_deduction, 0) AS is_virtual_deduction,
              COALESCE(is_goal_disbursement, 0) AS is_goal_disbursement,
              COALESCE(is_borrowing, 0) AS is_borrowing,
              COALESCE(borrowing_purpose, '') AS borrowing_purpose,
              COALESCE(is_repaid, 0) AS is_repaid,
              DATE_FORMAT(tx_date, '%Y-%m-%d') AS date,
              DATE_FORMAT(tx_date, '%Y-%m-%d') AS transaction_date,
              DATE_FORMAT(COALESCE(logged_date, DATE(CONVERT_TZ(created_at, '+00:00', '+07:00')), tx_date), '%Y-%m-%d') AS logged_date
       FROM transactions WHERE user_id = ? ORDER BY tx_date DESC, id DESC`,
      [req.userId]
    );
    res.json({ transactions: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Không thể tải danh sách giao dịch." });
  }
});

// POST /api/transactions — thêm giao dịch mới
router.post("/", async (req, res) => {
  try {
    const {
      type,
      category,
      amount,
      note,
      date,
      transaction_date,
      nature,
      is_virtual_deduction,
      is_borrowing,
      borrowing_purpose,
      is_repaid,
    } = req.body;
    const isVirtualFlag = is_virtual_deduction ? 1 : 0;
    const isBorrowingFlag = (is_borrowing || category === "borrowing") ? 1 : 0;
    const borrowingPurposeStr = isBorrowingFlag ? String(borrowing_purpose || "").slice(0, 120) : "";
    const isRepaidFlag = isBorrowingFlag && is_repaid ? 1 : 0;

    if (!["income", "expense"].includes(type)) {
      return res.status(400).json({ error: "Loại giao dịch không hợp lệ." });
    }

    // Xác định bản chất chi tiêu: need (thiết yếu) hoặc want (mong muốn)
    const txNature = ["need", "want"].includes(nature)
      ? nature
      : (["entertainment", "shopping"].includes(category) ? "want" : "need");

    // Ngày thực tế ghi chép theo đồng hồ hệ thống (Việt Nam) - không cho phép người dùng chỉnh sửa
    const loggedDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());

    // Chuẩn hóa transaction_date theo múi giờ Việt Nam (YYYY-MM-DD)
    let txDate = transaction_date || date;
    if (!txDate) {
      txDate = loggedDate;
    } else if (typeof txDate === "string" && txDate.includes("T")) {
      const d = new Date(txDate);
      if (!isNaN(d.getTime())) {
        txDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(d);
      }
    }

    if (!category || !amount || Number(amount) <= 0 || !txDate) {
      return res.status(400).json({ error: "Vui lòng nhập đủ danh mục, số tiền hợp lệ và ngày." });
    }

    const [result] = await pool.query(
      "INSERT INTO transactions (user_id, type, category, amount, note, nature, tx_date, logged_date, is_virtual_deduction, is_borrowing, borrowing_purpose, is_repaid) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [req.userId, type, category, amount, note || "", txNature, txDate, loggedDate, isVirtualFlag, isBorrowingFlag, borrowingPurposeStr, isRepaidFlag]
    );

    // Âm thầm ghi nhận thời điểm tạo giao dịch cho HabitSchedulerAI (không chặn response)
    setImmediate(() => {
      logTransactionTime(req.userId, {
        transactionId: result.insertId,
        category,
        txDate,
      }).catch(() => {});
    });

    res.status(201).json({
      transaction: {
        id: result.insertId,
        type,
        category,
        amount: Number(amount),
        note: note || "",
        nature: txNature,
        date: txDate,
        transaction_date: txDate,
        logged_date: loggedDate,
        is_virtual_deduction: Boolean(isVirtualFlag),
        is_borrowing: Boolean(isBorrowingFlag),
        borrowing_purpose: borrowingPurposeStr,
        is_repaid: Boolean(isRepaidFlag),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Không thể lưu giao dịch." });
  }
});

// PUT /api/transactions/:id — cập nhật giao dịch (không cho phép sửa logged_date)
router.put("/:id", async (req, res) => {
  try {
    const {
      type,
      category,
      amount,
      note,
      date,
      transaction_date,
      nature,
      is_virtual_deduction,
      is_borrowing,
      borrowing_purpose,
      is_repaid,
    } = req.body;
    const isVirtualFlag = is_virtual_deduction ? 1 : 0;

    if (type && !["income", "expense"].includes(type)) {
      return res.status(400).json({ error: "Loại giao dịch không hợp lệ." });
    }

    let txDate = transaction_date || date;
    if (txDate && typeof txDate === "string" && txDate.includes("T")) {
      const d = new Date(txDate);
      if (!isNaN(d.getTime())) {
        txDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(d);
      }
    }

    if (amount !== undefined && Number(amount) <= 0) {
      return res.status(400).json({ error: "Số tiền giao dịch phải lớn hơn 0." });
    }

    // Kiểm tra giao dịch có thuộc về user không
    const [existing] = await pool.query(
      `SELECT id, type, category, amount, note, nature,
              COALESCE(is_borrowing, 0) AS is_borrowing,
              COALESCE(borrowing_purpose, '') AS borrowing_purpose,
              COALESCE(is_repaid, 0) AS is_repaid,
              DATE_FORMAT(tx_date, '%Y-%m-%d') AS date,
              DATE_FORMAT(COALESCE(logged_date, DATE(CONVERT_TZ(created_at, '+00:00', '+07:00')), tx_date), '%Y-%m-%d') AS logged_date
       FROM transactions WHERE id = ? AND user_id = ?`,
      [req.params.id, req.userId]
    );

    if (existing.length === 0) {
      return res.status(404).json({ error: "Không tìm thấy giao dịch hoặc không có quyền sửa." });
    }

    const current = existing[0];
    const updatedType = type || current.type;
    const updatedCategory = category || current.category;
    const updatedAmount = amount !== undefined ? Number(amount) : Number(current.amount);
    const updatedNote = note !== undefined ? note : current.note;
    const updatedNature = nature !== undefined ? nature : (current.nature || (["entertainment", "shopping"].includes(updatedCategory) ? "want" : "need"));
    const updatedDate = txDate || current.date;
    const updatedIsBorrowing = is_borrowing !== undefined
      ? ((is_borrowing || updatedCategory === "borrowing") ? 1 : 0)
      : (updatedCategory === "borrowing" ? 1 : (current.is_borrowing ? 1 : 0));
    const updatedBorrowingPurpose = updatedIsBorrowing
      ? String(borrowing_purpose !== undefined ? borrowing_purpose : (current.borrowing_purpose || "")).slice(0, 120)
      : "";
    const updatedIsRepaid = updatedIsBorrowing
      ? (is_repaid !== undefined ? (is_repaid ? 1 : 0) : (current.is_repaid ? 1 : 0))
      : 0;

    await pool.query(
      "UPDATE transactions SET type = ?, category = ?, amount = ?, note = ?, nature = ?, tx_date = ?, is_borrowing = ?, borrowing_purpose = ?, is_repaid = ? WHERE id = ? AND user_id = ?",
      [updatedType, updatedCategory, updatedAmount, updatedNote, updatedNature, updatedDate, updatedIsBorrowing, updatedBorrowingPurpose, updatedIsRepaid, req.params.id, req.userId]
    );

    res.json({
      transaction: {
        id: Number(req.params.id),
        type: updatedType,
        category: updatedCategory,
        amount: updatedAmount,
        note: updatedNote,
        nature: updatedNature,
        date: updatedDate,
        transaction_date: updatedDate,
        logged_date: current.logged_date,
        is_borrowing: Boolean(updatedIsBorrowing),
        borrowing_purpose: updatedBorrowingPurpose,
        is_repaid: Boolean(updatedIsRepaid),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Không thể cập nhật giao dịch." });
  }
});

// DELETE /api/transactions/:id — xoá giao dịch (chỉ của chính người dùng)
router.delete("/:id", async (req, res) => {
  try {
    const [result] = await pool.query(
      "DELETE FROM transactions WHERE id = ? AND user_id = ?",
      [req.params.id, req.userId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Không tìm thấy giao dịch." });
    }
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Không thể xoá giao dịch." });
  }
});

module.exports = router;
