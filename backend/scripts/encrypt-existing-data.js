// Criptografa os dados pessoais das inscrições de eventos que ainda estão em texto puro.
// Seguro para rodar mais de uma vez (valores já criptografados são ignorados).
//
//   cd backend
//   npm run encrypt:data
import 'dotenv/config';
import prisma from '../src/database/prisma.js';
import { encrypt, isEncrypted } from '../src/utils/crypto.js';

const CAMPOS = ['cpf', 'email', 'matricula', 'telefone'];

const main = async () => {
  encrypt('teste'); // falha cedo se DATA_ENCRYPTION_KEY estiver ausente/inválida

  const inscricoes = await prisma.eventRegistration.findMany();
  let atualizadas = 0;

  for (const inscricao of inscricoes) {
    const data = {};
    for (const campo of CAMPOS) {
      const valor = inscricao[campo];
      if (valor && !isEncrypted(valor)) {
        data[campo] = encrypt(campo === 'cpf' ? String(valor).replace(/\D/g, '') : valor);
      }
    }
    if (Object.keys(data).length > 0) {
      await prisma.eventRegistration.update({ where: { id: inscricao.id }, data });
      atualizadas++;
    }
  }

  console.log(`Concluído: ${atualizadas} de ${inscricoes.length} inscrições criptografadas.`);
};

main()
  .catch((error) => {
    console.error('Falha na migração:', error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
