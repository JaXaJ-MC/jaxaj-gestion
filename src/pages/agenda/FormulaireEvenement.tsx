import Alert from '@mui/material/Alert'
import Autocomplete from '@mui/material/Autocomplete'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import { useState, type FormEvent } from 'react'
import { api, ErreurApi } from '../../api/client'
import { NIVEAUX, STATUTS, useCategories, useLieux, type Evenement, type Niveau, type Statut } from '../../api/evenements'
import { useStructures } from '../../api/structures'
import type { Structure } from '../../api/types'
import { ChampDate } from '../../composants/ChampDate'
import { Pastille } from '../../composants/Pastille'
import { couleursDe } from '../../couleurs'
import { Exceptions } from './Exceptions'

/** Saisie d'un événement : unique (dates) ou série (règle de récurrence). */
export function FormulaireEvenement({ evenement, fermer, recharger }: { evenement: Evenement | null, fermer: () => void, recharger: () => void }) {
  const { structures } = useStructures()
  const { liste: lieux } = useLieux()
  const { liste: categories } = useCategories()
  const e = evenement
  const [titre, setTitre] = useState(e?.titre ?? '')
  const [description, setDescription] = useState(e?.description ?? '')
  const [serie, setSerie] = useState(!!e?.regle)
  const [debut, setDebut] = useState(e?.debut ?? '')
  const [fin, setFin] = useState(e?.fin ?? '')
  const [regle, setRegle] = useState(e?.regle ?? '')
  const [valideDu, setValideDu] = useState(e?.valideDu ?? '')
  const [valideAu, setValideAu] = useState(e?.valideAu ?? '')
  const [lieu, setLieu] = useState(e?.lieu?.id ?? '')
  const [categorie, setCategorie] = useState(e?.categorie ?? '')
  const [statut, setStatut] = useState<Statut>(e?.statut ?? 'confirme')
  const [niveau, setNiveau] = useState<Niveau>(e?.ouvertJusqua ?? 'public')
  const [lien, setLien] = useState(e?.lienInscription ?? '')
  // Le premier organisateur choisi est le principal.
  const [orgIds, setOrgIds] = useState<string[]>(e?.organisateurs.map((o) => o.entite) ?? [])
  const [erreur, setErreur] = useState<string | null>(null)
  const [confirmer, setConfirmer] = useState(false)

  const parId = new Map((structures ?? []).map((s) => [s.id, s]))
  // Un organisateur connu de l'événement mais pas (encore) chargé dans la liste garde son nom.
  const choisies: Structure[] = orgIds.map((id) => parId.get(id) ?? { id, nom: e?.organisateurs.find((o) => o.entite === id)?.nom ?? '…', origine: 'fiche', sousType: null, dependDe: null, statut: 'actif', couleurs: [], couleurTexte: null, couleurLiseret: null })

  async function agir(action: () => Promise<unknown>) {
    setErreur(null)
    try {
      await action()
      recharger()
      fermer()
    } catch (err) {
      setErreur((err as ErreurApi).message)
    }
  }
  const enregistrer = (ev: FormEvent) => {
    ev.preventDefault()
    const corps = {
      titre, description: description || null,
      debut: serie ? null : debut || null, fin: serie ? null : fin || null,
      regle: serie ? regle : null, valideDu: serie ? valideDu || null : null, valideAu: serie ? valideAu || null : null,
      lieu: lieu || null, categorie: categorie || null, statut, ouvertJusqua: niveau, lienInscription: lien || null,
      organisateurs: orgIds.map((id, i) => ({ entite: id, principal: i === 0 })),
    }
    agir(() => e
      ? api('evenements', `/api/evenements/${e.id}`, { methode: 'PATCH', corps })
      : api('evenements', '/api/evenements', { methode: 'POST', corps }))
  }

  return (
    <Dialog open onClose={fermer} fullWidth maxWidth="sm">
      <form onSubmit={enregistrer}>
        <DialogTitle>{e ? 'Modifier l\'événement' : 'Nouvel événement'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.2} sx={{ pt: 1 }}>
            <TextField label="Titre" value={titre} onChange={(x) => setTitre(x.target.value)} required autoFocus slotProps={{ htmlInput: { maxLength: 200 } }} />
            <Autocomplete multiple options={(structures ?? []).filter((s) => s.statut === 'actif')} value={choisies}
              onChange={(_, v) => setOrgIds(v.map((s) => s.id))} getOptionLabel={(s) => s.nom} isOptionEqualToValue={(a, b) => a.id === b.id}
              groupBy={(s) => (s.origine === 'organisation' ? 'JaXaJ' : 'Clubs et associations')} noOptionsText="Aucune structure"
              renderOption={(p, s) => <li {...p} key={s.id}><Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}><Pastille couleurs={couleursDe(s.id, structures ?? []).couleurs} liseret={couleursDe(s.id, structures ?? []).liseret} /><span>{s.nom}</span></Stack></li>}
              renderInput={(p) => <TextField {...p} label="Organisateurs" required={!orgIds.length} helperText="Le premier choisi est l'organisateur principal." />} />

            <ToggleButtonGroup exclusive size="small" value={serie ? 'serie' : 'unique'} onChange={(_, v) => v && setSerie(v === 'serie')}>
              <ToggleButton value="unique">Événement unique</ToggleButton>
              <ToggleButton value="serie">Série (récurrent)</ToggleButton>
            </ToggleButtonGroup>
            {!serie && (
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                <ChampDate libelle="Début" valeur={debut} changer={(v) => { setDebut(v); if (!fin || fin < v) setFin(v) }} requis />
                <ChampDate libelle="Fin (incluse)" valeur={fin} changer={setFin} />
              </Stack>
            )}
            {serie && (
              <>
                <TextField label="Règle de récurrence" value={regle} onChange={(x) => setRegle(x.target.value)} required
                  placeholder="2e vendredi" helperText="Par exemple : 2e vendredi · dernier vendredi sauf juillet, août · chaque mardi · dernier samedi de janvier · 2e week-end de janvier · 13 mars." />
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                  <ChampDate libelle="Valable depuis (facultatif)" valeur={valideDu} changer={setValideDu} />
                  <ChampDate libelle="Valable jusqu'au (facultatif)" valeur={valideAu} changer={setValideAu} />
                </Stack>
              </>
            )}

            <Autocomplete options={lieux ?? []} value={(lieux ?? []).find((l) => l.id === lieu) ?? null} onChange={(_, v) => setLieu(v?.id ?? '')}
              getOptionLabel={(l) => (l.commune ? `${l.nom} · ${l.commune}` : l.nom)} noOptionsText="Aucun lieu : créez-le dans l'onglet Lieux"
              renderInput={(p) => <TextField {...p} label="Lieu" />} />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <TextField select fullWidth label="Catégorie" value={categorie} onChange={(x) => setCategorie(x.target.value)}>
                <MenuItem value=""><em>Aucune</em></MenuItem>
                {(categories ?? []).map((c) => <MenuItem key={c.code} value={c.code}>{c.libelle}</MenuItem>)}
              </TextField>
              <TextField select fullWidth label="Statut" value={statut} onChange={(x) => setStatut(x.target.value as Statut)}>
                {STATUTS.map((s) => <MenuItem key={s.code} value={s.code}>{s.libelle}</MenuItem>)}
              </TextField>
            </Stack>
            <TextField select label="Qui peut le voir" value={niveau} onChange={(x) => setNiveau(x.target.value as Niveau)}
              helperText="Les calendriers publics ne montrent que les événements publics. Réserver n'est possible que pour JaXaJ et ses chapitres.">
              {NIVEAUX.map((n) => <MenuItem key={n.code} value={n.code}>{n.libelle}</MenuItem>)}
            </TextField>
            <TextField label="Lien d'inscription (facultatif)" value={lien} onChange={(x) => setLien(x.target.value)} placeholder="https://…" />
            <TextField label="Description (facultatif)" value={description} onChange={(x) => setDescription(x.target.value)} multiline minRows={2} />

            {e?.regle && <Exceptions evenement={e} recharger={recharger} />}
            {e?.source && <Typography variant="caption" color="text.secondary">Importé de la source « {e.source} » : une réimportation signale les modifications faites ici.</Typography>}
            {confirmer && e && (
              <Alert severity="warning" action={<Button color="inherit" size="small" onClick={() => agir(() => api('evenements', `/api/evenements/${e.id}`, { methode: 'DELETE' }))}>Supprimer</Button>}>
                Supprimer définitivement cet événement ?
              </Alert>
            )}
            {erreur && <Alert severity="error">{erreur}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          {e && !confirmer && <Button color="error" onClick={() => setConfirmer(true)} sx={{ mr: 'auto' }}>Supprimer…</Button>}
          <Button onClick={fermer}>Annuler</Button>
          <Button type="submit" variant="contained" disabled={!titre.trim() || !orgIds.length}>Enregistrer</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
