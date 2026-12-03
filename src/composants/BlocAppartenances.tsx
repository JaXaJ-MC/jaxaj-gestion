import Add from '@mui/icons-material/Add'
import Close from '@mui/icons-material/Close'
import EditOutlined from '@mui/icons-material/EditOutlined'
import Alert from '@mui/material/Alert'
import Autocomplete from '@mui/material/Autocomplete'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link as LienRouteur } from 'react-router'
import { api, ErreurApi, peutEcrireFiches } from '../api/client'
import { dateFr, nomComplet, type Appartenances, type Personne } from '../api/types'
import { ChampDate } from './ChampDate'
import { Section } from './Section'

const periode = (debut: string | null, fin: string | null) =>
  debut && fin ? `du ${dateFr(debut)} au ${dateFr(fin)}` : debut ? `depuis le ${dateFr(debut)}` : fin ? `jusqu'au ${dateFr(fin)}` : ''

type Ligne = { id: string, fiche: string, nom: string | null, role: string | null, debut: string | null, fin: string | null }

/**
 * « Membre de » : sur une personne, les groupes et structures dont elle fait partie ; sur un groupe (artiste) ou une
 * structure, ses membres. La fiche individuelle reste telle quelle : on la rattache, on ne la remplace pas.
 */
export function BlocAppartenances({ id, type }: { id: string, type: 'personne' | 'artiste' | 'structure' }) {
  const personne = type === 'personne'
  const [donnees, setDonnees] = useState<Appartenances | null>(null)
  const [ajout, setAjout] = useState(false)
  const [edition, setEdition] = useState<Ligne | null>(null)
  const [cherche, setCherche] = useState('')
  const [options, setOptions] = useState<Personne[]>([])
  const [choisies, setChoisies] = useState<Personne[]>([])
  const [role, setRole] = useState('')
  const [debut, setDebut] = useState('')
  const [fin, setFin] = useState('')
  const [erreur, setErreur] = useState<string | null>(null)
  const peutEcrire = peutEcrireFiches()

  const charger = useCallback(() => {
    api<Appartenances>('membres', `/api/personnes/${id}/appartenances`).then(setDonnees).catch(() => setDonnees(null))
  }, [id])
  useEffect(charger, [charger])

  // Recherche de ce qu'on rattache : des groupes et structures depuis une personne, des personnes depuis un groupe.
  useEffect(() => {
    if (!ajout || cherche.trim().length < 2) return
    const minuterie = setTimeout(() => {
      api<Personne[]>('membres', `/api/personnes?q=${encodeURIComponent(cherche.trim())}&itemsPerPage=30`)
        .then((r) => setOptions(r.filter((p) => p.id !== id && (personne ? p.type !== 'personne' : p.type === 'personne'))))
        .catch(() => setOptions([]))
    }, 300)
    return () => clearTimeout(minuterie)
  }, [cherche, ajout, id, personne])

  if (!donnees) return null
  const lignes: Ligne[] = personne
    ? donnees.membreDe.map((l) => ({ id: l.id, fiche: l.collectif, nom: l.nom, role: l.role, debut: l.debut, fin: l.fin }))
    : donnees.membres.map((l) => ({ id: l.id, fiche: l.personne, nom: l.nom, role: l.role, debut: l.debut, fin: l.fin }))
  // Une personne hors du périmètre n'est pas nommée : sa fiche n'apparaît simplement pas dans la liste d'un groupe.

  async function agir(action: () => Promise<unknown>, fermer: () => void) {
    setErreur(null)
    try {
      await action()
      fermer()
      charger()
    } catch (e) {
      setErreur((e as ErreurApi).message)
    }
  }
  const ouvrirAjout = () => { setAjout(true); setErreur(null); setChoisies([]); setCherche(''); setOptions([]); setRole(''); setDebut(''); setFin('') }
  const ajouter = (e: FormEvent) => {
    e.preventDefault()
    agir(async () => {
      for (const c of choisies) {
        await api('membres', '/api/liens-membre', { methode: 'POST', corps: {
          personne: personne ? id : c.id, collectif: personne ? c.id : id, role, debut: debut || null, fin: fin || null } })
      }
    }, () => setAjout(false))
  }
  const modifier = (e: FormEvent) => {
    e.preventDefault()
    if (!edition) return
    agir(() => api('membres', `/api/liens-membre/${edition.id}`, { methode: 'PATCH', corps: { role, debut: debut || null, fin: fin || null } }), () => setEdition(null))
  }
  const retirer = (l: Ligne) => agir(() => api('membres', `/api/liens-membre/${l.id}`, { methode: 'DELETE' }), () => {})

  return (
    <Section titre={personne ? 'Groupes et structures' : 'Membres'} action={peutEcrire && (
      <Button size="small" startIcon={<Add />} onClick={ouvrirAjout}>{personne ? 'Rattacher à…' : 'Ajouter des membres'}</Button>
    )}>
      {lignes.length === 0 && <Typography color="text.secondary">
        {personne ? 'Cette personne n\'est rattachée à aucun groupe ni aucune structure.' : 'Aucun membre rattaché.'}
      </Typography>}
      {lignes.map((l) => (
        <Stack key={l.id} direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', py: 0.4 }}>
          <Link component={LienRouteur} to={`/personnes/${l.fiche}`} color="secondary" sx={{ fontWeight: 600 }}>{l.nom}</Link>
          {l.role && <Typography variant="body2" color="text.secondary">({l.role})</Typography>}
          <Typography variant="body2" color="text.secondary">{periode(l.debut, l.fin)}</Typography>
          {peutEcrire && (
            <>
              <IconButton size="small" aria-label="Corriger ce lien" onClick={() => { setEdition(l); setRole(l.role ?? ''); setDebut(l.debut?.slice(0, 10) ?? ''); setFin(l.fin?.slice(0, 10) ?? ''); setErreur(null) }}><EditOutlined fontSize="small" /></IconButton>
              <IconButton size="small" aria-label="Retirer ce lien" onClick={() => retirer(l)}><Close fontSize="small" /></IconButton>
            </>
          )}
        </Stack>
      ))}
      {erreur && !ajout && !edition && <Alert severity="error" sx={{ mt: 1 }} onClose={() => setErreur(null)}>{erreur}</Alert>}

      <Dialog open={ajout} onClose={() => setAjout(false)} fullWidth maxWidth="sm">
        <form onSubmit={ajouter}>
          <DialogTitle>{personne ? 'Rattacher à un groupe ou une structure' : 'Ajouter des membres'}</DialogTitle>
          <DialogContent>
            <Stack spacing={2.2} sx={{ pt: 1 }}>
              <Autocomplete multiple options={options} value={choisies} onChange={(_, v) => setChoisies(v)} filterOptions={(o) => o}
                inputValue={cherche} onInputChange={(_, v, raison) => { if (raison === 'input') setCherche(v) }}
                getOptionLabel={(p) => nomComplet(p)} isOptionEqualToValue={(a, b) => a.id === b.id}
                noOptionsText={cherche.trim().length < 2 ? 'Tapez au moins deux lettres' : personne ? 'Aucun groupe ni structure' : 'Personne introuvable'}
                renderInput={(p) => <TextField {...p} label={personne ? 'Groupes ou structures' : 'Personnes'} required={!choisies.length}
                  helperText={personne ? 'Les groupes et structures se créent comme des fiches (type artiste ou structure).' : undefined} />} />
              <TextField label="Rôle (facultatif)" placeholder="chant, batterie, trésorier…" value={role} onChange={(e) => setRole(e.target.value)} slotProps={{ htmlInput: { maxLength: 80 } }} />
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                <ChampDate libelle="Depuis le (facultatif)" valeur={debut} changer={setDebut} />
                <ChampDate libelle="Jusqu'au (facultatif)" valeur={fin} changer={setFin} />
              </Stack>
              {!personne && <Typography variant="body2" color="text.secondary">Le rôle et les dates valent pour toutes les personnes ajoutées ; on les corrige ensuite une par une.</Typography>}
              {erreur && <Alert severity="error">{erreur}</Alert>}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setAjout(false)}>Annuler</Button>
            <Button type="submit" variant="contained" disabled={!choisies.length}>Ajouter</Button>
          </DialogActions>
        </form>
      </Dialog>

      <Dialog open={!!edition} onClose={() => setEdition(null)} fullWidth maxWidth="xs">
        <form onSubmit={modifier}>
          <DialogTitle>Corriger le lien</DialogTitle>
          <DialogContent>
            <Stack spacing={2.2} sx={{ pt: 1 }}>
              <Typography>{edition?.nom}</Typography>
              <TextField label="Rôle (facultatif)" value={role} onChange={(e) => setRole(e.target.value)} slotProps={{ htmlInput: { maxLength: 80 } }} />
              <ChampDate libelle="Depuis le (facultatif)" valeur={debut} changer={setDebut} />
              <ChampDate libelle="Jusqu'au (facultatif)" valeur={fin} changer={setFin} />
              {erreur && <Alert severity="error">{erreur}</Alert>}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setEdition(null)}>Annuler</Button>
            <Button type="submit" variant="contained">Enregistrer</Button>
          </DialogActions>
        </form>
      </Dialog>
    </Section>
  )
}
