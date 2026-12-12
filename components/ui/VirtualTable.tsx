'use client'

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Box, Table } from '@chakra-ui/react'
import { useWindowVirtualizer } from '@tanstack/react-virtual'

/** Hauteur de la NavBar fixe : l'en-tête du tableau se colle juste en dessous. */
const NAVBAR_HEIGHT = '73px'

type VirtualTableProps<T> = {
    items: T[]
    getItemKey: (item: T) => string
    /** Hauteur estimée d'une ligne en px ; la hauteur réelle est mesurée au rendu. */
    estimateSize: number
    /** Nombre de colonnes, pour les lignes d'espacement. */
    columnCount: number
    minW: string
    /** Les `Table.ColumnHeader` de l'en-tête. */
    header: ReactNode
    /** Les `Table.Cell` d'une ligne. */
    renderRow: (item: T) => ReactNode
    overscan?: number
}

/**
 * Tableau Chakra dont seules les lignes visibles sont rendues, avec le scroll de la page.
 * Les lignes restent dans le flux du `<table>` (lignes d'espacement en haut et en bas) pour garder l'alignement des colonnes.
 */
export function VirtualTable<T>({
    items,
    getItemKey,
    estimateSize,
    columnCount,
    minW,
    header,
    renderRow,
    overscan = 8,
}: VirtualTableProps<T>) {
    const bodyRef = useRef<HTMLTableSectionElement>(null)
    const [scrollMargin, setScrollMargin] = useState(0)

    // Position du corps du tableau dans la page : elle bouge si le contenu au-dessus change (filtres, redimensionnement).
    useLayoutEffect(() => {
        const measure = () => {
            if (!bodyRef.current) return
            setScrollMargin(Math.round(bodyRef.current.getBoundingClientRect().top + window.scrollY))
        }
        measure()
        const observer = new ResizeObserver(measure)
        observer.observe(document.body)
        return () => observer.disconnect()
    }, [])

    const virtualizer = useWindowVirtualizer({
        count: items.length,
        estimateSize: () => estimateSize,
        getItemKey: (index) => getItemKey(items[index]),
        overscan,
        scrollMargin,
    })

    const virtualItems = virtualizer.getVirtualItems()
    const paddingTop = virtualItems.length > 0 ? virtualItems[0].start - scrollMargin : 0
    const paddingBottom =
        virtualItems.length > 0
            ? virtualizer.getTotalSize() - (virtualItems[virtualItems.length - 1].end - scrollMargin)
            : 0

    return (
        <Box
            // En dessous de lg le tableau défile horizontalement ; `clip` au-delà permet à l'en-tête de coller à la fenêtre.
            overflowX={{ base: 'auto', lg: 'clip' }}
            w="full"
            bg="bg"
            borderRadius="md"
            borderWidth="1px"
        >
            <Table.Root
                size="md"
                variant="line"
                interactive
                minW={minW}
                // Largeurs fixées par l'en-tête : elles ne bougent plus selon les lignes rendues. Les colonnes sans `w` se partagent le reste.
                tableLayout="fixed"
                // En `collapse`, les bordures d'un en-tête collant restent en place pendant le scroll ; en `separate` elles le suivent.
                borderCollapse="separate"
                borderSpacing="0"
                css={{ '& td': { overflowWrap: 'anywhere' } }}
            >
                <Table.Header
                    position="sticky"
                    top={NAVBAR_HEIGHT}
                    zIndex="1"
                    bg="bg"
                    // Trait du haut quand l'en-tête est collé (le bord du conteneur est alors sorti de l'écran).
                    css={{ '& th': { boxShadow: '0 -1px 0 0 {colors.border}' } }}
                >
                    <Table.Row bg="blackAlpha.300">{header}</Table.Row>
                </Table.Header>
                <Table.Body ref={bodyRef}>
                    {paddingTop > 0 && (
                        <SpacerRow
                            height={paddingTop}
                            columnCount={columnCount}
                        />
                    )}
                    {virtualItems.map((virtualItem) => {
                        const item = items[virtualItem.index]
                        return (
                            <Table.Row
                                key={virtualItem.key}
                                data-index={virtualItem.index}
                                ref={virtualizer.measureElement}
                                transition="background 0.2s"
                            >
                                {renderRow(item)}
                            </Table.Row>
                        )
                    })}
                    {paddingBottom > 0 && (
                        <SpacerRow
                            height={paddingBottom}
                            columnCount={columnCount}
                        />
                    )}
                </Table.Body>
            </Table.Root>
        </Box>
    )
}

function SpacerRow({ height, columnCount }: { height: number; columnCount: number }) {
    return (
        <tr aria-hidden>
            <td
                colSpan={columnCount}
                style={{ height, padding: 0, border: 0 }}
            />
        </tr>
    )
}
