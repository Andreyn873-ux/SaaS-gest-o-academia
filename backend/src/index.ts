import express from 'express';
import { pool } from './database.js';
import { iniciarMensalidadesJob } from './jobs/mensalidadesJob.js';

const app = express();
const PORT = 3000;

app.use(express.json());

app.get("/", (req, res) => {
    res.json({
        mensagem: "API da academia funcionando!"
    });
});

app.get("/alunos", async (req, res) => {
    try {
        const resultado = await pool.query(
            'SELECT * FROM academia.alunos ORDER BY id'
        );

        return res.status(200).json(resultado.rows);
    } catch (erro) {
        console.error('Erro ao buscar alunos:', erro);

        return res.status(500).json({
            mensagem: 'Erro interno ao buscar alunos.'
        });
    }
});

app.post('/alunos', async (req, res) => {

    const { nome, telefone, valor_mensalidade, dia_vencimento } = req.body;


    if (!nome || !telefone) {
        return res.status(400).json({
            mensagem: "Nome e telefone são obrigatórios."
        });
    }

    if (!Number.isInteger(dia_vencimento) || dia_vencimento < 1 || dia_vencimento > 31) {
        return res.status(400).json({
            mensagem: "Dia de vencimento inválido"
        });
    }

    if (typeof valor_mensalidade !== 'number' || !Number.isFinite(valor_mensalidade) || valor_mensalidade <= 0) {
        return res.status(400).json({
        mensagem: "Valor da mensalidade inválido."
        });
    }

    try{
        const resultado = await pool.query(
        `INSERT INTO academia.alunos
        (nome, telefone, valor_mensalidade, dia_vencimento)
        VALUES ($1, $2, $3, $4)
        RETURNING *`,
        [nome, telefone, valor_mensalidade, dia_vencimento]
    );

        return res.status(201).json({
            mensagem: "Aluno cadastrado com sucesso!",
            aluno: resultado.rows[0]
        });
        
    } catch(erro) {
        console.error('Erro ao cadastrar aluno:', erro);

        return res.status(500).json({
            mensagem: "Erro interno ao cadastrar aluno."
        });
    }

});

app.put('/alunos/:id', async (req, res) => {

    const id = Number(req.params.id);

    // 1. Validar ID
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            mensagem: "ID inválido."
        });
    }

    // 2. Extrair dados
    const {
        nome,
        telefone,
        valor_mensalidade,
        dia_vencimento
    } = req.body;

    // 3. Validar nome e telefone
    if (
        typeof nome !== 'string' || !nome.trim() ||
        typeof telefone !== 'string' || !telefone.trim()
    ) {
        return res.status(400).json({
            mensagem: "Nome e telefone são obrigatórios."
        });
    }

    // 4. Validar mensalidade
    if (
        typeof valor_mensalidade !== 'number' ||
        !Number.isFinite(valor_mensalidade) ||
        valor_mensalidade <= 0
    ) {
        return res.status(400).json({
            mensagem: "Valor da mensalidade inválido."
        });
    }

    // 5. Validar vencimento
    if (
        !Number.isInteger(dia_vencimento) ||
        dia_vencimento < 1 ||
        dia_vencimento > 31
    ) {
        return res.status(400).json({
            mensagem: "Dia de vencimento inválido."
        });
    }

    // 6. Operações com o banco
    try {
        const resultado = await pool.query(
            'SELECT id FROM academia.alunos WHERE id = $1',
            [id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensagem: "Aluno não encontrado."
            });
        }

        const atualizacao = await pool.query(
            `UPDATE academia.alunos
             SET nome = $1,
                 telefone = $2,
                 valor_mensalidade = $3,
                 dia_vencimento = $4
             WHERE id = $5
             RETURNING *`,
            [nome, telefone, valor_mensalidade, dia_vencimento, id]
        );

        return res.status(200).json({
            mensagem: "Aluno atualizado com sucesso!",
            aluno: atualizacao.rows[0]
        });

    } catch (erro) {
        console.error("Erro ao atualizar aluno:", erro);

        return res.status(500).json({
            mensagem: "Erro interno ao atualizar aluno."
        });
    }
});

app.delete('/alunos/:id', async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            mensagem: "ID inválido."
        });
    }

    try {
        const atualizacao = await pool.query(
            `UPDATE academia.alunos
             SET status = 'INATIVO'
             WHERE id = $1
             RETURNING *`,
            [id]
        );

        if (atualizacao.rowCount === 0) {
            return res.status(404).json({
                mensagem: "Aluno não encontrado."
            });
        }

        return res.status(200).json({
            mensagem: "Aluno marcado como inativo!",
            aluno: atualizacao.rows[0]
        });

    } catch (erro) {
        console.error("Erro ao inativar aluno:", erro);

        return res.status(500).json({
            mensagem: "Erro interno ao inativar aluno."
        });
    }
});

app.get("/mensalidades", async (req, res) => {
    try {
        const filtros: string[] = [];
        const valores: any[] = [];

        const { status, mes } = req.query;

        if (status) {
            filtros.push(`m.status = $${valores.length + 1}`);
            valores.push(status);
        }

        if (mes) {
            filtros.push(`m.mes_referencia = $${valores.length + 1}`);
            valores.push(`${mes}-01`);
        }

        const where = filtros.length > 0
            ? `WHERE ${filtros.join(" AND ")}`
            : "";

        const resultado = await pool.query(`
            SELECT
                m.id,
                m.aluno_id,
                a.nome AS aluno,
                m.mes_referencia,
                m.valor,
                m.data_vencimento,
                m.status,
                m.data_pagamento
            FROM academia.mensalidades m
            INNER JOIN academia.alunos a
                ON m.aluno_id = a.id
            ${where}
            ORDER BY m.data_vencimento ASC;
        `, valores);

        return res.json(resultado.rows);

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            erro: "Erro ao buscar mensalidades"
        });
    }
});

app.patch("/mensalidades/:id/pagar", async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                erro: "ID inválido"
            });
        }

        const resultado = await pool.query(`
            UPDATE academia.mensalidades
            SET
                status = 'PAGO',
                data_pagamento = CURRENT_DATE
            WHERE id = $1
            AND status = 'PENDENTE'
            RETURNING *;
        `, [id]);

        if (resultado.rowCount === 0) {
            const mensalidade = await pool.query(`
                SELECT id, status
                FROM academia.mensalidades
                WHERE id = $1;
            `, [id]);

            if (mensalidade.rowCount === 0) {
                return res.status(404).json({
                    erro: "Mensalidade não encontrada"
                });
            }

            return res.status(409).json({
                erro: "Esta mensalidade já foi paga"
            });
        }

        return res.json({
            mensagem: "Pagamento registrado com sucesso",
            mensalidade: resultado.rows[0]
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            erro: "Erro ao registrar pagamento"
        });
    }
});

iniciarMensalidadesJob();

app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});


