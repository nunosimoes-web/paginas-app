-- T06/T11 (datalimite.pt): pedidos de orçamento, avisos e ajuda paga. Só acrescenta uma tabela nova.
-- is_test=1 para endereços +teste. Rollback: DROP TABLE pedidos;
CREATE TABLE IF NOT EXISTS pedidos (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 kind TEXT NOT NULL CHECK(kind IN ('orcamento_limpeza','lembrete_pu','ajuda_paga_pu')),
 email TEXT NOT NULL,
 concelho TEXT,
 area TEXT,
 msg TEXT,
 page TEXT,
 ref TEXT,
 utm_source TEXT, utm_medium TEXT, utm_campaign TEXT, utm_content TEXT,
 preco_mostrado TEXT,
 consent_at TEXT NOT NULL,
 is_test INTEGER NOT NULL DEFAULT 0 CHECK(is_test IN (0,1)),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS pedidos_kind_email ON pedidos(kind, email);
CREATE INDEX IF NOT EXISTS pedidos_sinal ON pedidos(kind, is_test, created_at);
