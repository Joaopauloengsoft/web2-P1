import {DataSource} from "typeorm";
import { User } from "../entity/Users.js";
import { Situation } from "../entity/Situations.js";
import bcrypt from "bcryptjs";

export default class CreateUsersSeeds {
    public async run(dataSource: DataSource): Promise<void> {
        console.log("Iniciando o seed para a tabela 'users'...");

        const userRepository = dataSource.getRepository(User);
        const situationRepository = dataSource.getRepository(Situation);

        if (await userRepository.count() > 0) {
            console.log("A tabela 'users' já possui dados. O seed não será executado.");
            return;
        }

        const activeSituation = await situationRepository.findOneBy({ nameSituation: "Ativo" });
        const inactiveSituation = await situationRepository.findOneBy({ nameSituation: "Inativo" });

        if (!activeSituation || !inactiveSituation) {
            console.log("Situações não encontradas. Execute primeiro o seed de 'situations'.");
            return;
        }

        await userRepository.save([
            { name: "João", email: "joao@gmail.com", password: await bcrypt.hash("123456", 10), situationId: activeSituation.id },
            { name: "Maria", email: "maria@outlook.com", password: await bcrypt.hash("123456", 10), situationId: activeSituation.id },
            { name: "Pedro", email: "pedro@terra.com", password: await bcrypt.hash("123456", 10), situationId: inactiveSituation.id },
        ]);
        console.log("Seed para a tabela 'users' concluído com sucesso!");
    }
}