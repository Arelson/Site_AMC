import './DashboardMemberBody.css';
import { useEffect, useState } from 'react';
import VisaoGeral from './elements/VisaoGeral.jsx';
import GestaoConteudo from './elements/GestaoConteudo.jsx';
import CriarPost from './elements/CriarPost.jsx';
import EditarPost from './elements/EditarPost.jsx';
import MembroConta from './elements/MembroConta.jsx';
import MinhaConta from './elements/MembroConta.jsx';
import CriarArtigo from './elements/CriarArtigo.jsx';
import EditarArtigo from './elements/EditarArtigo.jsx';
import { useParams } from 'react-router-dom';

const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

export default function DashboardMemberBody() {
  const [visaoGeral, setVisaoGeral] = useState(true);
  const [gestaoConteudo, setGestaoConteudo] = useState(false);
  const [minhaConta, setMinhaConta] = useState(false);
  const [criarPost, setCriarPost] = useState(false);
  const [editarPost, setEditarPost] = useState(false);
  const [postEditandoId, setPostEditandoId] = useState(null);
  const [criarArtigo, setCriarArtigo] = useState(false);
  const [editarArtigo, setEditarArtigo] = useState(false);
  const [EditandoArtigoID, setEditandoArtigo] = useState(null);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [nomeCompleto, setNomeCompleto] = useState(() => localStorage.getItem('nomeCompleto') || '');
  const { id } = useParams();

  const primeiroNome = nomeCompleto ? nomeCompleto.split(' ')[0] : '';
  const primeiraLetra = (primeiroNome || 'M').charAt(0).toUpperCase();
  const ultimoNome = nomeCompleto && nomeCompleto.split(' ').length > 1
    ? nomeCompleto.split(' ')[nomeCompleto.split(' ').length - 1]
    : '';
  
  useEffect(() => {
    const dadosUser = async () => {
      try {
        const response = await fetch(`${apiURL}/api/users/me/${id}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });

        if (response.ok) {
          const dados = await response.json();
          setAvatarUrl(dados?.avatarUrl || null);
        }

      } catch (error) {
        console.error("Erro ao buscar a foto do usuario.", error);
      }
    };

    const handleAccountUpdated = (e) => {
      const updated = e.detail || {};
      if (updated.name !== undefined) setNomeCompleto(updated.name || '');
      if (updated.avatarUrl !== undefined) setAvatarUrl(updated.avatarUrl || null);
    };

    dadosUser();
    window.addEventListener('amc:account-updated', handleAccountUpdated);
    return () => window.removeEventListener('amc:account-updated', handleAccountUpdated);
  }, [id])


  const handleVisaoGeral = (e) => {
    if (e) e.preventDefault();
    setVisaoGeral(true);
    setGestaoConteudo(false);
    setMinhaConta(false);
    setCriarPost(false);
    setEditarPost(false);
    setCriarArtigo(false);
    setEditarArtigo(false);
    setPostEditandoId(null);
    setEditandoArtigo(null);
    
  }

  const handleGestaoConteudo = (e) => {
    if (e) e.preventDefault();
    setVisaoGeral(false);
    setGestaoConteudo(true);
    setMinhaConta(false);
    setCriarPost(false);
    setEditarPost(false);
    setCriarArtigo(false);
    setEditarArtigo(false);
    setPostEditandoId(null);
    setEditandoArtigo(null);
  }

  const handleMinhaConta = (e) => {
    if (e) e.preventDefault();
    setVisaoGeral(false);
    setGestaoConteudo(false);
    setMinhaConta(true);
    setCriarPost(false);
    setEditarPost(false);
    setCriarArtigo(false);
    setEditarArtigo(false);
    setPostEditandoId(null);
    setEditandoArtigo(null);
  }

  const handleCriarPost = (e) => {
    if (e) e.preventDefault();
    setVisaoGeral(false);
    setGestaoConteudo(false);
    setMinhaConta(false);
    setCriarPost(true);
    setEditarPost(false);
    setCriarArtigo(false);
    setEditarArtigo(false);
    setPostEditandoId(null);
    setEditandoArtigo(null);
  }

  const handleCriarArtigo = (e) => {
    if (e) e.preventDefault();
    setVisaoGeral(false);
    setGestaoConteudo(false);
    setMinhaConta(false);
    setCriarPost(false);
    setEditarPost(false);
    setCriarArtigo(true);
    setEditarArtigo(false);
    setPostEditandoId(null);
    setEditandoArtigo(null);
  }

  const handleEditarArtigo = (id) =>{
    setVisaoGeral(false);
    setGestaoConteudo(false);
    setMinhaConta(false);
    setCriarPost(false);
    setEditarPost(false);
    setCriarArtigo(false);
    setEditarArtigo(true);
    setPostEditandoId(null);
    setEditandoArtigo(id);
  }

  const handleEditarPost = (id) => {
    setVisaoGeral(false);
    setGestaoConteudo(false);
    setMinhaConta(false);
    setCriarPost(false);
    setEditarPost(true);
    setCriarArtigo(false);
    setEditarArtigo(false);
    setPostEditandoId(id);
    setEditandoArtigo(null);
  }

  return (
    <div className="dashboard-member-container">
      <aside className="dashboard-member-aside">
        <div className="dashboard-member-aside-title">
          <div className="dashboard-member-aside-title-logo">
            {avatarUrl ? (
              <img src={`${apiURL}${avatarUrl}`} alt="Foto de perfil" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
            ) : (primeiraLetra)}
          </div>
          <div className='dashboard-member-aside-title-content'>
            <strong className="dashboard-member-aside-title-content-name">Dr(a) {primeiroNome} {ultimoNome}</strong>
            <strong className="dashboard-member-aside-title-content-resp">Dr(a) {primeiroNome}</strong>
            <span>Membro</span>
          </div>
        </div>
        <nav className="dashboard-member-aside-nav">
          <a href="#" onClick={handleVisaoGeral} className={`dashboard-member-aside-nav-a ${visaoGeral ? "amareloActive" : "amareloDesactive"}`}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
            <p className="dashboard-member-aside-nav-geral">Visão Geral</p>
            <p className="dashboard-member-aside-nav-resp">Geral</p>
          </a>
          <a href="#" onClick={handleGestaoConteudo} className={`dashboard-member-aside-nav-a ${gestaoConteudo ? "amareloActive" : "amareloDesactive"}`}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="4" width="16" height="16" rx="2" ry="2"></rect>
              <path d="M4 8h16"></path>
              <path d="M8 14h8"></path>
              <path d="M8 18h8"></path>
            </svg>             
            <p className='dashboard-member-aside-nav-geral'>Gestão de Conteúdo</p>
            <p className='dashboard-member-aside-nav-resp'>Conteúdo</p>
          </a>
          <a href="#" onClick={handleMinhaConta} className={`dashboard-member-aside-nav-a ${minhaConta ? "amareloActive" : "amareloDesactive"}`}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m21 2-9.6 9.6"></path>
              <circle cx="7.5" cy="15.5" r="5.5"></circle>
              <path d="m15.5 7.5 2.3 2.3"></path>
              <path d="m19 4 2.1 2.1"></path>
            </svg>
            <p className='dashboard-member-aside-nav-geral'>Minha Conta</p>
            <p className='dashboard-member-aside-nav-resp'>Conta</p>
          </a>
        </nav>
        
      </aside>
      <main className="dashboard-member-main">
        {visaoGeral && <VisaoGeral />} 
        {gestaoConteudo && <GestaoConteudo
          handleCriarPost={handleCriarPost}
          handleEditarPost={handleEditarPost}
          handleCriarArtigo={handleCriarArtigo}
          handleEditarArtigo={handleEditarArtigo}
          adm={false} />} 
        
        {criarPost && <CriarPost voltarParaLista={handleGestaoConteudo} />} 
        {editarPost && <EditarPost postId={postEditandoId} voltarParaLista={handleGestaoConteudo} />}
        {criarArtigo && <CriarArtigo voltarParalista={handleGestaoConteudo}/>}
        {editarArtigo && <EditarArtigo artigoId={EditandoArtigoID} voltarParaLista={handleGestaoConteudo}/>}
        {minhaConta && <MinhaConta/>}
      </main>
    </div>
  );
}