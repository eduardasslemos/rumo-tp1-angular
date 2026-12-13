import { Routes } from '@angular/router';
import { LojaLayout } from './core/loja-layout/loja-layout';

// Sem guards: a API não tem login. O header é sempre o da versão "logada"
// e as rotas /admin/** abrem direto.
export const routes: Routes = [
  {
    path: 'admin',
    loadComponent: () => import('./features/admin/admin-layout/admin-layout').then((m) => m.AdminLayout),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'pedidos' },
      {
        path: 'pedidos',
        title: 'Pedidos · Painel admin · rumo.',
        loadComponent: () => import('./features/admin/admin-pedidos/admin-pedidos').then((m) => m.AdminPedidos),
      },
      {
        path: 'clientes',
        title: 'Clientes · Painel admin · rumo.',
        loadComponent: () => import('./features/admin/admin-clientes/admin-clientes').then((m) => m.AdminClientes),
      },
      {
        path: 'pacotes',
        title: 'Gerenciar pacotes · Painel admin · rumo.',
        loadComponent: () => import('./features/admin/admin-pacotes/admin-pacotes').then((m) => m.AdminPacotes),
      },
      {
        path: 'pacotes/novo',
        title: 'Cadastrar pacote · Painel admin · rumo.',
        loadComponent: () =>
          import('./features/admin/admin-pacote-form/admin-pacote-form').then((m) => m.AdminPacoteForm),
      },
    ],
  },
  {
    path: '',
    component: LojaLayout,
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'rumo. — pacotes de viagem',
        loadComponent: () => import('./features/pacotes/lista-pacotes/lista-pacotes').then((m) => m.ListaPacotes),
      },
      {
        path: 'pacotes',
        title: 'Pacotes · rumo.',
        loadComponent: () => import('./features/pacotes/lista-pacotes/lista-pacotes').then((m) => m.ListaPacotes),
      },
      {
        path: 'pacotes/:id',
        title: 'Detalhe do pacote · rumo.',
        loadComponent: () => import('./features/pacotes/pacote-detalhe/pacote-detalhe').then((m) => m.PacoteDetalhePagina),
      },
      {
        path: 'carrinho',
        title: 'Seu carrinho · rumo.',
        loadComponent: () => import('./features/carrinho/pagina-carrinho/pagina-carrinho').then((m) => m.PaginaCarrinho),
      },
      {
        path: 'pedidos/:id/confirmado',
        title: 'Viagem reservada · rumo.',
        loadComponent: () =>
          import('./features/pedidos/pedido-confirmado/pedido-confirmado').then((m) => m.PedidoConfirmado),
      },
      {
        path: 'pedidos/:id',
        title: 'Detalhe do pedido · rumo.',
        loadComponent: () => import('./features/pedidos/pedido-detalhe/pedido-detalhe').then((m) => m.PedidoDetalhe),
      },
      {
        path: 'minhas-viagens',
        title: 'Minhas viagens · rumo.',
        loadComponent: () => import('./features/pedidos/minhas-viagens/minhas-viagens').then((m) => m.MinhasViagens),
      },
      {
        path: 'cadastro',
        title: 'Criar conta · rumo.',
        loadComponent: () => import('./features/usuarios/cadastro/cadastro').then((m) => m.Cadastro),
      },
      {
        path: 'entrar',
        title: 'Entrar · rumo.',
        loadComponent: () => import('./features/usuarios/entrar/entrar').then((m) => m.Entrar),
      },
      {
        path: 'esqueci-senha',
        title: 'Esqueci minha senha · rumo.',
        loadComponent: () => import('./features/usuarios/esqueci-senha/esqueci-senha').then((m) => m.EsqueciSenha),
      },
      {
        path: 'perfil',
        title: 'Meu perfil · rumo.',
        loadComponent: () => import('./features/usuarios/perfil/perfil').then((m) => m.Perfil),
      },
      {
        path: '**',
        title: 'Página não encontrada · rumo.',
        loadComponent: () => import('./core/nao-encontrada/nao-encontrada').then((m) => m.NaoEncontrada),
      },
    ],
  },
];
