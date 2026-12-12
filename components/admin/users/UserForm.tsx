'use client'

import { useState } from 'react'
import { Box, Button, VStack, Text, Dialog, Portal, CloseButton } from '@chakra-ui/react'
import { ClearableInput } from '@/components/ui/ClearableInput'
import { useTranslations } from 'next-intl'
import { SearchableSelect } from '@/components/ui/SearchableSelect'
import type { User } from '@prisma/client'
import { toaster } from '@/components/ui/toaster'
import { fetcher } from '@/utils/apiClient'
import { useShowApiErrorToast } from '@/hooks/use-api-error-toast'

type UserFormProps = {
    open: boolean
    onClose: () => void
    onSuccess: () => void
    user?: User | null
}

/**
 * `lazyMount` + `unmountOnExit` démontent le contenu à la fermeture (une fois l'animation
 * de sortie terminée) : les champs repartent des valeurs de `user` à chaque ouverture, sans
 * effet de synchronisation.
 */
export function UserForm({ open, onClose, onSuccess, user }: UserFormProps) {
    return (
        <Dialog.Root
            open={open}
            onOpenChange={(details) => !details.open && onClose()}
            size="lg"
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
                        <UserFormContent
                            user={user}
                            onClose={onClose}
                            onSuccess={onSuccess}
                        />
                    </Dialog.Content>
                </Dialog.Positioner>
            </Portal>
        </Dialog.Root>
    )
}

function UserFormContent({ onClose, onSuccess, user }: Omit<UserFormProps, 'open'>) {
    const t = useTranslations('admin')
    const showApiErrorToast = useShowApiErrorToast()
    const [username, setUsername] = useState(user?.username || '')
    const [email, setEmail] = useState(user?.email || '')
    const [role, setRole] = useState<string>(user?.role || 'USER')
    const [loading, setLoading] = useState(false)

    const handleSubmit = async (e: React.SubmitEvent) => {
        e.preventDefault()
        if (!user) return
        setLoading(true)

        try {
            await fetcher('/api/users', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: user.id,
                    username,
                    email: email || null,
                    role,
                }),
            })

            toaster.create({
                description: t('userUpdated'),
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

    return (
        <>
            <Dialog.Header>
                <Dialog.Title fontSize="2xl">{t('editUser')}</Dialog.Title>
            </Dialog.Header>

            <Dialog.Body>
                <form
                    id="user-form"
                    onSubmit={handleSubmit}
                >
                    <VStack
                        align="stretch"
                        gap="1rem"
                        maxW="600px"
                    >
                        <Box>
                            <Text mb="0.5rem">{t('username')}</Text>
                            <ClearableInput
                                required
                                value={username}
                                onValueChange={setUsername}
                            />
                        </Box>

                        <Box>
                            <Text mb="0.5rem">{t('email')}</Text>
                            <ClearableInput
                                type="email"
                                value={email}
                                onValueChange={setEmail}
                                placeholder="email@example.com"
                            />
                        </Box>

                        <Box>
                            <Text mb="0.5rem">{t('role')}</Text>
                            <SearchableSelect
                                value={role}
                                onChange={(val) => setRole(val)}
                                options={[
                                    { value: 'USER', label: 'USER' },
                                    { value: 'ADMIN', label: 'ADMIN' },
                                ]}
                                placeholder={t('select')}
                            />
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
                    form="user-form"
                    disabled={loading || !username.trim()}
                >
                    {t('editUser')}
                </Button>
            </Dialog.Footer>

            <Dialog.CloseTrigger asChild>
                <CloseButton size="sm" />
            </Dialog.CloseTrigger>
        </>
    )
}
