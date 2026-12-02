
import { AppDataSource } from "../data-source.js";
import { User } from "../entity/Users.js";

import jwt from "jsonwebtoken";

//Importar Variaves de Ambiente 
import dotenv from "dotenv";

//Carregando as variaveis do .env
dotenv.config()


export class AuthService {
    // Método para realizar o login do usuário
    
    private userRepository = AppDataSource.getRepository(User);

    /*
    Método para realizar o login do usuário
    @param email - O email do usuário
    @param password - A senha do usuário
    @returns Promise
    @throws Error - Caso ocorra algum erro durante o processo de login
    */

    async login(email: string, password: string): Promise<{id:number; name:string; email:string; token:string}> {
        //buscar o usuário no banco de dados pelo email
        const user = await this.userRepository.findOneBy({ email });
        // Se o usuário não for encontrado, lançar um erro
        if (!user) {
            throw new Error("Usuário não encontrado!");
        }
        // Verificar se a senha fornecida corresponde à senha armazenada
        const isPasswordValid = await user.ComparePassword(password);
        if (!isPasswordValid) {
            throw new Error("Senha incorreta!");
        }

        // Gerar token (exemplo simplificado)
        const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET as string, { expiresIn: "7d" });
        return { id: user.id, name: user.name, email: user.email, token };
    }
}