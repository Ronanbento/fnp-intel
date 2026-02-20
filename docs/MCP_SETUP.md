# 🔌 Configuração do Servidor MCP - Senado Federal

## 📋 Visão Geral

O **Model Context Protocol (MCP)** permite que o Antigravity se conecte diretamente aos dados abertos do Senado Federal através de um servidor MCP especializado.

**Servidor Recomendado:** `sidneybissoli-senado-br-mcp`

---

## 🎯 O Que é MCP?

MCP (Model Context Protocol) é um protocolo que permite:

- ✅ Acesso direto a APIs sem código intermediário
- ✅ Contexto automático de dados legislativos
- ✅ Queries otimizadas por IA
- ✅ Sincronização em tempo real

---

## 📦 Servidor: sidneybissoli-senado-br-mcp

### **Informações do Servidor**

| Campo | Valor |
|-------|-------|
| **Nome** | Senado Federal BR - MCP Server |
| **Autor** | Sidney Bissoli |
| **Repositório** | [GitHub - sidneybissoli/senado-br-mcp](https://github.com/sidneybissoli/senado-br-mcp) |
| **Protocolo** | MCP (Model Context Protocol) |
| **Dados** | API Dados Abertos do Senado Federal |

### **Capacidades**

O servidor MCP do Senado fornece acesso a:

- 📜 Proposições legislativas (PLs, PECs, MPVs, etc.)
- 👤 Senadores (biografia, mandatos, votações)
- 🗳️ Votações nominais e simbólicas
- 📊 Tramitação de matérias
- 📅 Agenda de sessões e reuniões
- 📝 Autógrafos e sanções

---

## 🔧 Como Conectar Manualmente

### **Passo 1: Abrir Configurações do Antigravity**

1. No VS Code com Antigravity, pressione: `Ctrl + Shift + P` (Windows) ou `Cmd + Shift + P` (Mac)
2. Digite: `Antigravity: Configure MCP Servers`
3. Ou acesse: **Settings → Antigravity → MCP Servers**

---

### **Passo 2: Adicionar o Servidor do Senado**

Adicione a seguinte configuração JSON:

```json
{
  "mcpServers": {
    "senado-br": {
      "command": "npx",
      "args": [
        "-y",
        "@sidneybissoli/senado-br-mcp"
      ],
      "metadata": {
        "name": "Senado Federal Brasil",
        "description": "Acesso aos Dados Abertos do Senado Federal",
        "version": "1.0.0",
        "capabilities": [
          "proposicoes",
          "senadores",
          "votacoes",
          "tramitacao"
        ]
      }
    }
  }
}
```

**Caminho do arquivo de configuração:**

- Windows: `%APPDATA%\Code\User\globalStorage\google.antigravity\mcp_config.json`
- macOS: `~/Library/Application Support/Code/User/globalStorage/google.antigravity/mcp_config.json`
- Linux: `~/.config/Code/User/globalStorage/google.antigravity/mcp_config.json`

---

### **Passo 3: Instalar o Servidor via NPM (Alternativa)**

Se preferir instalação local:

```bash
npm install -g @sidneybissoli/senado-br-mcp
```

Depois configure:

```json
{
  "mcpServers": {
    "senado-br": {
      "command": "senado-br-mcp",
      "args": ["--port", "3000"]
    }
  }
}
```

---

### **Passo 4: Verificar Conexão**

1. Reinicie o VS Code
2. Abra um chat do Antigravity
3. Digite: `@senado-br Listar senadores ativos`
4. Se a conexão estiver OK, você verá dados do Senado

---

## 🔍 Exemplos de Uso

Uma vez conectado, você pode fazer queries como:

```
Você: @senado-br Buscar todas as PECs de 2025

Você: @senado-br Mostrar votações do Senador X

Você: @senado-br Tramitação da PEC 45/2019

Você: @senado-br Agenda de sessões desta semana
```

---

## 🛠️ Solução de Problemas

### **Erro: "Servidor MCP não responde"**

1. Verifique se o Node.js está instalado:

   ```bash
   node --version
   npm --version
   ```

2. Se não estiver, instale: [nodejs.org](https://nodejs.org/)

3. Teste o servidor manualmente:

   ```bash
   npx -y @sidneybissoli/senado-br-mcp
   ```

### **Erro: "Comando não encontrado"**

Certifique-se de que `npx` está no PATH:

```bash
where npx   # Windows
which npx   # Linux/Mac
```

### **Erro: "Timeout ao conectar"**

- Verifique sua conexão de internet
- Firewall pode estar bloqueando
- Tente aumentar o timeout na configuração MCP

---

## 📚 Recursos Adicionais

### **Links Úteis**

| Recurso | URL |
|---------|-----|
| GitHub do Servidor | <https://github.com/sidneybissoli/senado-br-mcp> |
| Documentação MCP | <https://modelcontextprotocol.io/> |
| API Senado | <https://legis.senado.leg.br/dadosabertos/> |
| NPM Package | <https://www.npmjs.com/package/@sidneybissoli/senado-br-mcp> |

### **Pré-requisitos**

- ✅ Node.js 18+ instalado
- ✅ NPM ou Yarn
- ✅ VS Code com extensão Antigravity
- ✅ Conexão de internet ativa

---

## 🔐 Segurança e Privacidade

### **Rate Limiting**

O servidor MCP respeita os limites da API do Senado:

- **Máximo:** 10 requisições/segundo
- **Recomendado:** 5 requisições/segundo
- **Retry automático:** Em caso de HTTP 429

### **Dados Públicos**

Todos os dados acessados pelo MCP são **públicos** e fornecidos pela API oficial do Senado Federal.

Nenhuma autenticação ou credencial é necessária.

---

## 🚀 Próximos Passos

Após conectar o servidor MCP:

1. ✅ Teste queries básicas (`@senado-br ...`)
2. ✅ Integre com o FNP-Intel loader
3. ✅ Crie automações de monitoramento
4. ✅ Configure alertas em tempo real

---

## 📝 Template de Configuração Completa

Salve este arquivo como `.antigravity/mcp_config.json` (se suportado):

```json
{
  "mcpServers": {
    "senado-br": {
      "command": "npx",
      "args": ["-y", "@sidneybissoli/senado-br-mcp"],
      "metadata": {
        "name": "Senado Federal Brasil",
        "description": "Dados Abertos do Senado",
        "version": "1.0.0",
        "source": "https://github.com/sidneybissoli/senado-br-mcp",
        "capabilities": [
          "proposicoes",
          "senadores", 
          "votacoes",
          "tramitacao",
          "sessoes"
        ],
        "rateLimit": {
          "maxRequestsPerSecond": 10,
          "retryOnLimit": true
        }
      },
      "env": {
        "NODE_ENV": "production",
        "LOG_LEVEL": "info"
      }
    }
  },
  "globalSettings": {
    "timeout": 30000,
    "retries": 3,
    "cache": {
      "enabled": true,
      "ttl": 3600
    }
  }
}
```

---

**✅ Servidor MCP do Senado pronto para conexão!**

Siga os passos acima para ativar o acesso direto aos dados do Senado no seu ambiente Antigravity. 🚀
