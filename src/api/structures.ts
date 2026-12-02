import { useCallback, useEffect, useState } from 'react'
import { api } from './client'
import type { Structure } from './types'

/** Les structures de l'arbre « dépend de ». Rechargeable : on y modifie les fiches. */
export function useStructures() {
  const [structures, setStructures] = useState<Structure[] | null>(null)
  const charger = useCallback(() => {
    api<Structure[]>('membres', '/api/structures').then(setStructures).catch(() => setStructures([]))
  }, [])
  useEffect(charger, [charger])
  return { structures, recharger: charger }
}
