import { Box, HStack, Table, Text, IconButton } from '@chakra-ui/react'
import Image from '@/components/ui/OptimizedImage'
import { LuPencil, LuTrash } from 'react-icons/lu'
import { useTranslations } from 'next-intl'
import { VirtualTable } from '@/components/ui/VirtualTable'
import type { Organization } from '@prisma/client'

type OrganizationsTableProps = {
    organizations: Organization[]
    onEdit: (org: Organization) => void
    onDelete: (orgId: string) => void
}

export function OrganizationsTable({ organizations, onEdit, onDelete }: OrganizationsTableProps) {
    const t = useTranslations('admin')

    return (
        <VirtualTable
            items={organizations}
            getItemKey={(org) => org.id}
            estimateSize={97}
            columnCount={3}
            minW="600px"
            header={
                <>
                    <Table.ColumnHeader
                        p="2"
                        textAlign="center"
                        w="120px"
                    />
                    <Table.ColumnHeader
                        p="2"
                        textAlign="center"
                    >
                        <HStack
                            justify="center"
                            gap="1"
                        >
                            {t('name')}
                        </HStack>
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                        p="2"
                        textAlign="center"
                        w="150px"
                    >
                        <HStack
                            justify="center"
                            gap="1"
                        >
                            {t('actions')}
                        </HStack>
                    </Table.ColumnHeader>
                </>
            }
            renderRow={(org) => (
                <>
                    <Table.Cell
                        p="2"
                        textAlign="center"
                    >
                        <Box
                            mx="auto"
                            w="80px"
                            h="80px"
                            position="relative"
                            overflow="hidden"
                            borderRadius="md"
                            bg="gray.800"
                        >
                            {org.imageUrl && (
                                <Image
                                    src={org.imageUrl}
                                    alt={org.name}
                                    fill
                                    sizes="80px"
                                    style={{ objectFit: 'contain', padding: '4px' }}
                                />
                            )}
                        </Box>
                    </Table.Cell>
                    <Table.Cell
                        p="2"
                        textAlign="center"
                    >
                        <Text fontWeight="bold">{org.name}</Text>
                    </Table.Cell>
                    <Table.Cell
                        p="2"
                        textAlign="center"
                    >
                        <HStack justify="center">
                            <IconButton
                                variant="outline"
                                onClick={() => onEdit(org)}
                            >
                                <LuPencil />
                            </IconButton>
                            <IconButton
                                variant="outline"
                                onClick={() => onDelete(org.id)}
                            >
                                <LuTrash />
                            </IconButton>
                        </HStack>
                    </Table.Cell>
                </>
            )}
        />
    )
}
