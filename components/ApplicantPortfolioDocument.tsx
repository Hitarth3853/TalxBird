"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ExternalLink, Star, Code, Briefcase, GraduationCap, Award } from "lucide-react";

interface PortfolioProps {
  portfolio: {
    content: {
      executive_summary?: string;
      professional_overview?: string;
      technical_skills?: string[];
      domain_expertise?: string[];
      projects?: any[];
      github_highlights?: any;
      certifications?: any[];
      work_experience?: any[];
      education?: any[];
      career_timeline?: any[];
      achievements?: any[];
      career_interests?: string[];
      strengths?: string[];
      improvement_opportunities?: string[];
      ai_observations?: string;
    };
    version: number;
    created_at: string;
  };
}

export function ApplicantPortfolioDocument({ portfolio }: PortfolioProps) {
  if (!portfolio || !portfolio.content) return null;
  const { content } = portfolio;

  return (
    <div className="space-y-8 max-w-4xl mx-auto bg-white p-8 rounded-lg shadow-sm border text-slate-800">
      {/* Header */}
      <div className="border-b pb-6 mb-6">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">AI Career Portfolio</h1>
            <p className="text-sm text-slate-500 mt-1">
              Version {portfolio.version} • Generated {new Date(portfolio.created_at).toLocaleDateString()}
            </p>
          </div>
          <Badge variant="secondary" className="bg-blue-50 text-blue-700 hover:bg-blue-100 border-blue-200">
            AI Verified
          </Badge>
        </div>
      </div>

      {/* Executive Summary */}
      {content.executive_summary && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold flex items-center gap-2 text-slate-900">
            <Star className="w-5 h-5 text-yellow-500" />
            Executive Summary
          </h2>
          <p className="text-slate-700 leading-relaxed">{content.executive_summary}</p>
        </section>
      )}

      {/* Skills & Domain */}
      <div className="grid md:grid-cols-2 gap-6">
        {content.technical_skills && content.technical_skills.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-lg font-semibold flex items-center gap-2 text-slate-900">
              <Code className="w-4 h-4 text-slate-500" />
              Technical Arsenal
            </h2>
            <div className="flex flex-wrap gap-2">
              {content.technical_skills.map((skill: string, i: number) => (
                <Badge key={i} variant="outline" className="bg-slate-50">{skill}</Badge>
              ))}
            </div>
          </section>
        )}

        {content.strengths && content.strengths.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-lg font-semibold flex items-center gap-2 text-slate-900">
              <Award className="w-4 h-4 text-slate-500" />
              Core Strengths
            </h2>
            <div className="flex flex-wrap gap-2">
              {content.strengths.map((str: string, i: number) => (
                <Badge key={i} variant="secondary" className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100">{str}</Badge>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Work Experience */}
      {content.work_experience && content.work_experience.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-semibold flex items-center gap-2 border-b pb-2 text-slate-900">
            <Briefcase className="w-5 h-5 text-slate-500" />
            Professional Experience
          </h2>
          <div className="space-y-6">
            {content.work_experience.map((exp: any, i: number) => (
              <div key={i} className="pl-4 border-l-2 border-slate-200 relative">
                <div className="absolute w-3 h-3 bg-slate-300 rounded-full -left-[7px] top-1.5 ring-4 ring-white" />
                <h3 className="font-semibold text-slate-900">{exp.title} <span className="text-slate-500 font-normal">at</span> {exp.company}</h3>
                <p className="text-sm text-slate-500 mt-0.5">{exp.duration || `${exp.startDate} - ${exp.endDate || 'Present'}`}</p>
                {exp.description && <p className="text-slate-700 mt-2 text-sm leading-relaxed">{exp.description}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Projects */}
      {content.projects && content.projects.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-semibold flex items-center gap-2 border-b pb-2 text-slate-900">
            <Code className="w-5 h-5 text-slate-500" />
            Notable Projects
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {content.projects.map((proj: any, i: number) => (
              <Card key={i} className="shadow-none border-slate-200">
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-base flex justify-between">
                    {proj.title || proj.name}
                    {proj.url && <a href={proj.url} target="_blank" rel="noreferrer"><ExternalLink className="w-4 h-4 text-blue-500" /></a>}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0 text-sm text-slate-600">
                  {proj.description}
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Education */}
      {content.education && content.education.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-semibold flex items-center gap-2 border-b pb-2 text-slate-900">
            <GraduationCap className="w-5 h-5 text-slate-500" />
            Education
          </h2>
          <div className="space-y-4">
            {content.education.map((edu: any, i: number) => (
              <div key={i}>
                <h3 className="font-semibold text-slate-900">{edu.degree}</h3>
                <p className="text-slate-600">{edu.institution || edu.school}</p>
                <p className="text-sm text-slate-500">{edu.year || `${edu.startDate} - ${edu.endDate}`}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* AI Observations */}
      {content.ai_observations && (
        <section className="mt-8 bg-slate-50 p-6 rounded-lg border border-slate-200">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-2">TalxBird AI Observation</h2>
          <p className="text-slate-600 italic text-sm">{content.ai_observations}</p>
        </section>
      )}
    </div>
  );
}
