# AGENTS.md

## 构建和运行

- 安装依赖: `bun install`
- 开发模式: `bun run dev`
- 类型检查: `bun run typecheck`
- 测试: `bun test`

## 项目结构

Bun workspace monorepo，包命名 `@autocoding/*`

## 核心架构

IPC 四层链路: shared 类型 → main/ipc.ts → preload → renderer atoms
