function parseLegacyDate(value) {
  const match = String(value).match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,\s*(\d{1,2}):(\d{2}):(\d{2})\s*(am|pm))?$/i,
  )

  if (!match) return null

  const [, dayText, monthText, yearText, hourText = '0', minuteText = '0', secondText = '0', meridiem] = match
  const day = Number(dayText)
  const month = Number(monthText)
  let hour = Number(hourText)

  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  if (meridiem) {
    if (hour < 1 || hour > 12) return null
    if (meridiem.toLowerCase() === 'pm' && hour < 12) hour += 12
    if (meridiem.toLowerCase() === 'am' && hour === 12) hour = 0
  }

  const date = new Date(
    Number(yearText),
    month - 1,
    day,
    hour,
    Number(minuteText),
    Number(secondText),
  )

  if (date.getFullYear() !== Number(yearText) || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null
  }

  return date
}

export function parseBillDate(value) {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value
  if (value === null || value === undefined || value === '') return null

  const legacyDate = parseLegacyDate(value)
  if (legacyDate) return legacyDate

  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function getLocalDateKey(value) {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value

  const date = parseBillDate(value)
  if (!date) return ''

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function formatBillDate(value) {
  const date = parseBillDate(value)
  return date ? date.toLocaleString('en-IN') : String(value ?? '')
}
