import type { BrowserWindow } from 'electron'
import type { AgentLoopState, AgentLoopMode, AgentLoopConfig, AgentStreamEvent, TaskProgress } from '@autocoding/shared'
import { AGENT_IPC_CHANNELS } from '@autocoding/shared'
import { spawnRalphIteration, findClaudeCli } from './ralph-process-manager.ts'
import { readPlanFile, readPromptFile } from './ralph-file-watcher.ts'
import { consumeIntervention, writeIntervention, clearIntervention } from './ralph-intervention.ts'
import type { ChildProcess } from 'node:child_process'

/** 活跃的 Ralph 循环状态 */
interface ActiveLoop {
  config: AgentLoopConfig
  state: AgentLoopState
  currentIteration: number
  currentProcess: ChildProcess | null
  abortRequested: boolean
}

/** 单例管理器 */
let activeLoop: ActiveLoop | null = null

/** 获取当前状态 */
export function getAgentStatus(): { state: AgentLoopState; iteration: number; config: AgentLoopConfig | null } {
  if (!activeLoop) {
    return { state: 'idle', iteration: 0, config: null }
  }
  return {
    state: activeLoop.state,
    iteration: activeLoop.currentIteration,
    config: activeLoop.config,
  }
}

/** 启动 Ralph 循环 */
export async function startLoop(win: BrowserWindow, config: AgentLoopConfig): Promise<void> {
  if (activeLoop && activeLoop.state !== 'idle' && activeLoop.state !== 'error') {
    throw new Error('已有循环在运行中')
  }

  // 查找 claude CLI
  const cliPath = findClaudeCli()
  if (!cliPath) {
    win.webContents.send(AGENT_IPC_CHANNELS.LOOP_ERROR, {
      error: '未找到 claude CLI，请先安装 Claude Code CLI',
    })
    return
  }

  // 验证项目目录
  const fs = await import('node:fs')
  if (!fs.existsSync(config.projectPath)) {
    win.webContents.send(AGENT_IPC_CHANNELS.LOOP_ERROR, {
      error: `项目目录不存在: ${config.projectPath}`,
    })
    return
  }

  activeLoop = {
    config,
    state: 'starting',
    currentIteration: 0,
    currentProcess: null,
    abortRequested: false,
  }

  const targetState: AgentLoopState = config.mode === 'plan' ? 'running_plan' : 'running_build'

  win.webContents.send(AGENT_IPC_CHANNELS.STREAM_EVENT, {
    type: 'text',
    content: `Ralph 循环启动 — 模式: ${config.mode}，最大迭代: ${config.maxIterations}`,
  } satisfies AgentStreamEvent)

  // 进入主循环
  await runLoop(win, cliPath, targetState)
}

/** 主循环逻辑 */
async function runLoop(win: BrowserWindow, cliPath: string, targetState: AgentLoopState): Promise<void> {
  if (!activeLoop) return

  while (
    activeLoop.currentIteration < activeLoop.config.maxIterations &&
    !activeLoop.abortRequested
  ) {
    activeLoop.currentIteration++
    activeLoop.state = targetState

    // 检查干预命令
    const intervention = consumeIntervention(activeLoop.config.projectPath)
    if (intervention) {
      if (intervention.action === 'pause') {
        activeLoop.state = 'paused'
        win.webContents.send(AGENT_IPC_CHANNELS.STREAM_EVENT, {
          type: 'text',
          content: '⏸ 循环已暂停',
          iteration: activeLoop.currentIteration,
        } satisfies AgentStreamEvent)
        return // 暂停时退出循环，等待 resume
      }
      if (intervention.action === 'abort') {
        activeLoop.state = 'idle'
        activeLoop.abortRequested = true
        win.webContents.send(AGENT_IPC_CHANNELS.STREAM_EVENT, {
          type: 'text',
          content: '⏹ 循环已中止',
          iteration: activeLoop.currentIteration,
        } satisfies AgentStreamEvent)
        win.webContents.send(AGENT_IPC_CHANNELS.LOOP_COMPLETE, {})
        activeLoop = null
        return
      }
      if (intervention.action === 'redirect' && intervention.message) {
        win.webContents.send(AGENT_IPC_CHANNELS.STREAM_EVENT, {
          type: 'text',
          content: `🔄 重定向: ${intervention.message}`,
          iteration: activeLoop.currentIteration,
        } satisfies AgentStreamEvent)
      }
    }

    // 读取 Prompt 文件
    const mode: AgentLoopMode = targetState === 'running_plan' ? 'plan' : 'build'
    const promptContent = readPromptFile(activeLoop.config.projectPath, mode)
    if (!promptContent) {
      const errorMsg = `未找到 Prompt 文件 (${mode === 'plan' ? 'PROMPT_plan.md' : 'PROMPT_build.md'} 或 PROMPT.md)`
      win.webContents.send(AGENT_IPC_CHANNELS.LOOP_ERROR, { error: errorMsg })
      activeLoop.state = 'error'
      return
    }

    // 推送迭代开始事件
    win.webContents.send(AGENT_IPC_CHANNELS.STREAM_EVENT, {
      type: 'text',
      content: `\n━━━ 迭代 ${activeLoop.currentIteration}/${activeLoop.config.maxIterations} ━━━`,
      iteration: activeLoop.currentIteration,
    } satisfies AgentStreamEvent)

    // 启动 claude CLI 子进程
    const model = activeLoop.config.model || 'opus'
    const { process: childProcess, result } = spawnRalphIteration({
      cliPath,
      cwd: activeLoop.config.projectPath,
      model,
      promptContent,
    })

    activeLoop.currentProcess = childProcess

    // 实时推送事件
    let lastEventTime = Date.now()
    const eventCheckInterval = setInterval(() => {
      // 定期检查 abort
      if (activeLoop?.abortRequested) {
        childProcess.kill('SIGTERM')
        clearInterval(eventCheckInterval)
      }
    }, 1000)

    const { exitCode, events } = await result
    clearInterval(eventCheckInterval)
    activeLoop.currentProcess = null

    // 推送所有事件到渲染进程
    for (const event of events) {
      event.iteration = activeLoop.currentIteration
      win.webContents.send(AGENT_IPC_CHANNELS.STREAM_EVENT, event)
    }

    // 推送迭代完成事件
    win.webContents.send(AGENT_IPC_CHANNELS.ITERATION_COMPLETE, {
      iteration: activeLoop.currentIteration,
      exitCode,
    })

    // 读取更新后的 IMPLEMENTATION_PLAN.md
    const planProgress = readPlanFile(activeLoop.config.projectPath)
    if (planProgress) {
      win.webContents.send(AGENT_IPC_CHANNELS.PLAN_UPDATED, planProgress)
    }

    // 如果 exitCode 不为 0，可能是错误
    if (exitCode !== 0 && exitCode !== null) {
      win.webContents.send(AGENT_IPC_CHANNELS.STREAM_EVENT, {
        type: 'text',
        content: `⚠️ 子进程退出码: ${exitCode}`,
        iteration: activeLoop.currentIteration,
      } satisfies AgentStreamEvent)
    }

    // 短暂等待再进入下一次迭代
    await new Promise(resolve => setTimeout(resolve, 2000))
  }

  // 循环结束
  if (activeLoop) {
    win.webContents.send(AGENT_IPC_CHANNELS.LOOP_COMPLETE, {
      totalIterations: activeLoop.currentIteration,
    })
    activeLoop.state = 'idle'
    activeLoop = null
  }
}

/** 暂停循环 */
export function pauseLoop(projectPath: string): void {
  if (activeLoop && (activeLoop.state === 'running_plan' || activeLoop.state === 'running_build')) {
    writeIntervention(projectPath, { action: 'pause' })
  }
}

/** 恢复循环 */
export async function resumeLoop(win: BrowserWindow): Promise<void> {
  if (!activeLoop || activeLoop.state !== 'paused') return

  const cliPath = findClaudeCli()
  if (!cliPath) return

  const targetState: AgentLoopState = activeLoop.config.mode === 'plan' ? 'running_plan' : 'running_build'
  activeLoop.state = 'starting'

  win.webContents.send(AGENT_IPC_CHANNELS.STREAM_EVENT, {
    type: 'text',
    content: '▶ 循环已恢复',
  } satisfies AgentStreamEvent)

  await runLoop(win, cliPath, targetState)
}

/** 停止循环 */
export function stopLoop(projectPath: string): void {
  if (!activeLoop) return

  activeLoop.abortRequested = true

  // 杀掉当前子进程
  if (activeLoop.currentProcess) {
    activeLoop.currentProcess.kill('SIGTERM')
    activeLoop.currentProcess = null
  }

  // 写入 abort 命令作为备份
  writeIntervention(projectPath, { action: 'abort' })

  activeLoop.state = 'idle'
  activeLoop = null
}

/** 发送干预命令 */
export function intervene(projectPath: string, command: AgentLoopConfig | null): void {
  if (!command) return
  // 干预通过文件传递，在下次迭代前检查
  // 此方法可扩展为实时干预
}
