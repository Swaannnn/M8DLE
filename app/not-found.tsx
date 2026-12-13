'use client'

import { Button, Text, VStack } from '@chakra-ui/react'
import NextLink from 'next/link'
import { useTranslations } from 'next-intl'
import { tuskerGrotesk } from '@/lib/fonts'

const NotFound = () => {
    const t = useTranslations('notFound')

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
            <Text>{t('message')}</Text>

            <Button asChild>
                <NextLink href="/">{t('button')}</NextLink>
            </Button>
        </VStack>
    )
}

export default NotFound
