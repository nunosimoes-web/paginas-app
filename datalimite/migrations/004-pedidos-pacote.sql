-- T05 aceita A e B por email. Nos outros tipos, incluindo pacote NULL,
-- mantém uma chave por (kind, email). Criar antes de remover evita uma janela sem proteção.
CREATE UNIQUE INDEX pedidos_kind_email_pacote ON pedidos(
  kind, email, CASE WHEN kind = 'servico_t05' THEN coalesce(pacote, '') ELSE '' END
);
DROP INDEX pedidos_kind_email;
