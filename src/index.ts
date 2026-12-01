// Importar a lib Express
import express from "express";

//Importar Variaves de Ambiente 
import dotenv from "dotenv";

//Carregando as variaveis do .env
dotenv.config()

//Importar lib para permitir conexões de externas
import cors from "cors";

// Criar a Aplicação 
const app = express()

//Criar um middleware para receber os dados no corpo da requisição
app.use(express.json());

//Criar um middleware para permitir conexões externas
app.use(cors());

// Incluir os Controolers
import AuthController from "./controllers/AuthController.js";
import SituationsController from "./controllers/SituationsController.js";
import UsersController from "./controllers/UsersController.js";
import ProductSituationsController from "./controllers/ProductSituationsController.js";
import ProductCategoriesController from "./controllers/ProductCategoriesController.js";
import ProductsController from "./controllers/ProductsController.js";
import TestConnectionController from "./controllers/TestConnectionController.js";

app.set("json spaces", 2) // Configurar a identação do JSON de resposta para 2 espaços

// Criar as rotas
app.use('/', AuthController)
app.use('/', SituationsController)
app.use('/', UsersController) 
app.use('/', ProductSituationsController)
app.use('/', ProductCategoriesController)
app.use('/', ProductsController)
app.use('/', TestConnectionController)

// iniciar o servidor na porta 8080
app.listen(process.env.PORT,()=>{
    console.log(`Servidor Iniciado na porta ${process.env.PORT}: http://localhost:${process.env.PORT}`)
})