import express from 'express';
import { login } from './auth/login.js';
import { listarPedidos } from './pedidos.js';

const app = express();
app.use(express.json());
app.post('/login', login);
app.get('/pedidos', listarPedidos);
app.listen(3000);
