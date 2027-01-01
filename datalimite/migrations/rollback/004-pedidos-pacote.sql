-- Apenas se SELECT kind,email FROM pedidos GROUP BY kind,email HAVING COUNT(*)>1 não devolver linhas.
-- Se já existir A+B, a primeira instrução falha sem perder o índice novo nem qualquer pedido.
CREATE UNIQUE INDEX pedidos_kind_email ON pedidos(kind, email);
DROP INDEX pedidos_kind_email_pacote;
