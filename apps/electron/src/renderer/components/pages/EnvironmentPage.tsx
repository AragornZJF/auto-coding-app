import { useAtomValue } from 'jotai'
import { environmentCheckResultAtom, environmentLoadingAtom } from '@/atoms/environment'

export function EnvironmentPage() {
  const result = useAtomValue(environmentCheckResultAtom)
  const loading = useAtomValue(environmentLoadingAtom)

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center animate-fade-in">
          <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
            <svg className="animate-spin" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 12a9 9 0 11-6.219-8.56"/></svg>
          </div>
          <div className="text-[14px] text-foreground/40">正在检测环境...</div>
        </div>
      </div>
    )
  }

  if (!result) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center animate-fade-in">
          <div className="text-[14px] text-destructive/70">环境检测失败</div>
        </div>
      </div>
    )
  }

  const tools = [result.node, result.git, result.wsl]
  const allPassed = tools.every(t => t.meetsRequirement)

  return (
    <div className="flex-1 flex items-center justify-center overflow-auto">
      <div className="w-full max-w-lg px-8 py-6 animate-fade-in">
        {/* 标题区 */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/></svg>
          </div>
          <h1 className="text-xl font-semibold text-foreground mb-1">环境检测</h1>
          <p className="text-[14px] text-foreground/40">检测本地开发环境是否满足运行要求</p>
        </div>

        {/* 状态总览卡片 */}
        <div className={`mb-6 px-4 py-3 rounded-xl border ${
          allPassed
            ? 'border-green-500/20 bg-green-500/5'
            : 'border-amber-500/20 bg-amber-500/5'
        }`}>
          <div className="flex items-center gap-2.5">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
              allPassed ? 'bg-green-500/15' : 'bg-amber-500/15'
            }`}>
              {allPassed ? (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-green-600 dark:text-green-400"><polyline points="20 6 9 17 4 12"/></svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-amber-600 dark:text-amber-400"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              )}
            </div>
            <span className={`text-[14px] font-medium ${
              allPassed ? 'text-green-700 dark:text-green-300' : 'text-amber-700 dark:text-amber-300'
            }`}>
              {allPassed ? '所有必需工具已就绪' : '部分工具未满足要求'}
            </span>
          </div>
        </div>

        {/* 工具卡片 */}
        <div className="space-y-2.5">
          {tools.map(tool => (
            <ToolCard key={tool.name} tool={tool} />
          ))}
        </div>

        {/* 提示 */}
        <div className="mt-8 px-4 py-3 rounded-xl bg-muted/30">
          <p className="text-[13px] text-foreground/30 leading-relaxed">
            Agent 模式需要 Node.js 和 Git 环境。WSL 在 Windows 上为可选工具，通常 Git Bash 即可满足需求。
          </p>
        </div>
      </div>
    </div>
  )
}

interface ToolCardProps {
  tool: {
    name: string
    installed: boolean
    version?: string
    path?: string
    meetsRequirement: boolean
    minVersion?: string
    error?: string
  }
}

function ToolCard({ tool }: ToolCardProps) {
  const status = tool.installed
    ? (tool.meetsRequirement ? 'ok' : 'warn')
    : 'fail'

  return (
    <div className="px-4 py-3 rounded-xl bg-background/60 border border-border/40 hover:border-border/70 transition-colors duration-150">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <StatusIcon status={status} />
          <div>
            <div className="text-[14px] font-medium text-foreground">{tool.name}</div>
            <div className="text-[12px] text-foreground/40">
              {tool.installed && tool.version ? `v${tool.version}` : (tool.error || '未检测到')}
            </div>
          </div>
        </div>
        <StatusBadge status={status} minVersion={tool.minVersion} />
      </div>
      {tool.path && (
        <div className="mt-2 text-[12px] text-foreground/25 font-mono bg-muted/30 px-2.5 py-1 rounded-md ml-8">
          {tool.path}
        </div>
      )}
    </div>
  )
}

function StatusIcon({ status }: { status: 'ok' | 'warn' | 'fail' }) {
  if (status === 'ok') {
    return (
      <div className="w-7 h-7 rounded-lg bg-green-500/10 flex items-center justify-center">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-green-600 dark:text-green-400"><polyline points="20 6 9 17 4 12"/></svg>
      </div>
    )
  }
  if (status === 'warn') {
    return (
      <div className="w-7 h-7 rounded-lg bg-amber-500/10 flex items-center justify-center">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-amber-600 dark:text-amber-400"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
      </div>
    )
  }
  return (
    <div className="w-7 h-7 rounded-lg bg-destructive/10 flex items-center justify-center">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-destructive"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
    </div>
  )
}

function StatusBadge({ status, minVersion }: { status: 'ok' | 'warn' | 'fail'; minVersion?: string }) {
  const config = {
    ok: { label: '已就绪', className: 'bg-green-500/10 text-green-700 dark:text-green-300' },
    warn: { label: `需要 >= ${minVersion}`, className: 'bg-amber-500/10 text-amber-700 dark:text-amber-300' },
    fail: { label: '未安装', className: 'bg-destructive/10 text-destructive' },
  }
  const c = config[status]
  return (
    <span className={`text-[12px] font-medium px-2.5 py-1 rounded-md ${c.className}`}>
      {c.label}
    </span>
  )
}
