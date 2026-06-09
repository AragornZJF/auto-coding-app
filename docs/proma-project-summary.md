# Proma 项目总结

## 一句话定位

本地优先的 AI 桌面应用，把多模型 Chat、通用 Agent、工作区、Skills、MCP、远程机器人和记忆能力整合在一个 Electron 客户端中。简单问题用 Chat，复杂任务交给 Agent。

## 核心功能

| 功能 | 说明 |
|------|------|
| Chat 模式 | 多模型对话、附件、Markdown/Mermaid/KaTeX/代码高亮、并排对话、上下文管理 |
| Agent 模式 | 基于 `@anthropic-ai/claude-agent-sdk` 的通用 Agent，文件操作、长任务流式输出、计划确认 |
| SubAgent / Tasks | 复杂任务拆分为子 Agent/Task |
| Skills & MCP | 每个工作区独立配置 Skills 和 MCP Server |
| 远程机器人 | 飞书/钉钉/微信桥接，手机或群聊触发本机 Agent |
| 记忆 | Chat 和 Agent 共享跨会话记忆 |
| 语音输入 | 豆包流式语音，支持全局输入 |

## 技术架构

Bun workspace monorepo，四层包结构：

```
proma/
├── packages/shared  → 共享类型、IPC 常量、工具函数
├── packages/core    → AI Provider 适配器、SSE、Shiki 高亮
├── packages/ui      → 共享 React 组件
└── apps/electron    → Electron 桌面应用
    ├── main/        → 主进程服务层
    ├── preload/     → IPC 桥接
    └── renderer/    → React UI (Vite + Tailwind + Radix UI + Jotai)
```

技术栈：Bun + Electron 39 + React 18 + Jotai + Tailwind + Radix UI + TipTap + Shiki + Vite + esbuild

## 核心架构模式

### 1. IPC 通信链路

```
shared 类型 → main/ipc.ts 处理器 → preload 暴露 API → renderer Jotai atoms
```

### 2. Agent 编排流程

```
用户输入 → agent-orchestrator → SDK query() → SDKMessage 流
  → convertSDKMessage() → AgentEvent[] → IPC → 全局监听 → atoms → UI
```

### 3. 多 Provider 适配器

注册表模式统一 Anthropic / OpenAI / Google 等协议，共享 `sendMessage()` 流式接口。

### 4. 数据存储

JSON 配置 + JSONL 追加日志，无本地数据库，存储在 `~/.proma/`。

## 设计亮点

- 全局 IPC 监听器挂载在顶层，页面切换不丢失事件
- 权限按 sessionId Map 排队，支持多会话并行
- Agent SDK 214MB native binary 特殊打包处理
- 本地优先，数据可移植

## 可借鉴之处

1. **IPC 四层链路**：shared 类型 → main handler → preload bridge → renderer atoms，新增功能同步修改四处
2. **Provider 适配器模式**：注册表 + 统一流式接口，新增供应商只需实现适配器
3. **JSON/JSONL 文件存储**：简单可靠，无数据库依赖
4. **Jotai 原子状态**：细粒度响应式更新，避免不必要的重渲染
5. **全局监听器模式**：关键事件（流式、权限）在应用顶层挂载，确保不丢失
