import { Entity, PrimaryGeneratedColumn, Column, JoinColumn, ManyToOne } from "typeorm";
import type { Relation } from "typeorm";
import { ProductSituation } from "./ProductSituations.js";
import { ProductCategory } from "./ProductCategories.js";

@Entity("products")
export class Product {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column()
    name!: string;

    @Column({ unique: true })
    slug!: string;

    @Column("decimal", { precision: 10, scale: 2 })
    price!: number;

    @Column("text", { nullable: true }) // remova 'nullable: true' se for obrigatória no banco
    description!: string;

    @Column()
    productSituationId!: number;

    @ManyToOne(() => ProductSituation, (productSituation) => productSituation.products)
    @JoinColumn({ name: "productSituationId" })
    productSituation!: Relation<ProductSituation>;

    @Column()
    productCategoryId!: number;

    @ManyToOne(() => ProductCategory, (productCategory) => productCategory.products)
    @JoinColumn({ name: "productCategoryId" })
    productCategory!: Relation<ProductCategory>;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
    createdAt!: Date;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP", onUpdate: "CURRENT_TIMESTAMP" })
    updatedAt!: Date;
}