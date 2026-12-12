import { useState, useMemo } from 'react'
import { VStack, HStack, Stack, Button, AbsoluteCenter, Spinner, Dialog, Portal, Text } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import { LuPlus } from 'react-icons/lu'
import { GamesTable } from './GamesTable'
import { GameForm } from './GameForm'
import useSWR from 'swr'
import { fetcher, ApiError } from '@/utils/apiClient'
import type { Game } from '@prisma/client'
import { ApiErrorMessage } from '@/components/ApiErrorMessage'
import { ListCount } from '@/components/admin/ListCount'
import { ClearableInput } from '@/components/ui/ClearableInput'
import { SimpleSelect } from '@/components/ui/SimpleSelect'
import { useApiErrorToast, useShowApiErrorToast } from '@/hooks/use-api-error-toast'

type GameSort = 'nameAsc' | 'nameDesc'

export function GamesTab() {
    const t = useTranslations('admin')
    const showApiErrorToast = useShowApiErrorToast()

    const { data: games, error, mutate, isLoading } = useSWR<Game[], ApiError>('/api/games', fetcher)

    useApiErrorToast(error)

    const deleteGame = async (gameId: string) => {
        try {
            await fetcher(`/api/games?gameId=${gameId}`, { method: 'DELETE' })
            mutate()
        } catch (err) {
            showApiErrorToast(err)
        }
    }

    const locale = useLocale()
    const [searchName, setSearchName] = useState('')
    const [sort, setSort] = useState<GameSort>('nameAsc')
    const [editingGame, setEditingGame] = useState<Game | null>(null)
    const [isFormOpen, setIsFormOpen] = useState(false)
    const [gameToDelete, setGameToDelete] = useState<string | null>(null)

    const sortOptions = useMemo(
        () =>
            [
                { value: 'nameAsc', label: t('sortNameAsc') },
                { value: 'nameDesc', label: t('sortNameDesc') },
            ] satisfies { value: GameSort; label: string }[],
        [t]
    )

    const filteredGames = useMemo(() => {
        if (!games) return []
        const query = searchName.toLowerCase()
        const direction = sort === 'nameDesc' ? -1 : 1
        return games
            .filter((game) => game.name.toLowerCase().includes(query))
            .sort((a, b) => direction * a.name.localeCompare(b.name, locale))
    }, [games, searchName, sort, locale])

    const confirmDelete = async () => {
        if (!gameToDelete) return
        await deleteGame(gameToDelete)
        setGameToDelete(null)
    }

    const requestDelete = (gameId: string) => {
        setGameToDelete(gameId)
    }

    const openCreateForm = () => {
        setEditingGame(null)
        setIsFormOpen(true)
    }

    const openEditForm = (game: Game) => {
        setEditingGame(game)
        setIsFormOpen(true)
    }

    return (
        <>
            <VStack
                align="stretch"
                gap="1rem"
            >
                <Stack
                    direction={{ base: 'column', lg: 'row' }}
                    justify="space-between"
                    gap="1rem"
                >
                    <ClearableInput
                        placeholder={t('searchGame')}
                        value={searchName}
                        onValueChange={setSearchName}
                        maxW={{ base: 'full', lg: '400px' }}
                    />
                    <Button
                        variant="outline"
                        onClick={openCreateForm}
                        w={{ base: 'full', lg: 'auto' }}
                    >
                        <LuPlus /> {t('addGame')}
                    </Button>
                </Stack>

                {games && (
                    <HStack
                        justify="space-between"
                        mt="0.5rem"
                    >
                        <ListCount
                            label="gamesCount"
                            shown={filteredGames.length}
                            total={games.length}
                        />
                        <SimpleSelect
                            aria-label={t('sortBy')}
                            value={sort}
                            onChange={setSort}
                            options={sortOptions}
                            width="220px"
                        />
                    </HStack>
                )}

                {error ? (
                    <ApiErrorMessage error={error} />
                ) : isLoading || !games ? (
                    <AbsoluteCenter>
                        <Spinner
                            marginTop="3rem"
                            size="xl"
                        />
                    </AbsoluteCenter>
                ) : (
                    <GamesTable
                        games={filteredGames}
                        onEdit={openEditForm}
                        onDelete={requestDelete}
                    />
                )}
            </VStack>

            <GameForm
                open={isFormOpen}
                onClose={() => setIsFormOpen(false)}
                game={editingGame}
                onSuccess={() => {
                    setIsFormOpen(false)
                    mutate()
                }}
            />

            <Dialog.Root
                open={!!gameToDelete}
                onOpenChange={(details) => !details.open && setGameToDelete(null)}
            >
                <Portal>
                    <Dialog.Backdrop />
                    <Dialog.Positioner>
                        <Dialog.Content
                            bg="bg.panel"
                            color="fg"
                        >
                            <Dialog.Header>
                                <Dialog.Title fontSize="xl">{t('deleteConfirmGameTitle')}</Dialog.Title>
                            </Dialog.Header>
                            <Dialog.Body>
                                <Text>{t('deleteConfirmGameText')}</Text>
                            </Dialog.Body>
                            <Dialog.Footer mt="1rem">
                                <Button
                                    variant="outline"
                                    onClick={() => setGameToDelete(null)}
                                >
                                    {t('cancel')}
                                </Button>
                                <Button
                                    colorPalette="red"
                                    onClick={confirmDelete}
                                >
                                    {t('deleteGame')}
                                </Button>
                            </Dialog.Footer>
                        </Dialog.Content>
                    </Dialog.Positioner>
                </Portal>
            </Dialog.Root>
        </>
    )
}
