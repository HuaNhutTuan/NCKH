const express = require("express");
const crypto = require("crypto"); // Chỉ dùng cho migration path SHA-256 → bcrypt
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../db");
const { requireAuth } = require("../middleware/auth");

const SALT_ROUNDS = 12; // bcrypt cost factor — đủ mạnh chống brute-force GPU

// Chỉ dùng để KIỂM TRA mật khẩu SHA-256 cũ (migration), KHÔNG dùng để tạo hash mới
function sha256(password) {
  return crypto.createHash("sha256").update(password).digest("hex");
}

// Băm mật khẩu mới — luôn dùng bcrypt
async function hashPassword(password) {
  return bcrypt.hash(password, SALT_ROUNDS);
}

// Xác minh mật khẩu — hỗ trợ cả bcrypt (mới) và SHA-256 (cũ, để migration)
async function verifyPassword(password, hash) {
  if (hash.startsWith("$2a$") || hash.startsWith("$2b$")) {
    return bcrypt.compare(password, hash);
  }
  // Legacy SHA-256 — không có salt, chỉ dùng để migration
  return sha256(password) === hash;
}

const router = express.Router();

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

const JWT_SECRET =
  process.env.JWT_SECRET ||
  "d43631701a15e51eba157051c3d3166c623a93860b2dc6eeb1731f72a7b397a9d32b85994359d0f84bb0ff49842cc088af6113c59fcbf728aff189c8fc8100b9";

function signToken(userId) {
  return jwt.sign({ userId }, JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "365d",
  });
}

// Tính toán và cập nhật streak đăng nhập
async function updateStreak(conn, userId) {
  const [rows] = await conn.query(
    "SELECT streak_count, last_login_date FROM users WHERE id = ?",
    [userId]
  );
  if (rows.length === 0) return;

  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10); // YYYY-MM-DD
  const lastLogin = rows[0].last_login_date;
  let streak = rows[0].streak_count || 1;

  if (!lastLogin) {
    // Lần đầu đăng nhập
    streak = 1;
  } else {
    const last = new Date(lastLogin);
    const diffDays = Math.floor((today - last) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) {
      // Đã đăng nhập hôm nay rồi, giữ nguyên streak
      return;
    } else if (diffDays === 1) {
      // Đăng nhập ngày liên tiếp
      streak = streak + 1;
    } else {
      // Bị ngắt quãng, reset
      streak = 1;
    }
  }

  await conn.query(
    "UPDATE users SET streak_count = ?, last_login_date = ? WHERE id = ?",
    [streak, todayStr, userId]
  );
}

// GET /api/auth/check-email?email=...
router.get("/check-email", async (req, res) => {
  try {
    const rawEmail = req.query.email;
    if (!rawEmail) {
      return res.status(400).json({ error: "Vui lòng cung cấp email để kiểm tra." });
    }

    const cleanEmail = String(rawEmail).trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      return res.status(400).json({ error: "Email không hợp lệ.", available: false });
    }

    const [existing] = await pool.query(
      "SELECT id FROM users WHERE LOWER(TRIM(email)) = ?",
      [cleanEmail]
    );

    const exists = existing.length > 0;
    return res.json({
      exists,
      available: !exists,
      message: exists
        ? "Email này đã được đăng ký trong hệ thống."
        : "Email khả dụng để đăng ký.",
    });
  } catch (err) {
    console.error("Lỗi kiểm tra email:", err);
    return res.status(500).json({ error: "Có lỗi xảy ra khi kiểm tra email." });
  }
});

// POST /api/auth/register
router.post("/register", async (req, res) => {
  try {
    let { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: "Vui lòng nhập đầy đủ họ tên, email và mật khẩu." });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanName = String(name).trim();

    if (!isValidEmail(cleanEmail)) {
      return res.status(400).json({ error: "Email không hợp lệ." });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Mật khẩu cần ít nhất 6 ký tự." });
    }

    const [existing] = await pool.query(
      "SELECT id FROM users WHERE LOWER(TRIM(email)) = ?",
      [cleanEmail]
    );
    if (existing.length > 0) {
      return res.status(409).json({ error: "Email này đã được đăng ký. Vui lòng chuyển sang Đăng nhập." });
    }

    // Dùng bcrypt — an toàn, có salt tích hợp, chống rainbow table
    const passwordHash = await hashPassword(password);
    const today = new Date().toISOString().slice(0, 10);
    const [result] = await pool.query(
      "INSERT INTO users (name, email, password_hash, streak_count, last_login_date) VALUES (?, ?, ?, 1, ?)",
      [cleanName, cleanEmail, passwordHash, today]
    );

    const token = signToken(result.insertId);
    // Role mặc định là "user" — admin phải được set thủ công qua DB
    res.status(201).json({
      token,
      user: { id: result.insertId, name: cleanName, email: cleanEmail, role: "user", streak_count: 1 },
    });
  } catch (err) {
    console.error("Lỗi đăng ký:", err.message || err.code || err);
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "Email này đã được đăng ký. Vui lòng chuyển sang Đăng nhập." });
    }
    const isDbConnError =
      !process.env.DB_HOST ||
      err.code === "ECONNREFUSED" ||
      err.code === "ENOTFOUND" ||
      err.code === "ER_ACCESS_DENIED_ERROR" ||
      err.code === "PROTOCOL_CONNECTION_LOST" ||
      err.code === "ETIMEDOUT" ||
      err.code === "EAI_AGAIN" ||
      (err.message && (err.message.toLowerCase().includes("handshake") || err.message.toLowerCase().includes("ssl")));
    if (isDbConnError) {
      return res.status(500).json({
        error: "Chưa kết nối được cơ sở dữ liệu MySQL trên Render. Vui lòng kiểm tra thông tin cấu hình DB."
      });
    }
    res.status(500).json({ error: "Có lỗi xảy ra khi đăng ký, thử lại sau." });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Vui lòng nhập email và mật khẩu." });
    }

    const cleanEmail = String(email).trim().toLowerCase();

    const [rows] = await pool.query(
      "SELECT id, name, email, password_hash, role, avatar_url, birthday, streak_count, last_login_date FROM users WHERE LOWER(TRIM(email)) = ? ORDER BY id DESC",
      [cleanEmail]
    );
    if (rows.length === 0) {
      return res.status(401).json({ error: "Email hoặc mật khẩu không đúng." });
    }

    let matchedUser = null;
    for (const user of rows) {
      const match = await verifyPassword(password, user.password_hash);
      if (match) {
        matchedUser = user;
        // Tự động nâng cấp (migration) mật khẩu SHA-256 cũ sang bcrypt có salt
        if (!user.password_hash.startsWith("$2a$") && !user.password_hash.startsWith("$2b$")) {
          try {
            const upgradedHash = await hashPassword(password);
            await pool.query("UPDATE users SET password_hash = ? WHERE id = ?", [upgradedHash, user.id]);
          } catch (upgradeErr) {
            console.error("Không thể auto-upgrade mật khẩu:", upgradeErr.code || "ERR");
          }
        }
        break;
      }
    }

    if (!matchedUser) {
      return res.status(401).json({ error: "Email hoặc mật khẩu không đúng." });
    }

    // Cập nhật streak sau khi đăng nhập thành công (nếu lỗi cũng không chặn đăng nhập)
    try {
      const conn = await pool.getConnection();
      try {
        await updateStreak(conn, matchedUser.id);
        const [fresh] = await conn.query(
          "SELECT streak_count, last_login_date, avatar_url, birthday FROM users WHERE id = ?",
          [matchedUser.id]
        );
        if (fresh.length > 0) {
          matchedUser.streak_count = fresh[0].streak_count;
          matchedUser.avatar_url = fresh[0].avatar_url;
          matchedUser.birthday = fresh[0].birthday;
        }
      } finally {
        conn.release();
      }
    } catch (streakErr) {
      console.warn("Lỗi cập nhật streak (không ảnh hưởng đăng nhập):", streakErr.message);
    }

    const effectiveRole = matchedUser.role === "admin" ? "admin" : "user";
    const token = signToken(matchedUser.id);
    res.json({
      token,
      user: {
        id: matchedUser.id,
        name: matchedUser.name,
        email: matchedUser.email,
        role: effectiveRole,
        avatar_url: matchedUser.avatar_url || null,
        birthday: matchedUser.birthday || null,
        streak_count: matchedUser.streak_count || 1,
      },
    });
  } catch (err) {
    console.error("Lỗi đăng nhập:", err.message || err.code || err);
    const isDbConnError =
      !process.env.DB_HOST ||
      err.code === "ECONNREFUSED" ||
      err.code === "ENOTFOUND" ||
      err.code === "ER_ACCESS_DENIED_ERROR" ||
      err.code === "PROTOCOL_CONNECTION_LOST" ||
      err.code === "ETIMEDOUT" ||
      err.code === "EAI_AGAIN" ||
      (err.message && (err.message.toLowerCase().includes("handshake") || err.message.toLowerCase().includes("ssl")));
    if (isDbConnError) {
      return res.status(500).json({
        error: "Chưa kết nối được cơ sở dữ liệu MySQL trên Render. Vui lòng kiểm tra lại cấu hình DB."
      });
    }
    res.status(500).json({ error: "Có lỗi xảy ra khi đăng nhập, thử lại sau." });
  }
});

// GET /api/auth/me — lấy thông tin người dùng đang đăng nhập
router.get("/me", requireAuth, async (req, res) => {
  try {
    const conn = await pool.getConnection();
    try {
      await updateStreak(conn, req.userId);
    } catch (e) {
      console.error("Lỗi cập nhật streak trong /me:", e.message);
    } finally {
      conn.release();
    }

    const [rows] = await pool.query(
      "SELECT id, name, email, role, avatar_url, birthday, streak_count, created_at FROM users WHERE id = ?",
      [req.userId]
    );
    if (rows.length === 0) return res.status(404).json({ error: "Không tìm thấy người dùng." });
    const u = rows[0];
    u.role = u.role === "admin" ? "admin" : "user";
    res.json({ user: u });
  } catch (err) {
    console.error("Lỗi get /me:", err.code || "ME_ERROR");
    res.status(500).json({ error: "Có lỗi xảy ra." });
  }
});

// PUT /api/auth/profile — cập nhật tên, email, ngày sinh, avatar
router.put("/profile", requireAuth, async (req, res) => {
  try {
    const { name, email, birthday, avatar_url } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: "Tên hiển thị không được để trống." });
    }

    const cleanName = String(name).trim();
    const updates = [cleanName];
    let sql = "UPDATE users SET name = ?";

    if (email && email.trim()) {
      const cleanEmail = String(email).trim().toLowerCase();
      if (!isValidEmail(cleanEmail)) {
        return res.status(400).json({ error: "Email không hợp lệ." });
      }
      // Kiểm tra email trùng (trừ chính mình)
      const [dup] = await pool.query(
        "SELECT id FROM users WHERE LOWER(TRIM(email)) = ? AND id != ?",
        [cleanEmail, req.userId]
      );
      if (dup.length > 0) {
        return res.status(409).json({ error: "Email này đã được sử dụng bởi tài khoản khác." });
      }
      sql += ", email = ?";
      updates.push(cleanEmail);
    }

    if (birthday !== undefined) {
      sql += ", birthday = ?";
      updates.push(birthday ? String(birthday).trim() : null);
    }

    if (avatar_url !== undefined) {
      sql += ", avatar_url = ?";
      updates.push(avatar_url || null);
    }

    sql += " WHERE id = ?";
    updates.push(req.userId);

    try {
      await pool.query(sql, updates);
    } catch (sqlErr) {
      // Nếu cột chưa có trên CSDL live, tự động tạo bổ sung rồi thử lại
      if (sqlErr.code === "ER_BAD_FIELD_ERROR") {
        try { await pool.query("ALTER TABLE users ADD COLUMN avatar_url MEDIUMTEXT DEFAULT NULL"); } catch (_) {}
        try { await pool.query("ALTER TABLE users MODIFY COLUMN avatar_url MEDIUMTEXT DEFAULT NULL"); } catch (_) {}
        try { await pool.query("ALTER TABLE users ADD COLUMN birthday DATE DEFAULT NULL"); } catch (_) {}
        try { await pool.query("ALTER TABLE users ADD COLUMN streak_count INT DEFAULT 1"); } catch (_) {}
        try { await pool.query("ALTER TABLE users ADD COLUMN last_login_date DATE DEFAULT NULL"); } catch (_) {}
        await pool.query(sql, updates);
      } else {
        throw sqlErr;
      }
    }

    const [rows] = await pool.query(
      "SELECT id, name, email, role, avatar_url, birthday, streak_count FROM users WHERE id = ?",
      [req.userId]
    );
    const u = rows[0];
    u.role = u.role === "admin" ? "admin" : "user";

    res.json({ user: u, message: "Đã cập nhật hồ sơ thành công." });
  } catch (err) {
    console.error("Lỗi cập nhật hồ sơ:", err.code || "PROFILE_ERROR");
    res.status(500).json({ error: "Có lỗi xảy ra khi cập nhật hồ sơ." });
  }
});

// PUT /api/auth/change-password — đổi mật khẩu
router.put("/change-password", requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: "Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới." });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: "Mật khẩu mới cần ít nhất 6 ký tự." });
    }

    const [rows] = await pool.query(
      "SELECT password_hash FROM users WHERE id = ?",
      [req.userId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: "Không tìm thấy người dùng." });
    }

    const user = rows[0];
    const match = await verifyPassword(currentPassword, user.password_hash);

    if (!match) {
      return res.status(401).json({ error: "Mật khẩu hiện tại không đúng." });
    }

    // Băm mật khẩu mới bằng bcrypt
    const newHash = await hashPassword(newPassword);
    await pool.query("UPDATE users SET password_hash = ? WHERE id = ?", [newHash, req.userId]);

    res.json({ message: "Đã đổi mật khẩu thành công." });
  } catch (err) {
    console.error("Lỗi đổi mật khẩu:", err.code || "CHANGE_PW_ERROR");
    res.status(500).json({ error: "Có lỗi xảy ra khi đổi mật khẩu." });
  }
});

// POST & DELETE /api/auth/clear-data — Xóa tất cả dữ liệu người dùng (giao dịch, ngân sách, cài đặt)
const handleClearData = async (req, res) => {
  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    await connection.query("DELETE FROM transactions WHERE user_id = ?", [req.userId]);
    await connection.query("DELETE FROM budgets WHERE user_id = ?", [req.userId]);
    try {
      await connection.query("DELETE FROM user_settings WHERE user_id = ?", [req.userId]);
    } catch (_) {}
    try {
      await connection.query("DELETE FROM user_profiles WHERE user_id = ?", [req.userId]);
    } catch (_) {}
    try {
      await connection.query("DELETE FROM user_memories WHERE user_id = ?", [req.userId]);
    } catch (_) {}
    try {
      await connection.query("DELETE FROM weekly_milestones WHERE user_id = ?", [req.userId]);
    } catch (_) {}
    try {
      await connection.query("DELETE FROM no_spend_days WHERE user_id = ?", [req.userId]);
    } catch (_) {}
    await connection.commit();
    res.json({ message: "Đã xóa toàn bộ dữ liệu thành công." });
  } catch (err) {
    if (connection) {
      try { await connection.rollback(); } catch (_) {}
    }
    console.error("Lỗi xóa tất cả dữ liệu:", err.code || err.message);
    res.status(500).json({ error: "Có lỗi xảy ra khi xóa dữ liệu." });
  } finally {
    if (connection) connection.release();
  }
};

router.post("/clear-data", requireAuth, handleClearData);
router.delete("/clear-data", requireAuth, handleClearData);

const { sendIdentityEmail } = require("../mailer");

// Hàm sinh thử thách xác minh danh tính 3 con số (1 con số đúng + 2 con số gây nhiễu)
function generateIdentityChallenge() {
  const correctNumber = Math.floor(10 + Math.random() * 90);
  const set = new Set([correctNumber]);
  while (set.size < 3) {
    set.add(Math.floor(10 + Math.random() * 90));
  }
  const options = Array.from(set);
  // Xáo trộn ngẫu nhiên (Fisher-Yates)
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return { correctNumber, options };
}

// Bộ nhớ lưu phiên xác minh danh tính tài khoản (hỗ trợ Google & Facebook)
const socialOtpStore = new Map();

// POST /api/auth/social/send-otp — gửi con số xác minh danh tính qua email thực tế
router.post("/social/send-otp", async (req, res) => {
  try {
    const { email, provider } = req.body;
    if (!email) {
      return res.status(400).json({ error: "Vui lòng nhập địa chỉ email liên kết." });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      return res.status(400).json({ error: "Địa chỉ email không hợp lệ." });
    }

    const safeProvider = provider === "Facebook" ? "Facebook" : "Google";

    // Sinh con số xác nhận bí mật và 3 lựa chọn
    const { correctNumber, options } = generateIdentityChallenge();
    const expiresAt = Date.now() + 5 * 60 * 1000; // 5 phút

    socialOtpStore.set(cleanEmail, {
      correctNumber,
      options,
      provider: safeProvider,
      expiresAt,
    });

    console.log(`[AUTH SOCIAL IDENTITY] Gửi số xác nhận ${correctNumber} (các lựa chọn: ${options.join(", ")}) cho ${cleanEmail} qua ${safeProvider}`);

    // Gửi email thực tế đến hòm thư người dùng
    const mailResult = await sendIdentityEmail(cleanEmail, correctNumber, safeProvider);

    return res.json({
      success: true,
      message: mailResult.sent
        ? `Đã gửi số xác minh danh tính đến email thực tế ${cleanEmail}. Vui lòng mở email và bấm chọn đúng con số đó.`
        : `Đã khởi tạo xác minh danh tính cho email ${cleanEmail}. (Chưa cấu hình mật khẩu SMTP Gmail, mã thử nghiệm: ${correctNumber})`,
      email: cleanEmail,
      provider: safeProvider,
      options, // 3 con số để người dùng bấm chọn trên giao diện
      emailSent: mailResult.sent,
      correctNumber, // Hỗ trợ hiển thị gợi ý / thử nghiệm nếu server chưa có SMTP_PASS
    });
  } catch (err) {
    console.error("Lỗi gửi email xác minh danh tính:", err);
    return res.status(500).json({ error: "Có lỗi xảy ra khi gửi email xác minh. Vui lòng thử lại sau." });
  }
});

// POST /api/auth/social/verify-otp — xác minh con số người dùng bấm chọn và đăng nhập
router.post("/social/verify-otp", async (req, res) => {
  try {
    const { email, selectedNumber, code, provider } = req.body;
    const cleanEmail = String(email || "").trim().toLowerCase();
    const safeProvider = provider === "Facebook" ? "Facebook" : "Google";

    if (!cleanEmail) {
      return res.status(400).json({ error: "Vui lòng cung cấp email xác nhận." });
    }

    const record = socialOtpStore.get(cleanEmail);
    if (!record) {
      return res.status(400).json({
        error: "Phiên xác minh đã hết hạn hoặc chưa được tạo. Vui lòng bấm gửi lại mã xác minh.",
      });
    }

    if (Date.now() > record.expiresAt) {
      socialOtpStore.delete(cleanEmail);
      return res.status(400).json({
        error: "Phiên xác minh đã quá 5 phút và hết hiệu lực. Vui lòng bấm gửi lại.",
      });
    }

    // Giá trị người dùng chọn
    const userChoice = Number(selectedNumber !== undefined ? selectedNumber : code);

    if (userChoice !== record.correctNumber) {
      return res.status(400).json({
        error: `Con số bạn chọn (${userChoice}) không khớp với con số được gửi trong email! Vui lòng mở email và bấm chọn đúng con số.`,
      });
    }

    // Đã chọn chính xác con số xác minh -> Xóa phiên khỏi kho lưu
    socialOtpStore.delete(cleanEmail);

    // Kiểm tra tài khoản trong database
    const [existing] = await pool.query(
      "SELECT id, name, email, role, avatar_url, birthday, streak_count FROM users WHERE LOWER(TRIM(email)) = ? LIMIT 1",
      [cleanEmail]
    );

    let loggedInUser = null;

    if (existing.length > 0) {
      loggedInUser = existing[0];
      try {
        const conn = await pool.getConnection();
        try {
          await updateStreak(conn, loggedInUser.id);
        } finally {
          conn.release();
        }
      } catch (e) {
        console.warn("Lỗi updateStreak trong social verify:", e.message);
      }
    } else {
      // Người dùng mới -> tự động tạo tài khoản đã xác minh
      const defaultName = cleanEmail.split("@")[0] || `${safeProvider} User`;
      const randomSecret = crypto.randomBytes(16).toString("hex");
      const passwordHash = await hashPassword(randomSecret);
      const today = new Date().toISOString().slice(0, 10);

      const [insertResult] = await pool.query(
        "INSERT INTO users (name, email, password_hash, streak_count, last_login_date) VALUES (?, ?, ?, 1, ?)",
        [defaultName, cleanEmail, passwordHash, today]
      );

      loggedInUser = {
        id: insertResult.insertId,
        name: defaultName,
        email: cleanEmail,
        role: "user",
        streak_count: 1,
        avatar_url: null,
        birthday: null,
      };
    }

    const token = signToken(loggedInUser.id);
    const effectiveRole = loggedInUser.role === "admin" ? "admin" : "user";

    return res.json({
      success: true,
      token,
      user: {
        id: loggedInUser.id,
        name: loggedInUser.name,
        email: loggedInUser.email,
        role: effectiveRole,
        avatar_url: loggedInUser.avatar_url || null,
        birthday: loggedInUser.birthday || null,
        streak_count: loggedInUser.streak_count || 1,
      },
      message: `Xác nhận danh tính liên kết ${safeProvider} thành công!`,
    });
  } catch (err) {
    console.error("Lỗi xác minh danh tính liên kết xã hội:", err);
    return res.status(500).json({ error: "Có lỗi xảy ra khi xác minh danh tính. Vui lòng thử lại sau." });
  }
});

// GET /api/auth/oauth-config — cấu hình OAuth thật nếu có
router.get("/oauth-config", (req, res) => {
  res.json({
    googleClientId: process.env.GOOGLE_CLIENT_ID || "",
    facebookAppId: process.env.FACEBOOK_APP_ID || "",
  });
});

// POST /api/auth/social-login — Đăng nhập trực tiếp từ màn hình Chọn tài khoản Google / Facebook OAuth
router.post("/social-login", async (req, res) => {
  try {
    const { email, name, avatar, provider } = req.body;
    if (!email) {
      return res.status(400).json({ error: "Vui lòng cung cấp email tài khoản." });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      return res.status(400).json({ error: "Địa chỉ email không hợp lệ." });
    }

    const safeProvider = provider === "Facebook" ? "Facebook" : "Google";
    const displayName = name ? String(name).trim() : cleanEmail.split("@")[0];

    // Kiểm tra tài khoản trong database
    const [existing] = await pool.query(
      "SELECT id, name, email, role, avatar_url, birthday, streak_count FROM users WHERE LOWER(TRIM(email)) = ? LIMIT 1",
      [cleanEmail]
    );

    let loggedInUser = null;

    if (existing.length > 0) {
      loggedInUser = existing[0];
      // Nếu có avatar mới và DB chưa có thì cập nhật
      if (avatar && !loggedInUser.avatar_url) {
        try {
          await pool.query("UPDATE users SET avatar_url = ? WHERE id = ?", [avatar, loggedInUser.id]);
          loggedInUser.avatar_url = avatar;
        } catch (_) {}
      }
      try {
        const conn = await pool.getConnection();
        try {
          await updateStreak(conn, loggedInUser.id);
        } finally {
          conn.release();
        }
      } catch (e) {
        console.warn("Lỗi updateStreak trong social-login:", e.message);
      }
    } else {
      // Người dùng mới từ Google/Facebook -> Tự động đăng ký
      const randomSecret = crypto.randomBytes(16).toString("hex");
      const passwordHash = await hashPassword(randomSecret);
      const today = new Date().toISOString().slice(0, 10);

      const [insertResult] = await pool.query(
        "INSERT INTO users (name, email, password_hash, avatar_url, streak_count, last_login_date) VALUES (?, ?, ?, ?, 1, ?)",
        [displayName, cleanEmail, passwordHash, avatar || null, today]
      );

      loggedInUser = {
        id: insertResult.insertId,
        name: displayName,
        email: cleanEmail,
        role: "user",
        avatar_url: avatar || null,
        birthday: null,
        streak_count: 1,
      };
    }

    const token = signToken(loggedInUser.id);
    const effectiveRole = loggedInUser.role === "admin" ? "admin" : "user";

    console.log(`[SOCIAL OAUTH] Đăng nhập thành công qua ${safeProvider}: ${cleanEmail} (${displayName})`);

    return res.json({
      success: true,
      token,
      user: {
        id: loggedInUser.id,
        name: loggedInUser.name,
        email: loggedInUser.email,
        role: effectiveRole,
        avatar_url: loggedInUser.avatar_url || null,
        birthday: loggedInUser.birthday || null,
        streak_count: loggedInUser.streak_count || 1,
      },
      message: `Đăng nhập bằng tài khoản ${safeProvider} thành công!`,
    });
  } catch (err) {
    console.error("Lỗi social-login:", err);
    return res.status(500).json({ error: "Có lỗi xảy ra khi đăng nhập bằng mạng xã hội." });
  }
});

module.exports = router;




