import { MarkNotesSeenRequestBody } from '@later/types';
import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsString,
  NotContains,
} from 'class-validator';

import { NOTE_IDS_MAX_COUNT, NULL_CHARACTER } from 'src/notes/notes.constants';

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
