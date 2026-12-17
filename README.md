# RETiro UM

Gestão de participantes e números. Next.js 16, Supabase (PostgreSQL + Auth) e Tailwind.

## Colocar no ar

Você precisa de Node.js 22 ou mais novo e de um projeto Supabase só para o RETiro UM.

1. **Banco.** No Supabase, abra *SQL Editor* e execute uma única vez, em ordem, cada arquivo de `supabase/migrations/`.
2. **Autenticação.** No menu *Authentication* do Supabase:
   - desative a opção que permite novos cadastros (*Allow new users to sign up*);
   - em *URL Configuration*, defina *Site URL* com o endereço do site e inclua `https://SEU-SITE/auth/confirmar` em *Redirect URLs*;
   - em *Email Templates > Reset password*, cole o conteúdo de `supabase/templates/recovery.html`;
   - configure um *SMTP* próprio. O envio embutido do Supabase é limitado e serve só para testes; sem SMTP a recuperação de senha não chega aos participantes.
3. **Chaves.** Copie `.env.example` para `.env.local` e preencha. Na Vercel, cadastre as mesmas cinco variáveis no projeto.
4. **Instalar e abrir.**
   ```
   npm install
   npm run dev
   ```
5. **Primeiro administrador.** No seu computador, com o `.env.local` preenchido:
   ```
   npm run criar-admin
   ```
   O comando pede nome, e-mail e senha. Não existe tela pública para criar administrador.

`CONVITE_SEGREDO` gera os links de convite e é opcional: sem ele, o segredo é derivado de `SUPABASE_SECRET_KEY`. Se trocar o valor (ou a chave, quando derivado), os links já enviados continuam funcionando, mas não dá para copiá-los de novo: gere novos convites.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | Abre em desenvolvimento |
| `npm run build` e `npm start` | Compila e roda em produção |
| `npm test` | Regras do banco e validações (não precisa de Supabase) |
| `npm run typecheck` e `npm run lint` | Conferem o código |
| `npm run criar-admin` | Cria um administrador |

## Tabelas

`perfis` (usuários), `inscricoes` (pedidos feitos pelo site), `participantes`, `convites`, `numeros`, `compradores`, `vendas`, `auditoria`, `configuracoes` e `privado.numeracao` (último número distribuído).

## Como as regras são garantidas

- **70 números exclusivos.** A função `admin_cadastrar_participante` trava uma linha de controle, grava participante, números e convite em uma só transação. Falhou qualquer parte, nada é gravado. `numero` é chave primária, e um gatilho recusa participante sem exatamente 70 números.
- **Sem venda duplicada.** O número é travado durante o registro, e um índice único permite só uma venda ativa por número.
- **Isolamento.** O RLS filtra toda leitura. Ninguém grava direto nas tabelas, nem o administrador: toda escrita passa por funções que conferem perfil e propriedade.
- **Convites.** O banco guarda apenas o hash. O link funciona uma vez, vence no prazo configurado, e gerar outro revoga o anterior.
- **Chaves e sessão.** O navegador não recebe nenhuma chave do Supabase, e a sessão fica em cookie que o JavaScript da página não lê.
- **Histórico.** Vendas canceladas e auditoria não podem ser apagadas.

## Modo de testes

O sistema começa em testes e mostra um aviso em todas as áreas. Em *Configurações > Situação da campanha*, liberar exige informar a modalidade e a autorização verificadas. Nesse momento, os registros de teste são cancelados, ficam no histórico, e os números voltam a ficar disponíveis.

## Pastas

- `app/`: páginas (`(publico)`, `central`, `admin`)
- `componentes/`: interface
- `lib/`: sessão, validação, convites, relatórios; `lib/acoes/` tem as operações do servidor
- `supabase/`: banco e modelo de e-mail
- `testes/`: testes automatizados
