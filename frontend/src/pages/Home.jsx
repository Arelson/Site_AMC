import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  ArrowRight,
  Newspaper,
  BookOpen,
  CalendarDays,
  Award,
  Handshake
} from 'lucide-react';
import Header from '../components/layouts/Header.jsx';
import Footer from '../components/layouts/Footer.jsx';
import './Home.css';
import logo_FAPEMA from '../assets/logo-FAPEMA-AZUL-1.png';
import logo_maXX from '../assets/MAxx.png';
import logo_SEMED from '../assets/Logo_SEMED_AXIXA.png';
import logo_UFMA from '../assets/logo_ufma.png';
import logo_ifma from '../assets/logo_ifma.png';
import logo_creama from '../assets/LOGO-CREA-MA.png';
import logo_UEMA from '../assets/logo-uema-site.png';
import logo_AUDEN from '../assets/AUDEN.png';
import logo_FACAM from '../assets/logo_FACAM.png'

const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// --- DADOS DAS PARCERIAS (Substitua/adicione os logos reais em src/assets) ---
const AMIGOS_DA_CIENCIA = [
  {
    id: 1,
    nome: 'Fundação de Amparo à Pesquisa e ao Desenvolvimento Científico e Tecnológico do Maranhão',
    sigla: 'FAPEMA',
    logo: logo_FAPEMA, // Ex: import logoParceiro1 from '../assets/parceiros/logo1.png'
    url: 'https://www.fapema.br/'
  },
  {
    id: 2,
    nome: 'MaXX telecomunicações',
    sigla: 'MAXX',
    logo: logo_maXX,
    url: 'https://www.sejamaxx.com.br/'
  },
  {
    id: 3,
    nome: 'Faculdade do Maranhão',
    sigla:'FACAM',
    logo: logo_FACAM,
    url: 'http://www.facam-ma.com.br/'
  }
];

const ACORDOS_COOPERACAO = [
  {
    id: 1,
    nome: 'Secretaria Municipal de Educação de Axixá',
    sigla: 'SEMED',
    logo: logo_SEMED,
    url: 'https://axixa.ma.gov.br/semed'
  },
  {
    id: 2,
    nome: 'Universidade Federal do Maranhão',
    sigla: 'UFMA',
    logo: logo_UFMA,
    url: 'https://portalpadrao.ufma.br/'
  },
  {
    id: 3,
    nome: 'Instituto Federal do Maranhão',
    sigla: 'IFMA',
    logo: logo_ifma,
    url: 'https://portal.ifma.edu.br'
  },
  {
    id: 4,
    nome: 'Conselho Regional de Egenharia e Agronomia do Maranhão',
    sigla: 'CREA-MA',
    logo: logo_creama,
    url: 'https://www.creama.org.br/'
  },
  {
    id: 5,
    nome: 'Universidade Estadual do Maranhão',
    sigla: 'UEMA',
    logo: logo_UEMA,
    url: 'https://www.uema.br/'
  },
  {
    id: 6,
    nome: 'Faculdade Auden Educacional',
    sigla: 'FAED',
    logo: logo_AUDEN,
    url: 'https://auden.edu.br/',
  }
];

// --- FUNÇÕES AUXILIARES ---
const resolverBanner = (banner) => {
  if (!banner) return null;
  if (banner.startsWith('http') || banner.startsWith('data:image')) return banner;
  return `${apiURL}${banner.startsWith('/') ? '' : '/'}${banner}`;
};

const extrairLista = (json) => {
  if (Array.isArray(json)) return json;
  return json?.data || json?.posts || json?.news || json?.noticias || json?.events || json?.eventos || [];
};

const formatarData = (dataStr) => {
  if (!dataStr) return '';
  const data = new Date(dataStr);
  if (Number.isNaN(data.getTime())) return '';
  return data.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

// --- COMPONENTE REUTILIZÁVEL DE CARROSSEL ANIMADO ---
function CarrosselSecao({
  titulo,
  subtitulo,
  tag,
  icone,
  itens,
  loading,
  rotaLista,
  rotaDetalhe,
  intervaloMs = 5000,
  fundoAlternado = false
}) {
  const navigate = useNavigate();
  const [indiceAtual, setIndiceAtual] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [visiveis, setVisiveis] = useState(3);

  // Ajusta a quantidade de cards visíveis conforme a largura da tela
  useEffect(() => {
    const atualizarVisiveis = () => {
      if (window.innerWidth < 680) setVisiveis(1);
      else if (window.innerWidth < 1024) setVisiveis(2);
      else setVisiveis(3);
    };

    atualizarVisiveis();
    window.addEventListener('resize', atualizarVisiveis);
    return () => window.removeEventListener('resize', atualizarVisiveis);
  }, []);

  const maxIndice = Math.max(0, itens.length - visiveis);
  const indiceSeguro = Math.min(indiceAtual, maxIndice);
  // Garante que o índice não passe do limite ao redimensionar a tela
  
    // if (indiceAtual > maxIndice) {
    //     setIndiceAtual(maxIndice);
    // }

  const avancar = useCallback(() => {
    if (maxIndice === 0) return;
    setIndiceAtual((prev) => (prev >= maxIndice ? 0 : prev + 1));
  }, [maxIndice]);

  const voltar = () => {
    if (maxIndice === 0) return;
    setIndiceAtual((prev) => (prev <= 0 ? maxIndice : prev - 1));
  };

  // Auto-play suave (pausa automaticamente quando o mouse está sobre o carrossel)
  useEffect(() => {
    if (pausado || maxIndice === 0) return;
    const timer = setInterval(avancar, intervaloMs);
    return () => clearInterval(timer);
  }, [pausado, maxIndice, avancar, intervaloMs]);

  return (
    <section className={`home-secao ${fundoAlternado ? 'home-secao-alternada' : ''}`}>
      <div className="home-container">
        {/* Cabeçalho da Seção */}
        <div className="secao-header">
          <div className="secao-titulo-grupo">
            <h2 className="secao-titulo">{titulo}</h2>
            <p className="secao-subtitulo">{subtitulo}</p>
          </div>

          <div className="secao-acoes">
            {maxIndice > 0 && (
              <div className="carrossel-setas">
                <button
                  type="button"
                  className="btn-seta"
                  onClick={voltar}
                  aria-label={`Anterior em ${titulo}`}
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  type="button"
                  className="btn-seta"
                  onClick={avancar}
                  aria-label={`Próximo em ${titulo}`}
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            )}

            <button
              type="button"
              className="btn-ver-todos"
              onClick={() => navigate(rotaLista)}
            >
              Ver todos <ArrowRight size={16} />
            </button>
          </div>
        </div>

        {/* Conteúdo do Carrossel */}
        {loading ? (
          <div className="carrossel-skeleton-grid">
            {[1, 2, 3].map((n) => (
              <div key={n} className="card-skeleton">
                <div className="skeleton-banner" />
                <div className="skeleton-texto" />
                <div className="skeleton-texto curto" />
              </div>
            ))}
          </div>
        ) : itens.length === 0 ? (
          <div className="secao-vazia">
            Nenhum conteúdo publicado nesta seção no momento.
          </div>
        ) : (
          <div
            className="carrossel-viewport"
            onMouseEnter={() => setPausado(true)}
            onMouseLeave={() => setPausado(false)}
          >
            <div
              className="carrossel-trilho"
              style={{
                '--visiveis': visiveis,
                transform: `translateX(calc(-${indiceSeguro} * (100% / ${visiveis})))`
              }}
            >
              {itens.map((item) => {
                const tituloItem = item.title || item.titulo || 'Sem título';
                const bannerUrl = resolverBanner(item.banner || item.image || item.imagem);
                const dataItem = formatarData(item.date || item.eventDate || item.data || item.createdAt);

                return (
                  <div key={item.id} className="carrossel-slide">
                    <article
                      className="destaque-card"
                      onClick={() => navigate(`${rotaDetalhe}/${item.id}`)}
                    >
                      <div className="destaque-banner-box">
                        {bannerUrl ? (
                          <img
                            src={bannerUrl}
                            alt={tituloItem}
                            className="destaque-banner-img"
                            loading="lazy"
                          />
                        ) : (
                          <div className="destaque-banner-placeholder">
                            {icone}
                            <span>AMC</span>
                          </div>
                        )}
                        <span className="destaque-badge">{tag}</span>
                      </div>

                      <div className="destaque-corpo">
                        {dataItem && (
                          <span className="destaque-data">
                            <Calendar size={14} />
                            {dataItem}
                          </span>
                        )}
                        <h3 className="destaque-titulo">{tituloItem}</h3>
                        <span className="destaque-ler-mais">
                          Acessar conteúdo <ArrowRight size={15} />
                        </span>
                      </div>
                    </article>
                  </div>
                );
              })}
            </div>

            {/* Indicadores (bolinhas) */}
            {maxIndice > 0 && (
              <div className="carrossel-indicadores">
                {Array.from({ length: maxIndice + 1 }).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`indicador-dot ${idx === indiceSeguro ? 'ativo' : ''}`}
                    onClick={() => setIndiceAtual(idx)}
                    aria-label={`Ir para slide ${idx + 1}`}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

// --- PÁGINA PRINCIPAL ---
export default function HomePage() {
  const navigate = useNavigate();

  const [noticias, setNoticias] = useState([]);
  const [posts, setPosts] = useState([]);
  const [eventos, setEventos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const carregarDestaques = async () => {
      try {
        // Ajuste os endpoints caso alguma rota do backend tenha nome diferente
        const [resNoticias, resPosts, resEventos] = await Promise.allSettled([
          fetch(`${apiURL}/api/news/feed?limit=8`),
          fetch(`${apiURL}/api/posts/feed?limit=8`),
          fetch(`${apiURL}/api/events/?limit=8`)
        ]);

        if (resNoticias.status === 'fulfilled' && resNoticias.value.ok) {
          const dados = await resNoticias.value.json();
          setNoticias(extrairLista(dados).slice(0, 8));
        }

        if (resPosts.status === 'fulfilled' && resPosts.value.ok) {
          const dados = await resPosts.value.json();
          setPosts(extrairLista(dados).slice(0, 8));
        }

        if (resEventos.status === 'fulfilled' && resEventos.value.ok) {
          const dados = await resEventos.value.json();
          setEventos(extrairLista(dados).slice(0, 8));
        }
      } catch (error) {
        console.error('Erro ao carregar dados da página inicial:', error);
      } finally {
        setLoading(false);
      }
    };

    carregarDestaques();
  }, []);

  return (
    <div className="home-wrapper">
      <Header botaoAmarelo={true} backgroundScroll={true} />

      {/* HERO INSTITUCIONAL */}
      <section className="home-hero">
        <div className="home-hero-overlay" />
        <div className="home-container home-hero-conteudo">
          <h1 className="hero-titulo">
            Promovendo a Ciência, a Pesquisa e o Conhecimento no Maranhão
          </h1>
          <p className="hero-descricao">
            Acompanhe as últimas notícias, publicações científicas dos nossos acadêmicos,
            agenda de eventos e as instituições que caminham conosco no fortalecimento da ciência.
          </p>
          <div className="hero-botoes">
            <button
              type="button"
              className="btn-hero-primario"
              onClick={() => navigate('/members')}
            >
              Conheça nossos Membros
            </button>
            <button
              type="button"
              className="btn-hero-secundario"
              onClick={() => navigate('/post')}
            >
              Explorar Publicações
            </button>
          </div>
        </div>
      </section>

      <main className="home-main">
        {/* 1. ÚLTIMAS NOTÍCIAS */}
        <CarrosselSecao
          titulo="Últimas Notícias"
          subtitulo="Fique por dentro das novidades, editais e ações institucionais da AMC."
          tag="Notícias"
          icone={<Newspaper size={16} />}
          itens={noticias}
          loading={loading}
          rotaLista="/noticias"
          rotaDetalhe="/noticia"
          intervaloMs={4500}
          fundoAlternado={false}
        />

        {/* 2. ÚLTIMAS POSTAGENS DO BLOG */}
        <CarrosselSecao
          titulo="Publicações do Blog"
          subtitulo="Artigos, ensaios e reflexões produzidos pelos membros da Academia."
          tag="Blog"
          icone={<BookOpen size={16} />}
          itens={posts}
          loading={loading}
          rotaLista="/post"
          rotaDetalhe="/post"
          intervaloMs={5500}
          fundoAlternado={true}
        />

        {/* 3. ÚLTIMOS EVENTOS */}
        <CarrosselSecao
          titulo="Últimos Eventos"
          subtitulo="Simpósios, solenidades, palestras e encontros promovidos pela AMC."
          tag="Agenda & Eventos"
          icone={<CalendarDays size={16} />}
          itens={eventos}
          loading={loading}
          rotaLista="/eventos"
          rotaDetalhe="/eventos"
          intervaloMs={6500}
          fundoAlternado={false}
        />

        {/* 4. PARCERIAS INSTITUCIONAIS */}
        <section className="home-secao home-parcerias-secao">
          <div className="home-container">
            <div className="parcerias-cabecalho-central">
              <h2 className="secao-titulo">Nossas Parcerias</h2>
              <p className="secao-subtitulo">
                Instituições comprometidas com o desenvolvimento científico, tecnológico e
                educacional do Estado do Maranhão.
              </p>
            </div>

            {/* SUBSEÇÃO A: MEMBRO INSTITUCIONAL "AMIGO DA CIÊNCIA" */}
            <div className="parceria-bloco">
              <div className="parceria-subtitulo-barra destaque-ouro">
                <Award size={22} />
                <div>
                  <h3>Membro Institucional &ldquo;Amigo da Ciência&rdquo;</h3>
                  <p>
                    Organizações que apoiam continuamente as iniciativas e a missão da Academia
                    Maranhense de Ciências.
                  </p>
                </div>
              </div>

              <div className="parceria-logos-grid">
                {AMIGOS_DA_CIENCIA.map((parceiro) => (
                  <a
                    key={parceiro.id}
                    href={parceiro.url || '#'}
                    target={parceiro.url ? '_blank' : undefined}
                    rel={parceiro.url ? 'noopener noreferrer' : undefined}
                    className="parceria-logo-card parceria-logo-card-ouro"
                    title={parceiro.nome}
                    aria-label={`Acessar site de ${parceiro.nome}`}
                  >
                    {parceiro.logo ? (
                      <img src={parceiro.logo} alt={parceiro.nome} className="parceria-logo-img" />
                    ) : (
                      <span className="parceria-logo-fallback ouro">{parceiro.sigla}</span>
                    )}
                  </a>
                ))}
              </div>
            </div>

            {/* SUBSEÇÃO B: ACORDO DE COOPERAÇÃO TÉCNICA */}
            <div className="parceria-bloco">
              <div className="parceria-subtitulo-barra destaque-azul">
                <Handshake size={22} />
                <div>
                  <h3>Acordos de Cooperação Técnica</h3>
                  <p>
                    Convênios estratégicos firmados com universidades, institutos e órgãos públicos
                    para ações conjuntas.
                  </p>
                </div>
              </div>

              <div className="parceria-logos-grid">
                {ACORDOS_COOPERACAO.map((acordo) => (
                  <a
                    key={acordo.id}
                    href={acordo.url || '#'}
                    target={acordo.url ? '_blank' : undefined}
                    rel={acordo.url ? 'noopener noreferrer' : undefined}
                    className="parceria-logo-card parceria-logo-card-azul"
                    title={acordo.nome}
                    aria-label={`Acessar site de ${acordo.nome}`}
                  >
                    {acordo.logo ? (
                      <img src={acordo.logo} alt={acordo.nome} className="parceria-logo-img" />
                    ) : (
                      <span className="parceria-logo-fallback azul">{acordo.sigla}</span>
                    )}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}