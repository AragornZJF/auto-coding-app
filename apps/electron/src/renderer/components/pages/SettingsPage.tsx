import { useAtom, useAtomValue, useSetAtom } from 'jotai'
import { useEffect, useState, useCallback } from 'react'
import type { Channel, ProviderType, ChannelCreateInput } from '@autocoding/shared'
import { DEFAULT_BASE_URLS } from '@autocoding/shared'
import { environmentCheckResultAtom, environmentLoadingAtom } from '@/atoms/environment'

type SettingsTab = 'channels' | 'appearance' | 'stt' | 'environment' | 'about'

const TAB_ITEMS: Array<{ id: SettingsTab; label: string; icon: ReactNode }> = [
  { id: 'channels', label: 'AI 渠道', icon: <ChannelsIcon /> },
  { id: 'appearance', label: '外观', icon: <AppearanceIcon /> },
  { id: 'stt', label: '语音输入', icon: <MicIcon /> },
  { id: 'environment', label: '环境检测', icon: <EnvIcon /> },
  { id: 'about', label: '关于', icon: <AboutIcon /> },
]

const PROVIDER_OPTIONS: Array<{ value: ProviderType; label: string }> = [
  { value: 'anthropic', label: 'Anthropic' },
  { value: 'openai', label: 'OpenAI' },
  { value: 'deepseek', label: 'DeepSeek' },
  { value: 'google', label: 'Google' },
  { value: 'kimi', label: 'Kimi' },
  { value: 'zhipu', label: '智谱 AI' },
  { value: 'minimax', label: 'MiniMax' },
  { value: 'doubao', label: '豆包' },
  { value: 'qwen', label: '通义千问' },
  { value: 'custom', label: '自定义' },
]

export function SettingsPage() {
  const [tab, setTab] = useState<SettingsTab>('channels')

  return (
    <div className="flex h-full">
      {/* 设置侧栏 */}
      <div className="w-[180px] border-r border-border/50 flex flex-col bg-background/30 py-3 px-2">
        <div className="px-2.5 pb-2 mb-1">
          <div className="text-[14px] font-semibold text-foreground">设置</div>
        </div>
        <div className="space-y-0.5">
          {TAB_ITEMS.map(item => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`w-full flex items-center gap-2 px-2.5 py-[7px] rounded-lg text-[14px] transition-colors duration-100 ${
                tab === item.id
                  ? 'bg-primary/10 text-foreground shadow-minimal'
                  : 'text-foreground/50 hover:bg-primary/5 hover:text-foreground'
              }`}
            >
              <span className="text-[15px] shrink-0">{item.icon}</span>
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 设置内容 */}
      <div className="flex-1 overflow-auto">
        <div className="max-w-2xl mx-auto px-6 py-5">
          {tab === 'channels' && <ChannelSettings />}
          {tab === 'appearance' && <AppearanceSettings />}
          {tab === 'stt' && <STTSettings />}
          {tab === 'environment' && <EnvironmentSettings />}
          {tab === 'about' && <AboutSettings />}
        </div>
      </div>
    </div>
  )
}

// ===== 渠道设置 =====
function ChannelSettings() {
  const [channels, setChannels] = useState<Channel[]>([])
  const [editing, setEditing] = useState<ChannelCreateInput | null>(null)
  const [editId, setEditId] = useState<string | null>(null)
  const [testing, setTesting] = useState<string | null>(null)
  const [testResult, setTestResult] = useState<{ id: string; success: boolean; message: string } | null>(null)
  const [showModelDialog, setShowModelDialog] = useState(false)
  const [modelInput, setModelInput] = useState('')

  const reload = useCallback(async () => {
    setChannels(await window.api.channel.list())
  }, [])

  useEffect(() => { reload() }, [reload])

  const startCreate = () => {
    setEditing({ name: '', providerType: 'anthropic', baseUrl: DEFAULT_BASE_URLS.anthropic, apiKey: '', models: [] })
    setEditId(null)
  }

  const startEdit = (ch: Channel) => {
    setEditing({
      name: ch.name,
      providerType: ch.providerType,
      baseUrl: ch.baseUrl,
      apiKey: '',
      models: ch.models,
    })
    setEditId(ch.id)
  }

  const handleSave = async () => {
    if (!editing || !editing.name || !editing.apiKey) return
    if (editId) {
      await window.api.channel.update(editId, editing)
    } else {
      await window.api.channel.create(editing)
    }
    setEditing(null)
    setEditId(null)
    await reload()
  }

  const handleDelete = async (id: string) => {
    await window.api.channel.delete(id)
    await reload()
  }

  const handleTest = async (id: string) => {
    setTesting(id)
    setTestResult(null)
    const result = await window.api.channel.test(id)
    setTestResult({ id, success: result.success, message: `${result.message}${result.latency ? ` (${result.latency}ms)` : ''}` })
    setTesting(null)
  }

  const updateProviderType = (pt: ProviderType) => {
    if (!editing) return
    setEditing({ ...editing, providerType: pt, baseUrl: DEFAULT_BASE_URLS[pt] || '' })
  }

  const addModel = () => {
    if (!editing || !modelInput.trim()) return
    setEditing({ ...editing, models: [...editing.models, modelInput.trim()] })
    setModelInput('')
  }

  const removeModel = (idx: number) => {
    if (!editing) return
    setEditing({ ...editing, models: editing.models.filter((_, i) => i !== idx) })
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="text-[16px] font-semibold text-foreground">AI 渠道</h3>
          <p className="text-[13px] text-foreground/40 mt-0.5">管理 AI 供应商的 API 连接配置</p>
        </div>
        <button
          onClick={startCreate}
          className="flex items-center gap-1.5 px-3.5 py-[7px] rounded-lg bg-primary text-primary-foreground text-[14px] font-medium hover:opacity-90 transition-opacity"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          添加渠道
        </button>
      </div>

      {/* 编辑表单 */}
      {editing && (
        <div className="mb-5 p-4 rounded-xl bg-background/60 border border-border/40 space-y-3">
          <h4 className="text-[14px] font-medium text-foreground">{editId ? '编辑渠道' : '新渠道'}</h4>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[12px] text-foreground/40 block mb-1">名称</label>
              <input
                value={editing.name}
                onChange={e => setEditing({ ...editing, name: e.target.value })}
                placeholder="我的渠道"
                className="w-full rounded-lg border border-border/60 bg-background px-3 py-[7px] text-[14px] focus:outline-none focus:border-primary/40 transition-colors"
              />
            </div>
            <div>
              <label className="text-[12px] text-foreground/40 block mb-1">供应商</label>
              <select
                value={editing.providerType}
                onChange={e => updateProviderType(e.target.value as ProviderType)}
                className="w-full rounded-lg border border-border/60 bg-background px-3 py-[7px] text-[14px] focus:outline-none focus:border-primary/40 transition-colors appearance-none"
              >
                {PROVIDER_OPTIONS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="text-[12px] text-foreground/40 block mb-1">Base URL</label>
              <input
                value={editing.baseUrl}
                onChange={e => setEditing({ ...editing, baseUrl: e.target.value })}
                className="w-full rounded-lg border border-border/60 bg-background px-3 py-[7px] text-[14px] font-mono focus:outline-none focus:border-primary/40 transition-colors"
              />
            </div>
            <div className="col-span-2">
              <label className="text-[12px] text-foreground/40 block mb-1">API Key</label>
              <input
                type="password"
                value={editing.apiKey}
                onChange={e => setEditing({ ...editing, apiKey: e.target.value })}
                placeholder={editId ? '留空则不修改' : ''}
                className="w-full rounded-lg border border-border/60 bg-background px-3 py-[7px] text-[14px] font-mono focus:outline-none focus:border-primary/40 transition-colors"
              />
            </div>
            <div className="col-span-2">
              <label className="text-[12px] text-foreground/40 block mb-1">模型</label>
              <div className="flex gap-1.5 flex-wrap mb-2">
                {editing.models.map((m, i) => (
                  <span key={i} className="inline-flex items-center gap-1 text-[12px] px-2 py-0.5 rounded-md bg-primary/10 text-primary">
                    {m}
                    <button onClick={() => removeModel(i)} className="hover:text-destructive transition-colors">
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-1.5">
                <input
                  value={modelInput}
                  onChange={e => setModelInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addModel() } }}
                  placeholder="输入模型名称"
                  className="flex-1 rounded-lg border border-border/60 bg-background px-3 py-[7px] text-[12px] font-mono focus:outline-none focus:border-primary/40 transition-colors"
                />
                <button
                  onClick={addModel}
                  disabled={!modelInput.trim()}
                  className="px-3 py-[7px] rounded-lg border border-border/60 text-[14px] text-foreground/60 hover:text-foreground hover:border-border transition-colors disabled:opacity-30"
                >
                  添加
                </button>
              </div>
            </div>
          </div>
          <div className="flex gap-2 justify-end pt-1">
            <button
              onClick={() => { setEditing(null); setEditId(null) }}
              className="px-3 py-[7px] rounded-lg text-[14px] text-foreground/50 hover:text-foreground transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-[7px] rounded-lg bg-primary text-primary-foreground text-[14px] font-medium hover:opacity-90 transition-opacity"
            >
              保存
            </button>
          </div>
        </div>
      )}

      {/* 渠道列表 */}
      <div className="space-y-2">
        {channels.length === 0 && (
          <div className="text-center py-12 text-[13px] text-foreground/25">
            暂无渠道，点击上方按钮添加
          </div>
        )}
        {channels.map(ch => (
          <div key={ch.id} className="group px-4 py-3 rounded-xl bg-background/60 border border-border/40 hover:border-border/70 transition-colors duration-150">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[14px] font-medium text-foreground">{ch.name}</div>
                <div className="text-[12px] text-foreground/35 mt-0.5 font-mono">{ch.baseUrl}</div>
              </div>
              <div className="flex items-center gap-1.5">
                {testResult?.id === ch.id && (
                  <span className={`text-[12px] px-2 py-0.5 rounded-md ${
                    testResult.success
                      ? 'bg-green-500/10 text-green-700 dark:text-green-300'
                      : 'bg-destructive/10 text-destructive'
                  }`}>
                    {testResult.message}
                  </span>
                )}
                <button
                  onClick={() => handleTest(ch.id)}
                  disabled={testing === ch.id}
                  className="px-2.5 py-1 rounded-md text-[13px] text-foreground/40 hover:text-foreground hover:bg-muted/50 transition-colors disabled:opacity-30"
                >
                  {testing === ch.id ? '...' : '测试'}
                </button>
                <button
                  onClick={() => startEdit(ch)}
                  className="px-2.5 py-1 rounded-md text-[13px] text-foreground/40 hover:text-foreground hover:bg-muted/50 transition-colors"
                >
                  编辑
                </button>
                <button
                  onClick={() => handleDelete(ch.id)}
                  className="px-2.5 py-1 rounded-md text-[13px] text-foreground/40 hover:text-destructive hover:bg-destructive/5 transition-colors"
                >
                  删除
                </button>
              </div>
            </div>
            {ch.models.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {ch.models.map(m => (
                  <span key={m} className="text-[13px] px-1.5 py-0.5 rounded-md bg-primary/8 text-primary/70">{m}</span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

// ===== 外观设置 =====
function AppearanceSettings() {
  const [settings, setSettings] = useState<{ themeMode: string }>({ themeMode: 'system' })

  useEffect(() => {
    window.api.settings.get().then(s => setSettings(s))
  }, [])

  const setTheme = async (mode: string) => {
    const updated = await window.api.settings.set({ themeMode: mode as 'light' | 'dark' | 'system' })
    setSettings(updated)
    document.documentElement.classList.remove('light', 'dark')
    if (mode === 'dark') document.documentElement.classList.add('dark')
    else if (mode === 'light') document.documentElement.classList.remove('dark')
    else {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      if (prefersDark) document.documentElement.classList.add('dark')
    }
  }

  return (
    <div>
      <h3 className="text-[12px] font-semibold text-foreground mb-0.5">外观</h3>
      <p className="text-[12px] text-foreground/40 mb-5">自定义应用外观</p>

      <div>
        <label className="text-[12px] font-medium text-foreground block mb-2.5">主题</label>
        <div className="flex gap-2">
          {([
            { value: 'light', label: '浅色' },
            { value: 'dark', label: '深色' },
            { value: 'system', label: '跟随系统' },
          ] as const).map(opt => (
            <button
              key={opt.value}
              onClick={() => setTheme(opt.value)}
              className={`px-4 py-2 rounded-lg text-[14px] border transition-all duration-150 ${
                settings.themeMode === opt.value
                  ? 'border-primary/40 bg-primary/10 text-primary font-medium shadow-minimal'
                  : 'border-border/60 text-foreground/50 hover:border-border hover:text-foreground'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// ===== 语音输入设置 =====
function STTSettings() {
  const [settings, setSettings] = useState({ sttProvider: '', sttApiKey: '', sttApiUrl: '' })

  useEffect(() => {
    window.api.settings.get().then(s => setSettings({
      sttProvider: s.sttProvider ?? '',
      sttApiKey: s.sttApiKey ?? '',
      sttApiUrl: s.sttApiUrl ?? '',
    }))
  }, [])

  const save = async (updates: Record<string, string>) => {
    const updated = await window.api.settings.set(updates)
    setSettings({
      sttProvider: updated.sttProvider ?? '',
      sttApiKey: updated.sttApiKey ?? '',
      sttApiUrl: updated.sttApiUrl ?? '',
    })
  }

  return (
    <div>
      <h3 className="text-[12px] font-semibold text-foreground mb-0.5">语音输入</h3>
      <p className="text-[12px] text-foreground/40 mb-5">配置语音转文字服务</p>

      <div className="space-y-4">
        <div>
          <label className="text-[12px] font-medium text-foreground block mb-1.5">STT 供应商</label>
          <select
            value={settings.sttProvider}
            onChange={e => save({ sttProvider: e.target.value })}
            className="w-full rounded-lg border border-border/60 bg-background px-3 py-[7px] text-[14px] focus:outline-none focus:border-primary/40 transition-colors appearance-none"
          >
            <option value="">未配置</option>
            <option value="doubao">豆包 ASR</option>
            <option value="whisper">Whisper API</option>
          </select>
        </div>
        <div>
          <label className="text-[12px] font-medium text-foreground block mb-1.5">API URL</label>
          <input
            value={settings.sttApiUrl}
            onChange={e => save({ sttApiUrl: e.target.value })}
            placeholder="wss://..."
            className="w-full rounded-lg border border-border/60 bg-background px-3 py-[7px] text-[14px] font-mono focus:outline-none focus:border-primary/40 transition-colors"
          />
        </div>
        <div>
          <label className="text-[12px] font-medium text-foreground block mb-1.5">API Key</label>
          <input
            type="password"
            value={settings.sttApiKey}
            onChange={e => save({ sttApiKey: e.target.value })}
            className="w-full rounded-lg border border-border/60 bg-background px-3 py-[7px] text-[14px] font-mono focus:outline-none focus:border-primary/40 transition-colors"
          />
        </div>
      </div>
    </div>
  )
}

// ===== 环境检测设置 =====
function EnvironmentSettings() {
  const result = useAtomValue(environmentCheckResultAtom)
  const loading = useAtomValue(environmentLoadingAtom)
  const setResult = useSetAtom(environmentCheckResultAtom)
  const setLoading = useSetAtom(environmentLoadingAtom)
  const [rechecking, setRechecking] = useState(false)

  const recheck = async () => {
    setRechecking(true)
    setLoading(true)
    try { setResult(await window.api.environment.check()) }
    catch (err) { console.error('环境检测失败:', err) }
    finally { setLoading(false); setRechecking(false) }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="text-[16px] font-semibold text-foreground">环境检测</h3>
          <p className="text-[13px] text-foreground/40 mt-0.5">检测本地开发环境是否满足运行要求</p>
        </div>
        <button
          onClick={recheck}
          disabled={rechecking || loading}
          className="flex items-center gap-1.5 px-3.5 py-[7px] rounded-lg bg-primary text-primary-foreground text-[14px] font-medium hover:opacity-90 transition-opacity disabled:opacity-30"
        >
          {rechecking || loading ? '检测中...' : '重新检测'}
        </button>
      </div>

      {loading && (
        <div className="text-center py-8 text-[12px] text-foreground/30">正在检测环境...</div>
      )}

      {result && !loading && (
        <>
          {/* 状态总览 */}
          {(() => {
            const tools = [result.node, result.git, result.wsl]
            const allPassed = tools.every(t => t.meetsRequirement)
            return (
              <div className={`mb-4 px-4 py-3 rounded-xl border ${
                allPassed ? 'border-green-500/20 bg-green-500/5' : 'border-amber-500/20 bg-amber-500/5'
              }`}>
                <div className="flex items-center gap-2.5">
                  <span className={`text-[12px] font-medium ${
                    allPassed ? 'text-green-700 dark:text-green-300' : 'text-amber-700 dark:text-amber-300'
                  }`}>
                    {allPassed ? '所有必需工具已就绪' : '部分工具未满足要求'}
                  </span>
                </div>
              </div>
            )
          })()}

          {/* 工具列表 */}
          <div className="space-y-2">
            {[result.node, result.git, result.wsl].map(tool => {
              const status = tool.installed ? (tool.meetsRequirement ? 'ok' : 'warn') : 'fail'
              const statusLabel = { ok: '已就绪', warn: `需要 >= ${tool.minVersion}`, fail: '未安装' }[status]
              const statusClass = {
                ok: 'bg-green-500/10 text-green-700 dark:text-green-300',
                warn: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
                fail: 'bg-destructive/10 text-destructive',
              }[status]
              const iconColor = {
                ok: 'bg-green-500/10 text-green-600 dark:text-green-400',
                warn: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
                fail: 'bg-destructive/10 text-destructive',
              }[status]

              return (
                <div key={tool.name} className="px-4 py-3 rounded-xl bg-background/60 border border-border/40">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[14px] font-medium text-foreground">{tool.name}</div>
                      <div className="text-[12px] text-foreground/40">
                        {tool.installed && tool.version ? `v${tool.version}` : (tool.error || '未检测到')}
                      </div>
                    </div>
                    <span className={`text-[13px] font-medium px-2.5 py-1 rounded-md ${statusClass}`}>{statusLabel}</span>
                  </div>
                  {tool.path && (
                    <div className="mt-2 text-[13px] text-foreground/25 font-mono bg-muted/30 px-2.5 py-1 rounded-md">
                      {tool.path}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          <div className="mt-4 px-4 py-3 rounded-xl bg-muted/30">
            <p className="text-[12px] text-foreground/30 leading-relaxed">
              Agent 模式需要 Node.js 和 Git 环境。WSL 在 Windows 上为可选工具，通常 Git Bash 即可满足需求。
            </p>
          </div>
        </>
      )}
    </div>
  )
}

// ===== 关于 =====
function AboutSettings() {
  return (
    <div>
      <h3 className="text-[12px] font-semibold text-foreground mb-0.5">关于</h3>
      <p className="text-[12px] text-foreground/40 mb-5">应用信息</p>

      <div className="space-y-0 rounded-xl bg-background/60 border border-border/40 overflow-hidden">
        {[
          { label: '应用名称', value: 'Auto Coding App' },
          { label: '版本', value: '0.1.0' },
          { label: '引擎', value: 'Ralph Wiggum Loop' },
          { label: '技术栈', value: 'Electron + Bun + React' },
        ].map((item, i) => (
          <div key={i} className={`flex justify-between items-center px-4 py-2.5 text-[14px] ${i > 0 ? 'border-t border-border/30' : ''}`}>
            <span className="text-foreground/40">{item.label}</span>
            <span className="text-foreground font-medium">{item.value}</span>
          </div>
        ))}
      </div>

      <div className="mt-4 px-4 py-3 rounded-xl bg-muted/30">
        <p className="text-[12px] text-foreground/30 leading-relaxed">
          基于 Ralph Wiggum 自动化编程方法。核心思想：简单的 bash 循环不断重启 AI 代理，通过磁盘上的 Markdown 文件在迭代间传递状态，让 AI 在有限上下文内高效地逐个任务完成项目构建。
        </p>
      </div>
    </div>
  )
}

// 简单图标
import type { ReactNode } from 'react'
function ChannelsIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2 20h.01"/><path d="M7 20v-4"/><path d="M12 20v-8"/><path d="M17 20V8"/><path d="M22 4v16"/></svg> }
function AppearanceIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg> }
function MicIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z"/><path d="M19 10v2a7 7 0 01-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg> }
function AboutIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg> }
function EnvIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/></svg> }
