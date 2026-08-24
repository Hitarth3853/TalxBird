import os
import re

file_path = r"c:\Users\hitarth\OneDrive\Desktop\hitarth\backend\app\services\resume_selection_agent.py"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# Replace imports
content = content.replace(
    "from app.services.ai_provider import get_llm_provider, get_embedding_provider",
    "from app.ai.gateway import AIGateway\nfrom app.ai.fallback import FallbackEngine"
)

# Replace embedding provider setup
content = content.replace(
    "embedding_provider = get_embedding_provider()",
    "# Using AIGateway for embeddings"
)

# Replace embedding calls
content = content.replace(
    "await embedding_provider.generate_embedding(job_text)",
    "await AIGateway.generate_embedding(job_text)"
)
content = content.replace(
    "await embedding_provider.generate_embedding(app_text)",
    "await AIGateway.generate_embedding(app_text)"
)

# Replace LLM provider setup
content = content.replace(
    "llm_provider = get_llm_provider()",
    "# Using AIGateway for structured JSON"
)

# Replace Prompt and JSON generation
llm_try_block = """                        prompt = _build_hiring_sheet_prompt(job, applicant_ai, item["resume_text"])
                        sheet_content = await llm_provider.generate_json(prompt)"""
gateway_call = """                        context = {
                            "job": {
                                "title": job.title,
                                "requirements": job.requirements,
                                "intelligence": job.intelligence
                            },
                            "applicant_ai": applicant_ai,
                            "resume_text": item["resume_text"][:1000] if item["resume_text"] else "N/A"
                        }
                        sheet_content = await AIGateway.generate_structured_json(
                            agent_name="resume_selection",
                            context=context,
                            feature_name="resume_selection"
                        )"""
content = content.replace(llm_try_block, gateway_call)

# Replace fallback
fallback_try = """                    except Exception as e:
                        print(f"[Resume Selection] LLM failed, using fallback template. Error: {e}")
                        sheet_content = generate_dynamic_hiring_sheet(job, app, applicant_ai)"""
gateway_fallback = """                    except Exception as e:
                        print(f"[Resume Selection] LLM failed, using fallback template. Error: {e}")
                        sheet_content = FallbackEngine.get_fallback_hiring_sheet(
                            applicant_name=app.applicant.name if app.applicant else "Candidate",
                            score=item["score"],
                            reasons=[],
                            risks=[str(e)],
                            details={}
                        )"""
content = content.replace(fallback_try, gateway_fallback)

# Remove `generate_dynamic_hiring_sheet` and `_build_hiring_sheet_prompt` functions from the end
# Since they span to the end of the file, we can just split and truncate.
if "def _build_hiring_sheet_prompt" in content:
    content = content.split("def _build_hiring_sheet_prompt")[0]
    
# Wait, get_hiring_sheet_async is at the very end of the file. Let's make sure not to delete it.
get_sheet_async = """
async def get_hiring_sheet_async(db: AsyncSession, application_id: str):
    res = await db.execute(
        select(AIHiringSheet).filter(AIHiringSheet.application_id == application_id)
    )
    sheet = res.scalar_one_or_none()
    
    if sheet:
        return sheet.content
    return None
"""

content = content + get_sheet_async

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Refactored resume_selection_agent.py")
