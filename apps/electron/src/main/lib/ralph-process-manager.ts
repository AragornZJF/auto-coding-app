import { spawn, type ChildProcess } from 'node:child_process'
import type { AgentStreamEvent } from '@autocoding/shared'
import { parseStreamJsonLine } from './ralph-output-parser.ts'

export interface RalphProcessConfig {
  /** claude CLI 可执行文件路径 */
  cliPath: string
  /** 项目工作目录 */
  cwd: string
  /** 模型名称 */
  model: string
  /** Prompt 内容（通过 stdin 传入） */
  promptContent: string
  /** 额外环境变量 */
  env?: Record<string, string>
}

export interface RalphProcessResult {
  exitCode: number | null
  events: AgentStreamEvent[]
}

/** 启动一次 Ralph 迭代（单个 claude CLI 子进程） */
export function spawnRalphIteration(config: RalphProcessConfig): {
  process: ChildProcess
  result: Promise<RalphProcessResult>
} {
  const args = [
    '-p',                                    // 无头模式
    '--dangerously-skip-permissions',         // 自动批准所有工具调用
    '--output-format', 'stream-json',         // 结构化输出
    '--model', config.model,                  // 模型选择
    '--verbose',                              // 详细日志
  ]

  const childProcess = spawn(config.cliPath, args, {
    cwd: config.cwd,
    env: { ...process.env, ...config.env },
    stdio: ['pipe', 'pipe', 'pipe'],
  })

  // 通过 stdin 传入 prompt
  childProcess.stdin?.write(config.promptContent)
  childProcess.stdin?.end()

  const events: AgentStreamEvent[] = []
  let stderrOutput = ''

  // 解析 stdout 行
  childProcess.stdout?.on('data', (chunk: Buffer) => {
    const lines = chunk.toString('utf-8').split('\n').filter(Boolean)
    for (const line of lines) {
      const parsed = parseStreamJsonLine(line)
      if (parsed) events.push(parsed)
    }
  })

  // 收集 stderr
  childProcess.stderr?.on('data', (chunk: Buffer) => {
    stderrOutput += chunk.toString('utf-8')
  })

  const result = new Promise<RalphProcessResult>((resolve) => {
    childProcess.on('close', (code) => {
      // 如果没有事件但有 stderr，记录为错误
      if (events.length === 0 && stderrOutput.trim()) {
        events.push({
          type: 'error',
          error: stderrOutput.trim().slice(0, 500),
        })
      }
      events.push({ type: 'done' })
      resolve({ exitCode: code, events })
    })

    childProcess.on('error', (err) => {
      events.push({ type: 'error', error: err.message })
      events.push({ type: 'done' })
      resolve({ exitCode: -1, events })
    })
  })

  return { process: childProcess, result }
}

/** 查找 claude CLI 路径 */
export function findClaudeCli(): string | null {
  const { execSync } = require('node:child_process')
  try {
    const path = execSync(
      process.platform === 'win32' ? 'where claude' : 'which claude',
      { encoding: 'utf-8', timeout: 5000 }
    ).trim().split('\n')[0]
    return path || null
  } catch {
    return null
  }
}
