/**
 * SRS WebRTC 播放（与 Flutter `SrsWhepSession` / `srsPlayParamsFromBackendWebrtcUrl` 对齐）。
 * WHEP POST 不走业务 ApiClient；SRS 地址由环境变量 `VITE_SRS_*` 配置，与 `VITE_API_BASE_PATH` 无关。
 */

/** SRS HTTP API 端口（默认 1985，对应手机端 AppConstants.srsApiPort） */
export function getSrsApiPort(): number {
  const n = Number(import.meta.env.VITE_SRS_API_PORT)
  return Number.isFinite(n) && n > 0 ? n : 1985
}

/**
 * 拼 WHEP 所用的主机：优先 `VITE_SRS_API_HOST`（内网/映射与 webrtcUrl 不一致时），否则用后端返回 webrtcUrl 里的主机。
 */
export function resolveSrsHttpHost(hostFromWebrtcUrl: string): string {
  const override = String(import.meta.env.VITE_SRS_API_HOST ?? '').trim()
  return override || hostFromWebrtcUrl
}

/** 后端 Play 返回的 webrtcUrl → SRS HTTP play 地址 + 作为 streamurl/api 的原始串 */
export function srsPlayParamsFromBackendWebrtcUrl(webrtcUrl: string): {
  playHttpUrl: string
  webrtcStreamUrl: string
} {
  const t = webrtcUrl.trim()
  if (!t) {
    throw new Error('webrtcUrl 为空')
  }
  const parsed = new URL(t.replace(/^webrtc:/i, 'http:'))
  if (!parsed.hostname) {
    throw new Error(`无效的 webrtcUrl：${webrtcUrl}`)
  }
  const host = resolveSrsHttpHost(parsed.hostname)
  const port = getSrsApiPort()
  const playHttpUrl = `http://${host}:${port}/rtc/v1/play/`
  return { playHttpUrl, webrtcStreamUrl: t }
}

/** 与手机端一致的 SDP 候选行修复 */
export function fixSrsAnswerSdp(sdp: string): string {
  const lines = sdp.split(/\r?\n/)
  let i = 0
  const gen = / generation \d+\s*$/
  const numFound = /^\d+$/
  return lines
    .map((raw) => {
      let line = raw
      if (!line.startsWith('a=candidate:')) return line
      line = line.replace(gen, '')
      const rest = line.slice('a=candidate:'.length)
      const sp = rest.indexOf(' ')
      if (sp <= 0) return line
      const foundation = rest.slice(0, sp)
      if (numFound.test(foundation)) {
        i++
        line = `a=candidate:srs${i}${rest.slice(sp)}`
      }
      return line
    })
    .join('\r\n')
}

export type SrsWhepSessionHandle = {
  close: () => void
}

/**
 * 浏览器 WebRTC：recvonly 视频 → POST playHttpUrl → setRemoteDescription(answer)
 */
export async function connectSrsWhepToVideo(
  playHttpUrl: string,
  webrtcStreamUrl: string,
  videoEl: HTMLVideoElement
): Promise<SrsWhepSessionHandle> {
  const config: RTCConfiguration = {
    iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
  }
  const pc = new RTCPeerConnection(config)

  const streamCleanup = () => {
    videoEl.srcObject = null
  }

  pc.ontrack = (ev: RTCTrackEvent) => {
    if (ev.track.kind !== 'video') return
    const ms = ev.streams[0]
    if (!ms) return
    videoEl.srcObject = ms
    void videoEl.play().catch(() => {})
  }

  pc.addTransceiver('video', { direction: 'recvonly' })

  const offer = await pc.createOffer({
    offerToReceiveVideo: true,
    offerToReceiveAudio: false
  })
  await pc.setLocalDescription(offer)
  const sdp = offer.sdp
  if (!sdp) {
    await pc.close()
    throw new Error('createOffer 未生成 sdp')
  }

  const body = {
    sdp,
    streamurl: webrtcStreamUrl,
    api: webrtcStreamUrl
  }

  const res = await fetch(playHttpUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json'
    },
    body: JSON.stringify(body)
  })

  const data = (await res.json()) as { code?: number; sdp?: string }
  if (!res.ok) {
    await pc.close()
    streamCleanup()
    throw new Error(`SRS HTTP ${res.status}`)
  }
  if (data.code !== 0) {
    await pc.close()
    streamCleanup()
    throw new Error(`SRS 错误 code=${data.code ?? '?'}`)
  }
  let answerSdp = data.sdp
  if (!answerSdp) {
    await pc.close()
    streamCleanup()
    throw new Error('SRS 未返回 sdp')
  }
  answerSdp = fixSrsAnswerSdp(answerSdp)

  await pc.setRemoteDescription(new RTCSessionDescription({ type: 'answer', sdp: answerSdp }))

  return {
    close: () => {
      try {
        pc.close()
      } catch {
        /* ignore */
      }
      streamCleanup()
    }
  }
}
