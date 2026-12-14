'use client';

import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ptBR } from 'date-fns/locale';
import { useState, useMemo, useEffect, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import type { DateRange } from 'react-day-picker';
import { addDays, format, isWithinInterval, startOfDay } from 'date-fns';
import { Loader2, Printer, Copy, RefreshCw, PlusCircle, CalendarDays } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import AppLogo from '@/components/AppLogo';
import { AgendaDaEquipe } from '@/components/agenda-google/agenda-da-equipe';
import { VisaoGeralDoAno } from '@/components/calendario/visao-geral';
import { CORES_DO_CALENDARIO } from '@/lib/calendario/cores';
import { db } from '@/lib/firebase';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, query, where, Timestamp, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import type { ProjetoImplatancao, AlinhamentoTecnico, Formador, Demanda, HistoricoItem, Formacao } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { generateFormationCode } from '@/lib/utils';
import { Checkbox } from '@/components/ui/checkbox';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';

type EventType = 
    | 'continuidade-ferias' 
    | 'feriado'
    | 'inicio-termino-aulas' 
    | 'recesso'
    | 'inicio-termino-trimestre' 
    | 'conselho'
    | 'estudo-planejamento' 
    | 'inicio-ferias-2026'
    | 'simulado'
    | 'devolutiva'
    | 'avaliacao'
    | 'implantacao'
    | 'migracao'
    | 'avaliacao-diagnostica';

const eventTypes: { value: EventType, label: string }[] = [
    { value: 'continuidade-ferias', label: 'Continuidade das férias ano letivo 2025' },
    { value: 'inicio-termino-aulas', label: 'Início e término das aulas' },
    { value: 'inicio-termino-trimestre', label: 'Início e término de trimestre' },
    { value: 'estudo-planejamento', label: 'Estudo e Planejamento' },
    { value: 'feriado', label: 'Feriado' },
    { value: 'recesso', label: 'Recesso escolar' },
    { value: 'conselho', label: 'Conselho de Classe Extraordinário e Fechamento do ano letivo' },
    { value: 'inicio-ferias-2026', label: 'Início das férias ano letivo 2026' },
    { value: 'simulado', label: 'Simulado' },
    { value: 'devolutiva', label: 'Devolutiva' },
    { value: 'avaliacao', label: 'Avaliação Trimestral' },
    { value: 'avaliacao-diagnostica', label: 'Avaliação Diagnóstica' },
    { value: 'implantacao', label: 'Implantação' },
    { value: 'migracao', label: 'Migração de Dados' },
];

const creatableEventTypes: EventType[] = ['simulado', 'devolutiva', 'implantacao', 'avaliacao-diagnostica'];

interface CalendarEvent {
    id: string;
    projectId: string;
    projectName?: string;
    type: EventType | '';
    tooltip: string;
    startDate: Timestamp;
    endDate: Timestamp;
}

interface CronogramaItem {
    evento: string;
    dataSugerida: string;
}

export default function CalendarioPage() {
  const currentYear = new Date().getFullYear();
  const months = Array.from({ length: 12 }, (_, i) => i);
  
  const [loading, setLoading] = useState(true);
  const [projetos, setProjetos] = useState<ProjetoImplatancao[]>([]);
  const [allFormadores, setAllFormadores] = useState<Formador[]>([]);
  const [admins, setAdmins] = useState<{ id: string; nome: string }[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('geral');
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [alinhamento, setAlinhamento] = useState<AlinhamentoTecnico | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [editingRange, setEditingRange] = useState<DateRange | undefined>();
  const [currentEventType, setCurrentEventType] = useState<EventType | ''>('');
  const [currentTooltip, setCurrentTooltip] = useState('');
  const [createFormation, setCreateFormation] = useState(false);
  const [currentResponsavelId, setCurrentResponsavelId] = useState<string | undefined>();

  const { toast } = useToast();

  useEffect(() => {
    const fetchInitialData = async () => {
        setLoading(true);
        const startOfYear = new Date(currentYear, 0, 1);
        const endOfYear = new Date(currentYear, 11, 31);
        const qProjetos = query(
            collection(db, "projetos"),
            where("dataCriacao", ">=", startOfYear),
            where("dataCriacao", "<=", endOfYear)
        );
        
        const [projetosSnapshot, formadoresSnapshot, adminsSnapshot] = await Promise.all([
          getDocs(qProjetos),
          getDocs(collection(db, 'formadores')),
          getDocs(query(collection(db, 'usuarios'), where('perfil', '==', 'administrador'))),
        ]);

        const projetosData = projetosSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ProjetoImplatancao));
        setProjetos(projetosData);

        const formadoresData = formadoresSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Formador));
        setAllFormadores(formadoresData);
        
        const adminsData = adminsSnapshot.docs.map(doc => ({ id: doc.id, nome: doc.data().nome }));
        setAdmins(adminsData);

        setLoading(false);
    };
    fetchInitialData();
  }, [currentYear]);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    let q;
    if (selectedProjectId === 'todos') {
        q = query(collection(db, "calendario_eventos"));
    } else {
        q = query(collection(db, "calendario_eventos"), where("projectId", "==", selectedProjectId));
    }
    
    const [querySnapshot, alinhamentoSnap] = await Promise.all([
      getDocs(q),
      selectedProjectId !== 'todos' && selectedProjectId !== 'geral'
        ? getDoc(doc(db, 'alinhamentos', selectedProjectId))
        : Promise.resolve(null),
    ]);

    const eventsData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CalendarEvent));
    setEvents(eventsData);

    if (alinhamentoSnap && alinhamentoSnap.exists()) {
        setAlinhamento(alinhamentoSnap.data() as AlinhamentoTecnico);
    } else {
        setAlinhamento(null);
    }
    
    setLoading(false);
  }, [selectedProjectId]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);
  
  useEffect(() => {
    if (isModalOpen) {
        if (currentEventType) {
            const eventLabel = eventTypes.find(et => et.value === currentEventType)?.label;
            setCurrentTooltip(eventLabel || '');
        } else {
            setCurrentTooltip('');
        }
    }
  }, [currentEventType, isModalOpen]);

  const handleDateSelect = (range: DateRange | undefined) => {
    if (!range?.from) return;
    setEditingRange(range);

    const clickedDate = startOfDay(range.from);
    const existingEvent = events.find(e => 
      isWithinInterval(clickedDate, { 
        start: e.startDate.toDate(), 
        end: e.endDate.toDate() 
      }) && (selectedProjectId === 'todos' || e.projectId === selectedProjectId)
    );
    
    if (existingEvent) {
        setEditingEventId(existingEvent.id);
        setCurrentEventType(existingEvent.type);
        setCurrentTooltip(existingEvent.tooltip);
        setEditingRange({ from: existingEvent.startDate.toDate(), to: existingEvent.endDate.toDate() });
    } else {
        setEditingEventId(null);
        setCurrentEventType('');
        setCurrentTooltip('');
    }
    
    setCreateFormation(false); // Reset checkbox on new selection
    setCurrentResponsavelId(undefined); // Reset responsible on new selection

    if (range.to) {
        setIsModalOpen(true);
    }
  };

  const handleCreateFormationFromEvent = async (eventData: CalendarEvent, projeto: ProjetoImplatancao, responsavelId?: string) => {
      const formadoresNomes = allFormadores
        .filter(f => projeto.formadoresIds?.includes(f.id))
        .map(f => f.nomeCompleto);

      const newFormationData: Omit<Formacao, 'id'> = {
        titulo: eventData.tooltip,
        descricao: `Atividade referente ao projeto de implantação em ${projeto.municipio}.`,
        status: 'preparacao' as const,
        municipio: projeto.municipio,
        uf: projeto.uf,
        codigo: generateFormationCode(projeto.municipio),
        formadoresIds: projeto.formadoresIds || [],
        formadoresNomes: formadoresNomes,
        dataInicio: eventData.startDate,
        dataFim: eventData.endDate,
        materiaisIds: [],
        avaliacoesAbertas: false,
        projetoId: projeto.id,
        etapaCalendario: eventData.type,
      };

      const docRef = doc(collection(db, "formacoes"));
      setDoc(docRef, {
        ...newFormationData,
        dataCriacao: serverTimestamp(),
      })
      .catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
          path: docRef.path,
          operation: 'create',
          requestResourceData: newFormationData,
        });
        errorEmitter.emit('permission-error', permissionError);
      });

      // Link formation to devolutiva if applicable
      const match = eventData.tooltip.match(/Devolutiva (\d)/);
      const projetoRef = doc(db, 'projetos', projeto.id);
      
      if (match && projeto.id) {
          const num = match[1];
          const updateObj = {
              [`devolutivas.d${num}.formacaoId`]: docRef.id,
              [`devolutivas.d${num}.formacaoTitulo`]: eventData.tooltip,
          };
          updateDoc(projetoRef, updateObj).catch(async () => {});
      }
      
      if(eventData.type === 'implantacao' && projeto.id){
          updateDoc(projetoRef, { implantacaoFormacaoId: docRef.id }).catch(async () => {});
      }
      
      // Create a demand in Diário de Bordo if a responsible person is selected
      if (responsavelId) {
          const responsavel = admins.find(a => a.id === responsavelId);
          if (responsavel) {
              const demandaText = `Preparar e acompanhar: ${eventData.tooltip}`;
              
              const historicoInicial: HistoricoItem[] = [{
                id: doc(collection(db, 'demandas')).id,
                data: Timestamp.now(),
                autorId: 'system',
                autorNome: 'Sistema',
                tipo: 'criacao',
                texto: `Demanda criada automaticamente a partir do Calendário para a formação "${eventData.tooltip}".`
              }];

              const newDemand = {
                  municipio: projeto.municipio,
                  uf: projeto.uf,
                  demanda: demandaText,
                  status: 'Pendente' as const,
                  responsavelId: responsavel.id,
                  responsavelNome: responsavel.nome,
                  prioridade: 'Normal' as const,
                  prazo: eventData.startDate,
                  dataCriacao: serverTimestamp(),
                  dataAtualizacao: serverTimestamp(),
                  origem: 'automatica' as const,
                  projetoOrigemId: projeto.id,
                  formacaoOrigemId: docRef.id,
                  historico: historicoInicial,
              };
              
              const demandRef = doc(collection(db, 'demandas'));
              setDoc(demandRef, newDemand).catch(async () => {
                  const permissionError = new FirestorePermissionError({
                    path: demandRef.path,
                    operation: 'create',
                    requestResourceData: newDemand,
                  });
                  errorEmitter.emit('permission-error', permissionError);
              });
          }
      }
  };

  const getProjectUpdateData = (
    type: string,
    tooltip: string,
    startDate: Timestamp | null,
    endDate: Timestamp | null
    ): { [key: string]: any } => {
        const updateData: { [key: string]: any } = {};

        if (type === 'migracao') {
            updateData.dataMigracao = startDate;
        } else if (type === 'implantacao') {
            updateData.dataInicioImplantacao = startDate;
            updateData.dataFimImplantacao = endDate;
        } else if (type === 'avaliacao-diagnostica') {
            updateData['diagnostica.data'] = startDate;
        } else if (type === 'simulado') {
            const match = tooltip.match(/Simulado (\d)/);
            if (match) {
                const num = match[1];
                updateData[`simulados.s${num}.dataInicio`] = startDate;
                updateData[`simulados.s${num}.dataFim`] = endDate;
            }
        } else if (type === 'devolutiva') {
            const match = tooltip.match(/Devolutiva (\d)/);
            if (match) {
                const num = match[1];
                updateData[`devolutivas.d${num}.dataInicio`] = startDate;
                updateData[`devolutivas.d${num}.dataFim`] = endDate;
            }
        }
        return updateData;
    };


  const handleSaveEvent = async () => {
    if (!editingRange?.from || selectedProjectId === 'todos') {
      toast({ variant: 'destructive', title: 'Ação Inválida', description: 'Selecione um projeto para editar o calendário.' });
      return;
    }

    setLoading(true);

    try {
      // Case 1: User wants to clear an existing event
      if (editingEventId && !currentEventType) {
        const eventToDelete = events.find(e => e.id === editingEventId);
        if (eventToDelete) {
            const projectUpdateData = getProjectUpdateData(eventToDelete.type, eventToDelete.tooltip, null, null);
            if (Object.keys(projectUpdateData).length > 0 && eventToDelete.projectId !== 'geral') {
                const projetoRef = doc(db, 'projetos', eventToDelete.projectId);
                updateDoc(projetoRef, projectUpdateData).catch(async () => {});
            }
        }
        const eventRef = doc(db, 'calendario_eventos', editingEventId);
        deleteDoc(eventRef).catch(async () => {
            const permissionError = new FirestorePermissionError({
              path: eventRef.path,
              operation: 'delete',
            });
            errorEmitter.emit('permission-error', permissionError);
        });
        toast({ title: 'Sucesso', description: 'Evento removido e projeto atualizado.' });
      } 
      // Case 2: User wants to create or update an event
      else if (currentEventType) {
        const startDate = Timestamp.fromDate(editingRange.from);
        const endDate = Timestamp.fromDate(editingRange.to || editingRange.from);

        const eventData = {
            projectId: selectedProjectId,
            projectName: projetos.find(p => p.id === selectedProjectId)?.municipio || 'Geral',
            type: currentEventType,
            tooltip: currentTooltip,
            startDate,
            endDate,
        };
        
        let eventId = editingEventId;
        if (editingEventId) {
            const eventRef = doc(db, 'calendario_eventos', editingEventId);
            updateDoc(eventRef, eventData).catch(async () => {
                const permissionError = new FirestorePermissionError({
                  path: eventRef.path,
                  operation: 'update',
                  requestResourceData: eventData,
                });
                errorEmitter.emit('permission-error', permissionError);
            });
        } else {
            const eventsCol = collection(db, 'calendario_eventos');
            const docRef = doc(eventsCol);
            eventId = docRef.id;
            setDoc(docRef, eventData).catch(async () => {
                const permissionError = new FirestorePermissionError({
                  path: docRef.path,
                  operation: 'create',
                  requestResourceData: eventData,
                });
                errorEmitter.emit('permission-error', permissionError);
            });
        }

        const projectUpdateData = getProjectUpdateData(currentEventType, currentTooltip, startDate, endDate);
        if (Object.keys(projectUpdateData).length > 0 && selectedProjectId !== 'geral' && selectedProjectId !== 'todos') {
            const projetoRef = doc(db, 'projetos', selectedProjectId);
            updateDoc(projetoRef, projectUpdateData).catch(async () => {});
            toast({ title: 'Sucesso!', description: 'Calendário e projeto atualizados.' });
        } else {
            toast({ title: 'Sucesso!', description: 'Evento do calendário salvo.' });
        }

        if (createFormation && eventId) {
            const projeto = projetos.find(p => p.id === selectedProjectId);
            if (projeto) {
              await handleCreateFormationFromEvent({ ...eventData, id: eventId }, projeto, currentResponsavelId);
            }
        }
      }

    } catch(e) {
        console.error(e);
        toast({ variant: 'destructive', title: 'Erro', description: 'Não foi possível salvar o evento.' });
    } finally {
        await fetchEvents();
        setIsModalOpen(false);
        setEditingRange(undefined);
    }
  };

  const handleSyncDates = async () => {
    if (!selectedProjectId || selectedProjectId === 'geral' || selectedProjectId === 'todos') {
      toast({ variant: 'destructive', title: 'Ação Inválida', description: 'Selecione um projeto para sincronizar as datas.' });
      return;
    }

    setLoading(true);
    try {
      const projetoRef = doc(db, 'projetos', selectedProjectId);
      const updateData: { [key: string]: any } = {};

      if (alinhamento?.cronograma && alinhamento.cronograma.length > 0) {
        for (const item of alinhamento.cronograma) {
          if (item.status !== 'Aprovado' || !item.novaData) continue;

          const dates = item.novaData.split(' a ').map(dateStr => {
            const [day, month, year] = dateStr.trim().split('/');
            return Timestamp.fromDate(new Date(parseInt(year), parseInt(month) - 1, parseInt(day)));
          });

          const startDate = dates[0];
          const endDate = dates.length > 1 ? dates[1] : startDate;

          if (item.evento.includes('Migração de Dados')) {
            updateData.dataMigracao = startDate;
          } else if (item.evento.includes('Implantação')) {
            updateData.dataInicioImplantacao = startDate;
            updateData.dataFimImplantacao = endDate;
          } else if (item.evento.includes('Avaliação Diagnóstica')) {
            updateData['diagnostica.data'] = startDate;
          } else if (item.evento.includes('Simulado')) {
            const match = item.evento.match(/Simulado (\d)/);
            if (match) {
              const num = match[1];
              updateData[`simulados.s${num}.dataInicio`] = startDate;
              updateData[`simulados.s${num}.dataFim`] = endDate;
            }
          } else if (item.evento.includes('Devolutiva')) {
            const match = item.evento.match(/Devolutiva (\d)/);
            if (match) {
              const num = match[1];
              updateData[`devolutivas.d${num}.dataInicio`] = startDate;
              updateData[`devolutivas.d${num}.dataFim`] = endDate;
            }
          }
        }
        toast({ title: 'Sucesso!', description: 'Datas sincronizadas com o Alinhamento Técnico.' });
      } else {
        // Fallback: Sincroniza a partir dos eventos do calendário
        events.forEach(event => {
            const eventUpdate = getProjectUpdateData(event.type, event.tooltip, event.startDate, event.endDate);
            Object.assign(updateData, eventUpdate);
        });
        toast({ title: 'Sucesso!', description: 'Datas sincronizadas com os eventos do calendário.' });
      }
      
      if(Object.keys(updateData).length > 0) {
        updateDoc(projetoRef, updateData).catch(async () => {
            const permissionError = new FirestorePermissionError({
              path: projetoRef.path,
              operation: 'update',
              requestResourceData: updateData,
            });
            errorEmitter.emit('permission-error', permissionError);
        });
        // Sincronização disparada acima
      } else {
         toast({ title: 'Nenhuma Ação', description: 'Não foram encontrados dados ou eventos para sincronizar.' });
      }

    } catch (error) {
      console.error("Date sync error:", error);
      toast({ variant: 'destructive', title: 'Erro de Sincronização', description: 'Não foi possível atualizar as datas do projeto.' });
    } finally {
      setLoading(false);
    }
  };
  
  const handleModalOpenChange = (open: boolean) => {
    setIsModalOpen(open);
    if (!open) {
        setEditingRange(undefined);
        setEditingEventId(null);
        setCurrentResponsavelId(undefined);
    }
  }

  const handleCopyAlinhamentoLink = () => {
    if (selectedProjectId === 'geral' || selectedProjectId === 'todos') return;
    const url = `${window.location.origin}/alinhamento/${selectedProjectId}`;
    navigator.clipboard.writeText(url);
    toast({
      title: 'Link Copiado!',
      description: 'O link do formulário de alinhamento foi copiado para a área de transferência.',
    });
  };

  const eventsByDateString = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {};
    events.forEach(event => {
        for (let date = event.startDate.toDate(); date <= event.endDate.toDate(); date = addDays(date, 1)) {
            const dateString = date.toISOString().split('T')[0];
            if (!map[dateString]) {
                map[dateString] = [];
            }
            map[dateString].push(event);
        }
    });
    return map;
  }, [events]);

  const modifiers = useMemo(() => {
    const mods: Record<string, Date[]> = {};
    for (const dateString in eventsByDateString) {
        const dayEvents = eventsByDateString[dateString];
        if (dayEvents.length > 0) {
            const type = dayEvents[0].type; // For simple coloring, use the first event's type
            if (type) {
                if (!mods[type]) {
                  mods[type] = [];
                }
                mods[type].push(new Date(dateString + 'T12:00:00'));
            }
        }
    }
    return mods;
  }, [eventsByDateString]);

  const modifierStyles = CORES_DO_CALENDARIO;
  
    const cronogramaData = useMemo<CronogramaItem[]>(() => {
    if (selectedProjectId === 'todos' || selectedProjectId === 'geral') {
      const data: CronogramaItem[] = [];
      events.forEach(event => {
        let dataSugerida: string;
        const startDate = event.startDate.toDate();
        const endDate = event.endDate.toDate();
        if (startDate.getTime() === endDate.getTime()) {
          dataSugerida = format(startDate, 'dd/MM/yyyy');
        } else {
          dataSugerida = `${format(startDate, 'dd/MM/yyyy')} a ${format(endDate, 'dd/MM/yyyy')}`;
        }
        const eventoTitle = selectedProjectId === 'todos' && event.projectName ? `[${event.projectName}] ${event.tooltip}` : event.tooltip;
        data.push({ evento: eventoTitle, dataSugerida: dataSugerida });
      });

      return data.sort((a,b) => {
        const aDateMatch = a.dataSugerida.match(/(\d{2})\/(\d{2})\/(\d{4})/);
        const bDateMatch = b.dataSugerida.match(/(\d{2})\/(\d{2})\/(\d{4})/);
        if (!aDateMatch) return 1;
        if (!bDateMatch) return -1;
        const aDate = new Date(`${aDateMatch[3]}-${aDateMatch[2]}-${aDateMatch[1]}`);
        const bDate = new Date(`${bDateMatch[3]}-${bDateMatch[2]}-${bDateMatch[1]}`);
        return aDate.getTime() - bDate.getTime();
      });
    }

    const data: CronogramaItem[] = [];

    events.forEach(event => {
      let dataSugerida: string;
      const startDate = event.startDate.toDate();
      const endDate = event.endDate.toDate();
      if (startDate.getTime() === endDate.getTime()) {
        dataSugerida = format(startDate, 'dd/MM/yyyy');
      } else {
        dataSugerida = `${format(startDate, 'dd/MM/yyyy')} a ${format(endDate, 'dd/MM/yyyy')}`;
      }
      data.push({ evento: event.tooltip, dataSugerida: dataSugerida });
    });

    return data.sort((a,b) => {
        const aDateMatch = a.dataSugerida.match(/(\d{2})\/(\d{2})\/(\d{4})/);
        const bDateMatch = b.dataSugerida.match(/(\d{2})\/(\d{2})\/(\d{4})/);
        if (!aDateMatch) return 1;
        if (!bDateMatch) return -1;
        const aDate = new Date(`${aDateMatch[3]}-${aDateMatch[2]}-${aDateMatch[1]}`);
        const bDate = new Date(`${bDateMatch[3]}-${bDateMatch[2]}-${bDateMatch[1]}`);
        return aDate.getTime() - bDate.getTime();
    });
  }, [events, selectedProjectId]);

  const DayContent = ({ date }: { date: Date }) => {
    const dateString = date.toISOString().split('T')[0];
    const dayEvents = eventsByDateString[dateString] || [];
  
    if (dayEvents.length > 0) {
      return (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="relative h-full w-full flex items-center justify-center">
                {date.getDate()}
                {dayEvents.length > 1 && selectedProjectId === 'todos' && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                    {dayEvents.length}
                  </span>
                )}
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <div className="space-y-1">
                {dayEvents.map((event, index) => (
                  <div key={index} className='text-xs'>
                     {selectedProjectId === 'todos' && <span className='font-semibold'>{event.projectName}: </span>}
                     {event.tooltip}
                  </div>
                ))}
              </div>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    }
    return <div>{date.getDate()}</div>;
  };


  const getModalTitle = () => {
    if (!editingRange?.from) return 'Editar Dia';
    const start = format(editingRange.from, 'dd/MM/yyyy');
    if (!editingRange.to || editingRange.from.getTime() === editingRange.to.getTime()) {
      return `Editar Dia: ${start}`;
    }
    const end = format(editingRange.to, 'dd/MM/yyyy');
    return `Editar Período: ${start} a ${end}`;
  };

  const isViewOnly = selectedProjectId === 'todos' || loading;
  const visaoGeral = selectedProjectId === 'todos';

  const eventosDaVisaoGeral = useMemo(
    () =>
      events.map(e => ({
        type: e.type,
        tooltip: e.tooltip,
        projectName: e.projectName,
        inicio: e.startDate.toDate(),
        fim: e.endDate.toDate(),
      })),
    [events]
  );

  const printTitle = useMemo(() => {
    if (selectedProjectId === 'todos') {
        return "Visão Geral - Todos os Projetos";
    }
    if (selectedProjectId === 'geral') {
        return "Cronograma de Ações - Planejamento Geral";
    }
    const projeto = projetos.find(p => p.id === selectedProjectId);
    if (projeto) {
        return `Cronograma de Ações - Proposta de Datas - ${projeto.municipio}`;
    }
    return 'Cronograma de Ações - Proposta de Datas';
  }, [selectedProjectId, projetos]);

  const [printVisual, setPrintVisual] = useState(false);

  const handlePrintVisual = () => {
    setPrintVisual(true);
    setTimeout(() => {
        window.print();
        setPrintVisual(false);
    }, 100);
  }

  const LegendContent = () => (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-6 gap-y-3 text-sm">
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full" style={modifierStyles['continuidade-ferias']}></div>Continuidade das férias 2025</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full" style={modifierStyles['inicio-termino-aulas']}></div>Início e término das aulas</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full" style={modifierStyles['inicio-termino-trimestre']}></div>Início e término de trimestre</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full" style={modifierStyles['estudo-planejamento']}></div>Estudo e Planejamento</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full" style={modifierStyles.feriado}></div>Feriado</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full" style={modifierStyles.recesso}></div>Recesso escolar</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full" style={modifierStyles.conselho}></div>Conselho de Classe/Fechamento</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full" style={modifierStyles['inicio-ferias-2026']}></div>Início das férias 2026</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full" style={modifierStyles.avaliacao}></div>Avaliação Trimestral</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full" style={modifierStyles['avaliacao-diagnostica']}></div>Avaliação Diagnóstica</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full" style={modifierStyles.simulado}></div>Simulado</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full" style={modifierStyles.devolutiva}></div>Devolutiva</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full" style={modifierStyles.implantacao}></div>Implantação</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full" style={modifierStyles.migracao}></div>Migração de Dados</div>
    </div>
  );

  return (
    <>
      <style jsx global>{`
        @media print {
          body { visibility: hidden; background-color: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .printable-area, .printable-area * { visibility: visible; }
          .printable-area { position: absolute; left: 0; top: 0; width: 100%; height: auto; padding: 2rem; margin: 0; }
          
          .printable-visual, .printable-visual * { visibility: visible; }
          .printable-visual { position: absolute; left: 0; top: 0; width: 100%; height: auto; padding: 1rem; margin: 0; background: white; }
          
          .no-print { display: none !important; }
          .print-table th, .print-table td { border: 1px solid #ddd; padding: 8px; font-size: 10px; }
          .print-table { border-collapse: collapse; width: 100%; }
          .print-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; }
          .print-month-card { break-inside: avoid; border: 1px solid #eee; padding: 0.5rem; border-radius: 8px; }
          .print-legend { margin-bottom: 2rem; border: 1px solid #eee; padding: 1rem; border-radius: 8px; }
        }
      `}</style>
      <div className="flex flex-col gap-4 py-6 h-full">
        <div className="no-print">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold tracking-tight font-headline">Calendário de Planejamento {currentYear}</h1>
                <p className="text-muted-foreground">
                  Selecione um projeto para planejar ou a visão geral para consolidar.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Select value={selectedProjectId} onValueChange={setSelectedProjectId} disabled={loading}>
                    <SelectTrigger className='w-[280px]'>
                        <SelectValue placeholder="Selecione um projeto..." />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectGroup>
                            <SelectLabel>Modos de Visualização</SelectLabel>
                            <SelectItem value="geral">Planejamento Geral</SelectItem>
                            <SelectItem value="todos">Visão Geral (Todos os Projetos)</SelectItem>
                        </SelectGroup>
                        <SelectGroup>
                            <SelectLabel>Projetos ({currentYear})</SelectLabel>
                            {projetos.map(p => (
                                <SelectItem key={p.id} value={p.id}>{p.municipio} - {p.uf}</SelectItem>
                            ))}
                        </SelectGroup>
                    </SelectContent>
                </Select>
                 <Button 
                    onClick={handleCopyAlinhamentoLink} 
                    variant="outline" 
                    disabled={loading || selectedProjectId === 'geral' || selectedProjectId === 'todos'}
                >
                    <Copy className="mr-2 h-4 w-4" />
                    Copiar Link
                </Button>
                {selectedProjectId !== 'geral' && selectedProjectId !== 'todos' && (
                   <Button onClick={handleSyncDates} variant="outline" disabled={loading}>
                        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
                        Sincronizar Datas
                    </Button>
                )}
                {visaoGeral ? (
                <Button onClick={() => window.print()} disabled={loading || events.length === 0}>
                    <Printer className="mr-2 h-4 w-4" />
                    Imprimir
                </Button>
                ) : (
                <>
                <Button onClick={handlePrintVisual} variant="outline" disabled={loading}>
                    <CalendarDays className="mr-2 h-4 w-4" />
                    Imprimir Calendário
                </Button>
                <Button onClick={() => window.print()} variant="outline" disabled={loading || cronogramaData.length === 0}>
                    <Printer className="mr-2 h-4 w-4" />
                    Imprimir Cronograma
                </Button>
                </>
                )}
              </div>
            </div>
            
            {!visaoGeral && (
            <Card className='p-4 mt-4'>
                  <CardHeader className='p-2'>
                      <CardTitle className='text-lg'>Legenda</CardTitle>
                  </CardHeader>
                  <CardContent className='p-2'>
                      <LegendContent />
                  </CardContent>
            </Card>
            )}

            <AgendaDaEquipe />

            {!visaoGeral && cronogramaData.length > 0 && (
                 <Card className="mt-4">
                    <CardHeader>
                        <CardTitle>{printTitle}</CardTitle>
                        <p className="text-sm text-muted-foreground">
                            Este cronograma é gerado automaticamente com base nos eventos marcados no calendário acima.
                        </p>
                    </CardHeader>
                    <CardContent>
                        {loading ? <Loader2 className='mx-auto animate-spin' /> :
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-[300px]">Evento</TableHead>
                                        <TableHead>Data Sugerida (Editora)</TableHead>
                                        <TableHead>Nova Data (Município)</TableHead>
                                        <TableHead>Status</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {cronogramaData.map((item, index) => {
                                        const alinhamentoItem = alinhamento?.cronograma?.find(c => c.evento === item.evento);
                                        return (
                                            <TableRow key={index}>
                                                <TableCell className="font-medium">{item.evento}</TableCell>
                                                <TableCell>{item.dataSugerida}</TableCell>
                                                <TableCell>{alinhamentoItem?.novaData || '-'}</TableCell>
                                                <TableCell>{alinhamentoItem?.status || '-'}</TableCell>
                                            </TableRow>
                                        )
                                    })}
                                </TableBody>
                            </Table>
                        }
                    </CardContent>
                </Card>
            )}

            {!visaoGeral && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mt-4">
              {loading ? (
                Array.from({ length: 12 }).map((_, i) => <Card key={i} className="h-80 flex items-center justify-center"><Loader2 className="animate-spin" /></Card>)
              ) : months.map(month => {
                const monthDate = new Date(currentYear, month);
                const monthName = monthDate.toLocaleString('pt-BR', { month: 'long' });

                // Filter and sort events for the month summary
                const monthEvents = events.filter(event => {
                    const start = event.startDate.toDate();
                    const end = event.endDate.toDate();
                    const monthStart = new Date(currentYear, month, 1);
                    const monthEnd = new Date(currentYear, month + 1, 0);
                    return start <= monthEnd && end >= monthStart;
                }).sort((a, b) => a.startDate.toMillis() - b.startDate.toMillis());

                return (
                  <Card key={month} className="flex flex-col">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg text-center capitalize">{monthName}</CardTitle>
                    </CardHeader>
                    <CardContent className="flex-1 flex flex-col gap-4">
                      <div className="flex justify-center">
                        <Calendar
                          month={monthDate}
                          mode="range"
                          selected={editingRange}
                          onSelect={isViewOnly ? undefined : handleDateSelect}
                          className="p-0"
                          classNames={{
                            day: cn("h-8 w-8 rounded-full", isViewOnly && "cursor-not-allowed"),
                            head_cell: "w-8",
                            cell: "h-8 w-8",
                            day_today: "",
                          }}
                          locale={ptBR}
                          modifiers={modifiers}
                          modifiersStyles={modifierStyles}
                          components={{ DayContent: DayContent }}
                        />
                      </div>

                      {/* Month Events Summary */}
                      <div className="mt-4 border-t pt-2 flex-1">
                        <h4 className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Eventos do Mês</h4>
                        <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                          {monthEvents.length > 0 ? (
                            monthEvents.map((ev, idx) => {
                              const dotColor = (modifierStyles as any)[ev.type]?.backgroundColor || '#ccc';
                              return (
                                <div key={idx} className="flex items-start gap-2">
                                  <div className="w-2 h-2 rounded-full mt-1 shrink-0 border border-black/5" style={{ backgroundColor: dotColor }}></div>
                                  <div className="flex-1 min-w-0">
                                    <p className="text-[10px] leading-tight">
                                      <span className="font-bold mr-1">
                                        {format(ev.startDate.toDate(), 'dd')}
                                        {ev.startDate.toMillis() !== ev.endDate.toMillis() ? `-${format(ev.endDate.toDate(), 'dd')}` : ''}
                                      </span>
                                      {ev.projectName && ev.projectName !== 'Geral' && (
                                        <span className="text-primary font-medium">[{ev.projectName}] </span>
                                      )}
                                      <span className="text-foreground/90">{ev.tooltip}</span>
                                    </p>
                                  </div>
                                </div>
                              );
                            })
                          ) : (
                            <p className="text-[10px] text-muted-foreground italic text-center py-2">Nenhum evento</p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
            )}
        </div>

        {visaoGeral && (loading
          ? <Loader2 className="mx-auto h-6 w-6 animate-spin" />
          : <VisaoGeralDoAno eventos={eventosDaVisaoGeral} ano={currentYear} cores={CORES_DO_CALENDARIO} />)}

        {!visaoGeral && (
        <>
        {/* Impressão do Cronograma (Tabela) */}
        <div className={cn("printable-area", printVisual && "hidden")}>
          <div className="space-y-12">
            <header className="flex justify-between items-center pb-4 border-b-2">
                <AppLogo />
                <h2 className="text-xl font-bold">{printTitle}</h2>
            </header>
            <Table className="print-table">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[300px] font-bold">Evento</TableHead>
                  <TableHead className="font-bold">Data Sugerida (Editora)</TableHead>
                  <TableHead className="font-bold">Nova Data (Município)</TableHead>
                  <TableHead className="font-bold">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cronogramaData.map((item, index) => {
                     const alinhamentoItem = alinhamento?.cronograma?.find(c => c.evento === item.evento);
                     return (
                        <TableRow key={index}>
                            <TableCell className="font-medium">{item.evento}</TableCell>
                            <TableCell>{item.dataSugerida}</TableCell>
                            <TableCell>{alinhamentoItem?.novaData || ''}</TableCell>
                            <TableCell>{alinhamentoItem?.status || ''}</TableCell>
                        </TableRow>
                    )
                })}
              </TableBody>
            </Table>
            <footer className="pt-24">
                <div className="grid grid-cols-2 gap-16">
                    <div className="text-center"><div className="border-b-2 border-black w-3/4 mx-auto"></div><p className="mt-2 text-sm font-semibold">Editora LT</p></div>
                    <div className="text-center"><div className="border-b-2 border-black w-3/4 mx-auto"></div><p className="mt-2 text-sm font-semibold">Secretaria Municipal de Educação</p></div>
                </div>
            </footer>
          </div>
        </div>

        {/* Impressão do Calendário Visual (Grade de Meses) */}
        <div className={cn("printable-visual hidden", printVisual && "block")}>
            <header className="flex justify-between items-center pb-4 border-b-2 mb-6">
                <AppLogo />
                <div className='text-right'>
                    <h2 className="text-xl font-bold">Planejamento Anual {currentYear}</h2>
                    <p className='text-sm font-medium text-primary'>{printTitle}</p>
                </div>
            </header>

            <div className="print-legend bg-gray-50 border rounded-lg p-4 mb-8">
                <h3 className='font-bold text-sm mb-3'>Legenda de Cores</h3>
                <LegendContent />
            </div>

            <div className="print-grid">
                {months.map(month => {
                    const monthDate = new Date(currentYear, month);
                    const monthName = monthDate.toLocaleString('pt-BR', { month: 'long' });
                    const monthEvents = events.filter(event => {
                        const start = event.startDate.toDate();
                        const end = event.endDate.toDate();
                        const monthStart = new Date(currentYear, month, 1);
                        const monthEnd = new Date(currentYear, month + 1, 0);
                        return start <= monthEnd && end >= monthStart;
                    }).sort((a, b) => a.startDate.toMillis() - b.startDate.toMillis());

                    return (
                        <div key={month} className="print-month-card">
                            <h4 className="text-sm font-bold text-center capitalize mb-2 border-b pb-1">{monthName}</h4>
                            <div className="flex justify-center scale-90 origin-top">
                                <Calendar
                                    month={monthDate}
                                    mode="single"
                                    className="p-0 pointer-events-none"
                                    classNames={{
                                        day: "h-7 w-7 rounded-full text-[10px]",
                                        head_cell: "w-7 text-[10px]",
                                        cell: "h-7 w-7",
                                    }}
                                    locale={ptBR}
                                    modifiers={modifiers}
                                    modifiersStyles={modifierStyles}
                                />
                            </div>
                            <div className="mt-2 space-y-1">
                                {monthEvents.slice(0, 6).map((ev, idx) => (
                                    <div key={idx} className="flex items-start gap-1 text-[8px] leading-tight">
                                        <div className="w-1.5 h-1.5 rounded-full mt-0.5 shrink-0" style={{ backgroundColor: (modifierStyles as any)[ev.type]?.backgroundColor || '#ccc' }}></div>
                                        <p className='truncate'>
                                            <span className='font-bold'>
                                              {format(ev.startDate.toDate(), 'dd')}
                                              {ev.startDate.toMillis() !== ev.endDate.toMillis() ? `-${format(ev.endDate.toDate(), 'dd')}` : ''}
                                            </span>
                                            {ev.projectName && ev.projectName !== 'Geral' && (
                                              <span className="font-medium"> [{ev.projectName}]</span>
                                            )}
                                            {` ${ev.tooltip}`}
                                        </p>
                                    </div>
                                ))}
                                {monthEvents.length > 6 && <p className='text-[7px] text-muted-foreground italic'>+ {monthEvents.length - 6} eventos...</p>}
                            </div>
                        </div>
                    )
                })}
            </div>

            <footer className="text-[10px] text-center text-gray-400 mt-12 pt-4 border-t">
                Documento gerado automaticamente pelo Portal de Gestão Pedagógica - Editora LT
            </footer>
        </div>

        </>
        )}

        <Dialog open={isModalOpen} onOpenChange={handleModalOpenChange} modal={false}>
              <DialogContent className='no-print'>
                  <DialogHeader>
                      <DialogTitle>{getModalTitle()}</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                      <div className="space-y-2">
                          <Label htmlFor="event-type">Tipo de Evento</Label>
                          <Select 
                              value={currentEventType} 
                              onValueChange={(value) => setCurrentEventType(value === 'none' ? '' : value as EventType)}
                          >
                              <SelectTrigger id="event-type">
                                  <SelectValue placeholder="Nenhum (Dia Normal)" />
                              </SelectTrigger>
                              <SelectContent>
                                  <SelectItem value="none">Nenhum (Dia Normal)</SelectItem>
                                  {eventTypes.map(et => (
                                      <SelectItem key={et.value} value={et.value}>{et.label}</SelectItem>
                                  ))}
                              </SelectContent>
                          </Select>
                      </div>
                      <div className="space-y-2">
                          <Label htmlFor="event-tooltip">Descrição (Tooltip)</Label>
                          <Input 
                              id="event-tooltip" 
                              placeholder="Ex: Feriado de Ano Novo"
                              value={currentTooltip}
                              onChange={(e) => setCurrentTooltip(e.target.value)}
                          />
                      </div>
                      {creatableEventTypes.includes(currentEventType as EventType) && (
                        <div className="flex items-center space-x-2 pt-2">
                          <Checkbox
                            id="create-formation-checkbox"
                            checked={createFormation}
                            onCheckedChange={(checked) => setCreateFormation(!!checked)}
                          />
                          <label
                            htmlFor="create-formation-checkbox"
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                          >
                            Criar formação correspondente no Quadro
                          </label>
                        </div>
                      )}
                      {createFormation && (
                        <div className="space-y-2 pt-2">
                            <Label htmlFor="responsavel-demanda">Responsável pela Demanda</Label>
                            <Select value={currentResponsavelId} onValueChange={setCurrentResponsavelId}>
                                <SelectTrigger id="responsavel-demanda">
                                    <SelectValue placeholder="Selecione um responsável" />
                                </SelectTrigger>
                                <SelectContent>
                                    {admins.map(admin => (
                                        <SelectItem key={admin.id} value={admin.id}>{admin.nome}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <p className="text-sm text-muted-foreground">
                                Uma nova demanda será criada no Diário de Bordo para este responsável.
                            </p>
                        </div>
                       )}
                  </div>
                  <DialogFooter>
                      <Button variant="outline" onClick={() => handleModalOpenChange(false)}>Cancelar</Button>
                      <Button onClick={handleSaveEvent} disabled={loading}>{loading ? <Loader2 className="animate-spin"/> : "Salvar"}</Button>
                  </DialogFooter>
              </DialogContent>
        </Dialog>
      </div>
    </>
  );
}
