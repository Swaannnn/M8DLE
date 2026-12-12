import { useState, useMemo } from 'react'
import { VStack, HStack, Stack, AbsoluteCenter, Spinner, Dialog, Portal, Text, Button } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import { UsersTable } from './UsersTable'
import { UserForm } from './UserForm'
import useSWR from 'swr'
import { fetcher, type ApiError } from '@/utils/apiClient'
import type { User } from '@prisma/client'
import { ApiErrorMessage } from '@/components/ApiErrorMessage'
import { ListCount } from '@/components/admin/ListCount'
import { ClearableInput } from '@/components/ui/ClearableInput'
import { SimpleSelect } from '@/components/ui/SimpleSelect'
import { useApiErrorToast, useShowApiErrorToast } from '@/hooks/use-api-error-toast'

type UserSort = 'nameAsc' | 'nameDesc' | 'newest' | 'oldest'

export function UsersTab() {
    const t = useTranslations('admin')
    const showApiErrorToast = useShowApiErrorToast()

    const { data: users, error, mutate, isLoading } = useSWR<User[], ApiError>('/api/users', fetcher)

    useApiErrorToast(error)

    const deleteUser = async (userId: string) => {
        try {
            await fetcher(`/api/users?userId=${userId}`, { method: 'DELETE' })
            mutate()
        } catch (err) {
            showApiErrorToast(err)
        }
    }

    const locale = useLocale()
    const [searchQuery, setSearchQuery] = useState('')
    const [sort, setSort] = useState<UserSort>('newest')
    const [editingUser, setEditingUser] = useState<User | null>(null)
    const [isFormOpen, setIsFormOpen] = useState(false)
    const [userToDelete, setUserToDelete] = useState<string | null>(null)

    const sortOptions = useMemo(
        () =>
            [
                { value: 'newest', label: t('sortNewestSignup') },
                { value: 'oldest', label: t('sortOldestSignup') },
                { value: 'nameAsc', label: t('sortNameAsc') },
                { value: 'nameDesc', label: t('sortNameDesc') },
            ] satisfies { value: UserSort; label: string }[],
        [t]
    )

    const filteredUsers = useMemo(() => {
        if (!users) return []
        const q = searchQuery.toLowerCase()
        const filtered = users.filter(
            (u) =>
                u.username.toLowerCase().includes(q) ||
                u.discordId.toLowerCase().includes(q) ||
                (u.email && u.email.toLowerCase().includes(q))
        )

        // Les dates arrivent en chaînes ISO dans le JSON.
        const createdTime = (user: User) => new Date(user.createdAt).getTime()
        return filtered.sort((a, b) => {
            switch (sort) {
                case 'oldest':
                    return createdTime(a) - createdTime(b)
                case 'nameAsc':
                    return a.username.localeCompare(b.username, locale)
                case 'nameDesc':
                    return b.username.localeCompare(a.username, locale)
                default:
                    return createdTime(b) - createdTime(a)
            }
        })
    }, [users, searchQuery, sort, locale])

    const confirmDelete = async () => {
        if (!userToDelete) return
        await deleteUser(userToDelete)
        setUserToDelete(null)
    }

    const requestDelete = (userId: string) => {
        setUserToDelete(userId)
    }

    const openEditForm = (user: User) => {
        setEditingUser(user)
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
                    gap="0.5rem"
                >
                    <ClearableInput
                        placeholder={t('searchUser')}
                        value={searchQuery}
                        onValueChange={setSearchQuery}
                        maxW={{ base: 'full', lg: '500px' }}
                    />
                </Stack>

                {users && (
                    <HStack
                        justify="space-between"
                        mt="0.5rem"
                    >
                        <ListCount
                            label="usersCount"
                            shown={filteredUsers.length}
                            total={users.length}
                        />
                        <SimpleSelect
                            aria-label={t('sortBy')}
                            value={sort}
                            onChange={setSort}
                            options={sortOptions}
                            width="240px"
                        />
                    </HStack>
                )}

                {error ? (
                    <ApiErrorMessage error={error} />
                ) : isLoading || !users ? (
                    <AbsoluteCenter>
                        <Spinner
                            marginTop="3rem"
                            size="xl"
                        />
                    </AbsoluteCenter>
                ) : (
                    <UsersTable
                        users={filteredUsers}
                        onEdit={openEditForm}
                        onDelete={requestDelete}
                    />
                )}
            </VStack>

            <UserForm
                open={isFormOpen}
                onClose={() => setIsFormOpen(false)}
                onSuccess={() => {
                    setIsFormOpen(false)
                    mutate()
                }}
                user={editingUser}
            />

            <Dialog.Root
                open={!!userToDelete}
                onOpenChange={(details) => !details.open && setUserToDelete(null)}
            >
                <Portal>
                    <Dialog.Backdrop />
                    <Dialog.Positioner>
                        <Dialog.Content
                            bg="bg.panel"
                            color="fg"
                        >
                            <Dialog.Header>
                                <Dialog.Title fontSize="xl">{t('deleteConfirmUserTitle')}</Dialog.Title>
                            </Dialog.Header>
                            <Dialog.Body>
                                <Text>{t('deleteConfirmUserText')}</Text>
                            </Dialog.Body>
                            <Dialog.Footer mt="1rem">
                                <Button
                                    variant="outline"
                                    onClick={() => setUserToDelete(null)}
                                >
                                    {t('cancel')}
                                </Button>
                                <Button
                                    colorPalette="red"
                                    onClick={confirmDelete}
                                >
                                    {t('deleteUser')}
                                </Button>
                            </Dialog.Footer>
                        </Dialog.Content>
                    </Dialog.Positioner>
                </Portal>
            </Dialog.Root>
        </>
    )
}
