import React, { useState, useRef, useEffect } from "react";
import {
  X, Camera, User, Flame, Lock, Eye, EyeOff, Save, LogOut,
  Calendar, Mail, ChevronDown, ChevronUp, Edit3, Trash2,
  Sparkles, Brain, Plus, Target, Wallet, MessageSquare
} from "lucide-react";
import { authApi, personalizationApi } from "../../api";
import { formatThousands, parseThousands, handleNumericChange } from "../../utils/format";
import ConfirmModal from "./ConfirmModal";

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

function formatDate(dateStr) {
  if (!dateStr) return "";
  try {
    const d = new Date(dateStr);
    if (isNaN(d)) return dateStr;
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  } catch { return dateStr; }
}

function toInputDate(dateStr) {
  if (!dateStr) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  try {
    const d = new Date(dateStr);
    return d.toISOString().slice(0, 10);
  } catch { return ""; }
}

function AvatarCircle({ avatarUrl, name, size = 80, onClick }) {
  const initials = name
    ? name.trim().split(" ").filter(Boolean).slice(-2).map((w) => w[0].toUpperCase()).join("")
    : "?";
  return (
    <div
      onClick={onClick}
      style={{
        width: size, height: size, borderRadius: "50%",
        background: avatarUrl ? "transparent" : `linear-gradient(135deg, ${T.teal}, ${T.tealDark})`,
        display: "flex", alignItems: "center", justifyContent: "center",
        overflow: "hidden", cursor: onClick ? "pointer" : "default",
        border: `3px solid ${T.teal}`,
        boxShadow: "0 4px 16px rgba(31,111,99,0.25)",
        position: "relative", flexShrink: 0,
      }}
    >
      {avatarUrl ? (
        <img src={avatarUrl} alt="avatar" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      ) : (
        <span style={{ fontSize: size * 0.36, fontWeight: 700, color: "#fff", fontFamily: "'Space Grotesk', sans-serif" }}>
          {initials}
        </span>
      )}
      {onClick && (
        <div style={{
          position: "absolute", inset: 0, borderRadius: "50%",
          background: "rgba(0,0,0,0.32)",
          display: "flex", alignItems: "center", justifyContent: "center",
          opacity: 0, transition: "opacity 0.18s",
        }}
          className="avatar-overlay"
        >
          <Camera size={size * 0.28} color="#fff" />
        </div>
      )}
    </div>
  );
}

function compressImage(file, maxSize = 320, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        if (width > height) {
          if (width > maxSize) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          }
        } else {
          if (height > maxSize) {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => reject(new Error("Không thể đọc tệp ảnh."));
      img.src = e.target.result;
    };
    reader.onerror = () => reject(new Error("Không thể tải tệp ảnh."));
    reader.readAsDataURL(file);
  });
}

const MEM_CAT_META = {
  financial_capacity: { label: "Năng lực tài chính", color: "#0F766E", bg: "rgba(15,118,110,0.1)" },
  habit: { label: "Thói quen", color: "#B45309", bg: "rgba(217,164,65,0.16)" },
  goal: { label: "Mục tiêu", color: "#1D4ED8", bg: "rgba(59,130,246,0.12)" },
  preference: { label: "Sở thích", color: "#7C3AED", bg: "rgba(124,58,237,0.1)" },
  context: { label: "Hoàn cảnh", color: "#4B5563", bg: "rgba(107,114,128,0.12)" },
};

export default function ProfileModal({ user, token, onClose, onLogout, onUserUpdate, onClearData, initialTab = "account" }) {
  const [activeTab, setActiveTab] = useState(initialTab); // "account" | "personalization"
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [birthday, setBirthday] = useState(toInputDate(user?.birthday || ""));
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || "");
  const [showPwSection, setShowPwSection] = useState(false);
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [toast, setToast] = useState(null); // { type: 'success'|'error', msg }
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [clearing, setClearing] = useState(false);
  const fileInputRef = useRef(null);

  // State Cá nhân hóa AI & Trí nhớ
  const [aiLoading, setAiLoading] = useState(false);
  const [savingAi, setSavingAi] = useState(false);
  const [aiProfile, setAiProfile] = useState({
    occupation: "",
    living_situation: "",
    income_source: "",
    monthly_income_estimate: "",
    financial_goal: "",
    saving_target_amount: "",
    risk_tolerance: "balanced",
    spending_habits_note: "",
    communication_style: "socratic",
  });
  const [memories, setMemories] = useState([]);
  const [insights, setInsights] = useState(null);
  const [newMemCat, setNewMemCat] = useState("habit");
  const [newMemFact, setNewMemFact] = useState("");
  const [addingMem, setAddingMem] = useState(false);

  const streak = user?.streak_count || 1;

  useEffect(() => {
    if (!token) return;
    setAiLoading(true);
    personalizationApi
      .get(token)
      .then((res) => {
        if (res.profile) {
          setAiProfile({
            occupation: res.profile.occupation || "",
            living_situation: res.profile.living_situation || "",
            income_source: res.profile.income_source || "",
            monthly_income_estimate: res.profile.monthly_income_estimate
              ? formatThousands(res.profile.monthly_income_estimate)
              : "",
            financial_goal: res.profile.financial_goal || "",
            saving_target_amount: res.profile.saving_target_amount
              ? formatThousands(res.profile.saving_target_amount)
              : "",
            risk_tolerance: res.profile.risk_tolerance || "balanced",
            spending_habits_note: res.profile.spending_habits_note || "",
            communication_style: res.profile.communication_style || "socratic",
          });
        }
        setMemories(res.memories || []);
        setInsights(res.insights || null);
      })
      .catch(() => {})
      .finally(() => setAiLoading(false));
  }, [token]);

  async function handleSaveAiProfile() {
    setSavingAi(true);
    try {
      await personalizationApi.updateProfile(token, {
        ...aiProfile,
        monthly_income_estimate: parseThousands(aiProfile.monthly_income_estimate) || 0,
        saving_target_amount: parseThousands(aiProfile.saving_target_amount) || 0,
      });
      setToast({ type: "success", msg: "Đã lưu hồ sơ cá nhân hóa! Tuấn sẽ trả lời sát thực tế hơn." });
    } catch (err) {
      setToast({ type: "error", msg: err.message || "Không thể lưu hồ sơ cá nhân hóa." });
    } finally {
      setSavingAi(false);
    }
  }

  async function handleAddMemory(e) {
    e?.preventDefault();
    const fact = newMemFact.trim();
    if (fact.length < 3) {
      setToast({ type: "error", msg: "Nội dung ghi nhớ cần ít nhất 3 ký tự." });
      return;
    }
    setAddingMem(true);
    try {
      const res = await personalizationApi.addMemory(token, { category: newMemCat, fact });
      if (res.memory) {
        setMemories((prev) => [res.memory, ...prev]);
        setNewMemFact("");
        setToast({ type: "success", msg: "Tuấn đã ghi nhớ thông tin mới!" });
      }
    } catch (err) {
      setToast({ type: "error", msg: err.message || "Không thể thêm ghi nhớ." });
    } finally {
      setAddingMem(false);
    }
  }

  async function handleDeleteMemory(id) {
    try {
      await personalizationApi.deleteMemory(token, id);
      setMemories((prev) => prev.filter((m) => m.id !== id));
    } catch (err) {
      setToast({ type: "error", msg: err.message || "Không thể xóa ghi nhớ." });
    }
  }

  async function handleClearMemories() {
    try {
      await personalizationApi.clearMemories(token);
      setMemories([]);
      setToast({ type: "success", msg: "Đã xóa toàn bộ trí nhớ hội thoại của Tuấn." });
    } catch (err) {
      setToast({ type: "error", msg: err.message || "Không thể xóa trí nhớ." });
    }
  }

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  async function handleAvatarChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setToast({ type: "error", msg: "Vui lòng chọn một tệp hình ảnh hợp lệ." });
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setToast({ type: "error", msg: "Ảnh tối đa 15MB." });
      return;
    }
    try {
      const compressed = await compressImage(file, 320, 0.85);
      setAvatarUrl(compressed);
      setToast({ type: "success", msg: "Đã chọn ảnh. Bấm 'Lưu thông tin' để cập nhật!" });
    } catch (err) {
      setToast({ type: "error", msg: "Không thể xử lý ảnh, vui lòng thử lại." });
    }
  }

  async function handleSaveProfile() {
    if (!name.trim()) {
      setToast({ type: "error", msg: "Tên hiển thị không được để trống." });
      return;
    }
    setSaving(true);
    try {
      const data = await authApi.updateProfile(token, { name, email, birthday: birthday || null, avatar_url: avatarUrl || null });
      setToast({ type: "success", msg: "Đã lưu hồ sơ thành công!" });
      if (onUserUpdate && data.user) onUserUpdate(data.user);
    } catch (err) {
      setToast({ type: "error", msg: err.message || "Có lỗi khi lưu hồ sơ." });
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePassword() {
    if (!currentPw || !newPw || !confirmPw) {
      setToast({ type: "error", msg: "Vui lòng điền đầy đủ các trường mật khẩu." });
      return;
    }
    if (newPw !== confirmPw) {
      setToast({ type: "error", msg: "Mật khẩu mới và xác nhận không khớp." });
      return;
    }
    if (newPw.length < 6) {
      setToast({ type: "error", msg: "Mật khẩu mới cần ít nhất 6 ký tự." });
      return;
    }
    setSavingPw(true);
    try {
      await authApi.changePassword(token, { currentPassword: currentPw, newPassword: newPw });
      setToast({ type: "success", msg: "Đã đổi mật khẩu thành công!" });
      setCurrentPw(""); setNewPw(""); setConfirmPw("");
      setShowPwSection(false);
    } catch (err) {
      setToast({ type: "error", msg: err.message || "Có lỗi khi đổi mật khẩu." });
    } finally {
      setSavingPw(false);
    }
  }

  async function handleClearAllData() {
    setClearing(true);
    try {
      const res = await authApi.clearData(token);
      setToast({ type: "success", msg: res?.message || "Đã xóa tất cả dữ liệu thành công!" });
      setShowClearConfirm(false);
      if (onClearData) {
        onClearData();
      }
    } catch (err) {
      setToast({ type: "error", msg: err.message || "Có lỗi khi xóa dữ liệu." });
      setShowClearConfirm(false);
    } finally {
      setClearing(false);
    }
  }

  return (
    <>
      <style>{`
        .avatar-card:hover .avatar-overlay { opacity: 1 !important; }
        .profile-input {
          width: 100%; box-sizing: border-box;
          border-radius: 10px; border: 1.5px solid ${T.border};
          padding: 9px 12px; font-size: 13px; outline: none;
          background: ${T.card}; color: ${T.ink}; font-family: inherit;
          transition: border-color 0.18s;
        }
        .profile-input:focus { border-color: ${T.teal}; }
        .profile-input:disabled { opacity: 0.55; cursor: not-allowed; }
        .pw-toggle {
          position: absolute; right: 10px; top: 50%;
          transform: translateY(-50%); background: none; border: none;
          cursor: pointer; color: ${T.inkSoft}; padding: 2px;
          display: flex; align-items: center;
        }
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(18px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes slideDown {
          from { opacity: 0; max-height: 0; }
          to   { opacity: 1; max-height: 600px; }
        }
      `}</style>

      {/* Overlay */}
      <div
        onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        style={{
          position: "fixed", inset: 0, zIndex: 9000,
          background: "rgba(18,63,56,0.55)",
          backdropFilter: "blur(4px)",
          display: "flex", alignItems: "flex-end", justifyContent: "center",
        }}
      >
        {/* Modal sheet — từ dưới lên */}
        <div
          style={{
            width: "100%", maxWidth: 420,
            background: T.paper,
            borderRadius: "22px 22px 0 0",
            boxShadow: "0 -8px 40px rgba(0,0,0,0.22)",
            maxHeight: "92dvh",
            overflowY: "auto",
            animation: "fadeInUp 0.28s cubic-bezier(0.2,0.8,0.2,1)",
            paddingBottom: "env(safe-area-inset-bottom, 12px)",
          }}
        >
          {/* Handle bar */}
          <div style={{ display: "flex", justifyContent: "center", padding: "10px 0 4px" }}>
            <div style={{ width: 40, height: 4, borderRadius: 2, background: T.border }} />
          </div>

          {/* Header */}
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "6px 18px 10px", borderBottom: `1px solid ${T.border}`,
          }}>
            <span style={{ fontSize: 16, fontWeight: 700, color: T.tealDark, fontFamily: "'Space Grotesk', sans-serif" }}>
              Hồ sơ & Cá nhân hóa AI
            </span>
            <button
              onClick={onClose}
              style={{
                background: "none", border: "none", cursor: "pointer",
                color: T.inkSoft, padding: 4, borderRadius: 8,
                display: "flex", alignItems: "center",
              }}
            >
              <X size={20} />
            </button>
          </div>

          {/* Tabs: Tài khoản | Cá nhân hóa AI */}
          <div style={{ display: "flex", gap: 8, padding: "10px 18px 0" }}>
            <button
              type="button"
              onClick={() => setActiveTab("account")}
              style={{
                flex: 1, padding: "8px 10px", borderRadius: 10, cursor: "pointer",
                border: `1.5px solid ${activeTab === "account" ? T.teal : T.border}`,
                background: activeTab === "account" ? "rgba(31,111,99,0.1)" : T.card,
                color: activeTab === "account" ? T.tealDark : T.inkSoft,
                fontSize: 12.5, fontWeight: 700,
                display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
              }}
            >
              <User size={14} /> Tài khoản
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("personalization")}
              style={{
                flex: 1, padding: "8px 10px", borderRadius: 10, cursor: "pointer",
                border: `1.5px solid ${activeTab === "personalization" ? T.teal : T.border}`,
                background: activeTab === "personalization" ? "rgba(31,111,99,0.1)" : T.card,
                color: activeTab === "personalization" ? T.tealDark : T.inkSoft,
                fontSize: 12.5, fontWeight: 700,
                display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
              }}
            >
              <Brain size={14} /> Cá nhân hóa AI ({memories.length})
            </button>
          </div>

          {/* Body */}
          <div style={{ padding: "14px 18px 10px" }}>

            {/* Toast */}
            {toast && (
              <div style={{
                marginBottom: 12, padding: "9px 14px", borderRadius: 10,
                background: toast.type === "success" ? "rgba(31,111,99,0.12)" : "rgba(174,76,59,0.12)",
                border: `1px solid ${toast.type === "success" ? T.teal : T.brick}`,
                color: toast.type === "success" ? T.teal : T.brick,
                fontSize: 12.5, fontWeight: 600,
              }}>
                {toast.type === "success" ? "✅ " : "⚠️ "}{toast.msg}
              </div>
            )}

            {activeTab === "personalization" ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div style={{
                  padding: "10px 12px", borderRadius: 12,
                  background: "linear-gradient(135deg, rgba(31,111,99,0.08), rgba(217,164,65,0.09))",
                  border: `1px solid ${T.border}`, fontSize: 12, color: T.ink, lineHeight: 1.45,
                }}>
                  <div style={{ fontWeight: 700, color: T.tealDark, display: "flex", alignItems: "center", gap: 5, marginBottom: 3 }}>
                    <Sparkles size={14} color={T.gold} /> Trợ lý Tuấn hiểu bạn hơn
                  </div>
                  Cập nhật hoàn cảnh, thu nhập và mục tiêu để Tuấn tư vấn vừa túi tiền và đúng thói quen của riêng bạn.
                </div>

                {/* Insights tự động từ Sổ giao dịch */}
                {insights && (
                  <div style={{
                    padding: "10px 12px", borderRadius: 12, background: T.card,
                    border: `1px solid ${T.border}`, fontSize: 11.5, color: T.inkSoft,
                  }}>
                    <div style={{ fontWeight: 700, color: T.tealDark, marginBottom: 6, fontSize: 12 }}>
                      Dữ liệu Tuấn đang phân tích từ Sổ giao dịch:
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                      <div>• Hạn mức an toàn hôm nay: <strong style={{ color: T.ink }}>{Number(insights.financial?.dailyLimit || 0).toLocaleString("vi-VN")}đ/ngày</strong> (còn {insights.financial?.daysRemaining || 1} ngày tới kỳ nhận tiền)</div>
                      {insights.habits?.txCount30d > 0 && (
                        <div>• Nhịp chi 30 ngày: ngày thường <strong style={{ color: T.ink }}>{Number(insights.habits.avgWeekdaySpend || 0).toLocaleString("vi-VN")}đ</strong> | cuối tuần <strong style={{ color: T.ink }}>{Number(insights.habits.avgWeekendSpend || 0).toLocaleString("vi-VN")}đ</strong></div>
                      )}
                      {insights.habits?.repeatedItems?.length > 0 && (
                        <div>• Khoản chi lặp lại nhiều: <strong style={{ color: T.ink }}>{insights.habits.repeatedItems.slice(0, 3).map((r) => `${r.label} (${r.count} lần)`).join(", ")}</strong></div>
                      )}
                    </div>
                  </div>
                )}

                {aiLoading ? (
                  <div style={{ textAlign: "center", padding: "18px 0", fontSize: 12.5, color: T.inkSoft }}>
                    Đang tải hồ sơ cá nhân hóa...
                  </div>
                ) : (
                  <>
                    {/* Nghề nghiệp / Tình trạng */}
                    <div>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: T.inkSoft, display: "block", marginBottom: 5 }}>
                        Bạn đang là ai / công việc hiện tại
                      </label>
                      <input
                        className="profile-input"
                        value={aiProfile.occupation}
                        onChange={(e) => setAiProfile((p) => ({ ...p, occupation: e.target.value }))}
                        placeholder="VD: Sinh viên năm 2, làm thêm phục vụ..."
                      />
                      <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginTop: 6 }}>
                        {["Sinh viên", "Sinh viên làm thêm", "Mới đi làm", "Freelancer"].map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => setAiProfile((p) => ({ ...p, occupation: tag }))}
                            style={{
                              padding: "3px 8px", borderRadius: 12, fontSize: 10.5, cursor: "pointer",
                              border: `1px solid ${aiProfile.occupation === tag ? T.teal : T.border}`,
                              background: aiProfile.occupation === tag ? "rgba(31,111,99,0.1)" : T.card,
                              color: aiProfile.occupation === tag ? T.tealDark : T.inkSoft, fontWeight: 600,
                            }}
                          >
                            {tag}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Hoàn cảnh sống */}
                    <div>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: T.inkSoft, display: "block", marginBottom: 5 }}>
                        Hoàn cảnh sinh hoạt
                      </label>
                      <input
                        className="profile-input"
                        value={aiProfile.living_situation}
                        onChange={(e) => setAiProfile((p) => ({ ...p, living_situation: e.target.value }))}
                        placeholder="VD: Ở trọ tự lập, ở KTX, ở cùng gia đình..."
                      />
                      <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginTop: 6 }}>
                        {["Ở trọ tự lập", "Ở ký túc xá", "Ở cùng gia đình"].map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => setAiProfile((p) => ({ ...p, living_situation: tag }))}
                            style={{
                              padding: "3px 8px", borderRadius: 12, fontSize: 10.5, cursor: "pointer",
                              border: `1px solid ${aiProfile.living_situation === tag ? T.teal : T.border}`,
                              background: aiProfile.living_situation === tag ? "rgba(31,111,99,0.1)" : T.card,
                              color: aiProfile.living_situation === tag ? T.tealDark : T.inkSoft, fontWeight: 600,
                            }}
                          >
                            {tag}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Nguồn thu nhập & Mức thu nhập hàng tháng */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                      <div>
                        <label style={{ fontSize: 11.5, fontWeight: 600, color: T.inkSoft, display: "block", marginBottom: 5 }}>
                          <Wallet size={11} style={{ verticalAlign: "middle", marginRight: 3 }} />
                          Nguồn thu chính
                        </label>
                        <input
                          className="profile-input"
                          value={aiProfile.income_source}
                          onChange={(e) => setAiProfile((p) => ({ ...p, income_source: e.target.value }))}
                          placeholder="Gia đình gửi / Lương"
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: 11.5, fontWeight: 600, color: T.inkSoft, display: "block", marginBottom: 5 }}>
                          Thu nhập dự kiến/tháng
                        </label>
                        <input
                          className="profile-input"
                          inputMode="numeric"
                          value={aiProfile.monthly_income_estimate}
                          onChange={(e) => handleNumericChange(e, (v) => setAiProfile((p) => ({ ...p, monthly_income_estimate: v })))}
                          placeholder="VD: 3.500.000"
                        />
                      </div>
                    </div>

                    {/* Mục tiêu tài chính */}
                    <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 8 }}>
                      <div>
                        <label style={{ fontSize: 11.5, fontWeight: 600, color: T.inkSoft, display: "block", marginBottom: 5 }}>
                          <Target size={11} style={{ verticalAlign: "middle", marginRight: 3 }} />
                          Mục tiêu tài chính chính
                        </label>
                        <input
                          className="profile-input"
                          value={aiProfile.financial_goal}
                          onChange={(e) => setAiProfile((p) => ({ ...p, financial_goal: e.target.value }))}
                          placeholder="VD: Mua laptop, không âm cuối tháng..."
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: 11.5, fontWeight: 600, color: T.inkSoft, display: "block", marginBottom: 5 }}>
                          Số tiền mục tiêu
                        </label>
                        <input
                          className="profile-input"
                          inputMode="numeric"
                          value={aiProfile.saving_target_amount}
                          onChange={(e) => handleNumericChange(e, (v) => setAiProfile((p) => ({ ...p, saving_target_amount: v })))}
                          placeholder="VD: 5.000.000"
                        />
                      </div>
                    </div>

                    {/* Thói quen tự mô tả */}
                    <div>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: T.inkSoft, display: "block", marginBottom: 5 }}>
                        Thói quen / sở thích chi tiêu của bạn
                      </label>
                      <textarea
                        className="profile-input"
                        rows={2}
                        value={aiProfile.spending_habits_note}
                        onChange={(e) => setAiProfile((p) => ({ ...p, spending_habits_note: e.target.value }))}
                        placeholder="VD: Hay uống trà sữa buổi chiều, cuối tuần hay đi ăn với bạn, đang cắt giảm mua sắm Shopee..."
                        style={{ resize: "vertical" }}
                      />
                    </div>

                    {/* Phong cách trả lời & Mức kỷ luật */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                      <div>
                        <label style={{ fontSize: 11.5, fontWeight: 600, color: T.inkSoft, display: "block", marginBottom: 5 }}>
                          <MessageSquare size={11} style={{ verticalAlign: "middle", marginRight: 3 }} />
                          Phong cách của Tuấn
                        </label>
                        <select
                          className="profile-input"
                          value={aiProfile.communication_style}
                          onChange={(e) => setAiProfile((p) => ({ ...p, communication_style: e.target.value }))}
                        >
                          <option value="socratic">Gợi mở Socratic</option>
                          <option value="gentle">Nhẹ nhàng khích lệ</option>
                          <option value="direct">Thẳng thắn thực tế</option>
                        </select>
                      </div>
                      <div>
                        <label style={{ fontSize: 11.5, fontWeight: 600, color: T.inkSoft, display: "block", marginBottom: 5 }}>
                          Mức ưu tiên tiết kiệm
                        </label>
                        <select
                          className="profile-input"
                          value={aiProfile.risk_tolerance}
                          onChange={(e) => setAiProfile((p) => ({ ...p, risk_tolerance: e.target.value }))}
                        >
                          <option value="conservative">Tiết kiệm chặt</option>
                          <option value="balanced">Cân bằng 50/30/20</option>
                          <option value="flexible">Linh hoạt trải nghiệm</option>
                        </select>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleSaveAiProfile}
                      disabled={savingAi}
                      style={{
                        width: "100%", padding: "10px", borderRadius: 12,
                        background: `linear-gradient(135deg, ${T.teal}, ${T.tealDark})`,
                        color: "#fff", border: "none", fontSize: 13.5, fontWeight: 700,
                        cursor: savingAi ? "not-allowed" : "pointer", opacity: savingAi ? 0.7 : 1,
                        display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
                      }}
                    >
                      <Save size={15} />
                      {savingAi ? "Đang lưu..." : "Lưu hồ sơ cá nhân hóa AI"}
                    </button>

                    {/* Trí nhớ dài hạn của Tuấn */}
                    <div style={{ borderTop: `1px solid ${T.border}`, paddingTop: 12 }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color: T.tealDark, display: "flex", alignItems: "center", gap: 5 }}>
                          <Brain size={14} color={T.teal} /> Trí nhớ dài hạn của Tuấn ({memories.length})
                        </span>
                        {memories.length > 0 && (
                          <button
                            type="button"
                            onClick={handleClearMemories}
                            style={{
                              background: "none", border: "none", color: T.brick,
                              fontSize: 11, fontWeight: 600, cursor: "pointer", textDecoration: "underline",
                            }}
                          >
                            Xóa tất cả
                          </button>
                        )}
                      </div>

                      <form onSubmit={handleAddMemory} style={{ display: "flex", gap: 6, marginBottom: 10 }}>
                        <select
                          className="profile-input"
                          value={newMemCat}
                          onChange={(e) => setNewMemCat(e.target.value)}
                          style={{ width: 125, flexShrink: 0, padding: "7px 8px", fontSize: 11.5 }}
                        >
                          <option value="habit">Thói quen</option>
                          <option value="financial_capacity">Tài chính</option>
                          <option value="goal">Mục tiêu</option>
                          <option value="preference">Sở thích</option>
                          <option value="context">Hoàn cảnh</option>
                        </select>
                        <input
                          className="profile-input"
                          value={newMemFact}
                          onChange={(e) => setNewMemFact(e.target.value)}
                          placeholder="Thêm điều muốn Tuấn nhớ..."
                          style={{ flex: 1, padding: "7px 10px", fontSize: 12 }}
                        />
                        <button
                          type="submit"
                          disabled={addingMem}
                          style={{
                            padding: "0 11px", borderRadius: 10, border: "none",
                            background: T.teal, color: "#fff", cursor: "pointer",
                            display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                          }}
                          title="Thêm ghi nhớ"
                        >
                          <Plus size={16} />
                        </button>
                      </form>

                      {memories.length === 0 ? (
                        <div style={{
                          padding: "12px", borderRadius: 10, background: T.card,
                          border: `1px dashed ${T.border}`, fontSize: 11.5, color: T.inkSoft, textAlign: "center",
                        }}>
                          Tuấn sẽ tự động ghi nhớ hoàn cảnh, thói quen và mục tiêu của bạn khi trò chuyện, hoặc bạn có thể thêm ở trên.
                        </div>
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 220, overflowY: "auto" }}>
                          {memories.map((m) => {
                            const meta = MEM_CAT_META[m.category] || MEM_CAT_META.context;
                            return (
                              <div
                                key={m.id}
                                style={{
                                  display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8,
                                  padding: "8px 10px", borderRadius: 10, background: T.card, border: `1px solid ${T.border}`,
                                }}
                              >
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 3 }}>
                                    <span style={{
                                      fontSize: 10, fontWeight: 700, padding: "1px 6px", borderRadius: 6,
                                      color: meta.color, background: meta.bg,
                                    }}>
                                      {meta.label}
                                    </span>
                                    <span style={{ fontSize: 9.5, color: T.inkSoft }}>
                                      {m.source === "manual" ? "• Bạn thêm" : "• Tự học từ chat"}
                                    </span>
                                  </div>
                                  <div style={{ fontSize: 12, color: T.ink, lineHeight: 1.4 }}>{m.fact}</div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteMemory(m.id)}
                                  title="Xóa ghi nhớ này"
                                  style={{
                                    background: "none", border: "none", cursor: "pointer",
                                    color: T.inkSoft, padding: 3, flexShrink: 0,
                                  }}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            ) : (
              <>

            {/* Avatar + Tên + Streak */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: 20 }}>
              <div className="avatar-card" style={{ position: "relative", marginBottom: 10 }}>
                <AvatarCircle
                  avatarUrl={avatarUrl}
                  name={name}
                  size={82}
                  onClick={() => fileInputRef.current?.click()}
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={handleAvatarChange}
                />
              </div>

              {/* Tên + streak badge */}
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{
                  fontSize: 18, fontWeight: 700,
                  color: T.tealDark, fontFamily: "'Space Grotesk', sans-serif",
                }}>
                  {name || user?.name}
                </span>
                <div style={{
                  display: "flex", alignItems: "center", gap: 3,
                  background: "linear-gradient(135deg, #FF6B2B, #D9A441)",
                  borderRadius: 20, padding: "3px 9px",
                  boxShadow: "0 2px 8px rgba(217,164,65,0.45)",
                }}>
                  <Flame size={13} color="#fff" fill="#fff" />
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: "#fff" }}>
                    {streak} ngày
                  </span>
                </div>
              </div>
              <span style={{ fontSize: 11, color: T.inkSoft, marginTop: 2 }}>
                {streak > 1 ? `🎉 Chuỗi đăng nhập liên tiếp!` : "Bắt đầu chuỗi đăng nhập hôm nay!"}
              </span>

              <button
                onClick={() => fileInputRef.current?.click()}
                style={{
                  marginTop: 8, display: "flex", alignItems: "center", gap: 5,
                  background: "rgba(31,111,99,0.08)", border: `1px solid rgba(31,111,99,0.25)`,
                  borderRadius: 20, padding: "4px 12px",
                  fontSize: 11, color: T.teal, cursor: "pointer", fontWeight: 600,
                }}
              >
                <Camera size={11} />
                Đổi ảnh đại diện
              </button>
            </div>

            {/* Form thông tin */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>

              {/* Tên hiển thị */}
              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: T.inkSoft, display: "block", marginBottom: 5 }}>
                  <User size={11} style={{ verticalAlign: "middle", marginRight: 4 }} />
                  Tên hiển thị
                </label>
                <input
                  className="profile-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nhập tên hiển thị"
                />
              </div>

              {/* Ngày sinh */}
              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: T.inkSoft, display: "block", marginBottom: 5 }}>
                  <Calendar size={11} style={{ verticalAlign: "middle", marginRight: 4 }} />
                  Ngày sinh
                </label>
                <input
                  className="profile-input"
                  type="date"
                  value={birthday}
                  onChange={(e) => setBirthday(e.target.value)}
                  max={new Date().toISOString().slice(0, 10)}
                />
              </div>

              {/* Email (tài khoản) */}
              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: T.inkSoft, display: "block", marginBottom: 5 }}>
                  <Mail size={11} style={{ verticalAlign: "middle", marginRight: 4 }} />
                  Tài khoản (Email)
                </label>
                <input
                  className="profile-input"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@example.com"
                />
              </div>

              {/* Đổi mật khẩu (collapsible) */}
              <div style={{ borderTop: `1px solid ${T.border}`, paddingTop: 10 }}>
                <button
                  onClick={() => setShowPwSection((v) => !v)}
                  style={{
                    display: "flex", alignItems: "center", gap: 6, width: "100%",
                    background: "none", border: "none", cursor: "pointer",
                    padding: "4px 0", color: T.ink, fontWeight: 600, fontSize: 13,
                    justifyContent: "space-between",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Lock size={13} color={T.teal} />
                    <span style={{ color: T.teal }}>Đổi mật khẩu</span>
                  </div>
                  {showPwSection ? <ChevronUp size={15} color={T.inkSoft} /> : <ChevronDown size={15} color={T.inkSoft} />}
                </button>

                {showPwSection && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 10, animation: "slideDown 0.22s ease" }}>
                    {/* Mật khẩu hiện tại */}
                    <div>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: T.inkSoft, display: "block", marginBottom: 5 }}>
                        Mật khẩu hiện tại
                      </label>
                      <div style={{ position: "relative" }}>
                        <input
                          className="profile-input"
                          type={showCurrentPw ? "text" : "password"}
                          value={currentPw}
                          onChange={(e) => setCurrentPw(e.target.value)}
                          placeholder="Nhập mật khẩu hiện tại"
                          style={{ paddingRight: 36 }}
                        />
                        <button className="pw-toggle" onClick={() => setShowCurrentPw((v) => !v)} tabIndex={-1}>
                          {showCurrentPw ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </div>

                    {/* Mật khẩu mới */}
                    <div>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: T.inkSoft, display: "block", marginBottom: 5 }}>
                        Mật khẩu mới
                      </label>
                      <div style={{ position: "relative" }}>
                        <input
                          className="profile-input"
                          type={showNewPw ? "text" : "password"}
                          value={newPw}
                          onChange={(e) => setNewPw(e.target.value)}
                          placeholder="Tối thiểu 6 ký tự"
                          style={{ paddingRight: 36 }}
                        />
                        <button className="pw-toggle" onClick={() => setShowNewPw((v) => !v)} tabIndex={-1}>
                          {showNewPw ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </div>

                    {/* Xác nhận mật khẩu mới */}
                    <div>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: T.inkSoft, display: "block", marginBottom: 5 }}>
                        Xác nhận mật khẩu mới
                      </label>
                      <div style={{ position: "relative" }}>
                        <input
                          className="profile-input"
                          type={showConfirmPw ? "text" : "password"}
                          value={confirmPw}
                          onChange={(e) => setConfirmPw(e.target.value)}
                          placeholder="Nhập lại mật khẩu mới"
                          style={{ paddingRight: 36 }}
                        />
                        <button className="pw-toggle" onClick={() => setShowConfirmPw((v) => !v)} tabIndex={-1}>
                          {showConfirmPw ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </div>

                    <button
                      onClick={handleChangePassword}
                      disabled={savingPw}
                      style={{
                        width: "100%", padding: "10px", borderRadius: 10,
                        background: T.teal, color: "#fff", border: "none",
                        fontSize: 13, fontWeight: 700, cursor: savingPw ? "not-allowed" : "pointer",
                        opacity: savingPw ? 0.7 : 1,
                        display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                      }}
                    >
                      <Lock size={14} />
                      {savingPw ? "Đang xử lý..." : "Xác nhận đổi mật khẩu"}
                    </button>
                  </div>
                )}
              </div>

              {/* Nút Lưu hồ sơ */}
              <button
                onClick={handleSaveProfile}
                disabled={saving}
                style={{
                  width: "100%", padding: "11px", borderRadius: 12,
                  background: `linear-gradient(135deg, ${T.teal}, ${T.tealDark})`,
                  color: "#fff", border: "none",
                  fontSize: 14, fontWeight: 700, cursor: saving ? "not-allowed" : "pointer",
                  opacity: saving ? 0.7 : 1,
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
                  boxShadow: "0 4px 14px rgba(31,111,99,0.35)",
                  marginTop: 4,
                }}
              >
                <Save size={15} />
                {saving ? "Đang lưu..." : "Lưu thông tin"}
              </button>

              {/* Phân cách */}
              <div style={{ borderTop: `1px solid ${T.border}`, margin: "6px 0" }} />

              {/* Nút Xóa tất cả dữ liệu */}
              <button
                type="button"
                onClick={() => setShowClearConfirm(true)}
                disabled={clearing}
                style={{
                  width: "100%", padding: "11px", borderRadius: 12,
                  background: "rgba(174,76,59,0.06)",
                  color: T.brick, border: `1.5px dashed rgba(174,76,59,0.4)`,
                  fontSize: 13.5, fontWeight: 600, cursor: clearing ? "not-allowed" : "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
                  transition: "background 0.18s, border-color 0.18s",
                  opacity: clearing ? 0.6 : 1,
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "rgba(174,76,59,0.14)";
                  e.currentTarget.style.borderColor = T.brick;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "rgba(174,76,59,0.06)";
                  e.currentTarget.style.borderColor = "rgba(174,76,59,0.4)";
                }}
              >
                <Trash2 size={15} />
                {clearing ? "Đang xóa dữ liệu..." : "Xóa tất cả dữ liệu"}
              </button>

              {/* Nút Đăng xuất màu đỏ */}
              {!showLogoutConfirm ? (
                <button
                  onClick={() => setShowLogoutConfirm(true)}
                  style={{
                    width: "100%", padding: "11px", borderRadius: 12,
                    background: "rgba(174,76,59,0.08)",
                    color: T.brick, border: `1.5px solid rgba(174,76,59,0.35)`,
                    fontSize: 14, fontWeight: 700, cursor: "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
                    transition: "background 0.18s, border-color 0.18s",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "rgba(174,76,59,0.15)";
                    e.currentTarget.style.borderColor = T.brick;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "rgba(174,76,59,0.08)";
                    e.currentTarget.style.borderColor = "rgba(174,76,59,0.35)";
                  }}
                >
                  <LogOut size={15} />
                  Đăng xuất tài khoản
                </button>
              ) : (
                /* Xác nhận đăng xuất */
                <div style={{
                  border: `1.5px solid ${T.brick}`, borderRadius: 12,
                  padding: "12px 14px",
                  background: "rgba(174,76,59,0.06)",
                  animation: "fadeInUp 0.2s ease",
                }}>
                  <p style={{
                    margin: "0 0 10px", fontSize: 13, color: T.brick, fontWeight: 600, textAlign: "center",
                  }}>
                    ⚠️ Bạn có chắc chắn muốn đăng xuất khỏi tài khoản này không?
                  </p>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      onClick={() => setShowLogoutConfirm(false)}
                      style={{
                        flex: 1, padding: "9px", borderRadius: 10,
                        background: T.card, color: T.ink,
                        border: `1px solid ${T.border}`,
                        fontSize: 13, fontWeight: 600, cursor: "pointer",
                      }}
                    >
                      Hủy
                    </button>
                    <button
                      onClick={() => { onLogout(); onClose(); }}
                      style={{
                        flex: 1, padding: "9px", borderRadius: 10,
                        background: T.brick, color: "#fff", border: "none",
                        fontSize: 13, fontWeight: 700, cursor: "pointer",
                        display: "flex", alignItems: "center", justifyContent: "center", gap: 5,
                      }}
                    >
                      <LogOut size={13} />
                      Đăng xuất
                    </button>
                  </div>
                </div>
              )}
            </div>
              </>
            )}
          </div>

          {/* Khoảng cách dưới */}
          <div style={{ height: 16 }} />
        </div>
      </div>

      {/* Modal xác nhận xóa tất cả dữ liệu */}
      <ConfirmModal
        isOpen={showClearConfirm}
        title="Xác nhận xóa tất cả dữ liệu"
        message="Toàn bộ lịch sử giao dịch (thu/chi), thiết lập hạn mức ngân sách và tùy chỉnh tài chính của bạn sẽ bị xóa vĩnh viễn. Hành động này KHÔNG thể hoàn tác. Bạn có chắc chắn muốn xóa không?"
        confirmText={clearing ? "Đang xóa..." : "Xóa tất cả dữ liệu"}
        cancelText="Hủy"
        isDanger={true}
        onConfirm={handleClearAllData}
        onCancel={() => { if (!clearing) setShowClearConfirm(false); }}
      />
    </>
  );
}
