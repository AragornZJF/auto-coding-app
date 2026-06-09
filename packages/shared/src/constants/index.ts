// IPC 通道常量
export const ENVIRONMENT_IPC_CHANNELS = {
  CHECK: 'environment:check',
} as const

export const CHANNEL_IPC_CHANNELS = {
  LIST: 'channel:list',
  CREATE: 'channel:create',
  UPDATE: 'channel:update',
  DELETE: 'channel:delete',
  TEST: 'channel:test',
  FETCH_MODELS: 'channel:fetch-models',
} as const

export const CHAT_IPC_CHANNELS = {
  LIST_CONVERSATIONS: 'chat:list-conversations',
  CREATE_CONVERSATION: 'chat:create-conversation',
  GET_MESSAGES: 'chat:get-messages',
  SEND_MESSAGE: 'chat:send-message',
  STOP_GENERATION: 'chat:stop-generation',
  DELETE_CONVERSATION: 'chat:delete-conversation',
  UPDATE_TITLE: 'chat:update-title',
  STREAM_CHUNK: 'chat:stream:chunk',
  STREAM_THINKING: 'chat:stream:thinking',
  STREAM_COMPLETE: 'chat:stream:complete',
  STREAM_ERROR: 'chat:stream:error',
} as const

export const AGENT_IPC_CHANNELS = {
  START_LOOP: 'agent:start-loop',
  STOP_LOOP: 'agent:stop-loop',
  PAUSE_LOOP: 'agent:pause-loop',
  RESUME_LOOP: 'agent:resume-loop',
  INTERVENE: 'agent:intervene',
  GET_STATUS: 'agent:get-status',
  LIST_SESSIONS: 'agent:list-sessions',
  STREAM_EVENT: 'agent:stream:event',
  PLAN_UPDATED: 'agent:plan-updated',
  ITERATION_COMPLETE: 'agent:iteration-complete',
  LOOP_ERROR: 'agent:loop:error',
  LOOP_COMPLETE: 'agent:loop:complete',
} as const

export const SETTINGS_IPC_CHANNELS = {
  GET: 'settings:get',
  SET: 'settings:set',
} as const

// 默认配置
export const DEFAULT_BASE_URLS: Record<string, string> = {
  anthropic: 'https://api.anthropic.com',
  openai: 'https://api.openai.com',
  deepseek: 'https://api.deepseek.com',
  google: 'https://generativelanguage.googleapis.com',
  kimi: 'https://api.moonshot.cn',
  zhipu: 'https://open.bigmodel.cn/api/paas',
  minimax: 'https://api.minimax.chat',
  doubao: 'https://ark.cn-beijing.volces.com',
  qwen: 'https://dashscope.aliyuncs.com',
}

export const MIN_NODE_VERSION = '18.0.0'
export const MIN_GIT_VERSION = '2.0.0'
