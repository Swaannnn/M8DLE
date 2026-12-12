'use client'

import { HStack, Image, Spinner, Table, Text, useBreakpointValue } from '@chakra-ui/react'
import { useState } from 'react'
import useSWR from 'swr'
import { useFormatter, useTranslations } from 'next-intl'
import { fetcher, ApiError } from '@/utils/apiClient'
import { LeaderboardPeriod, PeriodLeaderboardData, PeriodLeaderboardUser } from '@/types/leaderboard'
import { ApiErrorContainer } from '@/components/ApiErrorContainer'
import { ApiErrorMessage } from '@/components/ApiErrorMessage'
import { useApiErrorToast } from '@/hooks/use-api-error-toast'
import { LeaderboardPagination } from '@/components/leaderboard/LeaderboardPagination'
import constantsParams from '@/constants/constantsParams'
import { getProfileAvatar } from '@/utils/userUtils'

const PeriodLeaderboardRow = ({ item, rank }: { item: PeriodLeaderboardUser; rank: number }) => (
    <Table.Row>
        <Table.Cell>{rank}.</Table.Cell>
        <Table.Cell>
            <HStack gap={2}>
                <Image
                    src={getProfileAvatar(item)}
                    alt="user avatar"
                    width={8}
                    height={8}
                    borderRadius="999px"
                />
                {item.username}
            </HStack>
        </Table.Cell>
        <Table.Cell textAlign="center">{item.wins}</Table.Cell>
        <Table.Cell textAlign="center">{item.averageAttempts ?? '—'}</Table.Cell>
    </Table.Row>
)

/**
 * Classement sur la période en cours : victoires et moyenne d'essais
 * (nombre d'essais pour le classement du jour).
 */
export const PeriodLeaderboard = ({ period }: { period: LeaderboardPeriod }) => {
    const [page, setPage] = useState(1)
    const { data, error, isLoading } = useSWR<PeriodLeaderboardData, ApiError>(
        `/api/m8dle/leaderboard/${period}?page=${page}`,
        fetcher
    )
    const isMobile = useBreakpointValue({ base: true, md: false })
    const t = useTranslations('leaderboard')
    const format = useFormatter()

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
    const isDay = period === 'day'

    // La date de début est un jour calendaire : on la lit en UTC pour ne pas décaler d'un jour.
    const periodStart = data ? new Date(`${data.startDate}T00:00:00Z`) : null
    const month = periodStart ? format.dateTime(periodStart, { month: 'long', timeZone: 'UTC' }) : ''

    return (
        <>
            {data && (
                <Text>
                    {t(`periodDescription.${period}`, {
                        month,
                        // Pour l'élision en français : « d'avril » et non « de avril ».
                        monthStartsWithVowel: /^[aeiouyàâéèêîôû]/i.test(month) ? 'yes' : 'no',
                        year: data.startDate.slice(0, 4),
                    })}
                </Text>
            )}
            {error && <ApiErrorMessage error={error} />}
            {data && users.length === 0 ? (
                <Text color="fg.muted">{t('noResults')}</Text>
            ) : (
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
                            <Table.ColumnHeader textAlign="center">
                                {isDay
                                    ? isMobile
                                        ? t('nbAttemptsDayShort')
                                        : t('nbAttemptsDay')
                                    : isMobile
                                      ? t('nbAttemptsShort')
                                      : t('nbAttempts')}
                            </Table.ColumnHeader>
                        </Table.Row>
                    </Table.Header>
                    <Table.Body>
                        {users.map((item, index) => (
                            <PeriodLeaderboardRow
                                key={item.id}
                                item={item}
                                rank={(page - 1) * constantsParams.LEADERBOARD_PAGE_SIZE + index + 1}
                            />
                        ))}
                    </Table.Body>
                </Table.Root>
            )}
            <LeaderboardPagination
                total={total}
                page={page}
                onPageChange={setPage}
            />
        </>
    )
}
