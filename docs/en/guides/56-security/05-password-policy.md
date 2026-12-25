---
title: Password Policy
sidebar_label: Password Policy
---

A **Password Policy** enforces minimum length, character complexity, password expiration, reuse history, and failed-login lockout rules on password-authenticated SQL users.

## Create & Attach a Password Policy

```sql
-- 1. Create a password policy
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
    COMMENT = 'Production credential policy';

-- 2. Attach to a user
ALTER USER analyst_1 WITH SET PASSWORD POLICY = 'strict_auth';

-- 3. Inspect, modify, or detach
SHOW PASSWORD POLICIES;
DESCRIBE PASSWORD POLICY strict_auth;
ALTER PASSWORD POLICY strict_auth SET PASSWORD_MAX_AGE_DAYS = 60;
ALTER USER analyst_1 WITH UNSET PASSWORD POLICY;
```

See [Password Policy DDL](/sql/sql-commands/ddl/password-policy) for all policy parameters and default values.
