# CLAUDE.md

## 项目概述

auto-coding-dragon 是一个基于 Ralph Wiggum 自动化编程思想的本地优先 AI 桌面应用，集成环境检测、多模型 Chat、Ralph 循环 Agent 和语音输入。

## 技术约束

- 运行时使用 Bun（不混用 npm/pnpm）
- 状态管理使用 Jotai
- 本地优先，JSON/JSONL 文件存储，不使用数据库
- TypeScript 不使用 `any`，对象结构优先使用 `interface`
- 注释和日志采用中文
- 新增 IPC 时同步修改：shared 类型 → main handler → preload bridge → renderer atoms
- UI 组件推荐 ShadcnUI 风格，卡片和阴影取代边框

## Monorepo 结构

```
auto-coding-app/
├── packages/shared   # @autocoding/shared — 类型、IPC 常量
├── packages/core     # @autocoding/core — Provider 适配器、纯逻辑
├── packages/ui       # @autocoding/ui — 共享 React 组件
└── apps/electron     # @autocoding/electron — Electron 桌面应用
    ├── main/         # 主进程服务层
    ├── preload/      # IPC 桥接
    └── renderer/     # React UI
```

## 常用命令

```bash
bun install              # 安装依赖
bun run dev              # 开发模式
bun run typecheck        # 类型检查
bun test                 # 测试
```
