import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getCurrentAdmin } from '@/lib/auth/currentUser'
import ApiErrorKey from '@/constants/apiErrorKeys'
import type { MissingImagesResponse, OrganizationWithoutImage } from '@/types/organization'

/**
 * Clubs sans image (créés par le scrapper avec une `imageUrl` vide), les plus visibles en
 * premier : ceux qui ont des joueurs actuels, puis ceux qui ont le plus de joueurs.
 */
export async function GET() {
    try {
        if (!(await getCurrentAdmin())) {
            return NextResponse.json({ error: ApiErrorKey.UNAUTHORIZED }, { status: 401 })
        }

        const [total, orgs] = await Promise.all([
            prisma.organization.count(),
            prisma.organization.findMany({
                where: { imageUrl: '' },
                select: {
                    id: true,
                    name: true,
                    organizationPlayers: { select: { end: true } },
                },
            }),
        ])

        const organizations: OrganizationWithoutImage[] = orgs
            .map((org) => ({
                id: org.id,
                name: org.name,
                playerCount: org.organizationPlayers.length,
                currentPlayerCount: org.organizationPlayers.filter((op) => !op.end).length,
            }))
            .sort(
                (a, b) =>
                    b.currentPlayerCount - a.currentPlayerCount ||
                    b.playerCount - a.playerCount ||
                    a.name.localeCompare(b.name)
            )

        return NextResponse.json({ total, organizations } satisfies MissingImagesResponse)
    } catch (error) {
        console.error(error)
        return NextResponse.json({ error: ApiErrorKey.FETCH_FAILED }, { status: 500 })
    }
}
