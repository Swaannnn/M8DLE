export type LeaderboardUser = {
    id: string
    username: string
    discordId: string
    avatar: string
    wins: number
    averageAttempts: number
    winstreak: number
}

export type LeaderboardData = {
    total: number
    users: LeaderboardUser[]
}

export const LEADERBOARD_PERIODS = ['day', 'week', 'month', 'year'] as const

export type LeaderboardPeriod = (typeof LEADERBOARD_PERIODS)[number]

export type LeaderboardTab = 'global' | LeaderboardPeriod

export type PeriodLeaderboardUser = {
    id: string
    username: string
    discordId: string
    avatar: string
    wins: number
    /**
     * Moyenne des essais par partie sur la période (pour le jour : le nombre d'essais de la partie).
     * `null` si aucune partie de la période n'a d'essais connus.
     */
    averageAttempts: number | null
}

export type PeriodLeaderboardData = {
    total: number
    /** Premier jour de la période (inclus), au format YYYY-MM-DD. */
    startDate: string
    /** Dernier jour de la période (inclus), au format YYYY-MM-DD. */
    endDate: string
    users: PeriodLeaderboardUser[]
}
