
'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CabecalhoDaPagina } from '@/components/layout/cabecalho-da-pagina';

export default function PowerBIPage() {
  return (
    <div className="flex flex-col gap-4 py-6 h-full">
       <CabecalhoDaPagina titulo="Relatórios Power BI" descricao="Visualize seus dashboards interativos." />

      <Card className="h-full min-h-[80vh] flex flex-col">
        <CardHeader>
            <CardTitle>Duque de Caxias - Resultados</CardTitle>
            <CardDescription>
                Dashboard interativo incorporado do Power BI.
            </CardDescription>
        </CardHeader>
        <CardContent className="flex-grow">
            <iframe 
                title="Duque de Caxias - Resultados" 
                width="100%" 
                height="100%" 
                src="https://app.powerbi.com/reportEmbed?reportId=d344eeef-1a02-4680-a68b-aef2f280654f&autoAuth=true&ctid=3923eeac-37fc-448a-96b0-374510edd804" 
                frameBorder="0" 
                allowFullScreen={true}
                className="border-none rounded-b-lg w-full h-full"
            ></iframe>
        </CardContent>
      </Card>
    </div>
  );
}
