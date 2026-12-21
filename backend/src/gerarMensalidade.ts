import { pool } from './database.js';

export async function gerarMensalidades() {
    const resultado = await pool.query(`
        INSERT INTO academia.mensalidades (
            aluno_id,
            mes_referencia,
            valor,
            data_vencimento,
            status
        )
        SELECT
            id,
            DATE_TRUNC('month', CURRENT_DATE)::DATE,
            valor_mensalidade,
            MAKE_DATE(
                EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER,
                EXTRACT(MONTH FROM CURRENT_DATE)::INTEGER,
                LEAST(
                    dia_vencimento,
                    EXTRACT(
                        DAY FROM (
                            DATE_TRUNC('month', CURRENT_DATE)
                            + INTERVAL '1 month - 1 day'
                        )
                    )::INTEGER
                )
            ),
            'PENDENTE'
        FROM academia.alunos
        WHERE status = 'ATIVO'
        ON CONFLICT (aluno_id, mes_referencia) DO NOTHING;
    `);

    return resultado.rowCount;
}