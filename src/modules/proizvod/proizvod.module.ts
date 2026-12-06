import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Proizvod } from './entities/proizvod.entity.js';
import { GrupaProizvoda } from './entities/grupaProizvoda.entity.js';
import { LokalModule } from '../lokal/lokal.module.js';
import { ProizvodController } from './proizvod.controller.js';
import { ProizvodService } from './proizvod.service.js';
import { PassportModule } from '@nestjs/passport';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    TypeOrmModule.forFeature([
      Proizvod,
      GrupaProizvoda,
    ]),
    LokalModule,
  ],
  controllers: [ProizvodController],
  providers: [ProizvodService],
  exports: [TypeOrmModule, ProizvodService],
})
export class ProizvodModule {}