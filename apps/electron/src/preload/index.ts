import { contextBridge, ipcRenderer } from 'electron'
import {
  ENVIRONMENT_IPC_CHANNELS,
  SETTINGS_IPC_CHANNELS,
  CHANNEL_IPC_CHANNELS,
  CHAT_IPC_CHANNELS,
  AGENT_IPC_CHANNELS,
} from '@autocoding/shared'
import type {
  EnvironmentCheckResult,
  AppSettings,
  Channel,
  ChannelCreateInput,
  ChannelTestResult,
  FetchModelsInput,
  FetchModelsResult,
  ConversationMeta,
  ChatMessage,
  ChatSendInput,
  AgentLoopConfig,
  AgentStreamEvent,
  TaskProgress,
} from '@autocoding/shared'

const api = {
  // 环境检测
  environment: {
    check: (): Promise<EnvironmentCheckResult> =>
      ipcRenderer.invoke(ENVIRONMENT_IPC_CHANNELS.CHECK),
  },

  // 设置
  settings: {
    get: (): Promise<AppSettings> =>
      ipcRenderer.invoke(SETTINGS_IPC_CHANNELS.GET),
    set: (settings: Partial<AppSettings>): Promise<AppSettings> =>
      ipcRenderer.invoke(SETTINGS_IPC_CHANNELS.SET, settings),
  },

  // 渠道管理
  channel: {
    list: (): Promise<Channel[]> =>
      ipcRenderer.invoke(CHANNEL_IPC_CHANNELS.LIST),
    create: (input: ChannelCreateInput): Promise<Channel> =>
      ipcRenderer.invoke(CHANNEL_IPC_CHANNELS.CREATE, input),
    update: (id: string, updates: Partial<ChannelCreateInput>): Promise<Channel | null> =>
      ipcRenderer.invoke(CHANNEL_IPC_CHANNELS.UPDATE, id, updates),
    delete: (id: string): Promise<boolean> =>
      ipcRenderer.invoke(CHANNEL_IPC_CHANNELS.DELETE, id),
    test: (id: string): Promise<ChannelTestResult> =>
      ipcRenderer.invoke(CHANNEL_IPC_CHANNELS.TEST, id),
    fetchModels: (input: FetchModelsInput): Promise<FetchModelsResult> =>
      ipcRenderer.invoke(CHANNEL_IPC_CHANNELS.FETCH_MODELS, input),
  },

  // Chat
  chat: {
    listConversations: (): Promise<ConversationMeta[]> =>
      ipcRenderer.invoke(CHAT_IPC_CHANNELS.LIST_CONVERSATIONS),
    createConversation: (input?: { title?: string }): Promise<ConversationMeta> =>
      ipcRenderer.invoke(CHAT_IPC_CHANNELS.CREATE_CONVERSATION, input),
    getMessages: (id: string): Promise<ChatMessage[]> =>
      ipcRenderer.invoke(CHAT_IPC_CHANNELS.GET_MESSAGES, id),
    sendMessage: (input: ChatSendInput): Promise<void> =>
      ipcRenderer.invoke(CHAT_IPC_CHANNELS.SEND_MESSAGE, input),
    stopGeneration: (id: string): Promise<void> =>
      ipcRenderer.invoke(CHAT_IPC_CHANNELS.STOP_GENERATION, id),
    deleteConversation: (id: string): Promise<boolean> =>
      ipcRenderer.invoke(CHAT_IPC_CHANNELS.DELETE_CONVERSATION, id),
    updateTitle: (id: string, title: string): Promise<boolean> =>
      ipcRenderer.invoke(CHAT_IPC_CHANNELS.UPDATE_TITLE, id, title),
    // 流式事件监听
    onStreamChunk: (cb: (data: { conversationId: string; content: string }) => void) => {
      const handler = (_e: Electron.IpcRendererEvent, data: unknown) => cb(data as { conversationId: string; content: string })
      ipcRenderer.on(CHAT_IPC_CHANNELS.STREAM_CHUNK, handler)
      return () => ipcRenderer.removeListener(CHAT_IPC_CHANNELS.STREAM_CHUNK, handler)
    },
    onStreamThinking: (cb: (data: { conversationId: string; content: string }) => void) => {
      const handler = (_e: Electron.IpcRendererEvent, data: unknown) => cb(data as { conversationId: string; content: string })
      ipcRenderer.on(CHAT_IPC_CHANNELS.STREAM_THINKING, handler)
      return () => ipcRenderer.removeListener(CHAT_IPC_CHANNELS.STREAM_THINKING, handler)
    },
    onStreamComplete: (cb: (data: { conversationId: string }) => void) => {
      const handler = (_e: Electron.IpcRendererEvent, data: unknown) => cb(data as { conversationId: string })
      ipcRenderer.on(CHAT_IPC_CHANNELS.STREAM_COMPLETE, handler)
      return () => ipcRenderer.removeListener(CHAT_IPC_CHANNELS.STREAM_COMPLETE, handler)
    },
    onStreamError: (cb: (data: { conversationId: string; error: string }) => void) => {
      const handler = (_e: Electron.IpcRendererEvent, data: unknown) => cb(data as { conversationId: string; error: string })
      ipcRenderer.on(CHAT_IPC_CHANNELS.STREAM_ERROR, handler)
      return () => ipcRenderer.removeListener(CHAT_IPC_CHANNELS.STREAM_ERROR, handler)
    },
  },

  // Agent (Ralph Wiggum)
  agent: {
    startLoop: (config: AgentLoopConfig): Promise<void> =>
      ipcRenderer.invoke(AGENT_IPC_CHANNELS.START_LOOP, config),
    stopLoop: (): Promise<void> =>
      ipcRenderer.invoke(AGENT_IPC_CHANNELS.STOP_LOOP),
    pauseLoop: (): Promise<void> =>
      ipcRenderer.invoke(AGENT_IPC_CHANNELS.PAUSE_LOOP),
    resumeLoop: (): Promise<void> =>
      ipcRenderer.invoke(AGENT_IPC_CHANNELS.RESUME_LOOP),
    getStatus: (): Promise<{ state: string; iteration: number; config: AgentLoopConfig | null }> =>
      ipcRenderer.invoke(AGENT_IPC_CHANNELS.GET_STATUS),
    // 事件监听
    onStreamEvent: (cb: (event: AgentStreamEvent) => void) => {
      const handler = (_e: Electron.IpcRendererEvent, data: unknown) => cb(data as AgentStreamEvent)
      ipcRenderer.on(AGENT_IPC_CHANNELS.STREAM_EVENT, handler)
      return () => ipcRenderer.removeListener(AGENT_IPC_CHANNELS.STREAM_EVENT, handler)
    },
    onPlanUpdated: (cb: (progress: TaskProgress) => void) => {
      const handler = (_e: Electron.IpcRendererEvent, data: unknown) => cb(data as TaskProgress)
      ipcRenderer.on(AGENT_IPC_CHANNELS.PLAN_UPDATED, handler)
      return () => ipcRenderer.removeListener(AGENT_IPC_CHANNELS.PLAN_UPDATED, handler)
    },
    onIterationComplete: (cb: (data: { iteration: number; exitCode: number | null }) => void) => {
      const handler = (_e: Electron.IpcRendererEvent, data: unknown) => cb(data as { iteration: number; exitCode: number | null })
      ipcRenderer.on(AGENT_IPC_CHANNELS.ITERATION_COMPLETE, handler)
      return () => ipcRenderer.removeListener(AGENT_IPC_CHANNELS.ITERATION_COMPLETE, handler)
    },
    onLoopError: (cb: (data: { error: string }) => void) => {
      const handler = (_e: Electron.IpcRendererEvent, data: unknown) => cb(data as { error: string })
      ipcRenderer.on(AGENT_IPC_CHANNELS.LOOP_ERROR, handler)
      return () => ipcRenderer.removeListener(AGENT_IPC_CHANNELS.LOOP_ERROR, handler)
    },
    onLoopComplete: (cb: (data: { totalIterations?: number }) => void) => {
      const handler = (_e: Electron.IpcRendererEvent, data: unknown) => cb(data as { totalIterations?: number })
      ipcRenderer.on(AGENT_IPC_CHANNELS.LOOP_COMPLETE, handler)
      return () => ipcRenderer.removeListener(AGENT_IPC_CHANNELS.LOOP_COMPLETE, handler)
    },
  },

  // STT 语音输入
  stt: {
    start: (): Promise<boolean> =>
      ipcRenderer.invoke('stt:start'),
    sendAudio: (data: ArrayBuffer): Promise<void> =>
      ipcRenderer.invoke('stt:send-audio', data),
    stop: (): Promise<void> =>
      ipcRenderer.invoke('stt:stop'),
    onTranscript: (cb: (data: { text: string; isFinal: boolean }) => void) => {
      const handler = (_e: Electron.IpcRendererEvent, data: unknown) => cb(data as { text: string; isFinal: boolean })
      ipcRenderer.on('stt:transcript', handler)
      return () => ipcRenderer.removeListener('stt:transcript', handler)
    },
    onStateChange: (cb: (data: { status: string; message: string }) => void) => {
      const handler = (_e: Electron.IpcRendererEvent, data: unknown) => cb(data as { status: string; message: string })
      ipcRenderer.on('stt:state-change', handler)
      return () => ipcRenderer.removeListener('stt:state-change', handler)
    },
  },
}

contextBridge.exposeInMainWorld('api', api)
