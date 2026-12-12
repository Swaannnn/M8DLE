'use client'

import { Tabs } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { LEADERBOARD_PERIODS, LeaderboardTab } from '@/types/leaderboard'

const TABS: LeaderboardTab[] = ['global', ...LEADERBOARD_PERIODS]

type Props = {
    value: LeaderboardTab
    onChange: (tab: LeaderboardTab) => void
}

/**
 * Onglets pour passer du classement global aux classements par période.
 */
export const LeaderboardTabs = ({ value, onChange }: Props) => {
    const t = useTranslations('leaderboard.tabs')

    return (
        <Tabs.Root
            value={value}
            onValueChange={(details) => onChange(details.value as LeaderboardTab)}
            variant="line"
        >
            <Tabs.List>
                {TABS.map((tab) => (
                    <Tabs.Trigger
                        key={tab}
                        value={tab}
                    >
                        {t(tab)}
                    </Tabs.Trigger>
                ))}
            </Tabs.List>
        </Tabs.Root>
    )
}
