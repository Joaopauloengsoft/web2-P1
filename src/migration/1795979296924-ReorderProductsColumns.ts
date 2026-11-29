import type { MigrationInterface, QueryRunner } from "typeorm";
import { TableColumn } from "typeorm";


export class ReorderProductsColumns1796000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      "ALTER TABLE `products` MODIFY `price` decimal(10,2) NOT NULL AFTER `name`"
    );
    await queryRunner.query(
      "ALTER TABLE `products` MODIFY `description` varchar(255) NULL AFTER `price`"
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // opcional: reordenar de volta, ou deixar vazio
  }
}
