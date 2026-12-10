import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Lokal } from '../../lokal/entities/lokal.entity.js';

@Entity('sabloni_semena')
export class SmenaSablon {
  @PrimaryGeneratedColumn()
  ID: number;

  @Column({type: `varchar`})
  Naziv: string;

  @Column({ type: 'varchar', length: 5 })
  VremePocetka: string;

  @Column({ type: 'varchar', length: 5 })
  VremeKraja: string;

  @ManyToOne(() => Lokal, { onDelete: 'CASCADE' })
  Lokal: Lokal;
}