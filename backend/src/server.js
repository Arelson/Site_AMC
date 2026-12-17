import 'dotenv/config';
import app from './app.js';
import { assertJwtConfigured } from './utils/jwt.js';
import { encrypt } from './utils/crypto.js';
import { startLogCleanupJob } from './utils/logger.js';

// Falha na inicialização (fail-fast) se a configuração de segurança estiver incorreta
try {
  assertJwtConfigured();
  encrypt('teste'); // valida DATA_ENCRYPTION_KEY
} catch (error) {
  console.error(`Configuração inválida: ${error.message}`);
  process.exit(1);
}

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
  startLogCleanupJob();
});
