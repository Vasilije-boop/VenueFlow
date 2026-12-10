import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Smena } from './entities/smena.entity.js';
import { RadnikUSmeni } from './entities/radnikusmeni.entity.js';
import { StanjeUSmeni } from './entities/stanjeusmeni.entity.js';
import { SmenaSablon } from './entities/sablonsmene.entity.js';
import { SmenaController } from './smena.controller.js';
import { SmenaService } from './smena.service.js';
import { LokalModule } from '../lokal/lokal.module.js';
import { ProizvodModule } from '../proizvod/proizvod.module.js';
import { PassportModule } from '@nestjs/passport';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    TypeOrmModule.forFeature([Smena, RadnikUSmeni, StanjeUSmeni, SmenaSablon]),
    LokalModule,
    ProizvodModule
  ],
  controllers: [SmenaController],
  providers: [SmenaService],
  exports: [TypeOrmModule],
})
export class SmenaModule {}