import { execSync } from 'node:child_process'
import type { ToolCheckResult } from '@autocoding/shared'
import { compareVersions, MIN_GIT_VERSION } from '@autocoding/shared'

/** 检测 Git 环境 */
export function detectGit(): ToolCheckResult {
  try {
    const versionOutput = execSync('git --version', { encoding: 'utf-8', timeout: 5000 }).trim()
    const match = versionOutput.match(/(\d+\.\d+\.\d+)/)
    const version = match ? match[1] : '0.0.0'

    let gitPath: string | undefined
    try {
      gitPath = execSync(process.platform === 'win32' ? 'where git' : 'which git', {
        encoding: 'utf-8', timeout: 5000
      }).trim().split('\n')[0]
    } catch { /* 路径获取失败不影响检测 */ }

    return {
      name: 'Git',
      installed: true,
      version,
      path: gitPath,
      meetsRequirement: compareVersions(version, MIN_GIT_VERSION) >= 0,
      minVersion: MIN_GIT_VERSION,
    }
  } catch (error) {
    return {
      name: 'Git',
      installed: false,
      meetsRequirement: false,
      minVersion: MIN_GIT_VERSION,
      error: error instanceof Error ? error.message : '未检测到 Git',
    }
  }
}
