import type { MigrationInterface, QueryRunner } from "typeorm";
import { TableColumn } from "typeorm";

export class AddPriceAndDescriptionToProducts1795975163307 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.addColumns("products", [
            new TableColumn({
                name: "price",
                type: "decimal",
                precision: 10,
                scale: 2,
                isNullable: false,
            }),
            new TableColumn({
                name: "description",
                type: "text",
                isNullable: true, // Altere para false se a descrição for obrigatória
            }),
        ]);

        // Ajustar a ordem das colunas para ficarem antes da coluna "createdAt"

        await queryRunner.query(`ALTER TABLE products MODIFY COLUMN price DECIMAL(10,2) NOT NULL AFTER name`);
        await queryRunner.query(`ALTER TABLE products MODIFY COLUMN description TEXT NULL AFTER price`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropColumn("products", "description");
        await queryRunner.dropColumn("products", "price");
    }

}