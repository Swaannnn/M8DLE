import { useState, useMemo } from 'react'
import { VStack, HStack, Button, AbsoluteCenter, Spinner, Dialog, Portal, Stack, Text } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import { LuPlus } from 'react-icons/lu'
import { SearchableSelect } from '@/components/ui/SearchableSelect'
import { ClearableInput } from '@/components/ui/ClearableInput'
import { SimpleSelect } from '@/components/ui/SimpleSelect'
import { ListCount } from '@/components/admin/ListCount'
import { getPlayerJoinTime } from '@/utils/player/compare'
import { PlayersTable } from '@/components/admin/players/PlayersTable'
import { PlayerForm } from '@/components/admin/players/PlayerForm'
import { ApiErrorMessage } from '@/components/ApiErrorMessage'
import useSWR from 'swr'
import { fetcher, type ApiError } from '@/utils/apiClient'
import type { Player } from '@/types/player'
import { useApiErrorToast, useShowApiErrorToast } from '@/hooks/use-api-error-toast'

type PlayerSort = 'default' | 'nameAsc' | 'joinAsc' | 'joinDesc'

export function PlayersTab() {
    const t = useTranslations('admin')
    const showApiErrorToast = useShowApiErrorToast()

    const { data: players, error, mutate, isLoading } = useSWR<Player[], ApiError>('/api/players', fetcher)
    const { data: games } = useSWR<{ id: string; name: string }[]>('/api/games', fetcher)

    useApiErrorToast(error)

    const deletePlayer = async (playerId: string) => {
        try {
            await fetcher(`/api/players?playerId=${playerId}`, { method: 'DELETE' })
            mutate()
        } catch (err) {
            showApiErrorToast(err)
        }
    }

    const locale = useLocale()

    const [searchName, setSearchName] = useState('')
    const [selectedGame, setSelectedGame] = useState('')
    const [sort, setSort] = useState<PlayerSort>('default')

    const [editingPlayer, setEditingPlayer] = useState<Player | null>(null)
    const [isFormOpen, setIsFormOpen] = useState(false)
    const [playerToDelete, setPlayerToDelete] = useState<string | null>(null)

    const sortOptions = useMemo(
        () =>
            [
                { value: 'default', label: t('sortDefault') },
                { value: 'nameAsc', label: t('sortNameAsc') },
                { value: 'joinAsc', label: t('sortJoinAsc') },
                { value: 'joinDesc', label: t('sortJoinDesc') },
            ] satisfies { value: PlayerSort; label: string }[],
        [t]
    )

    const filteredPlayers = useMemo(() => {
        if (!players) return []
        const query = searchName.toLowerCase()
        const filtered = players.filter((player) => {
            const matchesName = player.name.toLowerCase().includes(query)
            const matchesGame = selectedGame ? player.gameId === selectedGame || player.game?.id === selectedGame : true
            return matchesName && matchesGame
        })

        if (sort === 'nameAsc') return filtered.sort((a, b) => a.name.localeCompare(b.name, locale))
        if (sort === 'joinAsc' || sort === 'joinDesc') {
            const direction = sort === 'joinAsc' ? 1 : -1
            return filtered.sort((a, b) => {
                const joinA = getPlayerJoinTime(a)
                const joinB = getPlayerJoinTime(b)
                // Les joueurs sans date d'arrivée restent à la fin, dans les deux sens.
                if (joinA === null || joinB === null) return (joinA === null ? 1 : 0) - (joinB === null ? 1 : 0)
                return direction * (joinA - joinB)
            })
        }
        return filtered
    }, [players, searchName, selectedGame, sort, locale])

    const confirmDelete = async () => {
        if (!playerToDelete) return
        await deletePlayer(playerToDelete)
        setPlayerToDelete(null)
    }

    const requestDelete = (playerId: string) => {
        setPlayerToDelete(playerId)
    }

    const openCreateForm = () => {
        setEditingPlayer(null)
        setIsFormOpen(true)
    }

    const openEditForm = (player: Player) => {
        setEditingPlayer(player)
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
                    <Stack
                        direction={{ base: 'column', md: 'row' }}
                        gap="0.5rem"
                        flex="1"
                        maxW={{ base: 'full', lg: '650px' }}
                    >
                        <ClearableInput
                            placeholder={t('searchPlayer')}
                            value={searchName}
                            onValueChange={setSearchName}
                            flex="1"
                        />
                        <SearchableSelect
                            width={{ base: 'full', md: '300px' }}
                            value={selectedGame}
                            onChange={setSelectedGame}
                            options={games?.map((g) => ({ value: g.id, label: g.name })) || []}
                            placeholder={t('allGames')}
                        />
                    </Stack>
                    <Button
                        variant="outline"
                        onClick={openCreateForm}
                        w={{ base: 'full', lg: 'auto' }}
                    >
                        <LuPlus /> {t('addPlayer')}
                    </Button>
                </Stack>

                {players && (
                    <HStack
                        justify="space-between"
                        mt="0.5rem"
                    >
                        <ListCount
                            label="playersCount"
                            shown={filteredPlayers.length}
                            total={players.length}
                        />
                        <SimpleSelect
                            aria-label={t('sortBy')}
                            value={sort}
                            onChange={setSort}
                            options={sortOptions}
                            width="280px"
                        />
                    </HStack>
                )}

                {error ? (
                    <ApiErrorMessage error={error} />
                ) : isLoading || !players ? (
                    <AbsoluteCenter>
                        <Spinner
                            marginTop="3rem"
                            size="xl"
                        />
                    </AbsoluteCenter>
                ) : (
                    <PlayersTable
                        players={filteredPlayers}
                        onEdit={openEditForm}
                        onDelete={requestDelete}
                    />
                )}
            </VStack>

            <PlayerForm
                open={isFormOpen}
                onClose={() => setIsFormOpen(false)}
                player={editingPlayer}
                onSuccess={() => {
                    setIsFormOpen(false)
                    mutate()
                }}
            />
            <Dialog.Root
                open={!!playerToDelete}
                onOpenChange={(details) => !details.open && setPlayerToDelete(null)}
            >
                <Portal>
                    <Dialog.Backdrop />
                    <Dialog.Positioner>
                        <Dialog.Content
                            bg="bg.panel"
                            color="fg"
                        >
                            <Dialog.Header>
                                <Dialog.Title fontSize="xl">{t('deleteConfirmTitle')}</Dialog.Title>
                            </Dialog.Header>
                            <Dialog.Body>
                                <Text>{t('deleteConfirmText')}</Text>
                            </Dialog.Body>
                            <Dialog.Footer mt="1rem">
                                <Button
                                    variant="outline"
                                    onClick={() => setPlayerToDelete(null)}
                                >
                                    {t('cancel')}
                                </Button>
                                <Button
                                    colorPalette="red"
                                    onClick={confirmDelete}
                                >
                                    {t('deletePlayer')}
                                </Button>
                            </Dialog.Footer>
                        </Dialog.Content>
                    </Dialog.Positioner>
                </Portal>
            </Dialog.Root>
        </>
    )
}
