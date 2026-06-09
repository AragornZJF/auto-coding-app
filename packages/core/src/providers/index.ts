import type { ProviderType } from '@autocoding/shared'
import type { ProviderAdapter } from './types.ts'
import { AnthropicAdapter } from './anthropic-adapter.ts'
import { OpenAIAdapter } from './openai-adapter.ts'
import { GoogleAdapter } from './google-adapter.ts'

export type { ProviderAdapter, StreamRequestInput, ProviderRequest, StreamEvent } from './types.ts'
export { createSSEReader } from './sse-reader.ts'

/** 适配器注册表 */
const adapterRegistry = new Map<ProviderType, ProviderAdapter>([
  ['anthropic', new AnthropicAdapter('anthropic')],
  ['openai', new OpenAIAdapter('openai')],
  ['deepseek', new AnthropicAdapter('deepseek')],
  ['google', new GoogleAdapter()],
  ['kimi', new AnthropicAdapter('kimi')],
  ['zhipu', new AnthropicAdapter('zhipu')],
  ['minimax', new AnthropicAdapter('minimax')],
  ['doubao', new OpenAIAdapter('doubao')],
  ['qwen', new OpenAIAdapter('qwen')],
  ['custom', new OpenAIAdapter('custom')],
])

/** 获取指定供应商的适配器 */
export function getAdapter(providerType: ProviderType): ProviderAdapter | undefined {
  return adapterRegistry.get(providerType)
}
