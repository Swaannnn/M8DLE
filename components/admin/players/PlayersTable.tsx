import { Box, HStack, Table, Text, IconButton } from '@chakra-ui/react'
import Image from '@/components/ui/OptimizedImage'
import ReactCountryFlag from 'react-country-flag'
import { LuPencil, LuTrash } from 'react-icons/lu'
import { useTranslations } from 'next-intl'
import { useCountries } from '@/utils/countries'
import { VirtualTable } from '@/components/ui/VirtualTable'
import type { Player } from '@/types/player'

type PlayersTableProps = {
    players: Player[]
    onEdit: (player: Player) => void
    onDelete: (playerId: string) => void
}

export function PlayersTable({ players, onEdit, onDelete }: PlayersTableProps) {
    const t = useTranslations('admin')
    const countries = useCountries()

    return (
        <VirtualTable
            items={players}
            getItemKey={(player) => player.id}
            estimateSize={97}
            columnCount={6}
            minW="800px"
            header={
                <>
                    <Table.ColumnHeader
                        p="2"
                        textAlign="center"
                        w="100px"
                    />
                    <Table.ColumnHeader
                        p="2"
                        textAlign="center"
                    >
                        <HStack
                            justify="center"
                            gap="1"
                        >
                            {t('name')}
                        </HStack>
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                        p="2"
                        textAlign="center"
                    >
                        <HStack
                            justify="center"
                            gap="1"
                        >
                            {t('game')}
                        </HStack>
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                        p="2"
                        textAlign="center"
                    >
                        <HStack
                            justify="center"
                            gap="1"
                        >
                            {t('nationality')}
                        </HStack>
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                        p="2"
                        textAlign="center"
                    >
                        <HStack
                            justify="center"
                            gap="1"
                        >
                            {t('currentTeam')}
                        </HStack>
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                        p="2"
                        textAlign="center"
                        w="150px"
                    >
                        <HStack
                            justify="center"
                            gap="1"
                        >
                            {t('actions')}
                        </HStack>
                    </Table.ColumnHeader>
                </>
            }
            renderRow={(player) => {
                const currentOrgPlayer = player.organizationPlayers?.find((op) => !op.end)
                const org = currentOrgPlayer?.organization

                return (
                    <>
                        <Table.Cell
                            p="2"
                            textAlign="center"
                        >
                            <Box
                                mx="auto"
                                w="80px"
                                h="80px"
                                position="relative"
                                overflow="hidden"
                                borderRadius="md"
                                bg="gray.800"
                            >
                                {player.imageUrl && (
                                    <Image
                                        src={player.imageUrl}
                                        alt={player.name}
                                        fill
                                        sizes="80px"
                                        style={{ objectFit: 'cover' }}
                                    />
                                )}
                            </Box>
                        </Table.Cell>
                        <Table.Cell
                            p="2"
                            textAlign="center"
                        >
                            <Text fontWeight="bold">{player.name}</Text>
                        </Table.Cell>
                        <Table.Cell
                            p="2"
                            textAlign="center"
                        >
                            {player.game?.imageUrl ? (
                                <HStack justify="center">
                                    <Box
                                        w="30px"
                                        h="30px"
                                        position="relative"
                                    >
                                        <Image
                                            src={player.game.imageUrl}
                                            alt={player.game.name}
                                            fill
                                            sizes="30px"
                                            style={{ objectFit: 'contain' }}
                                        />
                                    </Box>
                                    <Text>{player.game.name}</Text>
                                </HStack>
                            ) : (
                                <Text>{player.game?.name || '-'}</Text>
                            )}
                        </Table.Cell>
                        <Table.Cell
                            p="2"
                            textAlign="center"
                        >
                            {player.nationality ? (
                                <HStack justify="center">
                                    <ReactCountryFlag
                                        svg
                                        countryCode={player.nationality}
                                        style={{ width: '2em', height: '2em' }}
                                    />
                                    <Text>
                                        {countries.find((c) => c.value === player.nationality)?.label ||
                                            player.nationality.toUpperCase()}
                                    </Text>
                                </HStack>
                            ) : (
                                '-'
                            )}
                        </Table.Cell>
                        <Table.Cell
                            p="2"
                            textAlign="center"
                        >
                            {org ? (
                                <HStack justify="center">
                                    {org.imageUrl && (
                                        <Box
                                            w="30px"
                                            h="30px"
                                            position="relative"
                                        >
                                            <Image
                                                src={org.imageUrl}
                                                alt={org.name}
                                                fill
                                                sizes="30px"
                                                style={{ objectFit: 'contain' }}
                                            />
                                        </Box>
                                    )}
                                    <Text>{org.name}</Text>
                                </HStack>
                            ) : (
                                <Text color="gray.500">{t('noneTeam')}</Text>
                            )}
                        </Table.Cell>
                        <Table.Cell
                            p="2"
                            textAlign="center"
                        >
                            <HStack justify="center">
                                <IconButton
                                    variant="outline"
                                    onClick={() => onEdit(player)}
                                >
                                    <LuPencil />
                                </IconButton>
                                <IconButton
                                    variant="outline"
                                    onClick={() => onDelete(player.id)}
                                >
                                    <LuTrash />
                                </IconButton>
                            </HStack>
                        </Table.Cell>
                    </>
                )
            }}
        />
    )
}
