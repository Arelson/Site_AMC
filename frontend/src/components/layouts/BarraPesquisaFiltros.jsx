import React from 'react';
import { Search, X } from 'lucide-react';
import './BarraPesquisaFiltros.css';

export default function BarraPesquisaFiltros({
  busca,
  onBuscaChange,
  onLimparBusca,
  onKeyDown,
  placeholder = 'Pesquisar...',
  ariaLabel = 'Pesquisar',
  categorias = [],
  categoriaAtiva,
  onCategoriaChange,
  flutuante = false,
  className = '',
}) {
  const handleLimpar = () => {
    if (onLimparBusca) {
      onLimparBusca();
    } else {
      onBuscaChange('');
    }
  };

  return (
    <section
      className={`amc-filtros-bloco ${flutuante ? 'amc-filtros-flutuante' : ''} ${className}`.trim()}
    >
      <div className="amc-busca-box">
        <Search size={19} className="amc-busca-icone" />
        <input
          type="text"
          placeholder={placeholder}
          value={busca}
          onChange={(e) => onBuscaChange(e.target.value)}
          onKeyDown={onKeyDown}
          aria-label={ariaLabel}
        />
        {busca && (
          <button
            type="button"
            className="amc-busca-limpar"
            onClick={handleLimpar}
            aria-label="Limpar busca"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {categorias.length > 0 && (
        <div className="amc-categorias-bar" role="tablist" aria-label="Filtrar por categoria">
          {categorias.map((cat) => {
            // Aceita tanto array de strings quanto objetos { label, value }
            const valor = typeof cat === 'string' ? cat : cat.value;
            const rotulo = typeof cat === 'string' ? cat : cat.label;

            return (
              <button
                key={valor}
                type="button"
                role="tab"
                aria-selected={categoriaAtiva === valor}
                className={`amc-cat-pill ${categoriaAtiva === valor ? 'ativa' : ''}`}
                onClick={() => onCategoriaChange(valor)}
              >
                {rotulo}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}