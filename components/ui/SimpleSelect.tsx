'use client'

import { useMemo } from 'react'
import { createListCollection, Portal, Select, type BoxProps } from '@chakra-ui/react'

type SimpleSelectProps<V extends string> = {
    value: V
    onChange: (value: V) => void
    options: { value: V; label: string }[]
    width?: BoxProps['width']
    'aria-label'?: string
}

/** Liste déroulante courte, sans recherche, avec toujours une valeur choisie (tri, filtre à quelques options). */
export function SimpleSelect<V extends string>({
    value,
    onChange,
    options,
    width = 'full',
    'aria-label': ariaLabel,
}: SimpleSelectProps<V>) {
    const collection = useMemo(() => createListCollection({ items: options }), [options])

    return (
        <Select.Root
            collection={collection}
            value={[value]}
            onValueChange={(e) => {
                if (e.value[0]) onChange(e.value[0] as V)
            }}
            width={width}
            positioning={{ sameWidth: true }}
        >
            <Select.HiddenSelect />
            <Select.Control>
                <Select.Trigger aria-label={ariaLabel}>
                    <Select.ValueText />
                </Select.Trigger>
                <Select.IndicatorGroup>
                    <Select.Indicator />
                </Select.IndicatorGroup>
            </Select.Control>
            <Portal>
                <Select.Positioner>
                    <Select.Content>
                        {collection.items.map((item) => (
                            <Select.Item
                                key={item.value}
                                item={item}
                            >
                                {item.label}
                                <Select.ItemIndicator />
                            </Select.Item>
                        ))}
                    </Select.Content>
                </Select.Positioner>
            </Portal>
        </Select.Root>
    )
}
