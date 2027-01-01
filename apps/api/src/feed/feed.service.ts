import { Injectable } from '@nestjs/common';

import { Prisma } from 'generated/prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { ProjectsService } from 'src/projects/projects.service';

import { FEED_NO_PROJECT } from './feed.constants';
import { GetFeedOrderServiceDto, MarkNotesSeenServiceDto } from './feed.types';
import { buildFeedOrderSql, buildFeedWhereSql } from './feed.utils';

@Injectable()
export class FeedService {
  constructor(
    private prismaService: PrismaService,
    private projectsService: ProjectsService,
  ) {}

  /**
   * Returns the ids of the user's notes that match all the filters, in rotation order.
   * Without filters, of all the user's notes
   */
  async getOrder(dto: GetFeedOrderServiceDto) {
    const { project } = dto.filters;

    if (project && project !== FEED_NO_PROJECT) {
      await this.projectsService.checkProjectAccess({
        userId: dto.userId,
        projectId: project,
      });
    }

    // the order is an expression, Prisma orderBy can't express it
    const rows = await this.prismaService.$queryRaw<{ id: string }[]>(
      Prisma.sql`
        SELECT n.id FROM notes n
        ${buildFeedWhereSql(dto.userId, dto.filters)}
        ${buildFeedOrderSql()}
      `,
    );

    return rows.map((row) => row.id);
  }

  /**
   * Marks the user's notes as seen.
   * Ids that don't exist or belong to another user are skipped
   */
  async markNotesSeen(dto: MarkNotesSeenServiceDto) {
    await this.prismaService.note.updateMany({
      where: { id: { in: dto.ids }, userId: dto.userId },
      data: { seenAt: new Date() },
    });
  }
}
