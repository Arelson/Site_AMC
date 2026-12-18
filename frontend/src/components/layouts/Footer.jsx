import { Link } from 'react-router-dom';
import { MapPin, Mail, Phone, ExternalLink, Code2 } from 'lucide-react';
import logoAMC from '../../assets/logo_amc2.png';
import './Footer.css';

// Ícones SVG oficiais de redes/GitHub (lucide-react removeu ícones de marca)
const IconInstagram = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

const IconLinkedin = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect width="4" height="12" x="2" y="9" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

const IconFacebook = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
  </svg>
);

const IconYoutube = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
    <path d="m10 15 5-3-5-3z" />
  </svg>
);

const IconGithub = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);

// =============================================================================
// DADOS CONFIGURÁVEIS DO RODAPÉ (edite aqui os links oficiais quando precisar)
// =============================================================================
const LINKS_RAPIDOS = [
  { label: 'Início', to: '/home' },
  { label: 'A Academia', to: '/' },
  { label: 'Membros', to: '/members' },
  { label: 'Publicações', to: '/post' },
  { label: 'Notícias', to: '/noticias' },
  { label: 'Eventos', to: '/eventos' },
  { label: 'Documentos', to: '/docs' },
  { label: 'Portal de Membros', to: '/login' },
];

const REDES_SOCIAIS = [
  {
    nome: 'Instagram',
    url: 'https://www.instagram.com/academiadecienciasma/',
    icone: IconInstagram,
  },
  {
    nome: 'LinkedIn',
    url: 'https://www.linkedin.com/',
    icone: IconLinkedin,
  },
  {
    nome: 'Facebook',
    url: 'https://www.facebook.com/profile.php?id=100090051582558',
    icone: IconFacebook,
  },
  {
    nome: 'YouTube',
    url: 'https://www.youtube.com/',
    icone: IconYoutube,
  },
];

const CONTATOS = {
  email: 'secretaria@amc-ma.org',
  telefone: '(98) 0000-0000',
  telefoneHref: 'tel:+559800000000',
  enderecoLinha1: 'Av. dos Portugueses, 1966 - Vila Bacanga, São Luís-MA, 65080-805',
  mapsUrl:
    'https://maps.app.goo.gl/FUHD5PDkRz28vBFX8',
};

const COLABORADORES = [
  {
    nome: 'Arelson',
    github: 'https://github.com/Arelson',
  },
  {
    nome: 'Emerson Muniz',
    github: 'https://github.com/ememuniz',
  },
];

export default function Footer() {
  const anoAtual = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="footer-content">
        {/* COLUNA 1: IDENTIDADE E REDES SOCIAIS */}
        <div className="footer-col footer-col-brand">
          <Link to="/home" className="footer-brand">
            <img src={logoAMC} alt="Logotipo da AMC" className="footer-logo-img" />
            <div className="footer-brand-texto">
              <strong>AMC</strong>
              <span>Academia Maranhense de Ciências</span>
            </div>
          </Link>

          <p className="footer-desc">
            Promovendo a ciência, a pesquisa e o desenvolvimento científico e tecnológico no Estado
            do Maranhão.
          </p>

          <div className="footer-redes-bloco">
            <span className="footer-redes-label">Siga nossas redes</span>
            <div className="social-icons">
              {REDES_SOCIAIS.map((rede) => {
                const Icone = rede.icone;
                return (
                  <a
                    key={rede.nome}
                    href={rede.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="icon-circle"
                    aria-label={rede.nome}
                    title={rede.nome}
                  >
                    <Icone />
                  </a>
                );
              })}
            </div>
          </div>
        </div>

        {/* COLUNA 2: LINKS RÁPIDOS */}
        <nav className="footer-col" aria-label="Links rápidos do rodapé">
          <h4 className="footer-title">Links Rápidos</h4>
          <ul className="footer-links-grid">
            {LINKS_RAPIDOS.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className="footer-nav-link">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* COLUNA 3: CONTATO E LOCALIZAÇÃO */}
        <div className="footer-col">
          <h4 className="footer-title">Contato e Localização</h4>

          <ul className="footer-contato-lista">
            <li>
              <a href={`mailto:${CONTATOS.email}`} className="footer-contato-item email-link">
                <Mail size={16} className="footer-contato-icone" />
                <span>{CONTATOS.email}</span>
              </a>
            </li>

            <li>
              <a href={CONTATOS.telefoneHref} className="footer-contato-item">
                <Phone size={16} className="footer-contato-icone" />
                <span>{CONTATOS.telefone}</span>
              </a>
            </li>

            <li>
              <a
                href={CONTATOS.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-maps-card"
                aria-label="Abrir localização da AMC no Google Maps"
              >
                <div className="footer-maps-topo">
                  <MapPin size={16} className="footer-contato-icone" />
                  <span>{CONTATOS.enderecoLinha1}</span>
                </div>
                <span className="footer-maps-cta">
                  Abrir no Google Maps <ExternalLink size={13} />
                </span>
              </a>
            </li>
          </ul>
        </div>
      </div>

      {/* BARRA INFERIOR: DIREITOS E COLABORADORES (GITHUB) */}
      <div className="footer-bottom">
        <div className="footer-bottom-inner">
          <p className="footer-copy">
            © {anoAtual} Academia Maranhense de Ciências (AMC). Todos os direitos reservados.
          </p>

          <div className="footer-colaboradores">
            <span className="footer-colab-label">
              <Code2 size={14} />
              Desenvolvido por:
            </span>
            <div className="footer-colab-lista">
              {COLABORADORES.map((colab) => (
                <a
                  key={colab.nome}
                  href={colab.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-colab-link"
                  title={`Ver perfil de ${colab.nome} no GitHub`}
                >
                  <IconGithub />
                  <span>{colab.nome}</span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
