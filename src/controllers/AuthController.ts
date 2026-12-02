import 'dotenv/config'; // Esta deve ser a primeira linha do arquivo
// Importar a lib Express
import express from "express";
import type { Request, Response } from "express";

//Importar o arquivo com as credenciais do Banco de Dados 
import { AppDataSource } from "../data-source.js";
import { error } from "node:console";

import { User } from "../entity/Users.js";
import bcrypt from "bcrypt";

// Criar a Aplicação 
const router = express.Router()

// Criar a rota para realizar o login
// Endereço para acessar a api através da aplicação externa com o verbo POST: http://localhost:8080/
// A aplicação externa deve indicar que está enviado os dados em formato de objeto: Content-Type: application/json
// Dados em formato de objeto
/*
{
    "email": "joao@gmail.com",
    "password": "123456"
}
*/

// Criar rota POST principal
router.post("/", async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            res.status(400).json({
                mensagem: "Email e senha são obrigatórios!",
            });
            return;
        }

        const userRepository = AppDataSource.getRepository(User);
        const user = await userRepository.findOneBy({ email });

        if (!user) {
            res.status(404).json({
                mensagem: "Usuário não encontrado!",
            });
            return;
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            res.status(400).json({
                mensagem: "Senha incorreta!",
            });
            return;
        }

        const authService = new (await import("../services/AuthService.js")).AuthService();
        const userData = await authService.login(email, password);

        res.status(200).json({
            mensagem: "Login realizado com sucesso!",
            user: userData
        });
    } catch (error: any) {
        res.status(401).json({
            mensagem: error.message || "Erro ao realizar login!",
        });
        return;
    }
});

// Exportar a instrução da rota

export default router