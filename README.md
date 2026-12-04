# Portfólio — Painel Admin

Painel administrativo do portfólio, construído com **React + TypeScript + Vite**, organizado por **Atomic Design** e integrado à API em **`https://ptf-api.duckdns.org`**.

## Comandos

```bash
npm install
npm run dev          # http://127.0.0.1:5173
npm run build        # checagem de tipos + build de produção
npm run preview      # serve o dist em http://127.0.0.1:4173
npm run typecheck
npm run lint
npm run test:e2e     # Playwright ( Chromium )
npm run test:e2e:ui  # modo interativo
```

Antes dos testes e2e pela primeira vez: `npx playwright install chromium`.

## Configuração

A URL base da API vem de `VITE_API_URL` (arquivo `.env`). O valor padrão, quando a variável não existe, é `https://ptf-api.duckdns.org`:

```env
VITE_API_URL=https://ptf-api.duckdns.org
```

Para apontar para a API local, troque por `VITE_API_URL=http://localhost:3000`.

## Autenticação

- Login em `POST /api/admin/login` com `email` e `password`.
- O JWT retornado é guardado em `localStorage` e enviado como `Authorization: Bearer <token>`em todas as chamadas administrativas.
- Resposta `401` limpa a sessão e redireciona para `/login`.
- Rotas privadas: `/`, `/sobre`, `/categorias`, `/projetos`, `/projetos/novo`,`/projetos/:id`.

## Funcionalidades x endpoints

| Tela | Operações | Endpoints |
| --- | --- | --- |
| Login | Entrar / sair | `POST /api/admin/login` |
| Visão geral | Contadores de projetos, publicados e categorias | `GET /api/admin/projects`, `GET /api/admin/categories` |
| Sobre | Editar descrição, trajetória, skills, atividades e indicadores; enviar retrato | `GET /api/about`, `PUT /api/admin/about`, `POST /api/admin/about/portrait` |
| Categorias | Listar, criar, editar, excluir (trata 409) | `GET/POST /api/admin/categories`, `PUT/DELETE /api/admin/categories/:id` |
| Projetos | Listar, filtrar, buscar, publicar, criar, editar, excluir, reordenar, enviar capa | `GET/POST /api/admin/projects`, `PUT/DELETE /api/admin/projects/:id`, `PATCH /api/admin/projects/reorder`, `POST /api/admin/projects/:id/cover` |
| Artefatos | Adicionar por URL ou upload de arquivo | `POST /api/admin/uploads` |

## Estrutura (Atomic Design)

```
src/
  components/
    atoms/       Button, Input/Textarea/Select, Checkbox, Badge, Spinner, Card
    molecules/   FormField, StringListField, ImageUploadField, ConfirmDialog,
                 Alert, StatCard, ResourceState
    organisms/   LoginForm, AdminHeader, AdminSidebar, AboutForm,
                 CategoryManager, ProjectList, ProjectForm, ArtifactEditor
    templates/   AuthLayout, AdminLayout, PageHeader
  pages/         LoginPage, DashboardPage, SobrePage, CategoriasPage,
                 ProjetosPage, ProjectEditorPage
  context/       AuthContext (sessão JWT)
  lib/           api.ts (cliente fetch tipado) + types.ts
  styles.css     design tokens e estilos
e2e/             specs Playwright + mock stateful da API
```

## Testes e2e

Os testes sobem o Vite automaticamente (`webServer` no `playwright.config.ts`) e **interceptam todas as chamadas para a API** com um mock stateful (`e2e/mock-api.ts`). Isso torna os testes determinísticos e garante que nenhuma escrita alcance o ambiente de produção. Cada teste começa com um estado limpo (categorias, projetos e Sobre de exemplo).

Cobertura: autenticação e logout, validação de credenciais, CRUD de categorias (inclusiveo erro 409), CRUD de projetos, upload de artefato, publicação, reordenação, filtros e ediçãodo Sobre com upload de retrato.
