import fs from 'node:fs'
import path from 'node:path'
import type { AgentInterventionCommand } from '@autocoding/shared'

/** 干预命令文件路径 */
function getInterventionFilePath(projectPath: string): string {
  return path.join(projectPath, '.ralph-commands.json')
}

/** 写入干预命令 */
export function writeIntervention(projectPath: string, command: AgentInterventionCommand): void {
  const filePath = getInterventionFilePath(projectPath)
  fs.writeFileSync(filePath, JSON.stringify(command, null, 2), 'utf-8')
}

/** 读取并清除干预命令 */
export function consumeIntervention(projectPath: string): AgentInterventionCommand | null {
  const filePath = getInterventionFilePath(projectPath)
  try {
    if (!fs.existsSync(filePath)) return null
    const content = fs.readFileSync(filePath, 'utf-8')
    // 读取后立即删除
    fs.unlinkSync(filePath)
    return JSON.parse(content) as AgentInterventionCommand
  } catch {
    return null
  }
}

/** 清除干预命令文件 */
export function clearIntervention(projectPath: string): void {
  const filePath = getInterventionFilePath(projectPath)
  try {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
  } catch { /* 忽略 */ }
}
