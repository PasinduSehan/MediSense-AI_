from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas import ChatRequest, ChatResponse
from app.models import User
from app.auth.deps import get_current_user
from app.services.ai_service import call_grok_chat, openai_client

router = APIRouter(prefix="/chat", tags=["chat"])


@router.post("/guidance", response_model=ChatResponse)
async def health_guidance(body: ChatRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    message = body.message
    context = body.context or {}
    lower = message.lower()
    
    # Build AI prompt context from user profile and frontend metadata
    context_elements = [f"User medical conditions: {user.medical_conditions}. Allergies: {user.allergies}."]
    if context.get("hasReport"):
        context_elements.append("The user has a recent medical report analyzed.")
    if context.get("hasRx"):
        context_elements.append("The user has a parsed prescription plan available.")
    if isinstance(context.get("healthMetrics"), dict):
        metrics = context["healthMetrics"]
        context_elements.append(
            f"Latest health metrics: systolic {metrics.get('systolic', 'N/A')}, diastolic {metrics.get('diastolic', 'N/A')}, blood sugar {metrics.get('bloodSugar', 'N/A')}, LDL {metrics.get('ldl', 'N/A')}."
        )
    if context.get("healthScore") is not None:
        context_elements.append(f"Current health score: {context.get('healthScore')} / 100.")

    context_str = " ".join(context_elements)

    # Real AI completion if OpenAI or Grok is configured
    reply = None
    prompt = (
        f"You are MediSense AI, a helpful virtual medical assistant. "
        f"Answer this query: '{message}'. "
        f"Use the following context to improve your response: {context_str}. "
        f"Answer concisely and note that this is educational advice and not a diagnosis."
    )

    if openai_client:
        try:
            response = openai_client.chat.completions.create(
                model="gpt-4o",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.3
            )
            reply = response.choices[0].message.content.strip()
        except Exception as e:
            print(f"OpenAI chat failed, falling back to local answers: {e}")

    if not reply:
        grok_reply = call_grok_chat(prompt)
        if grok_reply:
            reply = grok_reply.strip()

    # Conversational Fallback Engine
    if not reply:
        if "chest" in lower or "breath" in lower or "emergency" in lower or "choking" in lower:
            reply = "⚠️ Warning: Potential emergency pattern detected. If you are experiencing chest pain, severe breathing problems, or sudden numbness, please call emergency services (911) immediately. Do not wait for an online assessment."
        elif "allergy" in lower or "allergic" in lower:
            reply = f"Based on your profile, your recorded allergies are: {', '.join(user.allergies) if user.allergies else 'None registered'}. Avoid foods or drugs containing these elements. Consult an allergist for severe symptoms."
        elif any(term in lower for term in ["cholesterol", "ldl", "hdl", "triglyceride", "lipid"]):
            if isinstance(context.get("healthMetrics"), dict):
                metrics = context["healthMetrics"]
                ldl = metrics.get("ldl")
                total = metrics.get("cholesterol") or metrics.get("totalCholesterol")
                if ldl is not None:
                    if isinstance(ldl, (int, float)) and ldl < 100:
                        reply = f"Your LDL of {ldl} mg/dL is within the optimal range. Keep focusing on fiber-rich foods and regular exercise to maintain it."
                    else:
                        reply = f"Your LDL of {ldl} mg/dL is elevated. Lowering LDL with diet, exercise, and clinical guidance can reduce cardiovascular risk."
                else:
                    reply = "Cholesterol risk depends on LDL, HDL, and total cholesterol. I can help interpret these values if you share the numbers from your report."
            else:
                reply = "Cholesterol levels are best interpreted with lab values. Please share your LDL or total cholesterol values for a clearer answer."
        elif "diet" in lower or "eat" in lower or "food" in lower:
            reply = "A healthy diet is key to medical wellness. We recommend increasing fiber intake, eating leafy greens to support hemoglobin, and limiting saturated fats to manage your cholesterol."
        elif "together" in lower or "interaction" in lower or "interacting" in lower or "drug" in lower or "medicine" in lower:
            if context.get("hasRx"):
                reply = "I can help review your prescription plan. Please list the specific medicines you are asking about, and I will summarize common interaction risks. Always verify with your prescribing clinician."
            else:
                reply = "To safely answer medicine interaction questions, I need the exact medicine names. Please share which drugs you are taking together."
        elif "statin" in lower or "atorvastatin" in lower:
            reply = "Atorvastatin is a statin commonly prescribed to lower LDL cholesterol. It is best taken at bedtime. Avoid grapefruit juice, and contact your doctor if you experience muscle aches."
        elif "metformin" in lower:
            reply = "Metformin helps manage blood sugar levels in type 2 diabetes. It is important to take Metformin with meals to reduce stomach upset. Never double doses."
        elif any(term in lower for term in ["depression", "depressed", "anxiety", "stress", "mood disorder", "mental health"]):
            reply = (
                "Depression is a common mood disorder that can cause persistent sadness, low energy, and loss of interest in daily activities. "
                "It is not a sign of weakness, and it can be managed with emotional support, healthy habits, and professional care. "
                "If you or someone else is in immediate danger, contact local emergency services or a mental health crisis line right away."
            )
        elif "result" in lower or "meaning" in lower or "explain" in lower or "interpret" in lower:
            if context.get("hasReport"):
                reply = "Your recent report has been analyzed. I can explain specific lab findings, results meaning, and when to seek care. Please ask about a particular value or section for the best answer."
            else:
                reply = "I can help explain medical results if you provide a specific lab result or test finding from your report."
        else:
            reply = "I can help explain labs, medications, and wellness guidance. Please share a specific question or list the medicines and values you want help with."

    emergency = any(w in lower for w in ["chest pain", "short of breath", "can't breathe", "emergency"])
    return ChatResponse(success=True, reply=reply, emergency=emergency)
