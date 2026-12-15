import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';

import {
  CreateProjectSuccessResponse,
  DeleteProjectSuccessResponse,
  GetProjectNotesSuccessResponse,
  GetProjectsSuccessResponse,
  UpdateProjectSuccessResponse,
} from '@later/types';

import { ProjectsService } from './projects.service';
import {
  CreateProjectDto,
  DeleteProjectDto,
  UpdateProjectDto,
} from './projects.dto';

@Controller('v1/projects')
export class ProjectsController {
  constructor(private projectsService: ProjectsService) {}

  @Get()
  async getProjects(@Req() req: Request): Promise<GetProjectsSuccessResponse> {
    const userId = req['user']?.id as string;

    const items = await this.projectsService.getProjects({ userId });

    return {
      message: 'Get projects successful',
      data: { items },
    };
  }

  @Post()
  async createProject(
    @Req() req: Request,
    @Body() dto: CreateProjectDto,
  ): Promise<CreateProjectSuccessResponse> {
    const userId = req['user']?.id as string;

    const project = await this.projectsService.createProject({
      userId,
      name: dto.name,
    });

    return {
      message: 'Create project successful',
      data: project,
    };
  }

  @Patch(':projectId')
  async updateProject(
    @Req() req: Request,
    @Param('projectId') projectId: string,
    @Body() dto: UpdateProjectDto,
  ): Promise<UpdateProjectSuccessResponse> {
    const userId = req['user']?.id as string;

    const project = await this.projectsService.updateProject({
      userId,
      projectId,
      name: dto.name,
    });

    return {
      message: 'Project update successful',
      data: project,
    };
  }

  @Delete(':projectId')
  async deleteProject(
    @Req() req: Request,
    @Param('projectId') projectId: string,
    @Query() dto: DeleteProjectDto,
  ): Promise<DeleteProjectSuccessResponse> {
    const userId = req['user']?.id as string;

    await this.projectsService.deleteProject({
      userId,
      projectId,
      deleteNotes: dto.deleteNotes ?? false,
    });

    return {
      message: 'Delete project successful',
    };
  }

  @Get(':projectId/notes')
  async getProjectNotes(
    @Req() req: Request,
    @Param('projectId') projectId: string,
  ): Promise<GetProjectNotesSuccessResponse> {
    const userId = req['user']?.id as string;

    const data = await this.projectsService.getProjectNotes({
      userId,
      projectId,
    });

    return {
      message: 'Get project notes successful',
      data,
    };
  }
}
