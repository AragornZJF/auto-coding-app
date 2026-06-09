import { useState, useCallback, useEffect, useRef } from 'react'

/** 语音输入 Hook */
export function useSTT() {
  const [isListening, setIsListening] = useState(false)
  const [status, setStatus] = useState<string>('idle')
  const [transcript, setTranscript] = useState('')
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)

  // 监听转录结果
  useEffect(() => {
    const unsubTranscript = window.api.stt.onTranscript((data) => {
      if (data.isFinal) {
        setTranscript(prev => prev + data.text)
      } else {
        // 中间结果直接更新（不累积）
        setTranscript(prev => {
          // 移除上一次中间结果，添加新的
          return prev + data.text
        })
      }
    })

    const unsubState = window.api.stt.onStateChange((data) => {
      setStatus(data.status)
      setIsListening(data.status === 'listening')
    })

    return () => {
      unsubTranscript()
      unsubState()
    }
  }, [])

  const startListening = useCallback(async () => {
    try {
      // 获取麦克风权限
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream

      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' })
      mediaRecorderRef.current = mediaRecorder

      // 启动 STT 会话
      const started = await window.api.stt.start()
      if (!started) {
        stream.getTracks().forEach(t => t.stop())
        return
      }

      // 发送音频数据
      mediaRecorder.ondataavailable = async (event) => {
        if (event.data.size > 0) {
          const buffer = await event.data.arrayBuffer()
          window.api.stt.sendAudio(buffer)
        }
      }

      mediaRecorder.start(250) // 每 250ms 发送一次
      setIsListening(true)
    } catch (err) {
      console.error('启动语音输入失败:', err)
    }
  }, [])

  const stopListening = useCallback(async () => {
    mediaRecorderRef.current?.stop()
    streamRef.current?.getTracks().forEach(t => t.stop())
    mediaRecorderRef.current = null
    streamRef.current = null
    await window.api.stt.stop()
    setIsListening(false)
  }, [])

  const clearTranscript = useCallback(() => {
    setTranscript('')
  }, [])

  return {
    isListening,
    status,
    transcript,
    startListening,
    stopListening,
    clearTranscript,
  }
}
