'use client'

import { Button, HStack, Text, VStack } from '@chakra-ui/react'
import NextLink from 'next/link'
import { useTranslations } from 'next-intl'
import { tuskerGrotesk } from '@/lib/fonts'

/** Page affichée quand la connexion avec Discord échoue (redirigée depuis /api/auth/callback). */
const AuthErrorPage = () => {
    const t = useTranslations('authError')

    return (
        <VStack
            w={{ base: '90vw', md: '50vw' }}
            mx="auto"
            gap="1rem"
        >
            <Text
                as="h1"
                fontSize={{ base: '2.5rem', md: '4rem' }}
                className={tuskerGrotesk.className}
                textAlign="center"
            >
                {t('title')}
            </Text>
            <Text textAlign="center">{t('message')}</Text>

            <HStack
                gap="1rem"
                flexWrap="wrap"
                justify="center"
            >
                <Button
                    size="md"
                    asChild
                >
                    <a href="/api/auth/login">{t('retry')}</a>
                </Button>
                <Button
                    size="md"
                    asChild
                    variant="outline"
                >
                    <NextLink href="/">{t('home')}</NextLink>
                </Button>
            </HStack>
        </VStack>
    )
}

export default AuthErrorPage
