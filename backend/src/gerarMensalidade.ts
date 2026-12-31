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
        WITH mensalidades_por_mes AS (
            SELECT
                a.id,
                a.valor_mensalidade,
                a.data_inicio_afastamento,
                a.data_fim_afastamento,
                meses.mes_referencia::DATE AS mes_referencia,

                MAKE_DATE(
                    EXTRACT(YEAR FROM meses.mes_referencia)::INTEGER,
                    EXTRACT(MONTH FROM meses.mes_referencia)::INTEGER,
                    LEAST(
                        a.dia_vencimento,
                        EXTRACT(
                            DAY FROM (
                                DATE_TRUNC('month', meses.mes_referencia)
                                + INTERVAL '1 month - 1 day'
                            )
                        )::INTEGER
                    )
                ) AS data_vencimento

            FROM academia.alunos a

            CROSS JOIN LATERAL GENERATE_SERIES(
                DATE_TRUNC('month', a.data_cadastro)::DATE,
                DATE_TRUNC('month', $1::DATE)::DATE,
                INTERVAL '1 month'
            ) AS meses(mes_referencia)

            WHERE a.status IN ('ATIVO', 'AFASTADO')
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

        FROM mensalidades_por_mes

        WHERE
            data_inicio_afastamento IS NULL
            OR data_fim_afastamento IS NULL
            OR NOT (
                data_vencimento BETWEEN
                data_inicio_afastamento
                AND data_fim_afastamento
            )

        ON CONFLICT (aluno_id, mes_referencia) DO NOTHING;
    `, [dataReferencia]);

    return resultado.rowCount ?? 0;
}
