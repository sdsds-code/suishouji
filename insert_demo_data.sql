USE suishouji;

-- 演示用户（密码请用系统注册，或自行替换为 bcrypt 哈希）
INSERT INTO users (id, username, password_hash, nickname, created_at, updated_at)
VALUES (10001, '13800000001', '$2a$10$7EqJtq98hPqEX7fNZaFWoOHiS0f4lq2L8j6YfJOLLmObAun1vDLte', '演示用户', NOW(), NOW())
ON DUPLICATE KEY UPDATE nickname = VALUES(nickname), updated_at = NOW();

-- 分类
INSERT INTO note_categories (id, user_id, category_name, sort_no, created_at, updated_at)
VALUES
(20001, 10001, '课程', 1, NOW(), NOW()),
(20002, 10001, '工作', 2, NOW(), NOW()),
(20003, 10001, '生活', 3, NOW(), NOW())
ON DUPLICATE KEY UPDATE category_name = VALUES(category_name), sort_no = VALUES(sort_no), updated_at = NOW();

-- 便签
INSERT INTO notes (id, user_id, category_id, title, content, is_deleted, created_at, updated_at)
VALUES
(30001, 10001, 20001, '数据库复习重点', '范式、索引、事务隔离级别、慢查询优化。', 0, NOW(), NOW()),
(30002, 10001, 20001, '软件工程答辩提纲', '系统目标、技术路线、关键难点、优化点与不足。', 0, NOW(), NOW()),
(30003, 10001, 20002, '接口联调问题记录', '登录500错误由.env配置缺失导致。', 0, NOW(), NOW()),
(30004, 10001, 20002, '周会纪要', '本周完成便签分类、提醒功能与状态流转。', 0, NOW(), NOW()),
(30005, 10001, 20003, '购物清单', '牛奶、鸡蛋、面包、洗衣液。', 0, NOW(), NOW()),
(30006, 10001, NULL, '灵感记录', '后续可加入AI摘要与语义检索。', 0, NOW(), NOW()),
(30007, 10001, 20003, '旅行计划', '五一去杭州，预算3000，重点西湖和灵隐寺。', 0, NOW(), NOW()),
(30008, 10001, 20002, '简历优化待办', '项目描述突出“问题-方案-结果”。', 0, NOW(), NOW())
ON DUPLICATE KEY UPDATE title = VALUES(title), content = VALUES(content), category_id = VALUES(category_id), updated_at = NOW();

-- 待办
INSERT INTO todos (id, user_id, title, detail, status, priority, due_time, completed_at, is_deleted, created_at, updated_at)
VALUES
(40001, 10001, '完成论文初稿', '第1-5章全部补齐，图表规范化。', 1, 1, NULL, NULL, 0, NOW(), NOW()),
(40002, 10001, '整理答辩PPT', '控制在15页以内，突出创新点。', 0, 2, NULL, NULL, 0, NOW(), NOW()),
(40003, 10001, '复习数据库', '重点看事务和索引优化。', 2, 1, NULL, NOW(), 0, NOW(), NOW()),
(40004, 10001, '跑接口测试', '覆盖登录、便签、待办、分类模块。', 0, 2, NULL, NULL, 0, NOW(), NOW()),
(40005, 10001, '购买生活用品', '牙膏、纸巾、矿泉水。', 3, 3, NULL, NULL, 0, NOW(), NOW()),
(40006, 10001, '便签转待办演示', '答辩时现场演示数据联动。', 0, 1, NULL, NULL, 0, NOW(), NOW()),
(40007, 10001, '补充参考文献格式', '统一GB/T 7714格式。', 1, 2, NULL, NULL, 0, NOW(), NOW()),
(40008, 10001, '功能回归测试', '主要验证提醒、分类、状态流转。', 0, 2, NULL, NULL, 0, NOW(), NOW())
ON DUPLICATE KEY UPDATE title = VALUES(title), detail = VALUES(detail), status = VALUES(status), priority = VALUES(priority), updated_at = NOW();

-- 提醒（含未来提醒与过期提醒）
INSERT INTO todo_reminders (todo_id, remind_time, remind_type, is_sent, created_at)
VALUES
(40001, DATE_ADD(NOW(), INTERVAL 5 MINUTE), 1, 0, NOW()),
(40002, DATE_ADD(NOW(), INTERVAL 30 MINUTE), 1, 0, NOW()),
(40004, DATE_ADD(NOW(), INTERVAL 1 HOUR), 1, 0, NOW()),
(40005, DATE_SUB(NOW(), INTERVAL 2 DAY), 1, 0, NOW()),
(40006, DATE_ADD(NOW(), INTERVAL 10 MINUTE), 1, 0, NOW())
ON DUPLICATE KEY UPDATE remind_time = VALUES(remind_time), is_sent = VALUES(is_sent);

-- 便签转待办关联（演示“已转待办”标记）
INSERT INTO note_todo_rel (note_id, todo_id, relation_type, created_at)
VALUES
(30008, 40006, 1, NOW())
ON DUPLICATE KEY UPDATE relation_type = VALUES(relation_type);
