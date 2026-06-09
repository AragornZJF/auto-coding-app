import { useEffect } from 'react'
import { useSetAtom } from 'jotai'
import {
  agentLoopStateAtom,
  agentIterationAtom,
  agentLogAtom,
  taskProgressAtom,
  agentConfigAtom,
} from '../atoms/agent'
import type { AgentStreamEvent, TaskProgress } from '@autocoding/shared'

/** 全局 Agent 事件监听器，在 App 顶层挂载 */
export function useGlobalAgentListeners() {
  const setLoopState = useSetAtom(agentLoopStateAtom)
  const setIteration = useSetAtom(agentIterationAtom)
  const setLog = useSetAtom(agentLogAtom)
  const setTaskProgress = useSetAtom(taskProgressAtom)
  const setConfig = useSetAtom(agentConfigAtom)

  useEffect(() => {
    const unsubEvent = window.api.agent.onStreamEvent((event: AgentStreamEvent) => {
      // 追加到日志
      setLog(prev => [...prev.slice(-500), event]) // 保留最近 500 条
      // 更新迭代数
      if (event.iteration) setIteration(event.iteration)
    })

    const unsubPlan = window.api.agent.onPlanUpdated((progress: TaskProgress) => {
      setTaskProgress(progress)
    })

    const unsubIteration = window.api.agent.onIterationComplete((data) => {
      setIteration(data.iteration)
    })

    const unsubError = window.api.agent.onLoopError((data) => {
      setLoopState('error')
      setLog(prev => [...prev, { type: 'error', error: data.error } as AgentStreamEvent])
    })

    const unsubComplete = window.api.agent.onLoopComplete(() => {
      setLoopState('idle')
    })

    return () => {
      unsubEvent()
      unsubPlan()
      unsubIteration()
      unsubError()
      unsubComplete()
    }
  }, [setLoopState, setIteration, setLog, setTaskProgress, setConfig])
}
