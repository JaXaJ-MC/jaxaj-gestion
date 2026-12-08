import AccountCircle from '@mui/icons-material/AccountCircle'
import Apps from '@mui/icons-material/Apps'
import EventIcon from '@mui/icons-material/Event'
import Groups from '@mui/icons-material/Groups'
import PersonAdd from '@mui/icons-material/PersonAdd'
import AppBar from '@mui/material/AppBar'
import Box from '@mui/material/Box'
import ButtonBase from '@mui/material/ButtonBase'
import Button from '@mui/material/Button'
import Container from '@mui/material/Container'
import IconButton from '@mui/material/IconButton'
import Popover from '@mui/material/Popover'
import Typography from '@mui/material/Typography'
import ListItemText from '@mui/material/ListItemText'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Toolbar from '@mui/material/Toolbar'
import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { deconnexion } from '../api/client'
import { useSession } from '../api/session'
import { CHARTE } from '../theme'
import { Logo } from './Embleme'

/** Applications de l'outil de gestion, affichées en grille ; celles pas encore faites sont grisées. */
const APPLICATIONS = [
  { cle: 'membres', nom: 'Membres', chemin: '/', pret: true, icone: <Groups />, couleur: CHARTE.jokerVert },
  { cle: 'evenements', nom: 'Événements', chemin: '/agenda', pret: true, icone: <EventIcon />, couleur: CHARTE.jokerViolet },
]

const lien = { color: 'rgba(255,255,255,.7)', '&.active': { color: '#fff', bgcolor: 'rgba(255,255,255,.10)' } }

export function Cadre() {
  const { utilisateur } = useSession()
  const naviguer = useNavigate()
  const agenda = useLocation().pathname.startsWith('/agenda')
  const [menu, setMenu] = useState<HTMLElement | null>(null)
  const [menuApps, setMenuApps] = useState<HTMLElement | null>(null)
  const applications = APPLICATIONS.filter((a) => (utilisateur?.droits ?? []).some((d) => d.startsWith(`${a.cle}:`)))
  const admin = !agenda && (utilisateur?.droits.includes('membres:admin') ?? false)
  // Créer une fiche : inscription (ou gestion), ou accueil.
  const creer = !agenda && (utilisateur?.droits ?? []).some((d) => /^membres:(admin|gestion|inscription|accueil)(:|$)/.test(d))
  return (
    <>
      <AppBar position="sticky" elevation={0}>
        <Toolbar sx={{ gap: 1, minHeight: { xs: 56, sm: 64 } }}>
          <Box component={Link} to="/" aria-label="Accueil" sx={{ display: 'flex', alignItems: 'center', mr: 2 }}><Logo hauteur={{ xs: 52, sm: 60 }} /></Box>
          {!agenda && <Button component={NavLink} to="/" end sx={lien}>Liste</Button>}
          {creer && <Button component={NavLink} to="/personnes/nouvelle" sx={{ ...lien, display: { xs: 'none', sm: 'inline-flex' } }}>Nouvelle fiche</Button>}
          {creer && <IconButton component={NavLink} to="/personnes/nouvelle" aria-label="Nouvelle fiche" sx={{ ...lien, display: { xs: 'inline-flex', sm: 'none' } }}>
            <PersonAdd />
          </IconButton>}
          {admin && <Button component={NavLink} to="/tarifs" sx={{ ...lien, display: { xs: 'none', sm: 'inline-flex' } }}>Tarifs</Button>}
          {admin && <Button component={NavLink} to="/groupes" sx={{ ...lien, display: { xs: 'none', md: 'inline-flex' } }}>Groupes</Button>}
          {admin && <Button component={NavLink} to="/doublons" sx={{ ...lien, display: { xs: 'none', md: 'inline-flex' } }}>Doublons</Button>}
          <Box sx={{ flex: 1 }} />
          <IconButton color="inherit" aria-label="Applications" aria-haspopup="true" onClick={(e) => setMenuApps(e.currentTarget)}>
            <Apps />
          </IconButton>
          <Popover anchorEl={menuApps} open={!!menuApps} onClose={() => setMenuApps(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }} slotProps={{ paper: { sx: { borderRadius: 4, p: 1.5, mt: 0.5 } } }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 92px)', gap: 0.5 }}>
              {applications.map((a) => (
                <ButtonBase key={a.cle} disabled={!a.pret} onClick={() => { setMenuApps(null); naviguer(a.chemin) }}
                  sx={{ flexDirection: 'column', gap: 0.75, p: 1, borderRadius: 3, opacity: a.pret ? 1 : 0.5, '&:hover': { bgcolor: 'action.hover' } }}>
                  <Box sx={{ width: 48, height: 48, borderRadius: '50%', display: 'grid', placeItems: 'center', color: '#fff', bgcolor: a.couleur }}>{a.icone}</Box>
                  <Typography variant="body2" sx={{ textAlign: 'center', lineHeight: 1.2 }}>{a.nom}</Typography>
                  {!a.pret && <Typography variant="caption" color="text.secondary" sx={{ mt: -0.5 }}>bientôt</Typography>}
                </ButtonBase>
              ))}
            </Box>
          </Popover>
          <IconButton color="inherit" aria-label="Mon compte" onClick={(e) => setMenu(e.currentTarget)}>
            <AccountCircle />
          </IconButton>
          <Menu anchorEl={menu} open={!!menu} onClose={() => setMenu(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
            <MenuItem disabled><ListItemText primary={utilisateur?.username} secondary="connecté" /></MenuItem>
            {admin && <MenuItem onClick={() => { setMenu(null); naviguer('/tarifs') }}>Tarifs</MenuItem>}
            {admin && <MenuItem onClick={() => { setMenu(null); naviguer('/organisations') }}>Organisations</MenuItem>}
            {admin && <MenuItem onClick={() => { setMenu(null); naviguer('/groupes') }}>Groupes</MenuItem>}
            {admin && <MenuItem onClick={() => { setMenu(null); naviguer('/doublons') }}>Doublons</MenuItem>}
            <MenuItem onClick={async () => { setMenu(null); await deconnexion(); naviguer('/connexion') }}>Déconnexion</MenuItem>
          </Menu>
        </Toolbar>
        {/* liseré aux couleurs du Joker */}
        <Box sx={{ height: 3, background: `linear-gradient(90deg, ${CHARTE.jokerVert} 50%, ${CHARTE.jokerViolet} 50%)` }} />
      </AppBar>
      <Container maxWidth="md" sx={{ py: 3, pb: 6 }}>
        <Outlet />
      </Container>
    </>
  )
}
