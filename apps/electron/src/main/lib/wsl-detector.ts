import { execSync } from 'node:child_process'
import type { ToolCheckResult } from '@autocoding/shared'

/** 检测 WSL 环境（仅 Windows） */
export function detectWsl(): ToolCheckResult {
  if (process.platform !== 'win32') {
    return {
      name: 'WSL',
      installed: false,
      meetsRequirement: true,
      error: '非 Windows 平台，无需 WSL',
    }
  }

  try {
    const output = execSync('wsl.exe --list --verbose', {
      encoding: 'utf-8',
      timeout: 10000,
    })

    // 解析 WSL 发行版列表
    const distros = output
      .split('\n')
      .slice(1) // 跳过标题行
      .filter(line => line.trim())
      .map(line => line.trim())

    const installed = distros.length > 0

    return {
      name: 'WSL',
      installed,
      version: installed ? `${distros.length} 个发行版` : undefined,
      meetsRequirement: true, // WSL 是可选的
      error: installed ? undefined : '未安装 WSL 发行版',
    }
  } catch {
    return {
      name: 'WSL',
      installed: false,
      meetsRequirement: true,
      error: '未检测到 WSL（可选工具）',
    }
  }
}
