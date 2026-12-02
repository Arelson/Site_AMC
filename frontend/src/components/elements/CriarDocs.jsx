import './CriarPost.css';
import './CriarDocs.css';
import React, { useState, useRef } from 'react';
import { Upload, FileText, X, ArrowLeft } from 'lucide-react';

const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

const CATEGORIAS_DOCUMENTOS = [
    'Estatuto',
    'Regimento Interno',
    'Edital',
    'Ata',
    'Resolução',
    'Portaria',
    'Relatório',
    'Outros',
];

const formatarTamanhoAqv = (bytes) => {
    if (!bytes) return '';
    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} KB`
    }
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
};

export default function CriarDocs({ voltarParaLista }) {
    const [title, setTitle] = useState('');
    const [category, setCategory] = useState('Edital');
    const [description, setDescription] = useState('');
    const [pdfFile, setPdfFile] = useState(null);
    const [enviando, setEnviando] = useState(false);

    const pdfInputRef = useRef(null);

    const handlePdfUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (file.type !== 'application/pdf') {
            alert('Apenas arquivos no formato PDF são permitidos')
        }

        const limiteBytes = 15 * 1024 * 1024;

        if (file.size > limiteBytes) {
            alert('O arquivo excede o limite máximo de 15 MB');
            e.target.value = '';
            return;
        }

        setPdfFile(file);
    };

    const handleRemovePDF = () => {
        setPdfFile(null);
        if (pdfInputRef.current) {
            pdfInputRef.current.value = '';
        }
    };

    const handlePublicar = async () => {
        if (!title.trim()) {
            alert('O titulo é obrigatorio');
            return;
        }

        if (!category.trim()) {
            alert('A categoria é obrigatoria');
            return;
        }

        if (!pdfFile) {
            alert('O Documento é obrigatorio');
            return;
        }

        const formData = new FormData();
        formData.append('titulo', title.trim());
        formData.append('categoria', category);
        
        if (description.trim()) {
            formData.append('desc', description.trim());
        }

        formData.append('arquivo', pdfFile);

        setEnviando(true);

        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${apiURL}/api/docs`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                body: formData,
            })

            if (response.ok) {
                alert('Documento publicado com sucesso!');
                if (voltarParaLista) {
                    voltarParaLista({preventDefault: () => {}})
                }
            } else {
                const errorData = await response.json().catch(() =>({}));
                alert(`Erro: ${errorData.error || 'Não foi possivel publicar o documento'}`)
            }
        } catch (e) {
            console.error('Erro ao publicar o documento: ', e);
            alert('Erro na coneção com servidor')
        } finally {
            setEnviando(false)
        }
    }

    return (
    <div className="postagem-container">
      <main className="conteudo-principal">
        <header className="header-postagem">
          <div className="doc-header-esquerda">
            {voltarParaLista && (
              <button
                type="button"
                className="btn-voltar-doc"
                onClick={(e) => voltarParaLista(e)}
                title="Voltar para a lista"
              >
                <ArrowLeft size={18} /> Voltar
              </button>
            )}
            <h1>Novo Documento Público</h1>
          </div>

          <button
            type="button"
            className="btn-publicar"
            onClick={handlePublicar}
            disabled={enviando}
          >
            {enviando ? 'Publicando...' : 'Publicar Documento'}
          </button>
        </header>

        <div className="card-editor">
          {/* TÍTULO DO DOCUMENTO */}
          <input
            type="text"
            className="input-titulo"
            placeholder="Digite o título do documento (ex: Edital nº 01/2026)..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          {/* CATEGORIA */}
          <div className="opcoes-extras doc-campo-grupo">
            <label htmlFor="doc-categoria" className="doc-label">
              Categoria do Documento
            </label>
            <select
              id="doc-categoria"
              className="input-extra doc-select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIAS_DOCUMENTOS.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* UPLOAD DO PDF */}
          <div className="opcoes-extras banner-area doc-pdf-area">
            <div className="doc-pdf-info">
              <FileText size={20} className={pdfFile ? 'doc-pdf-icone ativo' : 'doc-pdf-icone'} />
              {pdfFile ? (
                <div className="doc-pdf-detalhes">
                  <span className="doc-pdf-nome">{pdfFile.name}</span>
                  <span className="doc-pdf-tamanho">{formatarTamanhoAqv(pdfFile.size)}</span>
                </div>
              ) : (
                <span className="doc-pdf-placeholder">
                  Nenhum arquivo PDF anexado (máx. 15 MB)
                </span>
              )}
            </div>

            <div className="doc-pdf-acoes">
            {pdfFile && (
                <button
                    type="button"
                    className="btn-remover-pdf"
                    onClick={handleRemovePDF}
                    title="Remover arquivo selecionado"
                >
                        <X size={16} />
                </button>
            )}

            <button
                type="button"
                className="btn-upload-banner btn-upload-pdf"
                onClick={() => pdfInputRef.current.click()}
            >
                <Upload size={18} /> {pdfFile ? 'Trocar PDF' : 'Anexar PDF'}
            </button>
            </div>

            <input
                type="file"
                accept="application/pdf"
                ref={pdfInputRef}
                onChange={handlePdfUpload}
                style={{ display: 'none' }}
            />
        </div>

          {/* DESCRIÇÃO / EMENTA OPCIONAL */}
            <div className="doc-descricao-wrapper">
                <label htmlFor="doc-descricao" className="doc-label">
                    Descrição / Ementa (Opcional)
                </label>
            <textarea
                id="doc-descricao"
                className="doc-textarea"
                rows={6}
                placeholder="Descreva brevemente o assunto ou objetivo deste documento público..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
            />
            </div>
        </div>
    </main>
    </div>
  );
}
