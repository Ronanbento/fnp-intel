# 📊 Camada de Ingestão Excel - FNP-Intel

## 🎯 Visão Geral

A **Camada de Ingestão Excel** é responsável por carregar, parsear e validar dados do arquivo consolidado de monitoramento legislativo.

**Arquivo-fonte:**

```
C:\Users\Ronan\Desktop\app\API CONGRESSO\Legislativo - Monitoramento.xlsx
```

---

## 📁 Arquivos Criados

### **1. `src/models/domain.py`** - Modelos de Domínio

Define as entidades de negócio com validação Pydantic:

#### **Classes Principais:**

| Classe | Descrição |
|--------|-----------|
| `ProposicaoMonitorada` | Modelo principal de uma proposição |
| `PrioridadeEnum` | Níveis: ALTA, MEDIA, BAIXA, BARRAR |
| `CasaLegislativa` | Câmara ou Senado |

#### **Exemplo de Uso:**

```python
from src.models import ProposicaoMonitorada, PrioridadeEnum

prop = ProposicaoMonitorada(
    sigla="PL",
    numero=5473,
    ano=2025,
    prioridade=PrioridadeEnum.ALTA,
    impacto_municipal="Afeta receitas municipais",
    casa="camara"
)

print(prop.identificador)  # "PL 5473/2025"
print(prop.eh_prioritaria)  # True
```

---

### **2. `src/services/loader.py`** - Carregador Excel

Classe `ExcelDataLoader` com lógica robusta de ingestão.

#### **Características:**

✅ **Detecção Automática de Aba**

- Procura por abas com nomes: "Prioridades", "Monitoramento", etc.
- Fallback para primeira aba se necessário

✅ **Parser de Proposições via Regex**

```python
PROPOSICAO_REGEX = r'^([A-Z]{2,10})\s*(\d+)\s*/\s*(\d{4})$'
# Aceita: "PL 5473/2025", "PEC 123/2024", etc.
```

✅ **Mapeamento Inteligente de Colunas**

- Busca por palavras-chave nas colunas
- Campos obrigatórios: Proposição, Impacto, Prioridade
- Campos opcionais: Casa, Autor, Ementa, Observações

✅ **Tratamento de Erros**

- Arquivo aberto em outro programa → `PermissionError`
- Células vazias/NaN → Skip silencioso
- Formato inválido → Log de warning + skip
- Validação Pydantic → Coleta erros sem parar execução

---

## 🚀 Uso Rápido

### **Opção 1: Usando Caminho Padrão**

```python
from src.services import ExcelDataLoader

# Carrega do caminho padrão
loader = ExcelDataLoader.from_default_path()
proposicoes = loader.load_monitored_items()

print(f"Carregadas {len(proposicoes)} proposições")
```

### **Opção 2: Caminho Customizado**

```python
loader = ExcelDataLoader("caminho/para/planilha.xlsx")
proposicoes = loader.load_monitored_items()
```

### **Opção 3: Script de Teste Pronto**

```bash
python teste_excel_loader.py
```

---

## 📊 Estrutura Esperada do Excel

### **Nome da Aba:**

Qualquer uma contendo: `Prioridades`, `Monitoramento`, `Proposições`, etc.

### **Colunas Obrigatórias:**

| Coluna | Palavras-chave aceitas | Exemplo |
|--------|------------------------|---------|
| **Proposição** | "Proposição", "Proposicao", "Prop" | `PL 5473/2025` |
| **Impacto** | "Impacto", "Descrição", "Resumo" | `Afeta IPTU municipal` |
| **Prioridade** | "Prioridade", "Priority", "Nivel" | `ALTA`, `BARRAR` |

### **Colunas Opcionais:**

| Coluna | Palavras-chave aceitas | Exemplo |
|--------|------------------------|---------|
| **Casa** | "Local", "Casa", "Origem" | `Câmara`, `Senado` |
| **Autor** | "Autor", "Autoria" | `Dep. Fulano` |
| **Ementa** | "Ementa", "Sumário" | `Altera Lei X...` |
| **Observações** | "Observações", "Obs", "Notas" | `Acompanhar urgência` |

---

## 🎨 Recursos Avançados

### **1. Normalização Automática de Prioridade**

O sistema aceita múltiplas variações:

| Input Excel | Enum Resultante |
|-------------|-----------------|
| `ALTA`, `Alta`, `CRÍTICA` | `PrioridadeEnum.ALTA` |
| `MEDIA`, `Média`, `MÉDIO` | `PrioridadeEnum.MEDIA` |
| `BAIXA`, `Baixo` | `PrioridadeEnum.BAIXA` |
| `BARRAR`, `BLOQUEAR` | `PrioridadeEnum.BARRAR` |

### **2. Propriedades Computadas**

```python
prop = ProposicaoMonitorada(...)

# Identificador completo
prop.identificador  # "PL 5473/2025"

# URL-safe
prop.identificador_url_safe  # "PL-5473-2025"

# Flags booleanas
prop.eh_prioritaria  # True se ALTA ou BARRAR
prop.deve_barrar     # True se BARRAR
```

### **3. Export JSON**

```python
prop_dict = proposicao.to_dict()
# Retorna dict com todos os campos + propriedades computadas

import json
print(json.dumps(prop_dict, indent=2, ensure_ascii=False))
```

---

## 🛡️ Tratamento de Erros

### **Cenário 1: Arquivo Aberto no Excel**

```python
try:
    loader = ExcelDataLoader(path)
    items = loader.load_monitored_items()
except PermissionError:
    print("❌ Feche o Excel e tente novamente!")
```

### **Cenário 2: Colunas Faltando**

```python
try:
    items = loader.load_monitored_items()
except ExcelLoadError as e:
    print(f"Erro: {e}")
    # Ex: "Colunas obrigatórias não encontradas: ['proposicao']"
```

### **Cenário 3: Proposições Inválidas**

- Células vazias → **Skipadas silenciosamente**
- Formato inválido → **Log de warning + skip**
- Erro de validação → **Log de erro + skip**

**Resultado:** Lista contém apenas proposições **válidas**.

---

## 📈 Exemplo de Saída

Ao executar `teste_excel_loader.py`:

```
======================================================================
FNP-INTEL - TESTE DO CARREGADOR EXCEL
======================================================================

📁 Arquivo: C:\Users\Ronan\Desktop\app\API CONGRESSO\Legislativo - Monitoramento.xlsx
   Existe: ✓ SIM

📥 Inicializando carregador...
🔄 Carregando proposições do Excel...

======================================================================
📊 ESTATÍSTICAS DE CARREGAMENTO
======================================================================

Total de proposições carregadas: 15

📌 Por Prioridade:
   ALTA    :   8 proposições
   BARRAR  :   3 proposições
   MEDIA   :   2 proposições
   BAIXA   :   2 proposições

🏛️ Por Casa Legislativa:
   Câmara :  12 proposições
   Senado :   3 proposições

======================================================================
🔥 PROPOSIÇÕES PRIORITÁRIAS (ALTA ou BARRAR)
======================================================================

⚠️ 1. PL 5473/2025
   Prioridade: ALTA
   Casa: CAMARA
   Impacto: Afeta diretamente as receitas municipais do ISS...
   Autor: Dep. Fulano de Tal

🚫 2. PEC 45/2024
   Prioridade: BARRAR
   Casa: SENADO
   Impacto: Reduz autonomia financeira dos municípios...

✅ CARREGAMENTO CONCLUÍDO COM SUCESSO!
```

---

## 🔧 Configuração

### **Dependências Necessárias:**

```bash
pip install pandas openpyxl pydantic
```

### **Caminho Padrão do Excel:**

Definido em `loader.py`:

```python
default_path = Path(
    r"C:\Users\Ronan\Desktop\app\API CONGRESSO\Legislativo - Monitoramento.xlsx"
)
```

Para alterar, edite a classe ou passe caminho customizado no construtor.

---

## 🧪 Testes

### **Validar Regex de Proposição:**

```python
from src.services.loader import ExcelDataLoader

loader = ExcelDataLoader("dummy.xlsx")

# Testes
assert loader._parse_proposicao_string("PL 5473/2025") == ("PL", 5473, 2025)
assert loader._parse_proposicao_string("PEC 123/2024") == ("PEC", 123, 2024)
assert loader._parse_proposicao_string("INVALID") is None
assert loader._parse_proposicao_string("") is None
```

### **Validar Normalização de Prioridade:**

```python
from src.models import PrioridadeEnum

assert PrioridadeEnum.from_string("ALTA") == PrioridadeEnum.ALTA
assert PrioridadeEnum.from_string("BARRAR") == PrioridadeEnum.BARRAR
assert PrioridadeEnum.from_string("BLOQUEAR") == PrioridadeEnum.BARRAR
assert PrioridadeEnum.from_string("MÉDIA") == PrioridadeEnum.MEDIA
```

---

## 📚 Próximos Passos

1. ✅ **Cache de proposições** (evitar recarregar Excel toda hora)
2. ✅ **Sincronização com APIs** (enriquecer dados do Excel)
3. ✅ **Detecção de mudanças** (diff entre cargas)
4. ✅ **Export para outros formatos** (JSON, CSV, SQLite)

---

## 🎓 Arquitetura

```
Excel (fonte verdade)
      ↓
ExcelDataLoader (parser + validação)
      ↓
List[ProposicaoMonitorada] (objetos validados)
      ↓
LegislativeClient (enriquecimento via API)
      ↓
Database/Cache (persistência)
```

---

**✅ Camada de Ingestão Excel Implementada com Sucesso!**

Código robusto, testável e pronto para produção. 🚀
