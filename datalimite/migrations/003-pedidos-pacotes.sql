-- T05 (mapa de resíduos, MIRR): a tabela pedidos passa a aceitar o pedido de um pacote (A/B) com nome, empresa e teste.
-- O SQLite não deixa alterar um CHECK, por isso a tabela é refeita. NÃO apaga dados:
--   a tabela antiga fica guardada como pedidos_v1_20261227 e todas as linhas são copiadas para a nova.
-- Antes de aplicar: exportar a base (backup). Rollback (repõe o estado anterior):
--   DROP TABLE pedidos; ALTER TABLE pedidos_v1_20261227 RENAME TO pedidos;
--   CREATE UNIQUE INDEX pedidos_kind_email ON pedidos(kind, email); CREATE INDEX pedidos_sinal ON pedidos(kind, is_test, created_at);
DROP INDEX IF EXISTS pedidos_kind_email;
DROP INDEX IF EXISTS pedidos_sinal;
ALTER TABLE pedidos RENAME TO pedidos_v1_20261227;
CREATE TABLE pedidos (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 kind TEXT NOT NULL CHECK(kind IN ('orcamento_limpeza','lembrete_pu','ajuda_paga_pu','servico_t05')),
 email TEXT NOT NULL,
 nome TEXT,
 empresa TEXT,
 teste TEXT,
 pacote TEXT CHECK(pacote IS NULL OR pacote IN ('A','B')),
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
INSERT INTO pedidos (id, kind, email, concelho, area, msg, page, ref, utm_source, utm_medium, utm_campaign, utm_content, preco_mostrado, consent_at, is_test, created_at)
 SELECT id, kind, email, concelho, area, msg, page, ref, utm_source, utm_medium, utm_campaign, utm_content, preco_mostrado, consent_at, is_test, created_at FROM pedidos_v1_20261227;
CREATE UNIQUE INDEX IF NOT EXISTS pedidos_kind_email ON pedidos(kind, email);
CREATE INDEX IF NOT EXISTS pedidos_sinal ON pedidos(kind, is_test, created_at);
CREATE INDEX IF NOT EXISTS pedidos_teste ON pedidos(teste, pacote, is_test);
