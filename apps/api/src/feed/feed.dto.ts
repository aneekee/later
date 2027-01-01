import {
  GetFeedOrderQueryParams,
  MarkNotesSeenRequestBody,
} from '@later/types';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  NotContains,
} from 'class-validator';

import { NoteTier } from 'generated/prisma/client';
import { NOTE_IDS_MAX_COUNT, NULL_CHARACTER } from 'src/notes/notes.constants';

import { FEED_KEYWORD_MAX_LENGTH, FEED_NO_PROJECT } from './feed.constants';

export class GetFeedOrderDto implements GetFeedOrderQueryParams {
  @ApiPropertyOptional({
    example: 'react hooks',
    description: `Words that the note's text must all contain, trimmed, up to ${String(FEED_KEYWORD_MAX_LENGTH)} characters. A blank value filters nothing`,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() || undefined : value,
  )
  @IsOptional()
  @IsString()
  @MaxLength(FEED_KEYWORD_MAX_LENGTH)
  @NotContains(NULL_CHARACTER, {
    message: 'q must not contain null characters',
  })
  q?: string;

  @ApiPropertyOptional({
    type: String,
    example: 'S,A',
    description: 'Comma-separated tiers, a note matches any of them',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string'
      ? value
          .split(',')
          .map((tier) => tier.trim())
          .filter(Boolean)
      : value,
  )
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @IsEnum(NoteTier, { each: true })
  tier?: NoteTier[];

  @ApiPropertyOptional({
    example: 'id1',
    description: `The id of a project the note is in, or "${FEED_NO_PROJECT}" for the notes in no project`,
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @NotContains(NULL_CHARACTER, {
    message: 'project must not contain null characters',
  })
  project?: string;
}

export class MarkNotesSeenDto implements MarkNotesSeenRequestBody {
  @ApiProperty({
    type: [String],
    example: ['id1', 'id2'],
    description: `The ids of the notes to mark, 1 to ${String(NOTE_IDS_MAX_COUNT)}`,
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(NOTE_IDS_MAX_COUNT)
  @IsString({ each: true })
  @NotContains(NULL_CHARACTER, {
    each: true,
    message: 'ids must not contain null characters',
  })
  ids: string[] = [];
}
