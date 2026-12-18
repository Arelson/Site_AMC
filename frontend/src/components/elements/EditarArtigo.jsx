import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Upload, X } from "lucide-react";
import './CriarPost.css';

const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_BANNER_BYTES = 8 * 1024 * 1024;

const resolverBannerUrl = (banner) => {
    if (!banner) return '';
    if (banner.startsWith('http') || banner.startsWith('data:image')) return banner;
    return `${apiURL}${banner.startsWith('/') ? '' : '/'}${banner}`;
};

export default function EditarArtigo({ artigoId, voltarParaLista }) {
    const [title, setTitle] = useState('');
    const [abstract, setAbstract] = useState('');
    const [keywords, setKeywords] = useState('');
    const [pdfFile, setPdfFile] = useState(null);
    const [pdfAtual, setPdfAtual] = useState('');

    const [bannerAtual, setBannerAtual] = useState('');
    const [bannerUrl, setBannerUrl] = useState('');
    const [bannerFile, setBannerFile] = useState(null);
    const [bannerPreview, setBannerPreview] = useState('');
    const [removerBanner, setRemoverBanner] = useState(false);
    const [previewErro, setPreviewErro] = useState(false);

    const [loading, setLoading] = useState(true);
    const [salvando, setSalvando] = useState(false);

    const bannerInputRef = useRef(null);
    const navigate = useNavigate();

    const handleVoltar = () => {
        if (typeof voltarParaLista === 'function') {
            voltarParaLista({ preventDefault: () => {} });
        } else {
            navigate('/post');
        }
    };

    useEffect(() => {
        return () => {
            if (bannerPreview) URL.revokeObjectURL(bannerPreview);
        };
    }, [bannerPreview]);

    useEffect(() => {
        let ativo = true;

        const carregaArtigo = async () => {
            try {
                const response = await fetch(`${apiURL}/api/article/${artigoId}`, {
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('token')}`
                    }
                });

                if (!ativo) return;

                if (response.ok) {
                    const data = await response.json();

                    setTitle(data.title || '');
                    setAbstract(data.abstract || '');
                    setKeywords(data.keywords || '');
                    setPdfAtual(data.pdfUrl || '');

                    const capaCarregada = data.coverImage || '';
                    setBannerAtual(capaCarregada);
                    setBannerUrl(capaCarregada.startsWith('http') ? capaCarregada : '');
                    setRemoverBanner(false);
                    setPreviewErro(false);
                } else {
                    alert('Erro ao carregar os dados do artigo.');
                    if (typeof voltarParaLista === 'function') {
                        voltarParaLista({ preventDefault: () => {} });
                    } else {
                        navigate('/post');
                    }
                }
            } catch (error) {
                console.error("Erro ao carregar artigo:", error);
            } finally {
                if (ativo) setLoading(false);
            }
        };

        if (artigoId) carregaArtigo();

        return () => {
            ativo = false;
        };
    }, [artigoId, voltarParaLista, navigate]);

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
        setRemoverBanner(false);
        setPreviewErro(false);
    };

    const handleBannerUrlChange = (e) => {
        setBannerUrl(e.target.value);
        setRemoverBanner(false);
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
        setBannerAtual('');
        setRemoverBanner(true);
        setPreviewErro(false);
        if (bannerInputRef.current) bannerInputRef.current.value = '';
    };

    const handlePdfChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.type !== 'application/pdf') {
            alert('Por favor, selecione apenas arquivos .pdf');
            e.target.value = '';
            return;
        }
        setPdfFile(file);
    };

    const handleAtualizar = async (e) => {
        e.preventDefault();
        setSalvando(true);

        const formData = new FormData();
        formData.append('title', title.trim());
        formData.append('abstract', abstract.trim());
        formData.append('keywords', keywords.trim());

        if (pdfFile) {
            formData.append('pdf', pdfFile);
        }

        if (bannerFile) {
            formData.append('banner', bannerFile);
        } else if (removerBanner) {
            formData.append('removeBanner', 'true');
        } else if (bannerUrl.trim()) {
            formData.append('bannerUrl', bannerUrl.trim());
        }

        try {
            const response = await fetch(`${apiURL}/api/article/${artigoId}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: formData
            });

            if (response.ok) {
                alert('Artigo atualizado com sucesso.');
                handleVoltar();
            } else {
                const errorData = await response.json();
                alert(`Erro: ${errorData.error}`);
            }
        } catch (error) {
            console.error('Erro ao salvar:', error);
            alert('Erro de conexão ao salvar o artigo.');
        } finally {
            setSalvando(false);
        }
    };

    const previewAtivo = bannerPreview || bannerUrl.trim() || (!removerBanner ? resolverBannerUrl(bannerAtual) : '');

    if (loading) {
        return <div style={{ padding: '40px', textAlign: 'center' }}>Carregando dados do artigo...</div>;
    }

    return (
        <div className="postagem-container">
            <div className="header-postagem">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <button
                        type="button"
                        onClick={handleVoltar}
                        className="btn-upload-banner"
                        style={{ padding: '8px 12px' }}
                    >
                        <ArrowLeft size={16} /> Voltar
                    </button>
                    <h1>Editar Artigo Científico</h1>
                </div>
                <button
                    type="submit"
                    form="form-editar-artigo"
                    className="btn-publicar"
                    disabled={salvando}
                >
                    {salvando ? 'Salvando...' : 'Salvar Alterações'}
                </button>
            </div>

            <form id="form-editar-artigo" onSubmit={handleAtualizar} className="card-editor">
                <input
                    type="text"
                    className="input-titulo"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Título do artigo..."
                    required
                />

                {/* BANNER / CAPA DO ARTIGO */}
                <div className="opcoes-extras banner-area">
                    <input
                        type="text"
                        className="input-extra"
                        value={bannerUrl}
                        onChange={handleBannerUrlChange}
                        placeholder={
                            bannerFile
                                ? `Novo arquivo: ${bannerFile.name}`
                                : bannerAtual && !bannerAtual.startsWith('http')
                                    ? 'Banner atual salvo no servidor (cole uma URL ou envie outra imagem para trocar)'
                                    : 'URL da Imagem de Capa / Banner (Opcional)...'
                        }
                        disabled={!!bannerFile}
                    />
                    <button
                        type="button"
                        className="btn-upload-banner"
                        onClick={() => bannerInputRef.current.click()}
                    >
                        <Upload size={18} /> {bannerFile ? 'Trocar Banner' : previewAtivo ? 'Substituir Banner' : 'Upload Banner'}
                    </button>
                    <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        ref={bannerInputRef}
                        onChange={handleBannerUpload}
                        style={{ display: 'none' }}
                    />
                </div>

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
                                    ? `Novo arquivo selecionado: ${bannerFile.name}`
                                    : bannerUrl.trim() && bannerUrl.trim() !== bannerAtual
                                        ? 'Pré-visualização da nova URL'
                                        : 'Banner atual do artigo'}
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
                        value={keywords}
                        onChange={(e) => setKeywords(e.target.value)}
                        placeholder="Palavras-chave separadas por vírgula (ex: IA, React, Algoritmos)"
                    />
                </div>

                <div className="opcoes-extras" style={{ alignItems: 'center', backgroundColor: '#f9f9f9', padding: '15px', borderRadius: '8px', border: '1px solid #eaeaea' }}>
                    <div style={{ flex: 1 }}>
                        <span style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px', color: '#444' }}>
                            Arquivo PDF
                        </span>

                        {pdfAtual && (
                            <div style={{ fontSize: '13px', marginBottom: '8px' }}>
                                Documento Atual:{' '}
                                <a href={`${apiURL}${pdfAtual}`} target="_blank" rel="noreferrer" style={{ color: '#007bff', textDecoration: 'none' }}>
                                    Visualizar Arquivo
                                </a>
                            </div>
                        )}

                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                            <label className="btn-upload-banner">
                                <Upload size={16} /> Substituir PDF
                                <input
                                    type="file"
                                    accept="application/pdf"
                                    onChange={handlePdfChange}
                                    style={{ display: 'none' }}
                                />
                            </label>

                            {pdfFile && <span style={{ fontSize: '13px', color: '#16a34a', fontWeight: 600 }}>{pdfFile.name} será enviado</span>}
                            {!pdfFile && <span style={{ fontSize: '12px', color: '#64748b' }}>Deixe vazio para manter o PDF atual</span>}
                        </div>
                    </div>
                </div>

                <div className="tiptap-wrapper" style={{ marginTop: '8px' }}>
                    <div className="toolbar">
                        <span style={{ fontSize: '14px', fontWeight: 'bold', color: '#555', paddingLeft: '5px' }}>Resumo (Abstract)</span>
                    </div>

                    <div className="tiptap-editor-area" style={{ padding: '0' }}>
                        <textarea
                            value={abstract}
                            onChange={(e) => setAbstract(e.target.value)}
                            placeholder="Digite o resumo do artigo aqui..."
                            required
                            style={{
                                width: '100%',
                                minHeight: '300px',
                                padding: '20px',
                                border: 'none',
                                outline: 'none',
                                fontSize: '1.05rem',
                                lineHeight: '1.6',
                                color: '#333',
                                resize: 'vertical',
                                background: 'transparent',
                                boxSizing: 'border-box'
                            }}
                        />
                    </div>
                </div>
            </form>
        </div>
    );
}
