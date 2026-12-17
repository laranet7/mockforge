import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, Length, Matches, ValidateIf } from 'class-validator';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class CreateNamespaceDto {
  @ApiProperty({ example: 'Example project', minLength: 1, maxLength: 100 })
  @IsString() @Length(1, 100) @Matches(/\S/)
  name!: string;

  @ApiProperty({ example: 'example-project', minLength: 1, maxLength: 64 })
  @IsString() @Length(1, 64) @Matches(SLUG)
  slug!: string;
}

export class UpdateNamespaceDto {
  @ApiPropertyOptional({ minLength: 1, maxLength: 100 })
  @ValidateIf((_, value: unknown) => value !== undefined)
  @IsString() @Length(1, 100) @Matches(/\S/)
  name?: string;

  @ApiPropertyOptional({ minLength: 1, maxLength: 64 })
  @ValidateIf((_, value: unknown) => value !== undefined)
  @IsString() @Length(1, 64) @Matches(SLUG)
  slug?: string;
}
