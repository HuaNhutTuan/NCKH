import React, { useState, useMemo } from "react";
import {
  GraduationCap,
  CheckCircle2,
  XCircle,
  BookOpen,
  Lightbulb,
  MessageCircle,
  ChevronRight,
  X,
  Sparkles,
  Check,
  HelpCircle,
} from "lucide-react";
import { OECD_TOPICS } from "../../data/oecdCurriculum";

const DEFAULT_T = {
  teal: "#1F6F63",
  tealDark: "#123F38",
  gold: "#D9A441",
  goldDark: "#8C6620",
  brick: "#AE4C3B",
  paper: "#F1EEE3",
  paperLine: "#DAD5C4",
  card: "#FBFAF4",
  ink: "#20302C",
  inkSoft: "#5B6660",
  border: "#D9D3C1",
};

export default function LearningRoadmap({
  onAsk,
  T = DEFAULT_T,
  learningAnalytics,
  onCompleteTopic,
}) {
  const [activeTopicId, setActiveTopicId] = useState(null);

  const topicsProgress = learningAnalytics?.topics || {};
  const completedCount = useMemo(
    () => OECD_TOPICS.filter((t) => Boolean(topicsProgress[String(t.id)]?.completed)).length,
    [topicsProgress]
  );
  const totalTopics = OECD_TOPICS.length; // 7 chủ đề chuẩn OECD/INFE
  const completionPercent = Math.round((completedCount / totalTopics) * 100);
  const viaJiteCount = useMemo(
    () =>
      OECD_TOPICS.filter(
        (t) =>
          Boolean(topicsProgress[String(t.id)]?.completed) &&
          topicsProgress[String(t.id)]?.completed_via === "jite_assistant"
      ).length,
    [topicsProgress]
  );
  const viaLearnCount = Math.max(0, completedCount - viaJiteCount);

  const activeTopic = useMemo(
    () => OECD_TOPICS.find((t) => t.id === activeTopicId) || null,
    [activeTopicId]
  );

  return (
    <div style={{ maxWidth: 520, margin: "0 auto", paddingBottom: 32 }}>
      {/* ── THANH TIẾN ĐỘ TỔNG THỂ (CHỈ TÍNH % TRÊN 7 CHỦ ĐỀ, KHÔNG XP / LEVEL) ── */}
      <div
        style={{
          background: T.card,
          border: `1.5px solid ${T.border}`,
          borderRadius: 16,
          padding: "14px 16px",
          marginBottom: 14,
          boxShadow: "0 3px 10px rgba(18, 63, 56, 0.05)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            marginBottom: 8,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                background: "rgba(31, 111, 99, 0.12)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <GraduationCap size={19} color={T.tealDark} />
            </div>
            <div>
              <div
                style={{
                  fontSize: 13.5,
                  fontWeight: 700,
                  fontFamily: "'Space Grotesk', sans-serif",
                  color: T.tealDark,
                }}
              >
                Lộ trình 7 chủ đề OECD/INFE
              </div>
              <div style={{ fontSize: 11.5, color: T.inkSoft }}>
                Tỷ lệ hoàn thành lộ trình:{" "}
                <strong style={{ color: T.tealDark }}>
                  {completedCount}/{totalTopics} chủ đề - {completionPercent}%
                </strong>
              </div>
            </div>
          </div>

          <span
            style={{
              padding: "4px 10px",
              borderRadius: 999,
              background: completedCount === totalTopics ? "rgba(31,111,99,0.16)" : "rgba(217,164,65,0.2)",
              color: completedCount === totalTopics ? T.tealDark : T.goldDark,
              fontSize: 12,
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {completionPercent}%
          </span>
        </div>

        {/* Thanh progress bar */}
        <div
          style={{
            width: "100%",
            height: 9,
            borderRadius: 999,
            background: "#E7E2D2",
            overflow: "hidden",
            marginBottom: 8,
          }}
        >
          <div
            style={{
              width: `${completionPercent}%`,
              height: "100%",
              background: `linear-gradient(90deg, ${T.tealDark}, ${T.teal}, ${T.gold})`,
              borderRadius: 999,
              transition: "width 0.35s ease",
            }}
          />
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: 11,
            color: T.inkSoft,
            flexWrap: "wrap",
            gap: 6,
          }}
        >
          <span>
            Học tại trang: <strong style={{ color: T.ink }}>{viaLearnCount}</strong> · Qua Trợ lý Tuấn:{" "}
            <strong style={{ color: T.goldDark }}>{viaJiteCount}</strong>
          </span>
          <span>Đồng bộ 2 chiều tự động</span>
        </div>
      </div>

      {/* ── DANH SÁCH 7 THẺ CHỦ ĐỀ KIẾN THỨC TÀI CHÍNH CHUẨN OECD/INFE ── */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {OECD_TOPICS.map((topic) => {
          const state = topicsProgress[String(topic.id)] || {};
          const isCompleted = Boolean(state.completed);
          const learnedViaJite = isCompleted && state.completed_via === "jite_assistant";
          const hasJiteSummary = Boolean(state.jite_summary?.text);

          return (
            <button
              key={topic.id}
              type="button"
              onClick={() => setActiveTopicId(topic.id)}
              style={{
                width: "100%",
                textAlign: "left",
                background: isCompleted ? "#F7FAF8" : T.card,
                border: `1.5px solid ${isCompleted ? "rgba(31, 111, 99, 0.45)" : T.border}`,
                borderRadius: 15,
                padding: "13px 14px",
                cursor: "pointer",
                display: "flex",
                flexDirection: "column",
                gap: 7,
                boxShadow: "0 2px 8px rgba(18, 63, 56, 0.04)",
                transition: "border-color 0.15s ease, transform 0.12s ease",
              }}
            >
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
                <div style={{ display: "flex", alignItems: "flex-start", gap: 10, minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 11,
                      background: isCompleted ? "rgba(31, 111, 99, 0.14)" : "rgba(217, 164, 65, 0.16)",
                      border: `1px solid ${isCompleted ? "rgba(31, 111, 99, 0.25)" : "rgba(217, 164, 65, 0.35)"}`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 19,
                      flexShrink: 0,
                    }}
                  >
                    {topic.iconSymbol}
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 2 }}>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          textTransform: "uppercase",
                          letterSpacing: 0.4,
                          color: T.tealDark,
                          background: "rgba(31, 111, 99, 0.1)",
                          padding: "2px 7px",
                          borderRadius: 6,
                        }}
                      >
                        {topic.indexLabel}
                      </span>
                      <span style={{ fontSize: 10.5, color: T.inkSoft }}>{topic.englishTitle}</span>
                    </div>

                    <div
                      style={{
                        fontSize: 14,
                        fontWeight: 700,
                        fontFamily: "'Space Grotesk', sans-serif",
                        color: T.ink,
                        lineHeight: 1.3,
                      }}
                    >
                      {topic.title}
                    </div>
                  </div>
                </div>

                <ChevronRight size={17} color={T.inkSoft} style={{ flexShrink: 0, marginTop: 4 }} />
              </div>

              <div style={{ fontSize: 12, color: T.inkSoft, lineHeight: 1.45 }}>{topic.desc}</div>

              {/* Trạng thái hoàn thành + nhãn phụ Đã học qua Trợ lý Tuấn */}
              <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginTop: 2 }}>
                {isCompleted ? (
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      padding: "3px 9px",
                      borderRadius: 999,
                      background: "rgba(31, 111, 99, 0.14)",
                      color: T.tealDark,
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  >
                    <CheckCircle2 size={13} color={T.teal} />
                    <span>Đã hoàn thành</span>
                  </span>
                ) : (
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      padding: "3px 9px",
                      borderRadius: 999,
                      background: T.paper,
                      border: `1px solid ${T.border}`,
                      color: T.inkSoft,
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  >
                    <BookOpen size={12} />
                    <span>Chưa hoàn thành</span>
                  </span>
                )}

                {learnedViaJite && (
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      padding: "3px 9px",
                      borderRadius: 999,
                      background: "rgba(217, 164, 65, 0.2)",
                      border: "1px solid rgba(217, 164, 65, 0.45)",
                      color: T.goldDark,
                      fontSize: 10.5,
                      fontWeight: 700,
                    }}
                  >
                    <Sparkles size={11} />
                    <span>Đã học qua Trợ lý Tuấn</span>
                  </span>
                )}

                {hasJiteSummary && !learnedViaJite && (
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      padding: "3px 8px",
                      borderRadius: 999,
                      background: "rgba(217, 164, 65, 0.14)",
                      color: T.goldDark,
                      fontSize: 10.5,
                      fontWeight: 600,
                    }}
                  >
                    <MessageCircle size={11} />
                    <span>Có ghi chú thực tế từ Tuấn</span>
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* ── MODAL CHI TIẾT BÀI HỌC & NGÂN HÀNG CÂU HỎI CHUẨN ── */}
      {activeTopic && (
        <TopicDetailModal
          topic={activeTopic}
          topicState={topicsProgress[String(activeTopic.id)] || {}}
          T={T}
          onClose={() => setActiveTopicId(null)}
          onComplete={() => {
            onCompleteTopic?.(activeTopic.id);
          }}
          onAsk={(questionText) => {
            setActiveTopicId(null);
            onAsk?.(questionText);
          }}
        />
      )}
    </div>
  );
}

function TopicDetailModal({ topic, topicState, T, onClose, onComplete, onAsk }) {
  const [sectionTab, setSectionTab] = useState("theory"); // "theory" | "quiz" | "scenario"
  const [mcqAnswers, setMcqAnswers] = useState({});
  const [tfAnswers, setTfAnswers] = useState({});
  const [showScenarioGuide, setShowScenarioGuide] = useState(false);

  const isCompleted = Boolean(topicState?.completed);
  const jiteSummary = topicState?.jite_summary || null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={topic.title}
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        backgroundColor: "rgba(18, 63, 56, 0.72)",
        backdropFilter: "blur(4px)",
        WebkitBackdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 14,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 440,
          maxHeight: "90vh",
          background: T.paper,
          borderRadius: 20,
          border: `1.5px solid ${T.border}`,
          boxShadow: "0 20px 50px rgba(0,0,0,0.32)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div
          style={{
            background: T.tealDark,
            color: "#F1EEE3",
            padding: "14px 16px",
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 10,
            flexShrink: 0,
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3, flexWrap: "wrap" }}>
              <span style={{ fontSize: 16 }}>{topic.iconSymbol}</span>
              <span
                style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  color: T.gold,
                  textTransform: "uppercase",
                  letterSpacing: 0.5,
                }}
              >
                {topic.indexLabel} · {topic.englishTitle}
              </span>
            </div>
            <div style={{ fontSize: 16, fontWeight: 700, fontFamily: "'Space Grotesk', sans-serif", lineHeight: 1.25 }}>
              {topic.title}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bài học"
            style={{
              background: "rgba(255,255,255,0.14)",
              border: "none",
              color: "#F1EEE3",
              borderRadius: 8,
              width: 30,
              height: 30,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Switcher 3 phần: Kiến thức | Câu hỏi chuẩn | Tình huống */}
        <div
          style={{
            display: "flex",
            gap: 6,
            padding: "10px 14px 8px",
            background: T.card,
            borderBottom: `1px solid ${T.border}`,
            flexShrink: 0,
          }}
        >
          {[
            { id: "theory", label: "Kiến thức" },
            { id: "quiz", label: "Ngân hàng câu hỏi" },
            { id: "scenario", label: "Tình huống" },
          ].map((tabItem) => {
            const active = sectionTab === tabItem.id;
            return (
              <button
                key={tabItem.id}
                type="button"
                onClick={() => setSectionTab(tabItem.id)}
                style={{
                  flex: 1,
                  padding: "7px 8px",
                  borderRadius: 9,
                  border: active ? `1.5px solid ${T.tealDark}` : `1px solid ${T.border}`,
                  background: active ? T.tealDark : T.paper,
                  color: active ? "#F1EEE3" : T.ink,
                  fontSize: 12,
                  fontWeight: active ? 700 : 600,
                  cursor: "pointer",
                }}
              >
                {tabItem.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div
          className="loc-scroll"
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "14px 16px",
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          {/* Tóm tắt tình huống thực tế đã trao đổi với Trợ lý Tuấn (hiển thị nổi bật nếu có) */}
          {jiteSummary && (
            <div
              style={{
                background: "rgba(217, 164, 65, 0.14)",
                border: `1.5px solid ${T.gold}`,
                borderRadius: 12,
                padding: "10px 12px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: 11.5,
                  fontWeight: 700,
                  color: T.goldDark,
                  marginBottom: 4,
                }}
              >
                <Sparkles size={14} color={T.goldDark} />
                <span>Tóm tắt tình huống đã học qua Trợ lý Tuấn</span>
              </div>
              <div style={{ fontSize: 12, color: T.ink, lineHeight: 1.5 }}>{jiteSummary.text}</div>
              {jiteSummary.savedAt && (
                <div style={{ fontSize: 10, color: T.inkSoft, marginTop: 4 }}>
                  Ghi nhận lúc{" "}
                  {new Intl.DateTimeFormat("vi-VN", {
                    day: "2-digit",
                    month: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  }).format(new Date(jiteSummary.savedAt))}
                </div>
              )}
            </div>
          )}

          {sectionTab === "theory" &&
            topic.theory.map((sec, idx) => (
              <div
                key={idx}
                style={{
                  background: T.card,
                  border: `1px solid ${T.border}`,
                  borderRadius: 13,
                  padding: "12px 14px",
                }}
              >
                <div
                  style={{
                    fontSize: 13.5,
                    fontWeight: 700,
                    color: T.tealDark,
                    marginBottom: 6,
                    fontFamily: "'Space Grotesk', sans-serif",
                  }}
                >
                  {sec.heading}
                </div>
                <div style={{ fontSize: 12.5, color: T.ink, lineHeight: 1.6, whiteSpace: "pre-line" }}>
                  {sec.text}
                </div>
              </div>
            ))}

          {sectionTab === "quiz" && (
            <>
              <div style={{ fontSize: 12, fontWeight: 700, color: T.tealDark, display: "flex", alignItems: "center", gap: 6 }}>
                <HelpCircle size={14} /> Trắc nghiệm 4 lựa chọn
              </div>
              {topic.mcqQuestions.map((q, qIdx) => {
                const picked = mcqAnswers[q.id];
                return (
                  <div
                    key={q.id}
                    style={{
                      background: T.card,
                      border: `1px solid ${T.border}`,
                      borderRadius: 13,
                      padding: "12px 13px",
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                    }}
                  >
                    <div style={{ fontSize: 13, fontWeight: 700, color: T.ink, lineHeight: 1.45 }}>
                      Câu {qIdx + 1}: {q.question}
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      {q.options.map((opt) => {
                        const isPicked = picked === opt.id;
                        const showState = Boolean(picked);
                        let bg = T.paper;
                        let border = `1px solid ${T.border}`;
                        let color = T.ink;
                        if (showState && opt.isCorrect) {
                          bg = "#ECFDF5";
                          border = "1.5px solid #16A34A";
                          color = "#065F46";
                        } else if (showState && isPicked && !opt.isCorrect) {
                          bg = "#FEF2F2";
                          border = "1.5px solid #DC2626";
                          color = "#991B1B";
                        }
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setMcqAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                            style={{
                              padding: "8px 10px",
                              borderRadius: 9,
                              border,
                              background: bg,
                              color,
                              fontSize: 12,
                              fontWeight: 600,
                              textAlign: "left",
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "flex-start",
                              gap: 7,
                            }}
                          >
                            <span style={{ fontWeight: 800 }}>{opt.id}.</span>
                            <span>{opt.text}</span>
                          </button>
                        );
                      })}
                    </div>
                    {picked && (
                      <div
                        style={{
                          fontSize: 11.5,
                          color: T.ink,
                          background: "rgba(31, 111, 99, 0.08)",
                          borderLeft: `3px solid ${T.teal}`,
                          padding: "8px 10px",
                          borderRadius: 8,
                          lineHeight: 1.5,
                        }}
                      >
                        <Lightbulb size={13} color={T.goldDark} style={{ verticalAlign: "-2px", marginRight: 5 }} />
                        {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}

              <div style={{ fontSize: 12, fontWeight: 700, color: T.tealDark, marginTop: 4 }}>
                Nhận định Đúng / Sai
              </div>
              {topic.tfQuestions.map((q, idx) => {
                const picked = tfAnswers[q.id];
                const answered = picked !== undefined;
                return (
                  <div
                    key={q.id}
                    style={{
                      background: T.card,
                      border: `1px solid ${T.border}`,
                      borderRadius: 13,
                      padding: "12px 13px",
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                    }}
                  >
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: T.ink, lineHeight: 1.45 }}>
                      Mệnh đề {idx + 1}: {q.statement}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                      {[
                        { val: true, label: "Đúng", Icon: CheckCircle2 },
                        { val: false, label: "Sai", Icon: XCircle },
                      ].map(({ val, label, Icon }) => {
                        const isPicked = picked === val;
                        const isRight = val === q.answer;
                        let bg = T.paper;
                        let border = `1px solid ${T.border}`;
                        let color = T.ink;
                        if (answered && isRight) {
                          bg = "#ECFDF5";
                          border = "1.5px solid #16A34A";
                          color = "#065F46";
                        } else if (answered && isPicked && !isRight) {
                          bg = "#FEF2F2";
                          border = "1.5px solid #DC2626";
                          color = "#991B1B";
                        }
                        return (
                          <button
                            key={String(val)}
                            type="button"
                            onClick={() => setTfAnswers((prev) => ({ ...prev, [q.id]: val }))}
                            style={{
                              padding: "8px 10px",
                              borderRadius: 9,
                              border,
                              background: bg,
                              color,
                              fontSize: 12,
                              fontWeight: 700,
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: 5,
                            }}
                          >
                            <Icon size={14} />
                            <span>{label}</span>
                          </button>
                        );
                      })}
                    </div>
                    {answered && (
                      <div
                        style={{
                          fontSize: 11.5,
                          color: T.ink,
                          background: "rgba(31, 111, 99, 0.08)",
                          borderLeft: `3px solid ${T.teal}`,
                          padding: "8px 10px",
                          borderRadius: 8,
                          lineHeight: 1.5,
                        }}
                      >
                        {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          )}

          {sectionTab === "scenario" &&
            topic.scenarios.map((sc) => (
              <div
                key={sc.id}
                style={{
                  background: T.card,
                  border: `1px solid ${T.border}`,
                  borderRadius: 13,
                  padding: "12px 14px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                <span
                  style={{
                    alignSelf: "flex-start",
                    fontSize: 10,
                    fontWeight: 700,
                    padding: "2px 8px",
                    borderRadius: 999,
                    background: "rgba(217, 164, 65, 0.2)",
                    color: T.goldDark,
                  }}
                >
                  {sc.tag}
                </span>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: T.tealDark }}>{sc.title}</div>
                <div style={{ fontSize: 12.5, color: T.ink, lineHeight: 1.55 }}>{sc.prompt}</div>

                <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                  <button
                    type="button"
                    onClick={() => setShowScenarioGuide((v) => !v)}
                    style={{
                      flex: 1,
                      padding: "8px 10px",
                      borderRadius: 9,
                      border: `1px solid ${T.border}`,
                      background: T.paper,
                      color: T.ink,
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {showScenarioGuide ? "Ẩn gợi ý chuẩn" : "Xem gợi ý phân tích"}
                  </button>
                  {onAsk && (
                    <button
                      type="button"
                      onClick={() =>
                        onAsk(
                          `Tuấn ơi, giải thích giúp mình tình huống "${sc.title}" trong ${topic.title}: ${sc.prompt}`
                        )
                      }
                      style={{
                        flex: 1,
                        padding: "8px 10px",
                        borderRadius: 9,
                        border: "none",
                        background: T.teal,
                        color: "#FFFFFF",
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 5,
                      }}
                    >
                      <MessageCircle size={13} />
                      <span>Hỏi Trợ lý Tuấn</span>
                    </button>
                  )}
                </div>

                {showScenarioGuide && (
                  <div
                    style={{
                      background: "rgba(31, 111, 99, 0.08)",
                      borderLeft: `3px solid ${T.teal}`,
                      borderRadius: 8,
                      padding: "9px 11px",
                      fontSize: 12,
                      color: T.ink,
                      lineHeight: 1.55,
                      whiteSpace: "pre-line",
                    }}
                  >
                    {sc.guide}
                  </div>
                )}
              </div>
            ))}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: "12px 16px",
            borderTop: `1px solid ${T.border}`,
            background: T.card,
            display: "flex",
            gap: 8,
            flexShrink: 0,
          }}
        >
          {!isCompleted ? (
            <button
              type="button"
              onClick={() => {
                onComplete?.();
                onClose();
              }}
              style={{
                width: "100%",
                padding: "11px 14px",
                borderRadius: 11,
                border: "none",
                background: T.tealDark,
                color: "#F1EEE3",
                fontSize: 13,
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
            >
              <Check size={16} strokeWidth={2.5} />
              <span>Đánh dấu đã hoàn thành chủ đề</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              style={{
                width: "100%",
                padding: "11px 14px",
                borderRadius: 11,
                border: `1px solid ${T.teal}`,
                background: "rgba(31, 111, 99, 0.1)",
                color: T.tealDark,
                fontSize: 13,
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
            >
              <CheckCircle2 size={16} />
              <span>Đã hoàn thành · Đóng bài học</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
