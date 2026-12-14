# Gestão Formadores

## Deploy

GitHub → Vercel (conta pessoal; todo comando com `-Q C:/Users/beto-/.vercel-gestao`). Push em
branch vira prévia; push no `main` vira produção, que só chega ao domínio quando o job `CI`
do commit passa. Depois, o job "Fumaça em produção" confere a versão no ar.

**Todo merge no main é versão nova:** `git merge --no-ff --no-commit`,
`npm version prerelease --preid alpha --no-git-tag-version`, entrada no `CHANGELOG.md`, commit
`merge (X): …`, `git tag -a vX`, `git push origin main vX`.

**Voltar atrás:** `vercel rollback <deploy anterior>`. Depois disso a Vercel para de publicar
sozinha; o conserto entra com `vercel promote <deploy>`.

## Agenda do Google

Age como `dev@editoralt.com.br` (variáveis `GOOGLE_AGENDA_*`, só em produção). Na máquina,
`GOOGLE_AGENDA_SOMENTE_SIMULAR=1` impede gravação. Só altera e apaga evento que ele criou.
