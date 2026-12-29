# Reversão sem perda de dados

Voltar à imagem anterior da aplicação, sem executar seed ou SQL inverso.
Manter as colunas opcionais e a entrada em _prisma_migrations. A versão
anterior ignora estes campos e os novos registos ficam com origem nula.
Verificar saúde e GET /register e /en/register. Para retomar, confirmar
prisma migrate status e repor a imagem corrigida. Se a migração falhar,
manter a aplicação anterior e inspecionar o esquema e o histórico antes
de qualquer intervenção. Não apagar colunas nem alterar o histórico.
