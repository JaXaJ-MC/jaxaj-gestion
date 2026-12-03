import Add from '@mui/icons-material/Add'
import Close from '@mui/icons-material/Close'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import FormControlLabel from '@mui/material/FormControlLabel'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import Switch from '@mui/material/Switch'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import { useState, type FormEvent } from 'react'
import { api, ErreurApi } from '../api/client'
import { rafraichirStructuresPartagees } from '../api/structures'
import { texteSur } from '../couleurs'
import { EtiquetteOrganisateur } from './Pastille'

const MAX = 4

/**
 * Les couleurs d'une structure : la principale, jusqu'à trois bandes, et la couleur du texte posé dessus.
 * `heritees` : ce qu'elle prend aujourd'hui de ce dont elle dépend, montré quand elle n'a pas de couleur propre.
 */
export function DialogueCouleurs({ id, nom, couleurs, texte, liseret, heritees, fermer, apres }: {
  id: string, nom: string, couleurs: string[], texte: string | null, liseret: string | null, heritees: string[], fermer: () => void, apres: () => void
}) {
  const [liste, setListe] = useState<string[]>(couleurs)
  const [choixTexte, setChoixTexte] = useState<'auto' | 'noir' | 'blanc' | 'perso'>(
    !texte ? 'auto' : texte === '#000000' ? 'noir' : texte === '#FFFFFF' ? 'blanc' : 'perso')
  const [texteHex, setTexteHex] = useState(texte ?? '#FF0000')
  const [avecLiseret, setAvecLiseret] = useState(!!liseret)
  const [liseretHex, setLiseretHex] = useState(liseret ?? '#FF0000')
  const [erreur, setErreur] = useState<string | null>(null)
  const majuscules = (c: string) => c.toUpperCase()
  const texteChoisi = choixTexte === 'noir' ? '#000000' : choixTexte === 'blanc' ? '#FFFFFF' : choixTexte === 'perso' ? texteHex.toUpperCase() : null

  async function enregistrer(e: FormEvent) {
    e.preventDefault()
    setErreur(null)
    try {
      await api('membres', `/api/structures/${id}/couleurs`, { methode: 'PUT', corps: { couleurs: liste.map(majuscules), texte: liste.length ? texteChoisi : null, liseret: liste.length && avecLiseret ? liseretHex.toUpperCase() : null } })
      apres()
      rafraichirStructuresPartagees()
      fermer()
    } catch (err) {
      setErreur((err as ErreurApi).message)
    }
  }

  return (
    <Dialog open onClose={fermer} fullWidth maxWidth="xs">
      <form onSubmit={enregistrer}>
        <DialogTitle>Couleurs · {nom}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Typography variant="body2" color="text.secondary">
              La première couleur est la principale ; les suivantes forment des bandes (le Béarn : jaune, avec des bandes rouge et bleue).
              {!liste.length && heritees.length > 0 && ' Sans couleur propre, cette structure prend celles dont elle dépend.'}
            </Typography>
            {liste.map((c, i) => (
              <Stack key={i} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <input type="color" value={c} aria-label={i === 0 ? 'Couleur principale' : `Bande ${i}`}
                  onChange={(e) => setListe(liste.map((x, j) => (j === i ? e.target.value : x)))} style={{ width: 56, height: 36, border: 'none', background: 'none' }} />
                <Typography sx={{ flex: 1 }}>{i === 0 ? 'Couleur principale' : `Bande ${i}`} · {majuscules(c)}</Typography>
                <IconButton size="small" aria-label="Retirer cette couleur" onClick={() => setListe(liste.filter((_, j) => j !== i))}><Close fontSize="small" /></IconButton>
              </Stack>
            ))}
            {liste.length < MAX && (
              <Button startIcon={<Add />} onClick={() => setListe([...liste, liste.length ? '#FFFFFF' : '#4CC38A'])} sx={{ alignSelf: 'flex-start' }}>
                {liste.length ? 'Ajouter une bande' : 'Choisir une couleur'}
              </Button>
            )}
            {liste.length > 0 && (
              <>
                <Stack spacing={0.5}>
                  <Typography variant="body2" color="text.secondary">Couleur du texte</Typography>
                  <ToggleButtonGroup exclusive size="small" value={choixTexte} onChange={(_, v) => v && setChoixTexte(v)}>
                    <ToggleButton value="auto">Automatique</ToggleButton>
                    <ToggleButton value="noir">Noir</ToggleButton>
                    <ToggleButton value="blanc">Blanc</ToggleButton>
                    <ToggleButton value="perso">Personnalisée</ToggleButton>
                  </ToggleButtonGroup>
                  {choixTexte === 'perso' && (
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <input type="color" value={texteHex} aria-label="Couleur du texte" onChange={(e) => setTexteHex(e.target.value)} style={{ width: 56, height: 36, border: 'none', background: 'none' }} />
                      <Typography variant="body2" color="text.secondary">{texteHex.toUpperCase()}</Typography>
                    </Stack>
                  )}
                </Stack>
                <Stack spacing={0.5}>
                  <FormControlLabel control={<Switch checked={avecLiseret} onChange={(e) => setAvecLiseret(e.target.checked)} />} label="Liseré (contour)" />
                  {avecLiseret && (
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <input type="color" value={liseretHex} aria-label="Couleur du liseré" onChange={(e) => setLiseretHex(e.target.value)} style={{ width: 56, height: 36, border: 'none', background: 'none' }} />
                      <Typography variant="body2" color="text.secondary">{liseretHex.toUpperCase()}</Typography>
                    </Stack>
                  )}
                </Stack>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Typography variant="body2" color="text.secondary">Aperçu</Typography>
                  <EtiquetteOrganisateur nom={nom} couleurs={liste.map(majuscules)} texte={texteChoisi ?? texteSur(liste[0])} liseret={avecLiseret ? liseretHex.toUpperCase() : null} />
                </Stack>
              </>
            )}
            {erreur && <Alert severity="error">{erreur}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={fermer}>Annuler</Button>
          <Button type="submit" variant="contained">Enregistrer</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
