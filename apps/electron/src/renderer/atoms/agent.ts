import { atom } from 'jotai'
import type { AgentLoopState, AgentLoopMode, AgentStreamEvent, TaskProgress, AgentLoopConfig } from '@autocoding/shared'

/** Ralph 循环状态 */
export const agentLoopStateAtom = atom<AgentLoopState>('idle')

/** 当前迭代数 */
export const agentIterationAtom = atom(0)

/** 最大迭代数 */
export const agentMaxIterationsAtom = atom(0)

/** 当前模式 */
export const agentModeAtom = atom<AgentLoopMode>('build')

/** 任务进度 */
export const taskProgressAtom = atom<TaskProgress | null>(null)

/** Agent 实时输出日志 */
export const agentLogAtom = atom<AgentStreamEvent[]>([])

/** 当前配置 */
export const agentConfigAtom = atom<AgentLoopConfig | null>(null)

/** 是否正在运行 */
export const isAgentRunningAtom = atom((get) => {
  const state = get(agentLoopStateAtom)
  return state === 'running_plan' || state === 'running_build' || state === 'starting'
})
