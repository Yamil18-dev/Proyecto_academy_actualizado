import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  Req,
  Res,
  ParseIntPipe,
  UseInterceptors,
  UploadedFiles,
  BadRequestException,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { createReadStream } from 'fs';
import { Response } from 'express';
import { LibrosService } from './libros.service';
import { CreateLibroDto } from './dto/create-libro.dto';
import { UpdateLibroDto } from './dto/update-libro.dto';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import 'multer';
import { RoleEnum } from '../roles/enums/role.enum';

const fileValidationOptions = {
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (
    _req: any,
    file: Express.Multer.File,
    callback: (error: Error | null, acceptFile: boolean) => void,
  ) => {
    if (file.fieldname === 'portada') {
      if (!file.mimetype.match(/^image\/(jpeg|png|webp)$/)) {
        return callback(
          new BadRequestException('La portada debe ser JPG, PNG o WEBP'),
          false,
        );
      }
    } else if (file.fieldname === 'contenido') {
      if (file.mimetype !== 'application/pdf') {
        return callback(
          new BadRequestException('El contenido debe ser un archivo PDF'),
          false,
        );
      }
    }
    callback(null, true);
  },
};

@Controller('libros')
export class LibrosController {
  constructor(private readonly librosService: LibrosService) {}

  //@UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Post()
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'portada', maxCount: 1 },
        { name: 'contenido', maxCount: 1 },
      ],
      fileValidationOptions,
    ),
  )
  @Post()
  create(@Body() createLibroDto: CreateLibroDto) {
    return this.librosService.create(createLibroDto);
  }

  @Get()
  findAll(@Query('categoria') categoria?: string) {
    return this.librosService.findAll(categoria);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.librosService.findOne(id);
  }

  @Get(':id/portada')
  async verPortada(
    @Param('id', ParseIntPipe) id: number,
    @Res({ passthrough: true }) res: Response,
  ) {
    const buffer = await this.librosService.getPortada(id);

    const esPng =
      buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e;
    res.setHeader('Content-Type', esPng ? 'image/png' : 'image/jpeg');

    return new StreamableFile(buffer);
  }

  @Get(':id/pdf')
  async verPdf(
    @Param('id', ParseIntPipe) id: number,
    @Res({ passthrough: true }) res: Response,
  ) {
    const pdfPath = await this.librosService.getPdfPath(id);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline',
    });

    const file = createReadStream(pdfPath);
    return new StreamableFile(file);
  }

  // SOLO ADMIN
  // @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Patch(':id')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'portada', maxCount: 1 },
        { name: 'contenido', maxCount: 1 },
      ],
      fileValidationOptions,
    ),
  )
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateLibroDto: UpdateLibroDto,
    @UploadedFiles()
    files: {
      portada?: Express.Multer.File[];
      contenido?: Express.Multer.File[];
    },
  ) {
    const portadaFile = files?.portada?.[0];
    const pdfFile = files?.contenido?.[0];

    return this.librosService.update(id, updateLibroDto, portadaFile, pdfFile);
  }

  // SOLO ADMIN
  // @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.librosService.remove(id);
  }
}
