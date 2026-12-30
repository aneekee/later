import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';

import {
  GetFeedOrderSuccessResponse,
  MarkNotesSeenSuccessResponse,
} from '@later/types';

import { FeedService } from './feed.service';
import { GetFeedOrderDto, MarkNotesSeenDto } from './feed.dto';

@Controller('v1/feed')
export class FeedController {
  constructor(private feedService: FeedService) {}

  @Get('notes/order')
  async getOrder(
    @Req() req: Request,
    @Query() dto: GetFeedOrderDto,
  ): Promise<GetFeedOrderSuccessResponse> {
    const userId = req['user']?.id as string;

    const ids = await this.feedService.getOrder({ userId, filters: dto });

    return {
      message: 'Get feed order successful',
      data: { ids },
    };
  }

  @Post('notes/seen')
  @HttpCode(HttpStatus.OK)
  async markNotesSeen(
    @Req() req: Request,
    @Body() dto: MarkNotesSeenDto,
  ): Promise<MarkNotesSeenSuccessResponse> {
    const userId = req['user']?.id as string;

    await this.feedService.markNotesSeen({
      userId,
      ids: dto.ids,
    });

    return {
      message: 'Mark notes as seen successful',
    };
  }
}
