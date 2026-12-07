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

  async findGroupByID(id:number)  {
    return await this.grupaProizvodaRepository.findOne({
            where: { ID: id },
            relations: { Lokal: true },
        });
  }

  async findProductByID(id:number){
    return await this.proizvodRepository.findOne({
        where: {ID: id},
        relations: {Grupa: { Lokal: true }},
    });
  }

  async checkProductInputValidity(Naziv: string, Cena:number, Profit:number,Valuta:string, Kolicina: number, MinKolicina: number, GrupaID:number, currentUserID: number){
    await this.checkNameValidity(Naziv);
    if (Cena < 0 || Profit < 0 || Kolicina < 0 || MinKolicina < 0) 
        throw new BadRequestException('Price, Profit, Amount and minimal Amount cant be less then zero.');

    const cistaValuta = Valuta?.trim().toUpperCase();
    if (!cistaValuta || cistaValuta.length > 3) 
        throw new BadRequestException('Currency is manditory and cant have more than 3 characters.');
    
    let grupa= await this.findGroupByID(GrupaID);
    if (!grupa) 
      throw new NotFoundException(`Product Grout with ID: ${GrupaID} has not been found.`);

    await this.lokalService.checkOwnership(currentUserID, grupa.Lokal.ID);

    return grupa;
  }

  async checkNameValidity(Naziv:string):Promise<string>{
    const cistNaziv = Naziv?.trim();
    if (!cistNaziv)
        throw new BadRequestException('Name is missing.');
    return cistNaziv;
  }

  async createGroup(Naziv: string, LokalID: number, RoditeljID: number | null, currentUserID: number):Promise<{message:string}>{
    const cistNaziv = Naziv?.trim();
    this.checkNameValidity(Naziv);

    // da li je user vlasnik lokala
    const lokal = await this.lokalService.checkOwnership(currentUserID, LokalID);

    let roditeljGrupa: GrupaProizvoda | null = null;

    if (RoditeljID !== null && RoditeljID !== undefined) {
        roditeljGrupa = await this.findGroupByID(RoditeljID);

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
    const cistaValuta = Valuta?.trim().toUpperCase();
    const grupa = await this.checkProductInputValidity(Naziv, Cena,Profit,Valuta,Kolicina,MinKolicina,GrupaID,currentUserID);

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
    return {message: `Product: ${noviProizvod.Naziv} has been added.`,};
  }

  async editProductGroup(GroupID: number, NazivEdited: string, currentUserID: number):Promise<{ group: GrupaProizvoda}>{
    const cistNaziv = await this.checkNameValidity(NazivEdited);

    let group = await this.findGroupByID(GroupID);
    if(!group)
        throw new BadRequestException(`There is no group with ID: ${GroupID}`);

    await this.lokalService.checkOwnership(currentUserID,group.Lokal.ID);

    group.Naziv=cistNaziv;

    const savedGroup = await this.grupaProizvodaRepository.save(group);
    return {group: savedGroup};
  }
  
  async editProduct(ProizvodID:number,NazivEdited:string,CenaEdited: number, ProfitEdited: number, ValutaEdited: string, SlikaEdited: string, KolicinaEdited: number, MinKolicinaEdited: number, GroupIDEdited: number, currentUserID:number):Promise<Proizvod>{
    const cistNaziv = NazivEdited?.trim();
    const cistaValuta = ValutaEdited?.trim().toUpperCase();
    const grupa = await this.checkProductInputValidity(NazivEdited, CenaEdited,ProfitEdited,ValutaEdited,KolicinaEdited,MinKolicinaEdited,GroupIDEdited,currentUserID);

    let product = await this.findProductByID(ProizvodID);
    if(!product)
        throw new BadRequestException(`There is no product with ID: ${ProizvodID}`);

    // dodatno proveravam da li je ovaj sto menja i vlasnik stare grupe
    await this.lokalService.checkOwnership(currentUserID,product.Grupa.Lokal.ID);

    product.Naziv=cistNaziv;
    product.Cena=CenaEdited;
    product.Profit=ProfitEdited;
    product.Valuta=cistaValuta;
    product.Slika=SlikaEdited?.trim() ?? '';
    product.Kolicina=KolicinaEdited;
    product.MinKolicina=MinKolicinaEdited;
    product.Grupa = grupa;

    return await this.proizvodRepository.save(product);
  }

    async deleteProduct(proizvodID: number, currentUserID: number): Promise<{ message: string }> {
        const product = await this.findProductByID(proizvodID);

        if (!product)
            throw new NotFoundException(`Product with ID: ${proizvodID} was not found.`);

        if (!product.Grupa?.Lokal) 
            throw new NotFoundException(`Venue for product with ID: ${proizvodID} was not found.`);

        await this.lokalService.checkOwnership(currentUserID, product.Grupa.Lokal.ID);

        const obrisaniNaziv = product.Naziv;
        await this.proizvodRepository.remove(product);

        return {message: `Product ${obrisaniNaziv} has been deleted.`,};
    }

    async deleteProductGroup(grupaID: number, currentUserID: number): Promise<{ message: string }> {
        const group = await this.findGroupByID(grupaID);

        if (!group)
            throw new NotFoundException(`ProductGroup with ID: ${grupaID} was not found.`);

        if (!group.Lokal) 
            throw new NotFoundException(`Venue for ProductGroup with ID: ${grupaID} was not found.`);

        await this.lokalService.checkOwnership(currentUserID, group.Lokal.ID);

        const obrisaniNaziv = group.Naziv;
        await this.grupaProizvodaRepository.remove(group);

        return { message: `ProductGroup "${obrisaniNaziv}" has been deleted.`};
    }
}
