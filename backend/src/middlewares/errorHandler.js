import multer from 'multer';

export const notFoundHandler = (req, res) =>
  res.status(404).json({ error: 'Rota não encontrada.' });

// Nunca devolve stack trace ou mensagens internas ao cliente
export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'O arquivo excede o tamanho máximo permitido.'
        : 'Arquivo inválido ou campo inesperado.';
    return res.status(400).json({ error: message });
  }

  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Requisição muito grande.' });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'JSON inválido.' });
  }

  // Erros de validação de upload lançados pelos filtros de arquivo
  if (err.status === 400 && err.expose) {
    return res.status(400).json({ error: err.message });
  }

  console.error('Erro não tratado:', err);
  return res.status(500).json({ error: 'Erro interno do servidor.' });
};
