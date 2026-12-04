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
npm run test:e2e     # Playwright (Chromium)
npm run test:e2e:ui  # modo interativo

# Wrapper Electron
npm run electron:dev   # Vite + Electron em modo desenvolvimento
npm run electron       # builda o dist e abre o Electron
```

Antes dos testes e2e pela primeira vez: `npx playwright install chromium`.
Se o binário do Electron não foi baixado no `npm install` (comum em ambientes que pulam
postinstall), rode `node node_modules/electron/install.js` uma vez.

## Configuração

A URL base da API vem de `VITE_API_URL` (arquivo `.env`). O valor padrão, quando a variável não existe, é `https://ptf-api.duckdns.org`:

```env
VITE_API_URL=https://ptf-api.duckdns.org
```

Para apontar para a API local, troque por `VITE_API_URL=http://localhost:3000`.

### CORS

A API publicada em `https://ptf-api.duckdns.org` ainda responde ao preflight sem
`Access-Control-Allow-Origin` para origens locais e com `Access-Control-Allow-Methods: GET,HEAD,POST`.
Por isso o Chromium do Electron bloqueia as chamadas vindas de `http://127.0.0.1:<porta>` —
o bloqueio acontece no navegador da sua máquina, não no OCI.

**Como foi resolvido no Electron**: as chamadas à API não saem do renderer. O cliente
(`src/lib/api.ts`) detecta `window.electronApi` e envia a requisição por IPC ao processo principal,
que usa `fetch` do Node — sem Origin, sem preflight e, portanto, sem CORS. O `VITE_API_URL`
continua sendo o DNS informado; ele é repassado ao main na chamada IPC. Uploads são enviados como
base64 e reconstruídos como `FormData` no main. Nenhuma alteração na API publicada é necessária.

Se você quiser uma **versão web** do admin em outro domínio, aí sim é preciso configurar o CORS:
em `portfolioApi/src/config.ts`, `localhost` e `127.0.0.1` passam a ser aceitos em qualquer porta,
e `app.ts` libera `PUT`/`PATCH`/`DELETE` no preflight. Inclua o domínio do admin em `CORS_ORIGIN`
e faça redeploy. Isso não afeta o site público de visualização.

Os testes e2e rodam fora do Electron (sem `electronApi`), então continuam usando `fetch` normal e
interceptando as requisições no Playwright.

## Wrapper Electron

O app Electron (`electron/main.cjs`) abre o painel em uma janela com `contextIsolation: true`,
`nodeIntegration: false` e `sandbox: true`:

- `npm run electron:dev` — sobe o Vite em `127.0.0.1:5173` e abre o Electron apontando para ele.
- `npm run electron` — roda `npm run build` e serve o `dist/` por um pequeno servidor HTTP local
  (`electron/static-server.cjs`) em uma porta livre, com fallback de rotas para `index.html`.
- `electron/launch.cjs` detecta se `node_modules/electron/dist/chrome-sandbox` está setuid-root.
  Se não estiver (comum em VM/container), ele adiciona `--no-sandbox` automaticamente e avisa no
  console — o flag precisa ir na linha de comando porque o check acontece antes do `main.cjs`.
  Para manter o sandbox do SO, configure o helper:
  `sudo chown root:root node_modules/electron/dist/chrome-sandbox && sudo chmod 4755 node_modules/electron/dist/chrome-sandbox`.
  Os scripts `:unsafe` forçam o modo sem sandbox; `ELECTRON_ALLOW_UNSAFE_SANDBOX=0` força o contrário.

Servir por HTTP (em vez de `file://`) mantém o `localStorage` e as rotas do Router funcionando.
As chamadas à API passam por `electron/preload.cjs` → `ipcMain.handle('api:request')` no `main.cjs`;
o renderer nunca faz `fetch` cross-origin e não recebe acesso ao Node.

O cliente de erro entende o envelope real da API (`{ error: { code, message } }`) e também
aceita `{ message }` por compatibilidade com mocks.

## Autenticação

- Login em `POST /api/admin/login` com `email` e `password`.
- O JWT retornado é guardado em `localStorage` e enviado como `Authorization: Bearer <token>` em todas as chamadas administrativas.
- Resposta `401` limpa a sessão e redireciona para `/login`.
- Rotas privadas: `/`, `/sobre`, `/categorias`, `/projetos`, `/projetos/novo`, `/projetos/:id`.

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
