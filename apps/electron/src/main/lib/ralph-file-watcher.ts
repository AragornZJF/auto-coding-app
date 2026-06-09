import fs from 'node:fs'
import path from 'node:path'
import type { TaskProgress, TaskItem } from '@autocoding/shared'

/**
 * 读取并解析 IMPLEMENTATION_PLAN.md 中的任务进度
 * 识别 markdown 格式的任务列表：
 * - [x] 已完成
 * - [-] 进行中
 * - [ ] 待办
 */
export function parsePlanFile(content: string): TaskProgress {
  const lines = content.split('\n')
  const tasks: TaskItem[] = []

  for (const line of lines) {
    const trimmed = line.trim()

    // 匹配 - [x], - [-], - [ ] 格式
    const completedMatch = trimmed.match(/^-\s*\[x\]\s*(.+)/i)
    const inProgressMatch = trimmed.match(/^-\s*\[-\]\s*(.+)/)
    const pendingMatch = trimmed.match(/^-\s*\[\s?\]\s*(.+)/)

    if (completedMatch) {
      tasks.push({ text: completedMatch[1].trim(), status: 'completed' })
    } else if (inProgressMatch) {
      tasks.push({ text: inProgressMatch[1].trim(), status: 'in_progress' })
    } else if (pendingMatch) {
      tasks.push({ text: pendingMatch[1].trim(), status: 'pending' })
    }
  }

  return {
    total: tasks.length,
    completed: tasks.filter(t => t.status === 'completed').length,
    inProgress: tasks.filter(t => t.status === 'in_progress').length,
    tasks,
  }
}

/** 读取项目目录下的 IMPLEMENTATION_PLAN.md */
export function readPlanFile(projectPath: string): TaskProgress | null {
  const planPath = path.join(projectPath, 'IMPLEMENTATION_PLAN.md')
  try {
    if (!fs.existsSync(planPath)) return null
    const content = fs.readFileSync(planPath, 'utf-8')
    return parsePlanFile(content)
  } catch {
    return null
  }
}

/** 读取 Prompt 文件内容 */
export function readPromptFile(projectPath: string, mode: 'plan' | 'build'): string | null {
  const fileName = mode === 'plan' ? 'PROMPT_plan.md' : 'PROMPT_build.md'
  const filePath = path.join(projectPath, fileName)
  try {
    if (!fs.existsSync(filePath)) {
      // 回退到通用 PROMPT.md
      const fallbackPath = path.join(projectPath, 'PROMPT.md')
      if (!fs.existsSync(fallbackPath)) return null
      return fs.readFileSync(fallbackPath, 'utf-8')
    }
    return fs.readFileSync(filePath, 'utf-8')
  } catch {
    return null
  }
}
