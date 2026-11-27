import React from "react";
import LearningRoadmap from "./LearningRoadmap";

export default function LearnTab({ onAsk, stats, transactions }) {
  const T = {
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

  return (
    <div style={{ paddingBottom: 24, paddingTop: 4 }}>
      {/* ── MỤC HỌC TẬP CHÍNH: LỘ TRÌNH GAMIFIED CHUẨN CANVA & DUOLINGO ── */}
      {/* Bắt đầu trực tiếp từ thanh HUD chỉ số, dòng màu sắc chủ đạo và bản đồ học tập */}
      <LearningRoadmap
        onAsk={onAsk}
        stats={stats}
        transactions={transactions}
        T={T}
        userName={stats?.userName || "Phát Nguyễn Tấn"}
      />
    </div>
  );
}
