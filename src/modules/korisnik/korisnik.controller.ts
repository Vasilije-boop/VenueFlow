import { Controller, Get, Param, Post, Body, Delete, ParseIntPipe, UseGuards, Request, Query } from '@nestjs/common';
import { KorisnikService } from './korisnik.service.js';
import { CreateKorisnikDTO } from './dtos/CreateKorisnikDTO.js';
import { LoginKorisnikDTO } from './dtos/LoginKorisnikDTO.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('korisnik')
export class KorisnikController {
    constructor(private readonly korisnikService: KorisnikService) {}

    //staticke rute moraju iznad dinamickih! 
    @UseGuards(JwtAuthGuard)
    @Get()
    getKorisnike(){
        return this.korisnikService.findAllKorisnici();
    }

    @Post()
    addKorisnik(@Body()createKorisnik : CreateKorisnikDTO){
        return this.korisnikService.createKorisnik(createKorisnik);
    }

    @UseGuards(JwtAuthGuard)
    @Get('byUsername')
    async getUsersByUsername(@Query('username') username: string, @Query('page') page = 1,) {
        const parsedPage = Math.max(1, Number(page) || 1);
        return await this.korisnikService.searchByUsername(username, parsedPage);
    }

    @UseGuards(JwtAuthGuard)
    @Get('profile')
    getProfile(@Request() req: any){ // ovaj @Request cu koristim kad ocu da dobijem username/id
        return req.user;
    }

    @UseGuards(JwtAuthGuard)
    @Get('byID/:id')
    async getUserByID(@Param('id', ParseIntPipe) id: number) {
        return await this.korisnikService.findByID(id);
    }

    @UseGuards(JwtAuthGuard)
    @Delete(':id')
    async deleteKorisnik(@Param('id', ParseIntPipe) id: number,): Promise<{ message: string }> {
        return await this.korisnikService.deleteKorisnik(id);
    }
}
 