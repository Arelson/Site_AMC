import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import './Paginacao.css';

const gerarPaginasVisiveis = (paginaAtual, totalPaginas) => {
  if (totalPaginas <= 7) {
    return Array.from({ length: totalPaginas }, (_, i) => i + 1);
  }

  if (paginaAtual <= 4) {
    return [1, 2, 3, 4, 5, '...', totalPaginas];
  }

  if (paginaAtual >= totalPaginas - 3) {
    return [
      1,
      '...',
      totalPaginas - 4,
      totalPaginas - 3,
      totalPaginas - 2,
      totalPaginas - 1,
      totalPaginas,
    ];
  }

  return [
    1,
    '...',
    paginaAtual - 1,
    paginaAtual,
    paginaAtual + 1,
    '...',
    totalPaginas,
  ];
};

export default function Paginacao({
  paginaAtual,
  totalPaginas,
  onMudarPagina,
  scrollToTop = false,
  className = '',
}) {
  if (!totalPaginas || totalPaginas <= 1) return null;

  const paginaSegura = Math.min(Math.max(1, paginaAtual), totalPaginas);
  const paginasVisiveis = gerarPaginasVisiveis(paginaSegura, totalPaginas);

  const irParaPagina = (novaPagina) => {
    if (novaPagina === paginaSegura || novaPagina < 1 || novaPagina > totalPaginas) {
      return;
    }

    onMudarPagina(novaPagina);

    if (scrollToTop) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <nav
      className={`amc-paginacao ${className}`.trim()}
      aria-label="Navegação de páginas"
    >
      <button
        type="button"
        className="amc-pag-btn amc-pag-nav"
        onClick={() => irParaPagina(paginaSegura - 1)}
        disabled={paginaSegura === 1}
        aria-label="Página anterior"
      >
        <ChevronLeft size={16} />
        <span className="amc-pag-texto-nav">Anterior</span>
      </button>

      <div className="amc-pag-numeros">
        {paginasVisiveis.map((item, index) =>
          item === '...' ? (
            <span
              key={`ellipsis-${index}`}
              className="amc-pag-reticencias"
              aria-hidden="true"
            >
              ...
            </span>
          ) : (
            <button
              key={item}
              type="button"
              className={`amc-pag-btn amc-pag-num ${
                paginaSegura === item ? 'ativa' : ''
              }`}
              onClick={() => irParaPagina(item)}
              aria-current={paginaSegura === item ? 'page' : undefined}
              aria-label={`Ir para página ${item}`}
            >
              {item}
            </button>
          )
        )}
      </div>

      <button
        type="button"
        className="amc-pag-btn amc-pag-nav"
        onClick={() => irParaPagina(paginaSegura + 1)}
        disabled={paginaSegura === totalPaginas}
        aria-label="Próxima página"
      >
        <span className="amc-pag-texto-nav">Próxima</span>
        <ChevronRight size={16} />
      </button>
    </nav>
  );
}