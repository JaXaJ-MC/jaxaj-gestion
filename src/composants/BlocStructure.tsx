import Chip from '@mui/material/Chip'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Link as LienRouteur } from 'react-router'
import { aLeDroit } from '../api/client'
import { couleursDe } from '../couleurs'
import { DialogueCouleurs } from './DialogueCouleurs'
import { EtiquetteOrganisateur } from './Pastille'
import { ascendants, parents } from '../arbre'
import { SOUS_TYPES, type Groupe, type SousType, type Structure } from '../api/types'
import { Definitions } from './Definitions'
import { Section } from './Section'

/** Club ou association : sous-type, de qui elle dépend (avec la chaîne jusqu'au sommet) et ce qui dépend d'elle. */
export function BlocStructure({ id, sousType, structures, groupes, recharger }: { id: string, sousType: SousType | null | undefined, structures: Structure[], groupes: Groupe[], recharger?: () => void }) {
  const [coloration, setColoration] = useState(false)
  const moi = structures.find((s) => s.id === id)
  const effectives = couleursDe(id, structures)
  const dans = groupes.filter((g) => g.membres.some((m) => m.entite === id))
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
        ['Couleurs', <Stack key="couleurs" component="span" direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          {effectives.couleurs.length
            ? <EtiquetteOrganisateur nom={moi?.nom ?? 'Aperçu'} couleurs={effectives.couleurs} texte={effectives.texte} liseret={effectives.liseret} />
            : <Typography component="span" color="text.secondary">aucune</Typography>}
          {moi && !moi.couleurs.length && effectives.couleurs.length > 0 && <Typography component="span" variant="body2" color="text.secondary">(héritées)</Typography>}
          {aLeDroit('membres', 'admin') && recharger && <Link component="button" type="button" color="secondary" onClick={() => setColoration(true)}>Modifier</Link>}
        </Stack>],
        ['Dépend de', chaine.length ? <Stack component="span" direction="row" sx={{ flexWrap: 'wrap', columnGap: 0.7 }}>{separe(chaine, '›')}</Stack> : 'Sommet : ne dépend de personne'],
        ['Groupes', dans.length
          ? <Stack component="span" direction="row" spacing={0.7} sx={{ flexWrap: 'wrap', rowGap: 0.5 }}>{dans.map((g) => <Chip key={g.id} size="small" color="secondary" variant="outlined" label={g.nom} />)}</Stack>
          : <Typography component="span" color="text.secondary">aucun</Typography>],
        ['Dépendent d\'elle', enfants.length
          ? <Stack component="span" direction="row" sx={{ flexWrap: 'wrap', columnGap: 1.2 }}>{enfants.map(lien)}</Stack>
          : <Typography component="span" color="text.secondary">personne</Typography>],
      ]} />
      {coloration && moi && recharger && <DialogueCouleurs id={id} nom={moi.nom} couleurs={moi.couleurs} texte={moi.couleurTexte} liseret={moi.couleurLiseret}
        heritees={effectives.couleurs} fermer={() => setColoration(false)} apres={recharger} />}
    </Section>
  )
}
