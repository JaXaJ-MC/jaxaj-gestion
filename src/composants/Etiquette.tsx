import { useStructuresPartagees } from '../api/structures'
import type { Organisation } from '../api/types'
import { couleursDe } from '../couleurs'
import { EtiquetteOrganisateur } from './Pastille'

/** Étiquette d'une association, aux couleurs de sa fiche (ou de ce dont elle dépend) : aucun cas particulier par nom. */
export function EtiquetteAssociation({ organisation }: { organisation?: Organisation }) {
  const structures = useStructuresPartagees()
  if (!organisation) return null
  const c = structures ? couleursDe(organisation.id, structures) : { couleurs: [], texte: null, liseret: null }
  return <EtiquetteOrganisateur nom={organisation.nom} couleurs={c.couleurs} texte={c.texte} liseret={c.liseret} />
}
