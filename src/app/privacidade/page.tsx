import type { Metadata } from 'next';
import { CascaPublica } from '@/components/layout/casca-publica';

export const metadata: Metadata = { title: 'Política de Privacidade' };

export default function PrivacidadePage() {
  return (
    <CascaPublica>
      <article className="w-full max-w-2xl space-y-4 rounded-2xl border bg-card p-6 text-sm leading-relaxed shadow-sm sm:p-8">
      <h1 className="font-headline text-3xl font-bold tracking-tight">Política de Privacidade</h1>
      <p>
        O Gestão Formadores é o sistema interno da Editora LT para organizar projetos e formações. O acesso é restrito
        a pessoas autorizadas pela editora.
      </p>
      <h2 className="text-lg font-semibold">Uso do Google Agenda</h2>
      <p>
        Com a autorização de uma conta da editora, o sistema lê os eventos da agenda da equipe para exibi-los a
        administradores e grava nela as datas de formações e de etapas de projetos. Ele altera e apaga somente os
        eventos que ele próprio criou.
      </p>
      <p>
        Os dados lidos da agenda não são vendidos, não são usados para publicidade e não são compartilhados com
        terceiros. O uso dessas informações segue a Política de Dados do Usuário dos Serviços de API do Google,
        inclusive os requisitos de uso limitado.
      </p>
      <h2 className="text-lg font-semibold">Remover o acesso</h2>
      <p>
        A conta que autorizou pode retirar o acesso a qualquer momento em{' '}
        <a className="underline" href="https://myaccount.google.com/permissions">
          myaccount.google.com/permissions
        </a>
        .
      </p>
      <h2 className="text-lg font-semibold">Contato</h2>
      <p>
        Dúvidas sobre os seus dados: <a className="underline" href="mailto:dev@editoralt.com.br">dev@editoralt.com.br</a>.
      </p>
      </article>
    </CascaPublica>
  );
}
