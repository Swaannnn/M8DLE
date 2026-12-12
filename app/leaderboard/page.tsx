'use client'

import { useState } from 'react'
import { Text, VStack } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { tuskerGrotesk } from '@/lib/fonts'
import { LeaderboardTab } from '@/types/leaderboard'
import { LeaderboardTabs } from '@/components/leaderboard/LeaderboardTabs'
import { GlobalLeaderboard } from '@/components/leaderboard/GlobalLeaderboard'
import { PeriodLeaderboard } from '@/components/leaderboard/PeriodLeaderboard'

const Leaderboard = () => {
    const t = useTranslations('leaderboard')
    const [activeTab, setActiveTab] = useState<LeaderboardTab>('global')

    return (
        <VStack
            w="90vw"
            maxW="1200px"
            mx="auto"
            gap="1rem"
        >
            <Text
                as="h1"
                fontSize={{ base: '2.5rem', md: '4rem' }}
                className={tuskerGrotesk.className}
            >
                {t('leaderboardFullCaps')}
            </Text>
            <LeaderboardTabs
                value={activeTab}
                onChange={setActiveTab}
            />
            {activeTab === 'global' ? (
                <GlobalLeaderboard />
            ) : (
                // `key` remet la pagination à zéro en changeant de période.
                <PeriodLeaderboard
                    key={activeTab}
                    period={activeTab}
                />
            )}
        </VStack>
    )
}

export default Leaderboard
