import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import renderMathInElement from 'katex/contrib/auto-render';
import { Calendar, Clock, MapPin, ArrowLeft, CalendarDays, CheckCircle2, Ticket } from 'lucide-react';
import Header from '../components/layouts/Header.jsx';
import Footer from '../components/layouts/Footer.jsx';
import 'katex/dist/katex.min.css';
import './EventPage.css';
import { sanitizeHtml } from '../components/utils/sanitizeHtml';

const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const resolverBannerUrl = (banner) => {
  if (!banner || !banner.trim()) return '';
  if (banner.startsWith('http') || banner.startsWith('data:image')) return banner;
  return `${apiURL}${banner.startsWith('/') ? '' : '/'}${banner}`;
};

export default function EventoPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [evento, setEvento] = useState(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [bannerFalhou, setBannerFalhou] = useState(false);

  const conteudoRef = useRef(null);

  useEffect(() => {
    let ativo = true;

    const buscarEvento = async () => {
      try {
        const response = await fetch(`${apiURL}/api/events/${id}`);
        if (!ativo) return;

        if (response.ok) {
          const dados = await response.json();
          setEvento(dados);
          setBannerFalhou(false);
        } else {
          setErro('Evento não encontrado.');
        }
      } catch (error) {
        if (!ativo) return;
        console.error('Erro ao carregar o evento:', error);
        setErro('Ocorreu um erro ao carregar a página do evento.');
      } finally {
        if (ativo) setLoading(false);
      }
    };

    if (id) {
      buscarEvento();
    }

    return () => {
      ativo = false;
    };
  }, [id]);

  // Renderiza equações matemáticas inseridas no Tiptap
  useEffect(() => {
    if (evento && conteudoRef.current) {
      renderMathInElement(conteudoRef.current, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false },
          { left: '\\(', right: '\\)', display: false },
          { left: '\\[', right: '\\]', display: true },
        ],
        throwOnError: false,
      });
    }
  }, [evento]);

  const handleInscricao = () => {
    navigate(`/eventos/${id}/inscricao`);
  };

  if (loading) {
    return (
      <div className="evento-pagina-wrapper">
        <Header botaoAmarelo={false} backgroundScroll={false} />
        <div className="evento-estado-box">Carregando detalhes do evento...</div>
        <Footer />
      </div>
    );
  }

  if (erro || !evento) {
    return (
      <div className="evento-pagina-wrapper">
        <Header botaoAmarelo={false} backgroundScroll={false} />
        <div className="evento-estado-box">
          <p>{erro || 'Evento não encontrado.'}</p>
          <button
            type="button"
            className="evento-voltar-btn"
            onClick={() => navigate('/eventos')}
          >
            <ArrowLeft size={16} /> Voltar para a Agenda de Eventos
          </button>
        </div>
        <Footer />
      </div>
    );
  }

  const dataObjeto = new Date(evento.date);
  const dataFormatada = dataObjeto.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const horaFormatada = dataObjeto.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const jaPassou = dataObjeto < new Date();
  const bannerUrl = resolverBannerUrl(evento.banner);
  const mostrarBanner = Boolean(bannerUrl) && !bannerFalhou;

  return (
    <div className="evento-pagina-wrapper">
      <Header botaoAmarelo={false} backgroundScroll={false} />

      <main className="evento-pagina-main">
        <button
          type="button"
          className="evento-voltar-btn"
          onClick={() => navigate('/eventos')}
        >
          <ArrowLeft size={16} /> Voltar para Eventos
        </button>

        <article className="evento-card-detalhe">
          {/* Banner Principal do Evento */}
          <div className="evento-banner-wrapper">
            {mostrarBanner ? (
              <img
                src={bannerUrl}
                alt={`Banner do evento ${evento.title}`}
                className={`evento-banner-img ${jaPassou ? 'encerrado' : ''}`}
                onError={() => setBannerFalhou(true)}
              />
            ) : (
              <div className="evento-banner-placeholder">
                <CalendarDays size={52} />
                <span>Agenda de Eventos — AMC</span>
              </div>
            )}

            <span className={`evento-status-badge ${jaPassou ? 'encerrado' : 'aberto'}`}>
              {jaPassou ? 'Evento Realizado' : 'Inscrições Abertas'}
            </span>
          </div>

          <div className="evento-corpo-interno">
            <h1 className="evento-titulo">{evento.title}</h1>

            {/* Barra de Informações (Data, Horário e Local) */}
            <div className="evento-info-grid">
              <div className="evento-info-item">
                <div className="evento-info-icone">
                  <Calendar size={20} />
                </div>
                <div className="evento-info-texto">
                  <span className="evento-info-label">Data</span>
                  <span className="evento-info-valor">{dataFormatada}</span>
                </div>
              </div>

              <div className="evento-info-item">
                <div className="evento-info-icone">
                  <Clock size={20} />
                </div>
                <div className="evento-info-texto">
                  <span className="evento-info-label">Horário</span>
                  <span className="evento-info-valor">{horaFormatada}</span>
                </div>
              </div>

              <div className="evento-info-item">
                <div className="evento-info-icone">
                  <MapPin size={20} />
                </div>
                <div className="evento-info-texto">
                  <span className="evento-info-label">Local</span>
                  <span className="evento-info-valor">{evento.location}</span>
                </div>
              </div>
            </div>

            {/* Descrição HTML */}
            <div
              ref={conteudoRef}
              className="evento-descricao-html"
              dangerouslySetInnerHTML={{
                __html: sanitizeHtml(evento.description || '<p>Sem descrição fornecida.</p>'),
              }}
            />

            {/* Call to Action (Inscrição) */}
            <div className="evento-cta-box">
              {jaPassou ? (
                <button type="button" disabled className="evento-cta-btn encerrado">
                  <CheckCircle2 size={18} /> Este evento já foi encerrado
                </button>
              ) : (
                <button type="button" onClick={handleInscricao} className="evento-cta-btn">
                  <Ticket size={18} /> Garantir Minha Vaga
                </button>
              )}
            </div>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
