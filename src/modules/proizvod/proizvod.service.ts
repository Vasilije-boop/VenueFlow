import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GrupaProizvoda } from './entities/grupaProizvoda.entity.js';
import { LokalService } from '../lokal/lokal.service.js';
import { Proizvod } from './entities/proizvod.entity.js';


@Injectable()
export class ProizvodService {
  constructor(
    @InjectRepository(Proizvod)
    private readonly proizvodRepository: Repository<Proizvod>,
    @InjectRepository(GrupaProizvoda)
    private readonly grupaProizvodaRepository: Repository<GrupaProizvoda>,
    private readonly lokalService: LokalService,
  ) {}

  async createGroup(Naziv: string, LokalID: number, RoditeljID: number | null, currentUserID: number):Promise<{message:string}>{
    const cistNaziv = Naziv?.trim();
    if (!cistNaziv)
        throw new BadRequestException('Name of the group is missing.');

    // da li postoji lokal check
    const lokal = await this.lokalService.checkVenue(LokalID);

    // da li je user vlasnik lokala
    await this.lokalService.checkOwnership(currentUserID, LokalID);

    let roditeljGrupa: GrupaProizvoda | null = null;

    if (RoditeljID !== null && RoditeljID !== undefined) {
        roditeljGrupa = await this.grupaProizvodaRepository.findOne({
            where: { ID: RoditeljID },
            relations: { Lokal: true },
        });

        if (!roditeljGrupa)
            throw new NotFoundException(`Parent group with ID: ${RoditeljID} was not found.`);

        if (roditeljGrupa.Lokal?.ID !== LokalID) 
            throw new BadRequestException('Parent group doesnt belong to the chosen venue.');
    }

    const novaGrupa = this.grupaProizvodaRepository.create({
        Naziv: cistNaziv,
        Lokal: lokal,
        Roditelj: roditeljGrupa,
    });

    await this.grupaProizvodaRepository.save(novaGrupa);

    return {message: `Product Group: "${novaGrupa.Naziv}" has been created sucessfully.`};
  }

  async createProduct(Naziv:string,Cena: number, Profit: number, Valuta: string, Slika: string, Kolicina: number, MinKolicina: number, GrupaID: number, currentUserID:number):Promise<{message:string}>{
    const cistNaziv = Naziv?.trim();
    if (!cistNaziv) 
        throw new BadRequestException('Missing the name of the Product.');

    const cistaValuta = Valuta?.trim().toUpperCase();
    if (!cistaValuta || cistaValuta.length > 3) 
        throw new BadRequestException('Currency is manditory and cant have more than 3 characters.');

    if (Cena < 0 || Profit < 0 || Kolicina < 0 || MinKolicina < 0) 
        throw new BadRequestException('Price, Profit, Amount and minimal Amount cant be less then zero.');

    let grupa= await this.grupaProizvodaRepository.findOne({
            where: { ID: GrupaID },
            relations: { Lokal: true },
        });
    if (!grupa) 
      throw new NotFoundException(`Product Grout with ID: ${GrupaID} has not been found.`);

    const lokal = this.lokalService.checkVenue(grupa.Lokal.ID);
    await this.lokalService.checkOwnership(currentUserID, grupa.Lokal.ID);

    const noviProizvod = this.proizvodRepository.create({
        Naziv:cistNaziv,
        Cena,
        Profit,
        Valuta: cistaValuta,
        Slika: Slika?.trim() ?? '',
        Kolicina,
        MinKolicina,
        Grupa: grupa,
    });

    await this.proizvodRepository.save(noviProizvod);

    return {message: `Prodict: ${noviProizvod.Naziv} has been added.`,};
  }
}
