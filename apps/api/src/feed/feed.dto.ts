import { GetFeedQueryParams, MarkNotesSeenRequestBody } from '@later/types';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsString,
  Max,
  Min,
} from 'class-validator';

import { NOTE_IDS_MAX_COUNT } from 'src/notes/notes.constants';

export class GetFeedDto implements GetFeedQueryParams {
  @ApiProperty({
    example: 10,
    description: 'Number of notes to return',
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  pageSize: number = 10;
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
  ids: string[] = [];
}
