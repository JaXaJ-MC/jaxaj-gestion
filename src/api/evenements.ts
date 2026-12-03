import { useCallback, useEffect, useState } from 'react'
import { api } from './client'

export type Statut = 'confirme' | 'a_confirmer' | 'annule'
export type Niveau = 'full_patch' | 'observateur' | 'suiveur' | 'support' | 'famille' | 'public'

export const NIVEAUX: { code: Niveau, libelle: string }[] = [
  { code: 'public', libelle: 'Public' },
  { code: 'famille', libelle: 'Réservé : jusqu\'à la famille' },
  { code: 'support', libelle: 'Réservé : jusqu\'aux supports' },
  { code: 'suiveur', libelle: 'Réservé : jusqu\'aux suiveurs' },
  { code: 'observateur', libelle: 'Réservé : jusqu\'aux observateurs' },
  { code: 'full_patch', libelle: 'Réservé : full patch seulement' },
]
/** Niveaux d'un calendrier, du plus large au plus réservé : celui d'une personne qui voit tout ce qui lui est ouvert. */
export const NIVEAUX_CALENDRIER: { code: Niveau, libelle: string }[] = [
  { code: 'public', libelle: 'Public : les événements publics seulement' },
  { code: 'famille', libelle: 'Famille' },
  { code: 'support', libelle: 'Support' },
  { code: 'suiveur', libelle: 'Suiveur' },
  { code: 'observateur', libelle: 'Observateur' },
  { code: 'full_patch', libelle: 'Full patch : tous les événements' },
]
export const STATUTS: { code: Statut, libelle: string }[] = [
  { code: 'confirme', libelle: 'Confirmé' },
  { code: 'a_confirmer', libelle: 'À confirmer' },
  { code: 'annule', libelle: 'Annulé' },
]

export interface Lieu { id: string, nom: string, commune: string | null, departement: string | null, pays: string, latitude: string | null, longitude: string | null, googlePlaceId: string | null }
export interface Categorie { code: string, libelle: string }
export interface ExceptionSerie {
  id: string, jour: string, type: 'annulee' | 'deplacee' | 'modifiee'
  nouveauDebut: string | null, nouvelleFin: string | null, titre: string | null, lieu: string | null, statut: Statut | null
}
export interface Evenement {
  id: string, titre: string, description: string | null
  debut: string | null, fin: string | null, regle: string | null, valideDu: string | null, valideAu: string | null
  lieu: { id: string, nom: string, commune: string | null } | null
  categorie: string | null, statut: Statut, ouvertJusqua: Niveau, lienInscription: string | null
  organisateurs: { entite: string, nom: string, sousType: string | null, principal: boolean, couleurs: string[], couleurTexte: string | null, couleurLiseret: string | null }[]
  exceptions: ExceptionSerie[]
  source: string | null
}
export interface Occurrence { evenement: string, titre: string, debut: string, fin: string, jourSerie: string | null, serie: boolean, statut: Statut }

function useListe<T>(chemin: string) {
  const [liste, setListe] = useState<T[] | null>(null)
  const charger = useCallback(() => {
    api<T[]>('evenements', chemin).then(setListe).catch(() => setListe([]))
  }, [chemin])
  useEffect(charger, [charger])
  return { liste, recharger: charger }
}

export const useEvenements = () => useListe<Evenement>('/api/evenements')
export interface DefinitionCalendrier {
  organisateurs?: { id: string, descendants: boolean }[]
  groupes?: string[]
  sousTypes?: string[]
  categories?: string[]
  niveau?: Niveau   // niveau de la personne servie ; absent = public seulement
  sansMensuels?: boolean   // écarte les séries à rythme mensuel (les ouvertures mensuelles)
}
export interface Calendrier { id: string, slug: string, titre: string, acces: 'public' | 'lien', jeton: string | null, definition: DefinitionCalendrier }

export const useCalendriers = () => useListe<Calendrier>('/api/calendriers')
export const useLieux = () => useListe<Lieu>('/api/lieux')
export const useCategories = () => useListe<Categorie>('/api/categories')

/** Adresse d'un lieu sur Google Maps : par son identifiant s'il est connu, sinon par ses coordonnées ou son nom. */
export function lienCarte(l: Pick<Lieu, 'nom' | 'commune' | 'latitude' | 'longitude' | 'googlePlaceId'>): string {
  const q = l.latitude && l.longitude ? `${l.latitude},${l.longitude}` : [l.nom, l.commune].filter(Boolean).join(' ')
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}${l.googlePlaceId ? `&query_place_id=${encodeURIComponent(l.googlePlaceId)}` : ''}`
}

export interface SuggestionLieu { id: string, nom: string, detail: string }
export interface DetailLieu {
  googlePlaceId: string, nom: string, adresse: string | null, commune: string | null, departement: string | null
  pays: string | null, latitude: number | null, longitude: number | null
}
