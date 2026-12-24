# Garagem 44K

Jogo de estudo de gerenciamento de concessionárias, com clientes e concorrentes NPC, mercado de veículos, colecionáveis, leilões e progressão persistida por conta.

## Stack
- React + Vite
- Firebase Authentication (e-mail/senha)
- Cloud Firestore
- Simulação de NPCs executada no cliente para fins educacionais

## Desenvolvimento
1. Copie `.env.example` para `.env.local`.
2. Preencha as variáveis do Firebase Web App.
3. Execute `npm install` e `npm run dev`.

## Firebase
- Projeto: `dealergamee`
- Authentication: habilitar provedor E-mail/senha.
- Firestore: publicar as regras de `firestore.rules`.

**Nota de segurança:** configuração Firebase Web (incluindo apiKey) identifica o projeto, mas não substitui regras de segurança. Como a simulação econômica roda no navegador e não usa Cloud Functions, ela é adequada para estudo, não para uma economia competitiva resistente a adulteração. Não armazene segredos no cliente.

## Estado do projeto
Fundação inicial. Os sistemas descritos no planejamento serão implementados em etapas e validados antes de serem considerados concluídos.
