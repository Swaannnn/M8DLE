import { exchangeCodeForToken, getDiscordUser } from '@/lib/auth/discord'
import { createSession } from '@/lib/auth/session'
import { claimGuestGame } from '@/lib/auth/guestGame'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
    const redirection = new URL('/', request.url)
    const errorPage = new URL('/auth/error', request.url)
    const code = request.nextUrl.searchParams.get('code')
    if (!code) {
        // Annulation par l'utilisateur sur Discord : simple retour à l'accueil.
        // Toute autre erreur renvoyée par Discord affiche la page d'erreur.
        const discordError = request.nextUrl.searchParams.get('error')
        const failed = discordError !== null && discordError !== 'access_denied'
        return NextResponse.redirect(failed ? errorPage : redirection)
    }

    try {
        const tokens = await exchangeCodeForToken(code)
        const discordUser = await getDiscordUser(tokens.access_token)

        const user = await prisma.user.upsert({
            where: { discordId: discordUser.id },
            update: {
                username: discordUser.username,
                avatar: discordUser.avatar,
                email: discordUser.email,
            },
            create: {
                discordId: discordUser.id,
                username: discordUser.username,
                avatar: discordUser.avatar,
                email: discordUser.email,
            },
        })

        await createSession(user.id, user.discordId, user.role, user.sessionVersion)

        // Rattachement de la partie invité en cours. Non bloquant : un échec ici ne doit
        // jamais empêcher la connexion d'aboutir.
        try {
            await claimGuestGame(user.id)
        } catch (error) {
            console.error('Erreur lors du rattachement de la partie invité:', error)
        }

        return NextResponse.redirect(redirection)
    } catch (error) {
        console.error(error)
        return NextResponse.redirect(errorPage)
    }
}
