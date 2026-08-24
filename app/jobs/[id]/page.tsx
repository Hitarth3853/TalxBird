import { Metadata } from "next"
import { JobDetailClient } from "@/components/job-detail-client"
import { notFound } from "next/navigation"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"

async function getJob(id: string) {
  try {
    // Try to fetch from the API. Note: Since this is public sharing, the backend 
    // should ideally allow GET /jobs/:id without auth.
    const res = await fetch(`${API_URL}/jobs/${id}`, { next: { revalidate: 60 } })
    if (res.ok) {
      return await res.json()
    }
  } catch (error) {
    console.error("Failed to fetch job server-side:", error)
  }
  return null
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const job = await getJob(params.id)
  
  if (!job) {
    return {
      title: "Job Not Found | TalxBird",
      description: "The job you are looking for does not exist or has been removed."
    }
  }

  // Fallback dynamic logo based on company name
  const getCompanyLogo = (name: string) => {
    const n = name.toLowerCase()
    if (n.includes("google")) return "https://upload.wikimedia.org/wikipedia/commons/c/c1/Google_%22G%22_logo.svg"
    if (n.includes("microsoft")) return "https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg"
    if (n.includes("nvidia")) return "https://upload.wikimedia.org/wikipedia/commons/2/21/Nvidia_logo.svg"
    if (n.includes("adobe")) return "https://upload.wikimedia.org/wikipedia/commons/8/8d/Adobe_Corporate_Logo.svg"
    if (n.includes("amazon")) return "https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg"
    if (n.includes("apple")) return "https://upload.wikimedia.org/wikipedia/commons/1/1b/Apple_logo_grey.svg"
    if (n.includes("meta") || n.includes("facebook")) return "https://upload.wikimedia.org/wikipedia/commons/7/7b/Meta_Platforms_Inc._logo.svg"
    if (n.includes("netflix")) return "https://upload.wikimedia.org/wikipedia/commons/0/08/Netflix_2015_logo.svg"
    if (n.includes("uber")) return "https://upload.wikimedia.org/wikipedia/commons/c/cc/Uber_logo_2018.png"
    return "https://ui-avatars.com/api/?name=" + encodeURIComponent(name) + "&background=0f172a&color=fff"
  }

  const logoUrl = getCompanyLogo(job.company)
  const title = `${job.title} at ${job.company}`
  const description = `${job.company} is hiring a ${job.title} in ${job.location}. Salary: ${job.salary}. Apply now on TalxBird.`

  return {
    title: `${title} | TalxBird`,
    description,
    openGraph: {
      title,
      description,
      siteName: "TalxBird",
      type: "website",
      images: [
        {
          url: logoUrl,
          width: 800,
          height: 600,
          alt: `${job.company} logo`,
        }
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [logoUrl],
    }
  }
}

export default async function JobPage({ params }: { params: { id: string } }) {
  const initialJob = await getJob(params.id)
  
  return (
    <JobDetailClient initialJob={initialJob} />
  )
}
