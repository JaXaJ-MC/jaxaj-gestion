import EditOutlined from '@mui/icons-material/EditOutlined'
import Palette from '@mui/icons-material/Palette'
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
import { useState, type FormEvent } from 'react'
import { Link as LienRouteur } from 'react-router'
import { aLeDroit, api, ErreurApi } from '../api/client'
import { useStructures } from '../api/structures'
import type { Structure } from '../api/types'
import { ascendants, descendants, parents } from '../arbre'
import { DialogueCouleurs } from '../composants/DialogueCouleurs'
import { Pastille } from '../composants/Pastille'
import { LigneHistorique, Section } from '../composants/Section'
import { couleursDe } from '../couleurs'
import { useTitre } from '../titre'

/**
 * Les organisations de l'annuaire (la mère, les chapitres, Productions) et de qui chacune dépend :
 * une autre organisation ou une fiche de club. Elles n'ont pas de fiche, c'est ici qu'on les rattache
 * à l'arbre. Administration seulement.
 */
export function Organisations() {
  useTitre('Organisations')
  const { structures, recharger } = useStructures()
  const [edition, setEdition] = useState<Structure | null>(null)
  const [choix, setChoix] = useState<Structure | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [coloration, setColoration] = useState<Structure | null>(null)

  if (!aLeDroit('membres', 'admin')) return <Alert severity="warning">Les organisations sont réservées à l'administration.</Alert>
  if (!structures) return <Box sx={{ display: 'grid', placeItems: 'center', py: 6 }}><CircularProgress /></Box>

  const parNom = new Map(structures.map((s) => [s.id, s]))
  const parent = parents(structures)
  const organisations = structures.filter((s) => s.origine === 'organisation')
  // Le choix exclut l'organisation elle-même et ses descendantes : ce serait une boucle.
  const candidates = edition ? structures.filter((s) => s.id !== edition.id && !descendants(edition.id, parent).includes(s.id) && s.statut === 'actif') : []

  async function enregistrer(e: FormEvent) {
    e.preventDefault()
    if (!edition) return
    setErreur(null)
    try {
      await api('membres', `/api/organisations/${edition.id}/depend-de`, { methode: 'PATCH', corps: { dependDe: choix?.id ?? null } })
      setEdition(null)
      recharger()
    } catch (err) {
      setErreur((err as ErreurApi).message)
    }
  }

  const chaine = (id: string) => ascendants(id, parent).map((a) => parNom.get(a)).filter((s): s is Structure => !!s)

  return (
    <Stack spacing={2}>
      <Typography variant="h1">Organisations</Typography>
      <Typography color="text.secondary">
        La mère, les chapitres et Productions n'ont pas de fiche : c'est ici qu'on dit de qui chacune dépend, par exemple la mère d'un MC au-dessus d'elle. Les clubs et associations se rattachent depuis leur fiche. Sans « dépend de », l'organisation est un sommet de l'arbre.
      </Typography>
      <Section titre="JaXaJ">
        {organisations.map((o) => {
          const au_dessus = chaine(o.id)
          return (
            <LigneHistorique key={o.id} enCours={false}>
              <Pastille couleurs={couleursDe(o.id, structures).couleurs} liseret={couleursDe(o.id, structures).liseret} />
              <Typography sx={{ fontWeight: 600, minWidth: 150 }}>{o.nom}</Typography>
              <Typography variant="body2" color="text.secondary" component="span">
                {au_dessus.length
                  ? <>dépend de {au_dessus.map((s, i) => (
                    <span key={s.id}>{i > 0 && ' › '}{s.origine === 'fiche'
                      ? <Link component={LienRouteur} to={`/personnes/${s.id}`} color="secondary">{s.nom}</Link> : s.nom}</span>
                  ))}</>
                  : 'sommet : ne dépend de personne'}
              </Typography>
              <IconButton size="small" aria-label={`Couleurs de ${o.nom}`} sx={{ ml: 'auto !important' }} onClick={() => setColoration(o)}>
                <Palette fontSize="small" />
              </IconButton>
              <IconButton size="small" aria-label={`Modifier de qui dépend ${o.nom}`}
                onClick={() => { setEdition(o); setChoix(o.dependDe ? parNom.get(o.dependDe) ?? null : null); setErreur(null) }}>
                <EditOutlined fontSize="small" />
              </IconButton>
            </LigneHistorique>
          )
        })}
      </Section>

      {coloration && <DialogueCouleurs id={coloration.id} nom={coloration.nom} couleurs={coloration.couleurs} texte={coloration.couleurTexte} liseret={coloration.couleurLiseret}
        heritees={couleursDe(coloration.id, structures).couleurs} fermer={() => setColoration(null)} apres={recharger} />}

      <Dialog open={!!edition} onClose={() => setEdition(null)} fullWidth maxWidth="xs">
        <form onSubmit={enregistrer}>
          <DialogTitle>{edition?.nom}</DialogTitle>
          <DialogContent>
            <Stack spacing={2.2} sx={{ pt: 1 }}>
              <Autocomplete options={candidates} value={choix} onChange={(_, s) => setChoix(s)} getOptionLabel={(s) => s.nom}
                groupBy={(s) => (s.origine === 'organisation' ? 'JaXaJ' : 'Clubs et associations')} noOptionsText="Aucune structure"
                renderInput={(p) => <TextField {...p} label="Dépend de" helperText="Vide : sommet. Une organisation ne peut pas dépendre d'une de ses descendantes." />} />
              {erreur && <Alert severity="error">{erreur}</Alert>}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setEdition(null)}>Annuler</Button>
            <Button type="submit" variant="contained">Enregistrer</Button>
          </DialogActions>
        </form>
      </Dialog>
    </Stack>
  )
}
