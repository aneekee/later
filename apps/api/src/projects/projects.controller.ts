import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import type { Request } from 'express';

import {
  CreateProjectSuccessResponse,
  GetProjectsSuccessResponse,
  UpdateProjectSuccessResponse,
} from '@later/types';

import { ProjectsService } from './projects.service';
import { CreateProjectDto, UpdateProjectDto } from './projects.dto';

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
}
