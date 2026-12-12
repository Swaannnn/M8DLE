import { useState, useMemo } from 'react'
import { Badge, VStack, HStack, Stack, Button, AbsoluteCenter, Spinner, Dialog, Portal, Text } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import { LuImageOff, LuPlus } from 'react-icons/lu'
import { OrganizationsTable } from './OrganizationsTable'
import { OrganizationForm } from './OrganizationForm'
import { MISSING_IMAGES_KEY, MissingImagesDialog } from './MissingImagesDialog'
import type { MissingImagesResponse } from '@/types/organization'
import useSWR from 'swr'
import { fetcher, type ApiError } from '@/utils/apiClient'
import type { Organization } from '@prisma/client'
import { ApiErrorMessage } from '@/components/ApiErrorMessage'
import { ListCount } from '@/components/admin/ListCount'
import { ClearableInput } from '@/components/ui/ClearableInput'
import { SimpleSelect } from '@/components/ui/SimpleSelect'
import { useApiErrorToast, useShowApiErrorToast } from '@/hooks/use-api-error-toast'

type OrganizationSort = 'nameAsc' | 'nameDesc'

export function OrganizationsTab() {
    const t = useTranslations('admin')
    const showApiErrorToast = useShowApiErrorToast()

    const {
        data: organizations,
        error,
        mutate,
        isLoading,
    } = useSWR<Organization[], ApiError>('/api/organizations', fetcher)

    useApiErrorToast(error)

    // Même clé SWR que la popup : le compteur suit les images ajoutées sans requête de plus.
    const { data: missingImages } = useSWR<MissingImagesResponse>(MISSING_IMAGES_KEY, fetcher)
    const missingImagesCount = missingImages?.organizations.length ?? 0
    const [isMissingImagesOpen, setIsMissingImagesOpen] = useState(false)

    const deleteOrganization = async (orgId: string) => {
        try {
            await fetcher(`/api/organizations?organizationId=${orgId}`, { method: 'DELETE' })
            mutate()
        } catch (err) {
            showApiErrorToast(err)
        }
    }

    const locale = useLocale()
    const [searchName, setSearchName] = useState('')
    const [sort, setSort] = useState<OrganizationSort>('nameAsc')
    const [editingOrg, setEditingOrg] = useState<Organization | null>(null)
    const [isFormOpen, setIsFormOpen] = useState(false)
    const [orgToDelete, setOrgToDelete] = useState<string | null>(null)

    const sortOptions = useMemo(
        () =>
            [
                { value: 'nameAsc', label: t('sortNameAsc') },
                { value: 'nameDesc', label: t('sortNameDesc') },
            ] satisfies { value: OrganizationSort; label: string }[],
        [t]
    )

    const filteredOrganizations = useMemo(() => {
        if (!organizations) return []
        const query = searchName.toLowerCase()
        const filtered = organizations.filter((org) => org.name.toLowerCase().includes(query))
        const direction = sort === 'nameDesc' ? -1 : 1
        return filtered.sort((a, b) => direction * a.name.localeCompare(b.name, locale))
    }, [organizations, searchName, sort, locale])

    const confirmDelete = async () => {
        if (!orgToDelete) return
        await deleteOrganization(orgToDelete)
        setOrgToDelete(null)
    }

    const requestDelete = (orgId: string) => {
        setOrgToDelete(orgId)
    }

    const openCreateForm = () => {
        setEditingOrg(null)
        setIsFormOpen(true)
    }

    const openEditForm = (org: Organization) => {
        setEditingOrg(org)
        setIsFormOpen(true)
    }

    return (
        <>
            <VStack
                align="stretch"
                gap="1rem"
            >
                <Stack
                    direction={{ base: 'column', lg: 'row' }}
                    justify="space-between"
                    gap="1rem"
                >
                    <ClearableInput
                        placeholder={t('searchOrganization')}
                        value={searchName}
                        onValueChange={setSearchName}
                        maxW={{ base: 'full', lg: '400px' }}
                    />
                    <Stack
                        direction={{ base: 'column', md: 'row' }}
                        gap="0.75rem"
                    >
                        {missingImagesCount > 0 && (
                            <Button
                                variant="outline"
                                onClick={() => setIsMissingImagesOpen(true)}
                                w={{ base: 'full', lg: 'auto' }}
                            >
                                <LuImageOff /> {t('missingImagesButton')}
                                <Badge variant="solid">{missingImagesCount}</Badge>
                            </Button>
                        )}
                        <Button
                            variant="outline"
                            onClick={openCreateForm}
                            w={{ base: 'full', lg: 'auto' }}
                        >
                            <LuPlus /> {t('addOrganization')}
                        </Button>
                    </Stack>
                </Stack>

                {organizations && (
                    <HStack
                        justify="space-between"
                        mt="0.5rem"
                    >
                        <ListCount
                            label="organizationsCount"
                            shown={filteredOrganizations.length}
                            total={organizations.length}
                        />
                        <SimpleSelect
                            aria-label={t('sortBy')}
                            value={sort}
                            onChange={setSort}
                            options={sortOptions}
                            width="220px"
                        />
                    </HStack>
                )}

                {error ? (
                    <ApiErrorMessage error={error} />
                ) : isLoading || !organizations ? (
                    <AbsoluteCenter>
                        <Spinner
                            marginTop="3rem"
                            size="xl"
                        />
                    </AbsoluteCenter>
                ) : (
                    <OrganizationsTable
                        organizations={filteredOrganizations}
                        onEdit={openEditForm}
                        onDelete={requestDelete}
                    />
                )}
            </VStack>

            <OrganizationForm
                open={isFormOpen}
                onClose={() => setIsFormOpen(false)}
                organization={editingOrg}
                onSuccess={() => {
                    setIsFormOpen(false)
                    mutate()
                }}
            />

            <MissingImagesDialog
                open={isMissingImagesOpen}
                onClose={() => setIsMissingImagesOpen(false)}
            />

            <Dialog.Root
                open={!!orgToDelete}
                onOpenChange={(details) => !details.open && setOrgToDelete(null)}
            >
                <Portal>
                    <Dialog.Backdrop />
                    <Dialog.Positioner>
                        <Dialog.Content
                            bg="bg.panel"
                            color="fg"
                        >
                            <Dialog.Header>
                                <Dialog.Title fontSize="xl">{t('deleteConfirmOrgTitle')}</Dialog.Title>
                            </Dialog.Header>
                            <Dialog.Body>
                                <Text>{t('deleteConfirmOrgText')}</Text>
                            </Dialog.Body>
                            <Dialog.Footer mt="1rem">
                                <Button
                                    variant="outline"
                                    onClick={() => setOrgToDelete(null)}
                                >
                                    {t('cancel')}
                                </Button>
                                <Button
                                    colorPalette="red"
                                    onClick={confirmDelete}
                                >
                                    {t('deleteOrganization')}
                                </Button>
                            </Dialog.Footer>
                        </Dialog.Content>
                    </Dialog.Positioner>
                </Portal>
            </Dialog.Root>
        </>
    )
}
