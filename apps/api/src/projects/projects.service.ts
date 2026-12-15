import {
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';

import { PrismaService } from 'src/prisma/prisma.service';

import {
  CheckProjectAccessServiceDto,
  CreateProjectServiceDto,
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
