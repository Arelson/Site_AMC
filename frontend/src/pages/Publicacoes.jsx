import Header from "../components/layouts/Header";
import Footer from "../components/layouts/Footer";
import Blog from "../components/Blog";
import ArtigosFeed from "../components/ArtigosFeed";
import { useState } from "react";
import './Publicacoes.css';

const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';


export default function Publicacoes() {
  const [blog, setBlog] = useState(true);
  const [revistas, setRevistas] = useState(false);
  const [artigos, setArtigos] = useState(false);

  const handleBlog = () => {
    setBlog(true);
    setRevistas(false);
    setArtigos(false);
  }
  // Redireciona para a página inicial da revista no PKP OJS
  const handleRevistas = async () => {
    setBlog(false);
    setRevistas(true);
    setArtigos(false);
    try {
      const resp = await fetch(`${apiURL}/api/ojs/journal`);
      if (!resp.ok) throw new Error('OJS não configurado');
      const { url } = await resp.json();
      window.location.href = url;
    } catch (e) {
      console.error(e);
      setRevistas(false);
      setBlog(true);
      alert('A revista não está disponível no momento.');
    }
  }
  const handleArtigos = () => {
    setBlog(false);
    setRevistas(false);
    setArtigos(true);
  }
 
  return (
    <div>
      <Header 
        botaoAmarelo={true}
        backgroundScroll={false} 
      />

      <div className="publicacoes-container">
        <div className="publicacoes-ct-banner">
          <h1>Produção Intelectual</h1>
          <p>Acesse nosso repositório de revistas, e-books e as publicações no Blog de nossos acadêmicos</p>
        </div>
        <div className="publicacoes-ct-content">
          <aside className="publicacoes-ct-content-aside">
            <button 
              onClick={handleBlog} 
              className={`publicacoes-ct-content-aside-bt ${blog ? 'active' : 'desactive'}`}
            >
              Blog
            </button>

            <button 
              onClick={handleRevistas}
              className={`publicacoes-ct-content-aside-bt ${revistas ? 'active' : 'desactive'}`}
            >
              Revistas
            </button>

            <button 
              onClick={handleArtigos}
              className={`publicacoes-ct-content-aside-bt ${artigos ? 'active' : 'desactive'}`}
            >
              Artigos
            </button>


          </aside>
          <main className="publicacoes-ct-content-main">
            {blog && <Blog />}
            {revistas && <p>Redirecionando para a revista...</p>}
            {artigos && <ArtigosFeed />}
          </main>
        </div>
      </div>

      <Footer />
    </div>
  );
}