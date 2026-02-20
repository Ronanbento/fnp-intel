# 🏛️ ARQUITETURA E DADOS - FNP-INTEL WEB APP

## 📋 RELATÓRIO DE ENTENDIMENTO - ENGENHEIRO FNPLEG

**Data:** 2026-02-16  
**Status:** ✅ Ingestão de Conhecimento Concluída  
**Objetivo:** Web App Firebase com Inteligência Legislativa

---

## 🎯 1. CORREÇÃO CRÍTICA IDENTIFICADA

### **ERRO ANTERIOR:**

- ❌ Assumimos apenas 15 proposições
- ❌ Classificação simplista de prioridade (ALTA/MÉDIA/BAIXA/BARRAR)
- ❌ Ignoramos a coluna **"Posicionamento da FNP"**
- ❌ Arquitetura CLI ao invés de Web App

### **REALIDADE DOS DADOS:**

- ✅ **39 proposições** no arquivo `Legislativo - Monitoramento - Prioridades.csv`
- ✅ Coluna **"Posicionamento da FNP"** é a **fonte da verdade** para classificação
- ✅ Classificação correta:
  - `"Apoio irrestrito"` → **SUPPORT**
  - `"Favorável"` / `"Apoio"` → **SUPPORT**
  - `"Barrar"` / `"Contrário"` → **BLOCK**
  - `"Monitorar"` / `"Preocupação"` → **WATCH**

---

## 📊 2. MAPA DE DADOS - EXCEL → FIRESTORE

### **2.1. Colunas Identificadas no Excel**

| Coluna Original | Tipo | Exemplo | Mapeamento Firestore |
|----------------|------|---------|----------------------|
| **Proposição** | String | `"PL 5473/2025"` | `id` (parsed) + `type`, `number`, `year` |
| **Ementa Resumida** | Text | `"Cria fonte de compensação..."` | `shortSummary` |
| **Tema** | String | `"Finanças"` | `theme` |
| **Status da Tramitação** | Text | `"Aguardando deliberação..."` | `currentStatus` |
| **Impacto Central** | Text | `"Nova fonte de receitas..."` | `municipalImpact` |
| **Prioridade FNP** | String | `"Alta"`, `"Média"`, `"Baixa"` | `priority` (enum) |
| **Local** | String | `"Senado Federal"`, `"Câmara"` | `house` (enum: CAMARA/SENADO) |
| **Próximos Eventos** | Text | `"Votação no Plenário..."` | `nextEvents` |
| **Interlocutores** | Text | `"Sen. Renan Calheiros..."` | `stakeholders` |
| **Ações de Incidência** | Text | `"Apoio..."` | `fnpActions` |
| **Posicionamento da FNP** ⭐ | String | `"Apoio irrestrito"`, `"Barrar"` | `fnpPosition` (enum: SUPPORT/BLOCK/WATCH) |
| **Riscos e Oportunidades** | Text | `"Oportunidade de mitigar..."` | `risks` |

### **2.2. Schema Firestore Proposto**

```typescript
// Collection: propositions
interface Proposition {
  // IDs e Identificadores
  id: string;                    // "PL-5473-2025"
  type: string;                  // "PL", "PEC", "PLP", "MP"
  number: number;                // 5473
  year: number;                  // 2025
  displayName: string;           // "PL 5473/2025"
  
  // Casa Legislativa
  house: 'CAMARA' | 'SENADO';
  
  // Dados do Excel (baseline)
  shortSummary: string;          // Ementa resumida
  theme: string;                 // "Finanças", "Educação", etc.
  municipalImpact: string;       // Impacto central
  priority: 'ALTA' | 'MEDIA' | 'BAIXA';
  
  // Posicionamento FNP (FONTE DA VERDADE)
  fnpPosition: 'SUPPORT' | 'BLOCK' | 'WATCH' | 'NEUTRAL';
  
  // Dados de tramitação (Excel baseline)
  currentStatus: string;
  nextEvents: string;
  stakeholders: string;
  fnpActions: string;
  risks: string;
  
  // Dados enriquecidos da API (dados frios)
  apiData?: {
    camaraId?: string;
    senadoId?: string;
    fullText?: string;          // Texto integral da proposição
    fullEmenta?: string;         // Ementa completa oficial
    author?: string;             // Autor principal
    presentationDate?: Date;     // Data de apresentação
    regime?: string;             // Ordinário, Urgência, Prioridade
  };
  
  // Dados de Web Scraping (dados quentes)
  liveData?: {
    scrapedAt: Date;
    realStatus: string;          // Status real da página web
    lastMovement: string;        // Última movimentação
    isInUrgency: boolean;        // Se está em regime de urgência
    isInAgenda: boolean;         // Se está na pauta
    committee: string;           // Comissão atual
    rapporteur: string;          // Relator atual
  };
  
  // Análise de Risco (baseada em RICD)
  riskAnalysis?: {
    alertLevel: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
    riskFactors: string[];
    isUrgent: boolean;           // Art. 155 RICD detectado
    daysToVote?: number;         // Prazo estimado
    recommendation: string;      // Recomendação de ação
  };
  
  // Metadados
  createdAt: Date;
  updatedAt: Date;
  lastEnrichedAt?: Date;
  lastScrapedAt?: Date;
}
```

### **2.3. Mapeamento de "Posicionamento da FNP"**

```python
# Lógica de classificação correta
def classify_fnp_position(posicionamento: str) -> str:
    """
    ATENÇÃO: Esta é a FONTE DA VERDADE para classificação.
    Não usar a coluna "Prioridade FNP" isoladamente.
    """
    pos_lower = posicionamento.lower()
    
    # SUPPORT (Apoio)
    if any(word in pos_lower for word in ['apoio irrestrito', 'apoio', 'favorável', 'favoráveis']):
        return 'SUPPORT'
    
    # BLOCK (Barrar)
    if any(word in pos_lower for word in ['barrar', 'contrário', 'contra']):
        return 'BLOCK'
    
    # WATCH (Monitorar/Preocupação)
    if any(word in pos_lower for word in ['monitorar', 'preocupação']):
        return 'WATCH'
    
    # NEUTRAL (casos especiais)
    return 'NEUTRAL'
```

**Exemplos da Base:**

- Linha 2: `"Apoio irrestrito"` → **SUPPORT**
- Linha 23: `"Alta (BARRAR)"` → **BLOCK** (pela coluna Posicionamento, não pela Prioridade)
- Linha 37: `"Contrário (Inviabilidade fiscal)"` → **BLOCK**

---

## 🔄 3. ESTRATÉGIA HÍBRIDA: API + WEB SCRAPING

### **3.1. Dados Frios (API) - Cacheable**

**Fonte:** APIs oficiais Câmara/Senado  
**Frequência:** 1x/dia ou sob demanda  
**Custo:** Baixo (rate limiting respeitado)

**O que buscar:**

- ✅ ID da proposição (para referências)
- ✅ Texto integral da norma
- ✅ Ementa completa oficial
- ✅ Autor e data de apresentação
- ✅ Regime de tramitação (baseline)

**Endpoints:**

```javascript
// Câmara dos Deputados (API v2)
GET /api/v2/proposicoes?siglaTipo=PL&numero=5473&ano=2025
GET /api/v2/proposicoes/{id}

// Senado Federal
GET /dadosabertos/materia/busca/lista?sigla=PL&numero=5473&ano=2025
```

### **3.2. Dados Quentes (Web Scraping) - Real-time**

**Fonte:** Páginas web oficiais (HTML)  
**Frequência:** A cada consulta ou a cada 1h  
**Custo:** Médio (processamento CPU)

**O que extrair:**

- ✅ **Status REAL da tramitação** (página atualizada)
- ✅ **Última movimentação** (texto da última ação)
- ✅ **Situação atual** (em comissão, em plenário, etc.)
- ✅ **Pauta do dia** (se está na agenda de votação)
- ✅ **Relator atual** (pode mudar frequentemente)

**URLs para Scraping:**

```javascript
// Câmara
const camaraUrl = `https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=${id}`;

// Senado
const senadoUrl = `https://www25.senado.leg.br/web/atividade/materias/-/materia/${id}`;
```

**Ferramentas:**

- **BeautifulSoup4** (Python) - Parser HTML robusto
- **Cheerio** (Node.js) - Alternativa para Firebase Functions
- **Puppeteer** (se necessário JS rendering)

### **3.3. Justificativa da Estratégia Híbrida**

| Aspecto | API (Dados Frios) | Web Scraping (Dados Quentes) |
|---------|-------------------|------------------------------|
| **Velocidade** | Rápida (JSON) | Lenta (parsing HTML) |
| **Confiabilidade** | Alta (oficial) | Média (estrutura pode mudar) |
| **Atualidade** | Baixa (cache de horas) | Alta (tempo real) |
| **Custo** | Baixo | Médio |
| **Uso** | Dados estruturais | Status em tempo real |

**Conclusão:**

- Use **API** para dados estruturais e históricos
- Use **Web Scraping** para status críticos e tempo real
- Cache inteligente para otimizar custos

---

## 🚀 4. STACK TECNOLÓGICA - FIREBASE WEB APP

### **4.1. Backend (Firebase)**

**Firebase Services:**

| Serviço | Uso | Justificativa |
|---------|-----|---------------|
| **Firestore** | Database NoSQL | Queries rápidas, real-time |
| **Cloud Functions** | Backend logic | Enriquecimento, scraping, cron jobs |
| **Firebase Hosting** | Deploy do frontend | CDN global, SSL automático |
| **Cloud Scheduler** | Cron jobs | Atualização diária automática |
| **Firebase Auth** | Autenticação | Login FNP (email/password) |
| **Cloud Storage** | PDFs, relatórios | Backup de dados |

**Funções Planejadas:**

```typescript
// functions/src/index.ts

// 1. Enriquecimento via API (chamada diária)
export const enrichPropositions = functions
  .pubsub
  .schedule('0 6 * * *')  // 6h da manhã
  .onRun(async (context) => {
    // Busca proposições no Firestore
    // Consulta APIs Câmara/Senado
    // Atualiza campo apiData
  });

// 2. Web Scraping (chamada horária para críticas)
export const scrapeCriticalPropositions = functions
  .pubsub
  .schedule('0 * * * *')  // A cada hora
  .onRun(async (context) => {
    // Busca proposições com fnpPosition = BLOCK ou priority = ALTA
    // Scraping das páginas web
    // Atualiza campo liveData
  });

// 3. Análise de Risco (trigger em atualização)
export const analyzeRisk = functions
  .firestore
  .document('propositions/{propId}')
  .onUpdate(async (change, context) => {
    // Compara dados novos com RICD
    // Detecta urgência (Art. 155)
    // Calcula alertLevel
    // Atualiza riskAnalysis
  });

// 4. API REST para frontend
export const api = functions.https.onRequest(app);
```

### **4.2. Frontend - Recomendação: Next.js**

**Por que Next.js?**

✅ **SSR/SSG** - Melhor SEO e performance  
✅ **React** - Componentes reutilizáveis  
✅ **API Routes** - Backend integrado (opcional)  
✅ **TypeScript nativo** - Type safety  
✅ **Otimização automática** - Images, fonts, etc.  
✅ **Deploy Firebase simples** - Via Firebase Hosting

**Alternativa: React + Vite**

Se preferir mais leveza:

- ✅ **Vite** - Build ultra-rápido
- ✅ **React** - Framework familiar
- ❌ SSR - Precisa configurar manualmente

**Recomendação Final:** **Next.js 14+** (App Router)

### **4.3. Bibliotecas Frontend**

```json
{
  "dependencies": {
    "next": "^14.0.0",
    "react": "^18.0.0",
    "firebase": "^10.0.0",
    "firebase-admin": "^11.0.0",
    
    // UI/UX
    "tailwindcss": "^3.0.0",
    "@headlessui/react": "^1.7.0",
    "framer-motion": "^10.0.0",
    
    // Dados
    "swr": "^2.0.0",           // Data fetching com cache
    "react-query": "^3.39.0",   // Alternativa
    
    // Tabelas e Dashboards
    "@tanstack/react-table": "^8.0.0",
    "recharts": "^2.5.0",
    
    // Pesquisa e Filtros
    "fuse.js": "^6.6.0",
    
    // Notificações
    "react-hot-toast": "^2.4.0"
  }
}
```

### **4.4. Arquitetura de Pastas (Next.js)**

```
fnp-intel-web/
├── app/                        # Next.js 14 App Router
│   ├── (dashboard)/
│   │   ├── page.tsx           # Dashboard principal
│   │   ├── propositions/
│   │   │   ├── page.tsx       # Lista de proposições
│   │   │   └── [id]/
│   │   │       └── page.tsx   # Detalhe da proposição
│   │   └── analytics/
│   │       └── page.tsx       # Análises e gráficos
│   ├── api/                   # API Routes (opcional)
│   │   └── sync/
│   │       └── route.ts       # Trigger manual de sync
│   └── layout.tsx             # Layout global
│
├── components/
│   ├── PropositionCard.tsx
│   ├── AlertBadge.tsx
│   ├── FilterPanel.tsx
│   └── RiskAnalysisPanel.tsx
│
├── lib/
│   ├── firebase/
│   │   ├── config.ts          # Firebase config
│   │   ├── firestore.ts       # Firestore helpers
│   │   └── auth.ts            # Auth helpers
│   ├── api/
│   │   ├── camara.ts          # Câmara API client
│   │   └── senado.ts          # Senado API client
│   └── utils/
│       ├── classifyPosition.ts # Lógica de classificação
│       └── riskAnalysis.ts     # RICD rules
│
├── functions/                  # Firebase Functions (backend)
│   ├── src/
│   │   ├── index.ts
│   │   ├── enrichment.ts
│   │   ├── scraper.ts
│   │   └── riskAnalyzer.ts
│   └── package.json
│
├── public/
├── firebase.json
└── package.json
```

---

## 🎨 5. INTERFACE DO USUÁRIO - PROPOSTA

### **5.1. Dashboard Principal**

```
┌─────────────────────────────────────────────────────────────┐
│  FNP-Intel 🏛️                        [Filtros] [Exportar]   │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  📊 VISÃO GERAL                                              │
│  ┌──────────┬──────────┬──────────┬──────────┐              │
│  │ 🔴 BLOCK │ 🟢 SUPPORT│ 🟡 WATCH │ ⚪ TOTAL │              │
│  │    12    │     18    │     6    │    39   │              │
│  └──────────┴──────────┴──────────┴──────────┘              │
│                                                               │
│  🚨 ALERTAS CRÍTICOS (3)                                     │
│  ┌─────────────────────────────────────────────────────────┐│
│  │ 🔴 PL 5473/2025 - Em votação no Senado                  ││
│  │    Posicionamento: SUPPORT | Urgência detectada         ││
│  │    [Ver Detalhes]                                        ││
│  ├─────────────────────────────────────────────────────────┤│
│  │ 🔴 PLP 185/2024 - Aposentadoria ACS                     ││
│  │    Posicionamento: BLOCK | Impacto R$ 103bi             ││
│  │    [Ver Detalhes]                                        ││
│  └─────────────────────────────────────────────────────────┘│
│                                                               │
│  📋 TODAS AS PROPOSIÇÕES (39)                               │
│  [Filtros: Casa | Tema | Posicionamento | Prioridade]       │
│                                                               │
│  ┌─── Tabela com colunas: ─────────────────────────────────┐│
│  │ Proposição│Tema    │Posição│Status      │Alerta│Ações ││
│  ├───────────┼────────┼───────┼────────────┼──────┼──────┤│
│  │PL 5473/25 │Finanças│🟢SUPP │Plenário SF │🔴CRIT│[Ver] ││
│  │PEC 14/22  │Previd. │🟢SUPP │Comissão    │🟡MED │[Ver] ││
│  │PL 2531/21 │Educação│🔴BLOCK│Senado      │🔴HIGH│[Ver] ││
│  │...                                                       ││
│  └──────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────┘
```

### **5.2. Página de Detalhe da Proposição**

```
┌─────────────────────────────────────────────────────────────┐
│  ← Voltar | PL 5473/2025                                     │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  🏛️ PL 5473/2025 - Senado Federal                           │
│  "Cria fonte de compensação para perdas do IR..."            │
│                                                               │
│  ┌─────────────────────────────────────────────────────────┐│
│  │ POSICIONAMENTO FNP: 🟢 APOIO IRRESTRITO                 ││
│  │ Prioridade: ALTA | Tema: Finanças                       ││
│  │ Alerta: 🔴 CRITICAL                                      ││
│  └─────────────────────────────────────────────────────────┘│
│                                                               │
│  📊 STATUS EM TEMPO REAL (atualizado há 15min)              │
│  ┌─────────────────────────────────────────────────────────┐│
│  │ Local Atual: Plenário do Senado Federal                 ││
│  │ Regime: ⚡ Urgência (Art. 155 RICD)                      ││
│  │ Última Movimentação: 15/02/2026 - Incluído na pauta     ││
│  │ Relator: Sen. Eduardo Braga                             ││
│  └─────────────────────────────────────────────────────────┘│
│                                                               │
│  ⚠️ ANÁLISE DE RISCO                                         │
│  • Regime de Urgência detectado (Art. 155 RICD)             │
│  • Incluído na pauta - votação iminente                     │
│  • Impacto: R$ 4,8 bi no FPM (POSITIVO)                     │
│                                                               │
│  📝 DETALHES                                                 │
│  [Aba: Ementa] [Aba: Tramitação] [Aba: Documentos]         │
│                                                               │
│  🎯 AÇÕES FNP                                                │
│  "Melo participou das negociações."                          │
│                                                               │
│  [Exportar PDF] [Compartilhar] [Adicionar Nota]             │
└─────────────────────────────────────────────────────────────┘
```

---

## 📈 6. FLUXO DE DADOS COMPLETO

```
┌──────────────────┐
│  Excel (Fonte)   │
│  39 proposições  │
└────────┬─────────┘
         │
         ↓
┌────────────────────┐
│ Firebase Function  │
│ (Initial Import)   │
└────────┬───────────┘
         │
         ↓
┌────────────────────────────────┐
│  Firestore Collection          │
│  "propositions" (39 docs)      │
│  - Dados baseline do Excel     │
│  - fnpPosition classificado    │
└────────┬──────────┬────────────┘
         │          │
         ↓          ↓
    ┌───────┐  ┌──────────┐
    │  API  │  │ Scraper  │
    │ Câmara│  │  BeautifulSoup │
    │Senado │  │          │
    └───┬───┘  └────┬─────┘
        │           │
        ↓           ↓
   [apiData]   [liveData]
        │           │
        └─────┬─────┘
              ↓
        ┌──────────────┐
        │ Risk Analyzer │
        │ (RICD Rules)  │
        └──────┬────────┘
               ↓
         [riskAnalysis]
               ↓
        ┌──────────────┐
        │  Next.js App │
        │  (Frontend)   │
        └──────┬───────┘
               ↓
         👤 Usuário FNP
```

---

## 🔐 7. SEGURANÇA E AUTENTICAÇÃO

### **7.1. Firebase Auth**

```javascript
// Níveis de acesso
const userRoles = {
  ADMIN: 'admin',      // Gestão FNP (full access)
  ANALYST: 'analyst',  // Analistas técnicos (read + comment)
  VIEWER: 'viewer'     // Consulta apenas (read-only)
};

// Firestore Rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /propositions/{propId} {
      // Leitura: qualquer usuário autenticado
      allow read: if request.auth != null;
      
      // Escrita: apenas admins
      allow write: if request.auth != null 
                   && get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
  }
}
```

---

## ✅ 8. CONFIRMAÇÃO DE ENTENDIMENTO

### **8.1. Dados Corretamente Compreendidos**

✅ **39 proposições** (não 15)  
✅ **Coluna "Posicionamento da FNP"** é a fonte da verdade  
✅ Classificação: SUPPORT / BLOCK / WATCH / NEUTRAL  
✅ Mapeamento completo Excel → Firestore schema  

### **8.2. Estratégia Híbrida Confirmada**

✅ **API** para dados frios (ID, ementa, autor)  
✅ **Web Scraping** para dados quentes (status real, pauta)  
✅ **BeautifulSoup** ou **Cheerio** para parsing HTML  
✅ Cache inteligente para otimizar custos  

### **8.3. Stack Web Confirmada**

✅ **Firebase** (Firestore + Functions + Hosting)  
✅ **Next.js 14** com App Router (recomendação)  
✅ **TypeScript** para type safety  
✅ **Tailwind CSS** para UI moderna  

---

## 🚀 PRÓXIMOS PASSOS

### **Fase 4: Estrutura Base do Projeto**

1. ✅ Inicializar projeto Next.js
2. ✅ Configurar Firebase (web + functions)
3. ✅ Criar schema Firestore
4. ✅ Implementar importador inicial (Excel → Firestore)

### **Fase 5: Backend (Functions)**

1. ✅ API enrichment (Câmara/Senado)
2. ✅ Web Scraper (BeautifulSoup em Python ou Cheerio em Node)
3. ✅ Risk Analyzer (RICD rules)
4. ✅ Cron jobs (Cloud Scheduler)

### **Fase 6: Frontend (Next.js)**

1. ✅ Dashboard principal
2. ✅ Lista de proposições com filtros
3. ✅ Página de detalhe
4. ✅ Análise de riscos visual

### **Fase 7: Deploy e Monitoramento**

1. ✅ Deploy no Firebase Hosting
2. ✅ Configurar domínio customizado
3. ✅ Monitoramento de erros (Sentry)
4. ✅ Analytics (Google Analytics)

---

## 📚 REFERÊNCIAS DA BASE DE CONHECIMENTO

### **PDFs Indexados:**

1. ✅ `Manual Dados Abertos Câmara_Senado Vibecoding.pdf` - APIs v2
2. ✅ `RICD atualizado ate RCD 16-2025.pdf` - Art. 155 (Urgência), Art. 151 (Prioridade)
3. ✅ `RISF Volume 1.pdf` - Regimento Senado
4. ✅ `Tratado de Hermenêutica Legislativa Digital.docx` - Web Scraping vs API

### **Dados Analisados:**

1. ✅ `Legislativo - Monitoramento - Prioridades.csv` - 39 proposições
2. ✅ Todas as colunas mapeadas para Firestore
3. ✅ Lógica de classificação de "Posicionamento" implementada

---

**✅ RELATÓRIO COMPLETO - AGUARDANDO APROVAÇÃO PARA INICIAR FASE 4**

---

**Engenheiro FNPLEG**  
*Especialista em Arquitetura de Sistemas Legislativos*
