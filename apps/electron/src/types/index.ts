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

export interface ElectronAPI {
  environment: {
    check: () => Promise<EnvironmentCheckResult>
  }
  settings: {
    get: () => Promise<AppSettings>
    set: (settings: Partial<AppSettings>) => Promise<AppSettings>
  }
  channel: {
    list: () => Promise<Channel[]>
    create: (input: ChannelCreateInput) => Promise<Channel>
    update: (id: string, updates: Partial<ChannelCreateInput>) => Promise<Channel | null>
    delete: (id: string) => Promise<boolean>
    test: (id: string) => Promise<ChannelTestResult>
    fetchModels: (input: FetchModelsInput) => Promise<FetchModelsResult>
  }
  chat: {
    listConversations: () => Promise<ConversationMeta[]>
    createConversation: (input?: { title?: string }) => Promise<ConversationMeta>
    getMessages: (id: string) => Promise<ChatMessage[]>
    sendMessage: (input: ChatSendInput) => Promise<void>
    stopGeneration: (id: string) => Promise<void>
    deleteConversation: (id: string) => Promise<boolean>
    updateTitle: (id: string, title: string) => Promise<boolean>
    onStreamChunk: (cb: (data: { conversationId: string; content: string }) => void) => () => void
    onStreamThinking: (cb: (data: { conversationId: string; content: string }) => void) => () => void
    onStreamComplete: (cb: (data: { conversationId: string }) => void) => () => void
    onStreamError: (cb: (data: { conversationId: string; error: string }) => void) => () => void
  }
  agent: {
    startLoop: (config: AgentLoopConfig) => Promise<void>
    stopLoop: () => Promise<void>
    pauseLoop: () => Promise<void>
    resumeLoop: () => Promise<void>
    getStatus: () => Promise<{ state: string; iteration: number; config: AgentLoopConfig | null }>
    onStreamEvent: (cb: (event: AgentStreamEvent) => void) => () => void
    onPlanUpdated: (cb: (progress: TaskProgress) => void) => () => void
    onIterationComplete: (cb: (data: { iteration: number; exitCode: number | null }) => void) => () => void
    onLoopError: (cb: (data: { error: string }) => void) => () => void
    onLoopComplete: (cb: (data: { totalIterations?: number }) => void) => () => void
  }
  stt: {
    start: () => Promise<boolean>
    sendAudio: (data: ArrayBuffer) => Promise<void>
    stop: () => Promise<void>
    onTranscript: (cb: (data: { text: string; isFinal: boolean }) => void) => () => void
    onStateChange: (cb: (data: { status: string; message: string }) => void) => () => void
  }
}

declare global {
  interface Window {
    api: ElectronAPI
  }
}
