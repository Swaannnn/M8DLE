'use client'

import { useMemo, useState } from 'react'
import {
    Badge,
    Box,
    Button,
    CloseButton,
    Dialog,
    EmptyState,
    Grid,
    HStack,
    Link,
    Portal,
    Progress,
    Spinner,
    Text,
    VStack,
} from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import useSWR, { useSWRConfig } from 'swr'
import { LuCheck, LuExternalLink, LuPartyPopper, LuSkipForward } from 'react-icons/lu'
import { fetcher, type ApiError } from '@/utils/apiClient'
import { ApiErrorMessage } from '@/components/ApiErrorMessage'
import { ClearableInput } from '@/components/ui/ClearableInput'
import { ImageUpload } from '@/components/ui/ImageUpload'
import { toaster } from '@/components/ui/toaster'
import { useShowApiErrorToast } from '@/hooks/use-api-error-toast'
import { tuskerGrotesk } from '@/lib/fonts'
import type { MissingImagesResponse } from '@/types/organization'

export const MISSING_IMAGES_KEY = '/api/organizations/missing-images'

/** Image envoyée sur Cloudinary mais pas encore enregistrée sur le club. */
type PendingImage = { orgId: string; url: string }

const logoSearchUrl = (name: string) =>
    `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(`${name} esport logo`)}`

type MissingImagesDialogProps = {
    open: boolean
    onClose: () => void
}

/**
 * File de traitement des clubs créés sans image par le scrapper : un club à la fois, enregistré
 * puis remplacé par le suivant. Les clubs passés le restent tant que la page
 * admin est ouverte, même si la popup est fermée entre-temps.
 */
export function MissingImagesDialog({ open, onClose }: MissingImagesDialogProps) {
    const [skippedIds, setSkippedIds] = useState<string[]>([])

    return (
        <Dialog.Root
            open={open}
            onOpenChange={(details) => !details.open && onClose()}
            scrollBehavior="inside"
            closeOnInteractOutside={false}
            lazyMount
            unmountOnExit
        >
            <Portal>
                <Dialog.Backdrop />
                <Dialog.Positioner>
                    <Dialog.Content
                        bg="bg.panel"
                        color="fg"
                        p="4"
                        w="90vw"
                        maxW="90vw"
                        h="90vh"
                        maxH="90vh"
                    >
                        <MissingImagesContent
                            skippedIds={skippedIds}
                            onSkip={(id) => setSkippedIds((ids) => [...ids.filter((x) => x !== id), id])}
                        />
                        <Dialog.CloseTrigger asChild>
                            <CloseButton size="sm" />
                        </Dialog.CloseTrigger>
                    </Dialog.Content>
                </Dialog.Positioner>
            </Portal>
        </Dialog.Root>
    )
}

type MissingImagesContentProps = {
    skippedIds: string[]
    onSkip: (id: string) => void
}

function MissingImagesContent({ skippedIds, onSkip }: MissingImagesContentProps) {
    const t = useTranslations('admin')
    const showApiErrorToast = useShowApiErrorToast()
    const { mutate: globalMutate } = useSWRConfig()
    const { data, error, isLoading, mutate } = useSWR<MissingImagesResponse, ApiError>(MISSING_IMAGES_KEY, fetcher)

    const [search, setSearch] = useState('')
    const [selectedId, setSelectedId] = useState<string | null>(null)
    const [pending, setPending] = useState<PendingImage | null>(null)
    const [isSaving, setIsSaving] = useState(false)

    // Clubs passés renvoyés en fin de file, dans l'ordre où ils ont été passés.
    const queue = useMemo(() => {
        const query = search.trim().toLowerCase()
        const orgs = (data?.organizations ?? []).filter((org) => org.name.toLowerCase().includes(query))
        const skipped = skippedIds.flatMap((id) => orgs.filter((org) => org.id === id))
        return [...orgs.filter((org) => !skippedIds.includes(org.id)), ...skipped]
    }, [data, search, skippedIds])

    const currentIndex = Math.max(
        0,
        queue.findIndex((org) => org.id === selectedId)
    )
    const current = queue[currentIndex]
    const pendingUrl = pending && pending.orgId === current?.id ? pending.url : ''
    const nextId = queue[currentIndex + 1]?.id ?? null

    const skip = () => {
        if (!current || queue.length < 2) return
        onSkip(current.id)
        setSelectedId(nextId)
    }

    const save = async () => {
        if (!current || !pendingUrl || isSaving) return

        const org = current
        setIsSaving(true)
        try {
            await fetcher('/api/organizations', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: org.id, imageUrl: pendingUrl }),
            })

            await mutate(
                (prev) => prev && { ...prev, organizations: prev.organizations.filter((o) => o.id !== org.id) },
                { revalidate: false }
            )
            globalMutate('/api/organizations')
            setPending(null)
            setSelectedId(nextId)
            toaster.create({ description: t('clubImageSaved', { name: org.name }), type: 'info', closable: true })
        } catch (err) {
            showApiErrorToast(err)
        } finally {
            setIsSaving(false)
        }
    }

    const header = (
        <Dialog.Header>
            <Dialog.Title fontSize="2xl">{t('missingImagesTitle')}</Dialog.Title>
        </Dialog.Header>
    )

    if (error) {
        return (
            <>
                {header}
                <Dialog.Body>
                    <ApiErrorMessage error={error} />
                </Dialog.Body>
            </>
        )
    }

    if (isLoading || !data) {
        return (
            <>
                {header}
                <Dialog.Body>
                    <HStack
                        justify="center"
                        h="full"
                    >
                        <Spinner size="xl" />
                    </HStack>
                </Dialog.Body>
            </>
        )
    }

    const missingCount = data.organizations.length
    const doneCount = data.total - missingCount

    if (missingCount === 0) {
        return (
            <>
                {header}
                <Dialog.Body>
                    <EmptyState.Root>
                        <EmptyState.Content>
                            <EmptyState.Indicator>
                                <LuPartyPopper />
                            </EmptyState.Indicator>
                            <EmptyState.Title>{t('allClubsHaveImage')}</EmptyState.Title>
                            <EmptyState.Description>{t('allClubsHaveImageText')}</EmptyState.Description>
                        </EmptyState.Content>
                    </EmptyState.Root>
                </Dialog.Body>
            </>
        )
    }

    return (
        <>
            {header}
            <Dialog.Body display="flex">
                <VStack
                    align="stretch"
                    gap="1.5rem"
                    flex="1"
                    minH={0}
                >
                    <Box>
                        <HStack
                            justify="space-between"
                            mb="0.5rem"
                        >
                            <Text fontWeight="semibold">
                                {t('missingImagesProgress', { done: doneCount, total: data.total })}
                            </Text>
                            <Text color="fg.muted">{t('missingImagesLeft', { count: missingCount })}</Text>
                        </HStack>
                        <Progress.Root
                            value={doneCount}
                            max={data.total}
                            size="xs"
                        >
                            <Progress.Track borderRadius="full">
                                <Progress.Range bg="fg" />
                            </Progress.Track>
                        </Progress.Root>
                    </Box>

                    <Grid
                        templateColumns={{ base: '1fr', lg: 'minmax(0, 3fr) minmax(0, 2fr)' }}
                        gap="1.5rem"
                        flex={{ lg: '1' }}
                        minH={0}
                    >
                        <VStack
                            align="stretch"
                            gap="1rem"
                            p="1.25rem"
                            borderWidth="1px"
                            borderRadius="md"
                            minH={0}
                            overflowY="auto"
                        >
                            {current ? (
                                <>
                                    <Text
                                        fontSize="sm"
                                        color="fg.muted"
                                    >
                                        {t('missingImagesPosition', {
                                            position: currentIndex + 1,
                                            count: queue.length,
                                        })}
                                    </Text>
                                    <Text
                                        as="h2"
                                        fontSize={{ base: '2rem', md: '2.5rem' }}
                                        lineHeight="1"
                                        className={tuskerGrotesk.className}
                                        wordBreak="break-word"
                                    >
                                        {current.name}
                                    </Text>
                                    <HStack wrap="wrap">
                                        <Badge variant="subtle">
                                            {t('currentPlayers', { count: current.currentPlayerCount })}
                                        </Badge>
                                        <Badge variant="outline">
                                            {t('totalPlayers', { count: current.playerCount })}
                                        </Badge>
                                        {skippedIds.includes(current.id) && (
                                            <Badge variant="outline">{t('skippedClub')}</Badge>
                                        )}
                                    </HStack>

                                    <ImageUpload
                                        key={current.id}
                                        value={pendingUrl}
                                        onChange={(url) => setPending(url ? { orgId: current.id, url } : null)}
                                    />

                                    <HStack
                                        mt="auto"
                                        pt="0.5rem"
                                        wrap="wrap"
                                        justify="space-between"
                                        gap="0.75rem"
                                    >
                                        <Link
                                            href={logoSearchUrl(current.name)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            fontSize="sm"
                                            color="fg.muted"
                                        >
                                            <LuExternalLink /> {t('searchLogo')}
                                        </Link>
                                        <HStack gap="0.5rem">
                                            <Button
                                                variant="outline"
                                                onClick={skip}
                                                disabled={queue.length < 2}
                                            >
                                                <LuSkipForward /> {t('skipClub')}
                                            </Button>
                                            <Button
                                                onClick={save}
                                                disabled={!pendingUrl}
                                                loading={isSaving}
                                            >
                                                <LuCheck /> {t('saveAndNext')}
                                            </Button>
                                        </HStack>
                                    </HStack>
                                </>
                            ) : (
                                <Text color="fg.muted">{t('noClubMatch')}</Text>
                            )}
                        </VStack>

                        <VStack
                            align="stretch"
                            gap="0.75rem"
                            minH={0}
                        >
                            <ClearableInput
                                placeholder={t('searchClub')}
                                value={search}
                                onValueChange={(value) => {
                                    setSearch(value)
                                    setSelectedId(null)
                                }}
                            />
                            <VStack
                                align="stretch"
                                gap="0.25rem"
                                flex="1"
                                minH={0}
                                maxH={{ base: '300px', lg: 'none' }}
                                overflowY="auto"
                                borderWidth="1px"
                                borderRadius="md"
                                p="0.25rem"
                            >
                                {queue.map((org) => {
                                    const isCurrent = org.id === current?.id
                                    return (
                                        <Button
                                            key={org.id}
                                            variant={isCurrent ? 'subtle' : 'ghost'}
                                            justifyContent="space-between"
                                            fontWeight={isCurrent ? 'bold' : 'normal'}
                                            color={skippedIds.includes(org.id) && !isCurrent ? 'fg.muted' : 'fg'}
                                            onClick={() => setSelectedId(org.id)}
                                        >
                                            <Text truncate>{org.name}</Text>
                                            {org.currentPlayerCount > 0 && (
                                                <Badge variant="outline">{org.currentPlayerCount}</Badge>
                                            )}
                                        </Button>
                                    )
                                })}
                            </VStack>
                        </VStack>
                    </Grid>
                </VStack>
            </Dialog.Body>
        </>
    )
}
