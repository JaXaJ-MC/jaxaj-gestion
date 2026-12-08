import Box from '@mui/material/Box'

// Lauburu (croix basque) : quatre têtes en virgule, tournées d'un quart de tour.
export function Lauburu({ taille = 16, couleur = 'currentColor' }: { taille?: number, couleur?: string }) {
  const tete = 'M0 0 A1 1 0 0 1 0 -2 A0.5 0.5 0 0 1 0 -1 A0.5 0.5 0 0 0 0 0 Z'
  return (
    <svg width={taille} height={taille} viewBox="-2.1 -2.1 4.2 4.2" aria-hidden="true">
      {[0, 90, 180, 270].map((a) => <path key={a} d={tete} fill={couleur} transform={`rotate(${a})`} />)}
    </svg>
  )
}

// Logo du club (JaXaJ MC, blanc, avec les bonnets de joker) : fichier de public/, à poser sur un fond sombre.
// Les sources dessinées sont dans design/.
export function Logo({ hauteur = 40, largeur }: { hauteur?: number | { xs: number, sm: number }, largeur?: string }) {
  // Soit une hauteur fixe, soit une largeur (en % du conteneur) : la hauteur suit alors les proportions du dessin.
  return <Box component="img" src="/logo-jaxaj-mc.svg" alt="JaXaJ MC"
    sx={largeur ? { width: largeur, height: 'auto', display: 'block' } : { height: hauteur, width: 'auto', display: 'block' }} />
}
