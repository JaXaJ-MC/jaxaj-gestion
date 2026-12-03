import Add from '@mui/icons-material/Add'
import Alert from '@mui/material/Alert'
import Autocomplete from '@mui/material/Autocomplete'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import FormControlLabel from '@mui/material/FormControlLabel'
import Link from '@mui/material/Link'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useEffect, useState, type FormEvent } from 'react'
import { api, ErreurApi } from '../../api/client'
import { NIVEAUX_CALENDRIER, useCalendriers, useCategories, type Calendrier, type Niveau, type Occurrence } from '../../api/evenements'
import { useGroupes } from '../../api/groupes'
import { useStructures } from '../../api/structures'
import { SOUS_TYPES, dateFr, type SousType } from '../../api/types'
import { Section } from '../../composants/Section'

const anneeCourante = new Date().getFullYear()
// À partir de septembre, on prépare le calendrier de l'année suivante.
const anneeParDefaut = anneeCourante + (new Date().getMonth() >= 8 ? 1 : 0)
const slugDe = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
const resume = (c: Calendrier, nom: (id: string) => string, groupes: Map<string, string>) => {
  const d = c.definition
  const morceaux = [
    d.organisateurs?.length ? `organisés par ${d.organisateurs.map((o) => nom(o.id) + (o.descendants ? ' et ses dépendants' : '')).join(', ')}` : null,
    d.groupes?.length ? `groupe ${d.groupes.map((g) => groupes.get(g) ?? '…').join(', ')}` : null,
    d.sousTypes?.length ? d.sousTypes.map((t) => SOUS_TYPES[t as SousType] ?? t).join(', ') : null,
    d.categories?.length ? `catégories ${d.categories.join(', ')}` : null,
    d.sansMensuels ? 'sans les rendez-vous mensuels' : null,
    d.niveau ? `niveau ${NIVEAUX_CALENDRIER.find((n) => n.code === d.niveau)?.libelle.split(' :')[0].toLowerCase()}` : null,
  ].filter(Boolean)
  return morceaux.length ? morceaux.join(' · ') : 'tous les événements publics'  // sans niveau : public
}

/** Les calendriers : des filtres enregistrés sur les événements publics, chacun avec son adresse. */
export function Calendriers() {
  const { liste, recharger } = useCalendriers()
  const { structures } = useStructures()
  const { groupes } = useGroupes()
  const { liste: categories } = useCategories()
  const [edition, setEdition] = useState<Calendrier | 'nouveau' | null>(null)
  const nom = (id: string) => structures?.find((s) => s.id === id)?.nom ?? '…'
  const nomsGroupes = new Map((groupes ?? []).map((g) => [g.id, g.nom]))

  return (
    <Section titre="Calendriers" action={<Button size="small" startIcon={<Add />} onClick={() => setEdition('nouveau')}>Nouveau calendrier</Button>}>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        Un calendrier est un filtre sur les événements : les critères d'un même type s'additionnent, les types se combinent. Il ne montre que les événements publics.
      </Typography>
      {!liste && <Box sx={{ display: 'grid', placeItems: 'center', py: 4 }}><CircularProgress /></Box>}
      {liste?.length === 0 && <Typography color="text.secondary">Aucun calendrier.</Typography>}
      {liste?.map((c) => (
        <Stack key={c.id} onClick={() => setEdition(c)} sx={{ py: 1.1, cursor: 'pointer', gap: 0.3, '& + &': { borderTop: '1px solid', borderTopColor: 'divider' } }}>
          <Stack direction="row" sx={{ gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
            <Typography sx={{ fontWeight: 600 }}>{c.titre}</Typography>
            <Typography variant="body2" color="text.secondary">/{c.slug}</Typography>
            {c.acces === 'lien' && <Chip size="small" color="warning" label="par lien secret" />}
          </Stack>
          <Typography variant="body2" color="text.secondary">{resume(c, nom, nomsGroupes)}</Typography>
        </Stack>
      ))}
      {edition && <FormulaireCalendrier calendrier={edition === 'nouveau' ? null : edition} fermer={() => setEdition(null)} recharger={recharger}
        categories={(categories ?? []).map((c) => c.code)} />}
    </Section>
  )
}

function FormulaireCalendrier({ calendrier, fermer, recharger, categories }: {
  calendrier: Calendrier | null, fermer: () => void, recharger: () => void, categories: string[]
}) {
  const { structures } = useStructures()
  const { groupes } = useGroupes()
  const c = calendrier
  const [titre, setTitre] = useState(c?.titre ?? '')
  const [slug, setSlug] = useState(c?.slug ?? '')
  const [slugModifie, setSlugModifie] = useState(!!c)
  const [acces, setAcces] = useState<'public' | 'lien'>(c?.acces ?? 'public')
  const [orgs, setOrgs] = useState(c?.definition.organisateurs ?? [])
  const [groupesChoisis, setGroupesChoisis] = useState(c?.definition.groupes ?? [])
  const [sousTypes, setSousTypes] = useState(c?.definition.sousTypes ?? [])
  const [cats, setCats] = useState(c?.definition.categories ?? [])
  const [niveau, setNiveau] = useState<Niveau>(c?.definition.niveau ?? 'public')
  const [sansMensuels, setSansMensuels] = useState(!!c?.definition.sansMensuels)
  const [erreur, setErreur] = useState<string | null>(null)
  const [confirmer, setConfirmer] = useState(false)
  const [apercu, setApercu] = useState<Occurrence[] | null>(null)
  const [annee, setAnnee] = useState(anneeParDefaut)

  // Aperçu de l'année : ce que le calendrier enregistré retient (pas celui en cours de saisie).
  useEffect(() => {
    if (!c) return
    api<Occurrence[]>('evenements', `/api/calendriers/${c.id}/occurrences?annee=${annee}`).then(setApercu).catch(() => setApercu([]))
  }, [c, annee])

  const parId = new Map((structures ?? []).map((s) => [s.id, s]))
  async function agir(action: () => Promise<unknown>) {
    setErreur(null)
    try {
      await action()
      recharger()
      fermer()
    } catch (e) {
      setErreur((e as ErreurApi).message)
    }
  }
  const enregistrer = (e: FormEvent) => {
    e.preventDefault()
    const corps = { titre, slug, acces, definition: {
      ...(orgs.length ? { organisateurs: orgs } : {}), ...(groupesChoisis.length ? { groupes: groupesChoisis } : {}),
      ...(sousTypes.length ? { sousTypes } : {}), ...(cats.length ? { categories: cats } : {}),
      ...(acces === 'lien' && niveau !== 'public' ? { niveau } : {}), ...(sansMensuels ? { sansMensuels: true } : {}),
    } }
    agir(() => c ? api('evenements', `/api/calendriers/${c.id}`, { methode: 'PATCH', corps }) : api('evenements', '/api/calendriers', { methode: 'POST', corps }))
  }
  const adresse = c ? `${location.origin}/calendrier/${annee}/${c.slug}/calendrier.png${c.acces === 'lien' && c.jeton ? `?jeton=${c.jeton}` : ''}` : null
  const titres = apercu ? [...new Set(apercu.filter((o) => o.statut !== 'annule').map((o) => o.titre))] : []

  return (
    <Dialog open onClose={fermer} fullWidth maxWidth="sm">
      <form onSubmit={enregistrer}>
        <DialogTitle>{c ? 'Modifier le calendrier' : 'Nouveau calendrier'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.2} sx={{ pt: 1 }}>
            <TextField label="Titre" value={titre} required autoFocus slotProps={{ htmlInput: { maxLength: 150 } }}
              helperText={`Le titre de l'image, l'année ajoutée : « ${titre || 'Calendrier JaXaJ MC Béarn'} ${annee} »`}
              onChange={(x) => { setTitre(x.target.value); if (!slugModifie) setSlug(slugDe(x.target.value)) }} />
            <TextField label="Adresse (identifiant)" value={slug} required onChange={(x) => { setSlug(x.target.value); setSlugModifie(true) }}
              helperText={c ? 'Attention : la changer casse les adresses déjà diffusées.' : 'Lettres minuscules, chiffres et tirets.'} />
            <TextField select label="Accès" value={acces} onChange={(x) => { setAcces(x.target.value as 'public' | 'lien'); if (x.target.value === 'public') setNiveau('public') }}
              helperText={acces === 'lien' ? 'Adresse secrète : sans le secret, le calendrier n\'existe pas, et il n\'est pas listé.' : 'Adresse ouverte, listée avec les autres calendriers publics.'}>
              <MenuItem value="public">Public</MenuItem>
              <MenuItem value="lien">Par lien secret</MenuItem>
            </TextField>

            {c && (
              <Stack spacing={0.5} sx={{ bgcolor: 'action.hover', borderRadius: 2, p: 1.5 }}>
                <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
                  <Typography variant="subtitle2">Aperçu en</Typography>
                  {[anneeCourante, anneeCourante + 1].map((a) => <Chip key={a} size="small" label={a} color={a === annee ? 'primary' : 'default'} onClick={() => { setApercu(null); setAnnee(a) }} />)}
                </Stack>
                {!apercu && <CircularProgress size={18} />}
                {apercu && <Typography variant="body2" color="text.secondary">
                  {titres.length} événement{titres.length > 1 ? 's' : ''}, {apercu.filter((o) => o.statut !== 'annule').length} occurrence{apercu.filter((o) => o.statut !== 'annule').length > 1 ? 's' : ''}
                  {titres.length ? ` : ${titres.join(', ')}` : ''}. {apercu[0] && `Premier : ${dateFr(apercu[0].debut)}.`}
                  {' '}(Reflète le calendrier enregistré.)
                </Typography>}
                {adresse && <Link href={adresse} target="_blank" rel="noopener" variant="body2">Voir l'image du calendrier{c?.acces === 'lien' ? ' (adresse secrète)' : ''}</Link>}
              </Stack>
            )}
            <TextField select label="Niveau des événements montrés" value={niveau} onChange={(x) => setNiveau(x.target.value as Niveau)}
              helperText={acces === 'public'
                ? 'Une adresse ouverte ne montre que les événements publics. Pour montrer aussi des événements réservés, choisissez « Par lien secret ».'
                : 'Un calendrier « Support » montre les événements réservés aux supports, à la famille, et les publics ; « Full patch » montre tout.'}>
              {NIVEAUX_CALENDRIER.map((n) => <MenuItem key={n.code} value={n.code} disabled={acces === 'public' && n.code !== 'public'}>{n.libelle}</MenuItem>)}
            </TextField>
            <Typography variant="subtitle2" sx={{ pt: 0.5 }}>Ce que le calendrier montre (vide = tout)</Typography>
            <Autocomplete multiple options={(structures ?? []).filter((s) => s.statut === 'actif')} value={orgs.map((o) => parId.get(o.id)).filter((s) => !!s)}
              onChange={(_, v) => setOrgs(v.map((s) => ({ id: s.id, descendants: orgs.find((o) => o.id === s.id)?.descendants ?? false })))}
              getOptionLabel={(s) => s.nom} isOptionEqualToValue={(a, b) => a.id === b.id}
              groupBy={(s) => (s.origine === 'organisation' ? 'JaXaJ' : 'Clubs et associations')}
              renderInput={(p) => <TextField {...p} label="Organisés par" />} />
            {orgs.length > 0 && (
              <Stack sx={{ pl: 1, mt: '-8px !important' }}>
                {orgs.map((o) => (
                  <FormControlLabel key={o.id} label={<Typography variant="body2">{parId.get(o.id)?.nom ?? '…'} : inclure aussi ce qui en dépend</Typography>}
                    control={<Checkbox size="small" checked={o.descendants} onChange={(x) => setOrgs(orgs.map((y) => (y.id === o.id ? { ...y, descendants: x.target.checked } : y)))} />} />
                ))}
              </Stack>
            )}
            <Autocomplete multiple options={groupes ?? []} value={(groupes ?? []).filter((g) => groupesChoisis.includes(g.id))}
              onChange={(_, v) => setGroupesChoisis(v.map((g) => g.id))} getOptionLabel={(g) => g.nom} isOptionEqualToValue={(a, b) => a.id === b.id}
              renderInput={(p) => <TextField {...p} label="Organisateur membre du groupe (alliance)" />} />
            <Autocomplete multiple options={Object.keys(SOUS_TYPES) as SousType[]} value={sousTypes as SousType[]} onChange={(_, v) => setSousTypes(v)}
              getOptionLabel={(t) => SOUS_TYPES[t]} renderInput={(p) => <TextField {...p} label="Type d'organisateur" />} />
            <FormControlLabel label="Sans les rendez-vous mensuels (ouvertures mensuelles…)"
              control={<Checkbox checked={sansMensuels} onChange={(x) => setSansMensuels(x.target.checked)} />} />
            <Autocomplete multiple options={categories} value={cats} onChange={(_, v) => setCats(v)} renderInput={(p) => <TextField {...p} label="Catégories" />} />

            {confirmer && c && (
              <Alert severity="warning" action={<Button color="inherit" size="small" onClick={() => agir(() => api('evenements', `/api/calendriers/${c.id}`, { methode: 'DELETE' }))}>Supprimer</Button>}>
                Supprimer ce calendrier ? Les adresses déjà diffusées cesseront de fonctionner.
              </Alert>
            )}
            {erreur && <Alert severity="error">{erreur}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          {c && !confirmer && <Button color="error" onClick={() => setConfirmer(true)} sx={{ mr: 'auto' }}>Supprimer…</Button>}
          <Button onClick={fermer}>Annuler</Button>
          <Button type="submit" variant="contained" disabled={!titre.trim() || !slug.trim()}>Enregistrer</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
