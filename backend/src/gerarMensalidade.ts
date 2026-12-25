import type { PoolClient } from 'pg';
import { pool } from './database.js';

export async function gerarMensalidades(
    dataReferencia: string = new Date().toLocaleDateString('sv-SE'),
    client?: PoolClient
) {
    const db = client ?? pool;

        await db.query(`
            UPDATE academia.alunos
            SET status = 'ATIVO'
            WHERE status = 'AFASTADO'
            AND data_fim_afastamento < $1::DATE;
         `, [dataReferencia]);

    const resultado = await db.query(`
        WITH alunos_com_vencimento AS (
            SELECT
                id,
                status,
                valor_mensalidade,
                data_inicio_afastamento,
                data_fim_afastamento,
                DATE_TRUNC('month', $1::DATE)::DATE AS mes_referencia,
                MAKE_DATE(
                    EXTRACT(YEAR FROM $1::DATE)::INTEGER,
                    EXTRACT(MONTH FROM $1::DATE)::INTEGER,
                    LEAST(
                        dia_vencimento,
                        EXTRACT(
                            DAY FROM (
                                DATE_TRUNC('month', $1::DATE)
                                + INTERVAL '1 month - 1 day'
                            )
                        )::INTEGER
                    )
                ) AS data_vencimento
            FROM academia.alunos
            WHERE status IN ('ATIVO', 'AFASTADO')
        )

        INSERT INTO academia.mensalidades (
            aluno_id,
            mes_referencia,
            valor,
            data_vencimento,
            status
        )
        SELECT
            id,
            mes_referencia,
            valor_mensalidade,
            data_vencimento,
            'PENDENTE'
        FROM alunos_com_vencimento
        WHERE
            data_inicio_afastamento IS NULL
            OR NOT (
                data_vencimento BETWEEN
                data_inicio_afastamento AND data_fim_afastamento
            )
        ON CONFLICT (aluno_id, mes_referencia) DO NOTHING;
    `, [dataReferencia]);

    return resultado.rowCount;
}