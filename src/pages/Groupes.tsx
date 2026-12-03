import Add from '@mui/icons-material/Add'
import Alert from '@mui/material/Alert'
import Autocomplete from '@mui/material/Autocomplete'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState, type FormEvent } from 'react'
import { Link as LienRouteur } from 'react-router'
import { aLeDroit, api, ErreurApi } from '../api/client'
import { useGroupes } from '../api/groupes'
import { useStructures } from '../api/structures'
import { dateFr, type Groupe, type MembreGroupe, type Structure } from '../api/types'
import { ChampDate } from '../composants/ChampDate'
import { CorrigerPeriode } from '../composants/CorrigerPeriode'
import { LigneHistorique, Section } from '../composants/Section'
import { useTitre } from '../titre'

const aujourdhui = () => new Date().toISOString().slice(0, 10)
const enCours = (m: MembreGroupe, jour: string) => (!m.debut || m.debut.slice(0, 10) <= jour) && (!m.fin || m.fin.slice(0, 10) >= jour)
const periode = (m: MembreGroupe) => (m.debut && m.fin ? `du ${dateFr(m.debut)} au ${dateFr(m.fin)}`
  : m.debut ? `depuis le ${dateFr(m.debut)}` : m.fin ? `jusqu'au ${dateFr(m.fin)}` : 'dates inconnues')

/**
 * Groupes (alliances, réseaux) de clubs, d'associations et de chapitres : un regroupement qui sert de
 * filtre, par exemple pour le calendrier des clubs Jokers. Administration seulement.
 */
export function Groupes() {
  useTitre('Groupes')
  const { groupes, recharger } = useGroupes()
  const { structures } = useStructures()
  const [ajout, setAjout] = useState<Groupe | null>(null)
  const [choisies, setChoisies] = useState<Structure[]>([])
  const [debut, setDebut] = useState('')
  const [fin, setFin] = useState('')
  const [nouveau, setNouveau] = useState(false)
  const [nom, setNom] = useState('')
  const [commentaire, setCommentaire] = useState('')
  const [erreur, setErreur] = useState<string | null>(null)

  if (!aLeDroit('membres', 'admin')) return <Alert severity="warning">Les groupes sont réservés à l'administration.</Alert>

  async function agir(action: () => Promise<unknown>, fermer: () => void) {
    setErreur(null)
    try {
      await action()
      fermer()
      recharger()
    } catch (e) {
      setErreur((e as ErreurApi).message)
    }
  }

  const ajouter = (e: FormEvent) => {
    e.preventDefault()
    if (!ajout) return
    agir(() => api('membres', `/api/groupes/${ajout.id}/membres`, { methode: 'POST',
      corps: { entites: choisies.map((s) => s.id), debut: debut || null, fin: fin || null } }), () => setAjout(null))
  }
  const creer = (e: FormEvent) => {
    e.preventDefault()
    agir(() => api('membres', '/api/groupes', { methode: 'POST', corps: { nom, commentaire } }), () => setNouveau(false))
  }
  const jour = aujourdhui()
  // On propose les structures qui ne sont pas déjà membres aujourd'hui, les actives d'abord.
  const proposees = (g: Groupe) => (structures ?? [])
    .filter((s) => s.statut === 'actif' && !g.membres.some((m) => m.entite === s.id && enCours(m, jour)))

  return (
    <Stack spacing={2}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
        <Typography variant="h1">Groupes</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => { setNouveau(true); setErreur(null); setNom(''); setCommentaire('') }}>Nouveau groupe</Button>
      </Stack>
      <Typography color="text.secondary">
        Un groupe réunit des clubs, des associations et des chapitres (une alliance, un réseau) : il sert de filtre, par exemple pour le calendrier de tous les événements des clubs Jokers. Ce n'est pas une organisation, et ses membres n'en dépendent pas. Les dates d'appartenance sont facultatives.
      </Typography>
      {erreur && !ajout && !nouveau && <Alert severity="error" onClose={() => setErreur(null)}>{erreur}</Alert>}
      {!groupes && <Box sx={{ display: 'grid', placeItems: 'center', py: 6 }}><CircularProgress /></Box>}
      {groupes?.length === 0 && <Typography color="text.secondary">Aucun groupe.</Typography>}

      {groupes?.map((g) => (
        <Section key={g.id} titre={g.nom} action={
          <Button size="small" startIcon={<Add />} onClick={() => { setAjout(g); setChoisies([]); setDebut(''); setFin(''); setErreur(null) }}>Ajouter des membres</Button>
        }>
          {g.commentaire && <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>{g.commentaire}</Typography>}
          {g.membres.length === 0 && <Typography color="text.secondary">Aucun membre.</Typography>}
          {[...g.membres].sort((a, b) => Number(enCours(b, jour)) - Number(enCours(a, jour)) || a.nom.localeCompare(b.nom, 'fr')).map((m) => (
            <LigneHistorique key={m.id} enCours={enCours(m, jour)}>
              {m.origine === 'fiche'
                ? <Link component={LienRouteur} to={`/personnes/${m.entite}`} color="secondary" sx={{ fontWeight: 600 }}>{m.nom}</Link>
                : <Typography sx={{ fontWeight: 600 }}>{m.nom}</Typography>}
              {m.origine === 'organisation' && <Chip size="small" variant="outlined" label="JaXaJ" />}
              <Typography variant="body2" color="text.secondary">{periode(m)}</Typography>
              <CorrigerPeriode chemin={`/api/appartenances/${m.id}`} libelle={`${m.nom} · ${g.nom}`} debut={m.debut} fin={m.fin}
                seul debutFacultatif apres={recharger} />
            </LigneHistorique>
          ))}
        </Section>
      ))}

      <Dialog open={!!ajout} onClose={() => setAjout(null)} fullWidth maxWidth="sm">
        <form onSubmit={ajouter}>
          <DialogTitle>Ajouter des membres · {ajout?.nom}</DialogTitle>
          <DialogContent>
            <Stack spacing={2.2} sx={{ pt: 1 }}>
              <Autocomplete multiple options={ajout ? proposees(ajout) : []} value={choisies} onChange={(_, v) => setChoisies(v)}
                getOptionLabel={(s) => s.nom} groupBy={(s) => (s.origine === 'organisation' ? 'JaXaJ' : 'Clubs et associations')}
                noOptionsText="Aucune structure" renderInput={(p) => <TextField {...p} label="Clubs, associations, chapitres" />} />
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                <ChampDate libelle="Depuis le (vide = inconnu)" valeur={debut} changer={setDebut} />
                <ChampDate libelle="Jusqu'au (vide = en cours)" valeur={fin} changer={setFin} />
              </Stack>
              <Typography variant="body2" color="text.secondary">Les dates valent pour tous les membres ajoutés ; on les corrige ensuite un par un.</Typography>
              {erreur && <Alert severity="error">{erreur}</Alert>}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setAjout(null)}>Annuler</Button>
            <Button type="submit" variant="contained" disabled={!choisies.length}>Ajouter</Button>
          </DialogActions>
        </form>
      </Dialog>

      <Dialog open={nouveau} onClose={() => setNouveau(false)} fullWidth maxWidth="xs">
        <form onSubmit={creer}>
          <DialogTitle>Nouveau groupe</DialogTitle>
          <DialogContent>
            <Stack spacing={2.2} sx={{ pt: 1 }}>
              <TextField label="Nom" value={nom} onChange={(e) => setNom(e.target.value)} required autoFocus slotProps={{ htmlInput: { maxLength: 100 } }} />
              <TextField label="Commentaire (facultatif)" value={commentaire} onChange={(e) => setCommentaire(e.target.value)} multiline minRows={2} />
              {erreur && <Alert severity="error">{erreur}</Alert>}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setNouveau(false)}>Annuler</Button>
            <Button type="submit" variant="contained" disabled={!nom.trim()}>Créer</Button>
          </DialogActions>
        </form>
      </Dialog>
    </Stack>
  )
}
