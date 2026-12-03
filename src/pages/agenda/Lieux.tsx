import Add from '@mui/icons-material/Add'
import Place from '@mui/icons-material/Place'
import Alert from '@mui/material/Alert'
import Autocomplete from '@mui/material/Autocomplete'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useEffect, useState, type FormEvent } from 'react'
import { api, ErreurApi } from '../../api/client'
import { lienCarte, useLieux, type DetailLieu, type Lieu, type SuggestionLieu } from '../../api/evenements'
import { Section } from '../../composants/Section'

const VIDE = { nom: '', commune: '', departement: '', pays: 'FR', latitude: '', longitude: '', googlePlaceId: '' }

/** Les lieux réutilisables par les événements (salle, commune). */
export function Lieux() {
  const { liste, recharger } = useLieux()
  const [edition, setEdition] = useState<Lieu | 'nouveau' | null>(null)
  const [v, setV] = useState(VIDE)
  const [erreur, setErreur] = useState<string | null>(null)
  // Recherche Google Maps : disponible seulement si le serveur a une clé.
  const [recherche, setRecherche] = useState('')
  const [suggestions, setSuggestions] = useState<SuggestionLieu[]>([])
  const [googleDispo, setGoogleDispo] = useState(false)
  const [session, setSession] = useState(() => crypto.randomUUID())

  useEffect(() => {
    if (!edition || recherche.trim().length < 3) return
    const delai = setTimeout(() => {
      api<{ disponible: boolean, suggestions: SuggestionLieu[] }>('evenements', `/api/lieux/recherche?q=${encodeURIComponent(recherche)}&session=${session}`)
        .then((r) => { setGoogleDispo(r.disponible); setSuggestions(r.suggestions) })
        .catch((e: ErreurApi) => { setSuggestions([]); setErreur(e.message) })
    }, 300)
    return () => clearTimeout(delai)
  }, [recherche, edition, session])
  useEffect(() => {
    if (edition) api<{ disponible: boolean }>('evenements', '/api/lieux/recherche').then((r) => setGoogleDispo(r.disponible)).catch(() => setGoogleDispo(false))
  }, [edition])

  async function choisir(s: SuggestionLieu | null) {
    if (!s) return
    setErreur(null)
    try {
      const d = await api<DetailLieu>('evenements', `/api/lieux/recherche/${encodeURIComponent(s.id)}?session=${session}`)
      setV({ nom: d.nom, commune: d.commune ?? '', departement: d.departement ?? '', pays: d.pays ?? 'FR',
        latitude: d.latitude?.toString() ?? '', longitude: d.longitude?.toString() ?? '', googlePlaceId: d.googlePlaceId })
      setRecherche('')
      setSuggestions([])
      setSession(crypto.randomUUID())
    } catch (e) {
      setErreur((e as ErreurApi).message)
    }
  }

  const ouvrir = (l: Lieu | 'nouveau') => {
    setV(l === 'nouveau' ? VIDE : { nom: l.nom, commune: l.commune ?? '', departement: l.departement ?? '', pays: l.pays,
      latitude: l.latitude ?? '', longitude: l.longitude ?? '', googlePlaceId: l.googlePlaceId ?? '' })
    setRecherche('')
    setErreur(null)
    setEdition(l)
  }
  async function agir(action: () => Promise<unknown>) {
    setErreur(null)
    try {
      await action()
      setEdition(null)
      recharger()
    } catch (e) {
      setErreur((e as ErreurApi).message)
    }
  }
  const enregistrer = (e: FormEvent) => {
    e.preventDefault()
    const corps = { nom: v.nom, commune: v.commune || null, departement: v.departement || null, pays: v.pays,
      latitude: v.latitude || null, longitude: v.longitude || null, googlePlaceId: v.googlePlaceId || null }
    agir(() => edition === 'nouveau'
      ? api('evenements', '/api/lieux', { methode: 'POST', corps })
      : api('evenements', `/api/lieux/${(edition as Lieu).id}`, { methode: 'PATCH', corps }))
  }
  const supprimer = () => agir(() => api('evenements', `/api/lieux/${(edition as Lieu).id}`, { methode: 'DELETE' }))
  const champ = (cle: keyof typeof VIDE) => ({ value: v[cle], onChange: (e: { target: { value: string } }) => setV({ ...v, [cle]: e.target.value }) })

  return (
    <Section titre="Lieux" action={<Button size="small" startIcon={<Add />} onClick={() => ouvrir('nouveau')}>Nouveau lieu</Button>}>
      {!liste && <Box sx={{ display: 'grid', placeItems: 'center', py: 4 }}><CircularProgress /></Box>}
      {liste?.length === 0 && <Typography color="text.secondary">Aucun lieu.</Typography>}
      {liste?.map((l) => (
        <Stack key={l.id} direction="row" onClick={() => ouvrir(l)} sx={{ py: 1.1, cursor: 'pointer', gap: 1, alignItems: 'baseline', '& + &': { borderTop: '1px solid', borderTopColor: 'divider' } }}>
          <Typography sx={{ fontWeight: 600 }}>{l.nom}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>{[l.commune, l.departement, l.pays !== 'FR' ? l.pays : null].filter(Boolean).join(' · ')}</Typography>
          <IconButton size="small" component="a" href={lienCarte(l)} target="_blank" rel="noopener" aria-label={`Ouvrir ${l.nom} dans Maps`}
            onClick={(e) => e.stopPropagation()} sx={{ alignSelf: 'center' }}><Place fontSize="small" /></IconButton>
        </Stack>
      ))}

      <Dialog open={!!edition} onClose={() => setEdition(null)} fullWidth maxWidth="xs">
        <form onSubmit={enregistrer}>
          <DialogTitle>{edition === 'nouveau' ? 'Nouveau lieu' : 'Modifier le lieu'}</DialogTitle>
          <DialogContent>
            <Stack spacing={2.2} sx={{ pt: 1 }}>
              {googleDispo && (
                <Autocomplete options={recherche.trim().length < 3 ? [] : suggestions} filterOptions={(o) => o} inputValue={recherche} onInputChange={(_, t, raison) => raison === 'input' && setRecherche(t)}
                  value={null} onChange={(_, s) => choisir(s)} getOptionLabel={(s) => s.nom} isOptionEqualToValue={(a, b) => a.id === b.id}
                  noOptionsText={recherche.trim().length < 3 ? 'Tapez au moins 3 lettres' : 'Aucun lieu trouvé'}
                  renderOption={(p, s) => <li {...p} key={s.id}><Stack><Typography>{s.nom}</Typography><Typography variant="caption" color="text.secondary">{s.detail}</Typography></Stack></li>}
                  renderInput={(p) => <TextField {...p} label="Chercher sur Google Maps" helperText="Remplit le nom, la commune et les coordonnées ; vous pouvez ensuite corriger." />} />
              )}
              <TextField label="Nom" required autoFocus={!googleDispo} {...champ('nom')} slotProps={{ htmlInput: { maxLength: 200 } }} />
              <TextField label="Commune" {...champ('commune')} />
              <Stack direction="row" spacing={1.5}>
                <TextField label="Département" {...champ('departement')} />
                <TextField label="Pays (2 lettres)" {...champ('pays')} slotProps={{ htmlInput: { maxLength: 2 } }} />
              </Stack>
              {v.googlePlaceId && <Link href={lienCarte({ ...v, googlePlaceId: v.googlePlaceId, latitude: v.latitude || null, longitude: v.longitude || null, commune: v.commune || null })} target="_blank" rel="noopener" variant="body2">Ouvrir dans Google Maps</Link>}
              {erreur && <Alert severity="error">{erreur}</Alert>}
            </Stack>
          </DialogContent>
          <DialogActions>
            {edition !== 'nouveau' && <Button color="error" onClick={supprimer} sx={{ mr: 'auto' }}>Supprimer</Button>}
            <Button onClick={() => setEdition(null)}>Annuler</Button>
            <Button type="submit" variant="contained" disabled={!v.nom.trim()}>Enregistrer</Button>
          </DialogActions>
        </form>
      </Dialog>
    </Section>
  )
}
