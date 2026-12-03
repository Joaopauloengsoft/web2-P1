import 'dotenv/config'; // Esta deve ser a primeira linha do arquivo
// Importar a lib Express
import express from "express";
import type { Request, Response } from "express";

// Importar o arquivo com as credenciais do Banco de Dados
import { AppDataSource } from "../data-source.js";
import { User } from "../entity/Users.js";
import { PaginationService } from '../services/PaginationService.js';
import yup from 'yup'; 
import { Not } from "typeorm"; 
import bcrypt from 'bcrypt';

import { verifyToken } from "../middlewares/AuthMiddleware.js"; // Importar o middleware de autenticação

// Criar a Aplicação
const router = express.Router();

// Criar rota de listagem (com paginação)
router.get("/users", verifyToken, async (req: Request, res: Response) => {
    try {
        //Obter o repositório da entidade User
        const userRepository = AppDataSource.getRepository(User);

        //Receber o número da página e definir página 1 com padrão
        const page = Number(req.query.page) || 1;

        //Definir o limite de registros por página
        const limit = 10;

        // O último parâmetro carrega a situação de cada usuário junto com os dados
        const result = await PaginationService.paginate(userRepository, page, limit, { id: "DESC" }, { situation: true });

        //Retornar a resposta com os dados e informações de paginação
        res.status(200).json(result);
        return;
    } catch (error) {
        res.status(500).json({
            mensagem: "Erro ao listar usuários!",
        });
        return;
    }
});

// Criar rota visualização de item
router.get("/users/:id", verifyToken, async (req: Request, res: Response) => {
    try {
        const userRepository = AppDataSource.getRepository(User);
        const user = await userRepository.findOne({
            where: { id: Number(req.params.id) },
            relations: { situation: true },
        });
        if (!user) {
            res.status(404).json({
                mensagem: "Usuário não encontrado!",
            });
            return;
        }
        res.status(200).json(user);
        return;
    } catch (error) {
        res.status(500).json({
            mensagem: "Erro ao visualizar usuário!",
        });
        return;
    }
});

// Criar rota de cadastro
router.post("/users", verifyToken, async (req: Request, res: Response) => {
    try {
        const data = req.body;

        const schema = yup.object().shape({
            name: yup.string().required("O campo 'name' é obrigatório!").min(3, "O campo 'name' deve ter no mínimo 3 caracteres!"),
            email: yup.string().email("O campo 'email' deve ser um email válido!").required("O campo 'email' é obrigatório!"),
            password: yup.string().required("O campo 'password' é obrigatório!").min(6, "O campo 'password' deve ter no mínimo 6 caracteres!"),
            situationId: yup.number().required("O campo 'situationId' é obrigatório!"),
        });

        await schema.validate(data, { abortEarly: false });

        const userRepository = AppDataSource.getRepository(User);

        const existingUser = await userRepository.findOne({
            where: { email: data.email },
        });

        if (existingUser) {
            res.status(400).json({
                mensagem: "Email já cadastrado!",
            });
            return;
        }

        // Criptografar a senha antes de salvar no banco de dados
        //data.password = await bcrypt.hash(data.password, 10);

        const newUser = userRepository.create(data);

        await userRepository.save(newUser);

        res.status(201).json({
            mensagem: "Usuário cadastrado com sucesso!",
            user: newUser,
        });
    } catch (error) {
        if (error instanceof yup.ValidationError) {
            res.status(400).json({
                mensagem: "Erro de validação!",
                erros: error.errors,
            });
            return;
        }
        res.status(500).json({
            mensagem: "Erro ao cadastrar usuário!",
        });
    }
});

router.put("/users/:id", verifyToken, async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const data = req.body;

        const schema = yup.object().shape({
            password: yup.string().min(6, "O campo 'password' deve ter no mínimo 6 caracteres!"),
        });
        await schema.validate(data, { abortEarly: false });

        const userRepository = AppDataSource.getRepository(User);

        const user = await userRepository.findOneBy({ id: Number(req.params.id) });
        if (!user) {
            res.status(404).json({
                mensagem: "Usuário não encontrado!",
            });
            return;
        }

        //data.password = await bcrypt.hash(data.password, 10);

        //Atualizar os dados do item
        userRepository.merge(user, data);

        //Salvar os dados atualizados no banco de dados
        const updatedUser = await userRepository.save(user);

        res.status(200).json({
            mensagem: "Usuário atualizado com sucesso!",
            user: updatedUser,
        });
    } catch (error) {
        if (error instanceof yup.ValidationError) {
            res.status(400).json({
                mensagem: "Erro de validação!",
                erros: error.errors,
            });
            return;
        }
        res.status(500).json({
            mensagem: "Erro ao editar usuário!",
        });
        return;
    }
});

// Criar rota de edição de item
router.put("/users/:id", verifyToken, async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const data = req.body;

        const schema = yup.object().shape({
            name: yup.string().required("O campo 'name' é obrigatório!").min(3, "O campo 'name' deve ter no mínimo 3 caracteres!"),
            email: yup.string().email("O campo 'email' deve ser um email válido!").required("O campo 'email' é obrigatório!"),
            situationId: yup.number().required("O campo 'situationId' é obrigatório!"),
        });
        await schema.validate(data, { abortEarly: false });

        const userRepository = AppDataSource.getRepository(User);
        const user = await userRepository.findOneBy({ id: Number(req.params.id) });
        if (!user) {
            res.status(404).json({
                mensagem: "Usuário não encontrado!",
            });
            return;
        }

        const existingUser = await userRepository.findOne({
            where: { email: data.email, id: Not(Number(id)) },
        });

        if (existingUser) {
            res.status(400).json({
                mensagem: "Email já cadastrado!",
            });
            return;
        }

        //Atualizar os dados do item
        userRepository.merge(user, data);

        //Salvar os dados atualizados no banco de dados
        const updatedUser = await userRepository.save(user);

        res.status(200).json({
            mensagem: "Usuário atualizado com sucesso!",
            user: updatedUser,
        });
    } catch (error) {
        if (error instanceof yup.ValidationError) {
            res.status(400).json({
                mensagem: "Erro de validação!",
                erros: error.errors,
            });
            return;
        }
        res.status(500).json({
            mensagem: "Erro ao editar usuário!",
        });
        return;
    }
});

// Criar rota para deletar item
router.delete("/users/:id", verifyToken, async (req: Request, res: Response) => {
    try {
        const userRepository = AppDataSource.getRepository(User);
        const user = await userRepository.findOneBy({ id: Number(req.params.id) });
        if (!user) {
            res.status(404).json({
                mensagem: "Usuário não encontrado!",
            });
            return;
        }
        await userRepository.remove(user);
        res.status(200).json({
            mensagem: "Usuário removido com sucesso!",
        });
    } catch (error) {
        res.status(500).json({
            mensagem: "Erro ao remover usuário!",
        });
        return;
    }
});

// Exportar a instrução da rota
export default router;