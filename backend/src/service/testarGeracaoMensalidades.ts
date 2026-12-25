import { gerarMensalidades } from '../gerarMensalidade.js';
import { pool } from '../database.js';

async function main() {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // Simula o afastamento da Maria
        await client.query(`
            UPDATE academia.alunos
            SET
                status = 'AFASTADO',
                data_inicio_afastamento = '2027-01-10',
                data_fim_afastamento = '2027-02-08'
            WHERE id = 2;
        `);

        const quantidade = await gerarMensalidades(
            '2027-01-01',
            client
        );

        console.log(`Mensalidades geradas: ${quantidade ?? 0}`);
	
	const resultado = await client.query(`
    		SELECT nome, status
    		FROM academia.alunos
    		WHERE id = 2;
	`);

	console.log('Status da Maria:', resultado.rows[0]);

        await client.query('ROLLBACK');

        console.log('Teste desfeito com sucesso!');
    } catch (erro) {
        await client.query('ROLLBACK');
        console.error('Erro ao gerar mensalidades:', erro);
        process.exitCode = 1;
    } finally {
        client.release();
        await pool.end();
    }
}

main();