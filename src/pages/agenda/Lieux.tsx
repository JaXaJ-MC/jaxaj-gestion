import Add from '@mui/icons-material/Add'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState, type FormEvent } from 'react'
import { api, ErreurApi } from '../../api/client'
import { useLieux, type Lieu } from '../../api/evenements'
import { Section } from '../../composants/Section'

const VIDE = { nom: '', commune: '', departement: '', pays: 'FR' }

/** Les lieux réutilisables par les événements (salle, commune). */
export function Lieux() {
  const { liste, recharger } = useLieux()
  const [edition, setEdition] = useState<Lieu | 'nouveau' | null>(null)
  const [v, setV] = useState(VIDE)
  const [erreur, setErreur] = useState<string | null>(null)

  const ouvrir = (l: Lieu | 'nouveau') => {
    setV(l === 'nouveau' ? VIDE : { nom: l.nom, commune: l.commune ?? '', departement: l.departement ?? '', pays: l.pays })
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
    const corps = { nom: v.nom, commune: v.commune || null, departement: v.departement || null, pays: v.pays }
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
          <Typography variant="body2" color="text.secondary">{[l.commune, l.departement, l.pays !== 'FR' ? l.pays : null].filter(Boolean).join(' · ')}</Typography>
        </Stack>
      ))}

      <Dialog open={!!edition} onClose={() => setEdition(null)} fullWidth maxWidth="xs">
        <form onSubmit={enregistrer}>
          <DialogTitle>{edition === 'nouveau' ? 'Nouveau lieu' : 'Modifier le lieu'}</DialogTitle>
          <DialogContent>
            <Stack spacing={2.2} sx={{ pt: 1 }}>
              <TextField label="Nom" required autoFocus {...champ('nom')} slotProps={{ htmlInput: { maxLength: 200 } }} />
              <TextField label="Commune" {...champ('commune')} />
              <Stack direction="row" spacing={1.5}>
                <TextField label="Département" {...champ('departement')} />
                <TextField label="Pays (2 lettres)" {...champ('pays')} slotProps={{ htmlInput: { maxLength: 2 } }} />
              </Stack>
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
