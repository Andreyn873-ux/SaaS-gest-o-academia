import { gerarMensalidades } from '../gerarMensalidade.js';
import { pool } from '../database.js';

async function main() {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        console.log('Iniciando teste de recuperação...');

        // 1. Simula a ausência da mensalidade de novembro do João.
        const exclusao = await client.query(`
            DELETE FROM academia.mensalidades
            WHERE aluno_id = 1
            AND mes_referencia = '2026-11-01';
        `);

        if (exclusao.rowCount !== 1) {
            throw new Error(
                'Não foi possível simular a mensalidade ausente.'
            );
        }

        console.log('Mensalidade de novembro removida temporariamente.');

        // 2. Executa a recuperação.
        const quantidade = await gerarMensalidades(
            '2026-12-31',
            client
        );

        console.log(`Mensalidades recuperadas: ${quantidade}`);

        // 3. Verifica se novembro foi recuperado.
        const verificacao = await client.query(`
            SELECT id, aluno_id, mes_referencia, status
            FROM academia.mensalidades
            WHERE aluno_id = 1
            AND mes_referencia = '2026-11-01';
        `);

        if (verificacao.rowCount !== 1) {
            throw new Error('A mensalidade não foi recuperada.');
        }

        console.log('Mensalidade recuperada:', verificacao.rows[0]);

        // 4. Executa novamente para testar duplicidade.
        const segundaExecucao = await gerarMensalidades(
            '2026-12-31',
            client
        );

        if (segundaExecucao !== 0) {
            throw new Error('A segunda execução gerou mensalidades inesperadas.');
        }

        console.log('Segunda execução: nenhuma duplicação.');

        // 5. Desfaz todas as alterações.
        await client.query('ROLLBACK');

        console.log('Teste concluído e alterações desfeitas!');

    } catch (erro) {
        await client.query('ROLLBACK');

        console.error('Falha no teste:', erro);
        process.exitCode = 1;

    } finally {
        client.release();
        await pool.end();
    }
}

main();
