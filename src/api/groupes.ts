import { useCallback, useEffect, useState } from 'react'
import { api } from './client'
import type { Groupe } from './types'

/** Les groupes (alliances) avec leurs membres. Rechargeable : on y modifie les appartenances. */
export function useGroupes() {
  const [groupes, setGroupes] = useState<Groupe[] | null>(null)
  const charger = useCallback(() => {
    api<Groupe[]>('membres', '/api/groupes').then(setGroupes).catch(() => setGroupes([]))
  }, [])
  useEffect(charger, [charger])
  return { groupes, recharger: charger }
}
