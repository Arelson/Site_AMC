//region IMPORTAR DEPENDENCIAS
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import React from 'react';

import Login from './pages/Login.jsx';
import Cadastro from './pages/Cadastro.jsx';
import DashboardAdmin from './pages/DashboardAdmin.jsx';
import DashboardMember from './pages/DashboardMember.jsx';
import PostPublico from './pages/PostPublico.jsx';
import Publicacoes from './pages/Publicacoes.jsx';
import NoticiaPage from './pages/NoticiaPage.jsx';
import PortalNoticias from './pages/PortalNoticias.jsx';
import PortalEventos from './pages/PortalEventos.jsx';
import EventPage from './pages/EventPage.jsx';
import MembroPage from './pages/MembroPage.jsx';
import EventoForm from './components/EventoForm.jsx';
import PerfilPage from './pages/PerfilPage.jsx';
import Articles from './pages/ArtigoPublico.jsx';
import HomePage from './pages/Home.jsx';
import AboutPage from './pages/AboutPage.jsx';
import PublicDocs from './pages/DocsPublico.jsx'

//endregion



//region FUNÇÃO DE PROTEÇÃO
const ProtectedRoutes = ({children, roleExigido}) => {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");
  if (!token) {
    return <Navigate to="/" replace />;
  }
  
  //Para proteger as rotas de outros tipos de usuários
  if (roleExigido && role !== roleExigido) {
    alert('Acesso Negado! Você não tem permissão!');
    return <Navigate to="/" replace />;
  }
  return children;
};
//endregion

 //region
function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/*MARK:ROTAS PÚBLICAS */}
        <Route path="/" element={<AboutPage />} />
        <Route path="/home" element={<HomePage />} />
        <Route path='/login' element={ <Login /> } />
        <Route path="/cadastro" element={<Cadastro />} />
        <Route path="/noticias" element={<PortalNoticias />} />
        <Route path="/post" element={<Publicacoes />}/>
        <Route path="/noticia/:id" element={<NoticiaPage />} />
        <Route path="/post/:id" element={<PostPublico />} />
        <Route path="/eventos" element={<PortalEventos />}/>
        <Route path="/eventos/:id" element={<EventPage />}/>
        <Route path="/eventos/:id/inscricao" element={<EventoForm />} />
        <Route path="/members" element={<MembroPage />} />
        <Route path="/members/:id" element={<PerfilPage />} />
        <Route path='/artigo/:id' element={<Articles />} />
        <Route path='/sobre/' element={<AboutPage />} />
        <Route path='/docs/' element={<PublicDocs />} />

        {/* ROTAS PROTEGIDAS - ADMIN */}
        <Route
          path="/dashboard/admin"
          element={
            <ProtectedRoutes roleExigido="ADMIN">
              <DashboardAdmin />
            </ProtectedRoutes>
          }
        />

        {/* ROTAS PROTEGIDAS - MEMBER */}
        <Route
          path="/dashboard/member/:id"
          element={
            <ProtectedRoutes roleExigido="MEMBER">
              <DashboardMember />
            </ProtectedRoutes>
          }
        />

        {/* ROTA NÃO ENCONTRADA JOGA PRA O LOGIN */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>  
  )
} 

export default App;

//endregion
