import {Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn} from 'typeorm';
import type { Lokal } from '../../lokal/entities/lokal.entity.js';
import { Proizvod } from './proizvod.entity.js';

@Entity('grupa_proizvoda')
export class GrupaProizvoda {
    @PrimaryGeneratedColumn()
    ID: number;

    @Column({ name: 'naziv', type: 'varchar', length: 120 })
    Naziv: string;

    @ManyToOne('Lokal', { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'lokalID' })
    Lokal: Lokal;

    // ako je null znaci da je on koren grupa
    @ManyToOne(() => GrupaProizvoda, (grupa) => grupa.Podgrupe, {
        nullable: true,
        onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'roditeljID' })
    Roditelj: GrupaProizvoda | null;

    @OneToMany(() => GrupaProizvoda, (grupa) => grupa.Roditelj)
    Podgrupe: GrupaProizvoda[];

    @OneToMany(() => Proizvod, (proizvod) => proizvod.Grupa)
    Proizvodi: Proizvod[];
}