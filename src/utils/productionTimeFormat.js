import dayjs from 'dayjs'

/** 展示用：统一为 HH:mm */
export function formatTimeHm(val) {
  if (val == null || val === '') return '--'
  const s = String(val).trim()
  if (!s) return '--'
  if (s.includes('T')) {
    const d = dayjs(s)
    return d.isValid() ? d.format('HH:mm') : s.slice(11, 16) || s
  }
  const m = s.match(/^(\d{1,2}):(\d{2})/)
  if (m) return `${m[1].padStart(2, '0')}:${m[2]}`
  return s
}

/** 保存/回填：统一为 HH:mm */
export function normalizeTimeHm(val) {
  if (val == null || val === '') return ''
  const s = String(val).trim()
  if (!s) return ''
  if (s.includes('T')) {
    const d = dayjs(s)
    return d.isValid() ? d.format('HH:mm') : ''
  }
  const d = dayjs(s, ['HH:mm', 'HH:mm:ss', 'H:mm'], true)
  if (d.isValid()) return d.format('HH:mm')
  const m = s.match(/^(\d{1,2}):(\d{2})/)
  if (m) return `${m[1].padStart(2, '0')}:${m[2]}`
  return s
}
