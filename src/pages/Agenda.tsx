import Alert from '@mui/material/Alert'
import Stack from '@mui/material/Stack'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import Typography from '@mui/material/Typography'
import { useSearchParams } from 'react-router'
import { aLeDroit } from '../api/client'
import { Evenements } from './agenda/Evenements'
import { Calendriers } from './agenda/Calendriers'
import { Lieux } from './agenda/Lieux'
import { useTitre } from '../titre'

const ONGLETS = [
  { cle: 'evenements', libelle: 'Événements' },
  { cle: 'calendriers', libelle: 'Calendriers' },
  { cle: 'lieux', libelle: 'Lieux' },
]

/** Application des événements : la saisie du calendrier du club, par l'administration. */
export function Agenda() {
  const [params, setParams] = useSearchParams()
  const onglet = ONGLETS.some((o) => o.cle === params.get('onglet')) ? params.get('onglet')! : 'evenements'
  useTitre(onglet === 'evenements' ? 'Événements' : `${ONGLETS.find((o) => o.cle === onglet)?.libelle} · Événements`)
  if (!aLeDroit('evenements', 'admin')) return <Alert severity="warning">Les événements sont réservés à l'administration.</Alert>
  return (
    <Stack spacing={2}>
      <Typography variant="h1">Événements</Typography>
      <Tabs value={onglet} onChange={(_, v) => setParams({ onglet: v })} variant="scrollable" scrollButtons="auto">
        {ONGLETS.map((o) => <Tab key={o.cle} value={o.cle} label={o.libelle} />)}
      </Tabs>
      {onglet === 'evenements' && <Evenements />}
      {onglet === 'calendriers' && <Calendriers />}
      {onglet === 'lieux' && <Lieux />}
    </Stack>
  )
}
