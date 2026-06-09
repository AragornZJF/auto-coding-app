import fs from 'node:fs'
import path from 'node:path'

/** 读取 JSON 文件 */
export function readJsonFile<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback
    const content = fs.readFileSync(filePath, 'utf-8')
    return JSON.parse(content) as T
  } catch {
    return fallback
  }
}

/** 写入 JSON 文件 */
export function writeJsonFile<T>(filePath: string, data: T): void {
  const dir = path.dirname(filePath)
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8')
}

/** 追加 JSONL 行 */
export function appendJsonlLine(filePath: string, data: unknown): void {
  const dir = path.dirname(filePath)
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
  fs.appendFileSync(filePath, JSON.stringify(data) + '\n', 'utf-8')
}

/** 读取 JSONL 文件所有行（跳过无法解析的行） */
export function readJsonlFile<T>(filePath: string): T[] {
  try {
    if (!fs.existsSync(filePath)) return []
    const content = fs.readFileSync(filePath, 'utf-8').trim()
    if (!content) return []
    const results: T[] = []
    for (const line of content.split('\n')) {
      const trimmed = line.trim()
      if (!trimmed) continue
      try {
        results.push(JSON.parse(trimmed) as T)
      } catch {
        // 跳过无法解析的行
      }
    }
    return results
  } catch {
    return []
  }
}
