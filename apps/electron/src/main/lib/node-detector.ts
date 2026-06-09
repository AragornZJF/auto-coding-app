import { execSync } from 'node:child_process'
import type { ToolCheckResult } from '@autocoding/shared'
import { compareVersions, MIN_NODE_VERSION } from '@autocoding/shared'

/** 检测 Node.js 环境 */
export function detectNode(): ToolCheckResult {
  try {
    const versionOutput = execSync('node --version', { encoding: 'utf-8', timeout: 5000 }).trim()
    const version = versionOutput.replace(/^v/, '')

    let nodePath: string | undefined
    try {
      nodePath = execSync(process.platform === 'win32' ? 'where node' : 'which node', {
        encoding: 'utf-8', timeout: 5000
      }).trim().split('\n')[0]
    } catch { /* 路径获取失败不影响检测 */ }

    return {
      name: 'Node.js',
      installed: true,
      version,
      path: nodePath,
      meetsRequirement: compareVersions(version, MIN_NODE_VERSION) >= 0,
      minVersion: MIN_NODE_VERSION,
    }
  } catch (error) {
    return {
      name: 'Node.js',
      installed: false,
      meetsRequirement: false,
      minVersion: MIN_NODE_VERSION,
      error: error instanceof Error ? error.message : '未检测到 Node.js',
    }
  }
}
