import { JobCreationWorkspace } from "../components/JobCreationWorkspace"

export default function AIJobCreationPage() {
  return (
    <JobCreationWorkspace 
      mode="ai" 
      initialMessage="Hi! Let's create a great job posting. Describe your hiring needs, and I'll populate the form for you." 
    />
  )
}
