/** Club sans image, avec de quoi prioriser son traitement. */
export type OrganizationWithoutImage = {
    id: string
    name: string
    /** Nombre de passages de joueurs (anciens et actuels) dans ce club. */
    playerCount: number
    /** Nombre de joueurs encore dans ce club : leur fiche affiche son image en jeu. */
    currentPlayerCount: number
}

/** Réponse de GET /api/organizations/missing-images. */
export type MissingImagesResponse = {
    /** Nombre total de clubs, avec ou sans image. */
    total: number
    organizations: OrganizationWithoutImage[]
}
