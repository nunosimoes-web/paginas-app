# Pedido de acesso antecipado de terapeutas

Formulário em `/terapeutas` (e `/en/terapeutas`) → `POST /api/terapeutas/interesse` → tabela `TherapistInterest` (PostgreSQL `paginas`).

- **Só visitantes sem sessão** veem o formulário. Amigos (`planSource=founder`), contas novas e datas incertas veem a página como antes.
- **Proteções:** Turnstile (ação `therapist_interest`), campo isco, quotas por IP/email (`guardPublicForm`).
- **Consentimento:** uma linha, obrigatória, guardada com versão (`contacto-v1`) e data. Sem opt-in de marketing.
- **Guarda de exclusão:** se o email pertence a uma conta (qualquer uma, amigos incluídos) ou a um pedido anterior, não se escreve nada e não se envia nada. A resposta ao visitante é igual (não revela quem tem conta).
- **Emails:** aviso interno para `SUPPORT_EMAIL` (rota do suporte) e resposta transacional em texto simples ao próprio pedido, remetente `EMAIL_FROM` (Mindwink). Nada de listas nem campanhas. Testes: só endereços `+teste`.
- **Confirmação:** `/terapeutas/obrigado` (noindex).

## Métricas (contagem por dia, hora de Lisboa)

```sql
SELECT * FROM "TherapistInterestDaily" ORDER BY "day" DESC;   -- day, requests, acknowledged
```

Origem dos pedidos: `SELECT coalesce(source,'direta') AS origem, count(*) FROM "TherapistInterest" GROUP BY 1;`
Pedidos sem resposta enviada: `SELECT id, "createdAt" FROM "TherapistInterest" WHERE "ackSentAt" IS NULL;`
Visitas à página: contador `terapeutas_view` em `MetricCounter`.

## Rollback

`prisma/rollbacks/20261222120000_therapist_interest.down.sql` (apaga a vista, a tabela e a linha do histórico do Prisma). Exportar os pedidos antes, se for preciso conservá-los. Reverter também o merge do PR para o código não apontar para a tabela.
