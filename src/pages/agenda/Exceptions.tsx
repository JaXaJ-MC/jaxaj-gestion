import Add from '@mui/icons-material/Add'
import Close from '@mui/icons-material/Close'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useEffect, useState } from 'react'
import { api, ErreurApi } from '../../api/client'
import { STATUTS, type Evenement, type Occurrence, type Statut } from '../../api/evenements'
import { dateFr } from '../../api/types'
import { ChampDate } from '../../composants/ChampDate'

const TYPES = { annulee: 'Annulée', deplacee: 'Déplacée', modifiee: 'Modifiée' } as const
const jourIso = (d: Date) => d.toISOString().slice(0, 10)

/** Exceptions d'une série : annuler, déplacer ou modifier une occurrence. */
export function Exceptions({ evenement, recharger }: { evenement: Evenement, recharger: () => void }) {
  const [ajout, setAjout] = useState(false)
  const [occurrences, setOccurrences] = useState<Occurrence[]>([])
  const [jour, setJour] = useState('')
  const [type, setType] = useState<keyof typeof TYPES>('annulee')
  const [nouveauDebut, setNouveauDebut] = useState('')
  const [nouvelleFin, setNouvelleFin] = useState('')
  const [titre, setTitre] = useState('')
  const [statut, setStatut] = useState<Statut | ''>('')
  const [erreur, setErreur] = useState<string | null>(null)

  // Les occurrences des douze prochains mois, sans celles qui ont déjà une exception.
  useEffect(() => {
    if (!ajout) return
    const du = new Date()
    const au = new Date(du.getTime() + 360 * 86_400_000)
    api<Occurrence[]>('evenements', `/api/occurrences?du=${jourIso(du)}&au=${jourIso(au)}`)
      .then((o) => setOccurrences(o.filter((x) => x.evenement === evenement.id && x.jourSerie && !evenement.exceptions.some((ex) => ex.jour === x.jourSerie))))
      .catch(() => setOccurrences([]))
  }, [ajout, evenement.id, evenement.exceptions])

  async function agir(action: () => Promise<unknown>, apres?: () => void) {
    setErreur(null)
    try {
      await action()
      apres?.()
      recharger()
    } catch (err) {
      setErreur((err as ErreurApi).message)
    }
  }
  const ajouter = () => agir(() => api('evenements', `/api/evenements/${evenement.id}/exceptions`, {
    methode: 'POST',
    corps: { jour, type, nouveauDebut: nouveauDebut || null, nouvelleFin: nouvelleFin || null, titre: titre || null, statut: statut || null },
  }), () => { setAjout(false); setJour(''); setNouveauDebut(''); setNouvelleFin(''); setTitre(''); setStatut('') })

  return (
    <Stack spacing={1} sx={{ borderTop: '1px solid', borderTopColor: 'divider', pt: 1.5 }}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h3" sx={{ fontSize: '1rem', fontWeight: 600 }}>Exceptions</Typography>
        {!ajout && <Button size="small" startIcon={<Add />} onClick={() => setAjout(true)}>Ajouter</Button>}
      </Stack>
      {evenement.exceptions.length === 0 && !ajout && <Typography variant="body2" color="text.secondary">Aucune : toutes les occurrences suivent la règle.</Typography>}
      {evenement.exceptions.map((x) => (
        <Stack key={x.id} direction="row" sx={{ alignItems: 'center', gap: 1 }}>
          <Typography variant="body2" sx={{ flex: 1 }}>
            {dateFr(x.jour)} · {TYPES[x.type]}
            {x.type === 'deplacee' && ` au ${dateFr(x.nouveauDebut)}${x.nouvelleFin && x.nouvelleFin !== x.nouveauDebut ? ` → ${dateFr(x.nouvelleFin)}` : ''}`}
            {x.type === 'modifiee' && [x.titre, x.statut && STATUTS.find((s) => s.code === x.statut)?.libelle].filter(Boolean).map((t) => ` · ${t}`)}
          </Typography>
          <IconButton size="small" aria-label="Retirer l'exception" onClick={() => agir(() => api('evenements', `/api/exceptions/${x.id}`, { methode: 'DELETE' }))}><Close fontSize="small" /></IconButton>
        </Stack>
      ))}
      {ajout && (
        <Stack spacing={1.5}>
          <TextField select label="Occurrence concernée" value={jour} onChange={(x) => setJour(x.target.value)} size="small"
            helperText={occurrences.length ? undefined : 'Aucune occurrence disponible dans les douze prochains mois.'}>
            {occurrences.map((o) => <MenuItem key={o.jourSerie} value={o.jourSerie!}>{dateFr(o.debut)}{o.fin !== o.debut ? ` → ${dateFr(o.fin)}` : ''}</MenuItem>)}
          </TextField>
          <TextField select label="Ce qui change" value={type} onChange={(x) => setType(x.target.value as keyof typeof TYPES)} size="small">
            {Object.entries(TYPES).map(([k, l]) => <MenuItem key={k} value={k}>{l}</MenuItem>)}
          </TextField>
          {type === 'deplacee' && (
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <ChampDate libelle="Nouveau début" valeur={nouveauDebut} changer={(v) => { setNouveauDebut(v); if (!nouvelleFin || nouvelleFin < v) setNouvelleFin(v) }} requis />
              <ChampDate libelle="Nouvelle fin" valeur={nouvelleFin} changer={setNouvelleFin} />
            </Stack>
          )}
          {type === 'modifiee' && (
            <>
              <TextField label="Nouveau titre (facultatif)" value={titre} onChange={(x) => setTitre(x.target.value)} size="small" />
              <TextField select label="Nouveau statut (facultatif)" value={statut} onChange={(x) => setStatut(x.target.value as Statut | '')} size="small">
                <MenuItem value=""><em>Inchangé</em></MenuItem>
                {STATUTS.map((s) => <MenuItem key={s.code} value={s.code}>{s.libelle}</MenuItem>)}
              </TextField>
            </>
          )}
          {erreur && <Alert severity="error">{erreur}</Alert>}
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
            <Button size="small" onClick={() => setAjout(false)}>Annuler</Button>
            <Button size="small" variant="contained" disabled={!jour} onClick={ajouter}>Ajouter l'exception</Button>
          </Stack>
        </Stack>
      )}
      {!ajout && erreur && <Alert severity="error">{erreur}</Alert>}
    </Stack>
  )
}
