import type { MigrationInterface, QueryRunner } from "typeorm";
import { TableColumn } from "typeorm";

export class AddPasswordToUsers1795975163306 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.addColumn("users", new TableColumn({ 
            name: "password",
            type: "varchar",
            isNullable: false,
        }));

        // Ajustar a ordem da coluna "password" para ficar antes da coluna "createdAt"
        await queryRunner.query(`ALTER TABLE users MODIFY COLUMN password VARCHAR(255) NOT NULL AFTER email`);

    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropColumn("users", "password");
    }

}
