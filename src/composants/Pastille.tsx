import Box from '@mui/material/Box'
import { texteSur } from '../couleurs'

/** La marque d'un organisateur : sa couleur principale, avec ses bandes à droite (comme sur l'image du calendrier). */
export function Pastille({ couleurs, liseret, taille = 16 }: { couleurs: string[], liseret?: string | null, taille?: number }) {
  if (!couleurs.length) return null
  const bandes = couleurs.slice(1)
  const bande = Math.round(taille * 0.22)
  return (
    <Box component="span" aria-hidden="true" sx={{
      display: 'inline-flex', width: taille, height: taille, borderRadius: '4px', overflow: 'hidden', flex: 'none',
      bgcolor: couleurs[0], boxShadow: liseret ? `inset 0 0 0 2px ${liseret}` : 'inset 0 0 0 1px rgba(255,255,255,.25)', justifyContent: 'flex-end',
    }}>
      {bandes.map((c) => <Box component="span" key={c} sx={{ width: bande, height: '100%', bgcolor: c }} />)}
    </Box>
  )
}

/** Nom d'un organisateur dans ses couleurs : fond principal, bandes à droite, texte de la couleur choisie. */
export function EtiquetteOrganisateur({ nom, couleurs, texte, liseret, principal = true }: { nom: string, couleurs: string[], texte?: string | null, liseret?: string | null, principal?: boolean }) {
  if (!couleurs.length) {
    return <Box component="span" sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, px: 0.9, py: 0.1, fontSize: '0.8125rem', opacity: principal ? 1 : 0.8 }}>{nom}</Box>
  }
  const bandes = couleurs.slice(1)
  return (
    <Box component="span" sx={{
      display: 'inline-flex', alignItems: 'stretch', borderRadius: 1, overflow: 'hidden', fontSize: '0.8125rem', lineHeight: 1.5,
      bgcolor: couleurs[0], color: texte || texteSur(couleurs[0]), opacity: principal ? 1 : 0.85,
      ...(liseret ? { boxShadow: `inset 0 0 0 2px ${liseret}` } : {}),
    }}>
      <Box component="span" sx={{ px: 0.9, py: 0.1, fontWeight: principal ? 600 : 400 }}>{nom}</Box>
      {bandes.map((c) => <Box component="span" key={c} sx={{ width: 7, bgcolor: c }} />)}
    </Box>
  )
}
