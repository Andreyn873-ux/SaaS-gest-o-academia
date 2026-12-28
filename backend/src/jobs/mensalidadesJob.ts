import cron from 'node-cron';
import { gerarMensalidades } from '../gerarMensalidade.js';

export function iniciarMensalidadesJob() {
    cron.schedule('0 0 1 * *', async () => {
        try {
            console.log('Iniciando geração de mensalidades...');

            const quantidade = await gerarMensalidades();

            console.log(`Mensalidades criadas: ${quantidade ?? 0}`);
        } catch (erro) {
            console.error('Erro ao gerar mensalidades:', erro);
        }
    }, {
        timezone: 'America/Sao_Paulo'
    });

    console.log('Agendamento de mensalidades configurado.');
}