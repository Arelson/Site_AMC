import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { BookOpen, FileText, Calendar, ArrowRight } from 'lucide-react';
import Header from '../components/layouts/Header.jsx';
import Footer from '../components/layouts/Footer.jsx';
import Paginacao from '../components/layouts/Paginacao.jsx';
import './PerfilPage.css';

const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const ITENS_POR_PAGINA = 6;

const resolverMidiaUrl = (caminho) => {
    if (!caminho) return '';
    if (caminho.startsWith('http') || caminho.startsWith('data:image')) return caminho;
    return `${apiURL}${caminho.startsWith('/') ? '' : '/'}${caminho}`;
};

const formatarData = (dataString) => {
    if (!dataString) return '';
    const data = new Date(dataString);
    if (Number.isNaN(data.getTime())) return '';
    return data.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
    });
};

const limitarTexto = (texto, max = 125) => {
    if (!texto) return 'Acesse o artigo completo para conferir o resumo e o documento científico.';
    return texto.length > max ? `${texto.slice(0, max).trim()}...` : texto;
};

function CapaCard({ src, alt, tipo }) {
    const [erroImg, setErroImg] = useState(false);
    const ehArtigo = tipo === 'artigo';
    const urlFinal = resolverMidiaUrl(src);

    return (
        <div className="membro-card-midia">
            {urlFinal && !erroImg ? (
                <img
                    src={urlFinal}
                    alt={alt}
                    className="membro-blog-card-img"
                    loading="lazy"
                    onError={() => setErroImg(true)}
                />
            ) : (
                <div className={`membro-card-placeholder ${ehArtigo ? 'artigo' : 'post'}`}>
                    {ehArtigo ? <FileText size={30} /> : <BookOpen size={30} />}
                    <span>{ehArtigo ? 'Artigo Científico' : 'Postagem do Blog'}</span>
                </div>
            )}
            <span className={`membro-card-badge ${ehArtigo ? 'artigo' : 'post'}`}>
                {ehArtigo ? 'Artigo PDF' : 'Blog'}
            </span>
        </div>
    );
}

export default function MembroPage() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [membro, setMembro] = useState(null);
    const [loading, setLoading] = useState(true);
    const [carregandoPosts, setCarregandoPosts] = useState(false);
    const [carregandoArtigos, setCarregandoArtigos] = useState(false);
    const [erro, setErro] = useState('');

    const [paginacaoEstado, setPaginacaoEstado] = useState({
        memberId: id,
        postsPage: 1,
        articlesPage: 1,
    });

    const postsSectionRef = useRef(null);
    const artigosSectionRef = useRef(null);

    const paginaPosts = paginacaoEstado.memberId === id ? paginacaoEstado.postsPage : 1;
    const paginaArtigos = paginacaoEstado.memberId === id ? paginacaoEstado.articlesPage : 1;

    useEffect(() => {
        let ativo = true;

        const carregarPerfil = async () => {
            try {
                const params = new URLSearchParams({
                    postsPage: String(paginaPosts),
                    postsLimit: String(ITENS_POR_PAGINA),
                    articlesPage: String(paginaArtigos),
                    articlesLimit: String(ITENS_POR_PAGINA),
                });

                const response = await fetch(`${apiURL}/api/auth/members/${id}?${params.toString()}`);

                if (!ativo) return;

                if (response.ok) {
                    const dados = await response.json();
                    setMembro(dados);
                    setErro('');
                } else {
                    setErro('Membro não encontrado ou ocorreu um erro.');
                }
            } catch (error) {
                console.error('Erro ao buscar perfil:', error);
                if (ativo) setErro('Erro de conexão com o servidor.');
            } finally {
                if (ativo) {
                    setLoading(false);
                    setCarregandoPosts(false);
                    setCarregandoArtigos(false);
                }
            }
        };

        carregarPerfil();

        return () => {
            ativo = false;
        };
    }, [id, paginaPosts, paginaArtigos]);

    const handleMudarPaginaPosts = (novaPagina) => {
        setCarregandoPosts(true);
        setPaginacaoEstado({
            memberId: id,
            postsPage: novaPagina,
            articlesPage: paginaArtigos,
        });
        postsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const handleMudarPaginaArtigos = (novaPagina) => {
        setCarregandoArtigos(true);
        setPaginacaoEstado({
            memberId: id,
            postsPage: paginaPosts,
            articlesPage: novaPagina,
        });
        artigosSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    if (loading) {
        return (
            <div className="perfil-loading-container">
                <Header botaoAmarelo={false} backgroundScroll={false} />
                <div className="perfil-mensagem">Carregando perfil...</div>
                <Footer />
            </div>
        );
    }

    if (erro || !membro) {
        return (
            <div className="perfil-erro-container">
                <Header botaoAmarelo={false} backgroundScroll={false} />
                <div className="perfil-mensagem erro">
                    <h2>Oops!</h2>
                    <p>{erro}</p>
                    <button type="button" onClick={() => navigate('/members')} className="btn-voltar">
                        Voltar para Equipe
                    </button>
                </div>
                <Footer />
            </div>
        );
    }

    // Normaliza avatar e e-mail (funciona se estiverem em Member ou em User)
    const avatar = membro.user?.avatarUrl || membro.avatarUrl;
    const temAvatarValido = avatar && avatar !== 'default.png';
    const emailMembro = membro.email || membro.user?.email;

    const postsPaginacao = membro.postsPaginacao || {
        itens: membro.user?.posts || [],
        total: membro.user?.posts?.length || 0,
        paginaAtual: 1,
        totalPaginas: 1,
    };

    const artigosPaginacao = membro.artigosPaginacao || {
        itens: membro.user?.articles || [],
        total: membro.user?.articles?.length || 0,
        paginaAtual: 1,
        totalPaginas: 1,
    };

    return (
        <div className="perfil-page-wrapper">
            <Header botaoAmarelo={false} backgroundScroll={false} />

            <main className="perfil-conteudo-principal">
                <article className="perfil-container">
                    {/* Coluna Esquerda: Foto e Links */}
                    <aside className="perfil-sidebar">
                        <div className="perfil-foto-grande">
                            {temAvatarValido ? (
                                <img
                                    src={resolverMidiaUrl(avatar)}
                                    alt={`Foto de ${membro.name}`}
                                />
                            ) : (
                                <div className="perfil-foto-placeholder">
                                    {(membro.name || 'M').charAt(0).toUpperCase()}
                                </div>
                            )}
                        </div>

                        {membro.linkLattes && (
                            <a
                                href={membro.linkLattes}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn-lattes-grande"
                            >
                                Acessar Currículo Lattes
                            </a>
                        )}

                        {membro.linkORCID && (
                            <a
                                href={membro.linkORCID}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn-lattes-grande"
                            >
                                Acessar Currículo ORCID
                            </a>
                        )}
                    </aside>

                    {/* Coluna Direita: Informações e Bio */}
                    <section className="perfil-detalhes">
                        <button type="button" onClick={() => navigate('/members')} className="btn-voltar-simples">
                            ← Voltar para Equipe
                        </button>

                        <h1 className="perfil-nome">{membro.name}</h1>

                        <div className="perfil-badges">
                            {membro.cargo && <span className="badge-cargo">{membro.cargo}</span>}
                            {membro.cadeiraOcupacao && <span className="badge-cadeira">Cadeira n° {membro.cadeiraOcupacao}</span>}
                        </div>

                        {/* Bloco com Patrono e E-mail */}
                        {(membro.patrono || membro.patronoId || emailMembro) && (
                            <div className="perfil-meta-lista">
                                {(membro.patrono || membro.patronoId) && (
                                    <div className="perfil-meta-item">
                                        <span className="perfil-meta-label">Patrono:</span>
                                        {membro.patrono ? (
                                            <Link to={`/members/${membro.patrono.id}`} className="perfil-email-link">
                                                {membro.patrono.name}
                                            </Link>
                                        ) : (
                                            <span className="perfil-meta-valor">{membro.patronoId}</span>
                                        )}
                                    </div>
                                )}

                                {emailMembro && (
                                    <div className="perfil-meta-item">
                                        <span className="perfil-meta-label">E-mail:</span>
                                        <a href={`mailto:${emailMembro}`} className="perfil-email-link">
                                            {emailMembro}
                                        </a>
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="perfil-bio-container">
                            <h2>Biografia</h2>
                            {membro.bio ? (
                                <p className="perfil-bio-texto">{membro.bio}</p>
                            ) : (
                                <p className="perfil-bio-vazia">Este membro ainda não adicionou uma biografia.</p>
                            )}
                        </div>
                    </section>
                </article>

                {/* SEÇÃO DE POSTAGENS DO BLOG COM PAGINAÇÃO */}
                {postsPaginacao.total > 0 && (
                    <section className="membro-blog-section" ref={postsSectionRef}>
                        <div className="membro-secao-header">
                            <div className="membro-secao-titulo-grupo">
                                <h2 className="membro-blog-section-titulo">
                                    <BookOpen size={22} />
                                    Postagens do Blog
                                </h2>
                                <span className="membro-secao-contador">
                                    {postsPaginacao.total} {postsPaginacao.total === 1 ? 'publicação' : 'publicações'}
                                </span>
                            </div>
                            {postsPaginacao.totalPaginas > 1 && (
                                <span className="membro-secao-pagina">
                                    Página {postsPaginacao.paginaAtual} de {postsPaginacao.totalPaginas}
                                </span>
                            )}
                        </div>

                        <div className={`membro-blog-grid ${carregandoPosts ? 'carregando' : ''}`}>
                            {postsPaginacao.itens.map((post) => (
                                <article key={post.id} className="membro-blog-card">
                                    <CapaCard src={post.banner} alt={`Capa de ${post.title}`} tipo="post" />
                                    <div className="membro-blog-card-conteudo">
                                        <span className="membro-blog-card-data">
                                            <Calendar size={13} />
                                            {formatarData(post.createdAt)}
                                        </span>
                                        <h3 className="membro-blog-card-titulo">{post.title}</h3>

                                        <button
                                            type="button"
                                            onClick={() => navigate(`/post/${post.id}`)}
                                            className="membro-blog-card-btn"
                                        >
                                            Ler publicação <ArrowRight size={15} />
                                        </button>
                                    </div>
                                </article>
                            ))}
                        </div>

                        <Paginacao
                            paginaAtual={postsPaginacao.paginaAtual}
                            totalPaginas={postsPaginacao.totalPaginas}
                            onMudarPagina={handleMudarPaginaPosts}
                        />
                    </section>
                )}

                {/* SEÇÃO DE ARTIGOS CIENTÍFICOS COM PAGINAÇÃO */}
                {artigosPaginacao.total > 0 && (
                    <section className="membro-blog-section" ref={artigosSectionRef}>
                        <div className="membro-secao-header">
                            <div className="membro-secao-titulo-grupo">
                                <h2 className="membro-blog-section-titulo">
                                    <FileText size={22} />
                                    Artigos Científicos
                                </h2>
                                <span className="membro-secao-contador">
                                    {artigosPaginacao.total} {artigosPaginacao.total === 1 ? 'artigo' : 'artigos'}
                                </span>
                            </div>
                            {artigosPaginacao.totalPaginas > 1 && (
                                <span className="membro-secao-pagina">
                                    Página {artigosPaginacao.paginaAtual} de {artigosPaginacao.totalPaginas}
                                </span>
                            )}
                        </div>

                        <div className={`membro-blog-grid ${carregandoArtigos ? 'carregando' : ''}`}>
                            {artigosPaginacao.itens.map((artigo) => (
                                <article key={artigo.id} className="membro-blog-card">
                                    <CapaCard src={artigo.coverImage} alt={`Capa do artigo ${artigo.title}`} tipo="artigo" />
                                    <div className="membro-blog-card-conteudo">
                                        <span className="membro-blog-card-data">
                                            <Calendar size={13} />
                                            {formatarData(artigo.createdAt)}
                                        </span>
                                        <h3 className="membro-blog-card-titulo">{artigo.title}</h3>
                                        <p className="membro-artigo-resumo">{limitarTexto(artigo.abstract)}</p>

                                        <button
                                            type="button"
                                            onClick={() => navigate(`/artigo/${artigo.id}`)}
                                            className="membro-blog-card-btn"
                                        >
                                            Ler artigo <ArrowRight size={15} />
                                        </button>
                                    </div>
                                </article>
                            ))}
                        </div>

                        <Paginacao
                            paginaAtual={artigosPaginacao.paginaAtual}
                            totalPaginas={artigosPaginacao.totalPaginas}
                            onMudarPagina={handleMudarPaginaArtigos}
                        />
                    </section>
                )}
            </main>
            <Footer />
        </div>
    );
}