// src/utils.js

export const segmentLabel = (seg) => {
  const map = {
    'CAVALOS': '🐴 Cavalos',
    'SERVICOS': '🧰 Serviços',
    'EVENTOS': '🎪 Eventos',
    'EQUIPAMENTOS': '🧲 Equipamentos'
  };
  return map[seg?.toUpperCase()] || seg || "—";
};

export const badgeStatus = (status) => {
  const s = (status || "").toUpperCase();
  if (s === "QUALIFICADO") return "bg-green-100 text-green-800 border-green-200";
  if (s === "AQUECENDO") return "bg-orange-100 text-orange-800 border-orange-200";
  if (s === "ENVIADO") return "bg-blue-100 text-blue-800 border-blue-200";
  return "bg-gray-100 text-gray-800 border-gray-200";
};

// ESSA ERA A FUNÇÃO QUE ESTAVA FALTANDO E CAUSAVA O ERRO!
export const formatMotivos = (motivos) => {
  if (!motivos || !Array.isArray(motivos)) return "";
  return motivos
    .slice(0, 6)
    .map(m => {
      const fator = m.fator || "Fator";
      const impacto = m.impacto > 0 ? `+${m.impacto}` : m.impacto;
      const detalhe = m.detalhe && m.detalhe.toLowerCase() !== "none" ? ` — ${m.detalhe}` : "";
      return `${fator} ${impacto}${detalhe}`;
    })
    .join(" | ");
};

export const downloadCSV = (data, filename) => {
  if (!data || !data.length) return;
  const headers = Object.keys(data[0]);
  
  const csvContent = [
    headers.join(";"),
    ...data.map(row => headers.map(fieldName => {
        let val = row[fieldName];
        if (typeof val === 'object' && val !== null) val = JSON.stringify(val);
        val = String(val || '').replace(/\n/g, ' ').replace(/"/g, '""');
        return `"${val}"`;
    }).join(";"))
  ].join("\n");

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
};