-- Lộc — schema cơ sở dữ liệu MySQL
-- Chạy: mysql -u root -p < schema.sql

CREATE DATABASE IF NOT EXISTS loc_app
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE loc_app;

-- Mỗi người dùng có một tài khoản riêng
CREATE TABLE IF NOT EXISTS users (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  name            VARCHAR(100)  NOT NULL,
  email           VARCHAR(190)  NOT NULL UNIQUE,
  password_hash   VARCHAR(255)  NOT NULL,
  role            VARCHAR(20)   DEFAULT 'user',
  avatar_url      MEDIUMTEXT    DEFAULT NULL,
  birthday        DATE          DEFAULT NULL,
  streak_count    INT           DEFAULT 1,
  last_login_date DATE          DEFAULT NULL,
  created_at      TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Giao dịch thu/chi, gắn với user_id
CREATE TABLE IF NOT EXISTS transactions (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  user_id           INT NOT NULL,
  type              ENUM('income','expense') NOT NULL,
  category          VARCHAR(50)   NOT NULL,
  amount            DECIMAL(14,2) NOT NULL,
  note              VARCHAR(255)  DEFAULT '',
  nature            VARCHAR(10)   DEFAULT 'need',
  is_borrowing      TINYINT(1)    DEFAULT 0,
  borrowing_purpose VARCHAR(120)  DEFAULT '',
  is_repaid         TINYINT(1)    DEFAULT 0,
  tx_date           DATE          NOT NULL,
  created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_date (user_id, tx_date)
) ENGINE=InnoDB;

-- Ngân sách hàng tháng theo danh mục, gắn với user_id
CREATE TABLE IF NOT EXISTS budgets (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  user_id        INT NOT NULL,
  category       VARCHAR(50)   NOT NULL,
  monthly_limit  DECIMAL(14,2) NOT NULL DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uniq_user_category (user_id, category)
) ENGINE=InnoDB;

-- Cài đặt hạn mức chi tiêu hàng ngày (Safe-to-Spend) cho sinh viên
CREATE TABLE IF NOT EXISTS user_settings (
  user_id           INT PRIMARY KEY,
  payday_day        INT DEFAULT 1,
  emergency_reserve DECIMAL(14,2) DEFAULT 0,
  updated_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Hồ sơ cá nhân hóa tài chính & phong cách đồng hành AI
CREATE TABLE IF NOT EXISTS user_profiles (
  user_id                 INT PRIMARY KEY,
  occupation              VARCHAR(100) DEFAULT '',
  living_situation        VARCHAR(100) DEFAULT '',
  income_source           VARCHAR(150) DEFAULT '',
  monthly_income_estimate DECIMAL(14,2) DEFAULT 0,
  financial_goal          VARCHAR(255) DEFAULT '',
  saving_target_amount    DECIMAL(14,2) DEFAULT 0,
  risk_tolerance          ENUM('conservative', 'balanced', 'flexible') DEFAULT 'balanced',
  spending_habits_note    TEXT,
  communication_style     ENUM('socratic', 'gentle', 'direct') DEFAULT 'socratic',
  updated_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Bộ nhớ dài hạn của AI về người dùng (tự trích xuất từ chat hoặc người dùng tự thêm)
CREATE TABLE IF NOT EXISTS user_memories (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT NOT NULL,
  category    ENUM('financial_capacity', 'habit', 'goal', 'preference', 'context') NOT NULL DEFAULT 'context',
  fact        VARCHAR(500) NOT NULL,
  source      ENUM('auto', 'manual') NOT NULL DEFAULT 'auto',
  confidence  TINYINT UNSIGNED DEFAULT 80,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_mem (user_id, updated_at)
) ENGINE=InnoDB;

-- Cơ sở tri thức AI (Knowledge Base & FAQ cho Chatbot)
CREATE TABLE IF NOT EXISTS knowledge_base (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  type        ENUM('faq', 'document', 'text') NOT NULL,
  title       VARCHAR(255) NOT NULL,
  content     MEDIUMTEXT NOT NULL,
  file_name   VARCHAR(255) DEFAULT NULL,
  is_active   TINYINT(1) DEFAULT 1,
  created_by  INT NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_active (is_active)
) ENGINE=InnoDB;

-- Huy hiệu cột mốc tuần (Mục 3.2: Khen thưởng dương)
CREATE TABLE IF NOT EXISTS weekly_milestones (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  user_id         INT NOT NULL,
  week_id         VARCHAR(20) NOT NULL,
  milestone_key   VARCHAR(50) NOT NULL,
  unlocked        TINYINT(1) DEFAULT 0,
  unlocked_at     DATETIME NULL DEFAULT NULL,
  notified        TINYINT(1) DEFAULT 0,
  progress_value  DECIMAL(14,2) DEFAULT 0,
  progress_target DECIMAL(14,2) DEFAULT 0,
  is_simulated    TINYINT(1) DEFAULT 0,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uniq_user_week_milestone (user_id, week_id, milestone_key),
  INDEX idx_user_week (user_id, week_id)
) ENGINE=InnoDB;

-- Các ngày xác nhận không phát sinh chi tiêu
CREATE TABLE IF NOT EXISTS no_spend_days (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT NOT NULL,
  day_date   DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uniq_user_no_spend_day (user_id, day_date)
) ENGINE=InnoDB;
