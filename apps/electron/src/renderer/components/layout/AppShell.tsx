import { atom, useAtom, useSetAtom } from 'jotai'
import { useEffect, useCallback, useState } from 'react'
import { environmentCheckResultAtom, environmentLoadingAtom } from '@/atoms/environment'
import { currentConversationIdAtom } from '@/atoms/chat'
import { EnvironmentPage } from '@/components/pages/EnvironmentPage'
import { ChatPage } from '@/components/pages/ChatPage'
import { AgentPage } from '@/components/pages/AgentPage'
import { SettingsPage } from '@/components/pages/SettingsPage'
import { Sidebar } from './Sidebar'

/** 当前活跃视图 */
export const activeViewAtom = atom<'welcome' | 'chat' | 'agent'>('welcome')

export function AppShell() {
  const [view, setView] = useAtom(activeViewAtom)
  const setResult = useSetAtom(environmentCheckResultAtom)
  const setLoading = useSetAtom(environmentLoadingAtom)
  const [envChecked, setEnvChecked] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const setCurrentConvId = useSetAtom(currentConversationIdAtom)

  const handleNewConversation = useCallback(async () => {
    const conv = await window.api.chat.createConversation()
    setCurrentConvId(conv.id)
    setView('chat')
  }, [setView, setCurrentConvId])

  useEffect(() => {
    async function init() {
      setLoading(true)
      try { setResult(await window.api.environment.check()) }
      catch (err) { console.error('环境检测失败:', err) }
      finally { setLoading(false); setEnvChecked(true) }

      try {
        const settings = await window.api.settings.get()
        if (settings.themeMode === 'dark') document.documentElement.classList.add('dark')
        else if (settings.themeMode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
          document.documentElement.classList.add('dark')
      } catch { /* 忽略 */ }
    }
    init()
  }, [setResult, setLoading])

  if (!envChecked) {
    return (
      <div className="shell-bg flex h-screen w-screen items-center justify-center">
        <div className="animate-fade-in text-center">
          <div className="text-2xl font-semibold text-foreground mb-2">Auto Coding</div>
          <div className="text-muted-foreground text-[14px]">正在检测环境...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="shell-bg flex h-screen w-screen overflow-hidden">
      {/* 侧边栏区域 */}
      <div className={`p-2 pr-0 relative z-[60] transition-all duration-300 ${sidebarCollapsed ? 'w-[68px]' : 'w-[280px]'}`}>
        <Sidebar
          view={view}
          onViewChange={setView}
          onNewConversation={handleNewConversation}
          onOpenSettings={() => setSettingsOpen(true)}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        />
      </div>

      {/* 主内容区域 */}
      <div className="flex-1 min-w-0 p-2 relative z-[60]">
        <div className="bg-content-area rounded-2xl shadow-card h-full overflow-hidden flex flex-col">
          <div className="flex-1 overflow-hidden">
            {view === 'welcome' && <EnvironmentPage />}
            {view === 'chat' && <ChatPage />}
            {view === 'agent' && <AgentPage />}
          </div>
        </div>
      </div>

      {/* 设置弹窗 */}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center"
          onClick={() => setSettingsOpen(false)}
        >
          <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" />
          <div
            className="relative bg-background rounded-2xl shadow-lg border border-border/50 w-[800px] h-[600px] max-w-[90vw] max-h-[85vh] overflow-hidden animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3 border-b border-border/30">
              <span className="text-[16px] font-semibold text-foreground">设置</span>
              <button
                onClick={() => setSettingsOpen(false)}
                className="size-7 rounded-lg text-foreground/30 hover:text-foreground hover:bg-muted flex items-center justify-center transition-colors"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>
            <div className="h-[calc(100%-53px)] overflow-hidden">
              <SettingsPage />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
