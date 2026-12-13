'use client'

import { grey, lightGreyLightMode, pink } from '@/constants/colors'
import { Box, Center, Grid, GridItem, Spinner, Text } from '@chakra-ui/react'
import { useEffect, useRef, useState } from 'react'
import { useColorMode } from './ui/color-mode'
import { getDaysOfMonth, getFirstDayOfMonth } from '@/utils/dateUtils'
import { useTranslations } from 'next-intl'
import { Tooltip } from './ui/tooltip'
import { DailyM8DLEResultWithAttemptsCount } from '@/types/m8dleResults'

const TAP_TOOLTIP_DURATION_MS = 1000

const CurrentMonthCalendar = ({
    results,
    loading,
    date,
}: {
    results: DailyM8DLEResultWithAttemptsCount[]
    loading: boolean
    date: Date
}) => {
    const { colorMode } = useColorMode()
    const t = useTranslations('calendar')
    const [openDay, setOpenDay] = useState<number | null>(null)
    const closeTimeout = useRef<ReturnType<typeof setTimeout>>(undefined)

    useEffect(() => () => clearTimeout(closeTimeout.current), [])

    const openOnTap = (day: number) => {
        setOpenDay(day)
        clearTimeout(closeTimeout.current)
        closeTimeout.current = setTimeout(
            () => setOpenDay((prev) => (prev === day ? null : prev)),
            TAP_TOOLTIP_DURATION_MS
        )
    }

    if (loading) {
        return (
            <Center flex="1">
                <Spinner size="xl" />
            </Center>
        )
    }

    const firstDay = getFirstDayOfMonth(date).getDay()
    const startOffset = (firstDay + 6) % 7
    const days = getDaysOfMonth(date)
    const invalidGrey = colorMode === 'light' ? lightGreyLightMode : grey
    const daysOfWeek = t.raw('days') as string[]
    const resultsByDay = new Map<number, DailyM8DLEResultWithAttemptsCount>()

    for (const result of results) {
        resultsByDay.set(new Date(result.date).getDate(), result)
    }

    return (
        <Grid
            templateColumns="repeat(7, 1fr)"
            gap={2}
        >
            {daysOfWeek.map((day, index) => (
                <GridItem
                    key={index}
                    borderRadius="md"
                    p={2}
                    border={`1px solid ${invalidGrey}`}
                >
                    <Text textAlign="center">{day}</Text>
                </GridItem>
            ))}

            {Array.from({ length: startOffset }).map((_, index) => (
                <GridItem key={`empty-${index}`} />
            ))}

            {Array.from({ length: days }).map((_, index) => {
                const day = index + 1
                const result = resultsByDay.get(day)
                const isVictory = result?.success ?? false
                const attemptsCount = result?._count.attempts ?? 0

                const cell = (
                    <Box
                        textAlign="center"
                        borderRadius="md"
                        p={2}
                        bg={isVictory ? pink : invalidGrey}
                        color={isVictory ? 'black' : 'white'}
                        cursor={isVictory ? 'pointer' : 'default'}
                        onClick={isVictory ? () => openOnTap(day) : undefined}
                    >
                        {day}
                    </Box>
                )

                if (!isVictory) {
                    return <GridItem key={day}>{cell}</GridItem>
                }

                return (
                    <GridItem key={day}>
                        <Tooltip
                            content={`${attemptsCount} ${attemptsCount > 1 ? t('tries') : t('try')}`}
                            openDelay={50}
                            closeDelay={100}
                            closeOnClick={false}
                            open={openDay === day}
                            onOpenChange={({ open }) => setOpenDay((prev) => (open ? day : prev === day ? null : prev))}
                            showArrow
                        >
                            {cell}
                        </Tooltip>
                    </GridItem>
                )
            })}
        </Grid>
    )
}

export default CurrentMonthCalendar
