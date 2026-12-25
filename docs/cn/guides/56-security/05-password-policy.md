---
title: 密码安全策略（Password Policy）
sidebar_label: 密码安全策略
---

**密码策略（Password Policy）** 用于在密码认证的 SQL 用户上强制执行最小长度、字符复杂度、密码有效期、历史密码防重用以及连续登录失败锁定策略。

## 创建并绑定密码策略

```sql
-- 1. 创建密码策略
CREATE PASSWORD POLICY strict_auth
    PASSWORD_MIN_LENGTH = 12
    PASSWORD_MIN_UPPER_CASE_CHARS = 1
    PASSWORD_MIN_LOWER_CASE_CHARS = 1
    PASSWORD_MIN_NUMERIC_CHARS = 1
    PASSWORD_MIN_SPECIAL_CHARS = 1
    PASSWORD_MAX_AGE_DAYS = 90
    PASSWORD_MAX_RETRIES = 5
    PASSWORD_LOCKOUT_TIME_MINS = 30
    PASSWORD_HISTORY = 5
    COMMENT = '生产账号密码合规策略';

-- 2. 绑定到用户
ALTER USER analyst_1 WITH SET PASSWORD POLICY = 'strict_auth';

-- 3. 查看、修改或解绑
SHOW PASSWORD POLICIES;
DESCRIBE PASSWORD POLICY strict_auth;
ALTER PASSWORD POLICY strict_auth SET PASSWORD_MAX_AGE_DAYS = 60;
ALTER USER analyst_1 WITH UNSET PASSWORD POLICY;
```

全部参数说明与默认值请参阅[密码策略 SQL 参考](/sql/sql-commands/ddl/password-policy)。
