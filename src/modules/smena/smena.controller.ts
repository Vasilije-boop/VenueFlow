import { Body, Controller, Post, UseGuards, Request, Patch, Param } from '@nestjs/common';
import { SmenaService } from './smena.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { createSmenaSablonDTO } from './dto/createSmenaSablonDTO.js';
import { SmenaSablon } from './entities/sablonsmene.entity.js';
import { CreateSmenaDTO } from './dto/createSmenaDTO.js';
import { Smena } from './entities/smena.entity.js';
import { EditSmenaSablonDTO } from './dto/editSmenaSablonDTO.js';
import { EditSmenaDTO } from './dto/editSmenaDTO.js';

@Controller('smena')
export class SmenaController {
    constructor(private readonly smenaService: SmenaService) {}

    @UseGuards(JwtAuthGuard)
    @Post('createSmenaSablon')
    async createSmenaSablom(@Body('SmenaSablon')dto: createSmenaSablonDTO,@Request() req: any): Promise<{message: string, sablon: SmenaSablon}>{
        const trenutniKorisnikId = req.user.userID; 
        return await this.smenaService.addSmenaSablon(dto, trenutniKorisnikId);
    }

    @UseGuards(JwtAuthGuard)
    @Post('createSmene')
    async createSmene(@Body('Smene')dtos: CreateSmenaDTO[],@Request() req: any): Promise<{message: string, smene: Smena[]}>{
        const trenutniKorisnikId = req.user.userID; 
        return await this.smenaService.addSmene(dtos, trenutniKorisnikId);
    }

    @UseGuards(JwtAuthGuard)
    @Patch('eidtSmenaSablon/:SablonID')
    async eidtSmenaSablon(@Param('SablonID')sablonID:number ,@Body('EditSmenaSablon')dto: EditSmenaSablonDTO,@Request() req: any): Promise<{message: string, editovanSablon: SmenaSablon}>{
        const trenutniKorisnikId = req.user.userID; 
        return await this.smenaService.editSmenaSablon(sablonID,dto , trenutniKorisnikId);
    }

    @UseGuards(JwtAuthGuard)
    @Patch('eidtSmena/:SmenaID')
    async eidtSmena(@Param('SmenaID')smenaID:number ,@Body('EditSmena')dto: EditSmenaDTO,@Request() req: any): Promise<{message: string, editovanaSmena: Smena}>{
        const trenutniKorisnikId = req.user.userID; 
        return await this.smenaService.editSmena(smenaID,dto , trenutniKorisnikId);
    }
}
