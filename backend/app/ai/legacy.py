from __future__ import annotations

import base64
import io
import math
import re
import zlib
from typing import Any

COMMON_SKILLS = [
    'python', 'javascript', 'typescript', 'react', 'node', 'node.js', 'django', 'flask',
    'fastapi', 'sql', 'postgresql', 'mysql', 'mongodb', 'aws', 'docker', 'kubernetes',
    'git', 'html', 'css', 'java', 'c++', 'c#', 'azure', 'gcp', 'machine learning',
    'data science', 'analytics', 'project management', 'communication', 'design',
    'marketing', 'sales', 'product', 'support', 'finance', 'operations', 'redux',
    'next.js', 'express', 'rest api', 'graphql', 'ci/cd', 'terraform', 'linux',
    'pandas', 'numpy', 'tensorflow', 'pytorch', 'nlp', 'llm', 'openai', 'langchain',
]

COMMON_ROLE_PATTERNS = [
    'software engineer', 'developer', 'data scientist', 'product manager', 'designer',
    'marketing manager', 'sales manager', 'customer success', 'project manager',
    'business analyst', 'qa engineer', 'frontend engineer', 'backend engineer',
    'full stack engineer', 'devops engineer', 'data analyst', 'system administrator',
    'engineering manager', 'machine learning engineer', 'ai engineer',
]

SENIORITY_KEYWORDS = {
    'intern': ['intern', 'trainee'],
    'junior': ['junior', 'entry level', 'graduate', '0-1 year', '1 year'],
    'mid': ['mid', 'intermediate', '2 years', '3 years', '4 years'],
    'senior': ['senior', 'lead', 'principal', 'staff', '5 years', '6 years', '7 years', '8 years', '10+'],
}

VECTOR_DIMENSION = 256


def normalize_text(text: str) -> str:
    return re.sub(r'[^a-z0-9+#./ ]+', ' ', text.lower())


def tokenize(text: str) -> list[str]:
    return re.findall(r'[a-z0-9+#.]{2,}', normalize_text(text))


def normalize_skill(skill: str) -> str:
    value = normalize_text(skill).strip()
    value = value.replace('nodejs', 'node.js').replace('nextjs', 'next.js')
    return re.sub(r'\s+', ' ', value)


def display_skill(skill: str) -> str:
    known = {
        'node.js': 'Node.js',
        'next.js': 'Next.js',
        'rest api': 'REST API',
        'ci/cd': 'CI/CD',
        'llm': 'LLM',
        'nlp': 'NLP',
        'aws': 'AWS',
        'gcp': 'GCP',
        'sql': 'SQL',
    }
    normalized = normalize_skill(skill)
    return known.get(normalized, normalized.title())


def normalize_vector(vector: list[float]) -> list[float]:
    magnitude = math.sqrt(sum(value * value for value in vector))
    if magnitude == 0:
        return vector
    return [value / magnitude for value in vector]


def text_to_embedding(text: str, dimension: int = VECTOR_DIMENSION) -> list[float]:
    vector = [0.0] * dimension
    for token in tokenize(text):
        index = zlib.adler32(token.encode('utf-8')) % dimension
        vector[index] += 1.0
    return normalize_vector(vector)


def cosine_similarity(a: list[float], b: list[float]) -> float:
    if not a or not b or len(a) != len(b):
        return 0.0
    return sum(x * y for x, y in zip(a, b))


def extract_resume_text(file_name: str, content: str) -> str:
    """Best-effort text extraction for txt, pasted content, data-url PDF, and data-url DOCX."""
    if not content:
        return ''

    lower_name = file_name.lower()
    if content.startswith('data:'):
        try:
            _, payload = content.split(',', 1)
            raw = base64.b64decode(payload)
        except (ValueError, TypeError):
            return content

        if lower_name.endswith('.pdf'):
            try:
                from pypdf import PdfReader

                reader = PdfReader(io.BytesIO(raw))
                return '\n'.join(page.extract_text() or '' for page in reader.pages)
            except Exception:
                return ''

        if lower_name.endswith('.docx'):
            try:
                from docx import Document

                document = Document(io.BytesIO(raw))
                return '\n'.join(paragraph.text for paragraph in document.paragraphs)
            except Exception:
                return ''

        try:
            return raw.decode('utf-8', errors='ignore')
        except Exception:
            return ''

    return content


def extract_years_experience(text: str) -> int | None:
    lowered = text.lower()
    matches = re.findall(r'(\d{1,2})\+?\s*(?:years?|yrs?)', lowered)
    if matches:
        return max(int(match) for match in matches)

    year_ranges = re.findall(r'(20\d{2}|19\d{2})\s*[-–]\s*(present|current|20\d{2})', lowered)
    durations = []
    for start, end in year_ranges:
        end_year = 2026 if end in {'present', 'current'} else int(end)
        if end_year >= int(start):
            durations.append(end_year - int(start))
    return max(durations) if durations else None


def detect_seniority(text: str, years: int | None = None) -> str:
    lowered = text.lower()
    for level, keywords in SENIORITY_KEYWORDS.items():
        if any(keyword in lowered for keyword in keywords):
            return level
    if years is None:
        return 'unknown'
    if years >= 5:
        return 'senior'
    if years >= 2:
        return 'mid'
    return 'junior'


def extract_skills(text: str, extras: list[str] | None = None) -> list[str]:
    lowered = normalize_text(text)
    skills = set()
    for skill in COMMON_SKILLS + (extras or []):
        normalized = normalize_skill(skill)
        if not normalized:
            continue
        pattern = rf'(?<![a-z0-9+#.]){re.escape(normalized)}(?![a-z0-9+#.])'
        if re.search(pattern, lowered):
            skills.add(normalized)

    skill_sections = re.findall(
        r'(?:skills|technical skills|core skills)\s*[:\n]+(.{0,600})',
        text,
        flags=re.IGNORECASE | re.DOTALL,
    )
    for section in skill_sections:
        section = re.split(r'\n\s*(?:experience|projects|education|certifications)\b', section, flags=re.IGNORECASE)[0]
        for item in re.split(r'[,;|/\n•]+', section):
            cleaned = normalize_skill(item)
            if 1 < len(cleaned) <= 35 and len(cleaned.split()) <= 4:
                skills.add(cleaned)

    return [display_skill(skill) for skill in sorted(skills)]


def section_lines(content: str, heading: str) -> list[str]:
    pattern = rf'(?:{heading})\s*[:\n]+(.+?)(?:\n\s*[A-Z][A-Z /&-]{{2,}}\s*\n|$)'
    match = re.search(pattern, content, flags=re.IGNORECASE | re.DOTALL)
    if not match:
        return []
    return [line.strip(' -•\t') for line in match.group(1).splitlines() if line.strip()]


def parse_resume_content(content: str) -> dict[str, Any]:
    lines = [line.strip() for line in content.splitlines() if line.strip()]
    flattened = ' '.join(lines)
    lowered = flattened.lower()
    years = extract_years_experience(flattened)
    skills = extract_skills(content)
    preferred_roles = set()

    for role in COMMON_ROLE_PATTERNS:
        if role in lowered:
            preferred_roles.add(role.title())

    if not preferred_roles and lines:
        for line in lines[:6]:
            if any(word in line.lower() for word in ['engineer', 'developer', 'manager', 'analyst', 'designer']):
                preferred_roles.add(line[:80])
                break

    projects = section_lines(content, 'projects')[:5]
    education = section_lines(content, 'education')[:5]
    certifications = section_lines(content, 'certifications?')[:5]
    experience_lines = section_lines(content, 'experience|work experience|employment')[:8]
    summary_lines = section_lines(content, 'summary|profile|objective|about')[:5]

    if not summary_lines and lines:
        summary_lines = lines[:3]

    return {
        'skills': skills,
        'preferred_roles': sorted(preferred_roles),
        'years_experience': years,
        'seniority': detect_seniority(flattened, years),
        'experience_summary': '\n'.join(experience_lines).strip(),
        'summary': '\n'.join(summary_lines).strip(),
        'projects': projects,
        'education': education,
        'certifications': certifications,
    }


def create_applicant_embedding(profile: dict[str, Any] | None, resume_content: str) -> dict[str, Any]:
    parsed_resume = parse_resume_content(resume_content)
    profile_skills = []
    profile_roles = []

    if profile:
        profile_skills = [skill for skill in profile.get('skills', []) if isinstance(skill, str)]
        title = profile.get('title')
        if isinstance(title, str) and title.strip():
            profile_roles.append(title.strip())
        profile_roles.extend([role for role in profile.get('preferred_roles', []) if isinstance(role, str)])

    merged_skills = sorted({normalize_skill(skill) for skill in parsed_resume['skills'] + profile_skills if normalize_skill(skill)})
    merged_roles = sorted({role for role in parsed_resume['preferred_roles'] + profile_roles if isinstance(role, str) and role.strip()})

    source_parts = [
        resume_content,
        profile.get('about', '') if profile else '',
        ' '.join(profile_skills),
        profile.get('experience', '') if profile else '',
        ' '.join(parsed_resume.get('projects', [])),
        ' '.join(parsed_resume.get('education', [])),
    ]
    source_text = ' '.join(part for part in source_parts if isinstance(part, str) and part.strip())

    return {
        'skills': [display_skill(skill) for skill in merged_skills],
        'preferred_roles': merged_roles,
        'years_experience': parsed_resume['years_experience'],
        'seniority': parsed_resume['seniority'],
        'experience_summary': parsed_resume['experience_summary'],
        'summary': parsed_resume['summary'],
        'projects': parsed_resume.get('projects', []),
        'education': parsed_resume.get('education', []),
        'certifications': parsed_resume.get('certifications', []),
        'embedding': text_to_embedding(source_text),
        'source_text': source_text,
    }


def create_job_intelligence(
    title: str,
    description: str,
    requirements: list[str],
    responsibilities: list[str] | None = None,
    must_have_skills: list[str] | None = None,
    nice_to_have_skills: list[str] | None = None,
    minimum_years_experience: int | None = None,
) -> dict[str, Any]:
    source = ' '.join([title, description, ' '.join(requirements), ' '.join(responsibilities or [])])
    must_haves = [normalize_skill(skill) for skill in (must_have_skills or []) if normalize_skill(skill)]
    nice_haves = [normalize_skill(skill) for skill in (nice_to_have_skills or []) if normalize_skill(skill)]

    if not must_haves:
        must_haves = [normalize_skill(req) for req in requirements if len(req.split()) <= 5]

    extracted = [normalize_skill(skill) for skill in extract_skills(source, requirements + must_haves + nice_haves)]
    required_skills = sorted({skill for skill in must_haves + extracted if skill})
    preferred_skills = sorted({skill for skill in nice_haves if skill})
    years = minimum_years_experience if minimum_years_experience is not None else extract_years_experience(source)

    return {
        'required_skills': [display_skill(skill) for skill in required_skills],
        'preferred_skills': [display_skill(skill) for skill in preferred_skills],
        'minimum_years_experience': years,
        'seniority': detect_seniority(source, years),
        'embedding': text_to_embedding(source),
        'source_text': source,
    }


def create_job_embedding(description: str, requirements: list[str]) -> list[float]:
    return text_to_embedding(description + ' ' + ' '.join(requirements))


def _normalized_set(values: list[str] | None) -> set[str]:
    return {normalize_skill(value) for value in values or [] if normalize_skill(value)}


def build_match_reason(job: Any, applicant_ai: dict[str, Any], score: float) -> dict[str, Any]:
    intelligence = job.intelligence or {}
    required_skills = _normalized_set(intelligence.get('required_skills') or job.requirements)
    preferred_skills = _normalized_set(intelligence.get('preferred_skills'))
    applicant_skills = _normalized_set(applicant_ai.get('skills'))

    matched_required = sorted(required_skills.intersection(applicant_skills))
    missing_required = sorted(required_skills.difference(applicant_skills))
    matched_preferred = sorted(preferred_skills.intersection(applicant_skills))
    years = applicant_ai.get('years_experience')
    min_years = intelligence.get('minimum_years_experience')
    reasons = []
    risks = []

    if matched_required:
        reasons.append(
            f"Matched {len(matched_required)}/{max(len(required_skills), 1)} required skills: "
            f"{', '.join(display_skill(skill) for skill in matched_required[:6])}"
        )
    if missing_required:
        risks.append(f"Missing required evidence: {', '.join(display_skill(skill) for skill in missing_required[:6])}")
    if matched_preferred:
        reasons.append(f"Also matches preferred skills: {', '.join(display_skill(skill) for skill in matched_preferred[:5])}")

    for role in applicant_ai.get('preferred_roles', []):
        if isinstance(role, str) and role.lower() in job.title.lower():
            reasons.append(f"Role alignment with {job.title}")
            break

    if isinstance(years, int) and isinstance(min_years, int):
        if years >= min_years:
            reasons.append(f"Experience meets target: {years}+ years against {min_years}+ required")
        else:
            risks.append(f"Experience may be short: {years}+ years against {min_years}+ required")

    if score >= 0.8:
        reasons.append('Strong overall match across skills, role evidence, and semantic relevance')
    elif score >= 0.65:
        reasons.append('Good overall match with some review points')
    elif score >= 0.45:
        reasons.append('Possible match, but recruiter review is needed')

    if not reasons:
        reasons.append('Candidate has some relevant resume evidence, but the match is weak')

    # Generate concise, evidence-based natural language recommendation summary
    if not missing_required:
        if min_years is not None and years is not None and years >= min_years:
            recruiter_summary = "This applicant is worth reviewing because they satisfy all mandatory technical requirements, have relevant industry experience, and demonstrate strong project achievements."
        else:
            recruiter_summary = "This applicant is worth reviewing because they satisfy all mandatory technical requirements and align well with the target role."
    elif len(missing_required) == 1:
        recruiter_summary = f"This applicant has a solid technical background but is missing one mandatory skill ({display_skill(missing_required[0])}), so review if your team is open to training."
    else:
        missing_list = ", ".join(display_skill(s) for s in missing_required[:2])
        recruiter_summary = f"This applicant possesses some relevant background but lacks key requirements including {missing_list}, requiring extra review."

    if score >= 0.8 and not missing_required:
        recommendation = 'strong_match'
    elif score >= 0.65 and len(missing_required) <= 1:
        recommendation = 'good_match'
    elif score >= 0.45:
        recommendation = 'maybe'
    else:
        recommendation = 'reject'

    return {
        'recommendation': recommendation,
        'reasons': reasons,
        'risks': risks,
        'recruiter_summary': recruiter_summary,
        'details': {
            'required_skills': [display_skill(skill) for skill in sorted(required_skills)],
            'preferred_skills': [display_skill(skill) for skill in sorted(preferred_skills)],
            'matched_required_skills': [display_skill(skill) for skill in matched_required],
            'missing_required_skills': [display_skill(skill) for skill in missing_required],
            'matched_preferred_skills': [display_skill(skill) for skill in matched_preferred],
            'candidate_years_experience': years,
            'minimum_years_experience': min_years,
            'candidate_seniority': applicant_ai.get('seniority', 'unknown'),
            'job_seniority': intelligence.get('seniority', 'unknown'),
        },
    }


def calculate_multi_factor_score(
    job: Any,
    applicant_ai: dict[str, Any],
    embedding_similarity: float,
    weights: dict[str, float] | None = None,
) -> float:
    if not weights:
        weights = {
            'embedding': 0.30,
            'required_skills': 0.35,
            'preferred_skills': 0.10,
            'role_alignment': 0.10,
            'experience': 0.10,
            'seniority': 0.05,
        }

    intelligence = job.intelligence or {}
    required_skills = _normalized_set(intelligence.get('required_skills') or job.requirements)
    preferred_skills = _normalized_set(intelligence.get('preferred_skills'))
    applicant_skills = _normalized_set(applicant_ai.get('skills'))

    required_ratio = len(required_skills.intersection(applicant_skills)) / max(len(required_skills), 1)
    preferred_ratio = len(preferred_skills.intersection(applicant_skills)) / max(len(preferred_skills), 1) if preferred_skills else 0.0

    role_bonus = 0.0
    for role in applicant_ai.get('preferred_roles', []):
        if isinstance(role, str) and role.lower() in job.title.lower():
            role_bonus = 1.0
            break

    experience_bonus = 0.0
    years = applicant_ai.get('years_experience')
    min_years = intelligence.get('minimum_years_experience')
    if isinstance(years, int) and isinstance(min_years, int):
        experience_bonus = min(years / max(min_years, 1), 1.0)
    elif isinstance(years, int):
        experience_bonus = 0.6

    seniority_bonus = 0.0
    if applicant_ai.get('seniority') == intelligence.get('seniority') and applicant_ai.get('seniority') != 'unknown':
        seniority_bonus = 1.0

    score = (
        embedding_similarity * weights['embedding']
        + required_ratio * weights['required_skills']
        + preferred_ratio * weights['preferred_skills']
        + role_bonus * weights['role_alignment']
        + experience_bonus * weights['experience']
        + seniority_bonus * weights['seniority']
    )

    missing_required = required_skills.difference(applicant_skills)
    if len(required_skills) >= 3 and len(missing_required) / max(len(required_skills), 1) > 0.6:
        score *= 0.55

    return min(max(score, 0.0), 1.0)
