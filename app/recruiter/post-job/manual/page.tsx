import { JobCreationWorkspace } from "../components/JobCreationWorkspace"

export default function ManualJobCreationPage() {
  return (
    <JobCreationWorkspace 
      mode="manual" 
      initialMessage="I'm your AI Copilot! Feel free to ask me for salary insights, skill suggestions, or to polish your wording as you fill out the form." 
    />
  )
}
