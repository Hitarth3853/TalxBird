import re

file_path = 'backend/app/routes/projects.py'

with open(file_path, 'r') as f:
    content = f.read()

# 1. Import Optional
if 'from typing import List, Dict, Any, Optional' not in content:
    content = content.replace('from typing import List, Dict, Any', 'from typing import List, Dict, Any, Optional')

# 2. Add TargetRequirements & ProjectEstimateRequest schemas
schemas = """
class TargetRequirements(BaseModel):
    industry: Optional[str] = None
    specialization: Optional[str] = None
    experience_level: Optional[str] = None
    work_preference: Optional[str] = None
    work_mode: Optional[str] = None
    availability: Optional[str] = None
    required_skills: List[str] = []

class ProjectEstimateRequest(BaseModel):
    target_requirements: TargetRequirements

class ProjectCreate(BaseModel):
"""
if 'class TargetRequirements' not in content:
    content = content.replace('class ProjectCreate(BaseModel):', schemas)

# 3. Add target_requirements to ProjectCreate
pc_fields_old = """    window_duration_hours: int = 24"""
pc_fields_new = """    window_duration_hours: int = 24
    target_requirements: Optional[TargetRequirements] = None"""
if 'target_requirements: Optional[TargetRequirements]' not in content:
    content = content.replace(pc_fields_old, pc_fields_new)

# 4. Update create_project
create_proj_old = """    project = Project(
        recruiter_id=current_user.id,
        title=data.title,
        description=data.description,
        budget=data.budget,
        duration_days=data.duration_days,
        visibility_mode=data.visibility_mode,
        status='ACTIVE',
        created_at=now,
        expires_at=expires
    )"""
create_proj_new = """    project = Project(
        recruiter_id=current_user.id,
        title=data.title,
        description=data.description,
        budget=data.budget,
        duration_days=data.duration_days,
        visibility_mode=data.visibility_mode,
        target_requirements=data.target_requirements.dict() if data.target_requirements else None,
        status='ACTIVE',
        created_at=now,
        expires_at=expires
    )"""
if 'target_requirements=data.target_requirements' not in content:
    content = content.replace(create_proj_old, create_proj_new)

# 5. Add /estimate route
estimate_route = """
@router.post('/estimate', response_model=dict)
async def estimate_candidates(
    data: ProjectEstimateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role != 'recruiter':
        raise HTTPException(status_code=403, detail='Only recruiters can estimate candidates')

    candidates_res = await db.execute(select(User).where(User.role == 'applicant'))
    candidates = candidates_res.scalars().all()

    reqs = data.target_requirements
    count = 0
    for c in candidates:
        profile = c.profile or {}
        
        if reqs.industry and reqs.industry not in profile.get('preferred_industries', []):
            continue
        if reqs.specialization and reqs.specialization not in profile.get('career_categories', []) and reqs.specialization != profile.get('preferred_role'):
            continue
        if reqs.work_mode and reqs.work_mode != profile.get('work_mode', 'Remote'):
            continue
        if reqs.work_preference and reqs.work_preference != profile.get('employment_type'):
            continue
        if reqs.experience_level and reqs.experience_level != profile.get('experience_level'):
            continue
        if reqs.availability and reqs.availability != profile.get('notice_period'):
            continue
        if reqs.required_skills:
            cand_skills = [s.lower() for s in profile.get('skills', []) if s]
            if not all(rs.lower() in cand_skills for rs in reqs.required_skills):
                continue
                
        count += 1

    return {"eligible_count": count}

@router.post('/', response_model=dict, status_code=201)
"""
if '@router.post(\'/estimate\'' not in content:
    content = content.replace('@router.post(\'/\', response_model=dict, status_code=201)', estimate_route)

# 6. Update dispatch_next_invitation_wave
dispatch_old = """    for c in candidates:
        if c.id in invited_ids:
            continue

        # Skip candidates with >= 5 active project invitations"""
dispatch_new = """    reqs = project.target_requirements or {}

    for c in candidates:
        if c.id in invited_ids:
            continue
            
        profile = c.profile or {}
        
        ind = reqs.get('industry')
        if ind and ind not in profile.get('preferred_industries', []): continue
            
        spec = reqs.get('specialization')
        if spec and spec not in profile.get('career_categories', []) and spec != profile.get('preferred_role'): continue
            
        wm = reqs.get('work_mode')
        if wm and wm != profile.get('work_mode', 'Remote'): continue
            
        wp = reqs.get('work_preference')
        if wp and wp != profile.get('employment_type'): continue
            
        el = reqs.get('experience_level')
        if el and el != profile.get('experience_level'): continue
            
        av = reqs.get('availability')
        if av and av != profile.get('notice_period'): continue
            
        r_skills = reqs.get('required_skills', [])
        if r_skills:
            cand_skills = [s.lower() for s in profile.get('skills', []) if s]
            if not all(rs.lower() in cand_skills for rs in r_skills): continue

        # Skip candidates with >= 5 active project invitations"""
if 'ind = reqs.get(\'industry\')' not in content:
    content = content.replace(dispatch_old, dispatch_new)

with open(file_path, 'w') as f:
    f.write(content)

print("Updated backend/app/routes/projects.py")
