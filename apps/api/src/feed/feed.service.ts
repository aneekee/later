import { Injectable } from '@nestjs/common';

import { Prisma } from 'generated/prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';

import { GetFeedOrderServiceDto, MarkNotesSeenServiceDto } from './feed.types';
import { buildFeedOrderSql, buildFeedWhereSql } from './feed.utils';

@Injectable()
export class FeedService {
  constructor(private prismaService: PrismaService) {}

  /**
   * Returns the ids of all the user's notes in rotation order
   */
  async getOrder(dto: GetFeedOrderServiceDto) {
    // the order is an expression, Prisma orderBy can't express it
    const rows = await this.prismaService.$queryRaw<{ id: string }[]>(
      Prisma.sql`
        SELECT n.id FROM notes n
        ${buildFeedWhereSql(dto.userId)}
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
