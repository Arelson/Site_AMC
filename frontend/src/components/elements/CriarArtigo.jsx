import React, { useState, useEffect, useRef } from "react";
import { Upload, FileText, X } from "lucide-react";
import './CriarPost.css';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_BANNER_BYTES = 8 * 1024 * 1024;

export default function CriarArtigo({ voltarParalista }) {
    const [titulo, setTitulo] = useState('');
    const [abstract, setAbstract] = useState('');
    const [palavrasChave, setPalavrasChave] = useState('');
    const [pdfFile, setPdfFile] = useState(null);
    const [bannerUrl, setBannerUrl] = useState('');
    const [bannerFile, setBannerFile] = useState(null);
    const [bannerPreview, setBannerPreview] = useState('');
    const [previewErro, setPreviewErro] = useState(false);
    const [loading, setLoading] = useState(false);

    const pdfInputRef = useRef(null);
    const bannerInputRef = useRef(null);

    useEffect(() => {
        return () => {
            if (bannerPreview) URL.revokeObjectURL(bannerPreview);
        };
    }, [bannerPreview]);

    const handleBannerUpload = (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
            alert('Envie uma imagem nos formatos JPG, PNG, WEBP ou GIF.');
            event.target.value = '';
            return;
        }

        if (file.size > MAX_BANNER_BYTES) {
            alert('A imagem do banner deve ter no máximo 8 MB.');
            event.target.value = '';
            return;
        }

        if (bannerPreview) URL.revokeObjectURL(bannerPreview);
        setBannerFile(file);
        setBannerPreview(URL.createObjectURL(file));
        setBannerUrl('');
        setPreviewErro(false);
    };

    const handleBannerUrlChange = (e) => {
        setBannerUrl(e.target.value);
        setPreviewErro(false);
        if (bannerFile) {
            if (bannerPreview) URL.revokeObjectURL(bannerPreview);
            setBannerFile(null);
            setBannerPreview('');
            if (bannerInputRef.current) bannerInputRef.current.value = '';
        }
    };

    const handleRemoverBanner = () => {
        if (bannerPreview) URL.revokeObjectURL(bannerPreview);
        setBannerFile(null);
        setBannerPreview('');
        setBannerUrl('');
        setPreviewErro(false);
        if (bannerInputRef.current) bannerInputRef.current.value = '';
    };

    const handlePdfUpload = (event) => {
        const file = event.target.files?.[0];

        if (file) {
            if (file.type !== 'application/pdf') {
                alert('Por favor, selecione apenas arquivos .pdf');
                event.target.value = '';
                return;
            }

            setPdfFile(file);
        }
    };

    const handleSalvar = async () => {
        if (!titulo.trim() || !abstract.trim() || !pdfFile) {
            alert('O título, o resumo (abstract) e o arquivo PDF são obrigatórios.');
            return;
        }

        setLoading(true);

        const formData = new FormData();
        formData.append('title', titulo.trim());
        formData.append('abstract', abstract.trim());
        formData.append('keywords', palavrasChave.trim());
        formData.append('pdf', pdfFile);

        if (bannerFile) {
            formData.append('banner', bannerFile);
        } else if (bannerUrl.trim()) {
            formData.append('bannerUrl', bannerUrl.trim());
        }

        try {
            const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
            const token = localStorage.getItem('token');

            const response = await fetch(`${apiURL}/api/article`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: formData
            });

            if (response.ok) {
                alert('Artigo publicado com sucesso!');
                if (voltarParalista) voltarParalista({ preventDefault: () => {} });
            } else {
                const errorData = await response.json();
                alert(`Erro: ${errorData.error}`);
            }
        } catch (e) {
            console.error('Erro ao salvar artigo:', e);
            alert('Erro de conexão ao salvar o artigo.');
        } finally {
            setLoading(false);
        }
    };

    const previewAtivo = bannerPreview || bannerUrl.trim();

    return (
        <div className="postagem-container">
            <main className="conteudo-principal">

                <header className="header-postagem">
                    <div>
                        <h1>Publicar Novo Artigo</h1>
                        <p style={{ color: '#64748b', fontSize: '0.9rem', marginTop: '4px' }}>
                            Faça o upload do PDF e, se desejar, adicione uma imagem de capa (banner).
                        </p>
                    </div>
                    <button type="button" className="btn-publicar" onClick={handleSalvar} disabled={loading}>
                        {loading ? 'Publicando...' : 'Publicar Artigo'}
                    </button>
                </header>

                <div className="card-editor">
                    <input
                        type="text"
                        className="input-titulo"
                        placeholder="Digite o título do artigo..."
                        value={titulo}
                        onChange={(e) => setTitulo(e.target.value)}
                    />

                    {/* BANNER / CAPA DO ARTIGO */}
                    <div className="opcoes-extras banner-area">
                        <input
                            type="text"
                            className="input-extra"
                            placeholder={bannerFile ? `Arquivo selecionado: ${bannerFile.name}` : 'URL da Imagem de Capa / Banner (Opcional)...'}
                            value={bannerUrl}
                            onChange={handleBannerUrlChange}
                            disabled={!!bannerFile}
                        />
                        <button
                            type="button"
                            className="btn-upload-banner"
                            onClick={() => bannerInputRef.current.click()}
                        >
                            <Upload size={18} /> {bannerFile ? 'Trocar Banner' : 'Upload Banner'}
                        </button>
                        <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            ref={bannerInputRef}
                            onChange={handleBannerUpload}
                            style={{ display: 'none' }}
                        />
                    </div>
                    <p className="artigo-banner-hint">
                        Opcional — aceita JPG, PNG, WEBP ou GIF (até 8 MB). Sem banner personalizado, será usada a capa automática quando disponível.
                    </p>

                    {previewAtivo && (
                        <div className="banner-preview-box">
                            {previewErro ? (
                                <div className="banner-preview-erro">
                                    Não foi possível carregar a pré-visualização desta imagem. Verifique a URL ou envie um arquivo.
                                </div>
                            ) : (
                                <img
                                    src={previewAtivo}
                                    alt="Pré-visualização do banner do artigo"
                                    className="banner-preview-img"
                                    onError={() => setPreviewErro(true)}
                                />
                            )}
                            <div className="banner-preview-bar">
                                <span>
                                    {bannerFile
                                        ? `Arquivo pronto para envio: ${bannerFile.name}`
                                        : 'Pré-visualização do banner (URL externa)'}
                                </span>
                                <button type="button" className="btn-remover-banner" onClick={handleRemoverBanner}>
                                    <X size={14} /> Remover banner
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="opcoes-extras">
                        <input
                            type="text"
                            className="input-extra"
                            placeholder="Palavras-chave (separadas por vírgula)..."
                            value={palavrasChave}
                            onChange={(e) => setPalavrasChave(e.target.value)}
                        />
                    </div>

                    <div className="opcoes-extras banner-area" style={{ justifyContent: 'flex-start', gap: '15px' }}>
                        <button
                            type="button"
                            className="btn-upload-banner"
                            onClick={() => pdfInputRef.current.click()}
                            style={{ backgroundColor: pdfFile ? '#10b981' : '#1a1a40', color: '#ffffff', borderColor: 'transparent' }}
                        >
                            <Upload size={18} /> {pdfFile ? 'Trocar PDF' : 'Anexar PDF (até 10 MB)'}
                        </button>

                        <input
                            type="file"
                            accept="application/pdf"
                            ref={pdfInputRef}
                            onChange={handlePdfUpload}
                            style={{ display: 'none' }}
                        />

                        <span style={{ color: '#64748b', fontSize: '0.9rem' }}>
                            {pdfFile ? (
                                <>
                                    <FileText size={16} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                                    {pdfFile.name}
                                </>
                            ) : 'Nenhum arquivo selecionado'}
                        </span>
                    </div>

                    <div className="tiptap-wrapper" style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '15px' }}>
                        <h3 style={{ fontSize: '1rem', marginBottom: '10px', color: '#1e293b' }}>Resumo (Abstract)</h3>
                        <textarea
                            style={{
                                width: '100%',
                                minHeight: '250px',
                                border: 'none',
                                outline: 'none',
                                resize: 'vertical',
                                fontSize: '1rem',
                                lineHeight: '1.6',
                                color: '#333'
                            }}
                            placeholder="Cole aqui o resumo do seu artigo para indexação nas buscas acadêmicas..."
                            value={abstract}
                            onChange={(e) => setAbstract(e.target.value)}
                        />
                    </div>
                </div>
            </main>
        </div>
    );
}
