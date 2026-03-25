-- =============================================
-- “随手记”数据库建表脚本（兼容低版本 MySQL）
-- 说明：去掉 DATETIME 的 CURRENT_TIMESTAMP 默认值与 ON UPDATE，避免 1067 报错
-- =============================================

-- 1) 创建数据库
DROP DATABASE IF EXISTS suishouji;
CREATE DATABASE suishouji
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_general_ci;

USE suishouji;

-- 2) 用户表
DROP TABLE IF EXISTS users;
CREATE TABLE users (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  nickname VARCHAR(50) DEFAULT NULL,
  phone VARCHAR(20) DEFAULT NULL,
  email VARCHAR(100) DEFAULT NULL,
  avatar_url VARCHAR(255) DEFAULT NULL,
  created_at DATETIME DEFAULT NULL,
  updated_at DATETIME DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3) 便签分类表
DROP TABLE IF EXISTS note_categories;
CREATE TABLE note_categories (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  category_name VARCHAR(50) NOT NULL,
  sort_no INT NOT NULL DEFAULT 0,
  created_at DATETIME DEFAULT NULL,
  updated_at DATETIME DEFAULT NULL,
  CONSTRAINT fk_note_categories_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT uk_note_categories_user_name UNIQUE (user_id, category_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4) 便签主表
DROP TABLE IF EXISTS notes;
CREATE TABLE notes (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  category_id BIGINT DEFAULT NULL,
  title VARCHAR(120) NOT NULL,
  content TEXT,
  has_image TINYINT(1) NOT NULL DEFAULT 0,
  has_audio TINYINT(1) NOT NULL DEFAULT 0,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  deleted_at DATETIME DEFAULT NULL,
  created_at DATETIME DEFAULT NULL,
  updated_at DATETIME DEFAULT NULL,
  CONSTRAINT fk_notes_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_notes_category FOREIGN KEY (category_id) REFERENCES note_categories(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE INDEX idx_notes_user_updated ON notes(user_id, updated_at);
CREATE INDEX idx_notes_user_deleted ON notes(user_id, is_deleted);
CREATE INDEX idx_notes_title ON notes(title);

-- 5) 标签表
DROP TABLE IF EXISTS tags;
CREATE TABLE tags (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  tag_name VARCHAR(30) NOT NULL,
  created_at DATETIME DEFAULT NULL,
  CONSTRAINT fk_tags_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT uk_tags_user_name UNIQUE (user_id, tag_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 6) 便签-标签关联表
DROP TABLE IF EXISTS note_tag_rel;
CREATE TABLE note_tag_rel (
  note_id BIGINT NOT NULL,
  tag_id BIGINT NOT NULL,
  created_at DATETIME DEFAULT NULL,
  PRIMARY KEY (note_id, tag_id),
  CONSTRAINT fk_note_tag_rel_note FOREIGN KEY (note_id) REFERENCES notes(id) ON DELETE CASCADE,
  CONSTRAINT fk_note_tag_rel_tag FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 7) 待办主表
DROP TABLE IF EXISTS todos;
CREATE TABLE todos (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  title VARCHAR(120) NOT NULL,
  detail TEXT,
  status TINYINT NOT NULL DEFAULT 0 COMMENT '0未开始 1进行中 2已完成 3已逾期',
  priority TINYINT NOT NULL DEFAULT 2 COMMENT '1高 2中 3低',
  due_time DATETIME DEFAULT NULL,
  completed_at DATETIME DEFAULT NULL,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  deleted_at DATETIME DEFAULT NULL,
  created_at DATETIME DEFAULT NULL,
  updated_at DATETIME DEFAULT NULL,
  CONSTRAINT fk_todos_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE INDEX idx_todos_user_status ON todos(user_id, status);
CREATE INDEX idx_todos_user_due ON todos(user_id, due_time);
CREATE INDEX idx_todos_user_deleted ON todos(user_id, is_deleted);

-- 8) 待办提醒表
DROP TABLE IF EXISTS todo_reminders;
CREATE TABLE todo_reminders (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  todo_id BIGINT NOT NULL,
  remind_time DATETIME NOT NULL,
  remind_type TINYINT NOT NULL DEFAULT 1 COMMENT '1本地通知 2系统推送(预留)',
  is_sent TINYINT(1) NOT NULL DEFAULT 0,
  sent_at DATETIME DEFAULT NULL,
  created_at DATETIME DEFAULT NULL,
  CONSTRAINT fk_todo_reminders_todo FOREIGN KEY (todo_id) REFERENCES todos(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE INDEX idx_todo_reminders_todo_time ON todo_reminders(todo_id, remind_time);
CREATE INDEX idx_todo_reminders_unsent ON todo_reminders(is_sent, remind_time);

-- 9) 便签-待办关联表
DROP TABLE IF EXISTS note_todo_rel;
CREATE TABLE note_todo_rel (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  note_id BIGINT NOT NULL,
  todo_id BIGINT NOT NULL,
  relation_type TINYINT NOT NULL DEFAULT 1 COMMENT '1便签转待办 2普通关联',
  created_at DATETIME DEFAULT NULL,
  CONSTRAINT fk_note_todo_rel_note FOREIGN KEY (note_id) REFERENCES notes(id) ON DELETE CASCADE,
  CONSTRAINT fk_note_todo_rel_todo FOREIGN KEY (todo_id) REFERENCES todos(id) ON DELETE CASCADE,
  CONSTRAINT uk_note_todo UNIQUE (note_id, todo_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 10) 同步记录表
DROP TABLE IF EXISTS sync_logs;
CREATE TABLE sync_logs (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  data_type VARCHAR(20) NOT NULL COMMENT 'note/todo/category/tag',
  data_id BIGINT NOT NULL,
  action VARCHAR(10) NOT NULL COMMENT 'create/update/delete',
  version_no BIGINT NOT NULL DEFAULT 1,
  changed_at DATETIME DEFAULT NULL,
  CONSTRAINT fk_sync_logs_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE INDEX idx_sync_logs_user_time ON sync_logs(user_id, changed_at);
CREATE INDEX idx_sync_logs_data ON sync_logs(data_type, data_id);

-- 11) 用户设置表
DROP TABLE IF EXISTS user_settings;
CREATE TABLE user_settings (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  theme_mode VARCHAR(10) NOT NULL DEFAULT 'light' COMMENT 'light/dark',
  font_size VARCHAR(10) NOT NULL DEFAULT 'medium' COMMENT 'small/medium/large',
  list_density VARCHAR(10) NOT NULL DEFAULT 'normal' COMMENT 'compact/normal',
  default_category_id BIGINT DEFAULT NULL,
  default_remind_minutes INT NOT NULL DEFAULT 60,
  app_lock_enabled TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME DEFAULT NULL,
  updated_at DATETIME DEFAULT NULL,
  CONSTRAINT fk_user_settings_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_user_settings_default_category FOREIGN KEY (default_category_id) REFERENCES note_categories(id),
  CONSTRAINT uk_user_settings_user UNIQUE (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 12) 备份记录表
DROP TABLE IF EXISTS backup_records;
CREATE TABLE backup_records (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  backup_type VARCHAR(10) NOT NULL COMMENT 'manual/auto',
  file_format VARCHAR(10) NOT NULL COMMENT 'json/csv',
  file_path VARCHAR(255) NOT NULL,
  file_size BIGINT DEFAULT NULL,
  created_at DATETIME DEFAULT NULL,
  CONSTRAINT fk_backup_records_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
