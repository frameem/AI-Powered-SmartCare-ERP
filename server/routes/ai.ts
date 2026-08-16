import { Router, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';

export const aiRouter = Router();

aiRouter.use(authenticateToken);

let aiClient: GoogleGenAI | null = null;

function getAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
}

// POST /api/ai/clinical-assist (Differential Diagnosis & Clinical Guidance)
aiRouter.post('/clinical-assist', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { symptoms, patientAge, gender, vitals, medicalHistory, currentMedications } = req.body;

    if (!symptoms || (Array.isArray(symptoms) && symptoms.length === 0)) {
      res.status(400).json({ success: false, message: 'Patient symptoms are required for clinical assistance.' });
      return;
    }

    const ai = getAIClient();
    if (!ai) {
      // Fallback rule-based diagnostic output if API key is not configured
      res.json({
        success: true,
        data: {
          differentialDiagnoses: [
            {
              condition: 'Clinical Evaluation Required (Offline Analysis)',
              probability: 'High',
              description: 'AI API Key not configured. Please add GEMINI_API_KEY in environment for live AI models.',
              urgency: 'Medium',
            },
          ],
          recommendedInvestigations: [
            'Complete Blood Count (CBC with ESR)',
            'Comprehensive Metabolic Panel (CMP)',
            'Vital Signs Continuous Monitoring',
          ],
          clinicalManagementAdvice: [
            'Obtain comprehensive patient history and physical examination.',
            'Monitor hemodynamics and oxygen saturation levels.',
            'Cross-check patient allergy history before prescribing medication.',
          ],
          redFlagWarnings: [
            'Acute chest pain or respiratory distress requires immediate emergency stabilization.',
          ],
          isSimulated: true,
        },
      });
      return;
    }

    const prompt = `You are a Senior Clinical Decision Support Consultant in a modern Hospital ERP.
Analyze the following patient clinical presentation and provide evidence-based differential diagnosis, diagnostic test suggestions, clinical precautions, and red flag warnings.

PATIENT INFORMATION:
- Age: ${patientAge || 'Adult'}
- Gender: ${gender || 'Unspecified'}
- Primary Symptoms: ${Array.isArray(symptoms) ? symptoms.join(', ') : symptoms}
- Vital Signs: ${JSON.stringify(vitals || {})}
- Known Medical History: ${Array.isArray(medicalHistory) ? medicalHistory.join(', ') : medicalHistory || 'None reported'}
- Current Medications: ${Array.isArray(currentMedications) ? currentMedications.join(', ') : currentMedications || 'None'}

Format your response STRICTLY as valid JSON adhering to this exact schema (no markdown fences, raw JSON object):
{
  "differentialDiagnoses": [
    {
      "condition": "string",
      "probability": "High | Moderate | Low",
      "description": "string explaining reasoning based on symptoms and vitals",
      "urgency": "Emergency | Urgent | Routine"
    }
  ],
  "recommendedInvestigations": [
    "string test name and clinical rationale"
  ],
  "clinicalManagementAdvice": [
    "string actionable clinical guideline step"
  ],
  "redFlagWarnings": [
    "string warning signs requiring immediate escalation"
  ]
}`;

    const result = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const rawText = result.text || '{}';
    let parsedData;
    try {
      parsedData = JSON.parse(rawText);
    } catch {
      const match = rawText.match(/\{[\s\S]*\}/);
      parsedData = match ? JSON.parse(match[0]) : { differentialDiagnoses: [], recommendedInvestigations: [] };
    }

    res.json({
      success: true,
      data: parsedData,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message || 'Error generating AI clinical insights.' });
  }
});

// POST /api/ai/drug-interactions (Drug-Drug & Drug-Allergy Interaction Checker)
aiRouter.post('/drug-interactions', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { medications, allergies, patientId } = req.body;

    if (!medications || !Array.isArray(medications) || medications.length === 0) {
      res.status(400).json({ success: false, message: 'At least one medication is required.' });
      return;
    }

    const ai = getAIClient();
    if (!ai) {
      res.json({
        success: true,
        data: {
          hasSignificantInteractions: false,
          overallRiskLevel: 'Low',
          interactions: [],
          allergyAlerts: allergies && allergies.length > 0 ? [`Review known patient allergies: ${allergies.join(', ')}`] : [],
          recommendations: ['Verify standard dosage guidelines and liver/renal function parameters.'],
          isSimulated: true,
        },
      });
      return;
    }

    const prompt = `You are a Clinical Pharmacologist and Safety Expert in a Hospital ERP.
Analyze the following list of medications and patient known allergies for any harmful Drug-Drug interactions, Drug-Allergy cross-reactions, cumulative toxicity, or dosage precautions.

Medications to evaluate: ${medications.join(', ')}
Patient Known Allergies: ${allergies && allergies.length > 0 ? allergies.join(', ') : 'None documented'}

Return STRICTLY valid JSON with no markdown wrapping:
{
  "hasSignificantInteractions": boolean,
  "overallRiskLevel": "Critical | High | Moderate | Low | Safe",
  "interactions": [
    {
      "drugs": ["Drug A", "Drug B"],
      "severity": "Major | Moderate | Minor",
      "mechanism": "description of biochemical interaction",
      "clinicalRecommendation": "how the physician should adjust dose or substitute"
    }
  ],
  "allergyAlerts": [
    "description of any drug contraindication matching patient allergies"
  ],
  "recommendations": [
    "practical monitoring steps (e.g. check serum creatinine, ECG QT interval)"
  ]
}`;

    const result = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const parsed = JSON.parse(result.text || '{}');
    res.json({ success: true, data: parsed });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message || 'Error checking drug interactions.' });
  }
});

// POST /api/ai/discharge-summary
aiRouter.post('/discharge-summary', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { patientName, admissionDate, dischargeDate, provisionalDiagnosis, finalDiagnosis, hospitalCourse, surgeriesPerformed, dischargeMedications, followUpInstructions } = req.body;

    const ai = getAIClient();
    if (!ai) {
      res.json({
        success: true,
        data: {
          summaryText: `Discharge Summary for ${patientName || 'Patient'}.\nAdmission Date: ${admissionDate}\nDischarge Date: ${dischargeDate}\nFinal Diagnosis: ${finalDiagnosis || provisionalDiagnosis}\nCondition at Discharge: Stable and ambulatory.\nFollow-up: As advised.`,
        },
      });
      return;
    }

    const prompt = `You are a Chief Medical Officer at a prestigious hospital.
Draft an official, highly structured, and comprehensive Clinical Discharge Summary for a discharged inpatient.

PATIENT DETAILS:
- Name: ${patientName}
- Date of Admission: ${admissionDate}
- Date of Discharge: ${dischargeDate}
- Provisional Diagnosis on Admission: ${provisionalDiagnosis}
- Final Clinical Diagnosis: ${finalDiagnosis}
- Clinical Course & Interventions: ${hospitalCourse}
- Procedures / Surgeries Performed: ${surgeriesPerformed || 'None'}
- Discharge Medications: ${dischargeMedications}
- Follow-up Plan & Diet Instructions: ${followUpInstructions}

Generate a clear, professional medical discharge report with headings:
1. Executive Case Summary
2. Brief Hospital Course & Clinical Milestones
3. Final Diagnoses & Secondary Comorbidities
4. Discharge Prescription & Administration Schedule
5. Warning Signs & When to Return to Emergency
6. Follow-up Clinic Consultation Plan`;

    const result = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: prompt,
    });

    res.json({
      success: true,
      data: {
        summaryText: result.text,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message || 'Error generating discharge summary.' });
  }
});

// POST /api/ai/lab-evaluate
aiRouter.post('/lab-evaluate', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { testName, resultValue, normalRange, unit, patientAge, gender, clinicalContext } = req.body;

    const ai = getAIClient();
    if (!ai) {
      res.json({
        success: true,
        data: {
          isAbnormal: false,
          summary: `Evaluation for ${testName || 'Lab Test'}: Value ${resultValue} ${unit || ''} with reference range ${normalRange || 'N/A'}. (Offline Analysis)`,
          riskIndicators: ['Please correlate clinically with patient signs and symptoms.'],
          recommendations: ['Routine follow-up or repeat testing if symptoms persist.'],
          isSimulated: true,
        },
      });
      return;
    }

    const prompt = `You are a Laboratory Consultant Pathologist.
Analyze the following diagnostic lab test result in clinical context:
Test: ${testName}
Observed Value: ${resultValue} ${unit || ''}
Reference/Normal Range: ${normalRange} ${unit || ''}
Patient: ${patientAge ? patientAge + ' yrs' : 'Adult'}, Gender: ${gender || 'Unspecified'}
Clinical Context / Notes: ${clinicalContext || 'Routine medical checkup'}

Return STRICTLY valid JSON with no markdown formatting:
{
  "isAbnormal": boolean,
  "summary": "concise clinical interpretation of the finding",
  "riskIndicators": ["key risk factor or physiological implication"],
  "recommendations": ["next diagnostic steps or specialist referrals"]
}`;

    const result = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const parsed = JSON.parse(result.text || '{}');
    res.json({ success: true, data: parsed });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message || 'Error evaluating lab test.' });
  }
});
