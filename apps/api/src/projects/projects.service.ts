import {
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';

import { NOTE_SELECT, mapToNoteEntity } from 'src/notes/notes.utils';
import { PrismaService } from 'src/prisma/prisma.service';

import {
  CheckProjectAccessServiceDto,
  CreateProjectServiceDto,
  DeleteProjectServiceDto,
  GetProjectNotesServiceDto,
  GetProjectsServiceDto,
  UpdateProjectServiceDto,
} from './projects.types';
import {
  PROJECT_SELECT,
  isUniqueConstraintError,
  mapToProjectEntity,
} from './projects.utils';

@Injectable()
export class ProjectsService {
  constructor(private prismaService: PrismaService) {}

  async checkProjectAccess(dto: CheckProjectAccessServiceDto) {
    const project = await this.prismaService.project.findUnique({
      where: { id: dto.projectId, userId: dto.userId },
      select: { id: true },
    });

    if (!project) {
      throw new ForbiddenException("You don't have access to this project");
    }
  }

  /**
   * Returns all the user's projects, newest first
   */
  async getProjects(dto: GetProjectsServiceDto) {
    const projects = await this.prismaService.project.findMany({
      where: { userId: dto.userId },
      select: PROJECT_SELECT,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    });

    return projects.map(mapToProjectEntity);
  }

  async createProject(dto: CreateProjectServiceDto) {
    const project = await this.rejectTakenName(
      this.prismaService.project.create({
        data: { userId: dto.userId, name: dto.name },
        select: PROJECT_SELECT,
      }),
    );

    return mapToProjectEntity(project);
  }

  async updateProject(dto: UpdateProjectServiceDto) {
    await this.checkProjectAccess({
      userId: dto.userId,
      projectId: dto.projectId,
    });

    const project = await this.rejectTakenName(
      this.prismaService.project.update({
        where: { id: dto.projectId },
        data: { name: dto.name },
        select: PROJECT_SELECT,
      }),
    );

    return mapToProjectEntity(project);
  }

  /**
   * Returns the project with all its notes, by tier from S to D and then oldest first.
   * Nothing is marked as seen
   */
  async getProjectNotes(dto: GetProjectNotesServiceDto) {
    await this.checkProjectAccess({
      userId: dto.userId,
      projectId: dto.projectId,
    });

    const [project, notes] = await Promise.all([
      this.prismaService.project.findUniqueOrThrow({
        where: { id: dto.projectId },
        select: PROJECT_SELECT,
      }),
      this.prismaService.note.findMany({
        where: { projects: { some: { projectId: dto.projectId } } },
        select: NOTE_SELECT,
        // the enum sorts in its declared order, S first
        orderBy: [{ tier: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
      }),
    ]);

    return {
      project: mapToProjectEntity(project),
      items: notes.map(mapToNoteEntity),
    };
  }

  /**
   * Deletes the project. With deleteNotes, also the notes that are in no other
   * project at this moment, together or not at all
   */
  async deleteProject(dto: DeleteProjectServiceDto) {
    await this.checkProjectAccess({
      userId: dto.userId,
      projectId: dto.projectId,
    });

    const deleteProject = this.prismaService.project.delete({
      where: { id: dto.projectId },
    });

    if (!dto.deleteNotes) {
      await deleteProject;
      return;
    }

    await this.prismaService.$transaction([
      this.prismaService.note.deleteMany({
        where: {
          userId: dto.userId,
          projects: {
            some: { projectId: dto.projectId },
            every: { projectId: dto.projectId },
          },
        },
      }),
      deleteProject,
    ]);
  }

  /**
   * The unique index is the only check of the name: a check before the write
   * would let two requests at once through
   */
  private async rejectTakenName<T>(write: Promise<T>): Promise<T> {
    try {
      return await write;
    } catch (e) {
      if (isUniqueConstraintError(e)) {
        throw new ConflictException(
          'You already have a project with this name',
        );
      }
      throw e;
    }
  }
}
