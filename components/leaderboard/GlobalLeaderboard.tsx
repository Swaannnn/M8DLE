'use client'

import { HStack, Image, Spinner, Table, Text, useBreakpointValue } from '@chakra-ui/react'
import { useState } from 'react'
import { fetcher, ApiError } from '@/utils/apiClient'
import useSWR from 'swr'
import { LeaderboardData, LeaderboardUser } from '@/types/leaderboard'
import { ApiErrorContainer } from '@/components/ApiErrorContainer'
import { ApiErrorMessage } from '@/components/ApiErrorMessage'
import { useApiErrorToast } from '@/hooks/use-api-error-toast'
import constantsParams from '@/constants/constantsParams'
import { getProfileAvatar } from '@/utils/userUtils'
import { LeaderboardPagination } from '@/components/leaderboard/LeaderboardPagination'
import { useTranslations } from 'next-intl'

const LeaderboardRow = ({ item, index, page }: { item: LeaderboardUser; index: number; page: number }) => {
    const avatarUrl = getProfileAvatar(item)

    return (
        <Table.Row>
            <Table.Cell>{(page - 1) * constantsParams.LEADERBOARD_PAGE_SIZE + index + 1}.</Table.Cell>
            <Table.Cell>
                <HStack gap={2}>
                    <Image
                        src={avatarUrl}
                        alt="user avatar"
                        width={8}
                        height={8}
                        borderRadius="999px"
                    />
                    {item.username}
                </HStack>
            </Table.Cell>
            <Table.Cell textAlign="center">{item.wins}</Table.Cell>
            <Table.Cell textAlign="center">{item.winstreak > 0 ? `${item.winstreak}` : '—'}</Table.Cell>
            <Table.Cell textAlign="center">{item.averageAttempts}</Table.Cell>
        </Table.Row>
    )
}

/**
 * Classement global : victoires, série en cours et moyenne d'essais sur toutes les parties.
 */
export const GlobalLeaderboard = () => {
    const [page, setPage] = useState(1)
    const { data, error, isLoading } = useSWR<LeaderboardData, ApiError>(`/api/m8dle/leaderboard?page=${page}`, fetcher)
    const isMobile = useBreakpointValue({ base: true, md: false })
    const t = useTranslations('leaderboard')

    useApiErrorToast(error)

    if (isLoading) {
        return (
            <Spinner
                marginTop="3rem"
                size="xl"
            />
        )
    }

    if (error && error.statusCode >= 500) {
        return <ApiErrorContainer error={error} />
    }

    const users = data?.users ?? []
    const total = data?.total ?? 0

    return (
        <>
            <Text>{t('leaderboardDescription')}</Text>
            {error && <ApiErrorMessage error={error} />}
            <Table.Root
                size="sm"
                variant="outline"
                interactive
            >
                <Table.Header>
                    <Table.Row>
                        <Table.ColumnHeader></Table.ColumnHeader>
                        <Table.ColumnHeader>{t('player')}</Table.ColumnHeader>
                        <Table.ColumnHeader textAlign="center">{t('victories')}</Table.ColumnHeader>
                        <Table.ColumnHeader textAlign="center">{t('winstreak')}</Table.ColumnHeader>
                        <Table.ColumnHeader textAlign="center">
                            {isMobile ? t('nbAttemptsShort') : t('nbAttempts')}
                        </Table.ColumnHeader>
                    </Table.Row>
                </Table.Header>
                <Table.Body>
                    {users.map((item, index) => (
                        <LeaderboardRow
                            key={item.id}
                            item={item}
                            index={index}
                            page={page}
                        />
                    ))}
                </Table.Body>
            </Table.Root>
            <LeaderboardPagination
                total={total}
                page={page}
                onPageChange={setPage}
            />
        </>
    )
}
