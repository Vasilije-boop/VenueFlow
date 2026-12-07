import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards,Request } from '@nestjs/common';
import { ProizvodService } from './proizvod.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CreateGrupaProizvodaDTO } from './dto/createGrupaProizvoda.dto.js';
import { CreateProductDTO } from './dto/createProduct.dto.js';
import { GrupaProizvoda } from './entities/grupaProizvoda.entity.js';
import { Proizvod } from './entities/proizvod.entity.js';

@Controller('proizvod')
export class ProizvodController {
  constructor(private readonly proizvodService: ProizvodService) {}
    
  @UseGuards(JwtAuthGuard)
  @Post('createProductGroup')
  async createProductGroup(@Body('ProductGroup')dto: CreateGrupaProizvodaDTO,@Request() req: any): Promise<{message: string}>{
      const trenutniKorisnikId = req.user.userID; 
      return await this.proizvodService.createGroup(dto.Naziv, dto.LokalID, dto.RoditeljID,trenutniKorisnikId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('addProduct')
  async addProduct(@Body('Product')dto: CreateProductDTO,@Request() req: any): Promise<{message: string}>{
      const trenutniKorisnikId = req.user.userID; 
      return await this.proizvodService.createProduct(dto.Naziv,dto.Cena, dto.Profit, dto.Valuta, dto.Slika, dto.Kolicina, dto.MinKolicina, dto.GrupaID, trenutniKorisnikId);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('editGrupa/:grupaID')
  async editGrupa(@Param('grupaID') id: number, @Body('Naziv')naziv: string, @Request() req:any):Promise<{group: GrupaProizvoda}>{
      const trenutniKorisnikId = req.user.userID; 
      return await this.proizvodService.editProductGroup(id,naziv,trenutniKorisnikId);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('editProizvod/:proizvodID')
  async editProizvod(@Param('proizvodID') id: number,@Body('EditedProduct')dto: CreateProductDTO,@Request() req: any):Promise<Proizvod>{
      const trenutniKorisnikId = req.user.userID; 
      return await this.proizvodService.editProduct(id,dto.Naziv,dto.Cena, dto.Profit, dto.Valuta, dto.Slika, dto.Kolicina, dto.MinKolicina, dto.GrupaID, trenutniKorisnikId);
  }

  @UseGuards(JwtAuthGuard)
  @Delete('deleteProizvod/:proizvodID')
  async deleteProizvod(@Param('proizvodID') id: number,@Request() req: any):Promise<{message: string}>{
      const trenutniKorisnikId = req.user.userID; 
      return await this.proizvodService.deleteProduct(id, trenutniKorisnikId);
  }

  @UseGuards(JwtAuthGuard)
  @Delete('deleteProductGroup/:productGroupID')
  async deleteProductGroup(@Param('productGroupID') id: number,@Request() req: any):Promise<{message: string}>{
    const trenutniKorisnikId = req.user.userID; 
    return await this.proizvodService.deleteProductGroup(id, trenutniKorisnikId);
  }
}
