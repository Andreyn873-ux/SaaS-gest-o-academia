
import { gerarMensalidades } from '../gerarMensalidade.js';
import { pool } from '../database.js';

async function main() {
    try {
        const quantidade = await gerarMensalidades();

        console.log(`Mensalidades geradas: ${quantidade ?? 0}`);
    } catch (erro) {
        console.error('Erro ao gerar mensalidades:', erro);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
}

main();
