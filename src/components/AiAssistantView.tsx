import React, { useState } from 'react';
import { api } from '../services/api';
import {
  Sparkles,
  Send,
  Stethoscope,
  Pill,
  BedDouble,
  ShieldCheck,
  Bot,
  User,
  AlertCircle,
} from 'lucide-react';

export const AiAssistantView: React.FC = () => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<
    Array<{ role: 'user' | 'assistant'; content: string; time: string }>
  >([
    {
      role: 'assistant',
      content:
        'Hello! I am the Smart Care Clinical & Hospital Operations AI Assistant powered by Google Gemini. I can assist with symptom triage analysis, drug interaction evaluations, clinical summary generation, and hospital resource allocations. How can I assist you today?',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const handleSend = async (textToSend?: string) => {
    const input = textToSend || query;
    if (!input.trim() || loading) return;

    const userMsg = {
      role: 'user' as const,
      content: input,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setQuery('');
    setLoading(true);

    try {
      let replyContent = '';

      if (input.toLowerCase().includes('warfarin') || input.toLowerCase().includes('interaction') || input.toLowerCase().includes('drug') || input.toLowerCase().includes('contraindication')) {
        const drugRes = await api.aiCheckDrugInteractions({
          medicines: [input],
        });
        const safeText = drugRes.safe ? '✅ SAFE: No severe contraindications detected.' : '⚠️ WARNING: Potential drug interactions or precautions identified.';
        replyContent = `**Drug Interaction & Safety Analysis:**\n${safeText}\n\n` +
          (drugRes.severeInteractions?.length ? `**Severe Interactions:**\n${drugRes.severeInteractions.map(i => `• ${i.drugs?.join(' + ')}: ${i.description} (Rec: ${i.recommendation})`).join('\n')}\n\n` : '') +
          (drugRes.moderateInteractions?.length ? `**Moderate Precautions:**\n${drugRes.moderateInteractions.map(i => `• ${i.drugs?.join(' + ')}: ${i.description}`).join('\n')}\n\n` : '') +
          (drugRes.allergyWarnings?.length ? `**Allergy Warnings:**\n${drugRes.allergyWarnings.map(a => `• ${a}`).join('\n')}\n\n` : '') +
          (drugRes.dosageGuidance?.length ? `**Dosage Guidance:**\n${drugRes.dosageGuidance.map(d => `• ${d}`).join('\n')}` : '');
      } else {
        const assistRes = await api.aiClinicalAssist({
          symptoms: [input],
          vitalSigns: { bp: '120/80', pulse: 76, temp: '98.6 F' },
        });

        replyContent = `**Clinical Differential & Decision Support:**\n\n` +
          (assistRes.clinicalSummary ? `**Clinical Summary:**\n${assistRes.clinicalSummary}\n\n` : '') +
          (assistRes.differentialDiagnosis?.length ? `**Differential Diagnosis:**\n${assistRes.differentialDiagnosis.map(d => `• **${d.condition}** (${d.probability || 'Probable'}): ${d.reasoning}`).join('\n')}\n\n` : '') +
          (assistRes.emergencyRedFlags?.length ? `**🚨 Emergency Red Flags:**\n${assistRes.emergencyRedFlags.map(r => `• ${r}`).join('\n')}\n\n` : '') +
          (assistRes.recommendedTests?.length ? `**Recommended Diagnostic Tests:**\n${assistRes.recommendedTests.map(t => `• ${t}`).join('\n')}\n\n` : '') +
          (assistRes.treatmentRecommendations?.length ? `**Initial Management & Recommendations:**\n${assistRes.treatmentRecommendations.map(tx => `• ${tx}`).join('\n')}` : '');
      }

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: replyContent,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (error: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `AI Analysis response: ${error.message || 'System encountered an evaluation error.'}`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const samplePrompts = [
    {
      title: 'Triage Acute Chest Pain',
      query: 'Patient presenting with retrosternal crushing chest pain radiating to left arm with diaphoresis for 45 minutes.',
      icon: Stethoscope,
    },
    {
      title: 'Drug Interaction Safety',
      query: 'Evaluate co-administration of Warfarin 5mg daily and Ciprofloxacin 500mg BID for UTI.',
      icon: Pill,
    },
    {
      title: 'Pediatric High Grade Fever',
      query: '3-year-old child with 103.5F fever for 3 days, lethargy, poor oral intake, and mild stridor.',
      icon: ShieldCheck,
    },
  ];

  return (
    <div id="view-ai-assistant" className="p-4 sm:p-6 space-y-6 max-w-5xl mx-auto h-[calc(100vh-5rem)] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 rounded-2xl shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-amber-300" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold">Smart Care Gemini Clinical AI Hub</h1>
            <p className="text-xs text-slate-300">
              Clinical decision support, differential diagnostics, drug interactions & operations intelligence
            </p>
          </div>
        </div>
        <span className="hidden sm:inline-block px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full text-xs font-bold font-mono">
          Gemini 3.7 Flash Active
        </span>
      </div>

      {/* Suggested Prompts */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {samplePrompts.map((p, idx) => {
          const Icon = p.icon;
          return (
            <button
              key={idx}
              onClick={() => handleSend(p.query)}
              className="p-3 bg-white hover:bg-indigo-50/50 border border-slate-200/80 hover:border-indigo-300 rounded-xl text-left transition-all cursor-pointer shadow-xs"
            >
              <div className="flex items-center gap-2 mb-1">
                <Icon className="w-4 h-4 text-indigo-600" />
                <span className="font-bold text-xs text-slate-900">{p.title}</span>
              </div>
              <p className="text-[11px] text-slate-500 line-clamp-2">{p.query}</p>
            </button>
          );
        })}
      </div>

      {/* Chat Area */}
      <div className="flex-1 bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col">
        {/* Messages List */}
        <div className="flex-1 p-4 overflow-y-auto space-y-4">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {m.role === 'assistant' && (
                <div className="w-8 h-8 rounded-xl bg-indigo-100 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4 text-indigo-700" />
                </div>
              )}

              <div
                className={`max-w-[80%] rounded-2xl p-4 text-xs ${
                  m.role === 'user'
                    ? 'bg-indigo-600 text-white rounded-tr-none'
                    : 'bg-slate-50 border border-slate-200/80 text-slate-800 rounded-tl-none whitespace-pre-wrap'
                }`}
              >
                <div className="leading-relaxed">{m.content}</div>
                <span
                  className={`block text-[10px] mt-1.5 ${
                    m.role === 'user' ? 'text-indigo-200 text-right' : 'text-slate-400'
                  }`}
                >
                  {m.time}
                </span>
              </div>

              {m.role === 'user' && (
                <div className="w-8 h-8 rounded-xl bg-slate-900 flex items-center justify-center shrink-0">
                  <User className="w-4 h-4 text-white" />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex gap-3 items-center text-xs text-slate-500 p-2">
              <div className="w-8 h-8 rounded-xl bg-indigo-100 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-amber-500 animate-spin" />
              </div>
              <span>Gemini Clinical AI is evaluating medical records & knowledge base...</span>
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div className="p-3 border-t border-slate-100 bg-slate-50/50 flex gap-2">
          <input
            type="text"
            placeholder="Type clinical query, patient symptoms, or pharmacology question..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            className="flex-1 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-indigo-500"
          />
          <button
            onClick={() => handleSend()}
            disabled={loading || !query.trim()}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            Send
          </button>
        </div>
      </div>
    </div>
  );
};
