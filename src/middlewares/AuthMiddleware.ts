import type { Request, Response, NextFunction } from "express";

import jwt from "jsonwebtoken";

//Importar Variaves de Ambiente 
import dotenv from "dotenv";

//Carregando as variaveis do .env
dotenv.config()

// Criar interface Request para receber o id do usuário
interface AuthRequest extends Request {
    user?: {
        id: number;
    };
}
/**
 * Middleware para validar o token de autenticação JWT
 * @param req - Objeto de requisição do Express
 * @param res - Objeto de resposta do Express
 * @param next - Função para passar para o próximo middleware
 */

export function verifyToken(req: AuthRequest, res: Response, next: NextFunction): void {
    // Obter o token do cabeçalho Authorization
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        res.status(401).json({ 
            message: "Token não fornecido!",
        });
        return;
    }

    const [bearer, token] = authHeader.split(" ");
    if (!token || bearer?.toLocaleLowerCase() !== "bearer") {
        res.status(401).json({ 
            message: "Token inválido!",
        });
        return;
    }

    try{
        const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { id: number };
        req.user = { id: decoded.id };
        next();

    }catch (error) {
        res.status(401).json({ 
            message: "Token inválido ou expirado!",
        });
        return;
    }
}
