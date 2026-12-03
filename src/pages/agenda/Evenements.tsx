import Add from '@mui/icons-material/Add'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useMemo, useState } from 'react'
import { NIVEAUX, STATUTS, useEvenements, type Evenement, type Niveau } from '../../api/evenements'
import { dateFr } from '../../api/types'
import { EtiquetteOrganisateur } from '../../composants/Pastille'
import { Section } from '../../composants/Section'
import { FormulaireEvenement } from './FormulaireEvenement'

const quand = (e: Evenement) => e.regle
  ?? (e.debut === e.fin || !e.fin ? dateFr(e.debut) : `du ${dateFr(e.debut)} au ${dateFr(e.fin)}`)

/** Liste des événements (uniques et séries) et leur saisie. */
export function Evenements() {
  const { liste, recharger } = useEvenements()
  const [q, setQ] = useState('')
  const [niveau, setNiveau] = useState<Niveau | 'reserves' | null>(null)
  const [edition, setEdition] = useState<Evenement | 'nouveau' | null>(null)
  const parTitre = useMemo(() => (liste ?? []).filter((e) => !q || e.titre.toLowerCase().includes(q.toLowerCase())), [liste, q])
  const filtres = parTitre.filter((e) => niveau === null || (niveau === 'reserves' ? e.ouvertJusqua !== 'public' : e.ouvertJusqua === niveau))
  const compte = (n: Niveau | 'reserves' | null) => parTitre.filter((e) => n === null || (n === 'reserves' ? e.ouvertJusqua !== 'public' : e.ouvertJusqua === n)).length
  // Les pastilles : tous, public, tous les réservés, puis chaque niveau de réservation qui a des événements.
  const pastilles: { cle: Niveau | 'reserves' | null, libelle: string }[] = [
    { cle: null, libelle: 'Tous' }, { cle: 'public', libelle: 'Public' }, { cle: 'reserves', libelle: 'Réservés' },
    ...NIVEAUX.filter((n) => n.code !== 'public' && (compte(n.code) > 0 || niveau === n.code)).map((n) => ({ cle: n.code, libelle: n.libelle.replace('Réservé : ', '') })),
  ]
  // L'événement ouvert est relu depuis la liste rechargée : les exceptions ajoutées s'y voient aussitôt.
  const courant = edition && edition !== 'nouveau' ? liste?.find((e) => e.id === edition.id) ?? edition : edition

  return (
    <Section titre={`Événements${liste ? ` (${liste.length})` : ''}`}
      action={<Button size="small" startIcon={<Add />} onClick={() => setEdition('nouveau')}>Nouvel événement</Button>}>
      <TextField size="small" fullWidth placeholder="Chercher un titre" value={q} onChange={(e) => setQ(e.target.value)} sx={{ mb: 1 }} />
      {liste && (
        <Stack direction="row" sx={{ gap: 0.7, flexWrap: 'wrap', mb: 1 }}>
          {pastilles.map((p) => (
            <Chip key={p.cle ?? 'tous'} size="small" label={`${p.libelle} (${compte(p.cle)})`} color={niveau === p.cle ? 'primary' : 'default'}
              variant={niveau === p.cle ? 'filled' : 'outlined'} onClick={() => setNiveau(p.cle)} />
          ))}
        </Stack>
      )}
      {!liste && <Box sx={{ display: 'grid', placeItems: 'center', py: 4 }}><CircularProgress /></Box>}
      {liste && filtres.length === 0 && <Typography color="text.secondary">Aucun événement.</Typography>}
      {filtres.map((e) => (
        <Stack key={e.id} onClick={() => setEdition(e)} sx={{ py: 1.1, cursor: 'pointer', gap: 0.4, '& + &': { borderTop: '1px solid', borderTopColor: 'divider' } }}>
          <Stack direction="row" sx={{ gap: 1, alignItems: 'baseline', flexWrap: 'wrap' }}>
            <Typography sx={{ fontWeight: 600 }}>{e.titre}</Typography>
            <Typography variant="body2" color="text.secondary">{quand(e)}</Typography>
          </Stack>
          <Stack direction="row" sx={{ gap: 0.6, flexWrap: 'wrap', alignItems: 'center' }}>
            {e.organisateurs.map((o) => <EtiquetteOrganisateur key={o.entite} nom={o.nom} couleurs={o.couleurs} texte={o.couleurTexte} liseret={o.couleurLiseret} principal={o.principal} />)}
            {e.lieu && <Typography variant="body2" color="text.secondary">{e.lieu.nom}</Typography>}
            {e.ouvertJusqua !== 'public' && <Chip size="small" color="warning" label={NIVEAUX.find((n) => n.code === e.ouvertJusqua)?.libelle} />}
            {e.statut !== 'confirme' && <Chip size="small" color={e.statut === 'annule' ? 'error' : 'default'} label={STATUTS.find((s) => s.code === e.statut)?.libelle} />}
            {e.regle && e.exceptions.length > 0 && <Chip size="small" variant="outlined" label={`${e.exceptions.length} exception${e.exceptions.length > 1 ? 's' : ''}`} />}
          </Stack>
        </Stack>
      ))}
      {edition && <FormulaireEvenement evenement={courant === 'nouveau' ? null : courant as Evenement} fermer={() => setEdition(null)} recharger={recharger} />}
    </Section>
  )
}
