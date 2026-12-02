import Add from '@mui/icons-material/Add'
import Close from '@mui/icons-material/Close'
import Alert from '@mui/material/Alert'
import Autocomplete from '@mui/material/Autocomplete'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import Link from '@mui/material/Link'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link as LienRouteur } from 'react-router'
import { api, ErreurApi, peutEcrireFiches } from '../api/client'
import { nomComplet, type Famille, type LienFamille, type Personne } from '../api/types'
import { Section } from './Section'

/**
 * Famille d'un membre : les personnes de sa famille, et les membres dont il est de la famille.
 * Une personne de la famille d'un membre a le niveau « famille » pour les événements ; sans ce
 * lien, c'est un support ponctuel classique.
 */
export function BlocFamille({ personne }: { personne: string }) {
  const [famille, setFamille] = useState<Famille | null>(null)
  const [ouvert, setOuvert] = useState(false)
  const [sens, setSens] = useState<'famille' | 'familleDe'>('famille')  // famille : ajouter un membre de sa famille
  const [cherche, setCherche] = useState('')
  const [options, setOptions] = useState<Personne[]>([])
  const [choisie, setChoisie] = useState<Personne | null>(null)
  const [nature, setNature] = useState('')
  const [erreur, setErreur] = useState<string | null>(null)
  const peutEcrire = peutEcrireFiches()

  const charger = useCallback(() => {
    api<Famille>('membres', `/api/personnes/${personne}/famille`).then(setFamille).catch(() => setFamille(null))
  }, [personne])
  useEffect(charger, [charger])

  // Recherche de la personne à relier, après une courte pause dans la frappe.
  useEffect(() => {
    if (!ouvert || cherche.trim().length < 2) return
    const minuterie = setTimeout(() => {
      api<Personne[]>('membres', `/api/personnes?q=${encodeURIComponent(cherche.trim())}&itemsPerPage=15`)
        .then((r) => setOptions(r.filter((p) => p.id !== personne && p.type === 'personne'))).catch(() => setOptions([]))
    }, 300)
    return () => clearTimeout(minuterie)
  }, [cherche, ouvert, personne])

  if (!famille) return null

  async function ajouter(e: FormEvent) {
    e.preventDefault()
    if (!choisie) return
    setErreur(null)
    try {
      await api('membres', '/api/liens-famille', { methode: 'POST', corps: sens === 'famille'
        ? { personne: choisie.id, membre: personne, nature } : { personne, membre: choisie.id, nature } })
      setOuvert(false)
      charger()
    } catch (err) {
      setErreur((err as ErreurApi).message)
    }
  }

  async function retirer(lien: LienFamille) {
    try {
      await api('membres', `/api/liens-famille/${lien.id}`, { methode: 'DELETE' })
      charger()
    } catch (err) {
      setErreur((err as ErreurApi).message)
    }
  }

  const ligne = (l: LienFamille) => (
    <Stack key={l.id} direction="row" spacing={1} sx={{ alignItems: 'center', py: 0.3 }}>
      {l.nom
        ? <Link component={LienRouteur} to={`/personnes/${l.personne}`} color="secondary">{l.nom}</Link>
        : <Typography color="text.secondary" component="span">une personne hors de votre périmètre</Typography>}
      {l.nature && <Typography variant="body2" color="text.secondary">({l.nature})</Typography>}
      {peutEcrire && <IconButton size="small" aria-label="Retirer ce lien" onClick={() => retirer(l)}><Close fontSize="small" /></IconButton>}
    </Stack>
  )
  const vide = !famille.famille.length && !famille.familleDe.length

  return (
    <Section titre="Famille" action={peutEcrire && (
      <Button size="small" startIcon={<Add />} onClick={() => { setOuvert(true); setErreur(null); setChoisie(null); setCherche(''); setNature(''); setOptions([]) }}>Ajouter un lien</Button>
    )}>
      {vide && <Typography color="text.secondary">Aucun lien. Une personne de la famille d'un membre a le niveau « famille » pour les événements.</Typography>}
      {famille.familleDe.length > 0 && <><Typography variant="body2" color="text.secondary">De la famille de</Typography>{famille.familleDe.map(ligne)}</>}
      {famille.famille.length > 0 && <><Typography variant="body2" color="text.secondary" sx={{ mt: famille.familleDe.length ? 1 : 0 }}>Sa famille</Typography>{famille.famille.map(ligne)}</>}
      {erreur && !ouvert && <Alert severity="error" sx={{ mt: 1 }}>{erreur}</Alert>}

      <Dialog open={ouvert} onClose={() => setOuvert(false)} fullWidth maxWidth="xs">
        <form onSubmit={ajouter}>
          <DialogTitle>Ajouter un lien famille</DialogTitle>
          <DialogContent>
            <Stack spacing={2.2} sx={{ pt: 1 }}>
              <TextField select label="Cette personne" value={sens} onChange={(e) => setSens(e.target.value as typeof sens)}>
                <MenuItem value="famille">a pour famille…</MenuItem>
                <MenuItem value="familleDe">est de la famille de…</MenuItem>
              </TextField>
              <Autocomplete
                options={options} value={choisie} onChange={(_, p) => setChoisie(p)}
                inputValue={cherche} onInputChange={(_, v, raison) => { if (raison === 'input') setCherche(v) }}
                getOptionLabel={(p) => nomComplet(p)} filterOptions={(o) => o}
                noOptionsText={cherche.trim().length < 2 ? 'Tapez au moins deux lettres' : 'Personne introuvable'}
                renderInput={(p) => <TextField {...p} label="Personne" required />}
              />
              <TextField label="Nature du lien (facultatif)" placeholder="conjointe, fils…" value={nature} onChange={(e) => setNature(e.target.value)}
                slotProps={{ htmlInput: { maxLength: 60 } }} />
              {erreur && <Alert severity="error">{erreur}</Alert>}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOuvert(false)}>Annuler</Button>
            <Button type="submit" variant="contained" disabled={!choisie}>Ajouter</Button>
          </DialogActions>
        </form>
      </Dialog>
    </Section>
  )
}
