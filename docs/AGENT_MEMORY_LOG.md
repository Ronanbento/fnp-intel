# FNP-Intel: Agent Memory Log & Context Transfer

> Este documento contém o "dump" de memória e contexto da arquitetura do projeto projetado para transição de máquina e handover entre instâncias de IA.

## 1. Arquitetura Técnica e Stack

- **Frontend App**: Next.js 14 (App Router), React, TailwindCSS, Lucide-React.
- **Backend Core**: TypeScript, Firebase Cloud Functions, Firebase Admin SDK.
- **Armazenamento de Dados**: Firestore (Collections: `prefeitos`, `parlamentares`, `news`, `knowledge_base`, `propositions`).
- **Motor de Inteligência e RAG**: Integração nativa com *Gemini 2.0 Flash* via Vertex AI. RAG utilizando *Vectors Search* diretamente no Firestore (com cálculo de `COSINE distance` nos embeddings de conhecimento legislativo: CF88, RICD, RISF).

## 2. Gargalos Resolvidos e Desafios Contornados (Sessão Atual)

- **Spring Cleaning (Corte de Python)**: A arquitetura original era dividida entre Python (scraping) e TS. Durante o refactoring, todo o legacy core do Python (`src`, `__pycache__`, `main.py`, `requirements.txt`) e seus setups de ambiente (`.devcontainer`) foram definitivamente pulverizados para aliviar o Context Window do LLM e centralizar a sustentação em TypeScript.
- **Erro 500 do RAG no Localhost**: Após a limpeza, a API route `/api/consult` falhou na instânciação do `firebase-admin` pois o sistema perdeu acesso à chave de serviço referenciada no `process.env`. Resolvido mapeando `GOOGLE_APPLICATION_CREDENTIALS` através do *Absolute Path* do Windows no `.env.local`.
- **Pipeline Paralela (Rate Limit Bypass)**: O `masterPipeline.ts` sofria de ineficiência por enfileiramento linear e atrasos (`DELAY_MS`). Refatorei a instrução para bater na API da Câmara usando blocos concorrentes via `Promise.allSettled(batch)` intercalados por *sleeps* conservadores.
- **Integração Real x Mock**: Os stakeholders da aplicação (Prefeitos e Parlamentares) que usavam dados estáticos em Array (Mocks) na interface Next.js foram extraídos e refatorados para consumir instâncias limpas pelo backend no endpoint `GET /api/stakeholders` em tempo real. Pela mesma via criamos a casca visual das Configurações e Alertas.

## 3. Estado Atual da Interface de Usuário

O Painel Administrativo conta com as seguintes views hidratadas sem erro:

- `/proposicoes`: Painel de monitoramento de projetos de lei em andamento.
- `/parlamentares`: Lista de Autores/FNP com barra de Alinhamento e nível de Risco.
- `/consultar`: Chat IA que faz o cruzamento do manual (Regimentos) e envia para a LLM (Vertex+Gemini).
- `/configuracoes` e `/alertas`: Prontos no Layout, esperando acoplamento de Cloud Functions/Eventarc.

## 4. Prompt de Reboot (Manual de Herança para Novo Agente)

**Para o próximo Agente Antigravity / LLM que abrir isso:**
"Você está herdando o código desta base unificada do FNP. Leia a raiz do Firestore Rules local, note o `firebase.json` e o `web/.env.local` falso e entenda que estamos fáceis de plugar as chaves reais e aplicar o `firebase deploy`. Continue a partir deste documento."

---
*Fim do dump. Status: SUCCESSFUL TRANSITION SAVED.*
