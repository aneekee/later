import {
  CreateNoteRequestBody,
  GetNotesQueryParams,
  SetNoteTierRequestBody,
  UpdateNoteRequestBody,
} from '@later/types';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  NotContains,
  ValidateIf,
} from 'class-validator';

import { NoteTier } from 'generated/prisma/client';

import {
  NOTE_IDS_MAX_COUNT,
  NOTE_MAX_LENGTH,
  NULL_CHARACTER,
} from './notes.constants';

export class GetNotesDto implements GetNotesQueryParams {
  @ApiProperty({
    type: String,
    example: 'id1,id2',
    description: `Comma-separated note ids, 1 to ${String(NOTE_IDS_MAX_COUNT)}`,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string'
      ? value
          .split(',')
          .map((id) => id.trim())
          .filter(Boolean)
      : value,
  )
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

/**
 * The note text, the same rules for creating and editing
 */
export class NoteContentDto {
  @ApiProperty({
    example: 'Investigate the mortrage in Poland',
    description: `The note content, up to ${String(NOTE_MAX_LENGTH)} characters`,
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, { message: 'content must not be blank' })
  @MaxLength(NOTE_MAX_LENGTH)
  content!: string;
}

export class CreateNoteDto
  extends NoteContentDto
  implements CreateNoteRequestBody
{
  @ApiPropertyOptional({
    example: 'id1',
    description: 'The project to create the note in',
  })
  // not IsOptional, which lets null through
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @NotContains(NULL_CHARACTER, {
    message: 'projectId must not contain null characters',
  })
  projectId?: string;
}

/**
 * Only the text: a projectId is rejected
 */
export class UpdateNoteDto
  extends NoteContentDto
  implements UpdateNoteRequestBody {}

export class SetNoteTierDto implements SetNoteTierRequestBody {
  @ApiProperty({
    enum: NoteTier,
    example: 'A',
    description: 'The new note tier, S is the highest',
  })
  @IsEnum(NoteTier)
  tier!: NoteTier;
}
