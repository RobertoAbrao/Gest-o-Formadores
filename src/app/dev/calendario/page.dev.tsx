'use client';

// Só no `next dev`: a visão "Todos os Projetos" com dados inventados, para conferir tela e papel.
// Dentro da mesma moldura das telas logadas, para o menu lateral também ser conferido no papel.
import { CalendarDays } from 'lucide-react';
import { Casca } from '@/components/layout/casca';
import { VisaoGeralDoAno } from '@/components/calendario/visao-geral';
import { CORES_DO_CALENDARIO } from '@/lib/calendario/cores';
import type { EventoDoCalendario } from '@/lib/calendario/visao-geral';

const CIDADES = ['Araçá', 'Campo Belo', 'Ipê', 'Itaverde', 'Lagoa Serena', 'Morro Alto', 'Pedra Clara', 'Rio Manso', 'Vila Nova'];
const TIPOS = [
  ['implantacao', 'Implantação'],
  ['simulado', 'Simulado 1'],
  ['devolutiva', 'Devolutiva 1'],
  ['simulado', 'Simulado 2'],
  ['devolutiva', 'Devolutiva 2'],
];

// 45 eventos, perto do volume real (43 em 14/12/2026), metade com vários dias.
const EVENTOS: EventoDoCalendario[] = CIDADES.flatMap((cidade, c) =>
  TIPOS.map(([type, tooltip], i) => {
    const mes = 1 + ((c + i * 2) % 11);
    const dia = 3 + ((c * 3 + i * 5) % 22);
    return { projectName: cidade, type, tooltip, inicio: new Date(2026, mes, dia), fim: new Date(2026, mes, dia + (i % 2) * 9) };
  })
);

export default function ExemploCalendario() {
  return (
    <Casca
      links={[{ href: '/calendario', label: 'Calendário', icon: CalendarDays }]}
      usuario={{ nome: 'Pessoa de Exemplo', perfil: 'administrador' }}
      caminho="/calendario"
      onSair={() => {}}
      onPerfil={() => {}}
    >
      <div className="py-4">
        <VisaoGeralDoAno eventos={EVENTOS} ano={2026} cores={CORES_DO_CALENDARIO} />
      </div>
    </Casca>
  );
}
