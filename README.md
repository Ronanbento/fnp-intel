# 🏛️ FNP-Intel - Motor de Conexão

## 📋 Resumo do Sistema

**Motor de Conexão Profissional** para as APIs de Dados Abertos da Câmara dos Deputados e do Senado Federal.

### ✅ Características Implementadas

#### 🔒 **1. Rate Limiting com Semaphore**
```python
# Semaphore físico impede ultrapassar 10 req/s
self._semaphore = asyncio.Semaphore(rate_limit)
```
- **Câmara:** 10 requisições/segundo
- **Senado:** 10 requisições/segundo (limite oficial)
- ✅ **Proteção contra banimento automático**

#### 🔄 **2. Retry com Exponential Backoff (Tenacity)**
```python
@retry(
    stop=stop_after_attempt(MAX_RETRIES),
    wait=wait_exponential(multiplier=1, min=2, max=10),
    retry=retry_if_exception_type((HTTPRetryableError, ...)),
)
```
- ✅ **Retenta:** 429 (Too Many Requests), 5xx (Server Errors)
- ❌ **NÃO retenta:** 400 (Bad Request), 404 (Not Found)
- ⏱️ **Backoff:** 2s → 4s → 8s (exponencial)

#### 🔌 **3. Keep-Alive de Conexões TCP**
```python
httpx.AsyncClient(
    limits=httpx.Limits(
        max_keepalive_connections=20,
        max_connections=50,
        keepalive_expiry=30.0
    )
)
```
- ✅ Reutiliza conexões TCP para melhor performance
- ✅ Pool de até 50 conexões simultâneas

#### 🎯 **4. Padrão Singleton + Context Manager**
```python
async with LegislativeClient.for_camara() as client:
    data = await client.fetch_json("/deputados")
```
- ✅ Uma instância por casa legislativa (singleton)
- ✅ Gerenciamento automático de recursos (`async with`)

---

## 🚀 Instalação

```bash
# 1. Instalar dependências
pip install -r requirements.txt

# Ou instalar apenas as essenciais:
pip install httpx tenacity
```

---

## 📖 Uso Básico

### **Exemplo 1: Buscar Deputados**
```python
import asyncio
from src.core import camara_client

async def main():
    async with camara_client() as client:
        # Buscar lista de deputados
        deputados = await client.fetch_json("/deputados", params={"itens": 10})
        
        for dep in deputados['dados']:
            print(f"{dep['nome']} - {dep['siglaPartido']}/{dep['siglaUf']}")

asyncio.run(main())
```

### **Exemplo 2: Requisições Simultâneas (Seguras)**
```python
async def buscar_multiplas_paginas():
    async with camara_client() as client:
        # 20 requisições simultâneas - o semaphore garante rate limiting
        tasks = [
            client.fetch_json("/deputados", {"pagina": i}) 
            for i in range(1, 21)
        ]
        
        resultados = await asyncio.gather(*tasks)
        print(f"Total de páginas buscadas: {len(resultados)}")
```

### **Exemplo 3: Tratamento de Erros**
```python
from src.core import HTTPNonRetryableError, HTTPRetryableError

async def buscar_com_tratamento():
    async with camara_client() as client:
        try:
            data = await client.fetch_json("/deputados/999999999")
        except HTTPNonRetryableError as e:
            print(f"Erro permanente: {e.status_code}")
        except HTTPRetryableError as e:
            print(f"Erro após retries: {e.status_code}")
```

---

## 🧪 Testar o Sistema

Execute o script de exemplos:

```bash
python exemplos_uso.py
```

Saída esperada:
```
============================================================
EXEMPLO: Consultando deputados da Câmara
============================================================

1. Buscando lista de deputados (primeira página)...
Total de deputados encontrados: 5
  - Deputy Name (PARTY/UF)
  ...

============================================================
EXEMPLO: 20 requisições simultâneas com rate limiting
============================================================

Resultados:
  ✓ Sucessos: 20
  ✗ Erros: 0
  ⏱ Tempo total: 2.34s
  📊 Taxa média: 8.55 req/s
```

---

## 🛡️ Por que este código é sua "Credencial de Segurança"?

### ❌ **SEM este cliente:**
```python
# PERIGO: Código ingênuo
import requests
tasks = [requests.get(f"https://api.camara/deputados?pagina={i}") for i in range(100)]
# ☠️ BANIDO EM MENOS DE 1 MINUTO
```

### ✅ **COM este cliente:**
```python
# SEGURO: Rate limiting automático
async with camara_client() as client:
    tasks = [client.fetch_json("/deputados", {"pagina": i}) for i in range(100)]
    await asyncio.gather(*tasks)
# ✅ Respeitando limites, com retry inteligente
```

---

## 📁 Estrutura do Projeto

```
API CONGRESSO/
├── src/
│   ├── config/
│   │   ├── constants.py      # ⭐ URLs, rate limits, headers
│   │   └── __init__.py
│   ├── core/
│   │   ├── client.py          # ⭐ LegislativeClient (Motor de Conexão)
│   │   └── __init__.py
│   └── models/
│       └── __init__.py
├── logs/
├── exemplos_uso.py            # 📘 Exemplos práticos
├── requirements.txt           # 📦 Dependências
└── README.md                  # 📖 Esta documentação
```

---

## 🔍 Detalhes Técnicos

### **Classe Principal: `LegislativeClient`**

| Método | Descrição |
|--------|-----------|
| `for_camara()` | Retorna singleton para Câmara |
| `for_senado()` | Retorna singleton para Senado |
| `fetch_json(endpoint, params)` | GET → JSON |
| `fetch_text(endpoint, params)` | GET → Texto |
| `fetch_bytes(endpoint, params)` | GET → Bytes (PDFs) |
| `close_all()` | Fecha todas as instâncias |

### **Exceções Customizadas**

| Exceção | Quando ocorre |
|---------|---------------|
| `HTTPRetryableError` | 429, 5xx (com retry automático) |
| `HTTPNonRetryableError` | 400, 404 (sem retry) |

### **Configurações (constants.py)**

| Constante | Valor |
|-----------|-------|
| `CAMARA_BASE_URL` | `https://dadosabertos.camara.leg.br/api/v2` |
| `SENADO_BASE_URL` | `https://legis.senado.leg.br/dadosabertos` |
| `CAMARA_RATE_LIMIT` | 10 req/s |
| `SENADO_RATE_LIMIT` | 10 req/s |
| `MAX_RETRIES` | 3 tentativas |
| `REQUEST_TIMEOUT` | 30 segundos |

---

## 📚 Próximos Passos

1. ✅ **Implementar modelos Pydantic** (`src/models/`)
2. ✅ **Criar serviços de negócio** (Deputados, Proposições, etc.)
3. ✅ **Adicionar cache Redis** para respostas frequentes
4. ✅ **Implementar logging estruturado** (JSON logs)

---

## 🤝 Contribuindo

Este projeto foi criado seguindo as melhores práticas de:
- ✅ Type hints (Python 3.10+)
- ✅ Docstrings completas
- ✅ Async/await nativo
- ✅ Tratamento de erros robusto
- ✅ Código limpo e testável

---

## 📄 Licença

FNP-Intel - Sistema de Inteligência para Dados Abertos  
© 2026 - Desenvolvido com ❤️ para o Congresso Nacional
