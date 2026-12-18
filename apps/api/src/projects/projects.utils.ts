import { Prisma } from 'generated/prisma/client';

import { ProjectEntity } from '@later/types';

import { DbProject } from './projects.types';

/**
 * The fields mapToProjectEntity needs
 */
export const PROJECT_SELECT = {
  id: true,
  name: true,
  createdAt: true,
  _count: { select: { notes: true } },
} satisfies Prisma.ProjectSelect;

export function mapToProjectEntity(project: DbProject): ProjectEntity {
  return {
    id: project.id,
    name: project.name,
    createdAt: project.createdAt.toISOString(),
    noteCount: project._count.notes,
  };
}

/**
 * Only the code is checked: the adapter cuts the field names of an index on lower(name) short
 */
export function isUniqueConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}
