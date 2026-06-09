/** LLM 供应商类型 */
export type ProviderType =
  | 'anthropic'
  | 'openai'
  | 'deepseek'
  | 'google'
  | 'kimi'
  | 'zhipu'
  | 'minimax'
  | 'doubao'
  | 'qwen'
  | 'custom'

/** 渠道配置 */
export interface Channel {
  id: string
  name: string
  providerType: ProviderType
  baseUrl: string
  apiKey: string
  models: string[]
  isDefault?: boolean
  createdAt: number
  updatedAt: number
}

/** 创建渠道输入 */
export interface ChannelCreateInput {
  name: string
  providerType: ProviderType
  baseUrl: string
  apiKey: string
  models: string[]
}

/** 渠道连接测试结果 */
export interface ChannelTestResult {
  success: boolean
  message: string
  latency?: number
}

/** 获取模型列表输入 */
export interface FetchModelsInput {
  providerType: ProviderType
  baseUrl: string
  apiKey: string
}

/** 获取模型列表结果 */
export interface FetchModelsResult {
  success: boolean
  models: string[]
  error?: string
}
