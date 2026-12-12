'use client'

import { useRef, type ComponentProps } from 'react'
import { CloseButton, Input, InputGroup, type InputGroupProps } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'

type ClearableInputProps = Omit<
    ComponentProps<typeof Input>,
    'value' | 'onChange' | 'w' | 'width' | 'maxW' | 'flex'
> & {
    value: string
    onValueChange: (value: string) => void
    /** Taille portée par le groupe, pour que la croix reste dans le champ. */
    w?: InputGroupProps['w']
    maxW?: InputGroupProps['maxW']
    flex?: InputGroupProps['flex']
}

/** Champ texte avec une croix à droite pour effacer son contenu, affichée seulement s'il n'est pas vide. */
export function ClearableInput({ value, onValueChange, w = 'full', maxW, flex, ...inputProps }: ClearableInputProps) {
    const t = useTranslations('ui')
    const inputRef = useRef<HTMLInputElement>(null)

    return (
        <InputGroup
            w={w}
            maxW={maxW}
            flex={flex}
            endElement={
                value ? (
                    <CloseButton
                        size="xs"
                        me="-2"
                        aria-label={t('clearInput')}
                        onClick={() => {
                            onValueChange('')
                            inputRef.current?.focus()
                        }}
                    />
                ) : undefined
            }
        >
            <Input
                ref={inputRef}
                value={value}
                onChange={(e) => onValueChange(e.target.value)}
                {...inputProps}
            />
        </InputGroup>
    )
}
