import { createSmenaSablonDTO } from './dto/createSmenaSablonDTO.js';
import { SmenaSablon } from './entities/sablonsmene.entity.js';
import { LokalService } from '../lokal/lokal.service.js';
import { ProizvodService } from '../proizvod/proizvod.service.js';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Smena } from './entities/smena.entity.js';
import { CreateSmenaDTO } from './dto/createSmenaDTO.js';
import { RadnikUSmeni } from './entities/radnikusmeni.entity.js';
import { Zaposleni } from '../korisnik/entities/zaposleni.entity.js';
import { DataSource } from 'typeorm';
import { EditSmenaSablonDTO } from './dto/editSmenaSablonDTO.js';

const HH_MM_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

@Injectable()
export class SmenaService {
    constructor(
        @InjectRepository(SmenaSablon)
        private readonly sablonSmenaRepository: Repository<SmenaSablon>,
        @InjectRepository(Smena)
        private readonly smenaRepository: Repository<Smena>,
        @InjectRepository(RadnikUSmeni)
        private readonly radnikUSmeniRepository: Repository<RadnikUSmeni>,
        @InjectRepository(Zaposleni) 
        private readonly zaposleniRepository: Repository<Zaposleni>,
        private readonly lokalService: LokalService,
        private readonly proizvodService: ProizvodService,
        private readonly dataSource: DataSource,
    ) {}

    buildShiftRange(datumStr: string, vremePocetka: string, vremeKraja: string): {pocetakSmene: Date,krajSmene: Date;} {
        const [year, month, day] = datumStr.split('-').map(Number);
        const [startHour, startMinute] = vremePocetka.split(':').map(Number);
        const [endHour, endMinute] = vremeKraja.split(':').map(Number);

        if ([year, month, day, startHour, startMinute, endHour, endMinute].some(Number.isNaN)) 
            throw new BadRequestException('Invalid date or shift time format.');

        const pocetakSmene = new Date(year, month - 1, day, startHour, startMinute, 0, 0);
        const krajSmene = new Date(year, month - 1, day, endHour, endMinute, 0, 0);

        // Ako kraj pada u isti ili raniji sat/minut (22:00 -> 06:00) onda je sledeci dan
        if (krajSmene <= pocetakSmene) 
            krajSmene.setDate(krajSmene.getDate() + 1);

        return { pocetakSmene, krajSmene };
    }

    // Dodaj
    async addSmenaSablon(newSablon: createSmenaSablonDTO, currentUserID: number): Promise<{message: string, sablon: SmenaSablon}>{
        const lokal = await this.lokalService.checkOwnership(currentUserID, newSablon.LokalID);
        const cistNaziv = await this.proizvodService.checkNameValidity(newSablon.Naziv);

        const pocetak = typeof newSablon.VremePocetka === 'string' ? newSablon.VremePocetka.trim() : '';
        const kraj = typeof newSablon.VremeKraja === 'string' ? newSablon.VremeKraja.trim() : '';

        if (!HH_MM_REGEX.test(pocetak) || !HH_MM_REGEX.test(kraj)) 
            throw new BadRequestException('Times must be in HH:mm format (e.g. "08:00").');

        if (pocetak === kraj) 
            throw new BadRequestException('Begining and End times must be different!');

        const noviSablon = this.sablonSmenaRepository.create({
            Naziv: cistNaziv,
            VremePocetka: newSablon.VremePocetka,
            VremeKraja: newSablon.VremeKraja,
            Lokal: lokal
        });

        await this.sablonSmenaRepository.save(noviSablon);
        return {message: `New Shift Template: ${noviSablon.Naziv} has been created.`, sablon: noviSablon};
    }

    async addSmene(newSmene: CreateSmenaDTO[], currentUserID: number): Promise<{message: string, smene: Smena[]}>{
        if (!Array.isArray(newSmene) || newSmene.length === 0)
            throw new BadRequestException('newSmene must be a non-empty array.');

        const kreiraneSmene = await this.dataSource.transaction(async (manager) => {
            const sablonRepo = manager.getRepository(SmenaSablon);
            const smenaRepo = manager.getRepository(Smena);
            const radnikUSmeniRepo = manager.getRepository(RadnikUSmeni);
            const zaposleniRepo = manager.getRepository(Zaposleni);

            const sacuvane: Smena[] = [];

            for (const smenaDto of newSmene) {
                if (!smenaDto.SablonID)
                    throw new BadRequestException('Shift ID is required for each shift.');


                const sablon = await sablonRepo.findOne({
                    where: { ID: smenaDto.SablonID },
                    relations: { Lokal: true },
                });

                if (!sablon || !sablon.Lokal) 
                    throw new NotFoundException(`Shift template with ID ${smenaDto.SablonID} or its Lokal was not found.`);
                    

                await this.lokalService.checkOwnership(currentUserID, sablon.Lokal.ID);

                const { pocetakSmene, krajSmene } = this.buildShiftRange(smenaDto.Date, sablon.VremePocetka, sablon.VremeKraja,);

                let validniRadnici: Zaposleni[] = [];
                if (Array.isArray(smenaDto.RadniciID) && smenaDto.RadniciID.length > 0) {
                    const jedinstveniIds = [...new Set(smenaDto.RadniciID)];

                    validniRadnici = await zaposleniRepo.find({
                        where: {
                            ID: In(jedinstveniIds),
                            Lokal: { ID: sablon.Lokal.ID }, // prilagodi ako se relacija u entitetu drugačije zove
                        },
                    });

                    if (validniRadnici.length !== jedinstveniIds.length) {
                        const pronadjeniIds = new Set(validniRadnici.map((r) => r.ID));
                        const falicniIds = jedinstveniIds.filter((id) => !pronadjeniIds.has(id));
                        throw new BadRequestException(`Workers with IDs [${falicniIds.join(', ')}] do not exist or do not belong to Lokal ID ${sablon.Lokal.ID}.`);
                    }
                }

                const novaSmena = smenaRepo.create({
                    Naziv: sablon.Naziv,
                    PocetakSmene: pocetakSmene,
                    KrajSmene: krajSmene,
                    Lokal: sablon.Lokal,
                });

                const sacuvanaSmena = await smenaRepo.save(novaSmena);

                for (const radnik of validniRadnici) {
                    const veza = radnikUSmeniRepo.create({
                        Smena: sacuvanaSmena,
                        Radnik: radnik,
                    });
                    await radnikUSmeniRepo.save(veza);
                }

                sacuvane.push(sacuvanaSmena);
            }

            return sacuvane;
        });

        return {message: `${kreiraneSmene.length} shifts have been created.`, smene: kreiraneSmene,};
    }

    // Izmeni
    async editSmenaSablon(smenaID: number,editedSablon: EditSmenaSablonDTO, currentUserID: number): Promise<{message: string, editovanSablon: SmenaSablon}>{
        let editedSmenaSablon = await this.sablonSmenaRepository.findOne({
            where: {ID: smenaID},
            relations: {Lokal: true},
        });
        if(!editedSmenaSablon)
            throw new NotFoundException(`Shift Tamplete with ID: ${smenaID} was not found.`);

        await this.lokalService.checkOwnership(currentUserID,editedSmenaSablon.Lokal.ID);
        
        editedSmenaSablon.Naziv = editedSablon.Naziv ? editedSablon.Naziv : editedSmenaSablon.Naziv;
        editedSmenaSablon.VremePocetka = editedSablon.VremePocetka ? editedSablon.VremePocetka : editedSmenaSablon.VremePocetka;
        editedSmenaSablon.VremeKraja = editedSablon.VremeKraja ? editedSablon.VremeKraja : editedSmenaSablon.VremeKraja;

        await this.sablonSmenaRepository.save(editedSmenaSablon);
        return {message: `Shift ${editedSmenaSablon.Naziv} has been edited`,editovanSablon: editedSmenaSablon};
    }
}
