import 'dotenv/config'; // Esta deve ser a primeira linha do arquivo
// Importar a lib Express
import express from "express";
import type { Request, Response } from "express";

//Importar o arquivo com as credenciais do Banco de Dados 
import { AppDataSource } from "../data-source.js";
import { error } from "node:console";

import { User } from "../entity/Users.js";
import bcrypt from "bcrypt";

import crypto from "crypto";


import { PaginationService } from '../services/PaginationService.js';
import yup from 'yup'; 
import nodemailer from 'nodemailer';
import { verifyToken } from '../middlewares/AuthMiddleware.js';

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


// Criar a rota para validar o token
// Endereço para acessar a api através da aplicação externa com o verbo GET: http://localhost:8080/validate-token
// Enviar o Bearer Token do usuário logado, exemplo: Bearer <colocar-o-token-gerado-com-jwt>

router.get("/validate-token", verifyToken, async (req: Request, res: Response) => {

    res.status(200).json({
            mensagem: "Token válido!",
            userId: (req as any).user.id,
    });
    return;
});    

// Criar a rota pública para cadastrar usuário
// Endereço para acessar a api através da aplicação externa com o verbo POST: http://localhost:8080/new-users
// A aplicação externa deve indicar que está enviado os dados em formato de objeto: Content-Type: application/json
// Dados em formato de objeto
/*
{
    "name": "Adriano",
    "email": "adriano@baiao.com.br",
    "password": "123456",
    "situation": 1
}
*/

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
        



// Criar a rota para recuperar a senha
// Endereço para acessar a api através da aplicação externa com o verbo POST: http://localhost:8080/recover-password
// A aplicação externa deve indicar que está enviado os dados em formato de objeto: Content-Type: application/json
// Dados em formato de objeto
/*
{
    "urlRecoverPassword": "http://localhost",
    "email": "joao@gmail.com"
}
*/

router.post("/recover-password", async (req: Request, res: Response) => {
    try {
        
        var data = req.body;

        const schema = yup.object().shape({
            urlRecoverPassword: yup.string().required("O campo 'urlRecoverPassword' é obrigatório!"),
            email: yup.string().email("O campo 'email' deve ser um email válido!").required("O campo 'email' é obrigatório!"),
        });

        await schema.validate(data, { abortEarly: false });

        const userRepository = AppDataSource.getRepository(User);

        const user = await userRepository.findOneBy({ email: data.email });

        if (!user) {
            res.status(404).json({
                mensagem: "Usuário não encontrado!",
            });
            return;
        }

        // Gerar um token de recuperação de senha
        user.recoverPassword = crypto.randomBytes(20).toString("hex");

        // Salvar as alterações no banco de dados 
        await userRepository.save(user);

        // Criar variaveis para enviar o email de recuperação de senha
        const transporter = nodemailer.createTransport({
            host: process.env.EMAIL_HOST,
            port: Number(process.env.EMAIL_PORT),
            secure : false,
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            }
        });

        var message_content = {
        from: process.env.EMAIL_FROM,
        to: data.email,
        subject: "Recuperar senha - " + process.env.APP,
        text: `Prezando(a) ${user.name} \n\n Informamos que a sua solicitação de alteração de senha foi recebida com sucesso.\n\n Clique ou copie o link para criar uma nova senha em nosso sistema: ${data.urlRecoverPassword}?email=${data.email}&key=${user.recoverPassword}\n\n Esta mensagem foi enviada a você pela empresa ${process.env.APP}.\n\n Você está recebendo porque está cadastrado no banco de dados da empresa ${process.env.APP}. Nenhum e-mail enviado pela empresa ${process.env.APP} tem arquivos anexados ou solicita o preenchimento de senhas e informações cadastrais.\n\n`, // Conteúdo do e-mail somente texto
        html: `Prezado(a) ${user.name} <br><br> Informamos que a sua solicitação de alteração de senha foi recebida com sucesso.<br><br> Clique no link para criar uma nova senha em nosso sistema: <a href='${data.urlRecoverPassword}?email=${data.email}&key=${user.recoverPassword}'>${data.urlRecoverPassword}?email=${data.email}&key=${user.recoverPassword}</a><br><br> Esta mensagem foi enviada a você pela empresa ${process.env.APP}.<br><br> Você está recebendo porque está cadastrado no banco de dados da empresa ${process.env.APP}. Nenhum e-mail enviado pela empresa ${process.env.APP} tem arquivos anexados ou solicita o preenchimento de senhas e informações cadastrais.`
        }

        transporter.sendMail(message_content, function(err) {
            if (err) {
                console.log("Error occurred. " + err.message);
                res.status(200).json({
                mensagem: "Erro ao enviar email de recuperação de senha, tente novamente ou contate ${process.env.EMAIL_USER}!",
                });
            return;
            }else {
                res.status(200).json({
                mensagem: "Email enviado com sucesso, verifique sua caixa de entrada!",
                urlRecoverPassword: `${data.urlRecoverPassword}?email=${data.email}&key=${user.recoverPassword}`,
            });
                return;
            }  
        })  

    } catch (error: any) {
        if (error instanceof yup.ValidationError) {
            res.status(400).json({
                mensagem: "Erro de validação!",
                erros: error.errors
            });
            return;
        }
        res.status(500).json({
            mensagem: "Erro ao cadastrar usuário!",
        });
    }
});




// Criar a rota para validar a chave recuperar a senha
// Endereço para acessar a api através da aplicação externa com o verbo POST: http://localhost:8080/validate-recover-password
// A aplicação externa deve indicar que está enviado os dados em formato de objeto: Content-Type: application/json
// Dados em formato de objeto
/*
{
    "recoverPassword": "chave-recuperar-senha",
    "email": "joao@gmail.com"
}
*/

router.post("/validate-recover-password", async (req: Request, res: Response) => {
    try {
        
        var data = req.body;

        const schema = yup.object().shape({
            recoverPassword: yup.string().required("A chave é obrigatória!"),
            email: yup.string().email("O campo 'email' deve ser um email válido!").required("O campo 'email' é obrigatório!"),
        });

        await schema.validate(data, { abortEarly: false });

        const userRepository = AppDataSource.getRepository(User);

        const user = await userRepository.findOneBy({ email: data.email, recoverPassword: data.recoverPassword });

        if (!user) {
            res.status(404).json({
                mensagem: "A chave recuperar senha é inválida!",
            });
            return;
        }

        res.status(200).json({
                mensagem: "A chave recuperar senha é válida!",
                email: data.email,
                recoverPassword: data.recoverPassword
        });
        return;

    }catch (error: any) {
        if (error instanceof yup.ValidationError) {
            res.status(400).json({
                mensagem: "Erro de validação!",
                erros: error.errors
            });
            return;
        }
        res.status(500).json({
            mensagem: "Erro ao cadastrar usuário!",
        });
    }
});

// Criar a rota para atualizar a senha
// Endereço para acessar a api através da aplicação externa com o verbo POST: http://localhost:8080/update-password
// A aplicação externa deve indicar que está enviado os dados em formato de objeto: Content-Type: application/json
// Dados em formato de objeto
/*
{
    "recoverPassword": "chave-recuperar-senha",
    "email": "joao@gmail.com",
    "password": "123456"
}
*/

router.put("/update-password", async (req: Request, res: Response) => {
    try {

        var data = req.body;

        const schema = yup.object().shape({
            recoverPassword: yup.string().required("A chave é obrigatória!"),
            email: yup.string().email("O campo 'email' deve ser um email válido!").required("O campo 'email' é obrigatório!"),
            password: yup.string().required("O campo 'password' é obrigatório!").min(6, "O campo 'password' deve ter no mínimo 6 caracteres!"),
        });

        await schema.validate(data, { abortEarly: false });

        const userRepository = AppDataSource.getRepository(User);

        const user = await userRepository.findOneBy({ email: data.email, recoverPassword: data.recoverPassword });

        if (!user) {
            res.status(404).json({
                mensagem: "A chave recuperar senha é inválida!",
            });
            return;
        }

        // Atribuir valor nulo para a coluna recoverPassword 
        data.recoverPassword = null;

        // Atulizar os dados do usuário
        userRepository.merge(user, data);

        // Salvar as alterações no banco de dados 
        await userRepository.save(user);

        res.status(200).json({
                mensagem: "Senha atualizada com sucesso!",
        });
        return;


    }catch (error: any) {
            if (error instanceof yup.ValidationError) {
                res.status(400).json({
                    mensagem: "Erro de validação!",
                    erros: error.errors
                });
                return;
            }
            res.status(500).json({
                mensagem: "Erro ao cadastrar usuário!",
            });
    }
});    

// Exportar a instrução da rota

export default router