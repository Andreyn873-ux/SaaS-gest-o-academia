
import cron from 'node-cron';
import { gerarMensalidades } from '../gerarMensalidade.js';

let execucaoEmAndamento = false;

async function executarGeracao() {
    if (execucaoEmAndamento) {
        console.log('Já existe uma geração em andamento.');
        return;
    }

    execucaoEmAndamento = true;

    const maxTentativas = 3;

    try {
        for (let tentativa = 1; tentativa <= maxTentativas; tentativa++) {
            try {
                console.log(
                    `Verificando mensalidades. Tentativa ${tentativa}/${maxTentativas}...`
                );

                const quantidade = await gerarMensalidades();

                console.log(`Mensalidades criadas: ${quantidade}`);
                return;

            } catch (erro) {
                console.error(
                    `Falha na tentativa ${tentativa}/${maxTentativas}:`,
                    erro
                );

                if (tentativa < maxTentativas) {
                    console.log('Nova tentativa em 30 segundos...');

                    await new Promise(resolve =>
                        setTimeout(resolve, 30_000)
                    );
                }
            }
        }

        console.error(
            'Não foi possível gerar as mensalidades após todas as tentativas. Uma nova verificação será realizada automaticamente.'
        );

    } finally {
        execucaoEmAndamento = false;
    }
}

export function iniciarMensalidadesJob() {
    void executarGeracao();

    cron.schedule('0 0 * * *', () => {
        void executarGeracao();
    }, {
        timezone: 'America/Sao_Paulo'
    });

    console.log('Verificação diária de mensalidades configurada.');
}
