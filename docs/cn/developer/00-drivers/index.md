---
title: 驱动
---

Databend 为多种编程语言提供了官方驱动，使你能够从应用程序连接到 Databend 并与之交互。

## 快速入门

1. **选择语言** - 从 Python、Go、Node.js、Java 或 Rust 中选择
2. **获取连接字符串** - 使用下方的 DSN 格式
3. **安装并连接** - 参考各驱动的专属文档

## 连接字符串（DSN） {/* #connection-string-dsn */}

Python、Go、Node.js 与 Rust 驱动使用统一的 `databend://` DSN（Data Source Name）格式：

```
databend://user:pwd@host[:port]/[database][?sslmode=disable][&arg1=value1]
```

Java（JDBC）驱动使用 `jdbc:databend://` URL 格式：

```
jdbc:databend://<host>[:port]/<db>[?ssl=false][&arg1=value1]
```

> `user:pwd` 指 Databend 中的 SQL 用户。参阅 [CREATE USER](/sql/sql-commands/ddl/user/user-create-user) 创建用户并授予权限。

### 连接示例

| 部署方式           | DSN（Python / Go / Node.js / Rust）                      | JDBC URL（Java）                                                 |
| ------------------ | -------------------------------------------------------- | ---------------------------------------------------------------- |
| **私有化部署**     | `databend://user:pwd@host:8000/database?sslmode=disable` | `jdbc:databend://<host>:8000/<db>?ssl=false`                     |
| **Databend Cloud** | `databend://user:pwd@host:443/database?warehouse=wh`     | `jdbc:databend://<host>:443/<db>?warehouse=<warehouse>&ssl=true` |

### 参数参考

| 参数        | 描述               | 私有化部署        | Databend Cloud | 示例                       |
| ----------- | ------------------ | ----------------- | -------------- | -------------------------- |
| `sslmode`   | SSL 模式（DSN）    | `disable`（必需） | 不使用         | `?sslmode=disable`         |
| `ssl`       | SSL 模式（JDBC）   | `false`           | `true`         | `?ssl=false` / `?ssl=true` |
| `warehouse` | 计算集群名称       | 不使用            | 必需           | `?warehouse=compute_wh`    |

> **Databend Cloud**：[获取连接信息 →](/guides/cloud/resources/warehouses#获取连接信息)

## 可用驱动

| 语言                    | 包                                          | 主要特性                                                                  |
| ----------------------- | ------------------------------------------- | ------------------------------------------------------------------------- |
| **[Python](drivers/python)**  | `databend-driver`<br/>`databend-sqlalchemy` | • 同步/异步支持<br/>• SQLAlchemy 方言<br/>• 兼容 PEP 249                  |
| **[Go](drivers/golang)**      | `databend-go`                               | • database/sql 接口<br/>• 连接池<br/>• 批量操作                           |
| **[Node.js](drivers/nodejs)** | `databend-driver`                           | • TypeScript 支持<br/>• 基于 Promise 的 API<br/>• 流式结果                |
| **[Java](drivers/jdbc)**      | `databend-jdbc`                             | • 兼容 JDBC 4.0<br/>• 连接池<br/>• 预处理语句                             |
| **[Rust](drivers/rust)**      | `databend-driver`                           | • Async/await 支持<br/>• 类型安全查询<br/>• 零拷贝反序列化                |