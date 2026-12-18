# Planejamento Estratégico Grupo Maxx

Sistema web próprio de **Planejamento Estratégico, Orçamento, Fluxo de Caixa, OKRs e Forecast vs Realizado** com motor financeiro determinístico em Python, camada de IA plugável e banco **PostgreSQL** estruturado para conexão nativa no **Power BI**.

---

## 1. Subir no Servidor Linux via Docker (Acesso por IP)

Pré-requisitos no servidor Linux: `docker` e `docker compose`.

```bash
# 1. Acesse a pasta do projeto no servidor Linux
cd planejamento-estrategico-grupo-maxx

# 2. Crie o arquivo de configuração
cp .env.example .env
nano .env   # Ajuste POSTGRES_PASSWORD, JWT_SECRET e APP_PORT (padrão 8080)

# 3. Suba todos os serviços (PostgreSQL + FastAPI + Frontend Nginx)
docker compose up -d --build
```

Depois de subir, qualquer pessoa na rede local acessa pelo navegador usando o IP do servidor Linux:

```
http://<IP-DO-SERVIDOR-LINUX>:8080
```

> **Firewall Linux (UFW):** se necessário, libere a porta web (e a `5432` apenas para a rede interna do Power BI):
> ```bash
> sudo ufw allow 8080/tcp
> sudo ufw allow from 192.168.0.0/16 to any port 5432 proto tcp
> ```

---

## 2. Conectar o Power BI ao PostgreSQL

A aplicação materializa automaticamente todas as tabelas fato e cria as views do schema **`analytics`** no PostgreSQL:

- **Servidor:** `<IP-DO-SERVIDOR-LINUX>:5432`
- **Banco de dados:** `grupo_maxx_plan`
- **Views prontas no schema `analytics`:**
  - `analytics.vw_resumo_executivo` — 1 linha por empresa/ano (receita base, meta, orçado, EBITDA, margem, menor caixa, pendências).
  - `analytics.vw_dre_orcada_completa` — DRE mensal (15 linhas × 12 meses) do snapshot ativo.
  - `analytics.vw_fluxo_caixa_mensal` — Fluxo de Caixa mensal (12 linhas × 12 meses) + gatilho de contingência.
  - `analytics.vw_dre_orcado_vs_realizado` — Orçado × Realizado × Desvio × Semáforo + Forecast Reprojetado.
  - `analytics.vw_okrs_5w2h_carga` — Ações 5W2H, custos e pontuação ICE por responsável.

---

## 3. Ativar a Camada de IA Plugável (Opcional)

Por padrão (`AI_PROVIDER=none`), o sistema funciona **100% offline e sem custo**, com glossário financeiro e análise determinística. Para plugar um modelo generativo, edite o `.env` e reinicie o container da API (`docker compose up -d api`):

- **Ollama local no servidor Linux (privacidade total):**
  ```env
  AI_PROVIDER=ollama
  AI_MODEL=llama3.1
  OLLAMA_BASE_URL=http://host.docker.internal:11434
  ```
- **Google Gemini:**
  ```env
  AI_PROVIDER=gemini
  AI_MODEL=gemini-2.0-flash
  AI_API_KEY=sua_chave_aqui
  ```
- **OpenAI:**
  ```env
  AI_PROVIDER=openai
  AI_MODEL=gpt-4o-mini
  AI_API_KEY=sua_chave_aqui
  ```

---

## 4. Backup Automático do PostgreSQL no Linux

```bash
docker exec grupomaxx-plan-db pg_dump -U maxx_admin grupo_maxx_plan > backup_maxx_$(date +%F).sql
```
