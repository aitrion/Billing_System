import { useEffect, useState } from 'react'
import { getBills, subscribeToBills } from '../services/storageService'

export function useBills() {
  const [bills, setBills] = useState(getBills)

  useEffect(() => subscribeToBills(() => setBills(getBills())), [])

  return bills
}
