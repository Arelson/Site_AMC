import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ScrollText,
  Target,
  Eye,
  Users,
  FileText,
  ExternalLink,
  Download,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Award,
  Gem
} from 'lucide-react';
import Header from '../components/layouts/Header.jsx';
import Footer from '../components/layouts/Footer.jsx';
import './AboutPage.css';
import brasaoAMC from '../assets/logo_amc2.png'

const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const DIRETORIAS_CONFIG = [
  {
    key: 'DIRETORIA_EXECUTIVA',
    titulo: 'Diretoria Executiva',
    destaque: 'ouro',
  },
  {
    key: 'DIRETORIA_TECNICA',
    titulo: 'Diretoria Técnica',
    destaque: 'azul',
  },
  {
    key: 'CONSELHO_FISCAL',
    titulo: 'Conselho Fiscal',
    destaque: 'azul',
  },
  {
    key: 'RELACOES_INSTITUCIONAIS',
    titulo: 'Diretoria de Relações Institucionais',
    destaque: 'azul',
  },
];

const resolverUrl = (caminho) => {
  if (!caminho || caminho === 'default.png') return null;
  if (caminho.startsWith('http')) return caminho;
  return `${apiURL}${caminho.startsWith('/') ? '' : '/'}${caminho}`;
};

export default function SobrePage() {
  const navigate = useNavigate();

  const [sobre, setSobre] = useState(null);
  const [diretorias, setDiretorias] = useState([]);
  const [documentos, setDocumentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [ataExpandida, setAtaExpandida] = useState(false);

  useEffect(() => {
    let ativo = true;

    const carregarSobre = async () => {
      try {
        const response = await fetch(`${apiURL}/api/about`);
        if (!ativo) return;

        if (response.ok) {
          const dados = await response.json();
          setSobre(dados.sobre || null);
          setDiretorias(Array.isArray(dados.diretorias) ? dados.diretorias : []);
          setDocumentos(Array.isArray(dados.documentos) ? dados.documentos : []);
        } else {
          setErro('Não foi possível carregar as informações institucionais.');
        }
      } catch (error) {
        if (ativo) {
          console.error('Erro ao buscar página Sobre:', error);
          setErro('Erro de conexão com o servidor.');
        }
      } finally {
        if (ativo) {
          setLoading(false);
        }
      }
    };

    carregarSobre();

    return () => {
      ativo = false;
    };
  }, []);

  const ataTexto = sobre?.ataOrigem || '';
  const ataEhLonga = ataTexto.length > 900;
  const temAlgumaDiretoria = diretorias.length > 0;

  return (
    <div className="sobre-page-wrapper">
      <Header botaoAmarelo={false} backgroundScroll={false} />

      {/* HERO INSTITUCIONAL */}
      <section className="sobre-hero">
        <div className="sobre-container-hero">
          <div className="sobre-hero-brasao">
            <img
              src={brasaoAMC}
              alt="Brasão da Academia Maranhense de Ciências"
            />
          </div>
          <div className='sobre-text-conatainer'>
            <h1 className="sobre-hero-titulo">Academia Maranhense de Ciências</h1>
            <p className="sobre-hero-subtitulo">
              Conheça a história de fundação, os princípios que norteiam a AMC, a composição
              das diretorias e os documentos oficiais que regem a instituição.
            </p>
            <p className="sobre-hero-subtitulo-lema">
              "NISI UTILE EST QUOD FACIMUS STULTA EST GLORIA"
            </p>
          </div>
        </div>
      </section>

      <main className="sobre-conteudo-principal">
        {loading ? (
          <div className="sobre-container">
            <div className="sobre-skeleton-bloco" />
            <div className="sobre-skeleton-duplo">
              <div className="sobre-skeleton-card" />
              <div className="sobre-skeleton-card" />
            </div>
          </div>
        ) : erro ? (
          <div className="sobre-container">
            <div className="sobre-erro-box">{erro}</div>
          </div>
        ) : (
          <>
            {/* 1. ATA DE ORIGEM DA ACADEMIA */}
            {ataTexto && (
              <section className="sobre-secao">
                <div className="sobre-container">
                  <div className="sobre-secao-header">
                    <h2 className="sobre-secao-titulo">Origem da Academia</h2>
                  </div>

                  <article className="sobre-ata-card">
                    <div
                      className={`sobre-ata-texto ${
                        ataEhLonga && !ataExpandida ? 'recolhido' : ''
                      }`}
                    >
                      {ataTexto}
                    </div>

                    {ataEhLonga && (
                      <div className="sobre-ata-acoes">
                        <button
                          type="button"
                          className="btn-expandir-ata"
                          onClick={() => setAtaExpandida((prev) => !prev)}
                        >
                          {ataExpandida ? (
                            <>
                              Recolher texto <ChevronUp size={17} />
                            </>
                          ) : (
                            <>
                              Ler ata completa <ChevronDown size={17} />
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </article>
                </div>
              </section>
            )}

            {/* 2. MISSÃO E VISÃO */}
            {(sobre?.missao || sobre?.visao) && (
              <section className="sobre-secao sobre-secao-alternada">
                <div className="sobre-container">
                  <div className="sobre-secao-header central">
                    <h2 className="sobre-secao-titulo">Missão, Visão e Valores</h2>
                  </div>

                  <div className="sobre-pilares-grid">
                    {sobre?.missao && (
                      <article className="sobre-pilar-card pilar-azul">
                        <div className="pilar-icone azul">
                          <Target size={26} />
                        </div>
                        <h3>Missão</h3>
                        <p>{sobre.missao}</p>
                      </article>
                    )}

                    {sobre?.visao && (
                      <article className="sobre-pilar-card pilar-ouro">
                        <div className="pilar-icone ouro">
                          <Eye size={26} />
                        </div>
                        <h3>Visão</h3>
                        <p>{sobre.visao}</p>
                      </article>
                    )}

                    {sobre?.valores && (
                      <article className="sobre-pilar-card pilar-verde">
                        <div className="pilar-icone verde">
                          <Gem size={26} />
                        </div>
                        <h3>Valores</h3>
                        <p>{sobre.valores}</p>
                      </article>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* 3. DIRETORIAS E CONSELHO FISCAL */}
            {temAlgumaDiretoria && (
              <section className="sobre-secao">
                <div className="sobre-container">
                  <div className="sobre-secao-header central">
                    <h2 className="sobre-secao-titulo">
                      Diretorias e Conselho Fiscal
                    </h2>
                    {sobre?.gestaoAtual && (
                      <p className="sobre-secao-subtitulo">{sobre.gestaoAtual}</p>
                    )}
                  </div>

                  <div className="sobre-diretorias-wrapper">
                    {DIRETORIAS_CONFIG.map((dir) => {
                      const integrantes = diretorias.filter(
                        (item) => item.diretoria === dir.key
                      );

                      // Oculta automaticamente blocos sem integrantes cadastrados
                      if (integrantes.length === 0) return null;

                      return (
                        <div key={dir.key} className="sobre-diretoria-grupo">
                          <div className={`sobre-diretoria-titulo-barra ${dir.destaque}`}>
                            <h3>{dir.titulo}</h3>
                          </div>

                          <div className="sobre-membros-flex">
                            {integrantes.map((item) => {
                              const membro = item.member;
                              if (!membro) return null;

                              const avatar = resolverUrl(
                                membro.avatarUrl || membro.user?.avatarUrl
                              );

                              return (
                                <article
                                  key={item.id}
                                  className={`sobre-membro-card ${dir.destaque}`}
                                  onClick={() => navigate(`/members/${membro.id}`)}
                                >
                                  <div className="sobre-membro-foto">
                                    {avatar ? (
                                      <img src={avatar} alt={`Foto de ${membro.name}`} />
                                    ) : (
                                      <span>
                                        {(membro.name || 'M').charAt(0).toUpperCase()}
                                      </span>
                                    )}
                                  </div>

                                  <span className="sobre-membro-cargo-diretoria">
                                    {item.cargo}
                                  </span>

                                  <h4 className="sobre-membro-nome">{membro.name}</h4>

                                  {membro.cadeiraOcupacao && (
                                    <span className="sobre-membro-cadeira">
                                      Cadeira n° {membro.cadeiraOcupacao}
                                    </span>
                                  )}

                                  <span className="sobre-membro-perfil-link">
                                    Ver perfil <ArrowRight size={14} />
                                  </span>
                                </article>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {/* 4. DOCUMENTOS OFICIAIS (ESTATUTO, REGIMENTO, ETC.) */}
            {documentos.length > 0 && (
              <section className="sobre-secao sobre-secao-alternada">
                <div className="sobre-container">
                  <div className="sobre-secao-header central">
                    <h2 className="sobre-secao-titulo">Documentos Institucionais</h2>
                    <p className="sobre-secao-subtitulo">
                      Consulte o Estatuto, o Regimento Interno e demais documentos oficiais
                      que regem a Academia Maranhense de Ciências.
                    </p>
                  </div>

                  <div className="sobre-docs-flex">
                    {documentos.map((vinculo) => {
                      const doc = vinculo.document;
                      if (!doc) return null;

                      const pdfUrl = resolverUrl(doc.fileUrl) || '#';
                      const tituloExibido = vinculo.tituloExibicao || doc.title;

                      return (
                        <article key={vinculo.id} className="sobre-doc-card">
                          <div className="sobre-doc-topo">
                            <div className="sobre-doc-icone">
                              <FileText size={26} />
                            </div>
                            <span className="sobre-doc-categoria">{doc.category}</span>
                          </div>

                          <h3 className="sobre-doc-titulo">{tituloExibido}</h3>

                          {doc.description && (
                            <p className="sobre-doc-descricao">{doc.description}</p>
                          )}

                          <div className="sobre-doc-acoes">
                            <a
                              href={pdfUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="sobre-doc-btn visualizar"
                            >
                              <ExternalLink size={15} /> Visualizar
                            </a>
                            <a
                              href={pdfUrl}
                              download={doc.fileName || `${tituloExibido}.pdf`}
                              className="sobre-doc-btn baixar"
                            >
                              <Download size={15} /> Baixar PDF
                            </a>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  <div className="sobre-docs-rodape">
                    <button
                      type="button"
                      className="btn-ver-acervo-completo"
                      onClick={() => navigate('/docs')}
                    >
                      Acessar todos os Documentos Públicos <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ScrollText,
  Target,
  Eye,
  Users,
  FileText,
  ExternalLink,
  Download,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Award
} from 'lucide-react';
import Header from '../components/layouts/Header.jsx';
import Footer from '../components/layouts/Footer.jsx';
import './AboutPage.css';
import brasaoAMC from '../assets/logo_amc2.png'

const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const DIRETORIAS_CONFIG = [
  {
    key: 'DIRETORIA_EXECUTIVA',
    titulo: 'Diretoria Executiva',
    destaque: 'ouro',
  },
  {
    key: 'DIRETORIA_TECNICA',
    titulo: 'Diretoria Técnica',
    destaque: 'azul',
  },
  {
    key: 'CONSELHO_FISCAL',
    titulo: 'Conselho Fiscal',
    destaque: 'azul',
  },
  {
    key: 'RELACOES_INSTITUCIONAIS',
    titulo: 'Diretoria de Relações Institucionais',
    destaque: 'azul',
  },
];

const resolverUrl = (caminho) => {
  if (!caminho || caminho === 'default.png') return null;
  if (caminho.startsWith('http')) return caminho;
  return `${apiURL}${caminho.startsWith('/') ? '' : '/'}${caminho}`;
};

export default function SobrePage() {
  const navigate = useNavigate();

  const [sobre, setSobre] = useState(null);
  const [diretorias, setDiretorias] = useState([]);
  const [documentos, setDocumentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [ataExpandida, setAtaExpandida] = useState(false);

  useEffect(() => {
    let ativo = true;

    const carregarSobre = async () => {
      try {
        const response = await fetch(`${apiURL}/api/about`);
        if (!ativo) return;

        if (response.ok) {
          const dados = await response.json();
          setSobre(dados.sobre || null);
          setDiretorias(Array.isArray(dados.diretorias) ? dados.diretorias : []);
          setDocumentos(Array.isArray(dados.documentos) ? dados.documentos : []);
        } else {
          setErro('Não foi possível carregar as informações institucionais.');
        }
      } catch (error) {
        if (ativo) {
          console.error('Erro ao buscar página Sobre:', error);
          setErro('Erro de conexão com o servidor.');
        }
      } finally {
        if (ativo) {
          setLoading(false);
        }
      }
    };

    carregarSobre();

    return () => {
      ativo = false;
    };
  }, []);

  const ataTexto = sobre?.ataOrigem || '';
  const ataEhLonga = ataTexto.length > 900;
  const temAlgumaDiretoria = diretorias.length > 0;

  return (
    <div className="sobre-page-wrapper">
      <Header botaoAmarelo={false} backgroundScroll={false} />

      {/* HERO INSTITUCIONAL */}
      <section className="sobre-hero">
        <div className="sobre-container-hero">
          <div className="sobre-hero-brasao">
            <img
              src={brasaoAMC}
              alt="Brasão da Academia Maranhense de Ciências"
            />
          </div>
          <div className='sobre-text-conatainer'>
            <h1 className="sobre-hero-titulo">Academia Maranhense de Ciências</h1>
            <p className="sobre-hero-subtitulo">
              Conheça a história de fundação, os princípios que norteiam a AMC, a composição
              das diretorias e os documentos oficiais que regem a instituição.
            </p>
            <p className="sobre-hero-subtitulo-lema">
              "NISI UTILE EST QUOD FACIMUS STULTA EST GLORIA"
            </p>
          </div>
        </div>
      </section>

      <main className="sobre-conteudo-principal">
        {loading ? (
          <div className="sobre-container">
            <div className="sobre-skeleton-bloco" />
            <div className="sobre-skeleton-duplo">
              <div className="sobre-skeleton-card" />
              <div className="sobre-skeleton-card" />
            </div>
          </div>
        ) : erro ? (
          <div className="sobre-container">
            <div className="sobre-erro-box">{erro}</div>
          </div>
        ) : (
          <>
            {/* 1. ATA DE ORIGEM DA ACADEMIA */}
            {ataTexto && (
              <section className="sobre-secao">
                <div className="sobre-container">
                  <div className="sobre-secao-header">
                    <h2 className="sobre-secao-titulo">Origem da Academia</h2>
                  </div>

                  <article className="sobre-ata-card">
                    <div
                      className={`sobre-ata-texto ${
                        ataEhLonga && !ataExpandida ? 'recolhido' : ''
                      }`}
                    >
                      {ataTexto}
                    </div>

                    {ataEhLonga && (
                      <div className="sobre-ata-acoes">
                        <button
                          type="button"
                          className="btn-expandir-ata"
                          onClick={() => setAtaExpandida((prev) => !prev)}
                        >
                          {ataExpandida ? (
                            <>
                              Recolher texto <ChevronUp size={17} />
                            </>
                          ) : (
                            <>
                              Ler ata completa <ChevronDown size={17} />
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </article>
                </div>
              </section>
            )}

            {/* 2. MISSÃO E VISÃO */}
            {(sobre?.missao || sobre?.visao) && (
              <section className="sobre-secao sobre-secao-alternada">
                <div className="sobre-container">
                  <div className="sobre-secao-header central">
                    <h2 className="sobre-secao-titulo">Missão e Visão</h2>
                  </div>

                  <div className="sobre-pilares-grid">
                    {sobre?.missao && (
                      <article className="sobre-pilar-card pilar-azul">
                        <div className="pilar-icone azul">
                          <Target size={26} />
                        </div>
                        <h3>Missão</h3>
                        <p>{sobre.missao}</p>
                      </article>
                    )}

                    {sobre?.visao && (
                      <article className="sobre-pilar-card pilar-ouro">
                        <div className="pilar-icone ouro">
                          <Eye size={26} />
                        </div>
                        <h3>Visão</h3>
                        <p>{sobre.visao}</p>
                      </article>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* 3. DIRETORIAS E CONSELHO FISCAL */}
            {temAlgumaDiretoria && (
              <section className="sobre-secao">
                <div className="sobre-container">
                  <div className="sobre-secao-header central">
                    <h2 className="sobre-secao-titulo">
                      Diretorias e Conselho Fiscal
                    </h2>
                    {sobre?.gestaoAtual && (
                      <p className="sobre-secao-subtitulo">{sobre.gestaoAtual}</p>
                    )}
                  </div>

                  <div className="sobre-diretorias-wrapper">
                    {DIRETORIAS_CONFIG.map((dir) => {
                      const integrantes = diretorias.filter(
                        (item) => item.diretoria === dir.key
                      );

                      // Oculta automaticamente blocos sem integrantes cadastrados
                      if (integrantes.length === 0) return null;

                      return (
                        <div key={dir.key} className="sobre-diretoria-grupo">
                          <div className={`sobre-diretoria-titulo-barra ${dir.destaque}`}>
                            <h3>{dir.titulo}</h3>
                          </div>

                          <div className="sobre-membros-flex">
                            {integrantes.map((item) => {
                              const membro = item.member;
                              if (!membro) return null;

                              const avatar = resolverUrl(
                                membro.avatarUrl || membro.user?.avatarUrl
                              );

                              return (
                                <article
                                  key={item.id}
                                  className={`sobre-membro-card ${dir.destaque}`}
                                  onClick={() => navigate(`/members/${membro.id}`)}
                                >
                                  <div className="sobre-membro-foto">
                                    {avatar ? (
                                      <img src={avatar} alt={`Foto de ${membro.name}`} />
                                    ) : (
                                      <span>
                                        {(membro.name || 'M').charAt(0).toUpperCase()}
                                      </span>
                                    )}
                                  </div>

                                  <span className="sobre-membro-cargo-diretoria">
                                    {item.cargo}
                                  </span>

                                  <h4 className="sobre-membro-nome">{membro.name}</h4>

                                  {membro.cadeiraOcupacao && (
                                    <span className="sobre-membro-cadeira">
                                      Cadeira n° {membro.cadeiraOcupacao}
                                    </span>
                                  )}

                                  <span className="sobre-membro-perfil-link">
                                    Ver perfil <ArrowRight size={14} />
                                  </span>
                                </article>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {/* 4. DOCUMENTOS OFICIAIS (ESTATUTO, REGIMENTO, ETC.) */}
            {documentos.length > 0 && (
              <section className="sobre-secao sobre-secao-alternada">
                <div className="sobre-container">
                  <div className="sobre-secao-header central">
                    <h2 className="sobre-secao-titulo">Documentos Institucionais</h2>
                    <p className="sobre-secao-subtitulo">
                      Consulte o Estatuto, o Regimento Interno e demais documentos oficiais
                      que regem a Academia Maranhense de Ciências.
                    </p>
                  </div>

                  <div className="sobre-docs-flex">
                    {documentos.map((vinculo) => {
                      const doc = vinculo.document;
                      if (!doc) return null;

                      const pdfUrl = resolverUrl(doc.fileUrl) || '#';
                      const tituloExibido = vinculo.tituloExibicao || doc.title;

                      return (
                        <article key={vinculo.id} className="sobre-doc-card">
                          <div className="sobre-doc-topo">
                            <div className="sobre-doc-icone">
                              <FileText size={26} />
                            </div>
                            <span className="sobre-doc-categoria">{doc.category}</span>
                          </div>

                          <h3 className="sobre-doc-titulo">{tituloExibido}</h3>

                          {doc.description && (
                            <p className="sobre-doc-descricao">{doc.description}</p>
                          )}

                          <div className="sobre-doc-acoes">
                            <a
                              href={pdfUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="sobre-doc-btn visualizar"
                            >
                              <ExternalLink size={15} /> Visualizar
                            </a>
                            <a
                              href={pdfUrl}
                              download={doc.fileName || `${tituloExibido}.pdf`}
                              className="sobre-doc-btn baixar"
                            >
                              <Download size={15} /> Baixar PDF
                            </a>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  <div className="sobre-docs-rodape">
                    <button
                      type="button"
                      className="btn-ver-acervo-completo"
                      onClick={() => navigate('/docs')}
                    >
                      Acessar todos os Documentos Públicos <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}