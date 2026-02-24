import React, { useState, useEffect } from 'react';
import { safeRequest } from './services/api';
import { segmentLabel, badgeStatus, formatMotivos, downloadCSV } from './utils';
import { LayoutDashboard, Users, Handshake, PlusCircle, PlayCircle, Search, Download, RefreshCw, ChevronRight, XCircle } from 'lucide-react';

export default function App() {
  const [currentPage, setCurrentPage] = useState('visao_geral');
  const [notification, setNotification] = useState(null);

  const notify = (msg, type = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const renderContent = () => {
    switch (currentPage) {
      case 'visao_geral': return <OverviewPage />;
      case 'leads': return <LeadsPage notify={notify} />;
      case 'parceiros': return <PartnersPage notify={notify} />;
      case 'criar_lead': return <CreateLeadPage notify={notify} />;
      case 'roteiro': return <DemoScriptPage notify={notify} />;
      default: return <OverviewPage />;
    }
  };

  return (
    <div className="flex h-screen bg-gray-50 text-slate-900 font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col shadow-lg shrink-0">
        <div className="p-6 border-b border-slate-700">
          <h1 className="text-xl font-bold text-yellow-500">Growth Equestre</h1>
          <p className="text-xs text-slate-400 mt-1">Admin MVP • MG/SP/GO</p>
        </div>
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          <SidebarItem icon={<LayoutDashboard size={18}/>} label="Visão Geral" active={currentPage === 'visao_geral'} onClick={() => setCurrentPage('visao_geral')} />
          <SidebarItem icon={<Users size={18}/>} label="Leads" active={currentPage === 'leads'} onClick={() => setCurrentPage('leads')} />
          <SidebarItem icon={<Handshake size={18}/>} label="Parceiros" active={currentPage === 'parceiros'} onClick={() => setCurrentPage('parceiros')} />
          <SidebarItem icon={<PlusCircle size={18}/>} label="Criar Lead (Demo)" active={currentPage === 'criar_lead'} onClick={() => setCurrentPage('criar_lead')} />
          <SidebarItem icon={<PlayCircle size={18}/>} label="Roteiro de Demo" active={currentPage === 'roteiro'} onClick={() => setCurrentPage('roteiro')} />
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto p-8 relative">
        {notification && (
          <div className={`fixed top-4 right-4 px-6 py-3 rounded-lg shadow-xl z-50 text-white font-medium ${notification.type === 'error' ? 'bg-red-500' : 'bg-green-600'}`}>
            {notification.msg}
          </div>
        )}
        <div className="max-w-[1600px] mx-auto"> {/* Aumentei a largura máxima para caber a tabela grande */}
             {renderContent()}
        </div>
      </main>
    </div>
  );
}

const SidebarItem = ({ icon, label, active, onClick }) => (
  <button 
    onClick={onClick}
    className={`flex items-center w-full px-4 py-3 rounded-lg transition-all ${active ? 'bg-slate-700 text-yellow-400 shadow-sm' : 'hover:bg-slate-800 text-slate-300'}`}
  >
    <span className="mr-3">{icon}</span>
    <span className="text-sm font-medium">{label}</span>
  </button>
);

// --- PÁGINAS ---

// 1. VISÃO GERAL
const OverviewPage = () => {
  const [stats, setStats] = useState({ total: 0, qualificados: 0, aquecendo: 0, conversao: 0 });
  const [partners, setPartners] = useState([]);
  const [ufFilter, setUfFilter] = useState("");

  const loadData = async () => {
    try {
        const { data: leads } = await safeRequest('GET', '/leads');
        if (leads) {
            const total = leads.length;
            const qualif = leads.filter(l => (l.status || '').toUpperCase() === 'QUALIFICADO').length;
            const aquecendo = leads.filter(l => (l.status || '').toUpperCase() === 'AQUECENDO').length;
            setStats({
                total,
                qualificados: qualif,
                aquecendo,
                conversao: total ? ((qualif / total) * 100).toFixed(1) : 0
            });
        }
        const params = ufFilter ? { uf: ufFilter } : {};
        const { data: pSummary } = await safeRequest('GET', '/partners/summary', null, params);
        if (pSummary) setPartners(pSummary.sort((a,b) => b.total - a.total));
    } catch(e) { console.error(e); }
  };

  useEffect(() => { loadData(); }, [ufFilter]);

  const totalPartners = partners.reduce((acc, curr) => acc + (parseInt(curr.total) || 0), 0);

  return (
    <div className="space-y-8 animate-fadeIn max-w-6xl pb-10">
      
      {/* 1. Cabeçalho Igual ao Streamlit */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Admin — Growth Equestre (MVP)</h1>
        <p className="text-slate-500 mt-2">Acompanhe leads, priorize atendimento e explore parceiros por UF/segmento — sem telas técnicas.</p>
      </div>

      {/* 2. KPIs de Leads */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KPICard title="Leads (total)" value={stats.total} />
        <KPICard title="Qualificados" value={stats.qualificados} />
        <KPICard title="Aquecendo" value={stats.aquecendo} />
        <KPICard title="Conversão p/ qualificado" value={`${stats.conversao}%`} />
      </div>

      <div className="h-px bg-slate-200 my-8"></div>

      {/* 3. Seção Parceiros */}
      <div>
        <h3 className="text-2xl font-bold text-slate-800 mb-4">Parceiros (diretório)</h3>
        
        {/* Filtro UF (Alinhado à esquerda como no Streamlit) */}
        <div className="w-full max-w-xs mb-6">
            <label className="block text-sm font-bold text-slate-700 mb-1">UF</label>
            <select 
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                value={ufFilter} 
                onChange={e => setUfFilter(e.target.value)}
            >
                <option value="">MG/SP/GO (Todas)</option>
                <option value="SP">SP</option>
                <option value="MG">MG</option>
                <option value="GO">GO</option>
            </select>
        </div>

        {/* Cards de Parceiros */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
             <KPICard title="Total de parceiros" value={totalPartners} />
             {partners.slice(0, 3).map((p, idx) => (
                <KPICard key={idx} title={segmentLabel(p.segmento)} value={p.total} />
             ))}
        </div>

        {/* Tabela de Resumo (Que faltava) */}
        <div>
            <h4 className="text-lg font-bold text-slate-800 mb-3">Resumo completo (tabela)</h4>
            {partners.length > 0 ? (
                <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-sm">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 border-b font-semibold text-slate-600">
                            <tr>
                                <th className="p-3 pl-4">Segmento</th>
                                <th className="p-3">Total</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {partners.map((row, i) => (
                                <tr key={i} className="hover:bg-slate-50">
                                    <td className="p-3 pl-4 text-slate-700">{segmentLabel(row.segmento)}</td>
                                    <td className="p-3 font-bold text-slate-900">{row.total}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div className="p-4 bg-slate-50 rounded text-slate-500 italic">Sem dados para exibir.</div>
            )}
        </div>
      </div>

      <div className="h-px bg-slate-200 my-8"></div>

      {/* 4. Rodapé "Como Usar" */}
      <div className="bg-slate-50 p-6 rounded-xl border border-slate-100">
        <h3 className="text-xl font-bold text-slate-800 mb-4">Como usar (bem direto)</h3>
        <ul className="list-disc pl-5 space-y-2 text-slate-600">
            <li><strong>Leads:</strong> crie/receba leads → calcule score → priorize <strong className="text-green-700">✅ Qualificados</strong>.</li>
            <li><strong>Parceiros:</strong> filtre por UF/segmento e exporte CSV para prospecção.</li>
            <li><strong>Roteiro de demo:</strong> gera um cenário completo em 1 clique para o pitch.</li>
        </ul>
      </div>
    </div>
  );
};

// 2. LEADS (ATUALIZADA COM MAIS COLUNAS E DETALHES COMPLETOS)
const LeadsPage = ({ notify }) => {
  const [leads, setLeads] = useState([]);
  const [filters, setFilters] = useState({ status: '', uf: '', segment: '', minScore: 0 });
  const [selectedLead, setSelectedLead] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchLeads = async () => {
    setLoading(true);
    const params = {};
    if (filters.status) params.status = filters.status;
    if (filters.uf) params.uf = filters.uf;
    if (filters.segment) params.segment = filters.segment;
    if (filters.minScore > 0) params.minScore = filters.minScore;

    const { data, error } = await safeRequest('GET', '/leads', null, params);
    if (error) {
        notify("Erro ao carregar: " + error, 'error');
        setLeads([]);
    } else {
        setLeads(data || []);
    }
    setLoading(false);
  };

  useEffect(() => { fetchLeads(); }, []);

  const handleScore = async () => {
    if (!selectedLead) return;
    const { data, error } = await safeRequest('POST', `/leads/${selectedLead.id}/score`);
    if (error) notify("Erro Score: " + error, 'error');
    else {
        notify("Score atualizado!");
        setSelectedLead({ ...selectedLead, ...data });
        setLeads(prev => prev.map(l => l.id === selectedLead.id ? { ...l, ...data } : l));
    }
  };

  const handleHandoff = async () => {
    if (!selectedLead) return;
    const { error } = await safeRequest('POST', '/handoff', { lead_id: selectedLead.id, channel: 'admin' });
    if (error) notify("Erro Handoff: " + error, 'error');
    else {
        notify("Lead enviado (Handoff)!");
        const updated = { ...selectedLead, status: 'ENVIADO' };
        setSelectedLead(updated);
        setLeads(prev => prev.map(l => l.id === selectedLead.id ? updated : l));
    }
  };

  // Header styles para a tabela
  const thClass = "p-3 font-semibold text-slate-600 whitespace-nowrap";
  const tdClass = "p-3 whitespace-nowrap border-b border-slate-50";

  return (
    <div className="h-[calc(100vh-100px)] flex flex-col space-y-4">
      
      {/* Topo e Botões */}
      <div className="flex justify-between items-end">
         <h2 className="text-2xl font-bold text-slate-800">Leads</h2>
         <div className="flex gap-2">
            <button onClick={fetchLeads} className="bg-white border border-slate-300 px-4 py-2 rounded hover:bg-slate-50 flex items-center gap-2 shadow-sm text-sm font-medium"><RefreshCw size={16}/> Atualizar lista</button>
            <button onClick={() => downloadCSV(leads, 'leads.csv')} className="bg-white border border-slate-300 px-4 py-2 rounded hover:bg-slate-50 flex items-center gap-2 shadow-sm text-sm font-medium"><Download size={16}/> Baixar CSV</button>
         </div>
      </div>

      {/* Filtros */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
         <select className="input-field border p-2 rounded w-full text-sm" onChange={e => setFilters({...filters, status: e.target.value})}>
            <option value="">Status: Todos</option><option value="QUALIFICADO">Qualificado</option><option value="AQUECENDO">Aquecendo</option><option value="ENVIADO">Enviado</option>
         </select>
         <select className="input-field border p-2 rounded w-full text-sm" onChange={e => setFilters({...filters, uf: e.target.value})}>
            <option value="">UF: Todas</option><option value="SP">SP</option><option value="MG">MG</option><option value="GO">GO</option>
         </select>
         <select className="input-field border p-2 rounded w-full text-sm" onChange={e => setFilters({...filters, segment: e.target.value})}>
            <option value="">Segmento: Todos</option><option value="CAVALOS">Cavalos</option><option value="SERVICOS">Serviços</option>
         </select>
         <button onClick={fetchLeads} className="bg-slate-900 text-white p-2 rounded w-full flex justify-center items-center hover:bg-slate-800"><Search size={16}/></button>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-6 overflow-hidden">
        
        {/* TABELA DE LEADS (Expandida com mais colunas e Scroll Horizontal) */}
        <div className="lg:col-span-2 bg-white rounded-lg border border-slate-200 overflow-hidden flex flex-col shadow-sm">
            <div className="overflow-auto flex-1 custom-scrollbar">
                <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
                        <tr>
                            <th className={thClass}>Nome</th>
                            <th className={thClass}>UF</th>
                            <th className={thClass}>Cidade</th>
                            <th className={thClass}>Segmento</th>
                            <th className={thClass}>Orçamento</th>
                            <th className={thClass}>Prazo</th>
                            <th className={thClass}>Score</th>
                            <th className={thClass}>Status</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                        {leads.map(lead => (
                            <tr key={lead.id} onClick={() => setSelectedLead(lead)} 
                                className={`cursor-pointer hover:bg-slate-50 transition-colors ${selectedLead?.id === lead.id ? 'bg-indigo-50 border-l-4 border-indigo-600' : ''}`}>
                                <td className={`${tdClass} font-medium text-slate-900`}>{lead.nome}</td>
                                <td className={tdClass}>{lead.uf}</td>
                                <td className={tdClass}>{lead.cidade || '—'}</td>
                                <td className={tdClass}>{segmentLabel(lead.segmento_interesse)}</td>
                                <td className={tdClass}>{lead.orcamento_faixa || '—'}</td>
                                <td className={tdClass}>{lead.prazo_compra || '—'}</td>
                                <td className={`${tdClass} font-bold text-slate-700`}>{lead.score}</td>
                                <td className={tdClass}><span className={`px-2 py-1 rounded-full text-xs font-bold border ${badgeStatus(lead.status)}`}>{lead.status}</span></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {leads.length === 0 && !loading && (
                    <div className="p-10 text-center text-slate-400">Nenhum lead encontrado com estes filtros.</div>
                )}
            </div>
        </div>

        {/* DETALHES DO LEAD (Painel Completo) */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm flex flex-col h-full overflow-hidden">
            {selectedLead ? (
                <div className="flex flex-col h-full">
                    {/* Cabeçalho do Detalhe */}
                    <div className="p-6 border-b border-slate-100 bg-slate-50">
                        <h3 className="text-xl font-bold text-slate-800">{selectedLead.nome}</h3>
                        <p className="text-xs text-slate-400 uppercase mt-1 tracking-wider break-all">ID: {selectedLead.id}</p>
                    </div>

                    {/* Conteúdo com Scroll */}
                    <div className="p-6 overflow-y-auto flex-1 space-y-6">
                        
                        {/* Dados Principais */}
                        <div>
                            <h4 className="font-bold text-slate-700 mb-3 text-sm uppercase">Dados do Lead</h4>
                            <div className="grid grid-cols-1 gap-y-3 text-sm">
                                <DetailRow label="Email" value={selectedLead.email} />
                                <DetailRow label="WhatsApp" value={selectedLead.whatsapp} />
                                <DetailRow label="UF" value={selectedLead.uf} />
                                <DetailRow label="Cidade" value={selectedLead.cidade} />
                                <DetailRow label="Segmento" value={segmentLabel(selectedLead.segmento_interesse)} />
                                <DetailRow label="Orçamento" value={selectedLead.orcamento_faixa} />
                                <DetailRow label="Prazo" value={selectedLead.prazo_compra} />
                            </div>
                        </div>

                        {/* Explicação do Score */}
                        <div>
                            <div className="flex justify-between items-center mb-3">
                                <h4 className="font-bold text-slate-700 text-sm uppercase">Explicação do Score</h4>
                                <span className="bg-slate-200 text-slate-800 px-2 py-1 rounded text-xs font-bold">Score: {selectedLead.score}</span>
                            </div>
                            
                            <div className="bg-slate-50 rounded-lg p-4 border border-slate-100">
                                {selectedLead.score_motivos && selectedLead.score_motivos.length > 0 ? (
                                    <ul className="space-y-2 text-sm">
                                        {selectedLead.score_motivos.map((m, i) => (
                                            <li key={i} className="flex justify-between items-start">
                                                <span className="text-slate-600 flex-1 pr-2">• {m.fator} {m.detalhe && m.detalhe !== 'None' ? `(${m.detalhe})` : ''}</span>
                                                <span className={`font-bold whitespace-nowrap ${m.impacto > 0 ? 'text-green-600' : 'text-red-500'}`}>
                                                    {m.impacto > 0 ? '+' : ''}{m.impacto}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-slate-400 italic text-sm text-center">Score ainda não calculado.</p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Rodapé com Ações */}
                    <div className="p-4 border-t border-slate-100 bg-slate-50">
                        <p className="text-xs text-slate-500 mb-3 text-center">Fluxo típico: calcular score → handoff.</p>
                        <div className="flex gap-3">
                            <button onClick={handleScore} className="flex-1 bg-indigo-600 text-white py-2.5 rounded-md hover:bg-indigo-700 font-medium transition-colors shadow-sm flex justify-center items-center gap-2">
                                🧠 Calcular Score
                            </button>
                            <button onClick={handleHandoff} className="flex-1 bg-white border border-indigo-600 text-indigo-600 py-2.5 rounded-md hover:bg-indigo-50 font-medium transition-colors shadow-sm flex justify-center items-center gap-2">
                                📤 Handoff
                            </button>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center h-full text-slate-400 p-10 text-center">
                    <ChevronRight size={48} className="opacity-20 mb-4"/>
                    <p className="font-medium">Selecione um lead na tabela</p>
                    <p className="text-sm opacity-70">Os detalhes aparecerão aqui.</p>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

// Componente auxiliar para linhas de detalhe
const DetailRow = ({ label, value }) => (
    <div className="flex justify-between border-b border-slate-100 pb-1 last:border-0 last:pb-0">
        <span className="text-slate-500">{label}:</span>
        <span className="font-medium text-slate-800 text-right truncate pl-4">{value || '—'}</span>
    </div>
);

// 3. PARCEIROS
const PartnersPage = ({ notify }) => {
    const [partners, setPartners] = useState([]);
    const [filters, setFilters] = useState({ uf: '', segment: '', q: '' });

    const fetchPartners = async () => {
        const { data, error } = await safeRequest('GET', '/partners', null, filters);
        if (error) notify(error, 'error');
        else setPartners(data || []);
    };

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold">Parceiros</h2>
            <div className="bg-white p-4 rounded-lg border shadow-sm flex gap-4">
                <input className="border p-2 rounded flex-1" placeholder="Buscar..." value={filters.q} onChange={e => setFilters({...filters, q: e.target.value})} />
                <button onClick={fetchPartners} className="bg-slate-900 text-white px-4 rounded">Buscar</button>
            </div>
            <div className="bg-white rounded-lg border overflow-hidden">
                <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 border-b">
                        <tr><th className="p-3">Empresa</th><th className="p-3">CNPJ</th><th className="p-3">Cidade/UF</th><th className="p-3">Segmento</th></tr>
                    </thead>
                    <tbody>
                        {partners.map(p => (
                            <tr key={p.id} className="hover:bg-slate-50 border-b">
                                <td className="p-3 font-medium">{p.nome_fantasia || p.razao_social}</td>
                                <td className="p-3 text-slate-500">{p.cnpj}</td>
                                <td className="p-3">{p.municipio_nome}/{p.uf}</td>
                                <td className="p-3">{segmentLabel(p.segmento)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

// 4. CRIAR LEAD (COMPLETA E CORRIGIDA)
const CreateLeadPage = ({ notify }) => {
    // ESTADO DO FORMULÁRIO (Igual à imagem 1)
    const [form, setForm] = useState({ 
        nome: 'Visitante Demo', 
        whatsapp: '', 
        email: '', 
        uf: 'MG', 
        cidade: '', 
        segmento: 'CAVALOS', 
        orcamento: '', 
        prazo: '' 
    });

    // ESTADO DOS CHECKBOXES
    const [events, setEvents] = useState({ view: true, hook: true, cta: true });

    // ENVIO
    const handleSubmit = async () => {
        const payload = {
            nome: form.nome, 
            whatsapp: form.whatsapp || null, 
            email: form.email || null,
            uf: form.uf, 
            cidade: form.cidade || null, 
            segmento_interesse: form.segmento,
            orcamento_faixa: form.orcamento || null, 
            prazo_compra: form.prazo || null
        };
        
        const { data: lead, error } = await safeRequest('POST', '/leads', payload);
        
        if (error) {
            return notify("Erro ao criar lead: " + error, 'error');
        }

        notify(`Lead criado com sucesso: ${lead.nome}`);
        
        // Simular Funil
        if (lead.id) {
            if (events.view) await safeRequest('POST', '/events', { lead_id: lead.id, event_type: 'page_view' });
            if (events.hook) await safeRequest('POST', '/events', { lead_id: lead.id, event_type: 'hook_complete' });
            if (events.cta) await safeRequest('POST', '/events', { lead_id: lead.id, event_type: 'cta_click' });
            
            // Score
            await safeRequest('POST', `/leads/${lead.id}/score`);
            notify('Ações do funil simuladas e Score calculado! ✅');
        }
    };

    // CLASSES DE ESTILO
    const labelClass = "block text-sm font-medium text-slate-600 mb-1";
    const inputClass = "w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white";

    return (
        <div className="space-y-6">
            {/* Cabeçalho */}
            <div>
                <h1 className="text-2xl font-bold text-slate-900">Admin — Growth Equestre (MVP)</h1>
                <p className="text-slate-500 mt-1">Acompanhe leads, priorize atendimento e explore parceiros por UF/segmento.</p>
            </div>

            <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm">
                <h2 className="text-xl font-bold mb-2 text-slate-800">Criar lead (demo)</h2>
                <p className="text-sm text-slate-500 mb-8">Crie um lead de demonstração e (opcionalmente) simule ações do funil.</p>
                
                {/* GRID DO FORMULÁRIO */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    
                    <div>
                        <label className={labelClass}>Nome</label>
                        <input className={inputClass} value={form.nome} onChange={e => setForm({...form, nome: e.target.value})} />
                    </div>
                    <div>
                        <label className={labelClass}>UF</label>
                        <select className={inputClass} value={form.uf} onChange={e => setForm({...form, uf: e.target.value})}>
                            <option value="MG">MG</option><option value="SP">SP</option><option value="GO">GO</option>
                        </select>
                    </div>

                    <div>
                        <label className={labelClass}>WhatsApp (opcional)</label>
                        <input className={inputClass} value={form.whatsapp} onChange={e => setForm({...form, whatsapp: e.target.value})} />
                    </div>
                    <div>
                        <label className={labelClass}>Cidade (opcional)</label>
                        <input className={inputClass} value={form.cidade} onChange={e => setForm({...form, cidade: e.target.value})} />
                    </div>

                    <div>
                        <label className={labelClass}>E-mail (opcional)</label>
                        <input className={inputClass} value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
                    </div>
                    <div>
                        <label className={labelClass}>Segmento de interesse</label>
                        <select className={inputClass} value={form.segmento} onChange={e => setForm({...form, segmento: e.target.value})}>
                           <option value="CAVALOS">Cavalos</option>
                           <option value="EQUIPAMENTOS">Equipamentos</option>
                           <option value="SERVICOS">Serviços</option>
                           <option value="EVENTOS">Eventos</option>
                        </select>
                    </div>

                    <div>
                        <label className={labelClass}>Faixa de orçamento</label>
                        <select className={inputClass} value={form.orcamento} onChange={e => setForm({...form, orcamento: e.target.value})}>
                           <option value="">Selecione...</option>
                           <option value="0-5k">0-5k</option>
                           <option value="5k-20k">5k-20k</option>
                           <option value="20k-60k">20k-60k</option>
                           <option value="60k+">60k+</option>
                        </select>
                    </div>
                    <div>
                        <label className={labelClass}>Prazo</label>
                        <select className={inputClass} value={form.prazo} onChange={e => setForm({...form, prazo: e.target.value})}>
                           <option value="">Selecione...</option>
                           <option value="7d">7 dias</option>
                           <option value="30d">30 dias</option>
                           <option value="90d">90 dias</option>
                        </select>
                    </div>
                </div>

                {/* SIMULAÇÃO DE FUNIL */}
                <div className="mb-8">
                    <h3 className="font-bold text-lg text-slate-800 mb-4">Simular ações do funil (para o score fazer sentido)</h3>
                    <div className="flex flex-wrap gap-6">
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input type="checkbox" className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500 border-gray-300" 
                                checked={events.view} onChange={e => setEvents({...events, view: e.target.checked})}/> 
                            <span className="text-slate-700">Visita (page view)</span>
                        </label>
                        
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input type="checkbox" className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500 border-gray-300"
                                checked={events.hook} onChange={e => setEvents({...events, hook: e.target.checked})}/> 
                            <span className="text-slate-700">Completou o quiz/calculadora (hook)</span>
                        </label>
                        
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input type="checkbox" className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500 border-gray-300"
                                checked={events.cta} onChange={e => setEvents({...events, cta: e.target.checked})}/> 
                            <span className="text-slate-700">Clique no CTA/WhatsApp</span>
                        </label>
                    </div>
                </div>

                {/* BOTÃO */}
                <div>
                    <button 
                        onClick={handleSubmit} 
                        className="bg-white border border-green-500 text-green-600 hover:bg-green-50 px-6 py-2 rounded-md font-medium transition-colors flex items-center gap-2"
                    >
                        ✅ Criar lead e simular funil
                    </button>
                </div>
            </div>
        </div>
    );
};

// 5. ROTEIRO DE DEMO
const DemoScriptPage = ({ notify }) => {
    const runScenarios = async () => {
        notify("Gerando cenários... aguarde.");
        const scenarios = [
            { nome: "Lead Demo — Alta intenção", uf: "SP", cidade: "São Paulo", seg: "EQUIPAMENTOS", orc: "60k+", prazo: "7d", events: ["page_view", "hook_complete", "cta_click"] },
            { nome: "Lead Demo — Médio", uf: "MG", cidade: "Belo Horizonte", seg: "SERVICOS", orc: "20k-60k", prazo: "30d", events: ["page_view", "hook_complete"] },
            { nome: "Lead Demo — Curioso", uf: "GO", cidade: "Goiânia", seg: "EVENTOS", orc: "0-5k", prazo: "90d", events: ["page_view"] },
        ];
        for (const s of scenarios) {
            const { data: lead } = await safeRequest('POST', '/leads', { nome: s.nome, uf: s.uf, cidade: s.cidade, segmento_interesse: s.seg, orcamento_faixa: s.orc, prazo_compra: s.prazo });
            if (lead?.id) {
                for (const ev of s.events) await safeRequest('POST', '/events', { lead_id: lead.id, event_type: ev });
                await safeRequest('POST', `/leads/${lead.id}/score`);
            }
        }
        notify("Cenários criados com sucesso!");
    };

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold">Roteiro de Demo</h2>
            <div className="p-6 bg-white border rounded-xl shadow-sm">
                <h3 className="font-bold mb-2">1) Gerar Cenário Completo</h3>
                <p className="text-sm text-slate-500 mb-4">Cria 3 leads (Alta, Média e Baixa intenção) automaticamente.</p>
                <button onClick={runScenarios} className="bg-slate-900 text-white px-4 py-2 rounded hover:bg-slate-800">🚀 Criar Cenário (3 Leads)</button>
            </div>
        </div>
    );
};

// KPI Component
const KPICard = ({ title, value, color = "text-slate-900" }) => (
  <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
    <p className="text-xs text-slate-500 uppercase font-bold tracking-wide">{title}</p>
    <p className={`text-3xl font-extrabold mt-2 ${color}`}>{value !== undefined ? value : '...'}</p>
  </div>
);