import { Text } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'

type ListCountProps = {
    /** Clé de traduction `admin.*` qui prend `count`, par exemple `playersCount`. */
    label: 'playersCount' | 'organizationsCount' | 'gamesCount' | 'usersCount'
    shown: number
    total: number
}

/** « 110 joueurs », ou « 12 joueurs sur 110 » quand des filtres masquent une partie de la liste. */
export function ListCount({ label, shown, total }: ListCountProps) {
    const t = useTranslations('admin')

    return (
        <Text
            color="fg.muted"
            fontSize="sm"
        >
            {t(label, { count: shown })}
            {shown !== total && ` ${t('outOfTotal', { total })}`}
        </Text>
    )
}
