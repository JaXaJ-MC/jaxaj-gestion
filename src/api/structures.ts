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

// Les structures partagées par toutes les étiquettes d'organisation d'un écran : une seule lecture, rafraîchie
// quand on change des couleurs. Ce sont des noms et des couleurs d'organisations, pas des données personnelles.
let partagees: Structure[] | null = null
let enCours = false
const abonnes = new Set<() => void>()

export function rafraichirStructuresPartagees() {
  if (enCours) return
  enCours = true
  api<Structure[]>('membres', '/api/structures').then((r) => { partagees = r }).catch(() => { partagees ??= [] })
    .finally(() => { enCours = false; abonnes.forEach((f) => f()) })
}

/** null tant que la liste n'est pas lue. */
export function useStructuresPartagees(): Structure[] | null {
  const [, maj] = useState(0)
  useEffect(() => {
    const f = () => maj((n) => n + 1)
    abonnes.add(f)
    if (!partagees) rafraichirStructuresPartagees()
    return () => { abonnes.delete(f) }
  }, [])
  return partagees
}
