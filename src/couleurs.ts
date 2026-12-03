// Couleurs d'identification des organisateurs : une principale, des bandes, une couleur de texte. Une structure
// sans couleur propre prend celles de la première structure dont elle dépend qui en a.
import { ascendants, parents } from './arbre'
import type { Structure } from './api/types'

export interface Couleurs { couleurs: string[], texte: string | null, liseret: string | null }

/** Le texte lisible sur un fond : noir sur clair, blanc sur foncé (luminance relative simplifiée). */
export function texteSur(fond: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(fond.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? '#000000' : '#FFFFFF'
}

/** Les couleurs d'une structure : les siennes, sinon celles de son plus proche ascendant qui en a, sinon aucune. */
export function couleursDe(id: string, structures: Structure[]): Couleurs {
  const parNom = new Map(structures.map((s) => [s.id, s]))
  for (const x of [id, ...ascendants(id, parents(structures))]) {
    const s = parNom.get(x)
    if (s?.couleurs?.length) return { couleurs: s.couleurs, texte: s.couleurTexte, liseret: s.couleurLiseret }
  }
  return { couleurs: [], texte: null, liseret: null }
}
