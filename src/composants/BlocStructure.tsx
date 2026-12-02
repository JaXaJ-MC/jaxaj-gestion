import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { Link as LienRouteur } from 'react-router'
import { ascendants, parents } from '../arbre'
import { SOUS_TYPES, type SousType, type Structure } from '../api/types'
import { Definitions } from './Definitions'
import { Section } from './Section'

/** Club ou association : sous-type, de qui elle dépend (avec la chaîne jusqu'au sommet) et ce qui dépend d'elle. */
export function BlocStructure({ id, sousType, structures }: { id: string, sousType: SousType | null | undefined, structures: Structure[] }) {
  const parNom = new Map(structures.map((s) => [s.id, s]))
  const parent = parents(structures)
  const chaine = ascendants(id, parent).map((a) => parNom.get(a)).filter((s): s is Structure => !!s)
  const enfants = structures.filter((s) => s.dependDe === id).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))
  const lien = (s: Structure) => (s.origine === 'fiche'
    ? <Link key={s.id} component={LienRouteur} to={`/personnes/${s.id}`} color="secondary">{s.nom}</Link>
    : <span key={s.id}>{s.nom}</span>)
  const separe = (xs: Structure[], sep: string) => xs.flatMap((s, i) => (i ? [sep, lien(s)] : [lien(s)]))

  return (
    <Section titre="Structure">
      <Definitions lignes={[
        ['Sous-type', sousType ? SOUS_TYPES[sousType] : '—'],
        ['Dépend de', chaine.length ? <Stack component="span" direction="row" sx={{ flexWrap: 'wrap', columnGap: 0.7 }}>{separe(chaine, '›')}</Stack> : 'Sommet : ne dépend de personne'],
        ['Dépendent d\'elle', enfants.length
          ? <Stack component="span" direction="row" sx={{ flexWrap: 'wrap', columnGap: 1.2 }}>{enfants.map(lien)}</Stack>
          : <Typography component="span" color="text.secondary">personne</Typography>],
      ]} />
    </Section>
  )
}
