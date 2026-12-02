import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    JoinColumn,
    ManyToOne,
} from "typeorm";
import type { Relation } from "typeorm";
import { Situation } from "./Situations.js";
import bcrypt from "bcryptjs";

@Entity("users")
export class User {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column()
    name!: string;

    @Column({ unique: true })
    email!: string;

    @Column()
    password!: string;

    @Column({unique: true})
    recoverPassword!: string;

    @Column()
    situationId!: number;

    @ManyToOne(() => Situation, (situation) => situation.users)
    @JoinColumn({ name: "situationId" })
    situation!: Relation<Situation>;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
    createdAt!: Date;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP", onUpdate: "CURRENT_TIMESTAMP" })
    updatedAt!: Date;

    // Método para verificar se a senha fornecida corresponde à senha armazenada
    async ComparePassword(password: string): Promise<boolean> {
        // Aqui você pode implementar a lógica para verificar a senha, por exemplo, usando bcrypt
        // return bcrypt.compare(password, this.password);
        return bcrypt.compare(password, this.password); // Exemplo simplificado (não seguro)
    }
}