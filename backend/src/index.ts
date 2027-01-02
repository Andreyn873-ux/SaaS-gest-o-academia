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

app.get("/dashboard/resumo", async (req, res) => {
    try {
        const [resumoResultado, alunosResultado] = await Promise.all([
            pool.query(`
                SELECT
                    (SELECT COUNT(*) FROM academia.alunos
                     WHERE status = 'ATIVO') AS alunos_ativos,

                    (SELECT COUNT(*) FROM academia.alunos
                     WHERE status = 'AFASTADO') AS alunos_afastados,

                    (SELECT COUNT(*) FROM academia.alunos
                     WHERE status = 'INATIVO') AS alunos_inativos,

                    COALESCE((
                        SELECT SUM(valor)
                        FROM academia.mensalidades
                        WHERE status = 'PAGO'
                          AND data_pagamento >= DATE_TRUNC('month', CURRENT_DATE)::DATE
                          AND data_pagamento < (
                              DATE_TRUNC('month', CURRENT_DATE)
                              + INTERVAL '1 month'
                          )::DATE
                    ), 0) AS recebido_no_mes,

                    COALESCE((
                        SELECT SUM(valor)
                        FROM academia.mensalidades
                        WHERE status = 'PENDENTE'
                    ), 0) AS valor_em_aberto,

                    COUNT(*) FILTER (
                        WHERE status = 'PENDENTE'
                          AND data_vencimento < CURRENT_DATE
                    ) AS mensalidades_vencidas,

                    COUNT(*) FILTER (
                        WHERE status = 'PENDENTE'
                          AND data_vencimento >= CURRENT_DATE
                    ) AS mensalidades_a_vencer

                FROM academia.mensalidades;
            `),
            pool.query(`
                SELECT
                    a.id,
                    a.nome,
                    a.telefone,
                    a.status,
                    a.valor_mensalidade,

                    COUNT(m.id) FILTER (
                        WHERE m.status = 'PENDENTE'
                    ) AS parcelas_pendentes,

                    COUNT(m.id) FILTER (
                        WHERE m.status = 'PENDENTE'
                          AND m.data_vencimento < CURRENT_DATE
                    ) AS parcelas_vencidas,

                    COALESCE(SUM(m.valor) FILTER (
                        WHERE m.status = 'PENDENTE'
                    ), 0) AS valor_em_aberto,

                    COALESCE(SUM(m.valor) FILTER (
                        WHERE m.status = 'PENDENTE'
                          AND m.data_vencimento < CURRENT_DATE
                    ), 0) AS valor_vencido

                FROM academia.alunos a

                LEFT JOIN academia.mensalidades m
                    ON m.aluno_id = a.id

                GROUP BY
                    a.id,
                    a.nome,
                    a.telefone,
                    a.status,
                    a.valor_mensalidade

                ORDER BY a.nome ASC;
            `)
        ]);

        const dadosResumo = resumoResultado.rows[0];

        const resumo = {
            alunosAtivos: Number(dadosResumo.alunos_ativos),
            alunosAfastados: Number(dadosResumo.alunos_afastados),
            alunosInativos: Number(dadosResumo.alunos_inativos),
            recebidoNoMes: Number(dadosResumo.recebido_no_mes),
            valorEmAberto: Number(dadosResumo.valor_em_aberto),
            mensalidadesVencidas: Number(dadosResumo.mensalidades_vencidas),
            mensalidadesAVencer: Number(dadosResumo.mensalidades_a_vencer)
        };

        const alunos = alunosResultado.rows.map((aluno) => ({
            id: aluno.id,
            nome: aluno.nome,
            telefone: aluno.telefone,
            status: aluno.status,
            valorMensalidade: Number(aluno.valor_mensalidade),
            parcelasPendentes: Number(aluno.parcelas_pendentes),
            parcelasVencidas: Number(aluno.parcelas_vencidas),
            valorEmAberto: Number(aluno.valor_em_aberto),
            valorVencido: Number(aluno.valor_vencido)
        }));

        return res.status(200).json({
            resumo,
            alunos
        });} catch (erro) {
        console.error("Erro ao carregar dashboard:", erro);

        return res.status(500).json({
            mensagem: "Erro interno ao carregar dashboard."
        });
    }
});


iniciarMensalidadesJob();

app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});