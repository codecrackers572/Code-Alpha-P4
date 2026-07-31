export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return false

  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export function getBrowserSupportStatus() {
  const mediaDevices = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined
  const hasWebRTC = typeof window !== 'undefined' && Boolean(
    ('RTCPeerConnection' in window) ||
    ('webkitRTCPeerConnection' in window)
  )
  const hasUserMedia = Boolean(mediaDevices?.getUserMedia)
  const hasDisplayMedia = Boolean(mediaDevices?.getDisplayMedia)
  const hasAudioContext = typeof window !== 'undefined' && Boolean(
    ('AudioContext' in window) ||
    ('webkitAudioContext' in window)
  )

  return { hasWebRTC, hasUserMedia, hasDisplayMedia, hasAudioContext }
}

export function getBrowserSupportError() {
  const { hasWebRTC, hasUserMedia, hasDisplayMedia } = getBrowserSupportStatus()

  if (!hasWebRTC) {
    return 'This browser does not support WebRTC. Please use the latest Chrome or Edge.'
  }

  if (!hasUserMedia) {
    return 'Camera and microphone access are not supported in this browser.'
  }

  if (!hasDisplayMedia) {
    return 'Screen sharing is not supported in this browser.'
  }

  return null
}
