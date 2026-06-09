import { useState, useRef, useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

interface SidebarProps {
  view: string
  onViewChange: (view: 'welcome' | 'chat' | 'agent') => void
  onNewConversation: () => void
  onOpenSettings: () => void
  collapsed: boolean
  onToggleCollapse: () => void
}

const NAV_ITEMS: Array<{ id: 'welcome' | 'chat' | 'agent'; icon: ReactNode; label: string }> = [
  { id: 'welcome', icon: <HomeIcon />, label: '首页' },
  { id: 'chat', icon: <ChatIcon />, label: '新建对话' },
  { id: 'agent', icon: <AgentIcon />, label: 'Agent' },
]

export function Sidebar({ view, onViewChange, onNewConversation, onOpenSettings, collapsed, onToggleCollapse }: SidebarProps) {
  const [popoverPos, setPopoverPos] = useState<{ top: number; label: string } | null>(null)
  const hideTimer = useRef<ReturnType<typeof setTimeout>>(null)

  const showPopover = (label: string, el: HTMLElement | null) => {
    if (!collapsed || !el) return
    if (hideTimer.current) clearTimeout(hideTimer.current)
    const rect = el.getBoundingClientRect()
    setPopoverPos({ top: rect.top + rect.height / 2, label })
  }

  const scheduleHide = () => {
    hideTimer.current = setTimeout(() => setPopoverPos(null), 80)
  }

  useEffect(() => {
    return () => { if (hideTimer.current) clearTimeout(hideTimer.current) }
  }, [])

  return (
    <div className={`relative h-full flex flex-col bg-background rounded-2xl shadow-card transition-[width] duration-300 ${collapsed ? 'items-center px-2' : 'px-3'}`}>
      {/* 头部 Logo */}
      <div className={`flex items-center ${collapsed ? 'justify-center py-4' : 'gap-2.5 px-1 pt-4 pb-3'}`}>
        <div className="size-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground text-sm font-bold shrink-0">
          A
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <div className="text-[14px] font-semibold text-foreground leading-tight">Auto Coding</div>
            <div className="text-[12px] text-foreground/40 leading-tight">Ralph Wiggum</div>
          </div>
        )}
      </div>

      {/* 分割线 */}
      {!collapsed && <div className="mx-3 mb-2 border-t border-border/30" />}

      {/* 导航列表 */}
      <nav className="flex-1 py-1 space-y-0.5">
        {NAV_ITEMS.map(item => (
          <button
            key={item.id}
            onClick={() => item.id === 'chat' ? onNewConversation() : onViewChange(item.id)}
            onMouseEnter={(e) => showPopover(item.label, e.currentTarget)}
            onMouseLeave={scheduleHide}
            className={`flex items-center transition-colors duration-100 ${
              collapsed
                ? 'justify-center size-10 rounded-[12px]'
                : 'w-full gap-2.5 px-3 py-[7px] rounded-md'
            } ${
              view === item.id
                ? 'bg-primary/10 text-foreground shadow-minimal'
                : 'text-foreground/60 hover:bg-primary/5 hover:text-foreground'
            }`}
          >
            <span className="text-[16px] shrink-0">{item.icon}</span>
            {!collapsed && <span className="text-[14px] leading-5 truncate">{item.label}</span>}
          </button>
        ))}
      </nav>

      {/* 底部设置 + 折叠按钮 */}
      <div className={`py-3 ${collapsed ? 'flex flex-col items-center gap-1' : 'px-1 space-y-0.5'}`}>
        {/* 设置按钮 */}
        <button
          onClick={onOpenSettings}
          onMouseEnter={(e) => showPopover('设置', e.currentTarget)}
          onMouseLeave={scheduleHide}
          className={`flex items-center justify-center text-foreground/40 hover:text-foreground/70 transition-colors duration-100 ${
            collapsed ? 'size-9 rounded-lg' : 'w-full py-1.5 rounded-md hover:bg-muted gap-2.5'
          }`}
        >
          <span className="text-[16px] shrink-0"><SettingsIcon /></span>
          {!collapsed && <span className="text-[14px] leading-5 truncate">设置</span>}
        </button>
        {/* 折叠按钮 */}
        <button
          onClick={onToggleCollapse}
          onMouseEnter={(e) => showPopover(collapsed ? '展开' : '折叠', e.currentTarget)}
          onMouseLeave={scheduleHide}
          className={`flex items-center justify-center text-foreground/40 hover:text-foreground/70 transition-colors duration-100 ${
            collapsed ? 'size-9 rounded-lg' : 'w-full py-1.5 rounded-md hover:bg-muted'
          }`}
        >
          {collapsed
            ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
          }
        </button>
      </div>

      {/* Portal 渲染 Popover 到 body */}
      {popoverPos && createPortal(
        <div className="fixed z-[9999] pointer-events-none" style={{ top: popoverPos.top, left: '76px', transform: 'translateY(-50%)' }}>
          {/* 左侧箭头 */}
          <div
            className="absolute left-0 top-1/2 -translate-x-full -translate-y-1/2 w-0 h-0 border-[6px] border-transparent"
            style={{ borderRightColor: 'hsl(var(--foreground))' }}
          />
          <div className="bg-foreground text-background text-[13px] font-medium px-3 py-1.5 rounded-lg shadow-lg whitespace-nowrap">
            {popoverPos.label}
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}

// 简单 SVG 图标
function HomeIcon() { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg> }
function ChatIcon() { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg> }
function AgentIcon() { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><path d="M8 16h0"/><path d="M16 16h0"/></svg> }
function SettingsIcon() { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg> }