import {
  CreateProjectRequestBody,
  DeleteProjectQueryParams,
  UpdateProjectRequestBody,
} from '@later/types';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  NotContains,
} from 'class-validator';

import { NULL_CHARACTER } from 'src/notes/notes.constants';

import { PROJECT_NAME_MAX_LENGTH } from './projects.constants';

export class CreateProjectDto implements CreateProjectRequestBody {
  @ApiProperty({
    example: 'React best practices',
    description: `The project name, trimmed, up to ${String(PROJECT_NAME_MAX_LENGTH)} characters. Unique per user regardless of case`,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(PROJECT_NAME_MAX_LENGTH)
  @NotContains(NULL_CHARACTER, {
    message: 'name must not contain null characters',
  })
  name!: string;
}

/**
 * The same rules as create: the decorators and the Swagger property are inherited
 */
export class UpdateProjectDto
  extends CreateProjectDto
  implements UpdateProjectRequestBody {}

export class DeleteProjectDto implements DeleteProjectQueryParams {
  @ApiPropertyOptional({
    description:
      'Also delete the notes that are in no other project. False when missing',
  })
  // query values are text, other values stay as they are and fail IsBoolean
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsOptional()
  @IsBoolean()
  deleteNotes?: boolean;
}
