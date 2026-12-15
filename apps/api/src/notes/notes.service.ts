import { ForbiddenException, Injectable } from '@nestjs/common';

import { PrismaService } from 'src/prisma/prisma.service';
import { ProjectsService } from 'src/projects/projects.service';

import {
  AddNoteToProjectServiceDto,
  CheckNoteAccessServiceDto,
  CreateNoteServiceDto,
  DeleteNoteServiceDto,
  GetNotesServiceDto,
  RemoveNoteFromProjectServiceDto,
  SetNoteTierServiceDto,
  UpdateNoteServiceDto,
} from './notes.types';
import { NOTE_SELECT, mapToNoteEntity } from './notes.utils';

@Injectable()
export class NotesService {
  constructor(
    private prismaService: PrismaService,
    private projectsService: ProjectsService,
  ) {}

  async checkNoteAccess(dto: CheckNoteAccessServiceDto) {
    const note = await this.prismaService.note.findUnique({
      where: { id: dto.noteId, userId: dto.userId },
    });

    if (!note) {
      throw new ForbiddenException("You don't have access to this note");
    }
  }

  /**
   * Returns the user's notes in the requested order, each once.
   * Ids that don't exist or belong to another user are skipped
   */
  async getNotes(dto: GetNotesServiceDto) {
    const notes = await this.prismaService.note.findMany({
      where: { id: { in: dto.ids }, userId: dto.userId },
      select: NOTE_SELECT,
    });
    const noteById = new Map(notes.map((n) => [n.id, n]));

    return [...new Set(dto.ids)]
      .flatMap((id) => noteById.get(id) ?? [])
      .map(mapToNoteEntity);
  }

  /**
   * Creates a note. It's created as seen at tier D,
   * so the feed returns it at the end of the rotation.
   * With a projectId, the note is in that project from the start
   */
  async createNote(dto: CreateNoteServiceDto) {
    if (dto.projectId !== undefined) {
      await this.projectsService.checkProjectAccess({
        userId: dto.userId,
        projectId: dto.projectId,
      });
    }

    const note = await this.prismaService.note.create({
      data: {
        type: 'TEXT',
        userId: dto.userId,
        seenAt: new Date(),
        tier: 'D',
        textNote: {
          create: { content: dto.content },
        },
        projects:
          dto.projectId === undefined
            ? undefined
            : { create: { projectId: dto.projectId } },
      },
      select: NOTE_SELECT,
    });

    return mapToNoteEntity(note);
  }

  /**
   * Sets the note tier, returns the stored value
   */
  async setNoteTier(dto: SetNoteTierServiceDto) {
    await this.checkNoteAccess({
      userId: dto.userId,
      noteId: dto.noteId,
    });

    const note = await this.prismaService.note.update({
      where: { id: dto.noteId },
      data: { tier: dto.tier },
      select: { id: true },
    });

    return { id: note.id, tier: dto.tier };
  }

  /**
   * Replaces the note text, returns the stored note.
   * Only the text is written: the tier, seenAt and createdAt stay,
   * so the note keeps its place in the rotation
   */
  async updateNote(dto: UpdateNoteServiceDto) {
    await this.checkNoteAccess({
      userId: dto.userId,
      noteId: dto.noteId,
    });

    const note = await this.prismaService.note.update({
      where: { id: dto.noteId },
      data: {
        textNote: {
          update: { content: dto.content },
        },
      },
      select: NOTE_SELECT,
    });

    return mapToNoteEntity(note);
  }

  async deleteNote(dto: DeleteNoteServiceDto) {
    await this.checkNoteAccess({
      userId: dto.userId,
      noteId: dto.noteId,
    });

    await this.prismaService.note.delete({
      where: { id: dto.noteId },
    });
  }

  /**
   * Puts the note in the project. A repeated add changes nothing,
   * so the order of the note's projects stays
   */
  async addNoteToProject(dto: AddNoteToProjectServiceDto) {
    await this.checkNoteAccess({
      userId: dto.userId,
      noteId: dto.noteId,
    });
    await this.projectsService.checkProjectAccess({
      userId: dto.userId,
      projectId: dto.projectId,
    });

    await this.prismaService.noteProject.createMany({
      data: [{ noteId: dto.noteId, projectId: dto.projectId }],
      skipDuplicates: true,
    });
  }

  /**
   * Takes the note out of the project, the note and its other projects stay
   */
  async removeNoteFromProject(dto: RemoveNoteFromProjectServiceDto) {
    await this.checkNoteAccess({
      userId: dto.userId,
      noteId: dto.noteId,
    });
    await this.projectsService.checkProjectAccess({
      userId: dto.userId,
      projectId: dto.projectId,
    });

    await this.prismaService.noteProject.deleteMany({
      where: { noteId: dto.noteId, projectId: dto.projectId },
    });
  }
}
