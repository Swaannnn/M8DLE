'use client'

import { useState } from 'react'
import { Box, Button, HStack, VStack, Text, IconButton, Dialog, Portal, CloseButton } from '@chakra-ui/react'
import { ClearableInput } from '@/components/ui/ClearableInput'
import { useTranslations } from 'next-intl'
import type { Player } from '@/types/player'
import { LuPlus, LuTrash } from 'react-icons/lu'
import { SearchableSelect } from '@/components/ui/SearchableSelect'
import { CustomDatePicker } from '@/components/ui/DatePicker'
import { formatDateForInput } from '@/utils/dateUtils'
import { useCountries } from '@/utils/countries'
import useSWR from 'swr'
import { ImageUpload } from '@/components/ui/ImageUpload'
import { toaster } from '@/components/ui/toaster'
import { useShowApiErrorToast } from '@/hooks/use-api-error-toast'
import { fetcher } from '@/utils/apiClient'

type PlayerFormProps = {
    open: boolean
    onClose: () => void
    player?: Player | null
    onSuccess: () => void
}

type OrgPlayerForm = {
    organizationId: string
    start: string
    end: string | null
}

const toOrgPlayerForms = (player?: Player | null): OrgPlayerForm[] =>
    player?.organizationPlayers?.map((op) => ({
        organizationId: op.organizationId,
        start: formatDateForInput(op.start),
        end: formatDateForInput(op.end),
    })) || []

/**
 * `lazyMount` + `unmountOnExit` démontent le contenu à la fermeture (une fois l'animation
 * de sortie terminée) : les champs repartent des valeurs de `player` à chaque ouverture, sans
 * effet de synchronisation.
 */
export function PlayerForm({ open, onClose, player, onSuccess }: PlayerFormProps) {
    return (
        <Dialog.Root
            open={open}
            onOpenChange={(details) => !details.open && onClose()}
            size="xl"
            scrollBehavior="inside"
            closeOnInteractOutside={false}
            lazyMount
            unmountOnExit
        >
            <Portal>
                <Dialog.Backdrop />
                <Dialog.Positioner>
                    <Dialog.Content
                        bg="bg.panel"
                        color="fg"
                        p="4"
                    >
                        <PlayerFormContent
                            player={player}
                            onClose={onClose}
                            onSuccess={onSuccess}
                        />
                    </Dialog.Content>
                </Dialog.Positioner>
            </Portal>
        </Dialog.Root>
    )
}

function PlayerFormContent({ onClose, player, onSuccess }: Omit<PlayerFormProps, 'open'>) {
    const t = useTranslations('admin')
    const countries = useCountries()
    const showApiErrorToast = useShowApiErrorToast()

    const { data: games } = useSWR<{ id: string; name: string }[]>('/api/games', fetcher)
    const { data: orgs } = useSWR<{ id: string; name: string }[]>('/api/organizations', fetcher)

    const [name, setName] = useState(player?.name || '')
    const [birthDate, setBirthDate] = useState(formatDateForInput(player?.birthDate))
    const [nationality, setNationality] = useState(player?.nationality || '')
    const [imageUrl, setImageUrl] = useState(player?.imageUrl || '')
    const [gameId, setGameId] = useState(player?.gameId || '')
    const [orgPlayers, setOrgPlayers] = useState<OrgPlayerForm[]>(() => toOrgPlayerForms(player))
    const [loading, setLoading] = useState(false)
    // Passe à true au premier envoi refusé : les lignes sans organisation affichent alors leur erreur.
    const [showOrgErrors, setShowOrgErrors] = useState(false)

    const handleSubmit = async (e: React.SubmitEvent) => {
        e.preventDefault()

        if (orgPlayers.some((op) => !op.organizationId)) {
            setShowOrgErrors(true)
            toaster.create({ description: t('organizationRequired'), type: 'error', closable: true })
            return
        }

        setLoading(true)

        try {
            const url = '/api/players'
            const method = player ? 'PATCH' : 'POST'
            const body = {
                id: player?.id,
                name,
                birthDate: new Date(birthDate).toISOString(),
                nationality,
                imageUrl,
                gameId: gameId || null,
                organizationPlayers: orgPlayers.map((op) => ({
                    organizationId: op.organizationId,
                    start: new Date(op.start).toISOString(),
                    end: op.end ? new Date(op.end).toISOString() : null,
                })),
            }

            await fetcher(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            })

            toaster.create({
                description: player ? t('playerUpdated') : t('playerCreated'),
                type: 'info',
                closable: true,
            })
            onSuccess()
        } catch (error) {
            showApiErrorToast(error)
        } finally {
            setLoading(false)
        }
    }

    const addOrg = () => {
        setOrgPlayers([...orgPlayers, { organizationId: '', start: '', end: null }])
    }

    const removeOrg = (index: number) => {
        setOrgPlayers(orgPlayers.filter((_, i) => i !== index))
    }

    const updateOrg = (index: number, field: keyof OrgPlayerForm, value: string | null) => {
        const newOrgs = [...orgPlayers]
        newOrgs[index] = { ...newOrgs[index], [field]: value }
        setOrgPlayers(newOrgs)
    }

    return (
        <>
            <Dialog.Header>
                <Dialog.Title fontSize="2xl">{player ? t('editPlayer') : t('addPlayer')}</Dialog.Title>
            </Dialog.Header>

            <Dialog.Body>
                <form
                    id="player-form"
                    onSubmit={handleSubmit}
                >
                    <VStack
                        align="stretch"
                        gap="1rem"
                        maxW="800px"
                    >
                        <Box>
                            <Text mb="0.5rem">{t('name')}</Text>
                            <ClearableInput
                                required
                                value={name}
                                onValueChange={setName}
                            />
                        </Box>

                        <Box>
                            <Text
                                fontWeight="bold"
                                mb="0.5rem"
                            >
                                {t('birthDate')}
                            </Text>
                            <CustomDatePicker
                                required
                                value={birthDate}
                                onChange={setBirthDate}
                            />
                        </Box>

                        <Box>
                            <Text mb="0.5rem">{t('nationalityInput')}</Text>
                            <SearchableSelect
                                value={nationality}
                                onChange={setNationality}
                                options={countries}
                                placeholder={t('select')}
                            />
                        </Box>

                        <Box>
                            <Text mb="0.5rem">{t('image')}</Text>
                            <ImageUpload
                                value={imageUrl}
                                onChange={setImageUrl}
                            />
                        </Box>

                        <Box>
                            <Text mb="0.5rem">{t('game')}</Text>
                            <SearchableSelect
                                value={gameId}
                                onChange={setGameId}
                                options={games?.map((g) => ({ value: g.id, label: g.name })) || []}
                                placeholder={t('none')}
                            />
                        </Box>

                        <Box>
                            <HStack
                                justify="space-between"
                                mb="1rem"
                            >
                                <Text fontWeight="bold">{t('organizations')}</Text>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={addOrg}
                                >
                                    <LuPlus /> {t('addOrg')}
                                </Button>
                            </HStack>
                            <VStack
                                align="stretch"
                                gap="1rem"
                            >
                                {orgPlayers.map((op, i) => {
                                    const isOrgMissing = showOrgErrors && !op.organizationId

                                    return (
                                        <Box
                                            key={i}
                                            p="1rem"
                                            borderWidth="1px"
                                            borderRadius="md"
                                            borderColor={isOrgMissing ? 'border.error' : undefined}
                                        >
                                            <HStack
                                                align="end"
                                                gap="0.75rem"
                                            >
                                                <VStack
                                                    align="stretch"
                                                    flex="1"
                                                    minW="200px"
                                                >
                                                    <Text fontSize="sm">{t('organizations')}</Text>
                                                    <SearchableSelect
                                                        value={op.organizationId}
                                                        onChange={(val) => updateOrg(i, 'organizationId', val)}
                                                        options={
                                                            orgs?.map((o) => ({ value: o.id, label: o.name })) || []
                                                        }
                                                        placeholder={t('select')}
                                                    />
                                                </VStack>
                                                <VStack
                                                    align="stretch"
                                                    w="140px"
                                                    flex="0 0 140px"
                                                >
                                                    <Text fontSize="sm">{t('start')}</Text>
                                                    <CustomDatePicker
                                                        required
                                                        value={op.start}
                                                        onChange={(val) => updateOrg(i, 'start', val || '')}
                                                    />
                                                </VStack>
                                                <VStack
                                                    align="stretch"
                                                    w="140px"
                                                    flex="0 0 140px"
                                                >
                                                    <Text fontSize="sm">{t('end')}</Text>
                                                    <CustomDatePicker
                                                        value={op.end || null}
                                                        onChange={(val) => updateOrg(i, 'end', val)}
                                                    />
                                                </VStack>
                                                <IconButton
                                                    variant="outline"
                                                    onClick={() => removeOrg(i)}
                                                >
                                                    <LuTrash />
                                                </IconButton>
                                            </HStack>
                                            {isOrgMissing && (
                                                <Text
                                                    mt="0.5rem"
                                                    color="fg.error"
                                                    fontSize="sm"
                                                >
                                                    {t('organizationRequired')}
                                                </Text>
                                            )}
                                        </Box>
                                    )
                                })}
                            </VStack>
                        </Box>
                    </VStack>
                </form>
            </Dialog.Body>

            <Dialog.Footer mt="1rem">
                <Button
                    variant="outline"
                    disabled={loading}
                    onClick={onClose}
                >
                    {t('cancel')}
                </Button>
                <Button
                    type="submit"
                    form="player-form"
                    disabled={loading}
                >
                    {player ? t('editPlayer') : t('addPlayer')}
                </Button>
            </Dialog.Footer>

            <Dialog.CloseTrigger asChild>
                <CloseButton size="sm" />
            </Dialog.CloseTrigger>
        </>
    )
}
