import {
  CreateProjectRequestBody,
  DeleteProjectRequestBody,
  UpdateProjectRequestBody,
} from '@later/types';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsNotEmpty,
  IsString,
  MaxLength,
  NotContains,
  ValidateIf,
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

export class DeleteProjectDto implements DeleteProjectRequestBody {
  @ApiPropertyOptional({
    type: [String],
    example: ['id1', 'id2'],
    description:
      'The notes to delete with the project. Those in another project or not in this one stay. None when missing',
  })
  // not IsOptional, which lets null through
  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @IsString({ each: true })
  @NotContains(NULL_CHARACTER, {
    each: true,
    message: 'noteIds must not contain null characters',
  })
  noteIds?: string[];
}
