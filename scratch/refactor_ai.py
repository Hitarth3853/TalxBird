import os

file_path = r"c:\Users\hitarth\OneDrive\Desktop\hitarth\backend\app\routes\ai.py"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# Add AIGateway import if not present
if "from ..ai.gateway import AIGateway" not in content:
    content = content.replace("from ..ai import (", "from ..ai.gateway import AIGateway\nfrom ..ai import (")

# Replace _openai_client function definition with nothing, we don't need it.
# Actually it's easier to just leave the function there but not use it. 
# Or we can just let AIGateway handle it.

# In run_recruiter_agent
recruiter_agent_target = """    client = _openai_client()
    model = os.getenv('OPENAI_RECRUITER_AGENT_MODEL', 'gpt-4o-mini')

    try:
        response = client.responses.create(
            model=model,
            temperature=0.2,
            input=[
                {
                    'role': 'system',
                    'content': (
                        'You are TalxBird Recruiter Agent, a careful hiring analyst. '
                        'Use only the job and candidate evidence provided. Do not invent employment history, credentials, or skills. '
                        'Compare candidates against must-have requirements, flag missing evidence, and recommend concrete recruiter next steps. '
                        'A high deterministic score is useful signal, but you must still reason from the resume/profile evidence.'
                    ),
                },
                {'role': 'user', 'content': json.dumps(prompt_payload)},
            ],
            text={'format': RECRUITER_AGENT_SCHEMA},
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f'LLM recruiter agent failed: {exc}') from exc

    raw_text = _extract_response_text(response)
    try:
        report = json.loads(raw_text)
    except json.JSONDecodeError as exc:
        raise HTTPException(status_code=502, detail='LLM recruiter agent returned invalid JSON') from exc"""

recruiter_agent_replacement = """    model = os.getenv('OPENAI_RECRUITER_AGENT_MODEL', 'gpt-4o-mini')

    try:
        report = await AIGateway.generate_structured_json(
            agent_name="recruiter_agent",
            context=prompt_payload,
            schema=RECRUITER_AGENT_SCHEMA,
            feature_name="recruiter_agent"
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f'LLM recruiter agent failed: {exc}') from exc"""

if recruiter_agent_target in content:
    content = content.replace(recruiter_agent_target, recruiter_agent_replacement)

# In parse_profile
parse_target = """    api_key = os.getenv('OPENAI_API_KEY', '').strip()
    if api_key and api_key != 'your-api-key-here':
        try:
            from openai import OpenAI
            client = OpenAI(api_key=api_key)
            prompt = (
                "Extract candidate profile information from the following resume text. "
                "Respond ONLY with a valid JSON object matching the JSON schema below.\\n\\n"
                "JSON Schema:\\n"
                "{\\n"
                "  \\"name\\": string or null,\\n"
                "  \\"email\\": string or null,\\n"
                "  \\"phone\\": string or null,\\n"
                "  \\"title\\": string or null,\\n"
                "  \\"location\\": string or null,\\n"
                "  \\"about\\": string or null,\\n"
                "  \\"skills\\": array of strings,\\n"
                "  \\"experience\\": string or null,\\n"
                "  \\"education\\": string or null,\\n"
                "  \\"projects\\": array of strings,\\n"
                "  \\"certifications\\": array of strings,\\n"
                "  \\"github_profile\\": string or null,\\n"
                "  \\"linkedin_profile\\": string or null,\\n"
                "  \\"portfolio_link\\": string or null\\n"
                "}\\n\\n"
                "Resume Text:\\n"
                f"{extracted_text}"
            )
            completion = client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "system", "content": "You are a professional resume parser. You extract structured data accurately. Respond only with JSON."},
                    {"role": "user", "content": prompt}
                ],
                response_format={"type": "json_object"},
                temperature=0.0
            )
            parsed_data = json.loads(completion.choices[0].message.content)"""

parse_replacement = """    api_key = os.getenv('OPENAI_API_KEY', '').strip()
    if api_key and api_key != 'your-api-key-here':
        try:
            schema = {
                "type": "object",
                "properties": {
                    "name": {"type": ["string", "null"]},
                    "email": {"type": ["string", "null"]},
                    "phone": {"type": ["string", "null"]},
                    "title": {"type": ["string", "null"]},
                    "location": {"type": ["string", "null"]},
                    "about": {"type": ["string", "null"]},
                    "skills": {"type": "array", "items": {"type": "string"}},
                    "experience": {"type": ["string", "null"]},
                    "education": {"type": ["string", "null"]},
                    "projects": {"type": "array", "items": {"type": "string"}},
                    "certifications": {"type": "array", "items": {"type": "string"}},
                    "github_profile": {"type": ["string", "null"]},
                    "linkedin_profile": {"type": ["string", "null"]},
                    "portfolio_link": {"type": ["string", "null"]}
                }
            }
            parsed_data = await AIGateway.generate_structured_json(
                agent_name="profile_parser",
                context={"resume_text": extracted_text},
                schema=schema,
                feature_name="profile_parser"
            )"""

if parse_target in content:
    content = content.replace(parse_target, parse_replacement)

# In screen_resumes
screen_target = """        if use_llm:
            try:
                from openai import OpenAI
                client = OpenAI(api_key=api_key)
                prompt = (
                    "Extract candidate profile information from the following resume text. "
                    "Respond ONLY with a valid JSON object matching the JSON schema below.\\n\\n"
                    "JSON Schema:\\n"
                    "{\\n"
                    "  \\"name\\": string or null,\\n"
                    "  \\"email\\": string or null,\\n"
                    "  \\"phone\\": string or null,\\n"
                    "  \\"title\\": string or null,\\n"
                    "  \\"location\\": string or null,\\n"
                    "  \\"about\\": string or null,\\n"
                    "  \\"skills\\": array of strings,\\n"
                    "  \\"experience\\": string or null,\\n"
                    "  \\"education\\": string or null,\\n"
                    "  \\"projects\\": array of strings,\\n"
                    "  \\"certifications\\": array of strings,\\n"
                    "  \\"github_profile\\": string or null,\\n"
                    "  \\"linkedin_profile\\": string or null,\\n"
                    "  \\"portfolio_link\\": string or null\\n"
                    "}\\n\\n"
                    "Resume Text:\\n"
                    f"{extracted_text}"
                )
                completion = client.chat.completions.create(
                    model="gpt-4o-mini",
                    messages=[
                        {"role": "system", "content": "You are a professional resume parser. Respond only with JSON."},
                        {"role": "user", "content": prompt}
                    ],
                    response_format={"type": "json_object"},
                    temperature=0.0
                )
                parsed_profile = json.loads(completion.choices[0].message.content)"""

screen_replacement = """        if use_llm:
            try:
                schema = {
                    "type": "object",
                    "properties": {
                        "name": {"type": ["string", "null"]},
                        "email": {"type": ["string", "null"]},
                        "phone": {"type": ["string", "null"]},
                        "title": {"type": ["string", "null"]},
                        "location": {"type": ["string", "null"]},
                        "about": {"type": ["string", "null"]},
                        "skills": {"type": "array", "items": {"type": "string"}},
                        "experience": {"type": ["string", "null"]},
                        "education": {"type": ["string", "null"]},
                        "projects": {"type": "array", "items": {"type": "string"}},
                        "certifications": {"type": "array", "items": {"type": "string"}},
                        "github_profile": {"type": ["string", "null"]},
                        "linkedin_profile": {"type": ["string", "null"]},
                        "portfolio_link": {"type": ["string", "null"]}
                    }
                }
                parsed_profile = await AIGateway.generate_structured_json(
                    agent_name="profile_parser",
                    context={"resume_text": extracted_text},
                    schema=schema,
                    feature_name="profile_parser"
                )"""

if screen_target in content:
    content = content.replace(screen_target, screen_replacement)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Refactored ai.py")
