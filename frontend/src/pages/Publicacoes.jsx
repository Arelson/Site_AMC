import { useState } from "react";
import { BookOpen, Library, FileText } from "lucide-react";
import Header from "../components/layouts/Header";
import Footer from "../components/layouts/Footer";
import Blog from "../components/Blog";
import ArtigosFeed from "../components/ArtigosFeed";
import RevistasFeed from "../components/RevistasFeed";
import './Publicacoes.css';

export default function Publicacoes() {
  const [abaAtiva, setAbaAtiva] = useState('BLOG');

  return (
    <div>
      <Header
        botaoAmarelo={true}
        backgroundScroll={false}
      />

      <div className="publicacoes-container">
        <div className="publicacoes-ct-banner">
          <div className="publicacoes-ct-banner-inner">
            <h1>Produção Intelectual</h1>
            <p>
              Acesse nosso repositório de revistas científicas, artigos publicados e os textos no
              Blog dos acadêmicos da AMC.
            </p>
          </div>
        </div>

        <div className="publicacoes-ct-content">
          <aside className="publicacoes-ct-content-aside" aria-label="Seções de publicações">
            <h2 className="publicacoes-aside-titulo">Explorar Acervo</h2>

            <button
              type="button"
              onClick={() => setAbaAtiva('BLOG')}
              className={`publicacoes-ct-content-aside-bt ${abaAtiva === 'BLOG' ? 'active' : 'desactive'}`}
            >
              <BookOpen size={18} />
              <span>Blog</span>
            </button>

            <button
              type="button"
              onClick={() => setAbaAtiva('REVISTAS')}
              className={`publicacoes-ct-content-aside-bt ${abaAtiva === 'REVISTAS' ? 'active' : 'desactive'}`}
            >
              <Library size={18} />
              <span>Revistas</span>
            </button>

            <button
              type="button"
              onClick={() => setAbaAtiva('ARTIGOS')}
              className={`publicacoes-ct-content-aside-bt ${abaAtiva === 'ARTIGOS' ? 'active' : 'desactive'}`}
            >
              <FileText size={18} />
              <span>Artigos</span>
            </button>
          </aside>

          <main className="publicacoes-ct-content-main">
            {abaAtiva === 'BLOG' && <Blog />}
            {abaAtiva === 'REVISTAS' && <RevistasFeed />}
            {abaAtiva === 'ARTIGOS' && <ArtigosFeed />}
          </main>
        </div>
      </div>

      <Footer />
    </div>
  );
}
