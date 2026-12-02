// L'arbre « dépend de » des clubs et associations : une association dépend d'un MC, un MC d'un MC
// au-dessus de lui, jusqu'à un chapitre JaXaJ (qui dépend de la mère). Les nœuds sont les
// organisations de l'annuaire et les fiches de type structure (GET /api/structures).

import type { Structure } from './api/types'

/** Chaque nœud avec son parent (null pour une racine). */
export const parents = (structures: Structure[]) => new Map(structures.map((s) => [s.id, s.dependDe]))

/** Les ascendants d'un nœud, du plus proche au plus lointain. Se protège d'une boucle. */
export function ascendants(id: string | null | undefined, parent: Map<string, string | null>): string[] {
  const chaine: string[] = []
  for (let courant = id ? parent.get(id) : null; courant && !chaine.includes(courant) && chaine.length < 50; courant = parent.get(courant)) {
    chaine.push(courant)
  }
  return chaine
}

/** Le nœud descend-il de `racine` (ou est-il `racine` lui-même) ? */
export const descendDe = (id: string, racine: string, parent: Map<string, string | null>) =>
  id === racine || ascendants(id, parent).includes(racine)

/** Tous les descendants d'un nœud, à toute profondeur, sans lui. */
export const descendants = (id: string, parent: Map<string, string | null>) =>
  [...parent.keys()].filter((autre) => autre !== id && ascendants(autre, parent).includes(id))
