import { useEffect } from 'react'

/**
 * Titre de l'onglet du navigateur : la page d'abord (c'est ce qui reste visible quand les onglets sont étroits),
 * puis le nom de l'outil. Sans page, le titre par défaut.
 */
export function useTitre(page?: string | null) {
  useEffect(() => {
    document.title = page ? `${page} · JaXaJ MC` : 'JaXaJ MC · Gestion'
  }, [page])
}
