import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';

import {
  AddNoteToProjectSuccessResponse,
  CreateNoteSuccessResponse,
  DeleteNoteSuccessResponse,
  GetNotesSuccessResponse,
  RemoveNoteFromProjectSuccessResponse,
  SetNoteTierSuccessResponse,
  UpdateNoteSuccessResponse,
} from '@later/types';

import { NotesService } from './notes.service';
import {
  CreateNoteDto,
  GetNotesDto,
  SetNoteTierDto,
  UpdateNoteDto,
} from './notes.dto';

@Controller('v1/notes')
export class NotesController {
  constructor(private notesService: NotesService) {}

  @Get()
  async getNotes(
    @Req() req: Request,
    @Query() dto: GetNotesDto,
  ): Promise<GetNotesSuccessResponse> {
    const userId = req['user']?.id as string;

    const items = await this.notesService.getNotes({
      userId,
      ids: dto.ids,
    });

    return {
      message: 'Get notes successful',
      data: { items },
    };
  }

  @Post()
  async createNote(
    @Req() req: Request,
    @Body() dto: CreateNoteDto,
  ): Promise<CreateNoteSuccessResponse> {
    const userId = req['user']?.id as string;

    const note = await this.notesService.createNote({
      userId,
      content: dto.content,
      projectId: dto.projectId,
    });

    return {
      message: 'Create note successful',
      data: note,
    };
  }

  @Put(':noteId/tier')
  async setNoteTier(
    @Req() req: Request,
    @Param('noteId') noteId: string,
    @Body() dto: SetNoteTierDto,
  ): Promise<SetNoteTierSuccessResponse> {
    const userId = req['user']?.id as string;

    const tier = await this.notesService.setNoteTier({
      userId,
      noteId,
      tier: dto.tier,
    });

    return {
      message: 'Note tier update successful',
      data: tier,
    };
  }

  @Patch(':noteId')
  async updateNote(
    @Req() req: Request,
    @Param('noteId') noteId: string,
    @Body() dto: UpdateNoteDto,
  ): Promise<UpdateNoteSuccessResponse> {
    const userId = req['user']?.id as string;

    const note = await this.notesService.updateNote({
      userId,
      noteId,
      content: dto.content,
    });

    return {
      message: 'Note update successful',
      data: note,
    };
  }

  @Delete(':noteId')
  async deleteNote(
    @Req() req: Request,
    @Param('noteId') noteId: string,
  ): Promise<DeleteNoteSuccessResponse> {
    const userId = req['user']?.id as string;

    await this.notesService.deleteNote({
      userId,
      noteId,
    });

    return {
      message: 'Delete note successful',
    };
  }

  @Put(':noteId/projects/:projectId')
  async addNoteToProject(
    @Req() req: Request,
    @Param('noteId') noteId: string,
    @Param('projectId') projectId: string,
  ): Promise<AddNoteToProjectSuccessResponse> {
    const userId = req['user']?.id as string;

    await this.notesService.addNoteToProject({
      userId,
      noteId,
      projectId,
    });

    return {
      message: 'Add note to project successful',
    };
  }

  @Delete(':noteId/projects/:projectId')
  async removeNoteFromProject(
    @Req() req: Request,
    @Param('noteId') noteId: string,
    @Param('projectId') projectId: string,
  ): Promise<RemoveNoteFromProjectSuccessResponse> {
    const userId = req['user']?.id as string;

    await this.notesService.removeNoteFromProject({
      userId,
      noteId,
      projectId,
    });

    return {
      message: 'Remove note from project successful',
    };
  }
}
