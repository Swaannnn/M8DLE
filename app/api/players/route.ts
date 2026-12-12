import { CreatePlayerDto } from '@/dto/CreatePlayerDto'
import { UpdatePlayerDto } from '@/dto/UpdatePlayerDto'
import { getCurrentAdmin } from '@/lib/auth/currentUser'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'
import { ZodError } from 'zod'
import ApiErrorKey from '@/constants/apiErrorKeys'
import { getCatalogue, invalidateCatalogue } from '@/utils/player/catalogue'

async function setLastPlayerUpdate() {
    invalidateCatalogue()
    await prisma.appConfig.upsert({
        where: { key: 'lastPlayerUpdate' },
        update: { value: new Date().toISOString() },
        create: { key: 'lastPlayerUpdate', value: new Date().toISOString() },
    })
}

export async function GET() {
    try {
        // Les admins relisent la base pour voir leurs modifications aussitôt, quelle que soit l'instance.
        if (await getCurrentAdmin()) invalidateCatalogue()

        const players = await getCatalogue()
        return NextResponse.json([...players.values()])
    } catch (error) {
        console.error(error)
        return NextResponse.json({ error: ApiErrorKey.FETCH_FAILED }, { status: 500 })
    }
}

export async function POST(req: NextRequest) {
    try {
        if (!(await getCurrentAdmin())) {
            return NextResponse.json({ error: ApiErrorKey.UNAUTHORIZED }, { status: 401 })
        }

        const content = CreatePlayerDto.parse(await req.json())
        const created = await prisma.player.create({
            data: {
                name: content.name,
                birthDate: content.birthDate,
                imageUrl: content.imageUrl,
                nationality: content.nationality,
                gameId: content.gameId,
                organizationPlayers: {
                    create:
                        content.organizationPlayers?.map((org) => ({
                            start: org.start,
                            end: org.end,
                            organizationId: org.organizationId,
                        })) || [],
                },
            },
        })

        await setLastPlayerUpdate()
        return NextResponse.json(created, { status: 201 })
    } catch (error) {
        if (error instanceof ZodError) {
            return NextResponse.json({ error: ApiErrorKey.BAD_REQUEST }, { status: 400 })
        }

        console.error(error)
        return NextResponse.json({ error: ApiErrorKey.CREATE_FAILED }, { status: 500 })
    }
}

export async function PATCH(req: NextRequest) {
    try {
        if (!(await getCurrentAdmin())) {
            return NextResponse.json({ error: ApiErrorKey.UNAUTHORIZED }, { status: 401 })
        }

        const content = UpdatePlayerDto.parse(await req.json())

        // Les organisations sont remplacées en entier : dans une transaction, pour qu'un échec de la mise à jour
        // ne laisse pas le joueur sans son historique de clubs.
        const updated = await prisma.$transaction(async (tx) => {
            if (content.organizationPlayers) {
                await tx.organizationPlayer.deleteMany({
                    where: { playerId: content.id },
                })
            }

            return tx.player.update({
                where: { id: content.id },
                data: {
                    name: content.name,
                    birthDate: content.birthDate,
                    imageUrl: content.imageUrl,
                    nationality: content.nationality,
                    gameId: content.gameId,
                    ...(content.organizationPlayers && {
                        organizationPlayers: {
                            create: content.organizationPlayers.map((org) => ({
                                start: org.start,
                                end: org.end,
                                organizationId: org.organizationId,
                            })),
                        },
                    }),
                },
            })
        })

        await setLastPlayerUpdate()
        return NextResponse.json(updated)
    } catch (error) {
        if (error instanceof ZodError) {
            return NextResponse.json({ error: ApiErrorKey.BAD_REQUEST }, { status: 400 })
        }

        console.error(error)
        return NextResponse.json({ error: ApiErrorKey.UPDATE_FAILED }, { status: 500 })
    }
}

export async function DELETE(req: NextRequest) {
    try {
        if (!(await getCurrentAdmin())) {
            return NextResponse.json({ error: ApiErrorKey.UNAUTHORIZED }, { status: 401 })
        }

        const id = req.nextUrl.searchParams.get('playerId')
        if (!id) {
            return NextResponse.json({ error: ApiErrorKey.MISSING_PARAMETER }, { status: 400 })
        }

        if (!(await prisma.player.findUnique({ where: { id } }))) {
            return NextResponse.json({ error: ApiErrorKey.NOT_FOUND }, { status: 404 })
        }

        // Set DELETED_AT to NOW()
        await prisma.player.delete({ where: { id } })
        await setLastPlayerUpdate()

        return NextResponse.json({ success: true })
    } catch (error) {
        console.log(error)
        return NextResponse.json({ error: ApiErrorKey.DELETE_FAILED }, { status: 500 })
    }
}
