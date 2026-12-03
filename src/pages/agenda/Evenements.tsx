import Add from '@mui/icons-material/Add'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useEffect, useMemo, useState } from 'react'
import { api } from '../../api/client'
import { NIVEAUX, STATUTS, useEvenements, type Evenement, type Niveau, type Occurrence } from '../../api/evenements'
import { dateFr } from '../../api/types'
import { EtiquetteOrganisateur } from '../../composants/Pastille'
import { Section } from '../../composants/Section'
import { FormulaireEvenement } from './FormulaireEvenement'

const quand = (e: Evenement) => e.regle
  ?? (e.debut === e.fin || !e.fin ? dateFr(e.debut) : `du ${dateFr(e.debut)} au ${dateFr(e.fin)}`)

const jourIso = (d: Date) => d.toISOString().slice(0, 10)

/** Liste des événements (uniques et séries) et leur saisie, triée par prochaine date. */
export function Evenements() {
  const { liste, recharger } = useEvenements()
  const [q, setQ] = useState('')
  const [niveau, setNiveau] = useState<Niveau | 'reserves' | null>(null)
  const [edition, setEdition] = useState<Evenement | 'nouveau' | null>(null)
  // La prochaine date de chaque série : sa première occurrence non annulée dans les treize prochains mois.
  const [prochaines, setProchaines] = useState<Map<string, string>>(new Map())
  useEffect(() => {
    const du = new Date()
    api<Occurrence[]>('evenements', `/api/occurrences?du=${jourIso(du)}&au=${jourIso(new Date(du.getTime() + 395 * 86_400_000))}`)
      .then((o) => {
        const m = new Map<string, string>()
        for (const x of o) if (x.statut !== 'annule' && x.fin >= jourIso(du) && !m.has(x.evenement)) m.set(x.evenement, x.debut > jourIso(du) ? x.debut : jourIso(du))
        setProchaines(m)
      }).catch(() => setProchaines(new Map()))
  }, [liste])
  const aujourdhui = jourIso(new Date())
  const prochaine = (e: Evenement) => (e.regle ? prochaines.get(e.id) ?? null : e.fin && e.fin >= aujourdhui ? (e.debut && e.debut > aujourdhui ? e.debut : aujourdhui) : null)
  const parTitre = useMemo(() => (liste ?? []).filter((e) => !q || e.titre.toLowerCase().includes(q.toLowerCase())), [liste, q])
  // À venir par date (à date égale, par titre), puis les passés et les séries sans date à venir, les plus récents d'abord.
  const trie = useMemo(() => {
    const date = (e: Evenement) => prochaine(e)
    const aVenir = parTitre.filter((e) => date(e)).sort((a, b) => date(a)!.localeCompare(date(b)!) || a.titre.localeCompare(b.titre, 'fr'))
    const autres = parTitre.filter((e) => !date(e)).sort((a, b) => (b.fin ?? b.valideAu ?? '').localeCompare(a.fin ?? a.valideAu ?? '') || a.titre.localeCompare(b.titre, 'fr'))
    return { aVenir, autres }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parTitre, prochaines])
  const garde = (e: Evenement) => niveau === null || (niveau === 'reserves' ? e.ouvertJusqua !== 'public' : e.ouvertJusqua === niveau)
  const filtres = [...trie.aVenir, ...trie.autres].filter(garde)
  const premierAutre = trie.autres.find(garde)?.id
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
      {liste && filtres.length > 0 && <Typography variant="caption" color="text.secondary">Triés par prochaine date.</Typography>}
      {filtres.map((e) => (
        <Stack key={e.id}>
          {e.id === premierAutre && trie.aVenir.some(garde) && <Typography variant="caption" color="text.secondary" sx={{ mt: 1.5, textTransform: 'uppercase', letterSpacing: '.06em' }}>Passés ou sans date à venir</Typography>}
        <Stack onClick={() => setEdition(e)} sx={{ py: 1.1, cursor: 'pointer', gap: 0.4, opacity: prochaine(e) ? 1 : 0.6, borderTop: '1px solid', borderTopColor: 'divider' }}>
          <Stack direction="row" sx={{ gap: 1, alignItems: 'baseline', flexWrap: 'wrap' }}>
            <Typography sx={{ fontWeight: 600 }}>{e.titre}</Typography>
            <Typography variant="body2" color="text.secondary">{quand(e)}{e.regle && prochaine(e) ? ` · prochaine : ${dateFr(prochaine(e))}` : ''}</Typography>
          </Stack>
          <Stack direction="row" sx={{ gap: 0.6, flexWrap: 'wrap', alignItems: 'center' }}>
            {e.organisateurs.map((o) => <EtiquetteOrganisateur key={o.entite} nom={o.nom} couleurs={o.couleurs} texte={o.couleurTexte} liseret={o.couleurLiseret} principal={o.principal} />)}
            {e.lieu && <Typography variant="body2" color="text.secondary">{e.lieu.nom}</Typography>}
            {e.ouvertJusqua !== 'public' && <Chip size="small" color="warning" label={NIVEAUX.find((n) => n.code === e.ouvertJusqua)?.libelle} />}
            {e.statut !== 'confirme' && <Chip size="small" color={e.statut === 'annule' ? 'error' : 'default'} label={STATUTS.find((s) => s.code === e.statut)?.libelle} />}
            {e.regle && e.exceptions.length > 0 && <Chip size="small" variant="outlined" label={`${e.exceptions.length} exception${e.exceptions.length > 1 ? 's' : ''}`} />}
          </Stack>
        </Stack>
        </Stack>
      ))}
      {edition && <FormulaireEvenement evenement={courant === 'nouveau' ? null : courant as Evenement} fermer={() => setEdition(null)} recharger={recharger} />}
    </Section>
  )
}
