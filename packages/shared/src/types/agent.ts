/** Ralph 循环状态 */
export type AgentLoopState =
  | 'idle'
  | 'starting'
  | 'running_plan'
  | 'running_build'
  | 'paused'
  | 'error'

/** Ralph 循环模式 */
export type AgentLoopMode = 'plan' | 'build'

/** Agent 会话元数据 */
export interface AgentSessionMeta {
  id: string
  title: string
  projectPath: string
  mode: AgentLoopMode
  state: AgentLoopState
  currentIteration: number
  maxIterations: number
  channelId?: string
  model?: string
  createdAt: number
  updatedAt: number
}

/** Agent 流式事件 */
export interface AgentStreamEvent {
  type: 'text' | 'tool_start' | 'tool_result' | 'thinking' | 'done' | 'error' | 'plan_updated'
  content?: string
  toolName?: string
  toolInput?: string
  toolOutput?: string
  error?: string
  iteration?: number
}

/** 干预命令 */
export interface AgentInterventionCommand {
  action: 'pause' | 'resume' | 'skip' | 'abort' | 'redirect'
  message?: string
}

/** Agent 启动配置 */
export interface AgentLoopConfig {
  projectPath: string
  mode: AgentLoopMode
  maxIterations: number
  channelId?: string
  model?: string
  promptFile?: string
}

/** 任务进度（从 IMPLEMENTATION_PLAN.md 解析） */
export interface TaskProgress {
  total: number
  completed: number
  inProgress: number
  tasks: TaskItem[]
}

export interface TaskItem {
  text: string
  status: 'pending' | 'in_progress' | 'completed'
}
