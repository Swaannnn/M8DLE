'use client'

import { ButtonGroup, IconButton, Pagination, useBreakpointValue } from '@chakra-ui/react'
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu'
import constantsParams from '@/constants/constantsParams'

type Props = {
    total: number
    page: number
    onPageChange: (page: number) => void
}

/**
 * Pagination commune aux classements. Ne s'affiche que s'il y a plus d'une page.
 */
export const LeaderboardPagination = ({ total, page, onPageChange }: Props) => {
    const isMobile = useBreakpointValue({ base: true, md: false })

    if (total <= constantsParams.LEADERBOARD_PAGE_SIZE) return null

    const goTo = (target: number) => {
        onPageChange(target)
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    return (
        <Pagination.Root
            count={total}
            pageSize={constantsParams.LEADERBOARD_PAGE_SIZE}
            page={page}
            siblingCount={isMobile ? 0 : 1}
            boundaryCount={1}
        >
            <ButtonGroup
                variant="ghost"
                size="sm"
                wrap="wrap"
            >
                <Pagination.PrevTrigger asChild>
                    <IconButton onClick={() => goTo(Math.max(page - 1, 1))}>
                        <LuChevronLeft />
                    </IconButton>
                </Pagination.PrevTrigger>

                <Pagination.Items
                    render={(paginationPage) => (
                        <IconButton
                            variant={{ base: 'ghost', _selected: 'outline' }}
                            onClick={() => goTo(paginationPage.value)}
                        >
                            {paginationPage.value}
                        </IconButton>
                    )}
                />

                <Pagination.NextTrigger asChild>
                    <IconButton onClick={() => goTo(page + 1)}>
                        <LuChevronRight />
                    </IconButton>
                </Pagination.NextTrigger>
            </ButtonGroup>
        </Pagination.Root>
    )
}
