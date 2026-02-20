---
description: registrar sessão de trabalho no log de conversas do projeto
---

// turbo-all

## Objetivo

Ao **iniciar qualquer sessão** ou quando o usuário pedir `/log-session`, registrar todo o trabalho feito no arquivo `session_log.txt` na raiz do projeto.

## Quando executar

Execute este workflow:

1. **Ao fim de qualquer tarefa significativa** — após `notify_user` com entrega de código
2. **Quando o usuário pedir** `/log-session`
3. **Ao iniciar uma nova sessão** — consultar os logs anteriores para contexto

## Formato de entrada no log

Cada entrada deve ser adicionada ao **início** do arquivo `session_log.txt`, usando este template:

```
================================================================================
SESSÃO: <data e hora local no formato YYYY-MM-DD HH:MM>
CONVERSA ID: <conversation-id atual>
TAREFA: <nome da tarefa / TaskName>
================================================================================

### CONTEXTO / OBJETIVO
<O que o usuário pediu, em suas próprias palavras>

### DECISÕES E RACIOCÍNIO
<Por que você fez as escolhas que fez — arquitetura, design, abordagem>

### O QUE FOI FEITO
<Lista detalhada de cada arquivo criado/modificado com descrição do que mudou>

### CÓDIGO RELEVANTE / TRECHOS-CHAVE
<Quaisquer snippets importantes, decisões de tipagem, interfaces criadas>

### PROBLEMAS ENCONTRADOS E SOLUÇÕES
<Bugs, erros de compilação, limitações — e como foram resolvidos>

### PRÓXIMOS PASSOS
<O que ficou pendente ou foi identificado para a próxima sessão>

### PROMPTS DO USUÁRIO (nesta sessão)
<Transcrição fiel dos pedidos do usuário nesta sessão, em ordem cronológica>

---
```

## Passos

1. Ler o conteúdo atual do `session_log.txt` (se existir)
2. Compor a nova entrada com base no histórico da sessão atual
3. Escrever a nova entrada no **topo** do arquivo (as mais recentes primeiro)
4. Confirmar para o usuário que o log foi atualizado
