import { Type } from "class-transformer";
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from "class-validator";
import { MAX_COLUMN_NAME_LENGTH, MAX_COLUMNS } from "../limits";

export class BoardColumnDto {
  @IsUUID()
  id: string;
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_COLUMN_NAME_LENGTH)
  name: string;
  @IsInt()
  order: number;
}

export class EditBoardDto {
  @IsArray()
  @ArrayMaxSize(MAX_COLUMNS)
  @ValidateNested({ each: true })
  @Type(() => BoardColumnDto)
  columns: BoardColumnDto[];
  @IsString()
  @IsNotEmpty()
  defaultColumnId: string;
}
