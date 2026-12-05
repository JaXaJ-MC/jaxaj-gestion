import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useEffect, useState } from 'react'
import { Link as LienRouteur } from 'react-router'
import { aLeDroit, api } from '../api/client'
import { dateFr, type Auteur, type Trace, type Tracabilite } from '../api/types'
import { Section } from './Section'

const quand = (iso: string) => new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })

function Qui({ a }: { a: Auteur | null }) {
  return a
    ? <Link component={LienRouteur} to={`/personnes/${a.id}`} color="secondary">{a.nom}</Link>
    : <Typography component="span" color="text.secondary">auteur inconnu</Typography>
}

/** « créée le … par X », puis « modifiée le … par Y » seulement s'il y a eu une modification. */
function Ligne({ libelle, t }: { libelle: string, t: Trace }) {
  const modifiee = Math.abs(new Date(t.modifieLe).getTime() - new Date(t.creeLe).getTime()) > 60_000 || t.modifiePar?.id !== t.creePar?.id
  return (
    <Typography variant="body2" component="div">
      <strong>{libelle}</strong> · créée le {quand(t.creeLe)} par <Qui a={t.creePar} />
      {modifiee && <> · modifiée le {quand(t.modifieLe)} par <Qui a={t.modifiePar} /></>}
    </Typography>
  )
}

/** Qui a créé et modifié la fiche, ses adhésions et ses paiements : administration seulement. */
export function BlocTracabilite({ personne }: { personne: string }) {
  const [t, setT] = useState<Tracabilite | null>(null)
  const admin = aLeDroit('membres', 'admin')
  useEffect(() => {
    if (admin) api<Tracabilite>('membres', `/api/personnes/${personne}/tracabilite`).then(setT).catch(() => setT(null))
  }, [personne, admin])
  if (!admin || !t) return null
  return (
    <Section titre="Traçabilité">
      <Stack spacing={0.8}>
        <Ligne libelle="Fiche" t={t.fiche} />
        {t.adhesions.map((a) => <Ligne key={a.id} libelle={`Adhésion ${a.association} · ${a.categorie}`} t={a} />)}
        {t.paiements.map((p) => <Ligne key={p.id} libelle={`Paiement de ${p.montant} € du ${dateFr(p.datePaiement)}`} t={p} />)}
        <Typography variant="caption" color="text.secondary">Les lignes saisies avant la mise en place de la traçabilité, ou par la reprise de données, n'ont pas d'auteur connu.</Typography>
      </Stack>
    </Section>
  )
}
