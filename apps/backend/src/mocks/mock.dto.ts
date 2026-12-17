import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Allow, IsBoolean, IsIn, IsInt, IsObject, IsString, Length, Matches, Max, Min, ValidateIf } from 'class-validator';

export const MOCK_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;
export const MAX_DELAY_MS = 5000;
const mockPath = /^\/(?:[A-Za-z0-9_~.:-]+\/)*[A-Za-z0-9_~.:-]+$/;

export class CreateMockDto {
  @ApiProperty({ example: 'List products' })
  @IsString() @Length(1, 100) @Matches(/\S/)
  name!: string;

  @ApiProperty({ enum: MOCK_METHODS })
  @IsIn(MOCK_METHODS)
  method!: string;

  @ApiProperty({ example: '/api/products', maxLength: 256 })
  @IsString() @Length(2, 256) @Matches(mockPath, { message: 'path must be slash-separated literals or named parameters' })
  path!: string;

  @ApiPropertyOptional({ default: 200, minimum: 200, maximum: 599 })
  @ValidateIf((_, value: unknown) => value !== undefined)
  @IsInt() @Min(200) @Max(599)
  statusCode?: number;

  @ApiPropertyOptional({ default: 0, minimum: 0, maximum: MAX_DELAY_MS })
  @ValidateIf((_, value: unknown) => value !== undefined)
  @IsInt() @Min(0) @Max(MAX_DELAY_MS)
  delayMs?: number;

  @ApiPropertyOptional({ default: true })
  @ValidateIf((_, value: unknown) => value !== undefined)
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional({ enum: ['static','generated','template'], default: 'static' })
  @ValidateIf((_, value: unknown) => value !== undefined) @IsIn(['static','generated','template'])
  responseMode?: string;

  @ApiPropertyOptional({ type: 'array', items: { type: 'object' }, description: 'Ordered request-match variants' })
  @Allow()
  rules?: unknown;

  @ApiPropertyOptional({ type: 'array', items: {type:'object'}, description:'Ordered response steps' })
  @Allow() sequence?: unknown;

  @ApiPropertyOptional({ enum: ['hold','cycle'], default:'hold' })
  @ValidateIf((_, value: unknown) => value !== undefined) @IsIn(['hold','cycle'])
  sequenceMode?: string;

  @ApiPropertyOptional({ default: 0 })
  @ValidateIf((_, value: unknown) => value !== undefined) @IsInt() @Min(0) @Max(MAX_DELAY_MS)
  jitterMs?: number;

  @ApiPropertyOptional({ default: 0 })
  @ValidateIf((_, value: unknown) => value !== undefined) @IsInt() @Min(0) @Max(100)
  failureRate?: number;

  @ApiPropertyOptional({ enum: [503,504], default: 503 })
  @ValidateIf((_, value: unknown) => value !== undefined) @IsIn([503,504])
  failureStatus?: number;

  @ApiProperty({ description: 'Any JSON value, including arrays, scalars and null', example: [{ id: 1 }] })
  @Allow()
  response!: unknown;

  @ApiPropertyOptional({ type: 'object', additionalProperties: { type: 'string' }, example: { 'x-mock-version': '1' } })
  @ValidateIf((_, value: unknown) => value !== undefined)
  @IsObject()
  headers?: Record<string, unknown>;
}

export class UpdateMockDto extends PartialType(CreateMockDto, { skipNullProperties: false }) {}
