import { safeStorage } from 'electron'
import type { Channel, ChannelCreateInput, ChannelTestResult, FetchModelsInput, FetchModelsResult, ProviderType } from '@autocoding/shared'
import { readJsonFile, writeJsonFile } from './storage-service.ts'
import { getConfigPaths } from './config-paths.ts'
import { getAdapter } from '@autocoding/core'

interface ChannelsData {
  version: number
  channels: Channel[]
}

const ENCRYPTION_PREFIX = 'enc:'

/** 获取所有渠道 */
export function listChannels(): Channel[] {
  const paths = getConfigPaths()
  const data = readJsonFile<ChannelsData>(paths.channels, { version: 1, channels: [] })
  return data.channels
}

/** 创建渠道 */
export function createChannel(input: ChannelCreateInput): Channel {
  const paths = getConfigPaths()
  const data = readJsonFile<ChannelsData>(paths.channels, { version: 1, channels: [] })

  const channel: Channel = {
    id: crypto.randomUUID(),
    name: input.name,
    providerType: input.providerType,
    baseUrl: input.baseUrl,
    apiKey: encryptApiKey(input.apiKey),
    models: input.models,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }

  data.channels.push(channel)
  writeJsonFile(paths.channels, data)
  return channel
}

/** 更新渠道 */
export function updateChannel(id: string, updates: Partial<Omit<Channel, 'id' | 'createdAt'>>): Channel | null {
  const paths = getConfigPaths()
  const data = readJsonFile<ChannelsData>(paths.channels, { version: 1, channels: [] })

  const idx = data.channels.findIndex(c => c.id === id)
  if (idx === -1) return null

  // 如果更新了 apiKey，需要加密
  if (updates.apiKey && !updates.apiKey.startsWith(ENCRYPTION_PREFIX)) {
    updates.apiKey = encryptApiKey(updates.apiKey)
  }

  data.channels[idx] = { ...data.channels[idx], ...updates, updatedAt: Date.now() }
  writeJsonFile(paths.channels, data)
  return data.channels[idx]
}

/** 删除渠道 */
export function deleteChannel(id: string): boolean {
  const paths = getConfigPaths()
  const data = readJsonFile<ChannelsData>(paths.channels, { version: 1, channels: [] })

  const idx = data.channels.findIndex(c => c.id === id)
  if (idx === -1) return false

  data.channels.splice(idx, 1)
  writeJsonFile(paths.channels, data)
  return true
}

/** 获取单个渠道（含解密 apiKey） */
export function getChannel(id: string): Channel | null {
  const channels = listChannels()
  return channels.find(c => c.id === id) ?? null
}

/** 解密 API Key */
export function decryptApiKey(encryptedKey: string): string {
  if (!encryptedKey.startsWith(ENCRYPTION_PREFIX)) return encryptedKey
  try {
    const buffer = Buffer.from(encryptedKey.slice(ENCRYPTION_PREFIX.length), 'base64')
    return safeStorage.decryptString(buffer)
  } catch {
    return encryptedKey
  }
}

/** 加密 API Key */
function encryptApiKey(plainKey: string): string {
  if (plainKey.startsWith(ENCRYPTION_PREFIX)) return plainKey
  const encrypted = safeStorage.encryptString(plainKey)
  return ENCRYPTION_PREFIX + encrypted.toString('base64')
}

/** 测试渠道连接 */
export async function testChannel(id: string): Promise<ChannelTestResult> {
  const channel = getChannel(id)
  if (!channel) return { success: false, message: '渠道不存在' }

  const apiKey = decryptApiKey(channel.apiKey)
  const adapter = getAdapter(channel.providerType)
  if (!adapter) return { success: false, message: `不支持的供应商: ${channel.providerType}` }

  const start = Date.now()
  try {
    const request = adapter.buildStreamRequest({
      model: channel.models[0] ?? 'test',
      messages: [{ role: 'user', content: 'Hi' }],
      maxTokens: 10,
      stream: false,
    }, { baseUrl: channel.baseUrl, apiKey })

    const response = await fetch(request.url, {
      method: 'POST',
      headers: request.headers,
      body: request.body,
      signal: AbortSignal.timeout(15000),
    })

    const latency = Date.now() - start
    if (response.ok) {
      return { success: true, message: '连接成功', latency }
    }
    const errorText = await response.text().catch(() => '')
    return { success: false, message: `HTTP ${response.status}: ${errorText.slice(0, 200)}`, latency }
  } catch (err) {
    return { success: false, message: err instanceof Error ? err.message : '连接失败' }
  }
}

/** 获取模型列表 */
export async function fetchModels(input: FetchModelsInput): Promise<FetchModelsResult> {
  // 根据 provider 类型调用不同的模型列表 API
  try {
    let url: string
    const headers: Record<string, string> = {}

    if (input.providerType === 'openai' || input.providerType === 'custom') {
      url = `${input.baseUrl.replace(/\/$/, '')}/v1/models`
      headers['authorization'] = `Bearer ${input.apiKey}`
    } else if (input.providerType === 'anthropic') {
      // Anthropic 没有 list models API，返回空让用户手动填
      return { success: true, models: [], error: 'Anthropic 不支持自动获取模型列表，请手动输入' }
    } else {
      return { success: true, models: [], error: '该供应商暂不支持自动获取模型列表' }
    }

    const response = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(10000),
    })

    if (!response.ok) {
      return { success: false, models: [], error: `HTTP ${response.status}` }
    }

    const json = await response.json() as { data: Array<{ id: string }> }
    const models = (json.data ?? []).map(m => m.id).sort()
    return { success: true, models }
  } catch (err) {
    return { success: false, models: [], error: err instanceof Error ? err.message : '获取失败' }
  }
}
