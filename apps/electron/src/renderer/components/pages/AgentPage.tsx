import { useAtom, useAtomValue, useSetAtom } from 'jotai'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { AgentLoopMode, AgentStreamEvent } from '@autocoding/shared'
import {
  agentLoopStateAtom,
  agentIterationAtom,
  agentMaxIterationsAtom,
  agentModeAtom,
  taskProgressAtom,
  agentLogAtom,
  isAgentRunningAtom,
} from '@/atoms/agent'

export function AgentPage() {
  const loopState = useAtomValue(agentLoopStateAtom)
  const iteration = useAtomValue(agentIterationAtom)
  const maxIterations = useAtomValue(agentMaxIterationsAtom)
  const isRunning = useAtomValue(isAgentRunningAtom)
  const setMode = useSetAtom(agentModeAtom)
  const setMaxIterations = useSetAtom(agentMaxIterationsAtom)

  const [projectPath, setProjectPath] = useState('')
  const [mode, setModeLocal] = useState<AgentLoopMode>('build')
  const [maxIter, setMaxIterLocal] = useState(20)

  const handleStart = useCallback(async () => {
    if (!projectPath.trim()) return
    setMode(mode)
    setMaxIterations(maxIter)
    await window.api.agent.startLoop({
      projectPath: projectPath.trim(),
      mode,
      maxIterations: maxIter,
      model: mode === 'plan' ? 'opus' : 'sonnet',
    })
  }, [projectPath, mode, maxIter, setMode, setMaxIterations])

  const handleStop = useCallback(async () => {
    await window.api.agent.stopLoop()
  }, [])

  const handlePause = useCallback(async () => {
    await window.api.agent.pauseLoop()
  }, [])

  const handleResume = useCallback(async () => {
    await window.api.agent.resumeLoop()
  }, [])

  return (
    <div className="flex h-full flex-col">
      {/* 顶部控制条 */}
      <div className="px-5 pt-4 pb-3 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <h2 className="text-[16px] font-semibold text-foreground">Ralph 循环</h2>
            <StateBadge state={loopState} />
            {isRunning && (
              <span className="text-[13px] text-foreground/40 tabular-nums">
                迭代 {iteration}/{maxIterations}
              </span>
            )}
          </div>
        </div>

        {/* 配置行 */}
        <div className="flex items-end gap-2.5">
          <div className="flex-1 min-w-0">
            <label className="text-[12px] text-foreground/40 block mb-1">项目路径</label>
            <input
              type="text"
              value={projectPath}
              onChange={e => setProjectPath(e.target.value)}
              placeholder="/path/to/project"
              disabled={isRunning}
              className="w-full rounded-lg border border-border/60 bg-background/60 px-3 py-[7px] text-[14px] text-foreground placeholder:text-foreground/25 focus:outline-none focus:border-primary/40 transition-colors disabled:opacity-40"
            />
          </div>
          <div className="w-[110px]">
            <label className="text-[12px] text-foreground/40 block mb-1">模式</label>
            <select
              value={mode}
              onChange={e => setModeLocal(e.target.value as AgentLoopMode)}
              disabled={isRunning}
              className="w-full rounded-lg border border-border/60 bg-background/60 px-3 py-[7px] text-[14px] text-foreground focus:outline-none focus:border-primary/40 transition-colors disabled:opacity-40 appearance-none cursor-pointer"
            >
              <option value="build">构建</option>
              <option value="plan">规划</option>
            </select>
          </div>
          <div className="w-[80px]">
            <label className="text-[12px] text-foreground/40 block mb-1">最大迭代</label>
            <input
              type="number"
              value={maxIter}
              onChange={e => setMaxIterLocal(Number(e.target.value))}
              min={1}
              max={100}
              disabled={isRunning}
              className="w-full rounded-lg border border-border/60 bg-background/60 px-3 py-[7px] text-[14px] text-foreground focus:outline-none focus:border-primary/40 transition-colors disabled:opacity-40 tabular-nums"
            />
          </div>
          <div className="flex gap-1.5 shrink-0">
            {!isRunning && loopState !== 'paused' && (
              <button
                onClick={handleStart}
                disabled={!projectPath.trim()}
                className="px-4 py-[7px] rounded-lg bg-primary text-primary-foreground text-[14px] font-medium hover:opacity-90 disabled:opacity-30 transition-opacity duration-100"
              >
                启动
              </button>
            )}
            {isRunning && (
              <>
                <button
                  onClick={handlePause}
                  className="px-3 py-[7px] rounded-lg border border-amber-400/50 text-amber-600 dark:text-amber-400 text-[14px] font-medium hover:bg-amber-500/10 transition-colors duration-100"
                >
                  暂停
                </button>
                <button
                  onClick={handleStop}
                  className="px-3 py-[7px] rounded-lg border border-destructive/50 text-destructive text-[14px] font-medium hover:bg-destructive/10 transition-colors duration-100"
                >
                  停止
                </button>
              </>
            )}
            {loopState === 'paused' && (
              <button
                onClick={handleResume}
                className="px-4 py-[7px] rounded-lg bg-primary text-primary-foreground text-[14px] font-medium hover:opacity-90 transition-opacity duration-100"
              >
                恢复
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 分割线 */}
      <div className="h-px bg-border/50 mx-4" />

      {/* 主内容区 */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        <AgentLogPanel />
        <TaskProgressPanel />
      </div>
    </div>
  )
}

function StateBadge({ state }: { state: string }) {
  const config: Record<string, { label: string; className: string }> = {
    idle: { label: '空闲', className: 'bg-muted text-foreground/40' },
    starting: { label: '启动中', className: 'bg-primary/15 text-primary' },
    running_plan: { label: '规划中', className: 'bg-primary/15 text-primary' },
    running_build: { label: '构建中', className: 'bg-primary/15 text-primary' },
    paused: { label: '已暂停', className: 'bg-amber-500/15 text-amber-600 dark:text-amber-400' },
    error: { label: '错误', className: 'bg-destructive/15 text-destructive' },
  }
  const c = config[state] || { label: state, className: 'bg-muted text-foreground/40' }
  return (
    <span className={`px-2 py-0.5 rounded-md text-[12px] font-medium ${c.className}`}>
      {c.label}
    </span>
  )
}

/** 实时输出日志面板 */
function AgentLogPanel() {
  const log = useAtomValue(agentLogAtom)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [log])

  return (
    <div className="flex-1 flex flex-col overflow-hidden min-w-0">
      <div className="px-4 py-2">
        <span className="text-[12px] font-medium text-foreground/30 uppercase tracking-wider">实时输出</span>
      </div>
      <div ref={scrollRef} className="flex-1 overflow-auto px-4 pb-4 font-mono text-[13px] space-y-1 scrollbar-none">
        {log.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-[13px] text-foreground/20">等待 Ralph 循环启动...</div>
          </div>
        ) : (
          log.map((event, i) => <LogLine key={i} event={event} />)
        )}
      </div>
    </div>
  )
}

function LogLine({ event }: { event: AgentStreamEvent }) {
  if (event.type === 'text') {
    return <div className="text-foreground/80 whitespace-pre-wrap leading-relaxed">{event.content}</div>
  }
  if (event.type === 'thinking') {
    return <div className="text-foreground/30 italic">{event.content}</div>
  }
  if (event.type === 'tool_start') {
    return (
      <div className="flex items-start gap-1.5 text-primary/80">
        <span className="mt-0.5 text-[10px]">&#9654;</span>
        <div>
          <span className="font-medium">{event.toolName}</span>
          {event.toolInput && (
            <details className="mt-0.5">
              <summary className="text-[13px] text-foreground/30 cursor-pointer hover:text-foreground/50">展开输入</summary>
              <pre className="mt-1 whitespace-pre-wrap text-[13px] text-foreground/30 bg-muted/30 rounded-md px-2 py-1.5 max-h-[120px] overflow-auto">{event.toolInput.slice(0, 500)}</pre>
            </details>
          )}
        </div>
      </div>
    )
  }
  if (event.type === 'tool_result') {
    return (
      <div className="flex items-start gap-1.5 text-green-600/80 dark:text-green-400/80">
        <span className="mt-0.5 text-[10px]">&#10003;</span>
        <div>
          <span>{event.toolName}</span>
          {event.toolOutput && (
            <details className="mt-0.5">
              <summary className="text-[13px] text-foreground/30 cursor-pointer hover:text-foreground/50">展开输出</summary>
              <pre className="mt-1 whitespace-pre-wrap text-[13px] text-foreground/30 bg-muted/30 rounded-md px-2 py-1.5 max-h-[120px] overflow-auto">{event.toolOutput.slice(0, 500)}</pre>
            </details>
          )}
        </div>
      </div>
    )
  }
  if (event.type === 'error') {
    return <div className="text-destructive/80">&#10007; {event.error}</div>
  }
  if (event.type === 'done') {
    return <div className="text-foreground/15">───</div>
  }
  return null
}

/** 任务进度面板 */
function TaskProgressPanel() {
  const progress = useAtomValue(taskProgressAtom)

  if (!progress) {
    return (
      <div className="w-[280px] border-l border-border/50 flex flex-col">
        <div className="px-4 py-2">
          <span className="text-[12px] font-medium text-foreground/30 uppercase tracking-wider">任务进度</span>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-[13px] text-foreground/20">暂无计划文件</div>
        </div>
      </div>
    )
  }

  const percent = progress.total > 0 ? Math.round((progress.completed / progress.total) * 100) : 0

  return (
    <div className="w-[280px] border-l border-border/50 flex flex-col">
      <div className="px-4 py-2">
        <span className="text-[12px] font-medium text-foreground/30 uppercase tracking-wider">任务进度</span>
      </div>

      {/* 进度条 */}
      <div className="px-4 pb-3 border-b border-border/30">
        <div className="flex justify-between text-[12px] text-foreground/40 mb-1.5 tabular-nums">
          <span>{progress.completed}/{progress.total} 完成</span>
          <span>{percent}%</span>
        </div>
        <div className="h-1.5 bg-muted/60 rounded-full overflow-hidden">
          <div
            className="h-full bg-primary/60 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      {/* 任务列表 */}
      <div className="flex-1 overflow-auto px-3 py-2 space-y-0.5 scrollbar-none">
        {progress.tasks.map((task, i) => (
          <div
            key={i}
            className={`flex items-start gap-2 px-2 py-1.5 rounded-md text-[13px] leading-relaxed ${
              task.status === 'completed' ? 'text-foreground/30 line-through' :
              task.status === 'in_progress' ? 'text-primary bg-primary/5' :
              'text-foreground/60'
            }`}
          >
            <span className="mt-[3px] shrink-0">
              {task.status === 'completed' ? (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              ) : task.status === 'in_progress' ? (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" className="animate-pulse"><circle cx="12" cy="12" r="5"/></svg>
              ) : (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/></svg>
              )}
            </span>
            <span className="break-all">{task.text}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
