import { NextRequest, NextResponse } from 'next/server'
import dayjs from 'dayjs'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { LEADERBOARD_PERIODS, PeriodLeaderboardData, PeriodLeaderboardUser } from '@/types/leaderboard'
import { getNumberParamFromRequest } from '@/utils/requestUtils'
import { getPeriodRange } from '@/utils/dateUtils'
import constantsParams from '@/constants/constantsParams'
import ApiErrorKey from '@/constants/apiErrorKeys'

const periodSchema = z.enum(LEADERBOARD_PERIODS)

type RankedRow = {
    userId: string
    wins: number
    averageAttempts: number | null
}

/**
 * Classement des joueurs connectés sur la période en cours (jour, semaine, mois ou année).
 *
 * Seules les parties jouées dans la période comptent : nombre de victoires et moyenne
 * d'essais par partie (pour le jour, une seule partie : c'est son nombre d'essais).
 * Les parties sans aucune ligne Attempt sont exclues de la moyenne : ce sont celles d'avant la
 * table Attempt (colonne JSON supprimée par 20260513092744_maj_structure), dont on ne connaît
 * plus le nombre d'essais. Elles comptent toujours dans les victoires.
 * Tri : victoires décroissantes, puis moyenne d'essais croissante.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ period: string }> }) {
    try {
        const parsedPeriod = periodSchema.safeParse((await params).period)
        if (!parsedPeriod.success) {
            return NextResponse.json({ error: ApiErrorKey.BAD_REQUEST }, { status: 400 })
        }
        const period = parsedPeriod.data

        let page = getNumberParamFromRequest(request, 'page', 1)
        if (page < 1) page = 1

        const { start, end } = getPeriodRange(period)
        const pageSize = constantsParams.LEADERBOARD_PAGE_SIZE

        const countQuery = prisma.$queryRaw<{ total: number }[]>`
            SELECT (COUNT(DISTINCT "userId"))::int AS "total"
            FROM "DailyM8DLEResult"
            WHERE "userId" IS NOT NULL
              AND "date" >= ${start}
              AND "date" < ${end}
        `

        const rowsQuery = prisma.$queryRaw<RankedRow[]>`
            WITH results AS (
                SELECT r."userId",
                       r."success",
                       (SELECT COUNT(*) FROM "Attempt" a WHERE a."dailyResultId" = r."id") AS attempts
                FROM "DailyM8DLEResult" r
                WHERE r."userId" IS NOT NULL
                  AND r."date" >= ${start}
                  AND r."date" < ${end}
            )
            SELECT "userId",
                   (COUNT(*) FILTER (WHERE "success"))::int AS "wins",
                   ROUND(AVG(attempts) FILTER (WHERE attempts > 0), 2)::float8 AS "averageAttempts"
            FROM results
            GROUP BY "userId"
            ORDER BY "wins" DESC, "averageAttempts" ASC NULLS LAST, "userId" ASC
            LIMIT ${pageSize}
            OFFSET ${pageSize * (page - 1)}
        `

        const [[{ total }], rows] = await Promise.all([countQuery, rowsQuery])

        const users = await prisma.user.findMany({
            where: { id: { in: rows.map((row) => row.userId) } },
            select: { id: true, username: true, discordId: true, avatar: true },
        })
        const usersById = new Map(users.map((user) => [user.id, user]))

        const ranked: PeriodLeaderboardUser[] = rows.flatMap((row) => {
            const user = usersById.get(row.userId)
            if (!user) return []

            return [
                {
                    id: user.id,
                    username: user.username,
                    discordId: user.discordId,
                    avatar: user.avatar ?? '',
                    wins: row.wins,
                    averageAttempts: row.averageAttempts,
                },
            ]
        })

        const data: PeriodLeaderboardData = {
            total,
            startDate: dayjs.utc(start).format('YYYY-MM-DD'),
            endDate: dayjs.utc(end).subtract(1, 'day').format('YYYY-MM-DD'),
            users: ranked,
        }

        return NextResponse.json(data)
    } catch (error) {
        console.error(error)
        return NextResponse.json({ error: ApiErrorKey.INTERNAL_ERROR }, { status: 500 })
    }
}
